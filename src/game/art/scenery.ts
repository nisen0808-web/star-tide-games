// 《星潮遗歌》美术 · 大型物件、战斗背景、过场分镜

import { TILE } from '../../engine/game';
import { shade } from '../../engine/util';
import { LINE, cached, ell, glow, poly, rnd, rr, vgrad, type Ctx } from './common';
import { CHARS, chibi } from './chars';

const T = TILE;

// ---------------- 天空与海（多处复用） ----------------

function twilightSky(ctx: Ctx, w: number, h: number, t: number, horizon: number) {
  ctx.fillStyle = vgrad(ctx, 0, horizon, [
    [0, '#10143a'],
    [0.45, '#3a2f7a'],
    [0.78, '#c0588f'],
    [1, '#ffb27a'],
  ]);
  ctx.fillRect(0, 0, w, horizon);
  const r = rnd(7);
  for (let i = 0; i < 90; i++) {
    const x = r() * w,
      y = r() * horizon * 0.7,
      s = 0.6 + r() * 1.4;
    ctx.globalAlpha = (0.35 + 0.5 * Math.abs(Math.sin(t * (0.6 + r()) + i))) * (1 - y / horizon);
    ell(ctx, x, y, s, s, '#ffffff');
  }
  ctx.globalAlpha = 1;
  // 永远悬在暮光带上的大行星与光环
  const px = w * 0.78,
    py = horizon * 0.34,
    pr = Math.min(w, h) * 0.2;
  glow(ctx, px, py, pr * 2.2, 'rgba(255,190,160,0.5)', 0.5);
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = vgrad(ctx, py - pr, py + pr, [
    [0, '#f7d7c0'],
    [0.5, '#e69a8f'],
    [1, '#7a4a8a'],
  ]);
  ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#b0608a';
    ctx.fillRect(px - pr, py - pr + i * pr * 0.34 + 6, pr * 2, pr * 0.12);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(20,10,50,0.45)';
  ctx.beginPath();
  ctx.arc(px + pr * 0.45, py - pr * 0.2, pr * 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,230,210,0.75)';
  ctx.lineWidth = pr * 0.06;
  ctx.beginPath();
  ctx.ellipse(px, py, pr * 1.7, pr * 0.32, -0.35, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.lineWidth = pr * 0.025;
  ctx.beginPath();
  ctx.ellipse(px, py, pr * 1.95, pr * 0.4, -0.35, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
  // 云
  ctx.fillStyle = 'rgba(255,200,190,0.22)';
  for (let i = 0; i < 5; i++) {
    const cx = ((r() * w + t * (4 + i * 2)) % (w + 400)) - 200,
      cy = horizon * (0.55 + r() * 0.35);
    ell(ctx, cx, cy, 120 + r() * 140, 10 + r() * 10, 'rgba(255,200,190,0.2)');
  }
}

function sea(ctx: Ctx, w: number, y0: number, y1: number, t: number, glowing = 0) {
  ctx.fillStyle = vgrad(ctx, y0, y1, [
    [0, '#ff9f86'],
    [0.08, '#7a5aa0'],
    [0.4, '#1f4f9a'],
    [1, '#0c2a5e'],
  ]);
  ctx.fillRect(0, y0, w, y1 - y0);
  const r = rnd(11);
  for (let i = 0; i < 60; i++) {
    const d = r();
    const y = y0 + d * d * (y1 - y0);
    const x = (r() * w + Math.sin(t * 0.7 + i) * 20 * d) % w;
    const len = 14 + d * 70;
    ctx.globalAlpha = 0.18 + d * 0.3;
    ctx.fillStyle = i % 3 ? '#bfe6ff' : '#ffd0b8';
    ctx.fillRect(x, y, len, 1 + d * 2);
  }
  ctx.globalAlpha = 1;
  if (glowing > 0) {
    // 星潮：从深处浮上来的光点
    for (let i = 0; i < 70; i++) {
      const d = r();
      const y = y0 + 10 + d * (y1 - y0 - 10);
      const x = (r() * w + Math.sin(t * 0.5 + i * 2) * 30) % w;
      const p = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.8 + r()) + i));
      glow(ctx, x, y, 8 + d * 22, 'rgba(120,240,255,0.95)', glowing * p * 0.55);
      ell(ctx, x, y, 1 + d * 1.6, 1 + d * 1.6, `rgba(230,255,255,${glowing * p})`);
    }
  }
}

