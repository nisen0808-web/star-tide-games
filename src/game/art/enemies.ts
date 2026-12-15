// 《星潮遗歌》美术 · 敌人（原创生物，矢量实时绘制，自带待机动画）
// 坐标系：原点在脚底中点，身高约 100 单位。

import { LINE, ell, glow, poly, rr, vgrad, type Ctx } from './common';

type EnemyPainter = (ctx: Ctx, t: number) => void;

const E: Record<string, EnemyPainter> = {
  // 潮蚀水母：半透明的伞盖，里面有一颗发光的核
  jelly(ctx, t) {
    const bob = Math.sin(t * 2.2) * 4;
    ctx.translate(0, -18 + bob);
    for (let i = 0; i < 5; i++) {
      const x = -24 + i * 12;
      ctx.beginPath();
      ctx.moveTo(x, -40);
      for (let k = 1; k <= 6; k++) ctx.lineTo(x + Math.sin(t * 3 + i + k * 0.9) * 5, -40 + k * 8);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#b99bff' : '#8fe2ff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    const sq = 1 + Math.sin(t * 2.2) * 0.04;
    ctx.save();
    ctx.scale(sq, 1 / sq);
    ctx.beginPath();
    ctx.moveTo(-34, -40);
    ctx.bezierCurveTo(-40, -96, 40, -96, 34, -40);
    ctx.quadraticCurveTo(22, -32, 11, -40);
    ctx.quadraticCurveTo(0, -32, -11, -40);
    ctx.quadraticCurveTo(-22, -32, -34, -40);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, -90, -36, [
      [0, 'rgba(190,240,255,0.92)'],
      [0.6, 'rgba(120,170,255,0.85)'],
      [1, 'rgba(160,120,240,0.85)'],
    ]);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    glow(ctx, 0, -60, 22, 'rgba(255,255,255,0.95)', 0.6 + Math.sin(t * 4) * 0.2);
    ell(ctx, 0, -60, 6, 6, '#ffffff');
    ell(ctx, -14, -56, 4.5, 6, LINE);
    ell(ctx, 14, -56, 4.5, 6, LINE);
    ell(ctx, -15, -58, 1.6, 2, '#fff');
    ell(ctx, 13, -58, 1.6, 2, '#fff');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -56, 28, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  },

  // 礁壳蟹：背着一块长了珊瑚的礁石
  crab(ctx, t) {
    const sw = Math.sin(t * 3) * 2;
    for (const sgn of [-1, 1])
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(sgn * 22, -18 + i * 3);
        ctx.lineTo(sgn * (40 + i * 5), -22 + i * 6 + sw * sgn * (i % 2 ? 1 : -1));
        ctx.lineTo(sgn * (44 + i * 6), -2);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = '#d9643f';
        ctx.lineWidth = 3.6;
        ctx.stroke();
      }
    ell(ctx, 0, -24, 36, 22, '#e9774b', LINE, 2.8);
    ell(ctx, 0, -18, 30, 12, '#f6a06f');
    // 背上的礁石和珊瑚
    poly(ctx, [-30, -34, -24, -58, -6, -68, 14, -62, 30, -40, 20, -30, -20, -30], '#7f89ad', LINE, 2.8);
    poly(ctx, [-22, -52, -6, -64, 8, -58, -6, -48], '#a4adcd');
    for (const [x, h, c] of [
      [-14, 16, '#ff8fa8'],
      [4, 22, '#8be8ff'],
      [18, 12, '#ffd36b'],
    ] as [number, number, string][]) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, -58);
      ctx.lineTo(x, -58 - h);
      ctx.moveTo(x, -58 - h * 0.5);
      ctx.lineTo(x + 6, -58 - h * 0.9);
      ctx.stroke();
      ctx.strokeStyle = c;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
    // 钳子
    for (const sgn of [-1, 1]) {
      const a = Math.sin(t * 2.5 + sgn) * 0.12;
      ctx.save();
      ctx.translate(sgn * 40, -30);
      ctx.rotate(sgn * (-0.4 + a));
      ell(ctx, sgn * 8, -6, 15, 11, '#f08757', LINE, 2.8);
      poly(ctx, [sgn * 14, -14, sgn * 30, -20, sgn * 20, -6], '#f6a06f', LINE, 2.4);
      poly(ctx, [sgn * 14, 0, sgn * 30, 2, sgn * 20, -6], '#d9643f', LINE, 2.4);
      ctx.restore();
    }
    for (const sgn of [-1, 1]) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sgn * 8, -30);
      ctx.lineTo(sgn * 9, -38);
      ctx.stroke();
      ell(ctx, sgn * 9, -40, 4.5, 4.5, '#fff', LINE, 2);
      ell(ctx, sgn * 9.5, -40, 2, 2.4, LINE);
    }
  },

  // 雾鳐：贴着水面滑翔的鳐鱼
  ray(ctx, t) {
    const flap = Math.sin(t * 3.2);
    ctx.translate(0, -30 + Math.sin(t * 1.8) * 5);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(14 + flap * 4, 8, 30, 26);
    ctx.stroke();
    ctx.strokeStyle = '#6a5fd0';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.bezierCurveTo(26, -60, 46, -48 - flap * 10, 58, -34 - flap * 16);
    ctx.bezierCurveTo(40, -30, 20, -18, 0, -14);
    ctx.bezierCurveTo(-20, -18, -40, -30, -58, -34 - flap * 16);
    ctx.bezierCurveTo(-46, -48 - flap * 10, -26, -60, 0, -62);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, -62, -14, [
      [0, '#8f86f0'],
      [1, '#4f47b0'],
    ]);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    for (const [x, y] of [
      [-30, -40],
      [-16, -32],
      [16, -32],
      [30, -40],
      [0, -26],
    ]) {
      glow(ctx, x, y - (Math.abs(x) > 20 ? flap * 6 : 0), 9, 'rgba(160,240,255,0.95)', 0.7);
      ell(ctx, x, y - (Math.abs(x) > 20 ? flap * 6 : 0), 2.4, 2.4, '#e6fcff');
    }
    ell(ctx, -9, -50, 4, 5, '#fff', LINE, 1.8);
    ell(ctx, 9, -50, 4, 5, '#fff', LINE, 1.8);
    ell(ctx, -9, -49, 1.8, 2.6, LINE);
    ell(ctx, 9, -49, 1.8, 2.6, LINE);
  },

  // 锈蚀哨机：旧时代留下的巡逻机，早就没人维护了
  drone(ctx, t) {
    ctx.translate(0, -22 + Math.sin(t * 2.6) * 3);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 12, -14);
      ctx.quadraticCurveTo(sgn * 16 + Math.sin(t * 3 + sgn) * 4, 0, sgn * 10, 14);
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = '#5a6478';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ell(ctx, 0, -42, 32, 30, '#8a93a6', LINE, 2.8);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -42, 32, 30, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#a9643c';
    for (const [x, y, r] of [
      [-22, -58, 12],
      [20, -26, 14],
      [-10, -18, 8],
      [26, -56, 7],
    ])
      ell(ctx, x, y, r, r * 0.8, '#a9643c');
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-32, -72, 64, 12);
    ctx.fillStyle = '#5a6478';
    ctx.fillRect(-34, -46, 68, 5);
    ctx.restore();
    ell(ctx, 0, -44, 14, 14, '#2a2f44', LINE, 2.6);
    const pulse = 0.6 + Math.sin(t * 5) * 0.3;
    glow(ctx, 0, -44, 22, 'rgba(255,80,60,0.95)', pulse);
    ell(ctx, 0, -44, 7, 7, '#ff5a45');
    ell(ctx, -2.5, -46.5, 2.2, 2.2, '#ffd0c0');
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -70);
    ctx.lineTo(16, -86);
    ctx.stroke();
    ell(ctx, 16, -88, 3.5, 3.5, '#ffd35a', LINE, 1.8);
    rr(ctx, -46, -50, 12, 14, 3, '#6d7588', LINE, 2.4);
    rr(ctx, 34, -50, 12, 14, 3, '#6d7588', LINE, 2.4);
  },

  // 蚀光鮟鱇：用头顶的灯引诱猎物
  angler(ctx, t) {
    ctx.translate(0, -16 + Math.sin(t * 2) * 3);
    poly(ctx, [30, -40, 52, -58, 48, -38, 54, -18, 30, -30], '#3a3260', LINE, 2.6);
    ctx.beginPath();
    ctx.moveTo(-40, -36);
    ctx.bezierCurveTo(-38, -78, 30, -80, 36, -38);
    ctx.bezierCurveTo(30, -4, -30, -2, -40, -36);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, -76, -4, [
      [0, '#5a4f8f'],
      [1, '#2c2650'],
    ]);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // 大嘴与尖牙
    ctx.beginPath();
    ctx.moveTo(-40, -36);
    ctx.quadraticCurveTo(-14, -22 + Math.sin(t * 2) * 2, 14, -34);
    ctx.quadraticCurveTo(-10, -4, -36, -24);
    ctx.closePath();
    ctx.fillStyle = '#1a1030';
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 5; i++) poly(ctx, [-34 + i * 9, -33 + i * 1.2, -30 + i * 9, -22 + i, -26 + i * 9, -32 + i * 1.2], '#fff', LINE, 1.2);
    ell(ctx, -16, -52, 8, 8, '#f4f0ff', LINE, 2.2);
    ell(ctx, -18, -52, 3, 4, LINE);
    poly(ctx, [0, -72, 14, -88, 20, -70], '#463c78', LINE, 2.4);
    // 灯
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -72);
    ctx.quadraticCurveTo(-34, -98, -50, -74);
    ctx.stroke();
    const p = 0.7 + Math.sin(t * 4) * 0.25;
    glow(ctx, -50, -70, 26, 'rgba(190,150,255,0.95)', p);
    ell(ctx, -50, -70, 6, 6, '#f0e0ff', LINE, 1.8);
  },

  // 盐晶蜥：背上结满盐晶，牙齿带毒
  lizard(ctx, t) {
    const sw = Math.sin(t * 3) * 3;
    ctx.beginPath();
    ctx.moveTo(26, -22);
    ctx.quadraticCurveTo(54, -20 + sw, 58, -40 + sw);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = '#5fae8f';
    ctx.lineWidth = 7;
    ctx.stroke();
    for (const x of [-22, 18]) {
      rr(ctx, x - 5, -16, 10, 16, 4, '#4f9a7d', LINE, 2.4);
      rr(ctx, x - 8, -4, 15, 6, 3, '#3f806a', LINE, 2);
    }
    ell(ctx, 0, -28, 34, 17, '#6fc49f', LINE, 2.8);
    ell(ctx, -2, -22, 26, 8, '#b8ecd2');
    for (const [x, h] of [
      [-14, 20],
      [0, 28],
      [14, 22],
      [26, 14],
    ]) {
      poly(ctx, [x - 7, -40, x - 2, -40 - h, x + 3, -40 - h * 0.9, x + 7, -40], '#eaf8ff', LINE, 2.2);
      poly(ctx, [x - 2, -42, x - 1, -40 - h + 3, x + 1, -42], 'rgba(150,220,255,0.9)');
    }
    ctx.save();
    ctx.translate(-34, -34);
    ctx.rotate(Math.sin(t * 2) * 0.06);
    ell(ctx, -6, 0, 17, 13, '#6fc49f', LINE, 2.8);
    ell(ctx, -10, -5, 4.5, 5, '#fff7b0', LINE, 1.8);
    ell(ctx, -11, -5, 1.4, 4, LINE);
    poly(ctx, [-20, 4, -16, 10, -12, 5], '#b99bff', LINE, 1.2);
    ctx.strokeStyle = '#b06bff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 2);
    ctx.lineTo(-30, 2 + Math.sin(t * 9) * 2);
    ctx.stroke();
    ctx.restore();
  },

  // 钟噬者：盘踞在沉钟上的巨螯，壳已经和青铜长在了一起
  boss(ctx, t) {
    const br = Math.sin(t * 1.6) * 1.5;
    // 步足
    for (const sgn of [-1, 1])
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(sgn * 26, -22);
        ctx.lineTo(sgn * (44 + i * 6), -34 + i * 8 + br * (i % 2 ? 1 : -1));
        ctx.lineTo(sgn * (52 + i * 7), -1);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = '#6a4a8a';
        ctx.lineWidth = 3.4;
        ctx.stroke();
      }
    // 钟形的壳
    ctx.beginPath();
    ctx.moveTo(-40, -22 + br);
    ctx.bezierCurveTo(-38, -58, -30, -90, -12, -96 + br);
    ctx.lineTo(12, -96 + br);
    ctx.bezierCurveTo(30, -90, 38, -58, 40, -22 + br);
    ctx.quadraticCurveTo(0, -12 + br, -40, -22 + br);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, -96, -14, [
      [0, '#c9a45a'],
      [0.55, '#8f6f3c'],
      [1, '#4f3a58'],
    ]);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // 壳上的铭文与裂缝
    ctx.strokeStyle = `rgba(190,120,255,${0.6 + Math.sin(t * 3) * 0.3})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -92 + br);
    ctx.lineTo(-10, -72);
    ctx.lineTo(-2, -60);
    ctx.lineTo(-12, -40);
    ctx.moveTo(14, -80);
    ctx.lineTo(8, -62);
    ctx.lineTo(18, -46);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,20,0.7)';
    ctx.lineWidth = 1.4;
    for (const y of [-78, -52]) {
      ctx.beginPath();
      ctx.moveTo(-34 + (y + 78) * -0.12, y);
      ctx.quadraticCurveTo(0, y + 5, 34 - (y + 78) * -0.12, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.25)';
    ctx.beginPath();
    ctx.ellipse(-18, -70, 5, 20, 0.15, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -8, -102 + br, 16, 8, 3, '#8f6f3c', LINE, 2);
    // 壳沿下的一排眼睛
    ctx.fillStyle = '#1a1030';
    ctx.beginPath();
    ctx.ellipse(0, -22 + br, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const p = 0.6 + Math.sin(t * 4 + i * 1.3) * 0.35;
      glow(ctx, i * 13, -22 + br, 8, 'rgba(210,130,255,0.95)', p);
      ell(ctx, i * 13, -22 + br, i === 0 ? 3.4 : 2.4, i === 0 ? 3.4 : 2.4, '#f4dcff');
    }
    // 一大一小两只螯
    for (const sgn of [-1, 1]) {
      const big = sgn < 0 ? 1.25 : 0.9;
      const a = Math.sin(t * 2 + sgn * 1.4) * 0.14;
      ctx.save();
      ctx.translate(sgn * 42, -34);
      ctx.rotate(sgn * (-0.5 + a));
      ctx.scale(big, big);
      rr(ctx, sgn > 0 ? 0 : -14, -6, 14, 10, 4, '#6a4a8a', LINE, 2.2);
      ell(ctx, sgn * 22, -4, 15, 12, '#7d5aa8', LINE, 2.4);
      poly(ctx, [sgn * 28, -14, sgn * 50, -24 - Math.sin(t * 3) * 2, sgn * 38, -6], '#c9a45a', LINE, 2.2);
      poly(ctx, [sgn * 28, 4, sgn * 50, 6 + Math.sin(t * 3) * 2, sgn * 38, -6], '#8f6f3c', LINE, 2.2);
      ell(ctx, sgn * 19, -8, 5, 3, 'rgba(255,255,255,0.25)');
      ctx.restore();
    }
    // 壳上寄生的蚀晶
    for (const [x, y, h] of [
      [-26, -62, 14],
      [24, -70, 11],
      [30, -44, 9],
    ]) {
      poly(ctx, [x - 4, y, x, y - h, x + 4, y], '#b06bff', LINE, 1.6);
      glow(ctx, x, y - h * 0.5, 9, 'rgba(190,120,255,0.9)', 0.5);
    }
  },
};

export function drawEnemy(ctx: Ctx, art: string, x: number, y: number, size: number, t: number) {
  const p = E[art];
  if (!p) return;
  ctx.save();
  ctx.translate(x, y);
  const k = size / 100;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  p(ctx, t);
  ctx.restore();
}
