// @ts-nocheck
import Phaser from 'phaser';
import { setupCamera, progress, isUnlocked, starsAvailable, findEgg } from './common';
import { img, text, uiTex, roundTex, parchTex, panelTex, makeButton, titleTex } from '../ui/kit';
import { LEVELS } from '../data/levels';
import { AU } from '../audio/sfx';
import { ell, OL, drawHouse, drawLighthouseStatic, setSeed, srange, srnd, rr, setOutline } from '../art/draw';
import { makeNoise, paintGrass, drawCanopy, drawPineTop } from '../art/terrain';

export function starTex(scene: Phaser.Scene, size: number, on: boolean) {
  return uiTex(scene, `star_${size}_${on ? 1 : 0}`, size * 2, size * 2, c => {
    c.translate(size, size);
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? size * 0.42 : size;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = on ? '#ffd45c' : '#5d6a70'; c.fill();
    c.strokeStyle = OL; c.lineWidth = Math.max(2, size * 0.1); c.stroke();
    if (on) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(0, -size * 0.7); c.lineTo(size * 0.22, -size * 0.18); c.lineTo(0, 0); c.closePath(); c.fill(); }
  }, 4);
}

function islandPoly() {
  const pts = [];
  for (let i = 0; i < 80; i++) {
    const a = i / 80 * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + 0.7) * 0.07 + Math.sin(a * 7 + 2.1) * 0.035 + Math.sin(a * 13) * 0.015;
    pts.push([360 + Math.cos(a) * 300 * r, 640 + Math.sin(a) * 500 * r]);
  }
  return pts;
}

