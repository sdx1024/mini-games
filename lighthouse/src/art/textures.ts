// @ts-nocheck
import Phaser from 'phaser';
import {
  ell, rr, OL, drawCrab, drawLoach, drawOcto, drawFlyer, drawTurtle, drawBoss, drawGuardBody, drawHeroBody,
  guardPostBody, harpoonBody, fireworkBack, fireworkFront, drawMortarCarriages, drawBallista, drawMortarBarrel,
  banner, drawHarpoonBolt, drawRocket, drawGull, drawCoinIcon, drawJelly, drawShark
} from './draw';

/* 渲染倍率：按屏幕实际像素选 1、1.5 或 2，小屏和电脑窗口不用渲染过大的画面 */
function pickRes() {
  if (typeof window === 'undefined') return 2;
  const px = Math.min(window.innerHeight, window.innerWidth * 16 / 9) * (window.devicePixelRatio || 1) / 1280;
  return px <= 1.05 ? 1 : px <= 1.55 ? 1.5 : 2;
}
export const RES = pickRes();
const TAU = Math.PI * 2;

interface FrameDef { name: string; w: number; h: number; ox: number; oy: number; draw: (c: CanvasRenderingContext2D) => void; }

/* 把一组帧画进一张图集，登记每帧的位置和锚点 */
export function makeAtlas(scene: Phaser.Scene, key: string, frames: FrameDef[], maxW = 2048) {
  let x = 0, y = 0, rowH = 0, W = 0;
  const pos = frames.map(f => {
    const pw = Math.ceil(f.w * RES) + 2, ph = Math.ceil(f.h * RES) + 2;
    if (x + pw > maxW) { x = 0; y += rowH; rowH = 0; }
    const p = { x, y, pw, ph };
    x += pw; rowH = Math.max(rowH, ph); W = Math.max(W, x);
    return p;
  });
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = y + rowH;
  const c = cv.getContext('2d');
  frames.forEach((f, i) => {
    const p = pos[i];
    c.save();
    c.beginPath(); c.rect(p.x, p.y, p.pw, p.ph); c.clip();
    c.translate(p.x + 1, p.y + 1);
    c.scale(RES, RES);
    c.translate(f.ox, f.oy);
    f.draw(c);
    c.restore();
  });
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, cv);
  frames.forEach((f, i) => {
    const p = pos[i];
    const fr = tex.add(f.name, 0, p.x + 1, p.y + 1, Math.ceil(f.w * RES), Math.ceil(f.h * RES));
    fr.customPivot = true;
    fr.pivotX = f.ox / f.w;
    fr.pivotY = f.oy / f.h;
  });
  return tex;
}

export const EANIM = {
  crab: { f: drawCrab, k: 6, n: 8, box: [72, 60, 36, 48] },
  loach: { f: drawLoach, k: 9, n: 8, box: [72, 44, 38, 24] },
  octo: { f: drawOcto, k: 3, n: 8, box: [64, 68, 30, 52] },
  flyer: { f: drawFlyer, k: 14, n: 6, box: [64, 52, 34, 26] },
  turtle: { f: drawTurtle, k: 5, n: 8, box: [74, 56, 34, 38] },
  jelly: { f: drawJelly, k: 4, n: 8, box: [56, 64, 28, 44] },
  shark: { f: drawShark, k: 7, n: 8, box: [84, 66, 40, 54] },
  boss: { f: drawBoss, k: 3, n: 8, box: [170, 120, 76, 92] }
};
export const GUARD_BOX = [84, 74, 42, 64];
export const HERO_BOX = [92, 104, 46, 88];

export function animFrame(walk: number, k: number, n: number) {
  const ph = ((walk * k) % TAU + TAU) % TAU;
  return Math.floor(ph / TAU * n) % n;
}
export function swingFrame(sw: number) {
  if (!(sw > 0)) return 0;
  const q = Math.round((1 - sw / 0.3) * 4);
  return q <= 0 || q >= 4 ? 0 : q;
}
const walkOf = (f: number, n: number, k: number) => (f + 0.5) / n * TAU / k;
const swingOf = (q: number) => q ? 0.3 * (1 - q / 4) : 0;

export const BANNER_COLS = { blue: '#2c5a8a', teal: '#2f7d78', red: '#c0533f' };
export const ROCKET_COLS = ['#d94b3a', '#3a7bd9', '#e8c23a', '#7ac043'];

