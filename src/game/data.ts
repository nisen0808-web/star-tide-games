// 《星潮遗歌》数据：角色、技能、共鸣技、道具、敌人、图块、音乐
// 世界观、人物与文本均为原创。

import type { ActorDef, ComboDef, EnemyDef, ItemDef, SkillDef, TileDef, TrackDef } from '../engine/types';

// ---------------- 角色 ----------------

export const actors: Record<string, ActorDef> = {
  lan: {
    id: 'lan',
    name: '洛岚',
    title: '拾潮人',
    bio: '汐栖镇最年轻的拾潮人，靠打捞潮水带上来的东西过活。嘴硬，手快，认准的事九条船也拉不回来。',
    base: { hp: 48, mp: 12, atk: 12, def: 7, mag: 5, res: 5, spd: 9 },
    growth: { hp: 9, mp: 2.5, atk: 2.2, def: 1.4, mag: 0.8, res: 1, spd: 1 },
    learn: [
      { level: 1, skill: 's_tideslash' },
      { level: 3, skill: 's_whirl' },
      { level: 4, skill: 's_heart' },
      { level: 5, skill: 's_pierce' },
    ],
    equip: { weapon: 'w_lan0', armor: 'a_0' },
    sprite: 'lan',
    portrait: 'lan',
  },
  jun: {
    id: 'jun',
    name: '钧',
    title: '机修师',
    bio: '镇上修船铺的学徒，和洛岚一起长大。相信世上没有修不好的机器，只有还没拆开看的机器。',
    base: { hp: 42, mp: 16, atk: 9, def: 6, mag: 10, res: 6, spd: 8 },
    growth: { hp: 8, mp: 2.5, atk: 1.6, def: 1.2, mag: 1.9, res: 1.1, spd: 0.9 },
    learn: [
      { level: 1, skill: 's_arc' },
      { level: 1, skill: 's_patch' },
      { level: 3, skill: 's_scan' },
      { level: 4, skill: 's_shock' },
      { level: 6, skill: 's_pulse' },
    ],
    equip: { weapon: 'w_jun0', armor: 'a_0' },
    sprite: 'jun',
    portrait: 'jun',
  },
  miyin: {
    id: 'miyin',
    name: '弥音',
    title: '听潮者',
    bio: '从深海漂上来的少女，醒来时只记得自己的名字和半支歌。她说，她听得见潮水在说话。',
    base: { hp: 36, mp: 24, atk: 5, def: 5, mag: 13, res: 9, spd: 10 },
    growth: { hp: 6.5, mp: 3.5, atk: 0.9, def: 1, mag: 2.2, res: 1.6, spd: 1.1 },
    learn: [
      { level: 1, skill: 's_spring' },
      { level: 1, skill: 's_frost' },
      { level: 3, skill: 's_clear' },
      { level: 4, skill: 's_chorus' },
      { level: 5, skill: 's_frostbloom' },
      { level: 7, skill: 's_return' },
    ],
    equip: { weapon: 'w_mi0', armor: 'a_0' },
    sprite: 'miyin',
    portrait: 'miyin',
  },
};

// ---------------- 技能 ----------------

const S = (s: SkillDef) => s;

