// node tests/battle-regressions.mjs (Node 20.6+). Keep native ESM initialization order.
import assert from 'node:assert/strict';
import { register } from 'node:module';

const loader = `
  import { readFile } from 'node:fs/promises';
  import ts from ${JSON.stringify(import.meta.resolve('typescript'))};
  const src = ${JSON.stringify(new URL('../src/', import.meta.url).href)};
  export function resolve(id, ctx, next) {
    if (ctx.parentURL?.startsWith(src) && id.startsWith('.') && !id.endsWith('.ts')) id += '.ts';
    return next(id, ctx);
  }
  export async function load(url, ctx, next) {
    if (!url.startsWith(src) || !url.endsWith('.ts')) return next(url, ctx);
    const compilerOptions = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 };
    const { outputText } = ts.transpileModule(await readFile(new URL(url), 'utf8'), { compilerOptions });
    return { format: 'module', source: outputText, shortCircuit: true };
  }
`;
register('data:text/javascript;base64,' + Buffer.from(loader).toString('base64'));
await import('../src/engine/game.ts');
await import('../src/engine/scenes.ts');
const { GameState, createMember, statsOf } = await import('../src/engine/state.ts');
const { BattleScene } = await import('../src/engine/battle.ts');
const { MenuScene } = await import('../src/engine/menu.ts');
const { actors, items, skills, combos, enemies } = await import('../src/game/data.ts');

const fighter = name => ({ name, max: { hp: 100, mp: 20 }, hp: 30, mp: 20, status: {}, skills: [], enemy: false });
const a = fighter('A'), b = fighter('B'), c = fighter('C');
const noop = () => {};
const state = new GameState();
const battle = Object.assign(Object.create(BattleScene.prototype), {
  game: { state, def: { items, skills, combos }, audio: { sfx: noop }, input: { down: () => false } },
  o: {}, party: [a, b], enemies: [], queue: [], fx: { spawn: noop },
  step: noop, stepBack: noop, wait: noop, popup: noop, say: noop, close: noop, pickTarget: list => list[0],
});

// Try the last item, cancel back through the second actor, then reassign the item.
async function plan(count, choices) {
  state.inventory = { i_dew: count };
  const remaining = [];
  battle.open = opts => ({
    wait() {
      assert(choices.length, 'unexpected menu prompt');
      const i = choices.shift();
      if (opts.title === '道具') {
        const item = opts.items[0];
        remaining.push(item.right);
        assert.equal(Boolean(item.disabled), item.right === '×0');
        assert(i < 0 || !item.disabled);
      }
      return i;
    },
  });
  const actions = await battle.command();
  assert.equal(choices.length, 0);
  assert.equal(state.count('i_dew'), count, 'planning must not mutate inventory');
  return { actions, remaining };
}
const one = await plan(1, [2, 0, 2, -1, 3]);
assert.deepEqual(one.remaining, ['×1', '×0']);
assert.deepEqual(one.actions.map(x => x.type), ['item', 'guard']);
const back = await plan(1, [2, 0, -1, 3, 2, 0]);
assert.deepEqual(back.remaining, ['×1', '×1']);
assert.deepEqual(back.actions.map(x => x.type), ['guard', 'item']);
const two = await plan(2, [2, 0, 2, 0]);
assert.deepEqual(two.remaining, ['×2', '×1']);
for (const action of two.actions) await battle.perform(action);
assert.equal(state.count('i_dew'), 0);

battle.party = [a, b, c];
c.hp = 0;
state.inventory = { i_core: 2 };
const revive = user => ({ type: 'item', user, item: items.i_core, target: c });
const cast = user => ({ type: 'skill', user, skill: skills.s_return, target: c });
await battle.perform(revive(a));
assert.equal(c.hp, 40);
await battle.perform(revive(b));
await battle.perform(cast(b));
assert.equal(state.count('i_core'), 1);
assert.equal(b.mp, 20);
assert.equal(c.hp, 40);
// A different fallen teammate remains a valid fallback.
a.hp = 0;
await battle.perform(cast(b));
assert.equal(a.hp, 50);
assert.equal(b.mp, 6);
a.hp = 0;
await battle.perform(revive(b));
assert.equal(a.hp, 40);
assert.equal(state.count('i_core'), 0);
console.log('PASS: native ESM, item reservations, cancellation, valid and stale revives');

// Exercise the actual command, settlement and field handlers. Only skip animations and timers.
const def = { actors, items, skills, combos, enemies };
function encounter() {
  const state = new GameState();
  state.party = [createMember(def, 'lan'), createMember(def, 'jun'), createMember(def, 'miyin', 7)];
  const game = {
    state, def, audio: { sfx: noop, playMusic: noop }, input: { down: () => false },
    system: {}, terms: { combo: '共鸣技', mp: '灵能' },
    rng: { pick: xs => xs[0], weighted: xs => xs[0], range: () => 1, chance: p => p === 1 },
    wait: noop, tween: noop,
  };
  const party = state.party.map(member => ({
    ...fighter(actors[member.id].name), member, skills: member.skills,
    hp: member.hp, mp: member.mp, max: statsOf(def, member), x: 0, y: 0, ox: 0,
  }));
  const boss = { ...fighter('Boss'), enemy: true, def: enemies.boss, max: enemies.boss.stats, hp: 220, mp: 0, alpha: 1 };
  const scene = Object.assign(Object.create(BattleScene.prototype), {
    game, o: {}, party, enemies: [boss], queue: [], newCombos: [], popups: [], fx: { spawn: noop },
    step: noop, stepBack: noop, wait: noop, say: noop, sayWait: noop, close: noop, pickTarget: list => list[0],
  });
  return { game, scene, boss, party };
}
for (const result of ['win', 'escape']) {
  const { game, scene, party: [lan] } = encounter();
  lan.hp = 0;
  await scene.finish(result);
  assert.equal(lan.member.hp, 0, result);
  assert.equal(lan.member.exp, 0);
  const menu = Object.assign(Object.create(MenuScene.prototype), { game });
  const caster = game.state.member('miyin');
  const mp = caster.mp;
  assert.equal(menu.useItem(items.i_dew, lan.member), false);
  if (result === 'win') {
    assert(menu.useItem(items.i_core, lan.member));
    assert.equal(lan.member.hp, 19);
  } else {
    assert(menu.castField(skills.s_return, caster, lan.member));
    assert.equal(lan.member.hp, 24);
    assert.equal(caster.mp, mp - 14);
  }
}
console.log('PASS: win and escape preserve KO, both field revives work');

