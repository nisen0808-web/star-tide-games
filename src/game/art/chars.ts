// 《星潮遗歌》美术 · 角色（Q 版行走图 + 日系立绘）
// 每个角色只写一份外形参数 CharSpec，行走图和立绘都从它生成，保证两边长得一致。

import { ART_SCALE } from '../../engine/game';
import { shade, type Dir } from '../../engine/util';
import { LINE, cached, ell, poly, rr, vgrad, type Ctx } from './common';

type HairStyle = 'pony' | 'spiky' | 'long' | 'bob' | 'bun' | 'bald' | 'short';
type Acc = 'scarf' | 'goggles' | 'pearl' | 'cap' | 'beard' | 'band' | 'apron' | 'none';

export interface CharSpec {
  skin: string;
  hair: string;
  style: HairStyle;
  eye: string;
  top: string;
  trim: string;
  bottom: string;
  acc: Acc[];
  accColor?: string;
  /** 发梢渐变色 */
  tip?: string;
  /** 体型：小孩 0.82，壮汉 1.12 */
  build?: number;
}

export const CHARS: Record<string, CharSpec> = {
  // 主角团
  lan: { skin: '#f6cfae', hair: '#243a5e', style: 'pony', eye: '#e8963c', top: '#f4ead2', trim: '#ff8a4c', bottom: '#3d5a80', acc: ['scarf'], accColor: '#ff7a45' },
  jun: { skin: '#eec39b', hair: '#b98954', style: 'spiky', eye: '#3fae7a', top: '#34507c', trim: '#ffd35a', bottom: '#5b4a3c', acc: ['goggles'], accColor: '#ffd35a' },
  miyin: { skin: '#fbe9e2', hair: '#cfd3f2', style: 'long', eye: '#6f7bff', top: '#f3f7ff', trim: '#7fd4ff', bottom: '#b9c6ee', acc: ['pearl'], accColor: '#9fe8ff', tip: '#7fd4ff' },
  // 镇民
  mayor: { skin: '#e2b48f', hair: '#f0f0f0', style: 'bald', eye: '#4a6a8a', top: '#2c3e62', trim: '#e9c46a', bottom: '#2a2f45', acc: ['cap', 'beard'], accColor: '#22304f' },
  chun: { skin: '#f4cdb0', hair: '#7a4a3a', style: 'bun', eye: '#8a5a3a', top: '#7fbf8f', trim: '#ffffff', bottom: '#5a7a5f', acc: ['apron'], accColor: '#fff4dc' },
  smith: { skin: '#b98060', hair: '#2e2a2a', style: 'short', eye: '#5a3a2a', top: '#8a4a3a', trim: '#f0c040', bottom: '#3a3a44', acc: ['band'], accColor: '#e94f4f', build: 1.12 },
  granny: { skin: '#eecdb4', hair: '#cfcfd8', style: 'bun', eye: '#6a5a7a', top: '#9a7ab8', trim: '#f4e2ff', bottom: '#6a5a8a', acc: ['none'] },
  boy: { skin: '#f2c9a6', hair: '#5a4030', style: 'short', eye: '#3a6a9a', top: '#ffb24c', trim: '#ffffff', bottom: '#4a6a8a', acc: ['none'], build: 0.82 },
  girl: { skin: '#f8d8c2', hair: '#e88a6a', style: 'bob', eye: '#3fa07a', top: '#ff9fb5', trim: '#ffffff', bottom: '#d86a8a', acc: ['none'], build: 0.82 },
  fisher: { skin: '#d9a57c', hair: '#3a4a5a', style: 'short', eye: '#3a4a5a', top: '#4a9ab0', trim: '#ffffff', bottom: '#3a5a6a', acc: ['band'], accColor: '#ffffff' },
  guard: { skin: '#e8bf9a', hair: '#4a3a5a', style: 'short', eye: '#5a4a8a', top: '#5a6a9a', trim: '#c0d0f0', bottom: '#3a4466', acc: ['cap'], accColor: '#3a4a7a' },
  woman: { skin: '#f6d4bc', hair: '#3a2a4a', style: 'long', eye: '#8a4a7a', top: '#e8c06a', trim: '#ffffff', bottom: '#9a6a4a', acc: ['none'] },
};

// ---------------- Q 版行走图 ----------------