function townSilhouette(ctx: Ctx, cx: number, base: number, k: number, t: number, lit = true) {
  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(k, k);
  ctx.fillStyle = '#1a1440';
  ctx.beginPath();
  ctx.ellipse(0, 6, 230, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const hs: [number, number, number][] = [
    [-190, 50, 40],
    [-140, 66, 54],
    [-80, 44, 46],
    [-26, 78, 58],
    [40, 52, 44],
    [92, 70, 50],
    [150, 46, 40],
  ];
  for (const [x, w, h] of hs) {
    ctx.fillRect(x, -h, w, h + 6);
    poly(ctx, [x - 6, -h, x + w / 2, -h - 24, x + w + 6, -h], '#1a1440');
    if (lit) {
      ctx.fillStyle = `rgba(255,220,140,${0.75 + Math.sin(t * 2 + x) * 0.15})`;
      ctx.fillRect(x + 8, -h + 12, 8, 10);
      ctx.fillRect(x + w - 18, -h + 16, 8, 10);
      ctx.fillStyle = '#1a1440';
    }
  }
  // 钟楼
  ctx.fillRect(-8, -170, 16, 110);
  poly(ctx, [-26, -170, 0, -204, 26, -170], '#1a1440');
  ctx.fillRect(-22, -172, 44, 6);
  ctx.restore();
}

// ---------------- 大型物件 ----------------

type PropPainter = (ctx: Ctx, w: number, h: number, t: number) => void;

function awning(ctx: Ctx, x: number, y: number, w: number, c1: string, c2: string) {
  const n = Math.round(w / 16);
  for (let i = 0; i < n; i++) {
    const sx = x + (i * w) / n,
      sw = w / n;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + sw, y);
    ctx.lineTo(sx + sw, y + 22);
    ctx.quadraticCurveTo(sx + sw / 2, y + 32, sx, y + 22);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? c1 : c2;
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  rr(ctx, x - 3, y - 6, w + 6, 8, 3, shade(c1, -0.3), LINE, 1.6);
}

function house(ctx: Ctx, w: number, h: number, wall: string, roof: string, sign?: string) {
  const top = -T * 1.1;
  ell(ctx, w / 2, h - 2, w / 2, 8, 'rgba(10,20,50,0.28)');
  rr(ctx, 6, top + 50, w - 12, h - top - 54, 6, wall, LINE, 2.2);
  ctx.fillStyle = shade(wall, -0.12);
  ctx.fillRect(8, h - 22, w - 16, 16);
  // 屋顶
  ctx.beginPath();
  ctx.moveTo(-6, top + 56);
  ctx.lineTo(w * 0.2, top);
  ctx.lineTo(w * 0.8, top);
  ctx.lineTo(w + 6, top + 56);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, top, top + 56, [
    [0, shade(roof, 0.2)],
    [1, shade(roof, -0.15)],
  ]);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = shade(roof, -0.35);
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 4; i++) {
    const y = top + i * 14;
    const inset = (w * 0.2 + 6) * (1 - i / 4);
    ctx.beginPath();
    ctx.moveTo(inset - 2, y);
    ctx.lineTo(w - inset + 2, y);
    ctx.stroke();
  }
  // 门窗
  const dx = w / 2 - 14;
  rr(ctx, dx, h - 50, 28, 46, 10, '#7b5433', LINE, 2);
  ell(ctx, dx + 21, h - 26, 2.2, 2.2, '#ffd35a');
  for (const wx of [18, w - 44]) {
    rr(ctx, wx, h - 62, 26, 24, 4, '#ffe9a8', LINE, 2);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wx + 13, h - 62);
    ctx.lineTo(wx + 13, h - 38);
    ctx.moveTo(wx, h - 50);
    ctx.lineTo(wx + 26, h - 50);
    ctx.stroke();
  }
  if (sign) {
    rr(ctx, w / 2 - 20, top + 60, 40, 28, 5, '#fff4dc', LINE, 2);
    ctx.fillStyle = LINE;
    ctx.font = '700 20px "Noto Sans SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign, w / 2, top + 75);
  }
}

function keeper(ctx: Ctx, id: string, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  chibi(ctx, CHARS[id], 'down', 0);
  ctx.restore();
}

