// @ts-nocheck
import Phaser from 'phaser';
import { setupCamera, progress, isUnlocked } from './common';
import { img, text, uiTex, roundTex, parchTex, panelTex, makeButton, titleTex } from '../ui/kit';
import { LEVELS } from '../data/levels';
import { AU } from '../audio/sfx';
import { ell, OL, drawTree, drawPine, drawHouse, drawLighthouseStatic, setSeed, srange, srnd, rr } from '../art/draw';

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
  return uiTex(scene, 'worldmap', 720, 1280, c => {
    const sg = c.createLinearGradient(0, 0, 0, 1280);
    sg.addColorStop(0, '#2f86ae'); sg.addColorStop(1, '#174d6e');
    c.fillStyle = sg; c.fillRect(0, 0, 720, 1280);
    setSeed(4242);
    c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      const y = i * 34; c.beginPath();
      for (let x = 0; x <= 720; x += 24) { const yy = y + Math.sin(x * 0.03 + i) * 6; if (!x) c.moveTo(x, yy); else c.lineTo(x, yy); }
      c.stroke();
    }
    const P = islandPoly();
    const path = (grow) => { c.beginPath(); P.forEach((p, i) => { const x = 360 + (p[0] - 360) * grow, y = 640 + (p[1] - 640) * grow; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    path(1.08); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill();
    path(1.04); c.fillStyle = '#d9c48f'; c.fill();
    path(1.0); c.fillStyle = '#e8d6a6'; c.fill();
    path(0.95);
    const gg = c.createLinearGradient(0, 140, 0, 1140);
    gg.addColorStop(0, '#7aa84c'); gg.addColorStop(1, '#5c8c3c');
    c.fillStyle = gg; c.fill();
    c.save(); path(0.95); c.clip();
    const greens = ['#5b8a37', '#76a84a', '#86b852', '#4f7d31'];
    for (const col of greens) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i < 3000; i++) { const x = srange(40, 680), y = srange(100, 1180); c.moveTo(x, y); c.lineTo(x + srange(-1.5, 1.5), y - srange(2, 5)); }
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const mx = srange(420, 600), my = srange(260, 480), s = srange(0.8, 1.3);
      c.fillStyle = '#7d7a70'; c.beginPath(); c.moveTo(mx - 50 * s, my); c.lineTo(mx, my - 70 * s); c.lineTo(mx + 50 * s, my); c.closePath(); c.fill();
      c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(mx, my - 70 * s); c.lineTo(mx + 50 * s, my); c.lineTo(mx + 8 * s, my); c.closePath(); c.fill();
      c.fillStyle = '#f2f2ee'; c.beginPath(); c.moveTo(mx - 14 * s, my - 50 * s); c.lineTo(mx, my - 70 * s); c.lineTo(mx + 14 * s, my - 50 * s); c.closePath(); c.fill();
    }
    const nodes = LEVELS.map(L => L.mapPos);
    const trees = [];
    for (let i = 0; i < 400 && trees.length < 46; i++) {
      const x = srange(80, 640), y = srange(160, 1120);
      if (nodes.some(n => Math.hypot(n[0] - x, n[1] - y) < 110)) continue;
      if (trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 40)) continue;
      trees.push([x, y, srnd() < 0.5]);
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(t => (t[2] ? drawPine(c, t[0], t[1], 0.55) : drawTree(c, t[0], t[1], 0.55)));
    c.restore();
    drawHouse(c, 120, 990, 0.5); drawHouse(c, 520, 700, 0.45); drawHouse(c, 470, 640, 0.4);
    c.save(); c.translate(250 - 300 * 0.5, 250 - 292 * 0.5); c.scale(0.5, 0.5); drawLighthouseStatic(c); c.restore();
    c.setLineDash([10, 10]); c.lineCap = 'round';
    c.strokeStyle = 'rgba(60,40,20,0.75)'; c.lineWidth = 5;
    c.beginPath(); nodes.forEach((n, i) => { if (!i) c.moveTo(n[0], n[1]); else { const p = nodes[i - 1]; c.quadraticCurveTo((p[0] + n[0]) / 2 + 60, (p[1] + n[1]) / 2, n[0], n[1]); } }); c.stroke();
    c.setLineDash([]);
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
  update() { AU.intensity = 0; AU.scheduleMusic(); }
}