function chibi(ctx: Ctx, s: CharSpec, dir: Dir, frame: number) {
  const b = s.build ?? 1;
  ctx.save();
  ctx.scale(b, b);
  const side = dir === 'left' || dir === 'right';
  const flip = dir === 'left' ? -1 : 1;
  const boots = shade(s.bottom, -0.35);
  ell(ctx, 0, 0, 14, 4.5, 'rgba(10,20,50,0.3)');
  // 腿
  const lift = [0, 3, 0, 3][frame] ?? 0;
  if (side) {
    const sw = frame === 1 ? 5 : frame === 2 ? -5 : 0;
    rr(ctx, -4 - sw, -14, 8, 13, 3, shade(s.bottom, -0.15), LINE, 1.5);
    rr(ctx, -4 - sw, -5, 9 * 1, 5, 2, boots, LINE, 1.2);
    rr(ctx, -4 + sw, -14, 8, 13, 3, s.bottom, LINE, 1.5);
    rr(ctx, -4 + sw, -5, 9, 5, 2, boots, LINE, 1.2);
  } else {
    const l = frame === 1 ? lift : 0,
      r = frame === 2 ? lift : 0;
    rr(ctx, -9, -14, 8, 13 - l, 3, s.bottom, LINE, 1.5);
    rr(ctx, -9.5, -5 - l, 9, 5, 2, boots, LINE, 1.2);
    rr(ctx, 1, -14, 8, 13 - r, 3, s.bottom, LINE, 1.5);
    rr(ctx, 0.5, -5 - r, 9, 5, 2, boots, LINE, 1.2);
  }
  // 后发（长发、马尾在身体后面）
  const hair = s.hair,
    hairD = shade(hair, -0.25),
    hairL = shade(hair, 0.3);
  if (s.style === 'long') {
    if (dir === 'up') rr(ctx, -14, -52, 28, 36, 10, hair, LINE, 1.6);
    else if (side) rr(ctx, -15 * flip - (flip > 0 ? 0 : 12), -50, 12, 34, 6, hair, LINE, 1.6);
    else rr(ctx, -16, -50, 32, 32, 10, hairD, LINE, 1.6);
    if (s.tip && dir !== 'down') {
      ctx.fillStyle = s.tip;
      ctx.globalAlpha = 0.7;
      if (dir === 'up') ctx.fillRect(-12, -24, 24, 6);
      else ctx.fillRect(-15 * flip - (flip > 0 ? 0 : 12) + 1.5, -24, 9, 6);
      ctx.globalAlpha = 1;
    }
  }
  if (s.style === 'pony' && dir !== 'up') {
    const px = side ? -15 * flip : 13;
    ctx.beginPath();
    ctx.moveTo(px, -52);
    ctx.quadraticCurveTo(px + (side ? -12 * flip : 12), -44, px + (side ? -6 * flip : 7), -26);
    ctx.quadraticCurveTo(px + (side ? -1 * flip : 1), -36, px - (side ? -3 * flip : 3), -46);
    ctx.closePath();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // 身体
  const armSw = frame === 1 ? 2.5 : frame === 2 ? -2.5 : 0;
  if (!side) {
    rr(ctx, -15, -31 + armSw * 0.6, 6, 14, 3, s.top, LINE, 1.5);
    rr(ctx, 9, -31 - armSw * 0.6, 6, 14, 3, s.top, LINE, 1.5);
    ell(ctx, -12, -17 + armSw * 0.6, 2.6, 2.6, s.skin, LINE, 1.2);
    ell(ctx, 12, -17 - armSw * 0.6, 2.6, 2.6, s.skin, LINE, 1.2);
  }
  rr(ctx, -11, -33, 22, 22, 7, s.top, LINE, 1.6);
  ctx.fillStyle = s.trim;
  ctx.fillRect(-10, -17, 20, 3);
  if (dir === 'down') {
    ctx.fillStyle = shade(s.top, -0.12);
    ctx.fillRect(-1, -31, 2, 14);
  }
  if (s.acc.includes('apron') && dir !== 'up') rr(ctx, -7, -28, 14, 17, 3, s.accColor ?? '#fff', LINE, 1.2);
  if (side) {
    rr(ctx, -3 + armSw * 1.4, -31, 6, 14, 3, shade(s.top, -0.08), LINE, 1.5);
    ell(ctx, armSw * 1.4, -17, 2.6, 2.6, s.skin, LINE, 1.2);
  }
  if (s.acc.includes('scarf')) {
    rr(ctx, -10, -36, 20, 7, 3.5, s.accColor!, LINE, 1.4);
    if (dir !== 'down') {
      const sx = dir === 'up' ? 3 : -9 * flip;
      poly(ctx, [sx, -32, sx + (dir === 'up' ? 9 : -9 * flip), -22 + armSw, sx + (dir === 'up' ? 3 : -3 * flip), -22 + armSw], s.accColor!, LINE, 1.4);
    }
  }
  // 头
  const hy = -46;
  ell(ctx, 0, hy, 15, 14.5, s.skin, LINE, 1.6);
  if (dir === 'down') {
    for (const ex of [-6, 6]) {
      ell(ctx, ex, hy + 2, 2.7, 3.7, shade(s.eye, -0.35));
      ell(ctx, ex, hy + 3, 2, 2.4, s.eye);
      ell(ctx, ex - 0.8, hy + 0.6, 1, 1.2, '#fff');
    }
    ell(ctx, -9.5, hy + 6.5, 2.6, 1.5, 'rgba(255,120,120,0.35)');
    ell(ctx, 9.5, hy + 6.5, 2.6, 1.5, 'rgba(255,120,120,0.35)');
    if (s.acc.includes('beard')) {
      ctx.beginPath();
      ctx.moveTo(-10, hy + 6);
      ctx.quadraticCurveTo(0, hy + 24, 10, hy + 6);
      ctx.quadraticCurveTo(0, hy + 10, -10, hy + 6);
      ctx.fillStyle = '#f4f4f8';
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (side) {
    ell(ctx, 7.5 * flip, hy + 2, 2.3, 3.7, shade(s.eye, -0.35));
    ell(ctx, 7.8 * flip, hy + 3, 1.6, 2.4, s.eye);
    ell(ctx, 7 * flip, hy + 0.6, 0.9, 1.1, '#fff');
    ell(ctx, 10 * flip, hy + 6.5, 2.2, 1.4, 'rgba(255,120,120,0.35)');
    if (s.acc.includes('beard')) {
      poly(ctx, [4 * flip, hy + 8, 14 * flip, hy + 7, 10 * flip, hy + 20], '#f4f4f8', LINE, 1.2);
    }
  }
  // 头发
  if (s.style !== 'bald') {
    ctx.beginPath();
    if (dir === 'up') {
      ctx.ellipse(0, hy - 0.5, 15.6, 15.2, 0, 0, Math.PI * 2);
    } else if (dir === 'down') {
      ctx.moveTo(-15.6, hy + 2);
      ctx.bezierCurveTo(-17, hy - 22, 17, hy - 22, 15.6, hy + 2);
      ctx.lineTo(12, hy - 3);
      ctx.lineTo(9, hy - 0.5);
      ctx.lineTo(5, hy - 5);
      ctx.lineTo(1, hy - 1);
      ctx.lineTo(-4, hy - 5.5);
      ctx.lineTo(-8, hy - 0.5);
      ctx.lineTo(-12, hy - 3.5);
      ctx.closePath();
    } else {
      ctx.moveTo(-15.6 * flip, hy + 8);
      ctx.bezierCurveTo(-19 * flip, hy - 22, 17 * flip, hy - 22, 15 * flip, hy - 2);
      ctx.lineTo(10 * flip, hy - 5);
      ctx.lineTo(6 * flip, hy - 1);
      ctx.lineTo(1 * flip, hy - 6);
      ctx.lineTo(-3 * flip, hy + 4);
      ctx.lineTo(-6 * flip, hy + 10);
      ctx.closePath();
    }
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 高光
    ctx.strokeStyle = hairL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, hy, 10.5, Math.PI * 1.15, Math.PI * 1.6);
    ctx.stroke();
    if (s.style === 'spiky') {
      for (const [x, y, a] of [
        [-9, -12, -0.5],
        [-2, -15, -0.1],
        [6, -14, 0.3],
        [12, -9, 0.7],
      ])
        poly(ctx, [x - 3.5, hy + y + 4, x + Math.sin(a) * 8, hy + y - 6, x + 3.5, hy + y + 4], hair, LINE, 1.4);
    }
    if (s.style === 'bun') ell(ctx, dir === 'left' ? 6 : dir === 'right' ? -6 : 0, hy - 16, 6, 5.5, hair, LINE, 1.5);
    if (s.style === 'bob' && dir === 'down') {
      rr(ctx, -17, hy - 2, 6, 14, 3, hair, LINE, 1.4);
      rr(ctx, 11, hy - 2, 6, 14, 3, hair, LINE, 1.4);
    }
    if (s.style === 'long' && dir === 'down') {
      rr(ctx, -17, hy - 2, 5.5, 22, 2.5, hair, LINE, 1.4);
      rr(ctx, 11.5, hy - 2, 5.5, 22, 2.5, hair, LINE, 1.4);
    }
    if (s.style === 'pony' && dir === 'up') {
      rr(ctx, -4.5, hy - 6, 9, 26, 4.5, hair, LINE, 1.5);
      ell(ctx, 0, hy - 6, 3, 2.5, s.accColor ?? '#fff', LINE, 1);
    }
  } else if (dir === 'up') {
    ell(ctx, 0, hy + 6, 13, 8, s.hair, LINE, 1.2);
  }
  // 头饰
  if (s.acc.includes('goggles')) {
    ctx.fillStyle = '#3a3a48';
    ctx.fillRect(-15, hy - 9, 30, 4);
    if (dir === 'down') {
      ell(ctx, -6, hy - 8, 4.5, 3.6, '#9fe8ff', LINE, 1.4);
      ell(ctx, 6, hy - 8, 4.5, 3.6, '#9fe8ff', LINE, 1.4);
    } else if (side) ell(ctx, 9 * flip, hy - 8, 4, 3.6, '#9fe8ff', LINE, 1.4);
  }
  if (s.acc.includes('band')) {
    ctx.fillStyle = s.accColor ?? '#fff';
    ctx.fillRect(-15, hy - 9, 30, 3.5);
  }
  if (s.acc.includes('pearl') && dir !== 'up') {
    ell(ctx, side ? 3 * flip : 0, hy - 9, 2.6, 2.6, '#ffffff', '#7fb8d8', 1);
    ctx.strokeStyle = s.accColor ?? '#9fe8ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, hy + 1, 15.2, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }
  if (s.acc.includes('cap')) {
    ctx.beginPath();
    ctx.ellipse(0, hy - 8, 16, 9, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = s.accColor ?? '#22304f';
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (dir !== 'up') {
      const bx = side ? 8 * flip : 0;
      rr(ctx, bx - 10, hy - 9.5, 20, 4, 2, shade(s.accColor ?? '#22304f', -0.3), LINE, 1.3);
      if (!side) ell(ctx, 0, hy - 13, 2.2, 2.2, '#e9c46a');
    }
  }
  ctx.restore();
}

const SPR_W = 64,
  SPR_H = 84;

export function drawSprite(ctx: Ctx, id: string, x: number, y: number, dir: Dir, frame: number, scale = 1) {
  const spec = CHARS[id];
  if (!spec) return;
  if (scale > 1.4) {
    // 战斗里放大显示：直接用矢量画，保持锐利
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    chibi(ctx, spec, dir, frame);
    ctx.restore();
    return;
  }
  const img = cached(`spr:${id}:${dir}:${frame}`, SPR_W, SPR_H, (c) => {
    c.translate(SPR_W / 2, SPR_H - 8);
    chibi(c, spec, dir, frame);
  });
  ctx.drawImage(img, x - (SPR_W / 2) * scale, y - (SPR_H - 8) * scale, SPR_W * scale, SPR_H * scale);
}

// ---------------- 立绘：90 年代赛璐璐动画画法 ----------------
// 粗墨线、平涂、硬边阴影、锯齿状的头发高光、高而亮的眼睛。角色均为原创设计。
// 坐标系：原点在画面底边中点，向上为负；整张立绘高 400 单位。

const INK = '#1b1426';

function isMale(s: CharSpec) {
  return s.style === 'spiky' || s.style === 'bald' || (s.style === 'short' && (s.build ?? 1) >= 1);
}

function eye(ctx: Ctx, s: CharSpec, cx: number, cy: number, sg: number, expr: string) {
  const lashes = !isMale(s);
  const inX = cx - sg * 15,
    outX = cx + sg * 19;
  ctx.strokeStyle = INK;
  if (expr === 'shut' || expr === 'happy') {
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (expr === 'happy') {
      ctx.moveTo(inX, cy + 5);
      ctx.quadraticCurveTo(cx, cy - 15, outX, cy + 3);
    } else {
      ctx.moveTo(inX, cy - 2);
      ctx.quadraticCurveTo(cx, cy + 10, outX, cy - 4);
    }
    ctx.stroke();
    if (lashes) {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(outX - sg * 2, cy + (expr === 'happy' ? 1 : -2));
      ctx.lineTo(outX + sg * 6, cy + (expr === 'happy' ? 6 : 3));
      ctx.stroke();
    }
    return;
  }
  const open = expr === 'surprise' ? 1.1 : expr === 'angry' ? 0.82 : expr === 'sad' ? 0.9 : 1;
  const top = cy - 21 * open,
    bot = cy + 19 * open;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(inX, cy + 3);
  ctx.bezierCurveTo(inX + sg * 2, top + 2, cx + sg * 8, top - 3, outX, cy - 7 * open);
  ctx.bezierCurveTo(outX - sg, cy + 10, cx + sg * 8, bot, cx, bot);
  ctx.bezierCurveTo(cx - sg * 8, bot, inX, cy + 12, inX, cy + 3);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(150,160,205,0.5)';
  ctx.fillRect(cx - 24, top - 4, 48, 11);
  const small = expr === 'surprise';
  const ix = cx + sg * 1.5,
    iy = cy + 1,
    rx = small ? 8.5 : 12.5,
    ry = (small ? 12 : 18.5) * open;
  ell(ctx, ix, iy, rx, ry, s.eye);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix - rx, iy - ry, rx * 2, ry * 0.98);
  ctx.clip();
  ell(ctx, ix, iy, rx, ry, shade(s.eye, -0.55));
  ctx.restore();
  ell(ctx, ix, iy - 1, rx * 0.42, ry * 0.45, INK);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix - rx, iy + ry * 0.42, rx * 2, ry);
  ctx.clip();
  ell(ctx, ix, iy, rx * 0.78, ry * 0.86, shade(s.eye, 0.55));
  ctx.restore();
  ell(ctx, ix, iy, rx, ry, undefined, INK, 2);
  ell(ctx, ix - 4.5, iy - ry * 0.5, 4.8, 6.2, '#ffffff');
  ell(ctx, ix + 4.5, iy + ry * 0.52, 2.3, 2.6, '#ffffff');
  ctx.restore();
  // 上眼线与眼尾
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(inX, cy + 2);
  ctx.bezierCurveTo(inX + sg * 2, top + 1, cx + sg * 8, top - 4, outX + sg, cy - 8 * open);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(outX - sg * 2, cy - 8 * open);
  ctx.lineTo(outX + sg * 8, cy - 15 * open);
  ctx.stroke();
  if (lashes) {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(outX - sg, cy - 3 * open);
    ctx.lineTo(outX + sg * 7, cy - 5 * open);
    ctx.stroke();
  }
  // 双眼皮线
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - sg * 8, top - 6);
  ctx.quadraticCurveTo(cx + sg * 6, top - 11, outX - sg * 3, cy - 16 * open);
  ctx.stroke();
  // 下眼线
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + sg * 2, bot + 1);
  ctx.quadraticCurveTo(cx + sg * 12, bot - 1, outX - sg * 2, cy + 9);
  ctx.stroke();
}