const PROPS: Record<string, { up: number; paint: PropPainter; live?: boolean }> = {
  stall_item: {
    up: 1.2,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 2, w / 2, 7, 'rgba(10,20,50,0.28)');
      for (const x of [4, w - 10]) rr(ctx, x, -T * 0.9, 6, h + T * 0.9 - 4, 2, '#9a6d44', LINE, 1.6);
      keeper(ctx, 'chun', w / 2, h - 30);
      rr(ctx, 2, h - 44, w - 4, 40, 5, '#c79566', LINE, 2.2);
      ctx.fillStyle = '#e0b383';
      ctx.fillRect(4, h - 42, w - 8, 7);
      const cols = ['#7fd4ff', '#ff9fb5', '#9dffc4', '#ffd36b'];
      for (let i = 0; i < 6; i++) {
        const x = 14 + i * ((w - 28) / 5);
        rr(ctx, x - 5, h - 60, 10, 16, 4, cols[i % 4], LINE, 1.6);
        rr(ctx, x - 2.5, h - 66, 5, 7, 1.5, '#fff', LINE, 1.2);
      }
      awning(ctx, -4, -T * 1.05, w + 8, '#ff7a6b', '#fff4dc');
    },
  },
  stall_smith: {
    up: 1.2,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 2, w / 2, 7, 'rgba(10,20,50,0.28)');
      for (const x of [4, w - 10]) rr(ctx, x, -T * 0.9, 6, h + T * 0.9 - 4, 2, '#5d6b86', LINE, 1.6);
      keeper(ctx, 'smith', w / 2 - 14, h - 30);
      rr(ctx, 2, h - 44, w - 4, 40, 5, '#7f89ad', LINE, 2.2);
      ctx.fillStyle = '#a4adcd';
      ctx.fillRect(4, h - 42, w - 8, 7);
      // 柜台上的刀刃
      for (let i = 0; i < 3; i++) {
        const x = 16 + i * 20;
        poly(ctx, [x, h - 50, x + 3.5, h - 74, x + 7, h - 50], '#e6f2ff', LINE, 1.6);
        rr(ctx, x - 3, h - 50, 13, 4, 1.5, '#e9c46a', LINE, 1.2);
      }
      // 铁砧
      poly(ctx, [w - 46, h - 48, w - 12, h - 48, w - 16, h - 56, w - 8, h - 62, w - 46, h - 62], '#4b5873', LINE, 2);
      awning(ctx, -4, -T * 1.05, w + 8, '#4a7dff', '#dfe9ff');
    },
  },
  inn: { up: 1.2, paint: (ctx, w, h) => house(ctx, w, h, '#fff1d6', '#3fae9a', '宿') },
  house_a: { up: 1.2, paint: (ctx, w, h) => house(ctx, w, h, '#f6e4d0', '#e0704f') },
  house_b: { up: 1.2, paint: (ctx, w, h) => house(ctx, w, h, '#e8eef8', '#5a7ad0') },
  belltower: {
    up: 3.4,
    live: true,
    paint(ctx, w, h, t) {
      bellTower(ctx, w, h, t, false);
    },
  },
  belltower_lit: {
    up: 3.4,
    live: true,
    paint(ctx, w, h, t) {
      bellTower(ctx, w, h, t, true);
    },
  },
  boat: {
    up: 0.6,
    live: true,
    paint(ctx, w, h, t) {
      const bob = Math.sin(t * 1.6) * 2;
      ctx.save();
      ctx.translate(0, bob);
      ctx.beginPath();
      ctx.moveTo(4, h - 36);
      ctx.quadraticCurveTo(w / 2, h + 6, w - 4, h - 36);
      ctx.closePath();
      ctx.fillStyle = '#b28152';
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#e94f4f';
      ctx.fillRect(10, h - 36, w - 20, 5);
      rr(ctx, w / 2 - 2, h - 96, 4, 62, 2, '#7b5433', LINE, 1.6);
      poly(ctx, [w / 2 + 4, h - 94, w / 2 + 40, h - 50, w / 2 + 4, h - 46], '#fff4dc', LINE, 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(230,250,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 10, w / 2 - 2, 6, 0, 0, Math.PI);
      ctx.stroke();
    },
  },
  pod: {
    up: 0.5,
    live: true,
    paint(ctx, w, h, t) {
      const p = 0.6 + Math.sin(t * 3) * 0.3;
      ell(ctx, w / 2, h - 4, w / 2 - 4, 8, 'rgba(10,20,50,0.3)');
      glow(ctx, w / 2, h / 2, w * 0.8, 'rgba(120,235,255,0.9)', p * 0.35);
      ctx.save();
      ctx.translate(w / 2, h / 2 - 2);
      ctx.rotate(-0.25);
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.52, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = vgrad(ctx, -h * 0.36, h * 0.36, [
        [0, '#f4f8ff'],
        [0.5, '#b9c6ee'],
        [1, '#6a78b0'],
      ]);
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = `rgba(110,235,255,${p})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.36, h * 0.2, 0, 0, Math.PI * 2);
      ctx.moveTo(-w * 0.5, 0);
      ctx.lineTo(-w * 0.36, 0);
      ctx.moveTo(w * 0.36, 0);
      ctx.lineTo(w * 0.5, 0);
      ctx.stroke();
      ell(ctx, -w * 0.18, -h * 0.16, w * 0.14, h * 0.06, 'rgba(255,255,255,0.6)');
      ctx.restore();
    },
  },
  pod_open: {
    up: 0.5,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 4, w / 2 - 4, 8, 'rgba(10,20,50,0.3)');
      ctx.save();
      ctx.translate(w / 2, h / 2 + 6);
      ctx.beginPath();
      ctx.ellipse(0, 6, w * 0.5, h * 0.3, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#8f9cd0';
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ell(ctx, 0, 6, w * 0.5, h * 0.1, '#3a4478', LINE, 2);
      ctx.rotate(-0.9);
      ctx.beginPath();
      ctx.ellipse(-w * 0.34, -h * 0.34, w * 0.46, h * 0.16, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#dfe6ff';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
  },
  bell: {
    up: 1.6,
    live: true,
    paint(ctx, w, h, t) {
      bigBell(ctx, w / 2, h - 6, w * 0.9, t, 0.35, -0.12);
    },
  },
  gate: {
    up: 1.4,
    live: true,
    paint(ctx, w, h, t) {
      gate(ctx, w, h, t, 0);
    },
  },
  gate_open: {
    up: 1.4,
    live: true,
    paint(ctx, w, h, t) {
      gate(ctx, w, h, t, 1);
    },
  },
  save: {
    up: 1,
    live: true,
    paint(ctx, w, h, t) {
      const bob = Math.sin(t * 2.4) * 4;
      const cx = w / 2,
        cy = h - 40 + bob;
      ell(ctx, cx, h - 4, 14, 5, 'rgba(10,20,50,0.3)');
      glow(ctx, cx, cy, 40, 'rgba(120,235,255,0.95)', 0.45 + Math.sin(t * 3) * 0.12);
      ctx.strokeStyle = 'rgba(160,240,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, h - 6, 18 + Math.sin(t * 2) * 2, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      poly(ctx, [cx, cy - 24, cx + 13, cy, cx, cy + 24, cx - 13, cy], '#8be8ff', LINE, 2);
      poly(ctx, [cx, cy - 24, cx + 13, cy, cx, cy], '#d6f8ff');
      poly(ctx, [cx - 4, cy - 12, cx - 1, cy - 16, cx - 1, cy + 4], 'rgba(255,255,255,0.9)');
    },
  },
  chest: {
    up: 0.3,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 4, 20, 6, 'rgba(10,20,50,0.3)');
      rr(ctx, 7, h - 30, 34, 24, 4, '#b06a3c', LINE, 2.2);
      ctx.beginPath();
      ctx.moveTo(7, h - 28);
      ctx.quadraticCurveTo(w / 2, h - 52, 41, h - 28);
      ctx.closePath();
      ctx.fillStyle = '#cf8a54';
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#ffd35a';
      ctx.fillRect(7, h - 30, 34, 4);
      rr(ctx, w / 2 - 5, h - 32, 10, 11, 3, '#ffe38a', LINE, 1.8);
      ctx.fillStyle = '#ffd35a';
      ctx.fillRect(12, h - 44, 3, 14);
      ctx.fillRect(33, h - 44, 3, 14);
    },
  },
  chest_open: {
    up: 0.4,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 4, 20, 6, 'rgba(10,20,50,0.3)');
      rr(ctx, 8, h - 54, 32, 22, 5, '#8a4f2c', LINE, 2.2);
      rr(ctx, 7, h - 30, 34, 24, 4, '#b06a3c', LINE, 2.2);
      rr(ctx, 10, h - 34, 28, 8, 2, '#3a2418', LINE, 1.8);
      ctx.fillStyle = '#ffd35a';
      ctx.fillRect(7, h - 26, 34, 4);
    },
  },
  valve: {
    up: 0.4,
    paint(ctx, w, h) {
      valve(ctx, w, h, false);
    },
  },
  valve_on: {
    up: 0.4,
    paint(ctx, w, h) {
      valve(ctx, w, h, true);
    },
  },
  sign: {
    up: 0.4,
    paint(ctx, w, h) {
      ell(ctx, w / 2, h - 4, 12, 4, 'rgba(10,20,50,0.3)');
      rr(ctx, w / 2 - 3, h - 36, 6, 32, 2, '#9a6d44', LINE, 1.8);
      rr(ctx, 6, h - 54, 36, 24, 4, '#e0b383', LINE, 2);
      ctx.strokeStyle = '#7b5433';
      ctx.lineWidth = 2;
      for (const y of [h - 47, h - 41, h - 35]) {
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(36, y);
        ctx.stroke();
      }
    },
  },
  watergate: {
    up: 0.5,
    paint(ctx, w, h) {
      // 挡住去路的水闸
      for (let i = 0; i < Math.round(w / T); i++) {
        const x = i * T;
        rr(ctx, x + 2, -T * 0.4, T - 4, h + T * 0.4 - 2, 5, '#4d6680', LINE, 2.2);
        ctx.fillStyle = '#6d8aa6';
        ctx.fillRect(x + 6, -T * 0.4 + 4, T - 12, 6);
        for (const bx of [x + 14, x + 24, x + 34]) rr(ctx, bx - 2.5, -T * 0.2, 5, h + T * 0.1, 2, '#2a3a52', LINE, 1.4);
      }
    },
  },
};

function valve(ctx: Ctx, w: number, h: number, on: boolean) {
  ell(ctx, w / 2, h - 4, 14, 5, 'rgba(10,20,50,0.3)');
  rr(ctx, w / 2 - 5, h - 34, 10, 30, 3, '#5d6b86', LINE, 2);
  ctx.save();
  ctx.translate(w / 2, h - 40);
  ctx.rotate(on ? Math.PI / 4 : 0);
  ell(ctx, 0, 0, 15, 15, undefined, LINE, 7);
  ell(ctx, 0, 0, 15, 15, undefined, on ? '#6ee7a0' : '#e94f4f', 4);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(15, 0);
  ctx.moveTo(0, -15);
  ctx.lineTo(0, 15);
  ctx.stroke();
  ctx.strokeStyle = on ? '#6ee7a0' : '#e94f4f';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ell(ctx, 0, 0, 4, 4, '#e6f2ff', LINE, 1.6);
  ctx.restore();
}

function bigBell(ctx: Ctx, cx: number, by: number, size: number, t: number, glowA: number, tilt: number) {
  ctx.save();
  ctx.translate(cx, by);
  ctx.rotate(tilt);
  const s = size / 100;
  ctx.scale(s, s);
  ell(ctx, 0, 0, 46, 10, 'rgba(10,20,50,0.35)');
  glow(ctx, 0, -60, 90, 'rgba(255,220,140,0.9)', glowA * (0.7 + Math.sin(t * 2) * 0.3));
  ctx.beginPath();
  ctx.moveTo(-46, -6);
  ctx.bezierCurveTo(-40, -50, -34, -96, -14, -106);
  ctx.lineTo(14, -106);
  ctx.bezierCurveTo(34, -96, 40, -50, 46, -6);
  ctx.quadraticCurveTo(0, 6, -46, -6);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, -106, 0, [
    [0, '#f0cf7a'],
    [0.5, '#c99a46'],
    [1, '#7f5f30'],
  ]);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80,50,20,0.6)';
  ctx.lineWidth = 2;
  for (const y of [-84, -30, -18]) {
    const hw = 16 + (y + 106) * 0.3;
    ctx.beginPath();
    ctx.moveTo(-hw, y);
    ctx.quadraticCurveTo(0, y + 6, hw, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,250,220,0.35)';
  ctx.beginPath();
  ctx.ellipse(-20, -58, 6, 30, 0.12, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, -9, -116, 18, 12, 4, '#a47a38', LINE, 2.2);
  ell(ctx, 0, -2, 7, 7, '#7f5f30', LINE, 2);
  ctx.restore();
}

function bellTower(ctx: Ctx, w: number, h: number, t: number, lit: boolean) {
  const top = -T * 3.2;
  ell(ctx, w / 2, h - 2, w / 2, 8, 'rgba(10,20,50,0.28)');
  // 石砌基座
  rr(ctx, 4, h - 40, w - 8, 38, 5, '#a4adcd', LINE, 2.2);
  ctx.strokeStyle = 'rgba(40,50,90,0.4)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(8 + i * ((w - 16) / 3.4), h - 38);
    ctx.lineTo(8 + i * ((w - 16) / 3.4), h - 6);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(6, h - 22);
  ctx.lineTo(w - 6, h - 22);
  ctx.stroke();
  // 木架
  for (const x of [14, w - 22]) rr(ctx, x, top + 30, 8, h - top - 68, 2, '#9a6d44', LINE, 2);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(18, h - 44);
  ctx.lineTo(w - 18, top + 110);
  ctx.moveTo(w - 18, h - 44);
  ctx.lineTo(18, top + 110);
  ctx.stroke();
  ctx.strokeStyle = '#b28152';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  rr(ctx, 8, top + 100, w - 16, 8, 2, '#9a6d44', LINE, 2);
  // 屋顶
  poly(ctx, [-6, top + 34, w / 2, top - 6, w + 6, top + 34], '#3fae9a', LINE, 2.2);
  poly(ctx, [w / 2 - 20, top + 14, w / 2, top - 2, w / 2 + 20, top + 14], shade('#3fae9a', 0.25));
  rr(ctx, 6, top + 30, w - 12, 8, 2, '#2c8676', LINE, 2);
  // 钟
  const swing = lit ? Math.sin(t * 2.4) * 0.12 : 0;
  bigBell(ctx, w / 2, top + 98, 66, t, lit ? 0.6 : 0, swing);
  if (lit) {
    ctx.strokeStyle = 'rgba(255,235,170,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.5 + i / 3) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(w / 2, top + 66, 24 + k * 80, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function gate(ctx: Ctx, w: number, h: number, t: number, open: number) {
  const top = -T * 1.3;
  rr(ctx, 0, top, w, h - top, 10, '#3f556e', LINE, 2.4);
  rr(ctx, 8, top + 8, w - 16, h - top - 10, 8, '#56708a', LINE, 2);
  const p = 0.55 + Math.sin(t * 2.5) * 0.3;
  if (open > 0) {
    ctx.fillStyle = vgrad(ctx, top, h, [
      [0, 'rgba(230,255,255,0.95)'],
      [1, 'rgba(110,235,255,0.6)'],
    ]);
    ctx.fillRect(w / 2 - 7, top + 12, 14, h - top - 14);
    glow(ctx, w / 2, (top + h) / 2, w * 0.7, 'rgba(160,245,255,0.95)', 0.6 + p * 0.3);
  } else {
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(w / 2, top + 10);
    ctx.lineTo(w / 2, h - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(120,240,255,${p})`;
  ctx.lineWidth = 2.4;
  for (const sgn of [-1, 1]) {
    const cx = w / 2 + sgn * w * 0.24;
    const cy = (top + h) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx, cy - 10);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx + 16, cy);
    ctx.moveTo(cx, cy + 16);
    ctx.lineTo(cx, cy + 30);
    ctx.stroke();
  }
}

