// Browser integration for the *actual* local worker, isolated from users' saves.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { bundleKernel } from '../scripts/build-kernel.mjs';
import { seedIsland } from '../scripts/seed-island.mjs';
import { project } from '../scripts/world-root.mjs';

const code = await bundleKernel(join(project, 'scripts/local-worker.cjs'), {
  define: { WORLD_SEED_JSON: JSON.stringify(JSON.stringify(seedIsland())) },
});
const tmp = await mkdtemp(join(tmpdir(), 'tide-worker-'));
const blank = join(tmp, 'index.html');
const intent = (type, payload = {}) => ({ id: 'tide-' + randomUUID(), type, payload });
let browser;
try {
  await writeFile(blank, '<!doctype html><title>Local worker test</title>');
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const context = await browser.newContext({ offline: true });
  const errors = [];
  async function boot(offsetMs = 0) {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(blank).href);
    await page.evaluate(source => {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      const worker = new Worker(url);
      const inFlight = new Map();
      let serial = 0;
      let fatal;
      worker.onmessage = ({ data }) => inFlight.get(data.key)?.(data);
      worker.onerror = error => {
        fatal = error.message || 'worker_load_failed';
        for (const done of inFlight.values()) done({ ok: false, error: fatal });
      };
      window.requestWorld = (method, input) => new Promise(resolve => {
        if (fatal) return resolve({ ok: false, error: fatal });
        const key = ++serial;
        const done = answer => {
          clearTimeout(timer);
          inFlight.delete(key);
          resolve(answer);
        };
        const timer = setTimeout(() => done({ ok: false, error: 'worker_timeout' }), 20000);
        inFlight.set(key, done);
        worker.postMessage({ key, method, input });
      });
      window.stopWorld = () => { worker.terminate(); URL.revokeObjectURL(url); };
    }, offsetMs
      ? 'const realNow = Date.now; Date.now = () => realNow() + ' + offsetMs + ';\n' + code
      : code);
    const rpc = async (method, input, error) => {
      const reply = await page.evaluate(([m, i]) => window.requestWorld(m, i), [method, input]);
      if (error) {
        assert.equal(reply.ok, false);
        assert.equal(reply.error, error);
        return;
      }
      assert.equal(reply.ok, true, method + ': ' + reply.error);
      return reply.data;
    };
    return {
      rpc, read: () => rpc('read'),
      async send(command, status = 'completed') {
        const row = await rpc('submit', command);
        assert.equal(row.id, command.id);
        assert.equal(row.status, 'applied');
        assert.equal(row.result.status, status, command.type + ' ' + JSON.stringify(row.result));
        assert.equal(row.result.outcome.ok, status === 'completed');
        return row;
      },
      async close() { await page.evaluate(() => window.stopWorld()); await page.close(); },
    };
  }

  const a = await boot();
  const initial = await a.read();
  assert.equal(initial.location.id, 'island_village');
  assert.equal(initial.island.lit, false);
  assert.equal(initial.character.resources.currency, 10);
  const stale = await boot();
  assert.equal((await stale.read()).revision, initial.revision);
  await a.send(intent('light_beacon'), 'rejected');
  const work = intent('work');
  const first = await a.send(work);
  const paid = await a.read();
  assert.ok(paid.character.resources.currency >= 20);
  assert.deepEqual(await a.send(work), first);
  assert.equal((await a.read()).revision, paid.revision);
  await a.rpc('submit', { ...work, type: 'rest' }, 'command_id_conflict');
  const outdated = intent('work');
  await stale.rpc('submit', outdated, 'world_changed_in_other_tab');
  await stale.close();
  await a.rpc('receipt', outdated.id, 'command_not_found');
  console.log('Worker: offline seed, early reward rejected, duplicate, conflict, stale writer blocked');

  const shop = paid.inventory.shops.find(s => s.stock.some(item => item.definitionId === 'cloth_robe'));
  const buy = intent('buy_item', { shopId: shop.id, definitionId: 'cloth_robe' });
  const order = await a.send(buy);
  const bought = await a.read();
  const robe = bought.inventory.items.find(item => item.definitionId === 'cloth_robe');
  assert.equal(robe.id, order.result.outcome.value.itemId);
  assert.equal(bought.character.resources.currency, paid.character.resources.currency - 20);
  await a.send(intent('equip_item', { itemId: robe.id }));
  const dressed = await a.read();
  assert.equal(dressed.inventory.equipment.armor, robe.id);
  assert.ok(dressed.character.stats.defense > initial.character.stats.defense);
  const move = async locationId => {
    await a.send(intent('move', { locationId }));
    assert.equal((await a.read()).location.id, locationId);
  };
  await move('palm_beach');
  const before = await a.read();
  await a.send(intent('gather', { resource: 'herbs' }));
  const beach = await a.read();
  assert.equal(beach.island.herbs, true);
  assert.equal(beach.character.resources.herbs, 3);
  assert.equal(beach.island.stock.herbs, before.island.stock.herbs - 3);
  const blocked = await a.send(intent('move', { locationId: 'echo_cave' }), 'rejected');
  assert.equal(blocked.result.outcome.reason, 'not_neighbors');
  assert.equal((await a.read()).location.id, 'palm_beach');
  await move('island_village');
  await move('echo_cave');
  await a.send(intent('gather', { resource: 'metal' }), 'rejected');
  await a.send(intent('echo_trial'));
  const won = await a.read();
  assert.equal(won.island.trial, true);
  assert.equal(won.character.resources.metal, 3);
  await move('island_village');
  console.log('Worker: trade, equip, coast, gather, blocked shortcut, cavern, trial and return');

  const light = intent('light_beacon');
  const prize = await a.send(light);
  const lit = await a.read();
  assert.equal(lit.island.lit, true);
  assert.equal(lit.character.resources.herbs, 0);
  assert.equal(lit.character.resources.metal, 0);
  const compasses = view => view.inventory.items.filter(i => i.definitionId === 'tide_compass');
  assert.equal(compasses(lit).length, 1);
  assert.equal(compasses(lit)[0].id, prize.result.outcome.value.itemId);
  await a.close();

  const b = await boot();
  const restored = await b.read();
  assert.equal(restored.island.lit, true);
  assert.equal(restored.location.id, 'island_village');
  assert.equal(restored.inventory.equipment.armor, robe.id);
  assert.deepEqual(await b.rpc('receipt', light.id), prize);
  assert.deepEqual(await b.send(light), prize);
  assert.deepEqual(await b.send(buy), order);
  assert.equal((await b.read()).revision, restored.revision);
  const denied = await b.send(intent('light_beacon'), 'rejected');
  assert.equal(denied.result.outcome.reason, 'already_lit');
  const afterReplay = await b.read();
  assert.deepEqual(compasses(afterReplay), compasses(lit));
  await b.close();
  console.log('Worker: checkpoint reload with one compass, replay returned original purchase and reward');

  // Advance only this test worker's clock. No edits to persisted records.
  const later = await boot(300000);
  const resumed = await later.read();
  assert.equal(resumed.tick, afterReplay.tick + 6);
  assert.equal(resumed.revision, afterReplay.revision + 1);
  assert.equal(resumed.island.catchUp, 6);
  assert.equal(resumed.island.lit, true);
  assert.deepEqual(compasses(resumed), compasses(lit));
  await later.close();
  const refreshed = await boot(300000);
  const again = await refreshed.read();
  assert.equal(again.tick, resumed.tick);
  assert.equal(again.island.catchUp, 0);
  await refreshed.close();
  console.log('Worker: offline catch-up capped at six ticks and committed once');

  // Keep a second tab open while the first receipt ages out. The award
  // bypasses the kernel's own command log and exercises the worker alone.
  const older = await boot();
  const writer = await boot();
  const start = await older.read();
  await writer.rpc('recover', {revision:start.revision,mode:'restart'}, 'character_active');
  for(let i=0;i<513;i++) await writer.send(intent('light_beacon'),'rejected');
  await older.rpc('receipt', light.id,'world_changed_in_other_tab');
  await older.rpc('submit', intent('rest'),'world_changed_in_other_tab');
  await older.close();
  const tail = await writer.read();
  await writer.close();
  const reloaded = await boot();
  await reloaded.rpc('receipt', light.id,'expired_receipt');
  await reloaded.rpc('submit', light,'expired_receipt');
  await reloaded.rpc('submit', buy,'expired_receipt');
  const final = await reloaded.read();
  assert.equal(final.revision,tail.revision);
  assert.deepEqual(compasses(final),compasses(tail));
  await reloaded.close();
  assert.deepEqual(errors, []);
  console.log('Worker: stale tab and evicted command replay blocked after 513 writes and reload');
} finally {
  await browser?.close();
  await rm(blank, { force: true });
  await rmdir(tmp);
}
