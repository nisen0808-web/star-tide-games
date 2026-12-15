// 《星潮遗歌》第一章「早到的星潮」：地图与剧情
// 地图用一个小小的画格工具拼出来，剧情直接写成 async 脚本。

import type { EntityDef, MapDef } from '../engine/types';
import type { ScriptAPI } from '../engine/script';
import type { GameState } from '../engine/state';
import { surfTrial } from './surf';

// ---------------- 画格工具 ----------------

class Grid {
  rows: string[][];
  constructor(w: number, h: number, fill: string) {
    this.rows = Array.from({ length: h }, () => Array(w).fill(fill));
  }
  rect(x: number, y: number, w: number, h: number, ch: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.rows[j]?.[i] !== undefined) this.rows[j][i] = ch;
    return this;
  }
  put(ch: string, ...pts: [number, number][]) {
    for (const [x, y] of pts) if (this.rows[y]?.[x] !== undefined) this.rows[y][x] = ch;
    return this;
  }
  out(): string[] {
    return this.rows.map((r) => r.join(''));
  }
}

// ---------------- 通用事件 ----------------


/** 宝箱：没开和已开是两个物件，用开关切换 */
function chest(id: string, x: number, y: number, item: string, n = 1): EntityDef[] {
  const flag = `chest_${id}`;
  return [
    {
      id: `${flag}_c`,
      x,
      y,
      prop: 'chest',
      when: (s) => !s.flag(flag),
      script: async (api) => {
        api.sfx('chest');
        api.setFlag(flag);
        await api.give(item, n, true);
        await api.say(`打开了宝箱。获得了「${api.game.def.items[item].name}」${n > 1 ? ` ×${n}` : ''}！`);
      },
    },
    { id: `${flag}_o`, x, y, prop: 'chest_open', when: (s) => s.flag(flag), script: async (api) => api.say('箱子已经空了。') },
  ];
}

/** 潮标：免费回复全队 */
function tideMark(id: string, x: number, y: number): EntityDef {
  return {
    id,
    x,
    y,
    prop: 'save',
    script: async (api) => {
      api.sfx('heal');
      api.healAll();
      await api.say('潮标的光漫过全身，疲劳一下子退了下去。\n（全员的生命与灵能完全回复）');
      await api.say('想把进度记下来的话，打开菜单选择「记录」。');
    },
  };
}

const says = (speaker: string, lines: (s: GameState) => string[]) => async (api: ScriptAPI) => {
  for (const l of lines(api.state)) await api.say(l, { speaker });
};

// ---------------- 汐栖镇 ----------------

const townGrid = new Grid(34, 25, '~')
  .rect(10, 4, 20, 3, '.')
  .rect(4, 7, 26, 7, '.')
  .rect(30, 9, 4, 2, 's')
  .rect(14, 14, 4, 2, '.')
  .rect(8, 16, 18, 3, '.')
  .rect(14, 19, 4, 3, '.')
  .rect(4, 13, 9, 1, 'f')
  .rect(19, 13, 11, 1, 'f')
  .put('L', [10, 7], [22, 7], [9, 16], [24, 16], [17, 12])
  .put('p', [4, 7], [29, 7], [16, 4], [22, 4])
  .put('c', [8, 17], [25, 18], [13, 8])
  .put('b', [8, 18], [25, 17], [4, 12]);