export function drawProp(ctx: Ctx, id: string, x: number, y: number, w: number, h: number, t: number) {
  const p = PROPS[id];
  if (!p) return;
  const up = p.up * T;
  if (p.live) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    p.paint(ctx, w, h, t);
    ctx.restore();
    return;
  }
  const pad = 12;
  const img = cached(`prop:${id}:${w}:${h}`, w + pad * 2, h + up + pad, (c) => {
    c.translate(pad, up);
    p.paint(c, w, h, 0);
  });
  ctx.drawImage(img, x - pad, y - up, w + pad * 2, h + up + pad);
}

// ---------------- 背景 ----------------

type BgPainter = (ctx: Ctx, t: number, w: number, h: number) => void;

function deckFloor(ctx: Ctx, w: number, h: number, y0: number) {
  ctx.fillStyle = vgrad(ctx, y0, h, [
    [0, '#8a6444'],
    [1, '#c9986a'],
  ]);
  ctx.fillRect(0, y0, w, h - y0);
  ctx.strokeStyle = 'rgba(60,30,10,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const y = y0 + k * k * (h - y0);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 70, y0);
    ctx.lineTo(w / 2 + i * 220, h);
    ctx.stroke();
  }
  ctx.fillStyle = vgrad(ctx, y0, y0 + 40, [
    [0, 'rgba(20,10,50,0.5)'],
    [1, 'rgba(20,10,50,0)'],
  ]);
  ctx.fillRect(0, y0, w, 40);
}