export const skills: Record<string, SkillDef> = {
  // 洛岚
  s_tideslash: S({ id: 's_tideslash', name: '潮斩', desc: '借潮水的势头劈出一刀。潮属性，单体。', cost: 4, kind: 'phys', target: 'enemy', power: 1.4, element: 'tide', anim: 'tide' }),
  s_whirl: S({ id: 's_whirl', name: '回旋浪', desc: '转身横扫，卷起一圈浪。潮属性，敌方全体。', cost: 7, kind: 'phys', target: 'enemies', power: 0.85, element: 'tide', anim: 'tide' }),
  s_heart: S({ id: 's_heart', name: '逐浪之心', desc: '深吸一口气，三回合内力量提升。', cost: 5, kind: 'buff', target: 'self', power: 0, status: { id: 'atkUp', chance: 1, turns: 3 }, anim: 'buff' }),
  s_pierce: S({ id: 's_pierce', name: '破浪突', desc: '全力一刺，有机会打穿对方的防御。单体。', cost: 9, kind: 'phys', target: 'enemy', power: 2, status: { id: 'defDown', chance: 0.5, turns: 3 }, anim: 'slash' }),
  // 钧
  s_arc: S({ id: 's_arc', name: '电弧', desc: '用改装的扳手放出一道电弧。雷属性，单体。', cost: 4, kind: 'magic', target: 'enemy', power: 1.3, element: 'volt', anim: 'volt' }),
  s_patch: S({ id: 's_patch', name: '应急修补', desc: '手边有什么用什么，先把伤口处理了。回复单体少量生命。', cost: 4, kind: 'heal', target: 'ally', power: 1, anim: 'heal', field: true }),
  s_scan: S({ id: 's_scan', name: '弱点扫描', desc: '找出对方外壳上最薄的地方。四回合内降低单体防御。', cost: 5, kind: 'debuff', target: 'enemy', power: 0, status: { id: 'defDown', chance: 1, turns: 4 }, anim: 'debuff' }),
  s_shock: S({ id: 's_shock', name: '震荡弹', desc: '扔出一枚自制的震荡弹，有机会让对方麻痹。单体。', cost: 7, kind: 'phys', target: 'enemy', power: 1.3, status: { id: 'stun', chance: 0.45, turns: 1 }, anim: 'hit' }),
  s_pulse: S({ id: 's_pulse', name: '过载脉冲', desc: '让电池过载一次。雷属性，敌方全体。', cost: 10, kind: 'magic', target: 'enemies', power: 1.1, element: 'volt', anim: 'volt' }),
  // 弥音
  s_spring: S({ id: 's_spring', name: '涌泉咏', desc: '轻声哼唱，让温暖的潮水漫过伤口。回复单体生命。', cost: 4, kind: 'heal', target: 'ally', power: 1.6, anim: 'heal', field: true }),
  s_frost: S({ id: 's_frost', name: '凝霜', desc: '把潮气凝成冰针。霜属性，单体。', cost: 4, kind: 'magic', target: 'enemy', power: 1.4, element: 'frost', anim: 'frost' }),
  s_clear: S({ id: 's_clear', name: '清澄', desc: '洗去毒素与麻痹，也解除被削弱的状态。', cost: 3, kind: 'cure', target: 'ally', power: 0, anim: 'heal' }),
  s_chorus: S({ id: 's_chorus', name: '潮愈合唱', desc: '歌声引来一阵暖潮。回复我方全体生命。', cost: 10, kind: 'heal', target: 'allies', power: 0.9, anim: 'heal', field: true }),
  s_frostbloom: S({ id: 's_frostbloom', name: '霜华', desc: '让冰花在敌人脚下一齐绽开。霜属性，敌方全体。', cost: 9, kind: 'magic', target: 'enemies', power: 1, element: 'frost', anim: 'frost' }),
  s_return: S({ id: 's_return', name: '归潮', desc: '把倒下的同伴从潮水里唤回来。', cost: 14, kind: 'revive', target: 'ally', power: 0.5, anim: 'heal', field: true }),
  // 敌人
  e_sting: S({ id: 'e_sting', name: '麻痹刺', desc: '', cost: 0, kind: 'phys', target: 'enemy', power: 0.8, status: { id: 'stun', chance: 0.3, turns: 1 }, anim: 'hit' }),
  e_harden: S({ id: 'e_harden', name: '硬化', desc: '', cost: 0, kind: 'buff', target: 'self', power: 0, status: { id: 'defUp', chance: 1, turns: 3 }, anim: 'buff' }),
  e_dive: S({ id: 'e_dive', name: '俯冲', desc: '', cost: 0, kind: 'phys', target: 'enemy', power: 1.4, anim: 'slash' }),
  e_laser: S({ id: 'e_laser', name: '警戒光束', desc: '', cost: 0, kind: 'magic', target: 'enemy', power: 1.3, element: 'flame', anim: 'flame' }),
  e_alarm: S({ id: 'e_alarm', name: '警报', desc: '', cost: 0, kind: 'buff', target: 'allies', power: 0, status: { id: 'atkUp', chance: 1, turns: 3 }, anim: 'buff' }),
  e_glare: S({ id: 'e_glare', name: '蚀光', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 0.85, anim: 'dark' }),
  e_bite: S({ id: 'e_bite', name: '毒牙', desc: '', cost: 0, kind: 'phys', target: 'enemy', power: 1, status: { id: 'poison', chance: 0.5, turns: 3 }, anim: 'poison' }),
  e_crush: S({ id: 'e_crush', name: '巨螯粉碎', desc: '', cost: 0, kind: 'phys', target: 'enemy', power: 1.45, status: { id: 'defDown', chance: 0.35, turns: 2 }, anim: 'hit' }),
  e_spew: S({ id: 'e_spew', name: '蚀潮喷吐', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 0.95, element: 'tide', anim: 'tide' }),
  e_toll: S({ id: 'e_toll', name: '噬钟回响', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 1, status: { id: 'stun', chance: 0.18, turns: 1 }, anim: 'dark' }),
};