export function buildTextures(scene: Phaser.Scene) {
  /* 敌人 */
  for (const type in EANIM) {
    const A = EANIM[type], b = A.box, frames: FrameDef[] = [];
    for (let f = 0; f < A.n; f++) for (let q = 0; q < 4; q++) {
      frames.push({
        name: `${type}_${f}_${q}`, w: b[0], h: b[1], ox: b[2], oy: b[3],
        draw: c => A.f(c, { type, r: { crab: 17, loach: 14, octo: 20, flyer: 16, turtle: 22, jelly: 18, shark: 21, boss: 40 }[type], x: 0, y: 0, airY: 0, ang: 0, face: 1, walk: walkOf(f, A.n, A.k), swing: swingOf(q), hitFlash: 0, invuln: 0, shell: 0 })
      });
    }
    if (type === 'boss') {
      frames.push({ name: 'boss_shell', w: b[0], h: b[1], ox: b[2], oy: b[3], draw: c => drawBoss(c, { r: 40, x: 0, y: 0, airY: 0, face: 1, walk: 0, swing: 0, hitFlash: 0, invuln: 1, shell: 1 }) });
    }
    makeAtlas(scene, 'e_' + type, frames);
  }
  /* 卫兵和守望人 */
  const gframes: FrameDef[] = [];
  for (let l = 1; l <= 3; l++) for (const mv of [1, 0]) {
    const n = mv ? 8 : 4, k = mv ? 3 : 1;
    for (let f = 0; f < n; f++) for (let q = 0; q < 4; q++) {
      gframes.push({ name: `g${l}_${mv}${f}_${q}`, w: GUARD_BOX[0], h: GUARD_BOX[1], ox: GUARD_BOX[2], oy: GUARD_BOX[3], draw: c => drawGuardBody(c, { lvl: l, moving: !!mv, walk: walkOf(f, n, k), swing: swingOf(q), hitFlash: 0 }) });
    }
  }
  makeAtlas(scene, 'guards', gframes);
  const hframes: FrameDef[] = [];
  for (const mv of [1, 0]) {
    const n = mv ? 8 : 4, k = mv ? 3 : 1;
    for (let f = 0; f < n; f++) for (let q = 0; q < 4; q++) {
      hframes.push({ name: `h_${mv}${f}_${q}`, w: HERO_BOX[0], h: HERO_BOX[1], ox: HERO_BOX[2], oy: HERO_BOX[3], draw: c => drawHeroBody(c, { moving: !!mv, walk: walkOf(f, n, k), swing: swingOf(q) }) });
    }
  }
  makeAtlas(scene, 'hero', hframes);

  /* 塔 */
  const tf: FrameDef[] = [];
  for (let l = 1; l <= 3; l++) {
    tf.push({ name: `guard${l}`, w: 120, h: 170, ox: 60, oy: 150, draw: c => guardPostBody(c, l) });
    tf.push({ name: `harpoon${l}`, w: 120, h: 170, ox: 60, oy: 150, draw: c => harpoonBody(c, l) });
    tf.push({ name: `fwback${l}`, w: 100, h: 90, ox: 50, oy: 70, draw: c => { fireworkBack(c, l); drawMortarCarriages(c, l); } });
    tf.push({ name: `fwfront${l}`, w: 100, h: 50, ox: 50, oy: 25, draw: c => fireworkFront(c, l) });
    tf.push({ name: `ballista${l}`, w: 56, h: 44, ox: 12, oy: 22, draw: c => drawBallista(c, l) });
    tf.push({ name: `mortar${l}`, w: 50, h: 22, ox: 13, oy: 11, draw: c => drawMortarBarrel(c, l) });
  }
  for (const [cn, col] of Object.entries(BANNER_COLS)) for (const h of [22, 26, 30, 34, 36, 38, 42]) for (const em of [0, 1]) for (let f = 0; f < 8; f++) {
    tf.push({ name: `banner_${cn}_${h}_${em}_${f}`, w: 28, h: h + 14, ox: 4, oy: h + 8, draw: c => banner(c, 0, 0, h, col, Math.sin(f / 8 * TAU) * 2.5, !!em) });
  }
  makeAtlas(scene, 'towers', tf);

  /* 小物件：弹道、粒子、金币、海鸥、阴影、石台小旗、光束 */
  const m: FrameDef[] = [];
  m.push({ name: 'bolt', w: 40, h: 14, ox: 20, oy: 7, draw: c => drawHarpoonBolt(c) });
  ROCKET_COLS.forEach((col, i) => m.push({ name: 'rocket' + i, w: 28, h: 12, ox: 15, oy: 6, draw: c => drawRocket(c, col) }));
  m.push({ name: 'dot', w: 16, h: 16, ox: 8, oy: 8, draw: c => { c.fillStyle = '#fff'; ell(c, 0, 0, 7.5, 7.5); c.fill(); } });
  m.push({ name: 'smoke', w: 32, h: 32, ox: 16, oy: 16, draw: c => { const g = c.createRadialGradient(0, 0, 2, 0, 0, 15.5); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; ell(c, 0, 0, 15.5, 15.5); c.fill(); } });
  m.push({ name: 'spark', w: 20, h: 6, ox: 10, oy: 3, draw: c => { c.fillStyle = '#fff'; rr(c, -9.5, -2.5, 19, 5, 2.5); c.fill(); } });
  m.push({ name: 'feather', w: 14, h: 6, ox: 7, oy: 3, draw: c => { c.fillStyle = '#fff'; ell(c, 0, 0, 6.5, 2.6); c.fill(); c.strokeStyle = 'rgba(80,90,100,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); } });
  m.push({ name: 'ring', w: 68, h: 68, ox: 34, oy: 34, draw: c => { c.strokeStyle = '#fff'; c.lineWidth = 3; ell(c, 0, 0, 32, 32); c.stroke(); } });
  m.push({ name: 'coin', w: 24, h: 24, ox: 12, oy: 12, draw: c => drawCoinIcon(c, 0, 0, 10) });
  m.push({ name: 'shadow', w: 64, h: 26, ox: 32, oy: 13, draw: c => { const g = c.createRadialGradient(0, 0, 4, 0, 0, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.scale(1, 0.4); c.fillStyle = g; ell(c, 0, 0, 31, 31); c.fill(); c.restore(); } });
  for (let f = 0; f < 4; f++) m.push({ name: 'gull' + f, w: 30, h: 18, ox: 15, oy: 9, draw: c => { c.scale(0.58, 0.58); drawGull(c, Math.sin(f / 4 * TAU) * 6); } });
  for (let f = 0; f < 8; f++) {
    m.push({
      name: 'pflag' + f, w: 30, h: 46, ox: 4, oy: 42, draw: c => {
        const w = Math.sin(f / 8 * TAU) * 2.5;
        c.strokeStyle = OL; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -38); c.stroke();
        c.strokeStyle = '#8b6a42'; c.lineWidth = 1.8; c.stroke();
        c.beginPath(); c.moveTo(0, -37); c.quadraticCurveTo(9, -35 + w * 0.4, 18, -36 + w); c.lineTo(14, -30 + w * 0.6); c.lineTo(18, -24 + w); c.quadraticCurveTo(9, -25 + w * 0.4, 0, -26); c.closePath();
        c.fillStyle = '#d9a53a'; c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(1, -36, 8, 2);
        c.fillStyle = '#8a5a1a'; ell(c, 7, -31, 2.2, 2.2); c.fill();
      }
    });
  }
  m.push({
    name: 'lbeam', w: 472, h: 196, ox: 0, oy: 98, draw: c => {
      const g = c.createLinearGradient(0, 0, 460, 0);
      g.addColorStop(0, 'rgba(255,244,190,0.45)'); g.addColorStop(0.55, 'rgba(255,238,170,0.14)'); g.addColorStop(1, 'rgba(255,238,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -9); c.lineTo(470, -96); c.lineTo(470, 96); c.lineTo(0, 9); c.closePath(); c.fill();
    }
  });
  m.push({
    name: 'hbeam', w: 300, h: 360, ox: 2, oy: 180, draw: c => {
      const g = c.createLinearGradient(0, 0, 280, 0);
      g.addColorStop(0, 'rgba(255,245,180,0.95)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 290, -0.62, 0.62); c.closePath(); c.fill();
    }
  });
  makeAtlas(scene, 'misc', m);
}
