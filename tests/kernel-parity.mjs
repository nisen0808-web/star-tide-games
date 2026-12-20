import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { worldRoot } from '../scripts/world-root.mjs';
import { bundleKernel } from '../scripts/build-kernel.mjs';

const require = createRequire(import.meta.url);
const sdk = require(worldRoot);
const hashes = require('../scripts/kernel-sha256.cjs');
for (const s of ['', 'abc', '潮汐🪸', ...[55,56,63,64,65,119,120,1000000].map(n => 'a'.repeat(n))]) {
  assert.equal(hashes.createHash('sha256').update(s).digest('hex'),
    createHash('sha256').update(s).digest('hex'));
}
const bundle = await bundleKernel('scripts/local-kernel.cjs', { globalName: 'Kernel' });
const worker = createContext({ TextEncoder });
const evaluate = code => runInContext(code, worker);
evaluate(bundle);
assert.equal(evaluate('typeof process + typeof require + typeof Buffer'), 'undefinedundefinedundefined');

const template = structuredClone(require(join(worldRoot, 'templates/tiny-island.json')));
template.templates[0].starterShops = ['island_village'];
const seed = sdk.createEngineWorldFromTemplate(template);
const player = 'observer';
sdk.createPlayerCharacter(seed, player, { locationId: 'island_village', name: '旅人' });
worker.seedJson = JSON.stringify(seed);
let world = JSON.parse(worker.seedJson);
evaluate('let world = JSON.parse(seedJson)');
function same(label, json, value) {
  const left = JSON.stringify(JSON.parse(json));
  const right = JSON.stringify(value);
  const digest = text => createHash('sha256').update(text).digest('hex');
  assert.equal(digest(left), digest(right), label);
}
let step = 0;
function check(type, payload, status = 'completed') {
  step++;
  const id = 'parity-' + step;
  if (type) {
    const intent = { id, type, payload };
    worker.input = JSON.stringify(intent);
    const node = sdk.submitPlayerIntent(world, player, intent);
    same('submit ' + id, evaluate("JSON.stringify(Kernel.submit(world, 'observer', JSON.parse(input)))"), node);
  }
  sdk.advanceDeterministicBatch(world, 1);
  evaluate('Kernel.advance(world)');
  if (type) {
    const node = sdk.getPlayerCommandResult(world, player, id);
    assert.equal(node.status, status);
    same('result ' + id, evaluate("JSON.stringify(Kernel.result(world,'observer',JSON.parse(input).id))"), node);
    assert.equal(evaluate("Kernel.result(world,'someone', JSON.parse(input).id)"), null);
  }
  same('view ' + id, evaluate("JSON.stringify(Kernel.view(world,1,'observer'))"), sdk.playerStateView(world, 1, player));
  same('full world ' + id, evaluate('JSON.stringify(world)'), world);
  console.log('Kernel parity:', type || 'idle', 'tick', world.tick);
}
check('buy_item', { shopId:'shop_island_village_general', definitionId:'cloth_robe' });
const robe = sdk.playerStateView(world, 1, player).inventory.items.find(i => i.definitionId === 'cloth_robe');
check('equip_item', { itemId: robe.id });
check('move', { locationId:'palm_beach' });
check('gather', { resource:'herbs' });
check('move', { locationId:'echo_cave' }, 'rejected');
world = JSON.parse(JSON.stringify(world));
evaluate('world = JSON.parse(JSON.stringify(world))');
check();
check('rest', {});
console.log('Browser kernel = world-engine ' + sdk.version + ' across ' + step + ' ticks including restore');

// Comparing serialized worlds alone would miss NaN on both sides (it becomes null).
const { createEvent } = require(join(worldRoot, 'core/schema'));
const { setRelationshipValue } = require(join(worldRoot, 'core/relationship-engine'));
const social = JSON.parse(worker.seedJson);
setRelationshipValue(social, 'islander_2', 'islander_0', 'trust', 60);
social.events.push(createEvent({
  id: 'parity-social', type: 'entity.interacted', actorIds: ['islander_0', 'islander_1'],
}));
worker.socialJson = JSON.stringify(social);
sdk.advanceDeterministicBatch(social, 1);
evaluate('const social = JSON.parse(socialJson); Kernel.advance(social)');
for (const state of [social, evaluate('social')]) {
  const change = state.memory.find(({ payload }) => payload?.reason === 'relationship.propagated'
    && payload.fromId === 'islander_2' && payload.toId === 'islander_1');
  assert.equal(change?.payload.changes.trust, 0.2);
  assert.equal(change?.payload.changes.affection, 0.2);
}
same('propagated relationship', evaluate('JSON.stringify(social)'), social);
console.log('Kernel parity: finite relationship changes on both sides');
