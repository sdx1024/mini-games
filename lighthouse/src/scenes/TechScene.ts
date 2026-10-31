// @ts-nocheck
import Phaser from 'phaser';
import { setupCamera, progress, starsAvailable, starsEarned } from './common';
import { img, text, uiTex, roundTex, parchTex, panelTex, makeButton, iconTex, faceTex, coinTex } from '../ui/kit';
import { saveProgress } from '../util/save';
import { TECH, techSpent } from '../data/tech';
import { EGGS } from '../data/eggs';
import { AU } from '../audio/sfx';
import { starTex } from './MapScene';
import { dimTex } from './TitleScene';
import { OL } from '../art/draw';

const COLS = TECH.map((_, i) => 72 + i * 144);
const ROWS = [300, 450, 600];
const ROMAN = ['I', 'II', 'III'];

export class TechScene extends Phaser.Scene {
  sel: [number, number] | null = null;
  constructor() { super('Tech'); }
  init(data) { this.sel = data && data.sel ? data.sel : null; }

  create() {
    setupCamera(this);
    AU.setTrack('menu');
    if (this.textures.exists('worldmap2')) img(this, 0, 0, 'worldmap2');
    img(this, 0, 0, dimTex(this, 'dim_tech', 'rgba(8,20,26,0.72)', 'rgba(4,10,14,0.92)'));
    const tech = progress.tech = progress.tech || {};
    const avail = starsAvailable(), earned = starsEarned();

    img(this, 14, 12, panelTex(this, 420, 60, '#4a3424'));
    text(this, 34, 42, '科技树', 28, '#fff8e8', 'left');
    img(this, 190, 26, starTex(this, 15, true));
    text(this, 226, 42, `可用 ${avail}　共 ${earned}`, 21, '#ffe066', 'left');
    img(this, 640 - 27, 40 - 27, roundTex(this, 24, '#3f6a80'));
    text(this, 640, 40, '返回', 15);
    this.add.zone(640, 40, 64, 64).setInteractive({ useHandCursor: true }).on('pointerup', () => { AU.snap(); this.scene.start('Map'); });
    text(this, 360, 110, '用星星购买永久加成，每条分支需按顺序解锁', 19, '#cfe8ef');

    const G = this.add.graphics();
    TECH.forEach((b, bi) => {
      const x = COLS[bi], lv = tech[b.id] || 0;
      // 分支标题
      img(this, x - 30, 150, roundTex(this, 25, '#2f4a55'));
      this.branchIcon(b.icon, x, 180);
      text(this, x, 228, b.name, 20, '#fff8e8');
      // 连线
      for (let i = 0; i < 2; i++) {
        G.lineStyle(6, 0x1a1410, 1).lineBetween(x, ROWS[i] + 40, x, ROWS[i + 1] - 40);
        G.lineStyle(3, i < lv - 1 ? 0xe8c050 : 0x5a5650, 1).lineBetween(x, ROWS[i] + 40, x, ROWS[i + 1] - 40);
      }
      b.nodes.forEach((n, ni) => {
        const y = ROWS[ni];
        const owned = ni < lv, next = ni === lv, can = next && avail >= n.cost;
        const col = owned ? '#c79a45' : next ? (can ? '#3f8a5c' : '#3f6a80') : '#4a4e52';
        const ring = this.add.graphics();
        if (this.sel && this.sel[0] === bi && this.sel[1] === ni) ring.lineStyle(4, 0xffe066, 1).strokeCircle(x, y, 47);
        else if (can) { ring.lineStyle(3, 0x9be08a, 1).strokeCircle(x, y, 45); this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.25 }, duration: 700, yoyo: true, repeat: -1 }); }
        img(this, x - 41, y - 41, roundTex(this, 36, col));
        this.branchIcon(b.icon, x, y - 6, owned || next ? 1 : 0.4);
        text(this, x, y + 22, ROMAN[ni], 17, owned ? '#fff4c0' : '#e6e6e6');
        if (!owned) {
          img(this, x - 26, y + 34, panelTex(this, 52, 24, '#3a2a1e'));
          img(this, x - 22, y + 39, starTex(this, 7, true));
          text(this, x + 6, y + 47, '' + n.cost, 15, '#ffe066');
        } else {
          img(this, x + 14, y - 46, uiTex(this, 'tech_check', 26, 26, c => {
            c.fillStyle = '#5fb86f'; c.beginPath(); c.arc(13, 13, 11, 0, Math.PI * 2); c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
            c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, 13); c.lineTo(11.5, 17); c.lineTo(18, 9); c.stroke();
          }, 2));
        }
        this.add.zone(x, y, 96, 100).setInteractive({ useHandCursor: true }).on('pointerup', () => { AU.snap(); this.scene.restart({ sel: [bi, ni] }); });
      });
    });

    this.detailCard(avail);

    makeButton(this, 40, 1110, 300, 70, '重置（退还星星）', '#8a3a2b', 22, () => {
      if (!techSpent(tech)) return;
      progress.tech = {};
      saveProgress(progress);
      AU.coin();
      this.scene.restart({ sel: this.sel });
    });
    const found = EGGS.filter(e => progress.eggs && progress.eggs[e.id]).length;
    makeButton(this, 380, 1110, 300, 70, `彩蛋 ${found}/${EGGS.length}`, '#6b5a3a', 24, () => { AU.snap(); this.showEggs(); });
    text(this, 360, 1215, '星星来源：通关评星 + 发现彩蛋（每个 1 颗）', 18, '#9fc6cf');
  }

  branchIcon(kind, x, y, alpha = 1) {
    let o;
    if (kind === 'hero') o = img(this, x - 20, y - 20, faceTex(this, 20));
    else if (kind === 'coin') o = img(this, x - 18, y - 18, coinTex(this, 16));
    else o = img(this, x - 20, y - 20, iconTex(this, kind));
    o.setAlpha(alpha);
    return o;
  }

  detailCard(avail) {
    const x = 40, y = 690, w = 640, h = 390;
    img(this, x, y, parchTex(this, w, h));
    if (!this.sel) {
      text(this, 360, y + 110, '点上面的图标查看科技详情', 24, '#6b5636', 'center', false);
      text(this, 360, y + 160, '绿色闪光的是现在就能买的', 20, '#3f8f4f', 'center', false);
      text(this, 360, y + 200, '金色带勾的是已经拥有的', 20, '#8a6a22', 'center', false);
      return;
    }
    const [bi, ni] = this.sel;
    const b = TECH[bi], n = b.nodes[ni], lv = progress.tech[b.id] || 0;
    text(this, x + 32, y + 50, `${b.name} ${ROMAN[ni]} · ${n.name}`, 30, '#5a3a1a', 'left', false);
    const d = text(this, x + 32, y + 120, n.desc, 22, '#6b5636', 'left', false);
    d.setWordWrapWidth(560, true); d.setOrigin(0, 0.5);
    img(this, x + 32, y + 168, starTex(this, 11, true));
    text(this, x + 62, y + 180, `花费 ${n.cost} 颗星　·　当前可用 ${avail} 颗`, 20, '#6b5636', 'left', false);
    if (ni < lv) {
      text(this, 360, y + 280, '已拥有', 30, '#3f8f4f', 'center', false);
    } else if (ni > lv) {
      text(this, 360, y + 280, `需要先买「${b.nodes[lv].name}」`, 24, '#8a5a3a', 'center', false);
    } else if (avail < n.cost) {
      text(this, 360, y + 280, `星星不够，还差 ${n.cost - avail} 颗`, 24, '#c0533f', 'center', false);
    } else {
      makeButton(this, 220, y + 240, 280, 84, '购买', '#4f9a5c', 34, () => {
        progress.tech[b.id] = lv + 1;
        saveProgress(progress);
        AU.upgrade();
        this.scene.restart({ sel: this.sel });
      });
    }
  }

  showEggs() {
    const c = this.add.container(0, 0).setDepth(100);
    c.add(img(this, 0, 0, dimTex(this, 'dim_eggs', 'rgba(6,16,22,0.75)', 'rgba(4,10,14,0.92)')));
    c.add(this.add.zone(0, 0, 720, 1280).setOrigin(0, 0).setInteractive());
    const x = 40, y = 160, w = 640, h = 900;
    c.add(img(this, x, y, parchTex(this, w, h)));
    c.add(text(this, 360, y + 54, '彩蛋收集', 34, '#5a3a1a', 'center', false));
    c.add(text(this, 360, y + 96, '每找到一个奖励 1 颗科技星', 18, '#7a6040', 'center', false));
    EGGS.forEach((e, i) => {
      const yy = y + 150 + i * 110, got = progress.eggs && progress.eggs[e.id];
      c.add(img(this, x + 34, yy - 26, starTex(this, 22, !!got)));
      c.add(text(this, x + 100, yy - 12, got ? e.name : '？？？', 24, got ? '#4a3018' : '#8a8070', 'left', false));
      const t = text(this, x + 100, yy + 24, got ? e.desc : '提示：' + e.hint, 18, got ? '#6b5636' : '#9a8f78', 'left', false);
      t.setWordWrapWidth(480, true);
      c.add(t);
    });
    const b = makeButton(this, 220, y + h - 100, 280, 70, '关闭', '#3f6a80', 26, () => { b.zone.destroy(); c.destroy(true); });
    b.cont.setDepth(101); b.zone.setDepth(102);
    c.add(b.cont);
  }

  update() { AU.intensity = 0; AU.scheduleMusic(); }
}