// ---------------- 共鸣技 ----------------

export const combos: ComboDef[] = [
  {
    id: 'c_frosttide',
    name: '霜潮裂',
    desc: '洛岚的刀锋裹上弥音的霜，一刀下去连浪花都冻住。霜属性，单体重击。',
    needs: ['s_tideslash', 's_frost'],
    result: { id: 'c_frosttide', name: '霜潮裂', desc: '', cost: 0, kind: 'phys', target: 'enemy', power: 2.6, element: 'frost', anim: 'frost' },
  },
  {
    id: 'c_storm',
    name: '雷雨',
    desc: '弥音唤来的潮气遇上钧的电弧，下成一场带电的雨。雷属性，敌方全体。',
    needs: ['s_arc', 's_spring'],
    result: { id: 'c_storm', name: '雷雨', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 1.9, element: 'volt', anim: 'volt' },
  },
  {
    id: 'c_vortex',
    name: '雷涡',
    desc: '回旋的浪里灌进过载的电流。雷属性，敌方全体重击。',
    needs: ['s_whirl', 's_pulse'],
    result: { id: 'c_vortex', name: '雷涡', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 2.6, element: 'volt', anim: 'volt' },
  },
  {
    id: 'c_starfall',
    name: '星潮崩落',
    desc: '三个人的力量叠在同一个浪头上。霜属性，敌方全体，威力极大。',
    needs: ['s_pierce', 's_shock', 's_frostbloom'],
    result: { id: 'c_starfall', name: '星潮崩落', desc: '', cost: 0, kind: 'magic', target: 'enemies', power: 3.4, element: 'frost', anim: 'frost' },
  },
];

// ---------------- 道具 ----------------

const I = (i: ItemDef) => i;

