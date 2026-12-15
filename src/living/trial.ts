import type { ActionController } from '../engine/action';
import { drawLandscape, drawTraveler } from './art';

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };
type Pulse = Point & { at: number; burst: boolean };
type Spark = Point & { at: number; color: string; vx: number; vy: number };

const { sin, cos, PI, hypot } = Math;
const TAU = 2 * PI;
const mint = '#76fff4', gold = '#ffdc8a', rose = '#ff647f';
const limit = 22, warning = 1.05, dodgeTime = 0.43, flight = 0.28;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const guardian = (time: number) => ({
  x: 794 + 124 * sin(time * 0.87) + 20 * sin(time * 1.58),
  y: 253 + 22 * sin(time * 2.35) - 13 * cos(time * 1.03),
});

function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function gem(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r * 1.4); c.lineTo(x + r, y);
  c.lineTo(x, y + r * 1.4); c.lineTo(x - r, y);
  c.closePath(); c.fill();
}

function ring(c: Ctx, x: number, y: number, r: number, squash: number, color: string, width: number) {
  c.lineWidth = width; c.strokeStyle = color;
  c.beginPath(); c.ellipse(x, y, r, r * squash, 0, 0, TAU); c.stroke();
}

// Independent strokes for the wings, luminous crest and streamers.
function drawRay(c: Ctx, center: Point, t: number, charge: number, flash: number) {
  c.save();
  c.translate(center.x, center.y);
  c.rotate(0.095 * sin(t * 1.9));
  const light = charge > .65 ? rose : mint;
  const lift = 43 * sin(t * 3.4) - 36 * charge;
  const scale = 1 + .09 * flash - .09 * charge;
  c.scale(scale, scale);
  c.globalAlpha = 0.28; glow(c, 0, 0, 214, light); c.globalAlpha = 1;
  for (let n = -1; n <= 1; ++n) {
    const sway = sin(3 * t + n) * 30;
    const tip = n * 69 + sway;
    c.lineWidth = n ? 1.5 : 3; c.strokeStyle = n ? '#9cf9feab' : '#f7d383';
    c.beginPath(); c.moveTo(n * 24, 12);
    c.bezierCurveTo(22 * n - sway, 105, 68 * n + sway, 85, tip, n ? 123 : 157); c.stroke();
    gem(c, tip, n ? 123 : 157, n ? 4 : 6, n ? mint : gold);
  }
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    const wing = c.createLinearGradient(12, 41, 150, -60 + lift);
    wing.addColorStop(0, '#171f49'); wing.addColorStop(.43, '#30568b');
    wing.addColorStop(.68, '#287f99'); wing.addColorStop(1, '#99fff2');
    c.fillStyle = wing; c.lineWidth = 3; c.strokeStyle = '#c4fff3';
    c.beginPath(); c.moveTo(0, -42);
    c.bezierCurveTo(74, -57, 129, -12 + lift, 206, -78 + lift);
    c.bezierCurveTo(180, 38 + lift * .55, 95, 9, 63, 84 + lift * .25);
    c.quadraticCurveTo(45, 61, 4, 43); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#9bfce642';
    c.beginPath(); c.moveTo(62, 48);
    c.quadraticCurveTo(123, 11 + lift * .65, 188, -51 + lift);
    c.quadraticCurveTo(152, 6 + lift, 62, 48); c.fill();
    c.beginPath(); c.moveTo(24, -29);
    c.bezierCurveTo(66, -45, 101, -1 + lift, 184, -50 + lift);
    c.quadraticCurveTo(121, 23 + lift, 53, 46); c.lineWidth = 2.5; c.strokeStyle = gold; c.stroke();
    c.translate(86, -6 + lift * .56); c.rotate(.3 + lift / 100);
    c.fillStyle = '#151d49'; c.beginPath(); c.ellipse(0, 0, 22, 15, 0, 0, TAU); c.fill();
    ring(c, 0, 0, 19, .64, mint, 1.8);
    gem(c, 0, 0, 7, light); gem(c, 0, 0, 2.5, '#fff');
    for (let i = 0; i < 5; ++i) gem(c, 26 + 9 * i, -4 - i * 5, 3 - i * .4, '#fffde5');
    c.restore();
  }
  c.fillStyle = '#153251'; c.lineWidth = 2; c.strokeStyle = gold;
  c.beginPath(); c.moveTo(0, -66);
  c.bezierCurveTo(59, -27, 50, 20, 0, 76);
  c.bezierCurveTo(-50, 20, -59, -27, 0, -66); c.fill(); c.stroke();
  gem(c, 0, 0, 29, '#247d9d'); gem(c, 0, 0, 22, light); gem(c, 0, 0, 12, '#fff');
  c.globalCompositeOperation = 'lighter';
  glow(c, 0, 0, 42 + 45 * charge, light);
  if (flash > 0) {
    c.globalAlpha = flash; glow(c, 0, 0, 92, '#fff7c1');
    c.rotate(-.34); c.fillStyle = '#fff'; c.fillRect(-105, -2, 210, 4);
  }
  c.restore();
}

