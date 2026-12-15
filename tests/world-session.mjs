// Node 22, no browser, network or database. Exercise the real journal + session with synthetic ports.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
require.extensions['.ts'] = (mod, file) => {
  const compilerOptions = { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS };
  mod._compile(ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions }).outputText, file);
};
const { WorldSession, browserJournal } = require('../src/engine/world-session.ts');
const { WorldHttpError, DurableWorldPort } = require('../src/engine/world-http.ts');
const view = (revision = 1, playerId = 'pilot') => ({ worldId: 'island', player: { id: playerId }, revision, tick: revision });
const applied = (id, status = 'completed') => ({
  id, status: 'applied', result: {
    status, outcome: { commandId: id, ok: status !== 'rejected', completed: status !== 'accepted' },
  },
});
const pending = id => ({ id, status: 'pending', result: null });
const records = new Map();
const storage = {
  getItem: key => records.get(key) ?? null,
  setItem: (key, value) => records.set(key, value),
  removeItem: key => records.delete(key),
};
const journal = () => browserJournal(storage, 'host/island/pilot');
const fresh = port => new WorldSession({ read: async () => view(), ...port }, journal(), 0);
const once = { submit: async () => assert.fail('Recovery must read the original receipt before any new submission') };

// LAN HTTP still offers getRandomValues, but does not expose randomUUID.
const cryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
const random = crypto.getRandomValues.bind(crypto);
try {
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:random}});
  const issued = new Set();
  const lan = fresh({submit: async cmd => {
    assert.match(cmd.id,/^tide-[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    assert.equal(journal().load().id,cmd.id);
    issued.add(cmd.id);
    return applied(cmd.id);
  }});
  for (let n=0;n<32;n++) await lan.act('work');
  assert.equal(issued.size,32);
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{}});
  await assert.rejects(lan.act('work'), /random_unavailable/);
  assert.equal(journal().load(),null);
  assert.equal(lan.unresolved,undefined);
} finally { Object.defineProperty(globalThis,'crypto',cryptoDescriptor); }

// An ambiguous response leaves the original ID locked, even across page reload.
const transmissions = [];
const token = 'test-session-credential';
const port = new DurableWorldPort({
  worldId: 'island', playerId: 'pilot', baseUrl: 'https://example.invalid', token,
  fetch: async (_url, opts) => {
    transmissions.push([opts.method, journal().load(), JSON.parse(opts.body)]);
    throw Error('response lost after admission');
  },
});
const first = new WorldSession(port, journal(), 0);
const payload = { locationId: 'beach' };
const lost = first.act('move', payload);
payload.locationId = 'cave';
await assert.rejects(lost, { code: 'network_error' });
const id = first.unresolved;
assert(id);
assert.deepEqual(journal().load(), { id, type: 'move', payload: { locationId: 'beach' } });
assert(!JSON.stringify([...records]).includes(token));
assert.equal(browserJournal(storage, 'host/island/someone-else').load(), null);
const reads = [];
const retry = fresh({ ...once, receipt: async key => {
  reads.push(key);
  return reads.length === 1 ? pending(key) : applied(key);
} });
assert.equal(retry.unresolved, id);
await assert.rejects(retry.act('rest'), /pending_command/);
const confirming = retry.resume();
assert(retry.sending);
await assert.rejects(retry.resume(), /pending_command/);
await assert.rejects(retry.act('work'), /pending_command/);
assert((await confirming).success);
assert.deepEqual(reads, [id, id]);
assert.deepEqual(transmissions, [['POST', { id, type: 'move', payload: { locationId: 'beach' } },
  { id, type: 'move', payload: { locationId: 'beach' } }]]);
assert.equal(records.size, 0);
await assert.rejects(retry.resume(), /no_command/);