const BG: Record<string, BgPainter> = {
  title(ctx, t, w, h) {
    const hz = h * 0.56;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h, t, 1);
    townSilhouette(ctx, w * 0.3, hz + 8, 1.15, t);
    ctx.globalAlpha = 0.25;
    ctx.save();
    ctx.translate(0, (hz + 8) * 2);
    ctx.scale(1, -1);
    townSilhouette(ctx, w * 0.3, hz + 8, 1.15, t, false);
    ctx.restore();
    ctx.globalAlpha = 1;
    // 往天上飘的潮光
    const r = rnd(23);
    for (let i = 0; i < 40; i++) {
      const sp = 14 + r() * 30;
      const x = r() * w + Math.sin(t * 0.6 + i) * 16;
      const y = h - ((t * sp + r() * h) % (h * 0.6));
      const a = (y - h * 0.4) / (h * 0.6);
      glow(ctx, x, y, 10, 'rgba(150,245,255,0.95)', Math.max(0, a) * 0.6);
      ell(ctx, x, y, 1.6, 1.6, `rgba(235,255,255,${Math.max(0, a)})`);
    }
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, 'rgba(6,8,30,0.35)'],
      [0.5, 'rgba(6,8,30,0)'],
      [1, 'rgba(6,8,30,0.5)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  },
  bg_dock(ctx, t, w, h) {
    const hz = h * 0.3;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h * 0.37, t, 0.6);
    deckFloor(ctx, w, h, h * 0.345);
    for (const x of [70, w - 110]) {
      rr(ctx, x, h * 0.2, 14, h * 0.2, 4, '#5d4030', LINE, 2.4);
      ctx.strokeStyle = '#e8d9b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 7, h * 0.23);
      ctx.quadraticCurveTo(w / 2, h * 0.33, x > w / 2 ? 77 : w - 103, h * 0.23);
      ctx.stroke();
    }
  },
  bg_reef(ctx, t, w, h) {
    const hz = h * 0.28;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h * 0.4, t, 0.4);
    ctx.fillStyle = vgrad(ctx, h * 0.33, h, [
      [0, '#bfa77a'],
      [0.5, '#e3d19c'],
      [1, '#ecdcae'],
    ]);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.37);
    ctx.quadraticCurveTo(w * 0.3, h * 0.32, w * 0.6, h * 0.36);
    ctx.quadraticCurveTo(w * 0.85, h * 0.39, w, h * 0.34);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    const r = rnd(5);
    for (let i = 0; i < 6; i++) {
      const x = r() * w,
        s = 30 + r() * 50;
      const y = h * 0.36 + r() * 10;
      poly(ctx, [x - s, y, x - s * 0.6, y - s * 0.7, x + s * 0.1, y - s, x + s * 0.8, y - s * 0.5, x + s, y], i % 2 ? '#6c7499' : '#8a93b5', LINE, 2.4);
    }
    for (let i = 0; i < 40; i++) ell(ctx, r() * w, h * 0.4 + r() * h * 0.6, 3 + r() * 6, 2 + r() * 2, 'rgba(160,130,80,0.28)');
  },
  bg_cave(ctx, t, w, h) {
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, '#0c1028'],
      [0.55, '#1e2a52'],
      [1, '#2a3a66'],
    ]);
    ctx.fillRect(0, 0, w, h);
    const r = rnd(9);
    for (let i = 0; i < 9; i++) {
      const x = r() * w,
        y = h * 0.14 + r() * h * 0.2;
      glow(ctx, x, y, 60 + r() * 60, 'rgba(110,230,255,0.9)', 0.16 + Math.sin(t * 1.4 + i) * 0.06);
      poly(ctx, [x - 8, y + 18, x, y - 22, x + 8, y + 18], '#6ad8f5', LINE, 2);
    }
    for (let i = 0; i < 14; i++) {
      const x = (i / 13) * w + (r() - 0.5) * 60,
        l = 40 + r() * 90;
      poly(ctx, [x - 26, 0, x, l, x + 26, 0], '#141834', '#0a0c20', 2);
    }
    ctx.fillStyle = vgrad(ctx, h * 0.33, h, [
      [0, '#2c3a66'],
      [1, '#4a5273'],
    ]);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.39);
    ctx.quadraticCurveTo(w / 2, h * 0.32, w, h * 0.39);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#9fe8ff';
      ctx.fillRect(r() * w, h * 0.42 + r() * h * 0.58, 30 + r() * 60, 1.5);
    }
    ctx.globalAlpha = 1;
  },
  bg_boss(ctx, t, w, h) {
    BG.bg_cave(ctx, t, w, h);
    ctx.globalAlpha = 0.5;
    bigBell(ctx, w * 0.6, h * 0.42, 300, t, 0, -0.18);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(40,10,70,0.35)';
    ctx.fillRect(0, 0, w, h);
    glow(ctx, w * 0.3, h * 0.55, 420, 'rgba(170,90,255,0.9)', 0.22 + Math.sin(t * 1.8) * 0.06);
  },
};