export const items: Record<string, ItemDef> = {
  i_dew: I({ id: 'i_dew', name: '潮露', desc: '清晨从礁石上收集的露水，带一点咸。回复 40 点生命。', type: 'consumable', price: 20, heal: 40 }),
  i_dew2: I({ id: 'i_dew2', name: '浓缩潮露', desc: '熬了一整夜的潮露。回复 120 点生命。', type: 'consumable', price: 60, heal: 120 }),
  i_candy: I({ id: 'i_candy', name: '星盐糖', desc: '用星潮季的盐做的硬糖，含着会头脑清醒。回复 20 点灵能。', type: 'consumable', price: 45, healMp: 20 }),
  i_shell: I({ id: 'i_shell', name: '醒神贝', desc: '凑近闻一下就能醒神。解除中毒、麻痹和被削弱的状态。', type: 'consumable', price: 25, cure: true }),
  i_core: I({ id: 'i_core', name: '复苏潮核', desc: '潮水深处结成的小核，握在手里是温的。让倒下的同伴站起来。', type: 'consumable', price: 150, revive: true }),
  // 武器
  w_lan0: I({ id: 'w_lan0', name: '旧潮刃', desc: '洛岚用惯了的短刀，刀柄缠着防滑的鱼线。', type: 'weapon', price: 40, stats: { atk: 3 }, users: ['lan'] }),
  w_lan1: I({ id: 'w_lan1', name: '礁钢刃', desc: '锻叔用礁石里炼出的钢打的刀，分量很足。', type: 'weapon', price: 180, stats: { atk: 7 }, users: ['lan'] }),
  w_lan2: I({ id: 'w_lan2', name: '霜纹刃', desc: '刀身上有一层化不掉的霜花。没人知道它在洞里躺了多久。', type: 'weapon', price: 500, stats: { atk: 12, mag: 2 }, users: ['lan'] }),
  w_jun0: I({ id: 'w_jun0', name: '生锈扳手', desc: '修船铺里随手拿的一把。', type: 'weapon', price: 30, stats: { atk: 2, mag: 1 }, users: ['jun'] }),
  w_jun1: I({ id: 'w_jun1', name: '脉冲扳手', desc: '钧画的图纸，锻叔打的坯子。握柄里塞了一节电池。', type: 'weapon', price: 200, stats: { atk: 6, mag: 4 }, users: ['jun'] }),
  w_mi0: I({ id: 'w_mi0', name: '贝壳短杖', desc: '码头的孩子们送给弥音的，顶上粘着一只海螺。', type: 'weapon', price: 30, stats: { mag: 2 }, users: ['miyin'] }),
  w_mi1: I({ id: 'w_mi1', name: '珊瑚法杖', desc: '一整枝红珊瑚磨成的杖，能把歌声传得更远。', type: 'weapon', price: 190, stats: { mag: 7 }, users: ['miyin'] }),
  // 防具
  a_0: I({ id: 'a_0', name: '帆布外套', desc: '旧船帆改的外套，结实，耐磨，不怎么好看。', type: 'armor', price: 30, stats: { def: 2 } }),
  a_1: I({ id: 'a_1', name: '鳞织背心', desc: '用大鱼的鳞片一片片缝起来的背心。', type: 'armor', price: 150, stats: { def: 5 }, users: ['lan', 'jun'] }),
  a_2: I({ id: 'a_2', name: '渊纹长袍', desc: '布料上的纹路和弥音舱体上的很像。', type: 'armor', price: 170, stats: { def: 3, res: 5 }, users: ['miyin'] }),
  // 饰品
  c_hp: I({ id: 'c_hp', name: '潮石护符', desc: '被潮水磨圆的石头，据说能保佑出海的人平安回来。', type: 'acc', price: 120, stats: { hp: 15 } }),
  c_spd: I({ id: 'c_spd', name: '钟砂耳坠', desc: '里面封着一撮旧钟上刮下来的铜砂，走路时会轻轻响。', type: 'acc', price: 300, stats: { spd: 4 } }),
  c_mp: I({ id: 'c_mp', name: '星潮结晶', desc: '星潮退去后留在滩上的结晶，握着它，心里会安静下来。', type: 'acc', price: 300, stats: { mp: 10 } }),
  // 贵重品
  k_core: I({ id: 'k_core', name: '钟芯', desc: '沉钟里取出的共鸣核，还在微微发烫。', type: 'key', price: 0 }),
};

// ---------------- 敌人 ----------------