function label(c: Ctx, text: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'left') {
  c.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif';
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color;
  c.fillText(text, x, y);
}

/** The encounter only grants access to the next action. The host settles resources. */
export function makeTrial(power: number, defense: number, onPause?: (paused:boolean)=>void): ActionController<'win' | 'lose'> {
  let paused=false;
  const strength = clamp(1 + (power - 12) * .055, .85, 1.5);
  const shields = 3 + Math.floor(clamp(defense - 5, 0, 2));
  const hero = { x: 335, y: 505 };
  const pulses: Pulse[] = [], sparks: Spark[] = [];
  let time = 0, nextHit = 2.4, impact = -2, nextPulse = 0, nextSkill = 0, nextDodge = 0;
  let health = shields, resonance = 0, lastPulse = -1, lastBurst = -1, lastDodge = -1;
  let aim: Point | undefined, mark = { ...hero }, hurt = -1, evaded = -1;
  let dashX = 0, dashY = 0, walking = false, facing = 1;
  let end: 'win' | 'lose' | undefined, endTime = 0;

  function scatter(p: Point, count: number, color: string) {
    for (let i = 0; i < count; ++i) {
      const a = i * 2.4 + time, v = 55 + (i * 109) % 380;
      sparks.push({ ...p, at: time, vx: cos(a) * v, vy: sin(a) * v, color });
    }
  }

  return {
    suspend(){paused=true;onPause?.(true);},
    step(dt, input) {
      if(paused){paused=false;onPause?.(false);}
      time += dt;
      if (end) return time - endTime > .84 ? end : undefined;
      while (sparks.length && sparks[0].at < time - .58) sparks.shift();
      const target = guardian(time);
      const dx = Number(input.down('right')) - Number(input.down('left'));
      const dy = Number(input.down('down')) - Number(input.down('up'));
      const len = hypot(dx, dy) || 1;
      if (time >= nextDodge && input.pressed('dodge')) {
        lastDodge = time; nextDodge = time + 1.25;
        dashX = dx / len; dashY = dy / len;
        scatter({ x: hero.x, y: hero.y - 47 }, 14, mint);
      }
      const dashing = time - lastDodge < .18;
      walking = !!(dx || dy) || dashing;
      hero.x = clamp(hero.x + dt * (dashing ? dashX * 770 : dx / len * 300), 90, 1190);
      hero.y = clamp(hero.y + dt * (dashing ? dashY * 430 : dy / len * 178), 407, 551);
      facing = dx || (target.x > hero.x ? 1 : -1);

      const skill = input.down('heavy') || input.pressed('heavy') || input.down('skill') || input.pressed('skill');
      const shooting = input.down('attack') || input.pressed('attack');
      if (skill && time >= nextSkill) {
        pulses.push({ x: hero.x, y: hero.y - 65, at: time, burst: true });
        nextSkill = time + 3.6;
      }
      if (shooting && time >= nextPulse) {
        pulses.push({ x: hero.x, y: hero.y - 57, at: time, burst: false });
        nextPulse = time + .32;
      }
      while (pulses.length && time - pulses[0].at >= flight) {
        const p = pulses.shift()!;
        resonance = Math.min(100, resonance + strength * (p.burst ? 11 : 2.15));
        scatter(target, p.burst ? 24 : 7, p.burst ? gold : mint);
        if (p.burst) lastBurst = time;
        lastPulse = time;
      }

      if (!aim && nextHit - time <= warning) aim = { ...hero };
      if (aim && time >= nextHit && resonance < 100) {
        mark = aim; aim = undefined; impact = time; nextHit += 2;
        if (time - lastDodge < dodgeTime || hypot((hero.x - mark.x) / 109, (hero.y - mark.y) / 53) > 1) {
          evaded = time;
        } else {
          hurt = time; --health;
        }
        scatter(mark, 26, rose);
      }
      if (resonance >= 100 || health <= 0 || time >= limit) {
        end = resonance >= 100 ? 'win' : 'lose'; endTime = time;
        scatter(target, 52, end === 'win' ? gold : rose);
      }
      return undefined;
    },
    draw(c) {
      const center = guardian(time);
      const charge = aim ? clamp(1 - (nextHit - time) / warning) : 0;
      const shock = Math.max(clamp(1 - (time - hurt) / .23), .5 * clamp(1 - (time - lastBurst) / .16));
      c.save();
      c.translate(sin(time * 161) * shock * 7, sin(time * 128) * shock * 5);
      drawLandscape(c, 'echo_cave', time);
      c.fillStyle = '#060d2c42'; c.fillRect(0, 0, 1280, 720);
      c.lineCap = 'round';
      if (aim) {
        c.save(); c.translate(aim.x, aim.y); c.scale(109, 53);
        c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fillStyle = '#ff36534c'; c.fill(); c.restore();
        ring(c, aim.x, aim.y, 109, 53 / 109, rose, 3);
        ring(c, aim.x, aim.y, 109 * (1 - charge), 53 / 109, '#fff1cd', 4);
        c.setLineDash([6, 10]); c.strokeStyle = '#ffb2aab0'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(center.x, center.y); c.lineTo(aim.x, aim.y); c.stroke(); c.setLineDash([]);
      }
      drawRay(c, center, time, charge, clamp(1 - (time - lastPulse) / .14));
      c.save();
      if (time - lastDodge < dodgeTime) {
        ring(c, hero.x, hero.y - 57, 54, 1.32, mint, 3);
        glow(c, hero.x, hero.y - 57, 88, mint); c.globalAlpha = .6;
      }
      drawTraveler(c, hero.x, hero.y, time, walking, facing, 'hero'); c.restore();

      c.save(); c.globalCompositeOperation = 'lighter';
      for (const p of pulses) {
        const fraction = clamp((time - p.at) / flight);
        for (let i = 0; i < 12; ++i) {
          const u = fraction - i * .024;
          if (u < 0) break;
          const x = p.x + (center.x - p.x) * u;
          const y = p.y + (center.y - p.y) * u - sin(u * PI) * (p.burst ? 140 : 47);
          c.globalAlpha = 1 - i / 12;
          const size = p.burst ? 17 : 7;
          if (!i) glow(c, x, y, size * 2.4, p.burst ? gold : mint);
          gem(c, x, y, size * (1 - i / 13), p.burst ? gold : mint);
        }
      }
      const wave = (time - lastBurst) / .55;
      if (wave < 1) {
        c.globalAlpha = 1 - wave;
        ring(c, center.x, center.y, 20 + 255 * wave, .78, gold, 7);
        ring(c, center.x, center.y, 18 + 227 * wave, .78, '#fff5c8', 2);
      }
      const blast = (time - impact) / .38;
      if (blast < 1) {
        c.globalAlpha = 1 - blast;
        ring(c, mark.x, mark.y, 109 + 28 * blast, .48, rose, 7);
        c.fillStyle = '#ff647f91'; c.fillRect(mark.x - 14, mark.y - 205, 28, 205);
        glow(c, mark.x, mark.y - 40, 119, rose);
      }
      for (const p of sparks) {
        const a = time - p.at;
        c.globalAlpha = clamp(1 - a / .58);
        gem(c, p.x + p.vx * a, p.y + p.vy * a + 225 * a * a, 4.4 - 4 * a, p.color);
      }
      c.restore(); c.restore();

      const shade = c.createLinearGradient(0, 0, 0, 720);
      shade.addColorStop(0, '#07152cfa'); shade.addColorStop(.2, '#07152c00');
      shade.addColorStop(.78, '#07152c00'); shade.addColorStop(.9, '#07152cef'); shade.addColorStop(1, '#07152c');
      c.fillStyle = shade; c.fillRect(0, 0, 1280, 720);
      label(c, '星帷鳐  /  回声试炼', 48, 49, 26);
      label(c, '护盾', 49, 87, 16, '#c4dcf5');
      for (let i = 0; i < shields; ++i) gem(c, 108 + i * 24, 87, 8, i < health ? gold : '#536577');
      label(c, '共鸣  ' + Math.floor(resonance) + '%', 640, 42, 22, mint, 'center');
      c.fillStyle = '#435771'; c.fillRect(353, 68, 574, 8);
      c.fillStyle = mint; c.fillRect(353, 68, 574 * resonance / 100, 8);
      gem(c, 353 + 574 * resonance / 100, 72, 6, '#fff');
      label(c, (Math.max(0, limit - time)).toFixed(1) + ' 秒', 1112, 54, 26, '#fff', 'right');
      const hint = aim ? '移出红圈，或在白圈收拢时按空格闪避'
        : time - evaded < .78 ? '闪避成功' : time - hurt < .78 ? '护盾破损  −1' : '长按 J 和 K，令共鸣达到 100%';
      label(c, hint, 640, 618, 25, aim ? '#ffb8ad' : '#fff4cc', 'center');
      const cooldown = (next: number) => time >= next ? '' : ' ' + (next - time).toFixed(1) + 's';
      if(typeof matchMedia==='function' && matchMedia('(pointer:coarse)').matches){
        label(c,'潮涌'+cooldown(nextSkill)+'　·　闪避'+cooldown(nextDodge),640,676,20,mint,'center');
      }else{
        label(c, 'WASD  移动', 143, 676, 19);
        label(c, 'J  连发', 375, 676, 19, mint);
        label(c, 'K  潮涌' + cooldown(nextSkill), 541, 676, 19, time >= nextSkill ? gold : '#ccd4e1');
        label(c, '空格  闪避' + cooldown(nextDodge), 748, 676, 19, time >= nextDodge ? mint : '#ccd4e1');
        label(c, 'Esc  暂停', 1018, 676, 19);
      }
      if (end) {
        c.fillStyle = '#031128ab'; c.fillRect(0, 298, 1280, 112);
        label(c, end === 'win' ? '共鸣达成  ·  晶脉显现' : '共鸣中断', 640, 354, 38, end === 'win' ? gold : '#fff', 'center');
      }
    },
  };
}