const town: MapDef = {
  id: 'town',
  name: '汐栖镇',
  grid: townGrid.out(),
  legend: {
    '~': { ground: 'water' },
    '.': { ground: 'deck' },
    s: { ground: 'sand' },
    L: { ground: 'deck', over: 'lamp' },
    p: { ground: 'deck', over: 'planter' },
    c: { ground: 'deck', over: 'crate' },
    b: { ground: 'deck', over: 'barrel' },
    f: { ground: 'deck', over: 'fence' },
  },
  music: 'town',
  battleBg: 'bg_dock',
  backdrop: '#2590bb',
  entities: [
    // 建筑与摊位
    {
      id: 'inn',
      x: 11,
      y: 4,
      w: 4,
      h: 2,
      prop: 'inn',
      script: async (api) => {
        await api.say('潮歇屋，歇一晚 20 潮币。看你们这脸色，是该躺一躺了。', { speaker: '汐婆' });
        const c = await api.choice(['住一晚（20 潮币）', '不用了'], true);
        if (c !== 0) return;
        if (api.state.gold < 20) {
          await api.say('钱不够？……算了，下回一起给。今晚先睡吧。', { speaker: '汐婆' });
        } else api.state.gold -= 20;
        await api.fadeOut(0.6);
        api.healAll();
        api.sfx('heal');
        await api.wait(0.8);
        await api.fadeIn(0.6);
        await api.say('被窝里有晒过的味道。全员的生命与灵能完全回复了。');
      },
    },
    { id: 'house_a', x: 24, y: 4, w: 4, h: 2, prop: 'house_a', script: async (api) => api.say('门上挂着一串贝壳风铃。屋里的人大概去码头了。') },
    { id: 'house_b', x: 24, y: 11, w: 4, h: 2, prop: 'house_b', script: async (api) => api.say('窗台上晾着一排小鱼干。') },
    {
      id: 'tower',
      x: 18,
      y: 4,
      w: 3,
      h: 2,
      prop: 'belltower',
      when: (s) => !s.flag('bell_fixed'),
      script: async (api) => api.say('潮钟一动不动地悬着。本该发亮的钟芯，现在是黑的。'),
    },
    {
      id: 'tower_lit',
      x: 18,
      y: 4,
      w: 3,
      h: 2,
      prop: 'belltower_lit',
      when: (s) => s.flag('bell_fixed'),
      script: async (api) => {
        api.sfx('bell');
        await api.say('钟声一圈一圈地荡开，一直传到看不见的海面上。');
      },
    },
    {
      id: 'stall_item',
      x: 5,
      y: 9,
      w: 3,
      h: 2,
      prop: 'stall_item',
      script: async (api) => {
        await api.say('潮露、星盐糖，出门前带上几样，总没坏处！', { speaker: '阿椿', portrait: 'chun', expr: 'smile' });
        await api.shop('阿椿的杂货摊', ['i_dew', 'i_dew2', 'i_candy', 'i_shell', 'i_core', 'c_hp']);
      },
    },
    {
      id: 'stall_smith',
      x: 9,
      y: 9,
      w: 3,
      h: 2,
      prop: 'stall_smith',
      script: async (api) => {
        await api.say('刀要自己挑，价钱不讲。', { speaker: '锻叔', portrait: 'smith' });
        await api.shop('锻叔的铁器摊', ['w_lan1', 'w_jun1', 'w_mi1', 'a_1', 'a_2']);
      },
    },
    tideMark('town_mark', 22, 9),
    { id: 'sign', x: 28, y: 8, prop: 'sign', script: async (api) => api.say('路牌：\n「东　浅礁滩」　「北　钟楼」　「南　码头」') },
    { id: 'boat', x: 19, y: 19, w: 3, h: 2, prop: 'boat' },

    // 镇民
    // 码头东侧的选做试炼，不占用去钟楼或调查舱体的路。
    { id: 'surf_keeper', x: 21, y: 17, sprite: 'granny', dir: 'left', script: surfTrial },
    {
      id: 'mayor',
      x: 17,
      y: 6,
      sprite: 'mayor',
      script: async (api) => {
        const s = api.state;
        const hobb = (t: string, expr = 'normal') => api.say(t, { speaker: '霍伯镇长', portrait: 'mayor', expr, right: true });
        if (s.flag('bell_fixed')) {
          await hobb('钟又响了……多亏了你们三个。', 'smile');
          await hobb('至于洞里那扇门，等这一季星潮过去，我们再从长计议。');
          return;
        }
        if (s.flag('can_leave')) {
          await hobb('沉钟洞在浅礁滩的东北角。别逞强，撑不住就回来。');
          return;
        }
        if (s.flag('talked_mayor')) {
          await hobb('码头那边就拜托你们了！', 'angry');
          return;
        }
        await hobb('是洛岚和钧啊。看样子，你们也听说了。');
        await hobb('钟身没有裂，钟锤也好好的。坏的是里头的「钟芯」——它不亮了。', 'sad');
        await api.talk('jun', '钟芯？我听师傅说过，那是从老钟上拆下来的东西。');
        await hobb('没错。汐栖镇的第一口钟，三代人以前就沉在东边的洞里了。镇上的人管那里叫沉钟洞。');
        await hobb('老钟里应该还留着一枚钟芯。只是那地方……星潮一来，就成了潮蚀兽的窝。', 'sad');
        await api.talk('lan', '拾潮人的活儿，不就是去别人不敢去的地方捞东西吗。', 'smile');
        await hobb('……你这丫头，跟你娘一个脾气。拿着，路上用。', 'smile');
        await api.gold(200);
        await api.give('i_dew', 3);
        api.sfx('defeat');
        api.shake(0.6, 6);
        await api.wait(0.6);
        await api.say('——码头的方向传来了喊声！');
        await api.say('潮蚀兽！潮蚀兽爬上码头了——！', { speaker: '渔夫的声音' });
        await hobb('这么快就来了……！你们两个，快去！', 'surprise');
        api.setFlag('talked_mayor');
        api.setFlag('dock_alarm');
      },
    },
    {
      id: 'jun_npc',
      x: 15,
      y: 17,
      sprite: 'jun',
      when: (s) => !s.flag('jun_joined'),
    },
    {
      id: 'boy',
      x: 13,
      y: 11,
      sprite: 'boy',
      wander: true,
      script: says('阿澈', (s) => (s.flag('bell_fixed') ? ['当——当——我最喜欢钟的声音了！'] : ['钟不响，我娘就不让我去滩上捡贝壳了。', '洛岚姐，你会把钟修好的吧？'])),
    },
    {
      id: 'girl',
      x: 20,
      y: 11,
      sprite: 'girl',
      wander: true,
      script: says('小满', (s) => (s.flag('pod_opened') ? ['那个姐姐的头发，好像退潮以后的月光啊。'] : ['听说星潮来的晚上，整片海都是亮的。', '我还一次都没见过呢。'])),
    },
    {
      id: 'woman',
      x: 26,
      y: 8,
      sprite: 'woman',
      script: says('织网的阿姐', () => ['锻叔的刀是好刀，就是价钱一个潮币都不肯让。', '不过出门在外，身上的家伙可省不得。']),
    },
    {
      id: 'fisher',
      x: 11,
      y: 17,
      sprite: 'fisher',
      script: says('老渔夫', (s) =>
        s.flag('pod_opened')
          ? ['年轻时我跟搭档出海，一个撒网一个收线，手上得合着同一个拍子。', '你们打架也是一个道理。同一个回合里，各自使出对得上的招式，力气就能叠到一块儿去。', '这叫「共鸣」。那个白头发的丫头唱歌的时候，你试着跟上一刀看看。']
          : s.flag('dock_cleared')
            ? ['吓死人了……那些水母，往年可从不敢上岸。']
            : ['今年的网里净是些没见过的东西。', '潮早到了三年，海也跟着乱了套。'],
      ),
    },
    {
      id: 'guard',
      x: 29,
      y: 8,
      sprite: 'guard',
      script: says('守卫', (s) => (s.flag('can_leave') ? ['往东走就是浅礁滩。滩上的东西比镇里凶，小心脚下。'] : ['镇长有令，潮钟不响的时候，谁也不许出镇。'])),
    },

    // 出镇
    {
      id: 'exit_block',
      x: 30,
      y: 9,
      w: 1,
      h: 2,
      trigger: 'touch',
      when: (s) => !s.flag('can_leave'),
      script: async (api) => {
        await api.say('站住。镇长有令，潮钟不响的时候，谁也不许出镇。', { speaker: '守卫' });
        await api.walk('l');
      },
    },
    { id: 'exit', x: 33, y: 9, w: 1, h: 2, trigger: 'touch', when: (s) => s.flag('can_leave'), script: async (api) => api.teleport('reef', 1, api.state.y + 4, 'right') },

    // 码头遇袭
    {
      id: 'dock_fight',
      x: 14,
      y: 16,
      w: 4,
      h: 1,
      trigger: 'touch',
      when: (s) => s.flag('dock_alarm') && !s.flag('dock_cleared'),
      script: async (api) => {
        await api.talk('jun', '三只水母……！岚，它们怕电，我的「电弧」能打中弱点！', 'surprise');
        await api.say('【提示】用敌人害怕的属性攻击，伤害会大幅提高。\n在战斗里选择「技能」试试看。');
        await api.battle(['jelly', 'jelly', 'jelly'], { noEscape: true });
        api.setFlag('dock_cleared');
        await api.talk('lan', '呼……总算赶下去了。', 'smile');
        api.sfx('tide');
        api.shake(0.5, 4);
        await api.wait(0.5);
        await api.say('栈桥尽头的水面下，有什么东西在发光。它慢慢浮了上来。');
        await api.talk('jun', '那是……什么？一个，蛋？', 'surprise');
      },
    },
    {
      id: 'pod',
      x: 15,
      y: 20,
      w: 2,
      h: 2,
      prop: 'pod',
      when: (s) => s.flag('dock_cleared') && !s.flag('pod_opened'),
      script: async (api) => {
        await api.say('舱体表面的纹路一明一灭，像是在呼吸。');
        const c = await api.choice(['伸手碰一下', '还是算了'], true);
        if (c !== 0) return;
        api.sfx('chest');
        await api.fadeOut(0.5, '#dff6ff');
        api.setFlag('pod_opened');
        await api.fadeIn(0.8);
        await api.say('舱盖无声地滑开了。里面躺着一个少女。');
        await api.talk('miyin', '…………', 'shut', true);
        await api.talk('miyin', '……钟。', 'normal', true);
        await api.talk('lan', '她醒了！喂，你没事吧？你是从哪儿漂过来的？', 'surprise');
        await api.talk('miyin', '钟……在哭。在东边，水很浅的地方的下面。', 'sad', true);
        await api.talk('jun', '东边、水下面……她说的是沉钟洞？她怎么会知道？', 'surprise');
        await api.talk('miyin', '我……只记得名字。弥音。还有半支歌。', 'normal', true);
        await api.talk('miyin', '带我去。我听得见它。再晚，它就不会响了。', 'normal', true);
        await api.talk('lan', '行。反正我们本来就要去。跟紧了，弥音。', 'smile');
        api.join('miyin');
        api.setFlag('can_leave');
        api.sfx('levelup');
        await api.say('弥音加入了队伍。');
        await api.say('【提示】同一回合里，让不同的伙伴使出对得上的技能，会引发「共鸣技」。\n试试洛岚的「潮斩」配上弥音的「凝霜」。');
      },
    },
    { id: 'pod_open', x: 15, y: 20, w: 2, h: 2, prop: 'pod_open', when: (s) => s.flag('pod_opened'), script: async (api) => api.say('空了的舱体。内壁上的纹路已经暗了下去。') },
  ],
};