export function drawBackground(ctx: Ctx, id: string, t: number, w: number, h: number) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  (BG[id] ?? BG.bg_dock)(ctx, t, w, h);
  ctx.restore();
}

// ---------------- 过场分镜 ----------------

type PanelPainter = (ctx: Ctx, w: number, h: number, t: number) => void;

const PANELS: Record<string, PanelPainter> = {
  // 从轨道上看澜汐：一半永昼，一半永夜
  p_planet(ctx, w, h, t) {
    ctx.fillStyle = '#04050f';
    ctx.fillRect(0, 0, w, h);
    const r = rnd(3);
    for (let i = 0; i < 140; i++) {
      ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * (0.4 + r()) + i));
      ell(ctx, r() * w, r() * h, 0.6 + r(), 0.6 + r(), '#fff');
    }
    ctx.globalAlpha = 1;
    const cx = w * 0.5,
      cy = h * 0.56,
      R = Math.min(w, h) * 0.36;
    glow(ctx, cx, cy, R * 1.6, 'rgba(90,170,255,0.8)', 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    g.addColorStop(0, '#ffe6b0');
    g.addColorStop(0.3, '#5ac0e8');
    g.addColorStop(0.5, '#2a66b8');
    g.addColorStop(0.62, '#0a1a48');
    g.addColorStop(1, '#03040c');
    ctx.fillStyle = g;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 16; i++) ell(ctx, cx - R + r() * R * 1.1, cy - R + r() * R * 2, 20 + r() * 50, 4 + r() * 7, 'rgba(255,255,255,0.35)');
    // 暮光带上一圈细细的光
    const tw = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    tw.addColorStop(0.44, 'rgba(255,160,140,0)');
    tw.addColorStop(0.54, `rgba(255,170,150,${0.6 + Math.sin(t * 1.5) * 0.15})`);
    tw.addColorStop(0.62, 'rgba(120,240,255,0.5)');
    tw.addColorStop(0.7, 'rgba(120,240,255,0)');
    ctx.fillStyle = tw;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
  },
  p_town(ctx, w, h, t) {
    const hz = h * 0.6;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h, t, 0.25);
    townSilhouette(ctx, w * 0.5, hz + 10, Math.min(1.6, w / 420), t);
  },
  p_tide(ctx, w, h, t) {
    const hz = h * 0.42;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h, t, 1.4);
    // 栈桥上看潮的人
    ctx.fillStyle = '#120e30';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    for (let i = 0; i < 8; i++) ctx.fillRect(i * (w / 7) - 6, h * 0.78, 12, h * 0.3);
    for (const [x, s] of [
      [0.22, 1],
      [0.3, 0.7],
      [0.62, 0.95],
      [0.7, 0.6],
      [0.76, 0.9],
    ]) {
      const px = w * x,
        py = h * 0.78;
      ell(ctx, px, py - 62 * s, 13 * s, 13 * s, '#120e30');
      rr(ctx, px - 12 * s, py - 50 * s, 24 * s, 52 * s, 8 * s, '#120e30');
    }
  },
  p_bell(ctx, w, h, t) {
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, '#3a2f7a'],
      [1, '#ffb27a'],
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,240,200,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.35 + i / 5) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.42, 60 + k * Math.max(w, h) * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    bigBell(ctx, w * 0.5, h * 0.72, Math.min(w, h) * 0.62, t, 0.8, Math.sin(t * 2.2) * 0.14);
    // 被钟声逼退的影子
    ctx.fillStyle = 'rgba(30,10,60,0.75)';
    for (const x of [0.08, 0.2, 0.84, 0.94]) {
      const px = w * x,
        py = h * 0.9 + Math.sin(t * 2 + x * 9) * 4;
      ctx.beginPath();
      ctx.moveTo(px - 30, py);
      ctx.bezierCurveTo(px - 34, py - 60, px + 34, py - 60, px + 30, py);
      ctx.fill();
    }
  },
  p_early(ctx, w, h, t) {
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, '#06081c'],
      [0.5, '#101a44'],
      [1, '#0a2a5a'],
    ]);
    ctx.fillRect(0, 0, w, h);
    const hz = h * 0.46;
    townSilhouette(ctx, w * 0.5, hz, Math.min(1.3, w / 480), t);
    sea(ctx, w, hz, h, t, 0);
    ctx.fillStyle = 'rgba(6,10,36,0.55)';
    ctx.fillRect(0, hz, w, h - hz);
    const p = 0.6 + Math.sin(t * 1.2) * 0.25;
    glow(ctx, w * 0.5, h * 1.05, Math.max(w, h) * 0.7, 'rgba(110,240,255,0.95)', p);
    const r = rnd(41);
    for (let i = 0; i < 50; i++) {
      const x = r() * w,
        y = h - ((t * (20 + r() * 40) + r() * h) % (h * 0.56));
      ell(ctx, x, y, 1.5 + r() * 2, 1.5 + r() * 2, `rgba(220,255,255,${0.4 + r() * 0.5})`);
    }
  },
  p_door(ctx, w, h, t) {
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, '#0a0e24'],
      [1, '#1e2a52'],
    ]);
    ctx.fillRect(0, 0, w, h);
    const gw = Math.min(w * 0.5, h * 0.9),
      gh = gw * 1.1;
    ctx.save();
    ctx.translate(w / 2 - gw / 2, h * 0.94 - gh + 62);
    ctx.scale(gw / 144, gw / 144);
    gate(ctx, 144, 96, t, 1);
    ctx.restore();
    glow(ctx, w / 2, h * 0.55, Math.max(w, h) * 0.5, 'rgba(160,245,255,0.9)', 0.3 + Math.sin(t * 2) * 0.1);
  },
  p_dawn(ctx, w, h, t) {
    const hz = h * 0.6;
    twilightSky(ctx, w, h, t, hz);
    sea(ctx, w, hz, h, t, 0.5);
    townSilhouette(ctx, w * 0.5, hz + 10, Math.min(1.6, w / 420), t);
    ctx.strokeStyle = 'rgba(255,240,200,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.3 + i / 4) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(w * 0.5, hz - 150 * Math.min(1.6, w / 420), 20 + k * w * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  p_end(ctx, w, h, t) {
    ctx.fillStyle = vgrad(ctx, 0, h, [
      [0, '#06081c'],
      [1, '#14204a'],
    ]);
    ctx.fillRect(0, 0, w, h);
    sea(ctx, w, h * 0.7, h, t, 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eef6ff';
    ctx.font = '900 64px "Noto Serif SC","Songti SC","SimSun","Noto Serif CJK SC",serif';
    ctx.shadowColor = 'rgba(110,220,255,0.9)';
    ctx.shadowBlur = 26;
    ctx.fillText('第一章　早到的星潮', w / 2, h * 0.36);
    ctx.shadowBlur = 0;
    ctx.font = '500 28px "Noto Sans SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle = '#9fe8ff';
    ctx.fillText('— 完 —', w / 2, h * 0.5);
  },
};

export function drawPanel(ctx: Ctx, id: string, x: number, y: number, w: number, h: number, t: number) {
  const p = PANELS[id];
  if (!p) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  p(ctx, w, h, t);
  ctx.restore();
}
