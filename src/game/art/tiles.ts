// 《星潮遗歌》美术 · 地图图块

import { TILE } from '../../engine/game';
import { shade } from '../../engine/util';
import { LINE, cached, ell, glow, poly, rnd, rr, vgrad, type Ctx } from './common';

const T = TILE;
const N = 1,
  S = 4; // 邻接掩码：上、下

type Painter = (ctx: Ctx, r: () => number, mask: number, frame: number) => void;

function speckle(ctx: Ctx, r: () => number, n: number, colors: string[], size = 1.6) {
  for (let i = 0; i < n; i++) ell(ctx, r() * T, r() * T, size * (0.5 + r()), size * (0.4 + r() * 0.6), colors[Math.floor(r() * colors.length)]);
}

function ripples(ctx: Ctx, r: () => number, frame: number, color: string, n = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    const x = r() * T,
      y = 6 + r() * (T - 12),
      w = 7 + r() * 9;
    const ph = (frame + Math.floor(r() * 4)) % 4;
    ctx.globalAlpha = [0.9, 0.6, 0.25, 0.55][ph];
    ctx.beginPath();
    ctx.moveTo(x - w + ph, y);
    ctx.quadraticCurveTo(x + ph, y - 3.5, x + w + ph, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

const GROUND: Record<string, Painter> = {
  deck(ctx, r, mask) {
    ctx.fillStyle = '#c9986a';
    ctx.fillRect(0, 0, T, T);
    for (let i = 0; i < 3; i++) {
      const y = i * 16;
      ctx.fillStyle = ['#d3a474', '#c69363', '#cc9c6c'][Math.floor(r() * 3)];
      ctx.fillRect(0, y + 1, T, 14);
      ctx.fillStyle = 'rgba(90,50,20,0.35)';
      ctx.fillRect(0, y + 15, T, 1.5);
      ctx.fillStyle = 'rgba(255,240,210,0.25)';
      ctx.fillRect(0, y + 1, T, 1.5);
      const sx = Math.floor(r() * 3) * 16 + 8;
      ctx.fillStyle = 'rgba(90,50,20,0.3)';
      ctx.fillRect(sx, y + 1, 1.5, 14);
      ell(ctx, sx - 3, y + 5, 1, 1, 'rgba(70,40,20,0.55)');
      ell(ctx, sx + 4, y + 11, 1, 1, 'rgba(70,40,20,0.55)');
      ctx.strokeStyle = 'rgba(120,70,30,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r() * 20, y + 6 + r() * 4);
      ctx.lineTo(24 + r() * 24, y + 6 + r() * 4);
      ctx.stroke();
    }
    if (mask & S) {
      ctx.fillStyle = 'rgba(60,30,10,0.4)';
      ctx.fillRect(0, T - 4, T, 4);
    }
  },
  water(ctx, r, mask, frame) {
    ctx.fillStyle = vgrad(ctx, 0, T, [
      [0, '#2c9fc6'],
      [1, '#2590bb'],
    ]);
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 4, ['rgba(20,90,140,0.35)'], 5);
    ripples(ctx, r, frame, 'rgba(210,245,255,0.75)');
    if (mask & N) {
      // 码头的桩脚与阴影
      ctx.fillStyle = '#7b5433';
      ctx.fillRect(0, 0, T, 9);
      ctx.fillStyle = '#5e3e25';
      ctx.fillRect(0, 7, T, 3);
      for (const px of [6, 30]) {
        ctx.fillStyle = '#6a472b';
        ctx.fillRect(px, 9, 8, 10);
        ctx.fillStyle = 'rgba(210,245,255,0.6)';
        ctx.fillRect(px - 2, 19, 12, 1.5);
      }
      ctx.fillStyle = vgrad(ctx, 9, 26, [
        [0, 'rgba(8,40,80,0.5)'],
        [1, 'rgba(8,40,80,0)'],
      ]);
      ctx.fillRect(0, 9, T, 17);
    }
  },
  sea(ctx, r, mask, frame) {
    ctx.fillStyle = vgrad(ctx, 0, T, [
      [0, '#1f7fb0'],
      [1, '#1a74a6'],
    ]);
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 4, ['rgba(10,60,110,0.4)'], 6);
    ripples(ctx, r, frame, 'rgba(190,235,255,0.55)', 2);
    if (mask & N) {
      ctx.fillStyle = vgrad(ctx, 0, 18, [
        [0, 'rgba(230,250,255,0.75)'],
        [0.3, 'rgba(120,210,240,0.5)'],
        [1, 'rgba(120,210,240,0)'],
      ]);
      ctx.fillRect(0, 0, T, 18);
    }
  },
  shallow(ctx, r, _m, frame) {
    ctx.fillStyle = '#7fd6d6';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 5, ['rgba(240,225,170,0.45)', 'rgba(60,170,180,0.35)'], 5);
    ripples(ctx, r, frame, 'rgba(255,255,255,0.85)');
  },
  sand(ctx, r, mask) {
    ctx.fillStyle = '#ecdcae';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 14, ['#f5e9c4', '#dcc88f', '#e3d19c'], 1.8);
    if (r() < 0.25) {
      const x = 10 + r() * 28,
        y = 10 + r() * 28;
      ell(ctx, x, y, 4, 3, '#fff3e6', '#c9a98a', 1);
      ctx.strokeStyle = '#d8b59a';
      ctx.lineWidth = 0.8;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        ctx.lineTo(x + i * 3, y - 2.5);
        ctx.stroke();
      }
    }
    if (mask & S) {
      ctx.fillStyle = 'rgba(160,130,80,0.25)';
      ctx.fillRect(0, T - 3, T, 3);
    }
  },
  grass(ctx, r) {
    ctx.fillStyle = '#6fc79c';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 8, ['#7fd3a8', '#5fb98d'], 4);
    ctx.strokeStyle = '#3f9a76';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const x = 4 + r() * 40,
        y = 8 + r() * 36;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y - 6);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2.5, y - 5);
      ctx.stroke();
    }
    if (r() < 0.3) ell(ctx, 8 + r() * 32, 8 + r() * 32, 2.2, 2.2, '#fff6b0', '#e0b84a', 0.8);
  },
  cave(ctx, r) {
    ctx.fillStyle = '#5f6a96';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 7, ['#6a76a4', '#566088', '#64709c'], 6);
    ctx.strokeStyle = 'rgba(25,28,55,0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 2; i++) {
      let x = r() * T,
        y = r() * T;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (r() - 0.5) * 16;
        y += (r() - 0.3) * 12;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    speckle(ctx, r, 3, ['rgba(150,230,255,0.35)'], 1);
  },
  cavewall(ctx, r, mask) {
    ctx.fillStyle = '#20254a';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 5, ['#282e58', '#1a1e3e'], 7);
    if (mask & S) {
      // 朝向玩家的岩壁立面
      ctx.fillStyle = vgrad(ctx, 14, T, [
        [0, '#5b648c'],
        [0.6, '#3c4368'],
        [1, '#262b4a'],
      ]);
      ctx.fillRect(0, 14, T, T - 14);
      ctx.strokeStyle = 'rgba(20,22,48,0.55)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const x = r() * T;
        ctx.beginPath();
        ctx.moveTo(x, 16);
        ctx.lineTo(x + (r() - 0.5) * 8, 28 + r() * 10);
        ctx.lineTo(x + (r() - 0.5) * 10, T);
        ctx.stroke();
      }
      ctx.fillStyle = '#7f8ab8';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      for (let x = 0; x <= T; x += 8) ctx.lineTo(x, 12 + r() * 5);
      ctx.lineTo(T, 10);
      ctx.lineTo(0, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(8,10,28,0.45)';
      ctx.fillRect(0, T - 5, T, 5);
    }
  },
  wet(ctx, r, _m, frame) {
    ctx.fillStyle = '#2c5f7c';
    ctx.fillRect(0, 0, T, T);
    speckle(ctx, r, 5, ['rgba(20,50,80,0.5)', 'rgba(70,150,180,0.3)'], 6);
    ripples(ctx, r, frame, 'rgba(160,235,255,0.6)', 2);
  },
  abyss(ctx, r, mask, frame) {
    ctx.fillStyle = '#081226';
    ctx.fillRect(0, 0, T, T);
    for (let i = 0; i < 3; i++) {
      const x = r() * T,
        y = r() * T;
      const on = (frame + Math.floor(r() * 4)) % 4;
      glow(ctx, x, y, 7 + on * 2, 'rgba(110,230,255,0.9)', 0.25 + on * 0.12);
      ell(ctx, x, y, 1.1, 1.1, '#dffcff');
    }
    if (mask & N) {
      ctx.fillStyle = vgrad(ctx, 0, 14, [
        [0, 'rgba(120,220,255,0.35)'],
        [1, 'rgba(120,220,255,0)'],
      ]);
      ctx.fillRect(0, 0, T, 14);
    }
  },
  metal(ctx, r) {
    ctx.fillStyle = '#56708a';
    ctx.fillRect(0, 0, T, T);
    rr(ctx, 2, 2, T - 4, T - 4, 5, '#65829c', 'rgba(20,40,70,0.6)', 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(5, 5, T - 10, 3);
    ctx.strokeStyle = 'rgba(120,240,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (r() < 0.5) {
      ctx.moveTo(8, 24);
      ctx.lineTo(20, 24);
      ctx.lineTo(26, 32);
      ctx.lineTo(40, 32);
    } else {
      ctx.moveTo(24, 8);
      ctx.lineTo(24, 20);
      ctx.lineTo(32, 28);
      ctx.lineTo(32, 40);
    }
    ctx.stroke();
    for (const [x, y] of [
      [7, 7],
      [41, 7],
      [7, 41],
      [41, 41],
    ])
      ell(ctx, x, y, 1.5, 1.5, 'rgba(20,40,70,0.6)');
  },
  bridge(ctx, r) {
    ctx.fillStyle = '#2590bb';
    ctx.fillRect(0, 0, T, T);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#b98a5c', '#c4966a', '#b28152'][Math.floor(r() * 3)];
      ctx.fillRect(4, i * 12 + 1, T - 8, 10);
      ctx.fillStyle = 'rgba(70,40,20,0.4)';
      ctx.fillRect(4, i * 12 + 10, T - 8, 2);
    }
    ctx.fillStyle = '#7b5433';
    ctx.fillRect(2, 0, 4, T);
    ctx.fillRect(T - 6, 0, 4, T);
  },
};

