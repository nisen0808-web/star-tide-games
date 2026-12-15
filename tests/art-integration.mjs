// Builds a throwaway asset tree and tests the real Vite glob, image loader and map renderer.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build } from 'vite';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const tmp = await mkdtemp(join(root, '.art-test-'));
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  for (const name of ['src/engine', 'src/game', 'scripts/check-assets.mjs', 'assets.manifest.json']) {
    await cp(join(root, name), join(tmp, name), { recursive: true });
  }
  const tiles = join(tmp, 'src/assets/tile');
  await mkdir(tiles, { recursive: true });
  async function fixture(name, w, h) {
    const url = await page.evaluate(([w, h, name]) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fc5';
      ctx.fillRect(1, 1, w - 2, h - 2);
      return c.toDataURL('image/' + name.split('.').at(-1).toLowerCase().replace('jpg', 'jpeg'));
    }, [w, h, name]);
    await writeFile(join(tiles, name), Buffer.from(url.split(',')[1], 'base64'));
  }
  await fixture('rock.PNG', 192, 224); // double resolution, same logical size
  await fixture('crystal_0.wEbP', 192, 144);
  await fixture('water_0.JPG', 96, 96);
  await fixture('kelp_1.PnG', 96, 168);
  await fixture('barrel.png', 96, 116); // deliberately stalled
  await writeFile(join(tiles, 'coral.png'), 'invalid');
  await writeFile(join(tmp, 'index.html'), '<script type="module" src="/entry.ts"></script>');
  await writeFile(join(tmp, 'entry.ts'), [
    "import { art } from './src/game/art';",
    "import { assetsReady, loadedAssets } from './src/game/art/images';",
    "import { MapScene } from './src/engine/map';",
    'assetsReady.then(() => { window.fixture = { art, MapScene, keys: loadedAssets() }; });',
  ].join('\n'));
  const result = await build({ root: tmp, configFile: false, logLevel: 'error',
    build: { write: false, assetsInlineLimit: 0, minify: false } });
  const files = new Map(result.output.map(f => ['/' + f.fileName, f]));
  let stalled = false;
  await page.route('**/*', route => {
    const key = new URL(route.request().url()).pathname;
    if (key.startsWith('/assets/barrel-')) { stalled = true; return; }
    const f = files.get(key);
    if (!f) return route.abort();
    const contentType = f.type === 'chunk' ? 'text/javascript' : key === '/index.html' ? 'text/html'
      : 'image/' + key.split('.').at(-1).toLowerCase().replace('jpg', 'jpeg');
    return route.fulfill({ contentType, body: f.type === 'chunk' ? f.code : Buffer.from(f.source) });
  });
  await page.goto('https://art.test/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.fixture, null, { timeout: 7000 });
  assert(stalled, 'the image request must actually be pending');
  const check = await page.evaluate(() => {
    const { art, keys, MapScene } = window.fixture;
    const same = id => [0, 1, 2, 3].every(frame => art.tile(id, 0, frame) === art.tile(id, 0, 0));
    const dom = document.createElement('canvas');
    const ctx = dom.getContext('2d');
    const draws = [];
    const draw = ctx.drawImage.bind(ctx);
    ctx.drawImage = (img, ...rect) => {
      if (img instanceof HTMLImageElement) draws.push([img.naturalWidth, ...rect]);
      draw(img, ...rect);
    };
    const scene = Object.assign(Object.create(MapScene.prototype), {
      game: { art, state: { party: [] }, time: 0.4 }, map: {}, camX: 0, camY: 0,
      w: 2, h: 1, ground: [[{ id: 'sand' }, { id: 'sand' }]], mask: [[0, 0]],
      over: [[{ id: 'rock' }, { id: 'crystal', frames: 2 }]],
      ents: [], followers: [], moveT: 1, busy: true, bannerT: 99,
    });
    scene.draw(ctx);
    return { keys: keys.sort(), draws, same: same('water') && same('kelp'),
      fallback: ['barrel', 'coral'].every(id => art.tile(id, 0, 0) instanceof HTMLCanvasElement) };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(check.keys, ['tile/crystal_0', 'tile/kelp_1', 'tile/rock', 'tile/water_0']);
  assert(check.same && check.fallback);
  assert.deepEqual(check.draws, [[192, 0, -8, 48, 56], [192, 24, -24, 96, 72]]);
  const manifestPath = join(tmp, 'assets.manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const objects = manifest.assets.filter(a => a.kind === 'tile-object');
  const sizes = await page.evaluate(ids => ids.map(id => window.fixture.art.objectSize(id)), objects.map(a => a.key.slice(5)));
  assert.deepEqual(sizes, objects.map(a => ({width: a.width / 2, height: a.height / 2})));

  // The checker must also inspect nonzero frames despite a valid base image.
  await fixture('crystal_1.WEBP', 384, 288);
  const inspect = (...args) => spawnSync(process.execPath, ['scripts/check-assets.mjs', ...args], { cwd: tmp, encoding: 'utf8' });
  const report = inspect();
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /⚠️ +tile\/rock/);
  assert.match(report.stdout, /⚠️ +tile\/crystal/);
  assert.match(report.stdout, /384×288/);
  assert.match(report.stdout, /✅ +tile\/kelp/);
  assert.match(report.stdout, /✅ +tile\/water/);
  assert.match(report.stdout, /⚠️ +tile\/coral/);
  // Isolate dimension checks from missing release artwork in the repository.
  for (const a of manifest.assets) if (a.tier === 1) a.tier = 2;
  await writeFile(manifestPath, JSON.stringify(manifest));
  await fixture('coral.png', 96, 128);
  await fixture('rock.PNG', 96, 112);
  assert.equal(inspect('--strict').status, 1, 'invalid second frame should fail strict validation');
  await fixture('crystal_1.WEBP', 192, 144);
  assert.equal(inspect('--strict').status, 0, 'exact sizes must satisfy strict validation');
  console.log('Asset integration OK. Stalled and broken loads, mixed case, partial animation, object scaling and validation.');
} finally {
  await browser.close();
  if (dirname(await realpath(tmp)) === root && basename(tmp).startsWith('.art-test-')) {
    await rm(tmp, { recursive: true });
  }
}

