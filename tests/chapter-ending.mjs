// After a single-file build: node tests/chapter-ending.mjs [path/to/index.html]
// Uses Playwright and CHROME_PATH, as in smoke.mjs.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const url = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../dist/index.html', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(url.href);
  await page.waitForFunction(() => window.__game?.top, null, { polling: 50 });
  const result = await page.evaluate(async () => {
    const g = window.__game;
    const text = new Set();
    const draw = g.ctx.fillText.bind(g.ctx);
    g.ctx.fillText = (line, ...args) => { text.add(line); draw(line, ...args); };
    async function tick(confirm = false) {
      if (confirm) g.input.tap('confirm');
      g.tick(0.1);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    }
    async function advanceUntil(done) {
      for (let i = 0; i < 240; i++) {
        if (done()) return;
        await tick(true);
      }
      throw Error('Story did not advance');
    }
    const idle = () => g.scenes.length === 1 && !g.top.busy;
    await advanceUntil(() => idle() && g.state.map === 'town');
    const startGold = g.state.gold;
    g.state.flags.boss_dead = true;
    const bell = async () => {
      g.top.load('cave', 15, 5, 'up');
      await tick(true);
      if (idle()) throw Error('Bell event did not start');
    };
    await bell();
    const pages = [];
    for (let i = 0; i < 3; i++) {
      await advanceUntil(() => g.top.pages?.[0]?.[0]?.art === 'p_dawn' && g.top.page === i);
      for (let j = 0; j < 10; j++) await tick();
      text.clear();
      for (let j = 0; j < 12; j++) await tick(); // one full blink of the page indicator
      const { art, caption } = g.top.pages[i][0];
      const { data } = g.ctx.getImageData(140, 60, 1000, 600);
      let lit = 0;
      for (let j = 0; j < data.length; j += 4) if (Math.max(data[j], data[j + 1], data[j + 2]) > 40) ++lit;
      const captionDrawn = !caption || [...text].some(line => line.startsWith(caption.slice(0, 6)));
      pages.push({ art, lit, fade: g.fade, captionDrawn, arrow: text.has('▼') });
      await tick(true);
    }
    await advanceUntil(() => idle() && g.state.map === 'town');
    const granted = g.state.gold - startGold;
    await bell();
    await advanceUntil(idle);
    return { pages, granted, total: g.state.gold - startGold, cores: g.state.count('k_core'), done: g.state.flag('bell_fixed') };
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(result.pages.map(p => p.art), ['p_dawn', 'p_door', 'p_end']);
  for (const p of result.pages) assert(p.lit > 10000 && p.fade === 0 && p.captionDrawn && p.arrow, p.art);
  assert.equal(result.done, true);
  assert.equal(result.cores, 0);
  assert.equal(result.granted, 300);
  assert.equal(result.total, 300);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