// ---------------- 浅礁滩 ----------------

const reefGrid = new Grid(44, 28, 'S')
  .rect(0, 12, 8, 4, '.')
  .rect(6, 8, 10, 12, '.')
  .rect(20, 4, 9, 10, '.')
  .rect(30, 18, 10, 7, '.')
  .rect(36, 8, 6, 12, '.')
  .rect(37, 5, 4, 3, '.')
  .rect(14, 10, 8, 6, ',')
  .rect(27, 12, 6, 10, ',')
  .rect(22, 5, 5, 4, 'g')
  .rect(8, 16, 4, 3, 'g')
  .rect(35, 2, 8, 3, 'W')
  .put('o', [38, 4], [39, 4])
  .put('r', [8, 9], [13, 18], [26, 10], [34, 23], [37, 13], [41, 16], [20, 4])
  .put('c', [7, 18], [13, 9], [21, 6], [33, 19], [40, 10], [31, 24], [28, 4])
  .put('k', [16, 11], [19, 14], [28, 15], [31, 13], [29, 20])
  .put('R', [17, 13], [30, 17]);

const reef: MapDef = {
  id: 'reef',
  name: '浅礁滩',
  grid: reefGrid.out(),
  legend: {
    S: { ground: 'sea' },
    '.': { ground: 'sand' },
    ',': { ground: 'shallow' },
    g: { ground: 'grass' },
    W: { ground: 'cavewall' },
    o: { ground: 'cave' },
    r: { ground: 'sand', over: 'rock' },
    c: { ground: 'sand', over: 'coral' },
    k: { ground: 'shallow', over: 'kelp' },
    R: { ground: 'shallow', over: 'rock' },
  },
  music: 'field',
  battleBg: 'bg_reef',
  backdrop: '#1a74a6',
  encounter: {
    minSteps: 12,
    maxSteps: 22,
    groups: [
      { enemies: ['jelly', 'jelly'], weight: 3 },
      { enemies: ['crab'], weight: 2 },
      { enemies: ['ray', 'jelly'], weight: 3 },
      { enemies: ['crab', 'jelly'], weight: 2 },
      { enemies: ['ray', 'ray'], weight: 2 },
      { enemies: ['crab', 'crab', 'jelly'], weight: 1 },
    ],
  },
  entities: [
    { id: 'to_town', x: 0, y: 12, w: 1, h: 4, trigger: 'touch', script: async (api) => api.teleport('town', 32, api.state.y <= 13 ? 9 : 10, 'left') },
    { id: 'to_cave', x: 38, y: 4, w: 2, h: 1, trigger: 'touch', script: async (api) => api.teleport('cave', 19, 27, 'up') },
    tideMark('reef_mark', 40, 7),
    { id: 'reef_sign', x: 6, y: 12, prop: 'sign', script: async (api) => api.say('路牌：\n「沉钟洞　由此向东，再向北」\n下面有一行歪歪扭扭的小字：「星潮季勿入」。') },
    ...chest('reef1', 24, 6, 'i_candy', 2),
    ...chest('reef2', 38, 23, 'c_hp'),
    ...chest('reef3', 10, 17, 'i_dew', 3),
  ],
};

