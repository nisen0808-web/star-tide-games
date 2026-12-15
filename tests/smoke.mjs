// 冒烟测试：打开构建产物，开始新游戏，把开场跑完，确认没有报错并且队伍、地图状态正确。
// 准备：npm i -D playwright && npx playwright install chromium ；然后 npm run build && npm run test:smoke
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('没有找到 playwright。先执行：npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const html = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist', 'index.html');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('file://' + html);
await page.waitForFunction(() => window.__game && window.__game.scenes.length > 0);
await page.keyboard.press('Enter'); // 新的旅程
await page.waitForTimeout(1000);
await page.evaluate(() => (window.__game.timeScale = 4));
const idle = () => page.evaluate(() => window.__game.scenes.length === 1 && window.__game.scenes[0].busy === false);
for (let i = 0; i < 400 && !(await idle()); i++) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(40);
}
const st = await page.evaluate(() => ({ map: window.__game.state.map, party: window.__game.state.party.map((m) => m.id), assets: window.__assets().length }));
await browser.close();

const ok = errors.length === 0 && st.map === 'town' && st.party.length === 2;
console.log(ok ? '通过' : '失败', JSON.stringify(st), errors);
process.exit(ok ? 0 : 1);
