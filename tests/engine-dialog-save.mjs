// node tests/engine-dialog-save.mjs [dist/index.html] · 在独立 Chrome 上下文中运行单文件成品。
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const file = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../dist/index.html', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(file.href);
  await page.waitForFunction(() => window.__game?.top, null, { polling: 50 });
  const result = await page.evaluate(async () => {
    const g = window.__game;
    const Title = g.top.constructor;
    const texts = new Set();
    const draw = g.ctx.fillText.bind(g.ctx);
    g.ctx.fillText = (s, ...args) => { texts.add(s); draw(s, ...args); };
    const check = (ok, label) => { if (!ok) throw Error(label + ' ' + [...texts].join(' / ')); };
    async function tick(key, dt = .1) {
      texts.clear();
      if (key) g.input.tap(key);
      g.tick(dt);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    }
    async function press(...keys) { for (const k of keys) await tick(k); }
    const yes = 'confirm', no = 'cancel', down = 'down', up = 'up';
    const idle = () => g.scenes.length === 1 && g.top.api && !g.top.busy && g.fade === 0 && g.state.map === 'town';
    for (let i = 0; i < 240 && !idle(); i++) await tick(yes);
    check(idle(), '开场未完成');
    const map = g.top;
    const api = map.api;
    const say = api.say('甲\n乙\n丙\n丁\n戊\n己\n庚');
    await tick(yes, 1 / 60);
    check(g.top !== map && texts.has('甲') && texts.has('丙') && !texts.has('丁'), '首帧或第一页');
    await press(yes, yes);
    check(texts.has('丁') && texts.has('己') && !texts.has('庚'), '第二页');
    await press(yes, yes);
    check(texts.has('庚') && !texts.has('己'), '末页');
    await tick(yes);
    check(g.top === map, '末页无法关闭');
    await say;
    const long = Array.from({ length: 360 }, (_, i) => String.fromCodePoint(0x4e00 + i)).join('');
    const wrapped = api.say(long);
    let actual = '';
    for (let page = 0; g.top !== map && page < 10; page++) {
      await tick(yes);
      const lines = [...texts].filter(s => long.includes(s));
      check(lines.length > 0 && lines.length <= 3, '自动折行超出对话框');
      actual += lines.join('');
      await tick(yes);
    }
    check(g.top === map && actual === long, '分页丢字');
    await wrapped;
    const inn = map.ent('inn').def.script(api);
    await press(yes, yes, undefined);
    check(texts.has('汐婆') && [...texts].some(s => s.includes('歇一晚 20 潮币')) && texts.has('不用了'), '选项丢掉了问题');
    await tick(no);
    check(g.top === map && g.state.gold === 120, '取消住宿');
    await inn;
    const later = api.choice(['独立选项'], true);
    await tick();
    check(texts.has('独立选项') && !texts.has('汐婆'), '旧问题残留');
    await tick(no);
    await later;

    // 在菜单中对倒下的队员依次尝试普通药、复苏药、治疗技能和复活技能。
    api.join('miyin', 7);
    const [lan, , healer] = g.state.party;
    const mp = healer.mp;
    lan.hp = 0;
    g.state.inventory = { i_dew: 1, i_core: 1 };
    await press(no, down, yes, yes, yes);
    check(lan.hp === 0 && g.state.count('i_dew') === 1, '普通治疗药误用');
    await press(no, down, yes, yes);
    check(lan.hp === 19 && !g.state.count('i_core'), '复苏道具未生效');
    lan.hp = 0;
    await press(no, down, yes, yes, yes, undefined);
    check(texts.has('倒下的队员无法施放技能。'), '倒下提示');
    await press(no, down, down, yes, yes, up, up, yes);
    check(lan.hp === 0 && healer.mp === mp, '普通治疗技能误用');
    await press(no, down, down, down, down, down, yes, up, up, yes);
    check(lan.hp === 24 && healer.mp === mp - 14, '复活技能未生效');
    await tick(yes);
    check(lan.hp === 24 && healer.mp === mp - 14, '重复复活扣费');
    lan.hp = 0;
    await press(no, no, no, down, yes, yes, yes, yes);
    check(!lan.equip.weapon && lan.hp === 0, '卸装后自动复活');
    await press(no, no, down, down, yes);

    const key = g.def.saveKey + ':0';
    await tick(yes);
    const saved = localStorage.getItem(key);
    check(JSON.parse(saved).state.party[0].hp === 0, '空槽保存失败');
    g.state.gold = 777;
    await press(yes, undefined);
    check(texts.has('保留原记录'), '没有覆盖确认');
    await tick(yes);
    check(localStorage.getItem(key) === saved, '默认选项误覆盖');
    await press(yes, no);
    check(localStorage.getItem(key) === saved, '取消仍覆盖');
    const persist = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('quota', 'QuotaExceededError'); };
    try {
      await press(yes, down, yes, undefined);
      check([...texts].some(t => t.includes('（临时）')) && localStorage.getItem(key) === saved, '配额失败未标出临时记录');
    } finally {
      Storage.prototype.setItem = persist;
    }
    g.reset(new Title(g));
    await press(yes, yes);
    for (let i = 0; i < 15 && !idle(); i++) await tick();
    check(idle() && g.state.gold === 777 && g.state.party[0].hp === 0, '读取旧记录或强制复活');
    await press(no, down, down, down, down, down, yes, yes, down, yes);
    const fresh = localStorage.getItem(key);
    check(JSON.parse(fresh).state.gold === 777, '恢复后覆盖失败');

    const invalid = [
      d => d.v = 2, d => d.state.map = 'constructor', d => d.state.x = 9999,
      d => d.state.dir = 'north', d => d.state.party = [], d => d.state.party.push(null),
      d => d.state.party[0].id = 'not-found', d => d.state.party[0].skills = ['not-found'],
      d => d.state.party[0].equip = { weapon: 'i_dew' }, d => d.state.party[0].hp = -1,
      d => d.state.inventory = null, d => d.state.flags = [], d => d.state.playTime = 'unknown',
    ];
    for (const corrupt of invalid) {
      const data = JSON.parse(fresh);
      corrupt(data);
      localStorage.setItem(key, JSON.stringify(data));
      g.reset(new Title(g));
      await tick();
      check(texts.has('记录无法读取') && g.top.widgets[0].o.items[1].disabled, '坏档允许继续 ' + corrupt);
    }
    const legacy = JSON.parse(fresh);
    delete legacy.state.field;
    delete legacy.state.combos;
    legacy.state.flag = false;
    localStorage.setItem(g.def.saveKey + ':1', JSON.stringify(legacy));
    localStorage.setItem(key, '{');
    g.reset(new Title(g));
    await press(yes, undefined);
    check(texts.has('记录 1　无法读取') && g.top.widgets[0].o.items[0].disabled, '坏档展示错误');
    await press(down, yes);
    for (let i = 0; i < 15 && !idle(); i++) await tick();
    check(idle() && g.state.field.v === 1 && g.state.flag('jun_joined') && g.state.combos.length === 0, '旧版兼容');
    await press(no, down, down, down, down, down, yes, yes, undefined);
    check(texts.has('记录 1 无法读取，仍要覆盖吗？'), '损坏的槽位缺少覆盖确认');
    await press(down, yes);
    check(JSON.parse(localStorage.getItem(key)).state.gold === 777, '坏档覆盖失败');
    return { dialoguePages: 3, inn: true, fieldRevives: 2, temporaryGold: 777, corruptSlots: invalid.length + 1 };
  });
  assert.deepEqual(errors, []);
  console.log('PASS dialogue, field recovery and saves', result);
} finally {
  await browser.close();
}
