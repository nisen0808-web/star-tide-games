// Exercise the real animation loop, map overlays and Web Audio graph in isolated Chromium.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
    contents: `
      export { Game, MapScene, MenuScene, BattleScene, createMember } from './engine';
      export { IslandScene } from './living/scene';
      export * as data from './game/data';
    `,
  },
  bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'spec',
});
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<body style="margin:0"><main></main></body>');
  await page.addScriptTag({ content: outputFiles[0].text });
  const result = await page.evaluate(async () => {
    const { Game, MapScene, MenuScene, BattleScene, createMember, IslandScene, data } = spec;
    const check = (ok, label) => { if (!ok) throw Error(label); };
    const near = (n, target) => check(Math.abs(n - target) < 1e-7, n + ' != ' + target);
    const mapDef = {
      id: 'island_village', name: 'Village', music: 'title', grid: Array(4).fill('.'.repeat(21)),
      legend: { '.': { ground: 'road' } }, entities: [{ id: 'npc', x: 5, y: 2, wander: true }],
    };
    const def = {
      ...data, saveKey: 'timing', maps: { [mapDef.id]: mapDef }, tiles: { road: { id: 'road' } },
      art: new Proxy({}, { get: () => () => null }),
    };
    const g = window.sessionGame = new Game(def, document.querySelector('main'));
    g.audio.setMuted(true);
    Object.assign(g.state, { map: mapDef.id, x: 10, y: 2, party: [createMember(def, 'lan', 1)] });
    const map = new MapScene(g);
    g.reset(map);

    // Feed frame timestamps to Game.start itself. Direct calls to tick() would miss a bad dt cap.
    const raf = window.requestAnimationFrame;
    let next, steps = 0, attacks = 0, draws = 0;
    window.requestAnimationFrame = cb => { next = cb; };
    const frame = seconds => next(g.last + seconds * 1000);
    const trial = map.api.action(() => ({
      step(dt, input) {
        near(dt, 1/60);
        ++steps;
        if (input.pressed('attack')) ++attacks;
      },
      draw() { ++draws; },
    }));
    g.start();
    g.input.tap('attack');
    for (let i = 0; i < 120; ++i) frame(1/12);
    const lowFps = { steps, attacks, draws, playTime: g.state.playTime };
    near(g.state.playTime, 10);
    near(g.time, 10);
    check(steps === 600 && attacks === 1 && draws === 120, '12 fps or repeated input');
    frame(3);
    check(steps === 615, '250 ms backlog cap');
    g.timeScale = 4;
    frame(1/60);
    check(steps === 619, 'debug speed');
    g.timeScale = 1;
    const beforeHidden = g.time;
    const visibility = hidden => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    visibility(true);
    frame(120);
    near(g.time, beforeHidden);
    g.last -= 60000;
    visibility(false);
    next(performance.now() + 1000/60);
    check(g.time - beforeHidden < 0.05, 'hidden interval replayed');
    frame(.1);
    near(g.state.playTime, 619/60);
    check(steps === 619, 'blur must pause the action scene');
    g.input.tap('confirm');
    frame(1/60);
    frame(1/60);
    check(steps === 620, 'resume once');
    g.pop();
    check(await trial === 'aborted', 'unexpected trial result');
    window.requestAnimationFrame = raf;
    delete document.hidden;

    const npc = map.ent('npc');
    Object.assign(npc, { fx: 4, mt: .26, wanderT: .1 });
    map.busy = true;
    map.bannerT = 0;
    const beforeDialog = g.state.playTime;
    const saying = map.api.say('测试对话');
    g.input.press('right');
    for (let i = 0; i < 5; ++i) g.tick(.1);
    g.input.release('right');
    near(g.state.playTime - beforeDialog, .5);
    near(map.bannerT, .5);
    check(npc.mt === 1 && npc.fx === npc.x && npc.wanderT === .1, 'NPC drift under dialogue');
    check(map.player.x === 10, 'player moved under dialogue');
    g.input.tap('confirm');
    g.tick(.1);
    await saying;
    const walking = map.walkEnt('npc', 'r', 1);
    g.tick(.25);
    near(npc.mt, .25); // the script's tween must not be advanced again by wander logic
    g.tick(.75);
    await walking;
    map.busy = false;
    const context = () => {
      g.canvas.dispatchEvent(new MouseEvent('contextmenu', { button: 2, cancelable: true }));
      g.tick(.01);
    };
    context();
    check(g.top instanceof MenuScene, 'RPG menu disabled');
    const beforeMenu = g.state.playTime;
    g.tick(.2);
    near(g.state.playTime - beforeMenu, .2);
    g.pop();
    const battle = new BattleScene(g, [Object.keys(data.enemies)[0]]);
    g.push(battle);
    const beforeBattle = g.state.playTime;
    for (let i = 0; i < 40; ++i) g.tick(.25);
    near(g.state.playTime - beforeBattle, 10);
    g.pop();
    const island = new IslandScene(g);
    g.reset(island);
    context();
    check(g.top === island && g.scenes.length === 1, 'Island opened the classic menu');
    island.blocked = true;
    return lowFps;
  });
  console.log('PASS 12fps x 10s, pause, NPC, menu, battle, island', result);

  // Browser gestures and actual oscillators. Master is muted, the track gains remain observable.
  const wait = fn => page.waitForFunction(fn, null, { timeout: 4000, polling: 25 });
  const suspend = () => page.evaluate(() => sessionGame.audio.ctx.suspend());
  const running = () => wait(() => sessionGame.audio.ctx?.state === 'running');
  await page.keyboard.press('ArrowLeft');
  await running();
  await wait(() => sessionGame.audio.ctx.currentTime > .3);
  const queued = await page.evaluate(() => {
    const a = sessionGame.audio;
    window.first = a.bus;
    a.playMusic('battle');
    window.second = a.bus;
    a.playMusic('calm');
    a.setMusicVolume(.4);
    return [first.notes.size, second.notes.size];
  });
  assert(queued.every(n => n > 0));
  await wait(() => !first.notes.size && !second.notes.size);
  const gains = await page.evaluate(() =>
    [first, second, sessionGame.audio.bus].map(bus => bus.output.gain.value));
  assert.deepEqual(gains, [0, 0, 1]);
  await suspend();
  await page.keyboard.press('ArrowRight');
  await running();
  await suspend();
  await page.mouse.click(400, 350);
  await running();
  assert.deepEqual(errors, []);
  console.log('PASS WebAudio, previous queued notes', queued, 'final gains', gains, 'key and pointer resume');
} finally {
  await browser.close();
}
