// 汐栖镇 · 逐浪采晶。潮道、跳跃、收集与损伤都只存在于本轮试炼。
import type { ActionController, ActionControls } from '../engine/action';
import { TideField } from '../engine/field';
import type { Game } from '../engine/game';
import type { ScriptAPI } from '../engine/script';
import { COL, drawText } from '../engine/ui';
import { clamp } from '../engine/util';
import { ell, glow, poly, rr, vgrad, type Ctx } from './art/common';

const HZ = 60, LIMIT = 20 * HZ, GOAL = 8;
const laneX = (lane: number) => 640 + (lane - 2) * 213;
const BOARD_Y = 551;
const pauseButton = { x: 1100, y: 655, w: 150, h: 50 };
const BEAT = 94, FIRST = 106;
const crystals = [2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 2];
const gaps = [3, 3, 0, 1, 4, 2]; // 每两颗晶体来一浪；两次逆流要在缺口和跳跃之间做选择。
const mint = '#8dfff1', rose = '#ff839b', ink = '#071937';
const { sin, cos, PI } = Math;

export async function surfTrial(api: ScriptAPI) {
  const done = api.flag('surf_done') || api.state.field.flags.surfMedal === true || !!api.state.field.quests.surf?.paid;
  const tell = (line: string) => api.say(line, { speaker: '珠婆婆', portrait: 'granny', right: true });
  await tell(done
    ? '你那枚潮晶印还亮着呢。踏浪板在这里，想再滑一趟吗？这回可没有赏钱啦。'
    : '浪一来，潮晶就全漂走了。借你踏浪板，撑过 20 秒，采回 8 颗潮晶，我给你 30 潮币。');
  if (await api.choice([done ? '再练一趟' : '接下逐浪采晶', '改天再来'], true) !== 0) return;
  if (!done) api.state.field = TideField.accept(api.state.field, 'surf', 1).state;
  await tell('左右换道，碰到潮晶就能收下。红浪来了就钻缺口，或按空格跳过去。\n撞浪三次就得回岸，别逞强。');
  const trial = new SurfRide(api.game);
  const result = await api.action(() => trial, { hz: HZ, canEscape: true, pauseButton });
  if (result === 'aborted' || result === 'escape') return;
  if (result === 'lose') {
    await tell((trial.lives === 0 ? '浪把你送回来了。' : '退潮了。') +
      `这趟采到 ${trial.score} 颗，板子没坏，随时可以再试。`);
    return;
  }
  const mark = `一共 ${trial.score} 颗！`;
  if (done) {
    await tell(mark + '这片海，你可越来越熟了。');
    return;
  }
  api.state.field = TideField.progress(api.state.field, 'surf', 1).state;
  const reward = TideField.claim(api.state.field, 'surf', { flags: { surfMedal: true } });
  if (!reward.ok) return;
  api.state.field = reward.state;
  api.setFlag('surf_done');
  api.sfx('levelup');
  await api.gold(30);
  await tell(mark + '给，收好这枚潮晶印。以后来码头，踏浪板随你用。');
}

class SurfRide implements ActionController {
  private tick = 0;
  private lane = 2;
  private x = laneX(2);
  private held = 0;
  private jump = 0;
  private cooldown = 0;
  private hit = 0;
  private flash = 0;
  private scoopX = 0;
  private collected = new Set<number>();
  lives = 3;
  score = 0;
  constructor(private game: Game) {}

  step(_dt: number, input: ActionControls): 'win' | 'lose' | void {
    this.tick++;
    // 一次短按恰好一格，按住可连续划过相邻水道。
    const tap = Number(input.pressed('right')) - Number(input.pressed('left'));
    const move = Number(input.down('right')) - Number(input.down('left'));
    if (!move) this.held = 0;
    if (tap || (move && this.held === 0)) {
      this.lane = clamp(this.lane + (tap || move), 0, 4);
      this.held = tap ? 24 : 16;
    }
    this.held = Math.max(0, this.held - 1);
    this.x += clamp(laneX(this.lane) - this.x, -18, 18);
    this.jump = Math.max(0, this.jump - 1);
    this.cooldown = Math.max(0, this.cooldown - 1);
    if (input.pressed('dodge') && !this.cooldown) {
      this.jump = 42;
      this.cooldown = 63;
      this.game.audio.sfx('tide');
    }
    this.hit = Math.max(0, this.hit - 1);
    this.flash = Math.max(0, this.flash - 1);
    for (let i = 0; i < crystals.length; i++) {
      const dt = this.tick - (FIRST + BEAT * i);
      if (Math.abs(dt) <= 10 && !this.collected.has(i) && Math.abs(this.x - laneX(crystals[i])) < 70) {
        this.collected.add(i);
        this.score++;
        this.scoopX = this.x;
        this.flash = 28;
        this.game.audio.sfx('item');
      }
      if (i % 2 === 1 && dt === 0 && Math.abs(this.x - laneX(gaps[(i - 1) / 2])) > 98) {
        if (this.jump >= 4 && this.jump <= 39) this.game.audio.sfx('buff');
        else {
          this.hit = 35;
          this.lives--;
          this.game.audio.sfx('hit');
        }
      }
    }
    if (this.lives <= 0) return 'lose';
    if (this.tick === LIMIT) return this.score >= GOAL ? 'win' : 'lose';
  }