function mapTex(scene) {
  return uiTex(scene, 'worldmap2', 720, 1280, c => {
    setSeed(4242);
    const noise = makeNoise(4242);
    const MW = 720, MH = 1280;
    /* 海：由近岸的青绿过渡到外海的深蓝，加浪纹和暗流斑块 */
    const sg = c.createRadialGradient(360, 640, 300, 360, 640, 900);
    sg.addColorStop(0, '#2d6a80'); sg.addColorStop(0.5, '#1f4f68'); sg.addColorStop(1, '#122f45');
    c.fillStyle = sg; c.fillRect(0, 0, MW, MH);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = srnd() < 0.5 ? 'rgba(8,28,44,0.25)' : 'rgba(110,160,175,0.07)';
      ell(c, srange(-40, MW + 40), srange(-40, MH + 40), srange(30, 90), srange(6, 14)); c.fill();
    }
    c.strokeStyle = 'rgba(200,225,230,0.09)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      const x = srange(-20, MW), y = srange(0, MH);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 28, y); c.stroke();
    }

    /* 岛：外圈浅水、不规则沙滩、草地 */
    const P = islandPoly();
    const ring = (grow, wob) => {
      c.beginPath();
      P.forEach((p, i) => {
        const a = Math.atan2(p[1] - 640, p[0] - 360);
        const g = grow + (noise(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5, 2) - 0.5) * wob;
        const x = 360 + (p[0] - 360) * g, y = 640 + (p[1] - 640) * g;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      });
      c.closePath();
    };
    ring(1.13, 0.05); c.fillStyle = 'rgba(70,140,150,0.35)'; c.fill();
    ring(1.07, 0.04); c.fillStyle = 'rgba(110,170,165,0.35)'; c.fill();
    ring(1.035, 0.035); c.fillStyle = '#b9a476'; c.fill();
    ring(1.01, 0.035); c.fillStyle = '#cbb88a'; c.fill();
    c.fillStyle = 'rgba(110,90,60,0.25)';
    for (let i = 0; i < 300; i++) { const p = P[(srnd() * P.length) | 0]; ell(c, 360 + (p[0] - 360) * srange(0.97, 1.04), 640 + (p[1] - 640) * srange(0.97, 1.04), srange(0.6, 1.4), srange(0.5, 1)); c.fill(); }
    c.save();
    ring(0.965, 0.04); c.clip();
    c.imageSmoothingEnabled = true;
    c.drawImage(paintGrass(noise, 180, 320, MW, MH), 0, 0, MW, MH);
    const tuftCols = ['rgba(40,62,26,0.45)', 'rgba(96,124,58,0.45)', 'rgba(120,138,70,0.35)'];
    for (const col of tuftCols) {
      c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath();
      for (let i = 0; i < 220; i++) {
        const cx = srange(40, 680), cy = srange(100, 1180);
        for (let k = 0; k < 5; k++) { const x = cx + srange(-5, 5), y = cy + srange(-3, 3); c.moveTo(x, y); c.lineTo(x + srange(-1.2, 1.2), y - srange(2, 4)); }
      }
      c.stroke();
    }
    // 沙滩内侧一圈深色草，让岛边有高低感
    ring(0.965, 0.04); c.strokeStyle = 'rgba(30,48,20,0.45)'; c.lineWidth = 10; c.stroke();

    const nodes = LEVELS.map(L => L.mapPos);
    /* 关卡之间的土路：先画土路，再在上面画虚线脚印 */
    const route = () => { c.beginPath(); nodes.forEach((n, i) => { if (!i) c.moveTo(n[0], n[1]); else { const p = nodes[i - 1]; c.quadraticCurveTo((p[0] + n[0]) / 2 + 60, (p[1] + n[1]) / 2, n[0], n[1]); } }); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    route(); c.strokeStyle = 'rgba(60,45,25,0.5)'; c.lineWidth = 16; c.stroke();
    route(); c.strokeStyle = '#8d7350'; c.lineWidth = 12; c.stroke();
    route(); c.strokeStyle = '#a3875c'; c.lineWidth = 6; c.stroke();
    c.setLineDash([3, 9]);
    route(); c.strokeStyle = 'rgba(70,50,28,0.75)'; c.lineWidth = 3; c.stroke();
    c.setLineDash([]);
    const routePts = [];
    nodes.forEach((n, i) => { if (!i) return; const p = nodes[i - 1], cx = (p[0] + n[0]) / 2 + 60, cy = (p[1] + n[1]) / 2; for (let t = 0; t <= 1; t += 0.05) routePts.push([(1 - t) * (1 - t) * p[0] + 2 * (1 - t) * t * cx + t * t * n[0], (1 - t) * (1 - t) * p[1] + 2 * (1 - t) * t * cy + t * t * n[1]]); });

    /* 山脉：灰褐色岩体，亮面和暗面分开，山顶有残雪 */
    const mountains = [[560, 300, 1.25], [478, 360, 1.0], [620, 400, 0.95], [530, 455, 0.85], [600, 520, 0.7]];
    c.fillStyle = 'rgba(14,26,10,0.3)';
    for (const [mx, my, s] of mountains) { ell(c, mx + 10, my + 4, 58 * s, 14 * s); c.fill(); }
    mountains.sort((a, b) => a[1] - b[1]).forEach(([mx, my, s]) => {
      const peak = [mx + srange(-6, 6) * s, my - 78 * s];
      const L0 = [mx - 56 * s, my], R0 = [mx + 56 * s, my];
      c.beginPath(); c.moveTo(L0[0], L0[1]); c.lineTo(mx - 30 * s, my - 38 * s); c.lineTo(peak[0], peak[1]); c.lineTo(mx + 28 * s, my - 44 * s); c.lineTo(R0[0], R0[1]); c.closePath();
      c.fillStyle = '#7b7466'; c.fill();
      c.strokeStyle = 'rgba(30,26,20,0.6)'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.moveTo(peak[0], peak[1]); c.lineTo(mx + 28 * s, my - 44 * s); c.lineTo(R0[0], R0[1]); c.lineTo(mx + 6 * s, my); c.lineTo(mx - 4 * s, my - 30 * s); c.closePath();
      c.fillStyle = 'rgba(30,28,36,0.35)'; c.fill();
      c.beginPath(); c.moveTo(peak[0], peak[1]); c.lineTo(mx - 30 * s, my - 38 * s); c.lineTo(mx - 18 * s, my - 30 * s); c.closePath();
      c.fillStyle = 'rgba(255,240,210,0.18)'; c.fill();
      c.beginPath(); c.moveTo(peak[0] - 14 * s, peak[1] + 22 * s); c.lineTo(peak[0], peak[1]); c.lineTo(peak[0] + 13 * s, peak[1] + 20 * s); c.lineTo(peak[0] + 4 * s, peak[1] + 16 * s); c.lineTo(peak[0] - 4 * s, peak[1] + 24 * s); c.closePath();
      c.fillStyle = '#e6e4dc'; c.fill();
      c.strokeStyle = 'rgba(80,80,90,0.5)'; c.lineWidth = 0.8; c.stroke();
      c.strokeStyle = 'rgba(40,34,26,0.35)'; c.lineWidth = 1;
      for (let k = 0; k < 3; k++) { const x0 = mx + srange(-30, 30) * s, y0 = my - srange(5, 35) * s; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + srange(-8, 8) * s, y0 + 10 * s); c.stroke(); }
    });

    /* 森林：避开关卡点、土路、灯塔、山脉和村庄 */
    const villages = [[300, 968], [515, 725], [565, 700]];
    const free = (x, y) => {
      let d = 1e9;
      for (const n of nodes) d = Math.min(d, Math.hypot(n[0] - x, n[1] - y) - 80);
      for (const q of routePts) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y) - 22);
      d = Math.min(d, Math.hypot(x - 250, y - 220) - 80);
      for (const [mx, my, s] of mountains) d = Math.min(d, Math.hypot(x - mx, (y - my + 30) * 1.4) - 50 * s);
      for (const v of villages) d = Math.min(d, Math.hypot(x - v[0], y - v[1] + 10) - 34);
      return d;
    };
    const trees = [];
    for (let gy = 110; gy < 1190; gy += 11) for (let gx = 40; gx < 690; gx += 11) {
      const x = gx + srange(-4, 4), y = gy + srange(-4, 4);
      const ex = (x - 360) / 300, ey = (y - 640) / 500;
      if (ex * ex + ey * ey > 0.8) continue;
      const d = free(x, y), dn = noise(x / 90 + 300, y / 90 + 300, 2);
      if (d > 8 + dn * 60) trees.push({ x, y, r: srange(8, 12), pine: srnd() < 0.35, tone: noise(x / 50, y / 50, 2) });
    }
    // 林下阴影先压在地上
    c.fillStyle = 'rgba(14,26,10,0.3)';
    for (const t of trees) { ell(c, t.x + 4, t.y + 7, t.r * 1.25, t.r); c.fill(); }
    const items = trees.map(t => ({ y: t.y, f: () => (t.pine ? drawPineTop(c, t.x, t.y, t.r * 0.95, t.tone) : drawCanopy(c, t.x, t.y, t.r, t.tone)) }));
    setOutline('rgba(28,34,26,0.75)', 0.7);
    villages.forEach(([x, y], i) => items.push({ y, f: () => drawHouse(c, x, y, [0.5, 0.45, 0.4][i]) }));
    items.push({ y: 250, f: () => { c.save(); c.translate(250 - 300 * 0.5, 250 - 292 * 0.5); c.scale(0.5, 0.5); drawLighthouseStatic(c); c.restore(); } });
    items.sort((a, b) => a.y - b.y).forEach(it => it.f());
    setOutline();
    c.restore();

    /* 整体调色和边缘云雾 */
    c.save();
    c.globalCompositeOperation = 'soft-light';
    const lg = c.createLinearGradient(0, 0, MW, MH);
    lg.addColorStop(0, 'rgba(255,230,170,0.55)'); lg.addColorStop(0.5, 'rgba(128,128,128,0)'); lg.addColorStop(1, 'rgba(20,40,70,0.5)');
    c.fillStyle = lg; c.fillRect(0, 0, MW, MH);
    c.restore();
    const cloud = (x, y, s, a) => {
      for (let k = 0; k < 7; k++) {
        const cx = x + srange(-60, 60) * s, cy = y + srange(-18, 18) * s, r = srange(30, 55) * s;
        const g = c.createRadialGradient(cx, cy, 2, cx, cy, r);
        g.addColorStop(0, `rgba(240,245,250,${a})`); g.addColorStop(1, 'rgba(240,245,250,0)');
        c.fillStyle = g; ell(c, cx, cy, r, r * 0.6); c.fill();
      }
    };
    for (const [x, y, s] of [[40, 160, 1.3], [690, 120, 1.2], [700, 760, 1.1], [20, 640, 1.0], [80, 1210, 1.3], [660, 1230, 1.2], [380, 40, 1.2], [360, 1260, 1.0]]) cloud(x, y, s, 0.42);
    const vg = c.createRadialGradient(360, 640, 380, 360, 640, 860);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,14,20,0.5)');
    c.fillStyle = vg; c.fillRect(0, 0, MW, MH);
  }, 0);
}

