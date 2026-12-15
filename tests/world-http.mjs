// Real loopback HTTP, session auth, command handlers, runtime ticks and player views.
// Only the transactional storage adapter is replaced here. No PostgreSQL coverage is implied.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { worldRoot } from '../scripts/world-root.mjs';

const require = createRequire(import.meta.url);
require.extensions['.ts'] = (mod, path) => {
  const compilerOptions = { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS };
  mod._compile(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions }).outputText, path);
};
const { DurableWorldPort, WorldHttpError } = require('../src/engine/world-http.ts');
const phyrex = require(resolve(worldRoot, 'index.js'));
const { createAccount, createSession, revokeSession } = require(resolve(worldRoot, 'core/account-session-engine.js'));

const worldId = 'http-test', playerId = 'observer';
let world = phyrex.createSampleWorld({ worldId, population: 2, commerce: 'starter' });
phyrex.createPlayerCharacter(world, playerId, { locationId: 'village' });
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
api.server.listen(0, '127.0.0.1');
await once(api.server, 'listening');
const options = { baseUrl: 'http://127.0.0.1:' + api.server.address().port + '/', token, worldId, playerId };
const port = new DurableWorldPort(options);
try {
  const before = await port.read();
  assert.equal(before.location.id, 'village');
  assert(!JSON.stringify(port).includes(token));
  await assert.rejects(port.receipt('unknown'), { code: 'command_not_found', status: 404 });
  const purchase = { id: 'buy:1', type: 'buy_item',
    payload: { shopId: 'shop_village_general', definitionId: 'cloth_robe' } };
  assert.equal((await port.submit(purchase)).status, 'pending');
  assert.equal((await port.receipt(purchase.id)).result, null);
  assert.equal((await port.read()).inventory.items.length, 0);
  await runtime.step();
  const reconnect = new DurableWorldPort(options);
  const bought = await reconnect.receipt(purchase.id);
  assert.equal(bought.result.status, 'completed');
  assert.deepEqual(await reconnect.submit(purchase), bought);
  await assert.rejects(port.submit({ ...purchase, type: 'rest' }), { code: 'command_id_conflict', status: 409 });
  const after = await reconnect.read();
  assert.equal(after.inventory.items.length, 1);
  assert.equal(after.character.resources.currency, before.character.resources.currency - 20);
  assert.equal(after.revision, before.revision + 1);
  const itemId = after.inventory.items[0].id;
  await port.submit({ id: 'equip:1', type: 'equip_item', payload: { itemId } });
  await runtime.step();
  assert.equal((await port.read()).inventory.equipment.armor, itemId);
  await port.submit({ id: 'move:1', type: 'move', payload: { locationId: 'forest' } });
  await runtime.step();
  assert.equal((await port.read()).location.id, 'forest');
  await port.submit({ id: 'move:2', type: 'move', payload: { locationId: 'lake' } });
  await runtime.step();
  const denied = await port.receipt('move:2');
  assert.equal(denied.status, 'applied');
  assert.equal(denied.result.status, 'rejected');
  assert.equal(denied.result.outcome.reason, 'not_neighbors');
  assert.equal((await port.read()).location.id, 'forest');
  revokeSession(world, token);
  await assert.rejects(port.read(), { status: 401, code: 'auth_required' });
  console.log('Durable HTTP + runtime with in-memory test store: commit, reconnect, idempotence, equipment, movement, rejection and revocation OK');
} finally {
  await api.close();
  await runtime.close();
}

const config = { ...options, baseUrl: 'https://example.invalid/proxy/' };
for (const baseUrl of ['http://example.invalid', 'https://user:pw@example.invalid', 'file:///tmp/', 'https://example.invalid/?key=x']) {
  assert.throws(() => new DurableWorldPort({ ...options, baseUrl }), { code: 'invalid_endpoint' });
}
await assert.rejects(port.receipt('..'), { code: 'invalid_identifier' });
const local = (mock, timeoutMs) => new DurableWorldPort({ ...config, timeoutMs, fetch: mock });
const mock = local(async (url, init) => {
  assert.equal(url, config.baseUrl + 'durable/worlds/http-test/commands/my%20id');
  assert.equal(init.headers.Authorization, 'Bearer ' + token);
  assert.equal(init.credentials, 'omit');
  assert.equal(init.redirect, 'error');
  return Response.json({ ok: false, error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': '2' } });
});
await assert.rejects(mock.receipt('my id'), { code: 'rate_limited', status: 429, retryAfterMs: 2000 });
const bad = local(async () => Response.json({ ok: true, data: { worldId, playerId, id: 'wrong' } }));
await assert.rejects(bad.receipt('expected'), { code: 'receipt_mismatch' });
await assert.rejects(bad.read(), { code: 'invalid_response' });
const mismatched = local(async () => Response.json({ ok: true, data: {
  worldId, playerId, id: 'correct', status: 'applied',
  result: { status: 'completed', outcome: { ok: true, completed: true, commandId: 'different' } },
} }));
await assert.rejects(mismatched.receipt('correct'), { code: 'invalid_response' });
const malformed = phyrex.playerStateView(world, revision, playerId);
malformed.inventory.shops = [{ id: 'missing-stock', name: 'Broken', locationId: 'forest' }];
await assert.rejects(local(async () => Response.json({ ok: true, data: malformed })).read(), { code: 'invalid_response' });
const fails = local(async () => { throw new Error(token); });
await assert.rejects(fails.read(), e => e instanceof WorldHttpError && e.message === 'network_error' && !JSON.stringify(e).includes(token));
const slow = local((_, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error()))), 10);
await assert.rejects(slow.read(), { code: 'timeout' });
await assert.rejects(local(() => new Promise(() => {}), 10).read(), { code: 'timeout' });
console.log('Durable HTTP transport: endpoints, URL encoding, headers, mismatches, backoff, redaction and timeout OK');