export const enemies: Record<string, EnemyDef> = {
  jelly: {
    id: 'jelly',
    name: '潮蚀水母',
    stats: { hp: 22, mp: 0, atk: 8, def: 4, mag: 6, res: 3, spd: 7 },
    exp: 6,
    gold: 8,
    art: 'jelly',
    size: 120,
    weak: ['volt'],
    drops: [{ item: 'i_dew', chance: 0.25 }],
    skills: [
      { skill: '_attack', weight: 3 },
      { skill: 'e_sting', weight: 1, minTurn: 2 },
    ],
  },
  crab: {
    id: 'crab',
    name: '礁壳蟹',
    stats: { hp: 34, mp: 0, atk: 11, def: 10, mag: 2, res: 4, spd: 5 },
    exp: 9,
    gold: 12,
    art: 'crab',
    size: 120,
    weak: ['frost'],
    drops: [{ item: 'i_shell', chance: 0.2 }],
    skills: [
      { skill: '_attack', weight: 3 },
      { skill: 'e_harden', weight: 1 },
    ],
  },
  ray: {
    id: 'ray',
    name: '雾鳐',
    stats: { hp: 28, mp: 0, atk: 10, def: 5, mag: 6, res: 6, spd: 13 },
    exp: 8,
    gold: 10,
    art: 'ray',
    size: 130,
    weak: ['volt'],
    drops: [{ item: 'i_candy', chance: 0.12 }],
    skills: [
      { skill: '_attack', weight: 2 },
      { skill: 'e_dive', weight: 1 },
    ],
  },
  drone: {
    id: 'drone',
    name: '锈蚀哨机',
    stats: { hp: 52, mp: 0, atk: 17, def: 9, mag: 13, res: 8, spd: 9 },
    exp: 17,
    gold: 22,
    art: 'drone',
    size: 130,
    weak: ['volt'],
    resist: ['frost'],
    drops: [{ item: 'i_candy', chance: 0.2 }],
    skills: [
      { skill: '_attack', weight: 2 },
      { skill: 'e_laser', weight: 2 },
      { skill: 'e_alarm', weight: 1, minTurn: 2 },
    ],
  },
  angler: {
    id: 'angler',
    name: '蚀光鮟鱇',
    stats: { hp: 64, mp: 0, atk: 16, def: 7, mag: 17, res: 10, spd: 8 },
    exp: 20,
    gold: 24,
    art: 'angler',
    size: 140,
    weak: ['frost'],
    drops: [{ item: 'i_dew2', chance: 0.2 }],
    skills: [
      { skill: '_attack', weight: 2 },
      { skill: 'e_glare', weight: 2 },
    ],
  },
  lizard: {
    id: 'lizard',
    name: '盐晶蜥',
    stats: { hp: 46, mp: 0, atk: 18, def: 8, mag: 4, res: 6, spd: 12 },
    exp: 18,
    gold: 20,
    art: 'lizard',
    size: 120,
    weak: ['tide'],
    drops: [{ item: 'i_shell', chance: 0.3 }],
    skills: [
      { skill: '_attack', weight: 2 },
      { skill: 'e_bite', weight: 2 },
    ],
  },
  boss: {
    id: 'boss',
    name: '钟噬者',
    stats: { hp: 680, mp: 0, atk: 24, def: 14, mag: 18, res: 12, spd: 9 },
    exp: 300,
    gold: 400,
    art: 'boss',
    size: 330,
    weak: ['frost'],
    boss: true,
    enrage: { below: 0.4, actions: 2, message: '钟噬者的壳缝里迸出紫光——它发狂了！' },
    drops: [{ item: 'c_mp', chance: 1 }],
    skills: [
      { skill: 'e_crush', weight: 3 },
      { skill: 'e_spew', weight: 2 },
      { skill: '_attack', weight: 2 },
      { skill: 'e_harden', weight: 1, minTurn: 3 },
      { skill: 'e_toll', weight: 2, hpBelow: 0.4 },
    ],
  },
};

// ---------------- 图块 ----------------

const tileList: TileDef[] = [
  { id: 'deck' },
  { id: 'water', solid: true, frames: 4, water: true },
  { id: 'sea', solid: true, frames: 4, water: true },
  { id: 'shallow', frames: 4 },
  { id: 'sand' },
  { id: 'grass' },
  { id: 'cave' },
  { id: 'cavewall', solid: true },
  { id: 'wet', frames: 4 },
  { id: 'abyss', solid: true, frames: 4 },
  { id: 'metal' },
  { id: 'bridge' },
  { id: 'rock', solid: true, object: true },
  { id: 'coral', solid: true, object: true },
  { id: 'kelp', solid: true, object: true, frames: 4 },
  { id: 'crystal', solid: true, object: true, frames: 2 },
  { id: 'stalag', solid: true, object: true },
  { id: 'crate', solid: true, object: true },
  { id: 'barrel', solid: true, object: true },
  { id: 'lamp', solid: true, object: true, frames: 2 },
  { id: 'fence', solid: true, object: true },
  { id: 'planter', solid: true, object: true },
  { id: 'pillar', solid: true, object: true, frames: 2 },
];
export const tiles: Record<string, TileDef> = Object.fromEntries(tileList.map((t) => [t.id, t]));

// ---------------- 音乐（原创旋律，WebAudio 实时合成） ----------------

const rep = (s: string, n: number) => Array(n).fill(s).join(' ');
const arp = (a: string, b: string, c: string) => `${a}:0.5 ${b}:0.5 ${c}:0.5 ${b}:0.5 ${a}:0.5 ${b}:0.5 ${c}:0.5 ${b}:0.5`;