function lockTex(scene) {
  return uiTex(scene, 'lock', 24, 28, c => {
    c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.arc(12, 11, 7, Math.PI, 0); c.stroke();
    c.strokeStyle = '#c8ccd0'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#c9a24a'; rr(c, 2, 11, 20, 15, 3); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = OL; ell(c, 12, 17, 2, 2); c.fill(); c.fillRect(11, 17, 2, 5);
  }, 4);
}

export class MapScene extends Phaser.Scene {
  sel = 0;
  card: any = null;
  constructor() { super('Map'); }
  create() {
    setupCamera(this);
    AU.setTrack('menu');
    img(this, 0, 0, mapTex(this));
    img(this, 14, 12, panelTex(this, 420, 60, '#4a3424'));
    text(this, 34, 42, '灯塔海岸 · 战役', 26, '#fff8e8', 'left');
    const total = LEVELS.reduce((s, L) => s + (progress.stars[L.id] || 0), 0);
    img(this, 330, 26, starTex(this, 15, true));
    text(this, 368, 42, total + '/' + LEVELS.length * 3, 22, '#ffe066', 'left');
    const back = img(this, 640, 40, roundTex(this, 24, '#3f6a80')).setOrigin(0.5);
    text(this, 640, 40, '返回', 15);
    this.add.zone(640, 40, 64, 64).setInteractive({ useHandCursor: true }).on('pointerup', () => this.scene.start('Title'));
    back.setDepth(0);
    makeButton(this, 448, 14, 150, 56, '科技树', '#3f6a80', 24, () => { AU.init(); AU.snap(); this.scene.start('Tech'); });
    this.drawBadge();
    // 彩蛋：连点最高的雪山 3 次会下雪
    this.snow = []; this.snowTaps = [];
    this.add.zone(560, 250, 120, 110).setInteractive().on('pointerup', () => {
      const now = this.time.now;
      this.snowTaps = this.snowTaps.filter(t => now - t < 1500).concat(now);
      if (this.snowTaps.length < 3) return;
      this.snowTaps = [];
      this.startSnow();
    });

    LEVELS.forEach((L, i) => {
      const [x, y] = L.mapPos;
      const open = isUnlocked(i);
      const st = progress.stars[L.id] || 0;
      const ring = this.add.graphics();
      if (open && !st) this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.3 }, duration: 800, yoyo: true, repeat: -1 });
      ring.lineStyle(4, 0xffe066, 1).strokeCircle(x, y, 42);
      ring.setVisible(open);
      img(this, x, y, roundTex(this, 32, open ? (st ? '#c79a45' : '#c23b2c') : '#6b6b6b')).setOrigin(0.5);
      if (open) text(this, x, y, '' + L.id, 30);
      else img(this, x, y, lockTex(this)).setOrigin(0.5);
      for (let k = 0; k < 3; k++) img(this, x - 30 + k * 30, y + 52, starTex(this, 13, k < st)).setOrigin(0.5);
      text(this, x, y - 60, L.name, 20, open ? '#fff8e8' : '#c8c8c8');
      this.add.zone(x, y, 100, 110).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (!open) { AU.snap(); this.flash('先通关上一关才能解锁'); return; }
        AU.snap();
        this.select(i);
      });
    });
    let last = 0;
    LEVELS.forEach((_, i) => { if (isUnlocked(i)) last = i; });
    this.select(last);
  }
  drawBadge() {
    if (this.badge) this.badge.destroy();
    const av = starsAvailable();
    this.badge = this.add.container(0, 0).setDepth(3);
    if (av > 0) {
      this.badge.add(img(this, 578, 4, roundTex(this, 13, '#c23b2c')));
      this.badge.add(text(this, 596, 22, '' + av, 16));
    }
  }
  startSnow() {
    AU.init(); AU.upgrade();
    for (let i = 0; i < 160; i++) {
      const f = this.add.circle(Phaser.Math.Between(0, 720), Phaser.Math.Between(-1280, 0), Phaser.Math.FloatBetween(1.2, 3), 0xffffff, Phaser.Math.FloatBetween(0.6, 0.95)).setDepth(50);
      f.vy = Phaser.Math.FloatBetween(40, 90); f.vx = Phaser.Math.FloatBetween(-15, 15); f.ph = Math.random() * 6;
      this.snow.push(f);
    }
    if (findEgg('snow')) this.eggBanner('山顶初雪');
    else this.flash2('又下雪了');
  }
  eggBanner(name: string) {
    const c = this.add.container(360, 560).setDepth(60);
    c.add(img(this, -230, -50, parchTex(this, 460, 110)));
    c.add(text(this, 0, -14, '发现彩蛋：' + name, 28, '#5a3a1a', 'center', false));
    c.add(text(this, 0, 26, '科技星 +1', 22, '#3f8f4f', 'center', false));
    c.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 500, onComplete: () => c.destroy() });
    this.drawBadge();
  }
  flash2(s: string) {
    const t = text(this, 360, 560, s, 28, '#ffffff').setDepth(60);
    this.tweens.add({ targets: t, y: 520, alpha: 0, duration: 1600, onComplete: () => t.destroy() });
  }
  flash(s: string) {
    const t = text(this, 360, 1010, s, 24, '#ff9a9a');
    this.tweens.add({ targets: t, y: 970, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
  }
  select(i: number) {
    this.sel = i;
    if (this.card) this.card.destroy();
    const L = LEVELS[i];
    const c = this.add.container(0, 0);
    const x = 40, y = 1040, w = 640, h = 220;
    c.add(img(this, x, y, parchTex(this, w, h)));
    c.add(text(this, x + 28, y + 36, `第 ${L.id} 关 · ${L.name}`, 30, '#5a3a1a', 'left', false));
    const d = text(this, x + 28, y + 92, L.desc, 20, '#6b5636', 'left', false);
    d.setWordWrapWidth(400, true); d.setOrigin(0, 0.5);
    c.add(d);
    const st = progress.stars[L.id] || 0;
    c.add(text(this, x + 28, y + 168, `${L.waves.length} 波 · 最佳`, 20, '#6b5636', 'left', false));
    for (let k = 0; k < 3; k++) c.add(img(this, x + 190 + k * 30, y + 168, starTex(this, 13, k < st)).setOrigin(0.5));
    this.card = c;
    const b = makeButton(this, x + w - 200, y + h - 108, 176, 84, '出战', '#d2553f', 34, () => {
      AU.init(); AU.horn();
      this.scene.start('Game', { level: i });
    });
    c.add([b.cont]);
    b.zone.setDepth(5);
    const old = this.card.destroy.bind(this.card);
    this.card.destroy = () => { b.zone.destroy(); old(); };
  }
  update(_t, dms) {
    AU.intensity = 0; AU.scheduleMusic();
    const dt = Math.min(0.1, dms / 1000);
    for (const f of this.snow || []) {
      f.ph += dt * 2; f.y += f.vy * dt; f.x += (f.vx + Math.sin(f.ph) * 12) * dt;
      if (f.y > 1290) { f.y = -10; f.x = Phaser.Math.Between(0, 720); }
    }
  }
}
