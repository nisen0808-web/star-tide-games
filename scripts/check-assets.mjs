// 素材自检：对照 assets.manifest.json，列出每张图是否就位、尺寸比例和透明底是否符合要求。
// 用法：npm run assets:check        （只报告）
//       npm run assets:check -- --manifest （只检查源码引用和重复键，不要求图片已绘制）
//       npm run assets:check -- --strict   （级别 1 有缺失或已提供素材有问题时以非零状态退出）
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets.manifest.json'), 'utf8'));
const dir = join(root, manifest.root);
const strict = process.argv.includes('--strict');
const manifestOnly = process.argv.includes('--manifest');

// 读取《星潮遗歌》的静态引用。跳过注释、占位画法和依赖浏览器的 Vite 图片加载逻辑。
const required = new Set();
const frames = new Map();
const actorPortrait = new Map();
const literal = node => node && ts.isStringLiteralLike(node) ? node.text : undefined;
const add = (type, id) => { if (id) required.add(`${type}/${id}`); };
const gameDir = join(root, 'src/game');
const properties = Object.entries({
  sprite: 'sprite', prop: 'prop', ground: 'tile', over: 'tile', battleBg: 'bg', titleBg: 'bg', bg: 'bg',
});
const drawCalls = {
  drawSprite: 'sprite', drawProp: 'prop', drawBackground: 'bg', drawPanel: 'panel', drawEnemy: 'enemy',
};
function visit(node) {
  if (ts.isObjectLiteralExpression(node)) {
    const obj = Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(p => [p.name.text, p.initializer]));
    for (const [name, type] of properties) add(type, literal(obj[name]));
    add(obj.rect ? 'panel' : 'enemy', literal(obj.art));
    const id = literal(obj.id);
    const portrait = literal(obj.portrait);
    if (portrait) {
      add('portrait', portrait + '_normal');
      if (literal(obj.expr)) add('portrait', portrait + '_' + literal(obj.expr));
      if (id) {
        actorPortrait.set(id, portrait);
        // 菜单和战斗 HUD 使用这些表情。
        for (const expr of ['smile', 'sad', 'shut']) add('portrait', portrait + '_' + expr);
      }
    }
    if (id && ts.isArrayLiteralExpression(node.parent) && node.parent.parent.name?.text === 'tileList') {
      add('tile', id);
      frames.set('tile/' + id, Number(obj.frames?.text ?? 1));
    }
  }
  if (ts.isCallExpression(node)) {
    const fn = node.expression.name?.text ?? node.expression.text;
    const args = node.arguments;
    if (Object.hasOwn(drawCalls, fn)) add(drawCalls[fn], literal(args[1]));
    if (fn === 'tile') add('tile', literal(args[0]));
    const portrait = fn === 'talk' ? actorPortrait.get(literal(args[0])) :
      fn === 'drawPortrait' ? literal(args[1]) : undefined;
    if (portrait) add('portrait', portrait + '_' + (literal(args[2]) ?? 'normal'));
    // maps.ts 中的镇长对话由 hobb(text, expr) 包装。
    if (fn === 'hobb' && literal(args[1])) add('portrait', 'mayor_' + literal(args[1]));
  }
  ts.forEachChild(node, visit);
}
for (const name of ['data.ts', ...readdirSync(gameDir).filter(n => n.endsWith('.ts') && n !== 'data.ts')]) {
  visit(ts.createSourceFile(name, readFileSync(join(gameDir, name), 'utf8'), ts.ScriptTarget.Latest, true));
}
const known = new Set(), duplicates = new Set();
for (const { key } of manifest.assets) {
  if (known.has(key)) duplicates.add(key);
  known.add(key);
}
const missing = [...required].filter(key => !known.has(key));
console.log(`源码静态引用覆盖 ${required.size - missing.length}/${required.size}，清单共 ${known.size} 个不同的键。`);
if (missing.length) console.error('清单缺少源码引用的键：', missing.join(', '));
if (duplicates.size) console.error('清单重复键：', [...duplicates].join(', '));
if ((manifestOnly || strict) && (missing.length || duplicates.size)) process.exitCode = 1;
if (manifestOnly) process.exit(process.exitCode ?? 0);