export const music: Record<string, TrackDef> = {
  title: {
    bpm: 76,
    loop: true,
    voices: [
      { wave: 'triangle', vol: 0.2, notes: 'E5:2 D5 C5 A4:3 -:1 C5:2 B4 A4 G4:3 -:1 A4:2 C5 E5 D5:3 -:1 C5 B4 A4 G4 A4:4' },
      { wave: 'sine', vol: 0.11, notes: [arp('A3', 'E4', 'A4'), arp('F3', 'C4', 'F4'), arp('C3', 'G3', 'C4'), arp('G3', 'D4', 'G4'), arp('F3', 'C4', 'F4'), arp('G3', 'D4', 'G4'), arp('E3', 'B3', 'E4'), arp('A3', 'E4', 'A4')].join(' ') },
      { wave: 'triangle', vol: 0.16, notes: 'A2:4 F2:4 C3:4 G2:4 F2:4 G2:4 E2:4 A2:4' },
    ],
  },
  town: {
    bpm: 112,
    loop: true,
    voices: [
      { wave: 'square', vol: 0.07, notes: 'E5 G5 C6:2 B5 G5 E5:2 F5 A5 C6:2 B5 A5 G5:2 E5 G5 C6:2 D6 C6 B5:2 A5 F5 G5 B5 C6:4' },
      { wave: 'triangle', vol: 0.12, notes: [arp('C4', 'E4', 'G4'), arp('C4', 'E4', 'G4'), arp('F4', 'A4', 'C5'), arp('G4', 'B4', 'D5'), arp('C4', 'E4', 'G4'), arp('G4', 'B4', 'D5'), arp('F4', 'A4', 'C5'), arp('C4', 'E4', 'G4')].join(' ') },
      { wave: 'triangle', vol: 0.17, notes: 'C3:2 G3:2 C3:2 G3:2 F3:2 C3:2 G3:2 D3:2 C3:2 G3:2 G3:2 D3:2 F3:2 G3:2 C3:2 G2 C3' },
    ],
  },
  field: {
    bpm: 124,
    loop: true,
    voices: [
      { wave: 'square', vol: 0.07, notes: 'D5:1.5 F5:0.5 A5:2 G5 F5 E5:2 F5:1.5 A5:0.5 C6:2 A5:3 -:1 Bb5:1.5 A5:0.5 G5:2 A5 G5 F5:2 E5 F5 G5 E5 D5:4' },
      { wave: 'triangle', vol: 0.11, notes: [arp('D4', 'F4', 'A4'), arp('C4', 'E4', 'G4'), arp('F4', 'A4', 'C5'), arp('F4', 'A4', 'C5'), arp('Bb3', 'D4', 'F4'), arp('F4', 'A4', 'C5'), arp('A3', 'C#4', 'E4'), arp('D4', 'F4', 'A4')].join(' ') },
      { wave: 'triangle', vol: 0.17, notes: 'D3 A3 D3 A3 C3 G3 C3 G3 F3 C3 F3 C3 F3 C3 A3 C3 Bb2 F3 Bb2 F3 F3 C3 F3 C3 A2 E3 A2 E3 D3 A3 D3:2' },
    ],
  },
  cave: {
    bpm: 70,
    loop: true,
    voices: [
      { wave: 'sine', vol: 0.2, notes: 'E4:2 -:1 G4 F#4:3 -:1 B4:2 -:1 A4 E4:4 G4:2 -:1 B4 A4:3 -:1 F#4:2 E4:2 E4:4' },
      { wave: 'triangle', vol: 0.07, notes: '-:0.5 B4:0.5 -:1 E5:0.5 -:1.5 -:0.5 A4:0.5 -:1 D5:0.5 -:1.5 -:0.5 B4:0.5 -:1 G5:0.5 -:1.5 -:0.5 F#4:0.5 -:1 B4:0.5 -:1.5' },
      { wave: 'triangle', vol: 0.18, notes: 'E2:8 C2:8 G2:8 B1:8' },
    ],
  },
  battle: {
    bpm: 152,
    loop: true,
    voices: [
      { wave: 'square', vol: 0.075, notes: 'A4:0.5 A4:0.5 C5:0.5 E5:0.5 A5 G5:0.5 E5:0.5 F5:0.5 F5:0.5 A5:0.5 C6:0.5 B5 G5 A4:0.5 A4:0.5 C5:0.5 E5:0.5 A5 B5:0.5 C6:0.5 D6 C6:0.5 B5:0.5 A5:2 E5:0.5 E5:0.5 G5:0.5 B5:0.5 E6 D6:0.5 B5:0.5 C6:0.5 C6:0.5 A5:0.5 F5:0.5 E5 D5 E5:0.5 G#5:0.5 B5:0.5 E6:0.5 D6 B5 A5:3 -:1' },
      { wave: 'sawtooth', vol: 0.045, notes: `${rep('A2:0.5 A2:0.5 A3:0.5 A2:0.5', 2)} ${rep('F2:0.5 F2:0.5 F3:0.5 F2:0.5', 2)} ${rep('A2:0.5 A2:0.5 A3:0.5 A2:0.5', 2)} ${rep('G2:0.5 G2:0.5 G3:0.5 G2:0.5', 2)} ${rep('E2:0.5 E2:0.5 E3:0.5 E2:0.5', 2)} ${rep('F2:0.5 F2:0.5 F3:0.5 F2:0.5', 2)} ${rep('E2:0.5 E2:0.5 E3:0.5 E2:0.5', 2)} ${rep('A2:0.5 A2:0.5 A3:0.5 A2:0.5', 2)}` },
      { wave: 'triangle', vol: 0.15, notes: 'A2:4 F2:4 A2:4 G2:4 E2:4 F2:4 E2:4 A2:4' },
    ],
  },
  boss: {
    bpm: 138,
    loop: true,
    voices: [
      { wave: 'square', vol: 0.075, notes: 'C5:1.5 Eb5:0.5 G5 F5:0.5 Eb5:0.5 D5:1.5 F5:0.5 Ab5:2 G5:1.5 Eb5:0.5 C6 Bb5:0.5 Ab5:0.5 G5:3 -:1 Ab5:1.5 G5:0.5 F5 Eb5:0.5 D5:0.5 Eb5:1.5 G5:0.5 C6:2 D6 C6:0.5 Bb5:0.5 Ab5 G5 C5:3 -:1' },
      { wave: 'sawtooth', vol: 0.05, notes: `${rep('C2:0.5 C3:0.5', 4)} ${rep('Bb1:0.5 Bb2:0.5', 4)} ${rep('Ab1:0.5 Ab2:0.5', 4)} ${rep('G1:0.5 G2:0.5', 4)} ${rep('F1:0.5 F2:0.5', 4)} ${rep('Ab1:0.5 Ab2:0.5', 4)} ${rep('G1:0.5 G2:0.5', 4)} ${rep('C2:0.5 C3:0.5', 4)}` },
      { wave: 'triangle', vol: 0.11, notes: `${rep('C4:0.5 Eb4:0.5 G4:0.5 Eb4:0.5', 2)} ${rep('Bb3:0.5 D4:0.5 F4:0.5 D4:0.5', 2)} ${rep('Ab3:0.5 C4:0.5 Eb4:0.5 C4:0.5', 2)} ${rep('G3:0.5 B3:0.5 D4:0.5 B3:0.5', 2)} ${rep('F3:0.5 Ab3:0.5 C4:0.5 Ab3:0.5', 2)} ${rep('Ab3:0.5 C4:0.5 Eb4:0.5 C4:0.5', 2)} ${rep('G3:0.5 B3:0.5 D4:0.5 B3:0.5', 2)} ${rep('C4:0.5 Eb4:0.5 G4:0.5 Eb4:0.5', 2)}` },
    ],
  },
  victory: {
    bpm: 132,
    loop: false,
    voices: [
      { wave: 'square', vol: 0.08, notes: 'C5:0.5 E5:0.5 G5:0.5 C6:1.5 -:0.5 A5:0.5 B5:0.5 C6:3' },
      { wave: 'triangle', vol: 0.16, notes: 'C3:1.5 G3:1.5 -:0.5 F3:0.5 G3:0.5 C3:3' },
    ],
  },
  calm: {
    bpm: 66,
    loop: true,
    voices: [
      { wave: 'sine', vol: 0.2, notes: 'G4:2 C5:2 E5:3 D5 C5:2 A4:2 G4:4 F4:2 A4:2 C5:3 B4 A4:2 B4:2 C5:4' },
      { wave: 'triangle', vol: 0.11, notes: [arp('C3', 'G3', 'E4'), arp('C3', 'G3', 'E4'), arp('F3', 'C4', 'A4'), arp('C3', 'G3', 'E4'), arp('F3', 'C4', 'A4'), arp('F3', 'C4', 'A4'), arp('G3', 'D4', 'B4'), arp('C3', 'G3', 'E4')].join(' ') },
    ],
  },
};
