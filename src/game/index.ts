// 《星潮遗歌》游戏定义：把数据、地图、美术打包成引擎要的 GameDef

import type { GameDef } from '../engine/types';
import { createMember, type GameState } from '../engine/state';
import { actors, combos, enemies, items, music, skills, tiles } from './data';
import { intro, maps } from './maps';
import { art } from './art';

export const game: GameDef = {
  title: '星潮遗歌',
  subtitle: '第一章　早到的星潮',
  version: 'v0.1.0',
  saveKey: 'star-tide-rpg',
  actors,
  skills,
  combos,
  items,
  enemies,
  tiles,
  maps,
  music,
  art,
  titleBg: 'title',
  titleMusic: 'title',
  terms: {
    currency: '潮币',
    mp: '灵能',
    combo: '共鸣技',
    comboBook: '共鸣手册',
    stats: { mp: '灵能', atk: '力量', mag: '咏力', res: '抗性' },
  },
  system: { battleMusic: 'battle', bossMusic: 'boss', victoryMusic: 'victory', battleBg: 'bg_dock' },
  intro,
  newGame(s: GameState) {
    s.party = [createMember(game, 'lan', 1)];
    s.gold = 120;
    s.inventory = { i_dew: 2 };
    s.map = 'town';
    s.x = 15;
    s.y = 20;
    s.dir = 'up';
  },
};