// ---------------- 沉钟洞 ----------------

const caveGrid = new Grid(40, 30, '#')
  .rect(17, 24, 5, 5, '.')
  .rect(18, 19, 3, 5, '.')
  .rect(10, 14, 20, 5, '.')
  .rect(4, 15, 6, 2, '.')
  .rect(3, 8, 5, 8, '.')
  .rect(30, 15, 6, 2, '.')
  .rect(32, 8, 5, 8, '.')
  .rect(18, 9, 3, 5, '.')
  .rect(13, 2, 13, 7, 'm')
  .rect(13, 15, 5, 3, 'w')
  .rect(22, 15, 4, 2, 'a')
  .put('x', [10, 14], [29, 18], [17, 24], [3, 15], [36, 15], [3, 8], [36, 8])
  .put('t', [12, 18], [27, 18], [21, 28], [7, 12], [32, 12])
  .put('P', [13, 2], [25, 2], [13, 8], [25, 8], [16, 6], [22, 6]);

const cave: MapDef = {
  id: 'cave',
  name: '沉钟洞',
  grid: caveGrid.out(),
  legend: {
    '#': { ground: 'cavewall' },
    '.': { ground: 'cave' },
    w: { ground: 'wet' },
    a: { ground: 'abyss' },
    m: { ground: 'metal' },
    x: { ground: 'cave', over: 'crystal' },
    t: { ground: 'cave', over: 'stalag' },
    P: { ground: 'metal', over: 'pillar' },
  },
  music: 'cave',
  battleBg: 'bg_cave',
  backdrop: '#0b0d1c',
  dark: 0.5,
  encounter: {
    minSteps: 14,
    maxSteps: 26,
    groups: [
      { enemies: ['drone'], weight: 2 },
      { enemies: ['lizard', 'lizard'], weight: 3 },
      { enemies: ['angler'], weight: 2 },
      { enemies: ['drone', 'jelly', 'jelly'], weight: 2 },
      { enemies: ['angler', 'lizard'], weight: 2 },
      { enemies: ['drone', 'drone'], weight: 1 },
    ],
  },
  entities: [
    { id: 'to_reef', x: 17, y: 28, w: 5, h: 1, trigger: 'touch', script: async (api) => api.teleport('reef', 38, 5, 'down') },
    {
      id: 'cave_intro',
      x: 0,
      y: 0,
      trigger: 'auto',
      when: (s) => !s.flag('cave_intro'),
      script: async (api) => {
        api.setFlag('cave_intro');
        await api.talk('miyin', '……就在这里面。可是声音，比刚才更小了。', 'sad', true);
        await api.talk('jun', '这洞里的石头会发光啊……等等，墙里嵌着的不是石头，是旧时代的机器。', 'surprise');
        await api.talk('lan', '管它是石头还是机器。捞到钟芯就走。');
      },
    },
    tideMark('cave_mark', 21, 25),
    ...chest('cave1', 7, 9, 'w_lan2'),
    ...chest('cave2', 32, 9, 'c_spd'),
    ...chest('cave3', 28, 14, 'i_dew2', 2),
    ...valve('a', 5, 8),
    ...valve('b', 34, 8),
    {
      id: 'watergate',
      x: 18,
      y: 11,
      w: 3,
      h: 1,
      prop: 'watergate',
      when: (s) => !(s.flag('valve_a') && s.flag('valve_b')),
      script: async (api) => api.say('厚重的水闸挡住了去路。\n闸上接着两根管道，一根通向西边，一根通向东边。'),
    },
    // 首领战
    {
      id: 'boss_trigger',
      x: 18,
      y: 8,
      w: 3,
      h: 1,
      trigger: 'touch',
      when: (s) => !s.flag('boss_dead'),
      script: async (api) => {
        api.shake(0.8, 5);
        api.sfx('defeat');
        await api.wait(0.8);
        await api.say('沉钟斜卧在洞窟的尽头。一只比人还大的螯，从钟的背面慢慢伸了出来。');
        await api.talk('miyin', '它在吃钟的声音……所以镇上那口钟才会哑掉。', 'sad', true);
        await api.talk('lan', '吃声音的螃蟹？管它是什么——把钟还来！', 'angry');
        await api.battle(['boss'], { boss: true, bg: 'bg_boss' });
        api.setFlag('boss_dead');
        await api.talk('jun', '赢、赢了……我的扳手都打弯了。', 'smile');
        await api.talk('lan', '回去让锻叔给你敲直。走，去看看那口钟。', 'smile');
      },
    },
    {
      id: 'bell',
      x: 14,
      y: 3,
      w: 3,
      h: 2,
      prop: 'bell',
      script: async (api) => {
        const s = api.state;
        if (!s.flag('boss_dead')) return;
        if (s.flag('got_core')) {
          await api.say('老钟安静地躺着。钟腹里已经空了。');
          return;
        }
        await api.say('洛岚把手伸进钟腹，摸到了一枚发烫的圆核。');
        api.sfx('chest');
        await api.give('k_core');
        api.setFlag('got_core');
        await api.say('弥音轻轻哼起那半支歌。钟芯应和着，一点一点亮了起来。');
        api.sfx('bell');
        api.shake(1, 4);
        await api.wait(1);
        api.setFlag('gate_open');
        await api.say('——同一时刻，洞窟尽头的墙壁亮了。');
        await api.talk('jun', '墙……不对，那是一扇门！上面的纹路，和弥音那个舱一模一样！', 'surprise');
        await api.say('……第七潮门，确认。歌者归来。', { speaker: '？？？' });
        await api.talk('miyin', '歌者……是在说，我？', 'surprise', true);
        await api.talk('lan', '门只开了一条缝。里面……深得看不见底。');
        await api.talk('lan', '先回去。镇上的人还等着钟响呢。这扇门，跑不了。', 'smile');
        // 回镇，章末
        await api.fadeOut(1);
        api.setFlag('bell_fixed');
        api.state.addItem('k_core', -1);
        api.healAll();
        api.setMap('town', 18, 7, 'up');
        api.music('calm');
        // 分镜在地图上方，黑幕在所有场景上方。与开场一样，推入分镜的同时揭开黑幕。
        void api.fadeIn(0.8);
        await api.panels([
          [{ art: 'p_dawn', rect: [140, 60, 1000, 600], caption: '钟芯装回去的那一刻，潮钟响了。潮蚀兽像退潮一样，一只接一只沉回了海里。', from: 'fade' }],
          [{ art: 'p_door', rect: [140, 60, 1000, 600], caption: '而在东边的洞窟深处，那扇门还开着一条缝。门后的东西，认得弥音。', from: 'fade' }],
          [{ art: 'p_end', rect: [140, 60, 1000, 600], from: 'fade' }],
        ]);
        api.music('town');
        await api.fadeIn(1);
        api.sfx('bell');
        await api.say('你们三个，可算回来了！全镇的人都听见了。', { speaker: '霍伯镇长', portrait: 'mayor', expr: 'smile', right: true });
        await api.say('这是大家凑的一点心意。别推，拿着。', { speaker: '霍伯镇长', portrait: 'mayor', expr: 'smile', right: true });
        await api.gold(300);
        await api.talk('miyin', '钟不哭了。……谢谢你们，肯带我去。', 'smile', true);
        await api.say('第一章「早到的星潮」到此结束，感谢游玩！\n现在可以继续在镇上、礁滩和洞里自由行动。');
      },
    },
    { id: 'gate', x: 18, y: 2, w: 3, h: 1, prop: 'gate', when: (s) => !s.flag('gate_open'), script: async (api) => api.say('一面刻满纹路的金属墙。纹路里有微弱的光在流动。') },
    { id: 'gate_open', x: 18, y: 2, w: 3, h: 1, prop: 'gate_open', when: (s) => s.flag('gate_open'), script: async (api) => api.say('门缝里透出冷冷的光。现在还不是进去的时候。\n（后续章节敬请期待）') },
  ],
};