const BANGS: Record<string, [number, number][]> = {
  pony: [[66, -230], [57, -292], [45, -246], [34, -298], [19, -242], [6, -300], [-12, -248], [-24, -298], [-40, -254], [-52, -290], [-66, -230]],
  spiky: [[63, -254], [54, -302], [40, -264], [26, -308], [10, -258], [-4, -306], [-22, -266], [-36, -306], [-50, -262], [-63, -300]],
  long: [[66, -176], [57, -286], [43, -236], [29, -296], [13, -256], [0, -302], [-13, -256], [-29, -296], [-43, -236], [-57, -286], [-66, -176]],
  other: [[62, -238], [52, -294], [37, -254], [23, -298], [5, -250], [-13, -298], [-30, -256], [-46, -292], [-62, -238]],
};

function frontHair(ctx: Ctx, s: CharSpec) {
  const pts = BANGS[s.style] ?? BANGS.other;
  ctx.beginPath();
  ctx.moveTo(-71, -248);
  ctx.bezierCurveTo(-90, -368, 90, -368, 71, -248);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
}

function portrait(ctx: Ctx, s: CharSpec, expr: string) {
  const hair = s.hair,
    hairD = shade(hair, -0.32),
    hairL = shade(hair, 0.6);
  const skinD = shade(s.skin, -0.2);
  const male = isMale(s);
  const topD = shade(s.top, -0.22);
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 3;
  ctx.lineCap = 'round';
  const ink = (lw: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
  };
  const tipFill = (y0: number, y1: number) =>
    s.tip
      ? (vgrad(ctx, y0, y1, [
          [0, hair],
          [0.62, hair],
          [0.63, s.tip],
          [1, s.tip],
        ]) as unknown as string)
      : hair;

  // --- 后发 ---
  if (s.style === 'long') {
    ctx.beginPath();
    ctx.moveTo(-80, -300);
    ctx.lineTo(-112, -190);
    ctx.lineTo(-104, -150);
    ctx.lineTo(-128, -60);
    ctx.lineTo(-108, -30);
    ctx.lineTo(-118, 0);
    ctx.lineTo(118, 0);
    ctx.lineTo(108, -30);
    ctx.lineTo(128, -60);
    ctx.lineTo(104, -150);
    ctx.lineTo(112, -190);
    ctx.lineTo(80, -300);
    ctx.closePath();
    ctx.fillStyle = tipFill(-300, 0);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = hairD;
    ctx.globalAlpha = 0.85;
    poly(ctx, [-60, -300, 60, -300, 76, 0, -76, 0], hairD);
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-80, -300);
    ctx.lineTo(-112, -190);
    ctx.lineTo(-104, -150);
    ctx.lineTo(-128, -60);
    ctx.lineTo(-108, -30);
    ctx.lineTo(-118, 0);
    ctx.moveTo(118, 0);
    ctx.lineTo(108, -30);
    ctx.lineTo(128, -60);
    ctx.lineTo(104, -150);
    ctx.lineTo(112, -190);
    ctx.lineTo(80, -300);
    ink(4);
    ctx.lineWidth = 2;
    for (const x of [-98, 98]) {
      ctx.beginPath();
      ctx.moveTo(x * 0.9, -200);
      ctx.lineTo(x * 1.08, -80);
      ctx.stroke();
    }
  } else if (s.style === 'pony') {
    const tail = () => {
      ctx.beginPath();
      ctx.moveTo(52, -334);
      ctx.bezierCurveTo(110, -372, 168, -330, 160, -262);
      ctx.bezierCurveTo(156, -222, 168, -186, 142, -150);
      ctx.bezierCurveTo(140, -196, 118, -232, 92, -252);
      ctx.bezierCurveTo(82, -262, 72, -272, 62, -280);
      ctx.closePath();
    };
    tail();
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.save();
    ctx.clip();
    poly(ctx, [120, -380, 180, -380, 180, -140, 132, -140, 138, -210, 128, -280], hairD);
    poly(ctx, [84, -340, 112, -346, 124, -326, 108, -322, 100, -308], hairL);
    ctx.restore();
    tail();
    ink(4);
    poly(ctx, [48, -342, 74, -338, 80, -312, 54, -304], s.accColor ?? '#fff', INK, 3.5);
  } else if (s.style === 'bob') {
    poly(ctx, [-82, -300, -92, -200, -84, -150, -60, -160, 60, -160, 84, -150, 92, -200, 82, -300], hairD, INK, 4);
  } else if (s.style === 'bun') {
    ell(ctx, 0, -356, 36, 28, hair, INK, 4);
    poly(ctx, [-22, -372, -4, -378, 6, -366, -12, -360], hairL);
    poly(ctx, [8, -340, 34, -352, 30, -334], hairD);
  } else if (s.style !== 'bald') {
    poly(ctx, [-68, -320, -70, -232, -58, -212, 58, -212, 70, -232, 68, -320], hairD, INK, 4);
  }

  // --- 身体 ---
  const body = () => {
    ctx.beginPath();
    const sw = male ? 136 : 124;
    ctx.moveTo(-sw, 0);
    ctx.lineTo(-sw + 10, -68);
    ctx.quadraticCurveTo(-sw + 30, -112, -44, -124);
    ctx.lineTo(44, -124);
    ctx.quadraticCurveTo(sw - 30, -112, sw - 10, -68);
    ctx.lineTo(sw, 0);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = s.top;
  ctx.fill();
  ctx.save();
  ctx.clip();
  poly(ctx, [36, -130, 150, -130, 150, 0, 64, 0, 50, -58], topD);
  poly(ctx, [-150, -40, -96, -70, -84, 0, -150, 0], topD);
  ctx.restore();
  body();
  ink(4.5);
  // 里衬与翻领
  poly(ctx, [-30, -128, 0, -58, 30, -128], shade(s.trim, 0.15), INK, 3);
  poly(ctx, [6, -76, 30, -128, 18, -128], shade(s.trim, -0.18));
  poly(ctx, [-46, -126, -30, -146, -6, -84, -22, -40, -40, -78], s.top, INK, 3.5);
  poly(ctx, [46, -126, 30, -146, 6, -84, 22, -40, 40, -78], topD, INK, 3.5);
  ctx.strokeStyle = s.trim;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-98, -92);
  ctx.lineTo(-104, 0);
  ctx.moveTo(98, -92);
  ctx.lineTo(104, 0);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-76, -50);
  ctx.lineTo(-70, 0);
  ctx.moveTo(76, -50);
  ctx.lineTo(70, 0);
  ctx.stroke();
  ell(ctx, 0, -26, 7, 7, s.trim, INK, 2.5);
  if (s.acc.includes('apron')) {
    poly(ctx, [-50, -92, 50, -92, 56, 0, -56, 0], s.accColor ?? '#fff', INK, 3.5);
    poly(ctx, [20, -92, 50, -92, 56, 0, 34, 0], shade(s.accColor ?? '#ffffff', -0.14));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, -92);
    ctx.lineTo(-30, -130);
    ctx.moveTo(40, -92);
    ctx.lineTo(30, -130);
    ctx.stroke();
  }

  // --- 脖子 ---
  const nw = male ? 19 : 15;
  poly(ctx, [-nw, -180, nw, -180, nw + 3, -122, 0, -110, -nw - 3, -122], s.skin, INK, 3.5);
  poly(ctx, [-nw, -180, nw, -180, nw + 1, -150, 0, -140, -nw - 1, -160], skinD);

  if (s.acc.includes('scarf')) {
    const c = s.accColor!;
    const cd = shade(c, -0.25);
    poly(ctx, [-60, -142, -30, -162, 30, -162, 60, -142, 50, -108, 0, -94, -50, -108], c, INK, 4);
    poly(ctx, [10, -160, 30, -162, 60, -142, 50, -108, 16, -98, 26, -130], cd);
    poly(ctx, [-36, -112, -72, -30, -40, -22, -14, -100], c, INK, 4);
    poly(ctx, [-30, -104, -52, -26, -40, -22, -14, -100], cd);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-40, -134);
    ctx.quadraticCurveTo(0, -116, 40, -134);
    ctx.stroke();
  }

  // --- 耳朵与脸 ---
  for (const sg of [-1, 1]) {
    poly(ctx, [sg * 58, -262, sg * 72, -258, sg * 70, -228, sg * 58, -218], s.skin, INK, 3);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sg * 62, -252);
    ctx.lineTo(sg * 66, -236);
    ctx.stroke();
  }
  const jw = male ? 50 : 45,
    cw = male ? 13 : 7;
  const face = () => {
    ctx.beginPath();
    ctx.moveTo(-61, -292);
    ctx.bezierCurveTo(-66, -252, -63, -224, -jw, -200);
    ctx.lineTo(-cw, -169);
    ctx.quadraticCurveTo(0, -163, cw, -169);
    ctx.lineTo(jw, -200);
    ctx.bezierCurveTo(63, -224, 66, -252, 61, -292);
    ctx.bezierCurveTo(60, -342, -60, -342, -61, -292);
    ctx.closePath();
  };
  face();
  ctx.fillStyle = s.skin;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // 硬边阴影：刘海下方一道，脸的右侧一道
  poly(ctx, [-70, -344, 70, -344, 70, -270, 50, -284, 36, -266, 20, -286, 4, -268, -14, -288, -30, -270, -46, -286, -70, -268], skinD);
  poly(ctx, [70, -290, 52, -262, 50, -226, 38, -196, 14, -174, 30, -166, 70, -190], skinD);
  ctx.restore();
  face();
  ink(4.5);

  // 腮红：漫画式的斜线
  if (expr !== 'angry' && expr !== 'shut') {
    ctx.strokeStyle = 'rgba(232,96,104,0.8)';
    ctx.lineWidth = 2.2;
    for (const sg of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(sg * 42 + i * 7 - 3, -208);
        ctx.lineTo(sg * 42 + i * 7 + 3, -218);
        ctx.stroke();
      }
  }

  eye(ctx, s, -29, -246, -1, expr);
  eye(ctx, s, 29, -246, 1, expr);

  // 鼻子：一道折线加一小块阴影
  poly(ctx, [3, -220, 8, -207, 1, -205], skinD);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(3, -221);
  ctx.lineTo(8, -207);
  ctx.lineTo(2, -205);
  ctx.stroke();

  // 嘴
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  if (expr === 'smile') {
    poly(ctx, [-15, -194, 15, -194, 9, -181, -9, -181], '#b8454a', INK, 3);
    poly(ctx, [-8, -185, 8, -185, 6, -182, -6, -182], '#f08a8a');
  } else if (expr === 'happy') {
    poly(ctx, [-19, -197, 19, -197, 12, -176, -12, -176], '#b8454a', INK, 3);
    poly(ctx, [-16, -196, 16, -196, 15, -192, -15, -192], '#ffffff');
    poly(ctx, [-10, -182, 10, -182, 8, -177, -8, -177], '#f08a8a');
  } else if (expr === 'surprise') {
    ell(ctx, 0, -187, 7, 9, '#8f3a40', INK, 3);
  } else if (expr === 'angry') {
    poly(ctx, [-15, -195, 15, -193, 13, -180, -13, -182], '#ffffff', INK, 3);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const x of [-7, 0, 7]) {
      ctx.moveTo(x, -194);
      ctx.lineTo(x, -181);
    }
    ctx.moveTo(-14, -188);
    ctx.lineTo(14, -187);
    ctx.stroke();
  } else if (expr === 'sad') {
    ctx.beginPath();
    ctx.moveTo(-11, -185);
    ctx.quadraticCurveTo(-5, -193, 0, -188);
    ctx.quadraticCurveTo(5, -183, 11, -190);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, -190);
    ctx.quadraticCurveTo(0, -185, 10, -191);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -179);
    ctx.lineTo(4, -179);
    ctx.stroke();
  }

  if (s.acc.includes('beard')) {
    poly(ctx, [-52, -214, -30, -200, -12, -206, 0, -200, 12, -206, 30, -200, 52, -214, 50, -160, 34, -150, 26, -124, 10, -130, 0, -106, -10, -130, -26, -124, -34, -150, -50, -160], '#f6f6fa', INK, 4);
    poly(ctx, [12, -206, 30, -200, 52, -214, 50, -160, 34, -150, 26, -124, 14, -128, 22, -170], '#c9ccd8');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -190);
    ctx.lineTo(-16, -150);
    ctx.moveTo(4, -188);
    ctx.lineTo(2, -140);
    ctx.stroke();
  }

  // --- 前发 ---
  if (s.style !== 'bald') {
    if (s.style === 'spiky') {
      for (const [x, tx, ty] of [
        [-58, -92, -350],
        [-34, -50, -392],
        [-4, -6, -402],
        [26, 40, -394],
        [54, 88, -356],
      ])
        poly(ctx, [x - 20, -318, tx, ty, x + 20, -318], hair, INK, 4);
    }
    frontHair(ctx, s);
    ctx.fillStyle = hair;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // 右侧整片压暗，再加一条锯齿高光
    poly(ctx, [24, -372, 96, -372, 96, -170, 44, -170, 34, -250, 40, -306], hairD);
    const hp: number[] = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const x = -56 + (i * 84) / n;
      hp.push(x, -310 - 24 * (1 - (x / 70) * (x / 70)));
    }
    for (let i = n; i >= 0; i--) {
      const x = -56 + (i * 84) / n;
      hp.push(x, -310 - 24 * (1 - (x / 70) * (x / 70)) + (i % 2 ? 20 : 9));
    }
    poly(ctx, hp, hairL);
    ctx.restore();
    frontHair(ctx, s);
    ink(4.5);
    // 发束之间的分线
    const pts = BANGS[s.style] ?? BANGS.other;
    ctx.lineWidth = 2;
    for (let i = 1; i < pts.length - 1; i += 2) {
      const [vx, vy] = pts[i];
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo(vx * 0.86, vy - 22, vx * 0.62, vy - 36);
      ctx.stroke();
    }
    if (s.style === 'long') {
      for (const sg of [-1, 1]) {
        poly(ctx, [sg * 60, -280, sg * 78, -190, sg * 70, -150, sg * 80, -90, sg * 62, -56, sg * 52, -120, sg * 56, -180, sg * 48, -250], tipFill(-280, -56), INK, 3.5);
      }
    }
    if (s.style === 'bob') {
      for (const sg of [-1, 1]) poly(ctx, [sg * 52, -280, sg * 78, -270, sg * 84, -190, sg * 66, -170, sg * 54, -200], hair, INK, 3.5);
    }
  }

  // 眉毛（透过刘海也看得见，这是日式动画的习惯画法）
  ctx.strokeStyle = INK;
  ctx.lineWidth = male ? 5.5 : 3.2;
  ctx.lineCap = 'butt';
  const browIn = expr === 'angry' ? 11 : expr === 'sad' ? -9 : 0;
  const browY = expr === 'surprise' ? -286 : -278;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 47, browY + 3 - browIn * 0.5);
    ctx.quadraticCurveTo(sgn * 32, browY - 6 - browIn * 0.2, sgn * 12, browY + browIn);
    ctx.stroke();
  }
  ctx.lineCap = 'round';

  // --- 头饰 ---
  if (s.acc.includes('goggles')) {
    poly(ctx, [-74, -304, 0, -328, 74, -304, 74, -288, 0, -312, -74, -288], '#3a3a48', INK, 3);
    for (const sgn of [-1, 1]) {
      ell(ctx, sgn * 27, -310, 25, 19, s.accColor ?? '#ffd35a', INK, 4);
      ell(ctx, sgn * 27, -310, 17, 12, '#8fe2ff', INK, 2.5);
      poly(ctx, [sgn * 27 - 12, -306, sgn * 27 - 2, -320, sgn * 27 + 4, -320, sgn * 27 - 6, -306], '#ffffff');
    }
  }
  if (s.acc.includes('band')) {
    poly(ctx, [-70, -300, 0, -324, 70, -300, 70, -282, 0, -306, -70, -282], s.accColor ?? '#fff', INK, 3.5);
    poly(ctx, [30, -316, 70, -300, 70, -282, 30, -298], shade(s.accColor ?? '#ffffff', -0.2));
  }
  if (s.acc.includes('pearl')) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-64, -304);
    ctx.quadraticCurveTo(0, -330, 64, -304);
    ctx.stroke();
    ctx.strokeStyle = s.accColor ?? '#9fe8ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    poly(ctx, [0, -322, 11, -306, 0, -288, -11, -306], '#ffffff', INK, 3);
    poly(ctx, [0, -322, 11, -306, 0, -306], s.accColor ?? '#9fe8ff');
    for (const sgn of [-1, 1]) poly(ctx, [sgn * 66, -226, sgn * 72, -214, sgn * 66, -196, sgn * 60, -214], s.accColor ?? '#9fe8ff', INK, 2.5);
  }
  if (s.acc.includes('cap')) {
    const c = s.accColor ?? '#22304f';
    poly(ctx, [-76, -300, -70, -352, -30, -376, 30, -376, 70, -352, 76, -300], c, INK, 4);
    poly(ctx, [20, -376, 30, -376, 70, -352, 76, -300, 40, -300, 46, -340], shade(c, -0.3));
    poly(ctx, [-86, -298, 0, -318, 86, -298, 60, -282, 0, -290, -60, -282], shade(c, -0.4), INK, 4);
    ell(ctx, 0, -334, 12, 12, '#e9c46a', INK, 3);
  }

  // --- 情绪符号 ---
  if (expr === 'angry') {
    ctx.strokeStyle = '#e03a3a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const ax = 92,
      ay = -340;
    for (const [dx, dy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(ax + dx * 5, ay + dy * 16);
      ctx.quadraticCurveTo(ax + dx * 6, ay + dy * 6, ax + dx * 16, ay + dy * 5);
      ctx.stroke();
    }
  }
  if (expr === 'sad' || expr === 'surprise') {
    ctx.beginPath();
    ctx.moveTo(84, -330);
    ctx.quadraticCurveTo(70, -300, 84, -292);
    ctx.quadraticCurveTo(98, -300, 84, -330);
    ctx.fillStyle = '#bfe6ff';
    ctx.fill();
    ink(2.5);
  }
}

export function drawPortrait(ctx: Ctx, id: string, expr: string, x: number, y: number, h: number, flip = false) {
  const spec = CHARS[id];
  if (!spec) return;
  ctx.save();
  ctx.translate(x, y);
  const k = h / 400;
  ctx.scale(flip ? -k : k, k);
  portrait(ctx, spec, expr);
  ctx.restore();
}

export { chibi };
void ART_SCALE;