function probe(file) {
  const b = readFileSync(file);
  if (b.length >= 33 && b.toString('latin1', 1, 4) === 'PNG' && b.toString('latin1', 12, 16) === 'IHDR') {
    const ct = b[25];
    // 调色板图是否透明要看 tRNS 块，这里简单搜一下
    const alpha = ct === 4 || ct === 6 || (ct === 3 && b.includes(Buffer.from('tRNS')));
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5), alpha: false };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.length >= 25 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const type = b.toString('latin1', 12, 16);
    if (type === 'VP8L' && b[20] === 0x2f) {
      const bits = b.readUInt32LE(21);
      return { w: (bits & 16383) + 1, h: ((bits >>> 14) & 16383) + 1, alpha: !!(bits & (1 << 28)) };
    }
    if (b.length >= 30 && type === 'VP8X')
      return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1, alpha: !!(b[20] & 16) };
    if (b.length >= 30 && type === 'VP8 ')
      return { w: b.readUInt16LE(26) & 16383, h: b.readUInt16LE(28) & 16383, alpha: false };
  }
  return { w: 0, h: 0, alpha: null };
}

// 直接读取目录，保留素材键大小写。只对扩展名作大小写无关匹配。
const supplied = new Map();
(function walk(d) {
  if (!existsSync(d)) return;
  for (const name of readdirSync(d)) {
    const f = join(d, name);
    if (statSync(f).isDirectory()) walk(f);
    else if (manifest.formats.includes(name.split('.').at(-1).toLowerCase())) {
      const key = relative(dir, f).replace(/\\/g, '/').replace(/\.[^.]+$/, '');
      if (!supplied.has(key)) supplied.set(key, []);
      supplied.get(key).push(f);
    }
  }
})(dir);

function inspect(a, file) {
  const p = probe(file);
  if (!p.w || !p.h) return ['无法读取图片尺寸，请检查文件格式'];
  const notes = [];
  if (a.kind === 'tile-object' && (p.w !== a.width || p.h !== a.height)) {
    notes.push(`物件清单尺寸为 ${a.width}×${a.height}，实际 ${p.w}×${p.h}，游戏仍按清单逻辑尺寸绘制`);
  } else if (a.width && a.height && Math.abs((p.w / p.h) / (a.width / a.height) - 1) > 0.03) {
    notes.push(`宽高比应为 ${a.width}:${a.height}，实际 ${p.w}×${p.h}`);
  } else if (p.w < a.width || p.h < a.height) {
    notes.push(`分辨率偏低：${p.w}×${p.h}，建议 ${a.width}×${a.height || '不限'}`);
  }
  if (a.kind === 'sprite' && (p.w % 3 || p.h % 4)) notes.push('行走图须能均分为 3 列 × 4 行');
  if (a.transparent && p.alpha === false) notes.push('需要透明底，但这张图没有透明通道');
  return notes;
}

const rows = [];
const aliases = new Set();
for (const a of manifest.assets) {
  const keys = [a.key];
  if (a.kind === 'portrait' && a.key.endsWith('_normal')) {
    keys.push(a.key.slice(0, -'_normal'.length));
  }
  for (let i = 0; i < (frames.get(a.key) ?? 0); i++) keys.push(`${a.key}_${i}`);
  for (const key of keys) aliases.add(key);
  const available = keys.filter(key => supplied.has(key));
  if (!available.length) { rows.push({ a, state: 'missing', notes: [] }); continue; }
  const notes = [];
  // 逐一核对所有实际帧。单张替换图可作为其余帧的静态兜底。
  for (const key of available) {
    const files = supplied.get(key);
    if (files.length > 1) notes.push(`${key} 有多个扩展名版本，请只保留一个`);
    for (const file of files) {
      for (const note of inspect(a, file)) notes.push(`${relative(root, file)} ${note}`);
    }
  }
  rows.push({ a, state: notes.length ? 'warn' : 'ok', notes });
}

const mark = { ok: '✅', warn: '⚠️ ', missing: '— ' };
let bad1 = 0;
for (const tier of [1, 2, 3]) {
  const list = rows.filter((r) => r.a.tier === tier);
  const ok = list.filter((r) => r.state === 'ok').length;
  console.log(`\n级别 ${tier}：${ok}/${list.length} 就位`);
  for (const r of list) {
    console.log(`  ${mark[r.state]} ${r.a.key.padEnd(26)} ${r.a.desc}${r.notes.length ? '\n       ' + r.notes.join('；') : ''}`);
    if (tier === 1 && r.state !== 'ok') bad1++;
  }
}

// 清单里没有的文件（多半是文件名写错了）
const extra = [...supplied.keys()].filter(key => !aliases.has(key));
if (extra.length) console.log(`\n下列文件未列入清单，请核对文件名或补充清单：\n  ${extra.join('\n  ')}`);

const total = rows.length, done = rows.filter((r) => r.state === 'ok').length;
console.log(`\n合计 ${done}/${total} 就位，${rows.filter((r) => r.state === 'warn').length} 张有问题。`);
if (strict && (bad1 || rows.some(r => r.state === 'warn'))) process.exit(1);