function valve(id: string, x: number, y: number): EntityDef[] {
  const flag = `valve_${id}`;
  return [
    {
      id: `${flag}_off`,
      x,
      y,
      prop: 'valve',
      when: (s) => !s.flag(flag),
      script: async (api) => {
        await api.say('一只生了锈的阀门。');
        const c = await api.choice(['用力转动它', '先不碰'], true);
        if (c !== 0) return;
        api.sfx('switch');
        api.setFlag(flag);
        if (api.flag('valve_a') && api.flag('valve_b')) {
          api.shake(0.9, 6);
          await api.wait(0.9);
          await api.say('洞窟深处传来沉重的摩擦声——水闸打开了！');
        } else await api.say('管道里响起了水流的声音。另一边应该还有一只阀门。');
      },
    },
    { id: `${flag}_on`, x, y, prop: 'valve_on', when: (s) => s.flag(flag), script: async (api) => api.say('阀门已经拧到底了。') },
  ];
}

export const maps: Record<string, MapDef> = { town, reef, cave };

// ---------------- 开场 ----------------

export async function intro(api: ScriptAPI) {
  api.music('calm');
  void api.fadeIn(0.8);
  await api.panels([
    [{ art: 'p_planet', rect: [140, 60, 1000, 600], caption: '行星「澜汐」。朝着太阳的一面是永昼，背着太阳的一面是永夜。', from: 'fade' }],
    [
      { art: 'p_town', rect: [60, 80, 560, 560], caption: '人们把家安在两者之间的暮光带上，住在随潮水漂流的浮屿上。', from: 'left' },
      { art: 'p_tide', rect: [660, 80, 560, 560], caption: '每隔十二年，深海会涌上一次发光的潮水。镇上的人叫它——「星潮」。', from: 'right' },
    ],
    [
      { art: 'p_bell', rect: [60, 80, 700, 560], caption: '星潮带来潮晶，也带来潮蚀兽。能让它们退回海里的，只有镇中心那口潮钟的声音。', from: 'top' },
      { art: 'p_early', rect: [800, 80, 420, 560], caption: '这一年，星潮比历书上早来了三年。', from: 'bottom' },
    ],
  ]);
  api.music('town');
  await api.fadeIn(1);
  await api.talk('lan', '呼——今天的潮退得真快。捞上来的东西倒是比上个月多。', 'smile');
  await api.talk('lan', '……奇怪。这个时辰，潮钟早该响了。');
  await api.walkEnt('jun_npc', 'dd', 7);
  await api.talk('jun', '岚！你可算回来了！', 'surprise', true);
  await api.talk('jun', '潮钟不响了。镇长敲了一早上，一点声音都没有。', 'sad', true);
  await api.talk('lan', '不响了？那口钟从我记事起，就没停过一天。', 'surprise');
  await api.talk('jun', '所以才出大事了啊！今年的星潮本来就早到了三年，钟要是再哑了……', 'sad', true);
  await api.talk('lan', '……潮蚀兽就能大摇大摆地爬上码头。走，去钟楼。', 'angry');
  api.setFlag('jun_joined');
  api.join('jun', 1);
  api.sfx('levelup');
  await api.say('钧加入了队伍。');
  await api.say('【提示】方向键移动，确认键对话与调查，取消键打开菜单。\n去北边钟楼找霍伯镇长。想试试逐浪采晶，也可以先去码头东边找珠婆婆。');
}