type ObjPainter = { w?: number; h: number; paint: (ctx: Ctx, r: () => number, frame: number, w: number, h: number) => void };

function shadow(ctx: Ctx, cx: number, by: number, rx: number) {
  ell(ctx, cx, by - 3, rx, rx * 0.32, 'rgba(10,20,50,0.28)');
}

function coralBranch(ctx: Ctx, r: () => number, x: number, y: number, len: number, ang: number, depth: number, color: string) {
  const x2 = x + Math.cos(ang) * len,
    y2 = y + Math.sin(ang) * len;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = depth * 2.2 + 3.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = depth * 2.2 + 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  if (depth > 0) {
    coralBranch(ctx, r, x2, y2, len * 0.72, ang - 0.5 - r() * 0.3, depth - 1, color);
    coralBranch(ctx, r, x2, y2, len * 0.72, ang + 0.5 + r() * 0.3, depth - 1, color);
  } else ell(ctx, x2, y2, 2.2, 2.2, shade('#ffffff', 0), undefined);
}

const OBJECTS: Record<string, ObjPainter> = {
  rock: {
    h: 56,
    paint(ctx, r, _f, w, h) {
      shadow(ctx, w / 2, h, 20);
      poly(ctx, [6, h - 8, 10, h - 30 - r() * 6, 22, h - 42, 36, h - 36 - r() * 4, 43, h - 16, 38, h - 6, 14, h - 4], '#8a93b5', LINE, 2);
      poly(ctx, [12, h - 28, 22, h - 39, 33, h - 33, 24, h - 26], '#aab2d0');
      poly(ctx, [10, h - 10, 24, h - 22, 38, h - 14, 37, h - 7, 14, h - 5], '#6c7499');
    },
  },
  coral: {
    h: 64,
    paint(ctx, r, _f, w, h) {
      shadow(ctx, w / 2, h, 18);
      const col = r() < 0.5 ? '#ff8fa8' : '#ffa66b';
      coralBranch(ctx, r, w / 2, h - 5, 16, -Math.PI / 2, 2, col);
      coralBranch(ctx, r, w / 2 - 6, h - 5, 10, -Math.PI / 2 - 0.7, 1, col);
      coralBranch(ctx, r, w / 2 + 6, h - 5, 10, -Math.PI / 2 + 0.7, 1, col);
    },
  },
  kelp: {
    h: 84,
    paint(ctx, r, f, w, h) {
      shadow(ctx, w / 2, h, 16);
      for (let i = 0; i < 4; i++) {
        const x = 10 + i * 9;
        const sway = Math.sin(f * 1.57 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(x, h - 4);
        ctx.bezierCurveTo(x - 8, h - 30, x + 10 + sway, h - 46, x + sway, h - 62 - r() * 14);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.strokeStyle = i % 2 ? '#3fae8a' : '#2f9478';
        ctx.lineWidth = 5.5;
        ctx.stroke();
      }
    },
  },
  crystal: {
    w: 96,
    h: 72,
    paint(ctx, r, f, w, h) {
      glow(ctx, w / 2, h - 26, 34, 'rgba(120,235,255,0.9)', 0.3 + (f % 2) * 0.12);
      shadow(ctx, w / 2, h, 16);
      const sh = (x: number, ht: number, wd: number, c: string) => {
        poly(ctx, [x - wd, h - 6, x - wd * 0.7, h - ht * 0.7, x, h - ht, x + wd * 0.7, h - ht * 0.7, x + wd, h - 6], c, LINE, 1.8);
        poly(ctx, [x - wd * 0.3, h - 8, x - wd * 0.2, h - ht * 0.7, x, h - ht + 3], 'rgba(255,255,255,0.65)');
      };
      sh(w / 2 - 10, 30 + r() * 6, 6, '#6ad8f5');
      sh(w / 2 + 10, 34 + r() * 6, 6, '#58c6ee');
      sh(w / 2, 50 + r() * 8, 8, '#8be8ff');
    },
  },
  stalag: {
    h: 72,
    paint(ctx, r, _f, w, h) {
      shadow(ctx, w / 2, h, 16);
      const cone = (x: number, ht: number, wd: number) => {
        poly(ctx, [x - wd, h - 5, x - 1.5, h - ht, x + 1.5, h - ht, x + wd, h - 5], '#69729a', LINE, 1.8);
        poly(ctx, [x - wd * 0.5, h - 7, x - 0.5, h - ht + 3, x + 1, h - 8], '#8f99c2');
      };
      cone(w / 2 + 9, 26 + r() * 8, 7);
      cone(w / 2 - 6, 46 + r() * 12, 10);
    },
  },
  crate: {
    h: 58,
    paint(ctx, _r, _f, w, h) {
      shadow(ctx, w / 2, h, 20);
      rr(ctx, 7, h - 40, 34, 34, 3, '#b98654', LINE, 2);
      ctx.fillStyle = '#d2a26f';
      ctx.fillRect(9, h - 38, 30, 5);
      ctx.strokeStyle = '#7b5433';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(11, h - 31, 26, 22);
      ctx.beginPath();
      ctx.moveTo(11, h - 31);
      ctx.lineTo(37, h - 9);
      ctx.moveTo(37, h - 31);
      ctx.lineTo(11, h - 9);
      ctx.stroke();
    },
  },
  barrel: {
    h: 58,
    paint(ctx, _r, _f, w, h) {
      shadow(ctx, w / 2, h, 18);
      rr(ctx, 10, h - 42, 28, 37, 9, '#a8744a', LINE, 2);
      ell(ctx, w / 2, h - 40, 12, 4.5, '#c79566', LINE, 1.5);
      ctx.fillStyle = '#5d6b86';
      ctx.fillRect(10, h - 31, 28, 3.5);
      ctx.fillRect(10, h - 16, 28, 3.5);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(14, h - 36, 4, 26);
    },
  },
  lamp: {
    w: 110,
    h: 110,
    paint(ctx, _r, f, w, h) {
      glow(ctx, w / 2, h - 86, 42, 'rgba(255,225,150,0.95)', 0.4 + (f % 2) * 0.08);
      shadow(ctx, w / 2, h, 10);
      rr(ctx, w / 2 - 2.5, h - 78, 5, 74, 2, '#5d6b86', LINE, 1.5);
      rr(ctx, w / 2 - 6, h - 9, 12, 6, 2, '#4b5873', LINE, 1.5);
      rr(ctx, w / 2 - 9, h - 100, 18, 24, 6, '#fff1b8', LINE, 2);
      rr(ctx, w / 2 - 11, h - 104, 22, 6, 2, '#4b5873', LINE, 1.5);
      ell(ctx, w / 2, h - 88, 4, 6, '#ffffff');
    },
  },
  fence: {
    h: 58,
    paint(ctx, _r, _f, w, h) {
      for (const x of [4, w - 10]) rr(ctx, x, h - 34, 6, 30, 2, '#9a6d44', LINE, 1.5);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 4.5;
      for (const y of [h - 27, h - 16]) {
        ctx.beginPath();
        ctx.moveTo(-2, y);
        ctx.quadraticCurveTo(w / 2, y + 5, w + 2, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e8d9b0';
      ctx.lineWidth = 2.5;
      for (const y of [h - 27, h - 16]) {
        ctx.beginPath();
        ctx.moveTo(-2, y);
        ctx.quadraticCurveTo(w / 2, y + 5, w + 2, y);
        ctx.stroke();
      }
    },
  },
  planter: {
    h: 64,
    paint(ctx, r, _f, w, h) {
      shadow(ctx, w / 2, h, 18);
      rr(ctx, 8, h - 24, 32, 20, 4, '#d98a5c', LINE, 2);
      ctx.fillStyle = '#eda97c';
      ctx.fillRect(10, h - 22, 28, 4);
      for (let i = 0; i < 5; i++) {
        const x = 12 + i * 6,
          y = h - 28 - r() * 12;
        ell(ctx, x, y + 4, 6, 7, i % 2 ? '#4fb58a' : '#3f9f78', LINE, 1.2);
      }
      for (let i = 0; i < 4; i++) ell(ctx, 13 + r() * 22, h - 34 - r() * 12, 3, 3, ['#ff8fa8', '#fff1a0', '#ffffff'][i % 3], LINE, 1);
    },
  },
  pillar: {
    h: 110,
    paint(ctx, _r, f, w, h) {
      shadow(ctx, w / 2, h, 18);
      rr(ctx, 8, h - 14, 32, 10, 3, '#3f556e', LINE, 2);
      rr(ctx, 12, h - 96, 24, 84, 4, '#6d8aa6', LINE, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(15, h - 92, 5, 76);
      rr(ctx, 8, h - 104, 32, 10, 3, '#4d6680', LINE, 2);
      ctx.strokeStyle = `rgba(120,240,255,${0.6 + (f % 2) * 0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, h - 88);
      ctx.lineTo(24, h - 60);
      ctx.lineTo(30, h - 52);
      ctx.lineTo(30, h - 24);
      ctx.stroke();
    },
  },
};

// 让替换图和占位画共用同一尺寸，避免高清贴图改变占地和脚底锚点。
export function objectSize(id: string) {
  const object = OBJECTS[id];
  if (object) return { width: object.w ?? T, height: object.h };
  return undefined;
}

export function tile(id: string, variant: number, frame: number): CanvasImageSource | null {
  const g = GROUND[id];
  if (g) {
    const mask = variant >> 2;
    // 只有岸线、墙沿相关的两位会影响画面，其余位不用分开缓存
    const m = mask & (N | S);
    const v = variant & 3;
    return cached(`g:${id}:${v}:${m}:${frame}`, T, T, (ctx) => g(ctx, rnd(v * 31 + id.length * 7 + 5), m, frame));
  }
  const o = OBJECTS[id];
  if (o) {
    const w = o.w ?? T;
    return cached(`o:${id}:${variant}:${frame}`, w, o.h, (ctx) => o.paint(ctx, rnd(variant * 17 + id.length * 3 + 1), frame, w, o.h));
  }
  return null;
}
