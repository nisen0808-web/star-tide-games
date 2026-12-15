// Run the built online scene and the real API on one ephemeral loopback origin.
// The runtime uses an isolated in-memory store. No production data or database.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { project, worldRoot } from '../scripts/world-root.mjs';
import { seedIsland } from '../scripts/seed-island.mjs';

const html = readFileSync(resolve(project, 'dist-living/index.html'));
const require = createRequire(import.meta.url);
const phyrex = require(resolve(worldRoot, 'index.js'));
const { createAccount, createSession } = require(resolve(worldRoot, 'core/account-session-engine.js'));
let world = seedIsland();
const worldId = world.id, playerId = 'observer';
const account = createAccount(world, { id: 'test-account', playerIds: [playerId] });
const { token } = createSession(world, account.id);
let revision = 1;
const inbox = new Map();
const store = {
  provider: 'postgres', // runtime's expected interface, test double only
  async summary() { return {}; },
  async close() {},
  async loadWorld(id) {
    assert.equal(id, worldId);
    return { worldId, world, revision, tick: world.tick };
  },
  async enqueueCommand(row, { expectedWorldRevision }) {
    assert.equal(expectedWorldRevision, revision);
    const prev = inbox.get(row.id);
    if (prev) {
      if (JSON.stringify(prev.input) !== JSON.stringify(row.input)) {
        throw Object.assign(new Error(), { code: 'WORLD_DB_IDEMPOTENCY_CONFLICT' });
      }
      return prev;
    }
    const pending = { ...row, status: 'pending', inputDigest: 'test', sequence: inbox.size + 1 };
    inbox.set(row.id, pending);
    return pending;
  },
  async getCommand(id, commandId) {
    assert.equal(id, worldId);
    return inbox.get(commandId);
  },
  async listPendingCommands() { return [...inbox.values()].filter(row => row.status === 'pending'); },
  async saveWorld(next, { expectedRevision, commandResults, requestId }) {
    assert.equal(expectedRevision, revision);
    for (const { id, result } of commandResults) Object.assign(inbox.get(id), { status: 'applied', result });
    world = next;
    return { worldId, revision: ++revision, id: requestId, tick: world.tick };
  },
};

const runtime = await phyrex.createDurableWorldRuntime({ store, worldId });
const api = await phyrex.createDurableCommandApiServer({ store, worldId, rateLimitNow: Date.now });
const [handleApi] = api.server.listeners('request');
api.server.off('request', handleApi);
api.server.on('request', (req, res) => {
  if (req.url === '/index.html?online') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(html);
  }
  if (req.url === '/favicon.ico') return res.writeHead(204).end();
  return handleApi(req, res);
});
api.server.listen(0, '127.0.0.1');
await once(api.server, 'listening');
const origin = 'http://127.0.0.1:' + api.server.address().port;
let browser;
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.name));
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    errors.push('unexpected external request');
    return route.abort();
  });
  const by = selector => page.locator(selector);
  const row = name => by('#list .row').filter({ hasText: name }).first();
  const menu = key => by('#actions [data-ui="' + key + '"]');
  const view = () => phyrex.playerStateView(world, revision, playerId);
  async function assertPrivate() {
    const clean = await page.evaluate(async secret => {
      const exposed = [JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie,
        location.href, document.querySelector('#credential').value];
      return exposed.every(s => !s.includes(secret)) && (await indexedDB.databases()).length === 0;
    }, token);
    assert.ok(clean, 'Online credentials must stay in memory');
  }
  async function login() {
    await by('#wid').fill(worldId);
    await by('#pid').fill(playerId);
    await by('#credential').fill(token);
    await by('#login button').click();
    await by('#hud').waitFor({ state: 'visible' });
    assert.match(await by('#indicator').innerText(), /在线世界/);
    await assertPrivate();
  }
  async function projection() {
    await page.waitForFunction(tick => document.querySelector('#date').innerText.endsWith('世界步 ' + tick)
      && !document.querySelector('#next').disabled, world.tick);
    assert.equal(await by('#place').innerText(), view().location.name);
    assert.equal(await by('#money').innerText(), String(view().character.resources.currency));
    await assertPrivate();
  }
  async function submit(button, type) {
    const response = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/commands'));
    await button.click();
    assert.equal((await response).status(), 202);
    const [pending] = await store.listPendingCommands();
    assert.equal(pending.input.type, type);
    await assertPrivate();
    await runtime.step();
    assert.equal(pending.result.status, 'completed');
    await projection();
  }
  await page.goto(origin + '/index.html?online');
  await login();
  await projection();
  assert.equal(view().location.id, 'island_village');
  await submit(menu('work'), 'work');
  assert.equal(await by('#money').innerText(), '20');
  await menu('shop').click();
  await submit(row('帆布外衣'), 'buy_item');
  assert.equal(await by('#money').innerText(), '0');
  await menu('bag').click();
  await row('帆布外衣').click();
  await submit(row('穿戴装备'), 'equip_item');
  await menu('map').click();
  await submit(row('棕榈湾'), 'move');
  assert.equal(view().location.id, 'palm_beach');
  await runtime.step(); // No player action. The periodic refresh must pick up this tick.
  await projection();
  await page.reload();
  await by('#login').waitFor({ state: 'visible' });
  assert.equal(await by('#credential').inputValue(), '');
  await login();
  await projection();
  await menu('bag').click();
  assert.match(await by('#list').innerText(), /帆布外衣\s*· 已装备/);
  assert.equal(inbox.size, 4);
  // An old pending purchase is missing from this test server. Viewing
  // inventory, travelling menus or querying the receipt must not send a POST.
  const key='tide:pending:1:'+JSON.stringify([origin,worldId,playerId]);
  await page.evaluate(k=>sessionStorage.setItem(k,JSON.stringify({
    id:'tide-'+crypto.randomUUID(),type:'buy_item',payload:{shopId:'island_village',definitionId:'cloth_robe'},
  })),key);
  const calls=[];
  page.on('request',r=>{if(r.url().includes('/commands'))calls.push(r.method());});
  await page.reload();
  await login();
  for(const [item,heading] of [['bag','随身背包'],['map','航图'],['log','岛上见闻']]){
    await menu(item).click();
    assert((await by('#heading').innerText()).includes(heading));
    await by('#back').click();
  }
  await menu('work').click();
  assert.deepEqual(calls,[]);
  await menu('next').click();
  await page.waitForFunction(()=>document.querySelector('#primary').innerText==='核对进度');
  assert.deepEqual(calls,['GET']);
  assert(await page.evaluate(k=>sessionStorage.getItem(k),key));
  await menu('next').click();
  await row('已核对进度').click();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null);
  assert.deepEqual(calls,['GET']);
  assert.equal(inbox.size,4);
  assert.deepEqual(errors, []);
  console.log('Living Island online OK | loopback login, trade, gear, travel, idle refresh, reconnect and credential isolation');
} finally {
  await browser?.close();
  await api.close();
  await runtime.close();
}