  draw(ctx: Ctx, alpha: number) {
    const frame = this.tick + alpha, t = frame / HZ;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 天空、角色沿用游戏的美术提供者，更换正式素材后会一起生效。
    this.game.art.drawBackground(ctx, 'title', t, 1280, 380);
    sea(ctx, t, this.lane);
    for (let i = crystals.length - 1; i >= 0; i--) {
      const until = FIRST + BEAT * i - frame;
      if (until > 112 || until < -34) continue;
      const depth = 1 - until / 112;
      const y = 218 + (BOARD_Y - 218) * depth ** 1.55;
      const k = 0.35 + depth * 0.65;
      if (i % 2 === 1) wave(ctx, gaps[(i - 1) / 2], y, k, t);
      if (!this.collected.has(i)) {
        const x = laneX(crystals[i]);
        glow(ctx, x, y - 30, 62 * k, '#55f9ff', 0.62);
        ell(ctx, x, y, k * 35, 6 * k, '#55ffdb77', mint, 1.7);
        crystal(ctx, x, y - k * (40 + 5 * sin(6 * t)), k);
      }
    }

    const up = sin((this.jump / 42) * PI);
    const bank = clamp((laneX(this.lane) - this.x) / 195, -1, 1);
    ell(ctx, this.x, BOARD_Y + 6, 65, 13, '#06143d88', '#87f9ff', 2);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18 + t * 1.7) % 1;
      ell(ctx, this.x + ((i % 2 ? -1 : 1) * (32 + 90 * a)), BOARD_Y + a * a * 56 - sin(a * PI) * 18,
        11 * (1 - a), 3 * (1 - a), '#e7ffffc0');
    }
    ctx.save();
    ctx.translate(this.x, BOARD_Y - up * 111 + sin(t * 7) * 3);
    ctx.rotate(0.24 * bank - 0.09 * up + sin(t * 4.5) * 0.036);
    ell(ctx, 0, 2, 66, 15, '#fb9350', ink, 3);
    ell(ctx, 0, -3, 65, 13, '#ffedc5', ink, 2);
    ell(ctx, 0, -3, 46, 9, '#25afbc');
    if (this.hit && this.hit % 8 >= 4) ctx.globalAlpha = 0.5;
    this.game.art.drawSprite(ctx, 'lan', 0, -4, bank > 0.12 ? 'right' : bank < -0.12 ? 'left' : 'down', 0, 1.55);
    ctx.restore();
    if (this.flash) burst(ctx, this.scoopX, BOARD_Y - 64, 1 - this.flash / 28);
    if (this.hit) {
      ctx.fillStyle = 'rgba(255,55,86,' + (this.hit * 0.006) + ')';
      ctx.fillRect(0, 0, 1280, 720);
      drawText(ctx, '撞浪  −1', this.x, BOARD_Y - 176, { align: 'center', color: '#ffcbcb', size: 26, bold: true });
    }
    this.hud(ctx);
  }
  private hud(ctx: Ctx) {
    rr(ctx, 30, 22, 290, 78, 15, '#091530dc', '#78d6ed88');
    drawText(ctx, '逐浪采晶', 54, 38, { size: 28, bold: true });
    drawText(ctx, '踏浪板', 55, 71, { size: 16, color: COL.dim });
    for (let i = 0; i < 3; i++) {
      const x = 196 + i * 36;
      poly(ctx, [x, 76, x - 14, 60, x - 11, 51, x - 6, 49, x, 55, x + 6, 49, x + 11, 51, x + 14, 60],
        i < this.lives ? rose : '#45506a', i < this.lives ? '#ffe5de' : '#8b94ad', 2);
    }
    const left = LIMIT - this.tick;
    const timeColor = left < 300 ? '#ff8f8f' : '#fff5ce';
    drawText(ctx, (left / HZ).toFixed(1) + ' 秒', 640, 28, { size: 31, bold: true, color: timeColor, align: 'center' });
    rr(ctx, 451, 73, 378, 9, 5, '#071527');
    if (left > 0) rr(ctx, 451, 73, 378 * left / LIMIT, 9, 5, timeColor);
    rr(ctx, 1041, 22, 209, 76, 15, '#091530dc', '#78d6ed88');
    crystal(ctx, 1082, 60, 0.8);
    drawText(ctx, `${this.score} / ${GOAL}`, 1171, 38, {
      size: 33, bold: true, color: this.score >= GOAL ? mint : '#ffffff', align: 'center',
    });
    rr(ctx, 0, 640, 1280, 80, 0, '#081630eb');
    drawText(ctx, '← →  换道', 53, 667, { bold: true, size: 22 });
    drawText(ctx, '空格 / X  跳浪', 233, 667, { bold: true, size: 22, color: this.cooldown ? COL.dim : mint });
    rr(ctx, 229, 701, 164 * (1 - this.cooldown / 63), 4, 2, mint);
    drawText(ctx, this.score >= GOAL ? '采集完成，稳住直到退潮！' : '穿过浪间缺口，收集 8 颗潮晶',
      730, 668, { size: 23, color: COL.gold, bold: true, align: 'center' });
    const { x, y, w, h } = pauseButton;
    rr(ctx, x, y, w, h, 10, '#172c4a', '#8dc4e886');
    drawText(ctx, 'Esc  暂停', x + w / 2, y + 12, { align: 'center', size: 21 });
  }
}