// A receipt lookup never admits a replacement purchase, even after eviction.
const original = { id: 'receipt-a', type: 'buy_item', payload: { shopId: 'market', definitionId: 'coat', quantity: 1 } };
journal().save(original);
for (const [code, status] of [['world_not_found', 404], ['auth_required', 401], ['timeout', 0], ['service_unavailable', 503]]) {
  const uncertain = fresh({ ...once, receipt: async () => { throw new WorldHttpError(code, status); } });
  await assert.rejects(uncertain.resume(), { code, status });
  assert.throws(()=>uncertain.dismissMissing(original.id), /pending_command/);
  assert.deepEqual(journal().load(), original);
  assert(!uncertain.sending);
}
for (const [code,status] of [['command_not_found',404],['expired_receipt',410]]) {
  journal().save(original);
  const missing = fresh({ ...once,
    receipt: async key => { assert.equal(key, original.id); throw new WorldHttpError(code,status); },
  });
  assert.throws(()=>missing.dismissMissing(original.id), /pending_command/);
  await assert.rejects(missing.resume(), {code,status});
  assert.deepEqual(missing.current,view());
  assert.deepEqual(journal().load(),original);
  assert.throws(()=>missing.dismissMissing('different'), /pending_command/);
  await assert.rejects(missing.act('buy_item'), /pending_command/);
  missing.dismissMissing(original.id);
  assert.equal(records.size,0);
}
journal().save(original);
const unavailable = fresh({...once,
  receipt: async () => { throw new WorldHttpError('command_not_found',404); },
  read: async () => { throw new WorldHttpError('network_error'); },
});
await assert.rejects(unavailable.resume(), {code:'network_error'});
assert.throws(()=>unavailable.dismissMissing(original.id), /pending_command/);
assert.deepEqual(journal().load(),original);
journal().save(null);

// Only a definite pre-admission refusal unlocks the journal; a conflicting ID stays locked.
for (const [code, status, locked] of [
  ['invalid_command', 422, false],
  ['world_revision_changed', 409, false],
  ['command_id_conflict', 409, true],
  ['timeout', 0, true],
]) {
  const attempts = [];
  const unavailable = fresh({
    submit: async cmd => { attempts.push(cmd); throw new WorldHttpError(code,status); },
  });
  await assert.rejects(unavailable.act('work'), { code,status });
  assert.equal(attempts.length,1);
  const [saved] = attempts;
  assert.deepEqual(journal().load(), locked ? saved : null);
  assert.equal(unavailable.unresolved, locked ? saved.id : undefined);
  assert(!unavailable.sending);
  journal().save(null);
}

// The world committed the receipt, but the action itself may have failed.
const refused = fresh({ submit: async cmd => applied(cmd.id, 'rejected') });
const denial = await refused.act('move', { locationId: 'cave' });
assert.equal(denial.receipt.status, 'applied');
assert.equal(denial.success, false);
assert.equal(denial.receipt.result.outcome.ok, false);
assert.equal(records.size, 0);
const queueFull = fresh({ submit: async () => { throw new WorldHttpError('rate_limited', 429); } });
await assert.rejects(queueFull.act('rest'), { code: 'rate_limited' });
assert.equal(journal().load(), null);

// A committed action followed by a lost state read must be recoverable without another POST.
const interrupted = fresh({
  submit: async cmd => applied(cmd.id),
  read: async () => { throw new WorldHttpError('timeout'); },
});
await assert.rejects(interrupted.act('equip_item', { itemId: 'coat-1' }), { code: 'timeout' });
assert.equal(journal().load().id, interrupted.unresolved);
const reconnect = fresh({ ...once, receipt: async key => applied(key) });
assert((await reconnect.resume()).success);
assert.equal(records.size, 0);

// A slow read cannot overwrite a newer projection or switch world/player identities.
const old = Promise.withResolvers();
const replies = [old.promise, view(5), view(6, 'stranger'), { ...view(7), worldId: 'elsewhere' }];
const session = fresh({ read: async () => replies.shift() });
const late = session.refresh();
assert.equal((await session.refresh()).revision, 5);
old.resolve(view(2));
assert.equal((await late).revision, 5);
await assert.rejects(session.refresh(), /world_identity_changed/);
await assert.rejects(session.refresh(), /world_identity_changed/);
assert.deepEqual(session.current, view(5));

// A malformed transport receipt must neither unlock a new action nor report success.
for (const change of [
  r => { r.id = 'another'; },
  r => { r.result = null; },
  r => { r.result.status = 'invalid'; },
  r => { r.result.outcome = null; },
  r => { r.result.outcome.commandId = 'another'; },
  r => { r.result.outcome.ok = false; },
  r => { r.result.outcome.completed = false; },
  r => { r.status = 'pending'; },
  r => { r.status = 'unknown'; },
]) {
  const broken = fresh({
    submit: async cmd => { const r = applied(cmd.id); change(r); return r; },
    receipt: async () => assert.fail('malformed receipt should fail immediately'),
  });
  await assert.rejects(broken.act('train'), /receipt_mismatch|invalid_receipt/);
  assert(broken.unresolved);
  assert.equal(journal().load().id, broken.unresolved);
  assert.equal(broken.sending, false);
  assert.equal(broken.current, undefined);
  await assert.rejects(broken.act('train'), /pending_command/);
  journal().save(null);
}
console.log('WorldSession: admission, reload, read-only recovery, expired IDs, committed rejection, journal, stale reads and malformed receipts OK');