// Both command orders and both speed orders. Cancelling the prompt must not grant consent.
for (const healerFirst of [true, false]) for (const healerFast of [true, false]) for (const merge of [false, true]) {
  const { game, scene, boss, party: [lan, jun, miyin] } = encounter();
  lan.hp = 10;
  const mp = [jun.mp, miyin.mp];
  scene.party = healerFirst ? [lan, miyin, jun] : [lan, jun, miyin];
  const choices = [3, 1, 0, 1, 0, -1, 0, Number(merge)];
  let prompts = 0;
  scene.open = opts => ({ wait() {
    assert(choices.length, 'unexpected menu');
    if (opts.title.includes('雷雨')) {
      prompts++;
      assert.equal(opts.start ?? 0, 0);
      assert.match(opts.items[0].label, /分别/);
      assert.match(opts.items[1].label, /放弃/);
    }
    return choices.shift();
  } });
  const [guard, first, second] = await scene.command();
  assert.equal(guard.type, 'guard');
  assert.equal(prompts, 2);
  assert.equal(choices.length, 0);
  assert.deepEqual([jun.mp, miyin.mp], mp);
  scene.queue = healerFast === healerFirst ? [first, second] : [second, first];
  for (const act of scene.queue) if (!act.done) await scene.perform(act);
  assert.deepEqual([jun.mp, miyin.mp], mp.map(n => n - 4));
  assert.equal(lan.hp, merge ? 10 : 48);
  assert(boss.hp < 220);
  assert.equal(game.state.combos.includes('c_storm'), merge);
}
{
  const { scene, boss, party: [lan, jun, miyin] } = encounter();
  lan.hp = 10;
  const first = { user: jun, type: 'skill', skill: skills.s_arc, target: boss };
  const second = { user: miyin, type: 'skill', skill: skills.s_spring, target: lan };
  scene.queue = [first, second];
  assert.equal(scene.findCombo(first), null, 'implicit recovery replacement forbidden');
  scene.queue = [first, { ...first, user: lan, skill: skills.s_tideslash }, { ...second, skill: skills.s_frost }];
  assert.equal(scene.findCombo(scene.queue[1]).combo.id, 'c_frosttide', 'offensive combo unchanged');
}
console.log('PASS: protected healing, explicit combo selection, cancellation, automatic offensive combo');

{
  const { scene, boss, party: [lan] } = encounter();
  const base = scene.atk(lan);
  scene.apply([lan], skills.s_heart, lan, false);
  for (let round = 1; round <= 3; round++) {
    await scene.endRound();
    assert(scene.atk(lan) > base, 'expected full attack bonus on turn ' + round);
  }
  await scene.endRound();
  assert.equal(scene.atk(lan), base);
  const poison = { ...skills.e_bite, status: { id: 'poison', turns: 3, chance: 1 } };
  scene.apply([boss], poison, lan, false);
  const before = lan.hp;
  for (let i = 0; i < 4; i++) await scene.endRound();
  assert.equal(lan.hp, before - 3 * Math.floor(lan.max.hp * 0.06), 'poison ticks exactly three times');
  for (const target of [...scene.party, boss]) Object.assign(target, { hp: 1, status: { poison: 1 } });
  await scene.endRound();
  assert.equal(scene.checkEnd(), 'lose', 'simultaneous KO never returns an all-dead winning party');
}
{
  const { scene, boss, party: [lan, jun] } = encounter();
  const shock = { ...skills.s_shock, status: { id: 'stun', turns: 1, chance: 1 } };
  scene.apply([jun], shock, boss, false);
  await scene.endRound(); // boss had already moved
  const twice = async () => {
    scene.queue = Array.from({ length: boss.def.enrage.actions }, () => scene.enemyAction(boss, 2));
    for (const act of scene.queue) if (!act.done) await scene.perform(act);
    await scene.endRound();
  };
  const hp = lan.hp;
  await twice();
  assert.equal(lan.hp, hp, 'stun must stop both enraged actions');
  assert.equal(boss.status.stun, undefined);
  await twice();
  assert(lan.hp < hp, 'stun must expire');
}
{
  const { game, scene, boss } = encounter();
  boss.def = { ...boss.def, skills: [{ skill: 's_arc', weight: 1 }] };
  boss.mp = 4;
  scene.enraged = new Set();
  let round = 0;
  scene.command = () => ++round === 1 ? [] : 'flee';
  game.rng.chance = p => p >= 0.7;
  assert.equal(await scene.run(), 'escape');
  assert(scene.enraged.has(boss));
  assert.deepEqual(scene.queue.map(a => a.skill.id), ['s_arc', '_attack'], 'second action shares enemy MP budget');
  assert.equal(boss.mp, 0);
  assert.equal(scene.enemyAction(boss, 2).type, 'attack');
}
console.log('PASS: buff duration, poison, mutual KO, enraged stun, enemy MP');