function sea(ctx: Ctx, t: number, lane: number) {
  ctx.fillStyle = vgrad(ctx, 216, 640, [[0, '#f4a17e'], [0.12, '#644a93'], [0.42, '#19538e'], [0.8, '#106483'], [1, '#082e62']]);
  ctx.fillRect(0, 216, 1280, 504);
  for (let j = 0; j < 120; j++) {
    const d = (j * 0.381966 + t * (0.035 + (j % 4) * 0.004)) % 1;
    const y = 218 + d * d * 447;
    const x = (j * 167 + sin(j * 3 + t * 1.7) * (4 + 33 * d) + 1280) % 1280;
    ell(ctx, x, y, 9 + 21 * d + 9 * cos(j + t), 1 + d * 1.3, j % 3 ? '#bdeeff4d' : '#f3a39b7a');
  }
  const x = laneX(lane);
  ctx.fillStyle = vgrad(ctx, 222, 640, [[0, '#2ee9df00'], [0.73, '#3affea2a'], [1, '#55f7f400']]);
  ctx.fillRect(x - 103, 220, 206, 420);
  for (let i = 0; i < 6; i++) {
    const at = laneX(i) - 106.5;
    poly(ctx, [at, 247, at, 635], undefined, '#96e8ff36', 1.5, false);
    for (let j = 0; j < 9; j++) {
      const d = ((j / 9 + t * 0.15) % 1) ** 1.4;
      ell(ctx, at, 237 + d * 402, 1 + d * 2, 1 + d * 5, '#b2f0ff8a');
    }
  }
  // 采集线始终与碰撞判定的板底平齐。
  for (let i = 0; i < 5; i++) {
    const cx = laneX(i);
    ell(ctx, cx, BOARD_Y, 84, 16, '#39f5f415', i === lane ? '#c7fff4ca' : '#80cdf888', 2);
  }
}

function wave(ctx: Ctx, gap: number, y: number, k: number, t: number) {
  const cx = laneX(gap);
  for (const [a, b] of [[0, cx - 98], [cx + 98, 1280]]) {
    const wavelet = (x: number) => y + k * (4 * sin(x / 19 + t * 4) + 3 * cos(x / 9 - t * 3));
    const foam = [], body = [];
    for (let x = a; x <= b; x += 6) {
      foam.push(x, wavelet(x));
      body.push(x, wavelet(x) - (33 + 7 * sin(x / 30 + t * 7)) * k);
    }
    poly(ctx, [a, y, ...body, b, y, b, y + 4, a, y + 4], '#ae375f', '#601f59', 2);
    poly(ctx, body, undefined, rose, 5 * k, false);
    poly(ctx, foam, undefined, '#fc8793', 14 * k, false);
    poly(ctx, foam, undefined, '#fff0d5', 4 * k, false);
    for (let x = a + 18; x < b; x += 34) {
      const f = (x / 27 + t * 1.7) % 1;
      ell(ctx, x + k * 5 * sin(t * 5 + x), y - (8 + 38 * f) * k, 4 * k, 2 * k, '#fff7eaac');
    }
  }
  for (const sign of [-1, 1]) {
    const x = cx + sign * 88;
    poly(ctx, [x, y - 24 * k, x - sign * 18 * k, y - 12 * k, x, y], undefined, mint, 5, false);
  }
}

function crystal(ctx: Ctx, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  poly(ctx, [0, -30, 20, -8, 14, 14, 0, 27, -14, 14, -20, -8], '#46c8ff', '#c5ffff', 3);
  poly(ctx, [0, -30, 20, -8, 0, -1, -20, -8], '#96ffe0');
  poly(ctx, [20, -8, 14, 14, 0, 27, 0, -1], '#5383ea');
  poly(ctx, [0, 27, -6, -5, 0, -30, 6, -5], '#e2ffff');
  poly(ctx, [9, -30, 11, -21, 21, -19, 11, -17, 9, -8, 7, -17, -3, -19, 7, -21], '#fff');
  ctx.restore();
}

function burst(ctx: Ctx, x: number, y: number, progress: number) {
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  for (let i = 0; i < 13; i++) {
    const a = 2 * PI * i / 13, d = (i % 2 ? 80 : 100) * Math.sqrt(progress);
    const dx = cos(a), dy = sin(a);
    poly(ctx, [x + d * dx, y + d * dy, x + (d + 19) * dx, y + (d + 19) * dy],
      undefined, i % 2 ? COL.gold : mint, 3.7, false);
  }
  drawText(ctx, '+1', x + 53, y - 42 - progress * 38, { color: mint, size: 36, bold: true });
  ctx.restore();
}

