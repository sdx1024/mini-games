// @ts-nocheck
import Phaser from 'phaser';
import { Game, W, H, GULL_CD, SKILL_CD, GULL_R, type Enemy, type Plot, type Guard } from '../sim/game';
import { LEVELS } from '../data/levels';
import { TDEF, ETYPES, EINFO, upgradeCost, type TowerType } from '../data/units';
import { RES, EANIM, animFrame, swingFrame, ROCKET_COLS } from '../art/textures';
import { setupCamera, ensureTerrain, progress, saveSettings } from './common';
import { saveProgress } from '../util/save';
import { img, text, uiTex, panelTex, roundTex, parchTex, faceTex, iconTex, heartTex, coinTex, titleTex, ribbonTex, warFlagTex, btnTex, rv, nine } from '../ui/kit';
import { starTex } from './MapScene';
import { dimTex } from './TitleScene';
import { AU } from '../audio/sfx';
import { clamp, dist, lerp, TAU } from '../util/math';
import { shade, OL, rr, ell, drawGull } from '../art/draw';
import { art, artKey } from '../art/manifest';

const STEP = 1 / 60;
const HUD = 10000;

function parseCol(s: string) {
  if (s[0] === '#') return { c: parseInt(s.slice(1), 16), a: 1 };
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) return { c: 0xffffff, a: 1 };
  const p = m[1].split(',').map(Number);
  return { c: (p[0] << 16) | (p[1] << 8) | p[2], a: p[3] ?? 1 };
}

export class GameScene extends Phaser.Scene {
  g!: Game;
  levelIdx = 0;
  acc = 0; speed = 1; vt = 0; endT = 0;
  paused = false;
  hits: any[] = [];
  menu: any = null; rallyMode: Plot | null = null; gullMode = false; heroSelected = false;
  drag: any = null; skillHold: any = null; gullAim: any = null; hover: any = null;
  // 精灵映射
  eSpr = new Map<Enemy, any>(); gSpr = new Map<Guard, any>(); tSpr = new Map<Plot, any>();
  pSpr = new Map<any, Phaser.GameObjects.Image>();
  partPool: Phaser.GameObjects.Image[] = []; boomPool: Phaser.GameObjects.Image[] = []; numPool: Phaser.GameObjects.Text[] = []; coinPool: Phaser.GameObjects.Image[] = []; birdPool: Phaser.GameObjects.Image[] = [];
  under!: Phaser.GameObjects.Graphics; over!: Phaser.GameObjects.Graphics; hudG!: Phaser.GameObjects.Graphics; foam!: Phaser.GameObjects.Graphics;
  heroSpr: any; heroShadow: any; heroBeam: any; heroCd: any;
  beams: any[] = []; plotFlags: any[] = [];
  hud: any = {};
  overlay: Phaser.GameObjects.Container | null = null;

  constructor() { super('Game'); }

  init(data) {
    this.levelIdx = data.level || 0;
    this.acc = 0; this.speed = 1; this.paused = false; this.endT = 0;
    this.menu = null; this.rallyMode = null; this.gullMode = false; this.heroSelected = false;
    this.drag = null; this.skillHold = null; this.gullAim = null; this.hover = null;
    this.eSpr = new Map(); this.gSpr = new Map(); this.tSpr = new Map(); this.pSpr = new Map();
    this.partPool = []; this.boomPool = []; this.numPool = []; this.coinPool = []; this.birdPool = [];
    this.beams = []; this.plotFlags = []; this.hud = {}; this.overlay = null;
  }

  create() {
    setupCamera(this);
    const L = LEVELS[this.levelIdx];
    const g = this.g = new Game(L);
    g.sound = (n) => { if (AU[n]) AU[n](); };
    AU.setTrack(L.id === 3 ? 'boss' : 'battle');
    const genKey = ensureTerrain(this, this.levelIdx);
    if (art('terrain_' + L.id)) this.add.image(0, 0, artKey('terrain_' + L.id)).setOrigin(0, 0).setDisplaySize(W, H).setDepth(-1000);
    else this.add.image(0, 0, genKey).setOrigin(0, 0).setScale(1 / RES).setDepth(-1000);
    this.foam = this.add.graphics().setDepth(-950);
    this.under = this.add.graphics().setDepth(-900);
    this.over = this.add.graphics().setDepth(3000);
    this.hudG = this.add.graphics().setDepth(HUD + 5).setScrollFactor(0);
    const [lx, ly] = L.terrain.lighthouse;
    for (let k = 0; k < 2; k++) this.beams.push(img(this, lx, ly - 146, 'misc', 'lbeam').setDepth(-800).setAlpha(0.9));
    g.plots.forEach(p => {
      const f = img(this, p.x + 20, p.y - 4, 'misc', 'pflag0').setDepth(p.y - 1);
      this.plotFlags.push(f);
    });
    this.heroShadow = img(this, 0, 0, 'misc', 'shadow').setAlpha(0.28);
    this.heroSpr = img(this, 0, 0, 'hero', 'h_00_0');
    this.heroBeam = img(this, 0, 0, 'misc', 'hbeam').setVisible(false).setDepth(2400);
    this.heroCd = text(this, 0, 0, '', 14).setDepth(2900);
    this.buildHud();
    this.input.on('pointerdown', p => this.onDown(p));
    this.input.on('pointermove', p => this.onMove(p));
    this.input.on('pointerup', p => this.onUp(p));
    this.input.on('pointerupoutside', p => this.onUp(p));
    this.input.on('gameout', () => { this.hover = null; });
    this.onVis = () => { if (document.hidden && this.g.state === 'playing' && !this.paused) this.showPause(); };
    document.addEventListener('visibilitychange', this.onVis);
    this.events.once('shutdown', () => document.removeEventListener('visibilitychange', this.onVis));
    this.input.keyboard?.on('keydown-ESC', () => { if (this.overlay && this.paused) this.hidePause(); else if (!this.overlay) this.showPause(); });
    this.input.keyboard?.on('keydown-SPACE', () => { this.speed = this.speed > 1 ? 1 : 2; });
  }

  /* ======================= 主循环 ======================= */
  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.1, deltaMs / 1000);
    this.vt += dt;
    const g = this.g;
    if (g.state === 'playing' && !this.paused) {
      this.acc += dt * this.speed;
      let n = 0;
      while (this.acc >= STEP && n < 10) { g.step(STEP); this.acc -= STEP; n++; }
    } else this.acc = 0;
    if ((g.state === 'victory' || g.state === 'defeat') && !this.overlay) {
      this.endT += dt;
      if (this.endT > 0.7) this.showResult();
    }
    if (this.menu) this.menu.t += dt;
    const sh = g.shake;
    this.cameras.main.setScroll(sh > 0 ? Phaser.Math.FloatBetween(-1, 1) * sh : 0, sh > 0 ? Phaser.Math.FloatBetween(-1, 1) * sh : 0);
    this.drawWorld();
    this.drawHud();
    AU.intensity = g.state === 'playing' && g.phase === 'wave' ? 1 : 0;
    AU.scheduleMusic();
  }

  /* ======================= 世界 ======================= */
  drawWorld() {
    const g = this.g, vt = this.vt;
    const L = g.level;
    // 海浪泡沫
    const F = this.foam; F.clear();
    const shore = L.terrain.shore;
    F.lineStyle(6 + Math.sin(vt * 2) * 1.5, 0xffffff, 0.8);
    F.beginPath();
    shore.forEach((p, i) => { const o = Math.sin(i * 0.9 + vt * 2.4) * 5; if (i) F.lineTo(p[0] + o, p[1] + o * 0.5 + 6); else F.moveTo(p[0] + o, p[1] + o * 0.5 + 6); });
    F.strokePath();
    F.lineStyle(3, 0xd6f4ff, 0.3);
    for (let k = 1; k <= 3; k++) {
      F.beginPath();
      shore.forEach((p, i) => { const o = Math.sin(i * 0.6 + vt * 1.3 + k) * 6; const q = shore[Math.min(i + 1, shore.length - 1)]; const r = shore[Math.max(i - 1, 0)]; const a = Math.atan2(q[1] - r[1], q[0] - r[0]) + Math.PI / 2; const sg = g.inSea(p[0] + Math.cos(a) * 30, p[1] + Math.sin(a) * 30) ? 1 : -1; const d = (20 + k * 26 + o) * sg; const x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d; if (i) F.lineTo(x, y); else F.moveTo(x, y); });
      F.strokePath();
    }
    // 灯塔光束
    this.beams.forEach((b, k) => b.setRotation(vt * 0.6 + k * Math.PI));
    // 石台小旗与发光
    const U = this.under; U.clear();
    g.plots.forEach((p, i) => {
      const f = this.plotFlags[i];
      f.setVisible(!p.tower);
      if (!p.tower) {
        f.setFrame('pflag' + (Math.floor(vt * 8 + p.pulse * 3) % 8));
        if (g.gold >= 70) {
          const pulse = 0.5 + 0.5 * Math.sin(vt * 3 + p.pulse);
          U.fillStyle(0xffe58a, 0.1 + 0.1 * pulse).fillEllipse(p.x, p.y, 84, 56);
          U.lineStyle(2, 0xffe58a, 0.55 + 0.35 * pulse).strokeEllipse(p.x, p.y + 1, 80 + pulse * 4, 52 + pulse * 3);
        }
      }
    });
    if (g.gull) {
      const k = clamp(g.gull.t / g.gull.dur, 0, 1);
      U.fillStyle(0xffe9a8, 0.25 * (1 - k)).fillCircle(g.gull.x, g.gull.y, GULL_R);
      U.lineStyle(3, 0xfff8d8, 0.7 * (1 - k)).strokeCircle(g.gull.x, g.gull.y, GULL_R);
    }
    this.syncTowers();
    this.syncEnemies();
    this.syncGuards();
    this.syncHero();
    this.syncProjectiles();
    this.syncFx();
    this.drawOver();
  }

  syncTowers() {
    const g = this.g, vt = this.vt;
    for (const p of g.plots) {
      const t = p.tower;
      let s = this.tSpr.get(p);
      const key = t ? t.type + t.level : '';
      if (s && s.key !== key) { s.objs.forEach(o => o.destroy()); this.tSpr.delete(p); s = null; }
      if (!t) continue;
      if (!s) {
        const objs = [], lvl = t.level;
        const add = (o, d) => { o.setDepth(p.y + d); objs.push(o); return o; };
        s = { key, objs, lvl };
        const ta = art(`tower_${t.type}_${lvl}`);
        if (ta) {
          const o = this.add.image(p.x, p.y, artKey(`tower_${t.type}_${lvl}`));
          o.setOrigin(...(ta.anchor || [0.5, 0.9])).setScale(ta.scale || 1);
          add(o, 0);
        } else if (t.type === 'guard') {
          add(img(this, p.x, p.y, 'towers', 'guard' + lvl), 0);
          const bp = [[[16, -62, 30]], [[-40, -88, 26]], [[24, -54, 30], [-36, -92, 22]]][lvl - 1];
          s.b1 = add(img(this, p.x + bp[0][0], p.y + bp[0][1], 'towers', `banner_blue_${bp[0][2]}_1_0`), 0.2);
          if (bp[1]) s.b2 = add(img(this, p.x + bp[1][0], p.y + bp[1][1], 'towers', `banner_blue_${bp[1][2]}_1_0`), 0.2);
        } else if (t.type === 'harpoon') {
          add(img(this, p.x, p.y, 'towers', 'harpoon' + lvl), 0);
          const bh = 18 + (lvl - 1) * 4, H2 = 36 + lvl * 6, top = -bh - H2;
          s.top = top;
          s.ball = add(img(this, p.x, p.y + top - 14, 'towers', 'ballista' + lvl), 0.1);
          s.b1 = add(img(this, p.x + 26, p.y + top - 6, 'towers', `banner_teal_${30 + lvl * 4}_1_0`), 0.2);
        } else if (this.textures.exists('cp_fire' + lvl)) {
          const o = this.add.image(p.x, p.y + 6, 'cp_fire' + lvl).setOrigin(0.5, 0.9).setScale(0.5 + lvl * 0.03);
          add(o, 0);
          s.fire = true;
        } else {
          const k = 1.2;
          add(img(this, p.x, p.y, 'towers', 'fwback' + lvl).setScale(k / RES), 0);
          const ms = lvl >= 3 ? [[-2, 0], [16, 4]] : [[4, 0]];
          s.morts = ms.map((m, mi) => { const o = add(img(this, p.x + m[0] * k, p.y + (-14 + m[1]) * k, 'towers', 'mortar' + lvl).setScale(k / RES), 0.1); o.bx = o.x; o.by = o.y; o.mi = mi; o.setRotation(-0.85 + mi * 0.15); return o; });
          add(img(this, p.x, p.y, 'towers', 'fwfront' + lvl).setScale(k / RES), 0.2);
          if (lvl >= 3) s.b1 = add(img(this, p.x - 36, p.y - 10, 'towers', 'banner_red_36_1_0').setScale(k / RES), 0.3);
        }
        this.tSpr.set(p, s);
      }
      const fr = Math.floor(vt * 8 + p.idx) % 8;
      for (const b of [s.b1, s.b2]) if (b) b.setFrame(b.frame.name.replace(/_\d+$/, '_' + fr));
      if (s.ball) {
        const rec = t.recoil > 0 ? t.recoil * 30 : 0;
        s.ball.setRotation(t.aimAng);
        s.ball.setPosition(p.x - Math.cos(t.aimAng) * rec, p.y + s.top - 14 - Math.sin(t.aimAng) * rec);
      }
      if (s.fire && g.state === 'playing' && !this.paused) {
        if (Math.random() < 0.12) g.addParticle(p.x + Phaser.Math.FloatBetween(-7, 7), p.y - 42, Phaser.Math.FloatBetween(-8, 8), Phaser.Math.FloatBetween(-55, -25), Phaser.Math.FloatBetween(0.4, 0.8), Phaser.Math.FloatBetween(1.2, 2.2), '#ffb347', 'dot', -10);
        if (t.recoil > 0.2 && !s.smoked) { s.smoked = true; g.sparks(p.x, p.y - 46, 6, '#ffcf6e'); }
        if (t.recoil <= 0) s.smoked = false;
      }
      if (s.morts) {
        const rec = t.recoil > 0 ? t.recoil * 22 * 1.2 : 0;
        for (const m of s.morts) { const a = m.rotation; m.setPosition(m.bx - Math.cos(a) * rec * (m.mi ? 0.6 : 1), m.by - Math.sin(a) * rec * (m.mi ? 0.6 : 1)); }
        if (t.recoil > 0.2 && !s.smoked) { s.smoked = true; g.puff(p.x + 28, p.y - 56, 4, '#efe6d4'); }
        if (t.recoil <= 0) s.smoked = false;
      }
      const tint = t.ink > 0 ? 0xb9a2d8 : 0xffffff;
      s.objs.forEach(o => (tint === 0xffffff ? o.clearTint() : o.setTint(tint)));
    }
  }

  syncEnemies() {
    const g = this.g;
    const alive = new Set(g.enemies);
    for (const [e, s] of this.eSpr) if (!alive.has(e)) { s.spr.destroy(); s.sh.destroy(); this.eSpr.delete(e); }
    for (const e of g.enemies) {
      let s = this.eSpr.get(e);
      if (!s) {
        s = { spr: this.add.image(0, 0, 'e_' + e.type, e.type + '_0_0'), sh: img(this, 0, 0, 'misc', 'shadow') };
        s.spr.setScale(1 / RES);
        this.eSpr.set(e, s);
      }
      const A = EANIM[e.type];
      const spr = s.spr;
      const ea = art('enemy_' + e.type);
      let piv, base;
      if (ea) {
        if (spr.texture.key !== artKey('enemy_' + e.type)) spr.setTexture(artKey('enemy_' + e.type), 0);
        spr.setFrame(Math.floor(e.walk * (ea.fps || 8)) % (ea.frames || 1));
        piv = ea.anchor || [0.5, 0.85]; base = ea.scale || 1;
      } else {
        const fname = e.boss && e.shell > 0 ? 'boss_shell' : `${e.type}_${animFrame(e.walk, A.k, A.n)}_${swingFrame(e.swing)}`;
        if (spr.frame.name !== fname) spr.setFrame(fname);
        piv = [spr.frame.pivotX, spr.frame.pivotY]; base = 1 / RES;
      }
      const rotates = e.type === 'loach' && !ea;
      const flipX = !rotates && e.face < 0, flipY = rotates && e.face < 0;
      spr.setFlip(flipX, flipY);
      spr.setOrigin(flipX ? 1 - piv[0] : piv[0], flipY ? 1 - piv[1] : piv[1]);
      spr.setRotation(rotates ? e.ang : (e.boss && e.shell > 0 ? Math.sin(g.simT * 7) * 0.06 : 0));
      let sx = 1, sy = 1, ox = 0, oy = 0, alpha = 1;
      if (e.dead) { const k = clamp(e.deadT / 0.8, 0, 1); alpha = 1 - k; sx = 1 + k * 0.25; sy = 1 - k * 0.5; oy = k * 10; }
      else if (e.hitK > 0 && !e.boss) { const hk = e.hitK / 0.16; sx = 1 + 0.14 * hk; sy = 1 - 0.14 * hk; ox = -Math.cos(e.ang) * hk * 4; oy = -Math.sin(e.ang) * hk * 4; }
      spr.setScale(sx * base, sy * base).setAlpha(alpha);
      spr.setPosition(e.x + ox, e.y - e.airY + oy);
      if (e.hitFlash > 0 && !(e.boss && e.invuln > 0)) spr.setTintFill(0xffffff); else spr.clearTint();
      spr.setDepth(e.y);
      s.sh.setPosition(e.x, e.y + 2).setScale((e.flying ? e.r * 0.7 : e.r * 0.95) / 32 * 2 / RES * 1.0, (e.flying ? e.r * 0.7 : e.r * 0.95) / 32 * 2 / RES).setAlpha(e.dead ? 0 : (e.flying ? 0.14 : 0.26)).setDepth(-850);
    }
  }

  syncGuards() {
    const g = this.g;
    const alive = new Set(g.guards);
    for (const [u, s] of this.gSpr) if (!alive.has(u)) { s.spr.destroy(); s.sh.destroy(); this.gSpr.delete(u); }
    for (const u of g.guards) {
      let s = this.gSpr.get(u);
      if (!s) { s = { spr: img(this, 0, 0, 'guards', 'g1_00_0'), sh: img(this, 0, 0, 'misc', 'shadow') }; this.gSpr.set(u, s); }
      this.unitSprite(s, u, `g${u.lvl}_`, 0.42, 'guard_' + u.lvl);
    }
  }
  unitSprite(s, u, prefix, shScale, artName) {
    const spr = s.spr;
    const dead = u.hp <= 0;
    if (dead && !(u.fallT > 0)) { spr.setVisible(false); s.sh.setVisible(false); return; }
    spr.setVisible(true); s.sh.setVisible(!dead);
    const mv = u.moving && !dead ? 1 : 0;
    const ua = art(artName);
    let piv;
    if (ua) {
      if (spr.texture.key !== artKey(artName)) spr.setTexture(artKey(artName), 0);
      spr.setFrame(mv ? Math.floor(u.walk * (ua.fps || 8) / 8) % (ua.frames || 1) : 0).setScale(ua.scale || 1);
      piv = ua.anchor || [0.5, 0.9];
    } else {
      const f = mv ? animFrame(u.walk, 3, 8) : animFrame(u.walk, 1, 4);
      const fname = `${prefix}${mv}${f}_${dead ? 0 : swingFrame(u.swing)}`;
      if (spr.frame.name !== fname) spr.setFrame(fname);
      piv = [spr.frame.pivotX, spr.frame.pivotY];
    }
    const face = dead ? u.fface : u.face;
    spr.setFlipX(face < 0);
    spr.setOrigin(face < 0 ? 1 - piv[0] : piv[0], piv[1]);
    if (dead) {
      const k = 1 - clamp(u.fallT / 0.9, 0, 1);
      spr.setPosition(u.fx, u.fy).setRotation((u.fface > 0 ? -1 : 1) * Math.PI / 2 * Math.min(1, k * 4)).setAlpha(clamp(u.fallT / 0.9 * 1.8, 0, 1)).clearTint();
      spr.setDepth(u.fy);
      return;
    }
    spr.setPosition(u.x, u.y).setRotation(0).setAlpha(1).setDepth(u.y);
    if (u.hitFlash > 0) spr.setTintFill(0xffffff); else spr.clearTint();
    s.sh.setPosition(u.x, u.y + 2).setScale(shScale / RES * 1.6, shScale / RES * 1.6).setAlpha(0.24).setDepth(-850);
  }

  syncHero() {
    const h = this.g.hero;
    this.unitSprite({ spr: this.heroSpr, sh: this.heroShadow }, h, 'h_', 0.55, 'hero');
    if (h.beam) {
      const k = clamp(h.beam.t / 0.55, 0, 1);
      this.heroBeam.setVisible(true).setPosition(h.x, h.y - 22).setRotation(h.beam.ang).setAlpha(0.75 * k);
    } else this.heroBeam.setVisible(false);
    const cdTxt = h.hp > 0 && h.skillCd > 0 ? Math.ceil(h.skillCd) + 's' : '';
    if (this.heroCd.text !== cdTxt) this.heroCd.setText(cdTxt);
    this.heroCd.setPosition(h.x, h.y - 96);
  }

  syncProjectiles() {
    const g = this.g;
    const alive = new Set(g.projectiles);
    for (const [p, s] of this.pSpr) if (!alive.has(p)) { s.destroy(); this.pSpr.delete(p); }
    for (const p of g.projectiles) {
      let s = this.pSpr.get(p);
      if (!s) {
        const pa = art(p.kind === 'harpoon' ? 'projectile_bolt' : 'projectile_rocket');
        if (pa) s = this.add.image(0, 0, artKey(p.kind === 'harpoon' ? 'projectile_bolt' : 'projectile_rocket')).setScale(pa.scale || 1);
        else if (p.kind === 'shell' && this.textures.exists('cp_fireball')) s = this.add.image(0, 0, 'cp_fireball').setOrigin(0.78, 0.5).setScale(0.4);
        else s = p.kind === 'harpoon' ? img(this, 0, 0, 'misc', 'bolt') : img(this, 0, 0, 'misc', 'rocket' + (Math.abs(Math.round(p.x0 + p.y1)) % ROCKET_COLS.length));
        s.setDepth(2500);
        this.pSpr.set(p, s);
      }
      s.setPosition(p.x, p.y);
      if (p.kind === 'harpoon') s.setRotation(p.ang);
      else {
        const k = clamp(p.t / p.dur, 0, 1);
        s.setRotation(Math.atan2((p.y1 - p.y0) / p.dur - Math.cos(k * Math.PI) * Math.PI * 110 / p.dur, (p.x1 - p.x0) / p.dur));
      }
    }
  }

  pool(arr, n, make) {
    while (arr.length < n) arr.push(make());
    for (let i = n; i < arr.length; i++) arr[i].setVisible(false);
  }
  syncFx() {
    const g = this.g;
    const cpBoom = this.textures.exists('cp_boom0');
    if (cpBoom) {
      /* 爆炸逐帧动画：前 0.3 秒火焰（4 帧），后 0.45 秒黑烟消散（4 帧） */
      this.pool(this.boomPool, g.booms.length, () => this.add.image(0, 0, 'cp_boom0').setDepth(2550));
      g.booms.forEach((b, i) => {
        const s = this.boomPool[i];
        const f = b.t < 0.3 ? Math.min(3, Math.floor(b.t / 0.075)) : Math.min(7, 4 + Math.floor((b.t - 0.3) / 0.11));
        const key = 'cp_boom' + f;
        if (s.texture.key !== key) s.setTexture(key);
        const k = b.rad * 1.9 / 110;
        s.setVisible(true).setPosition(b.x, b.y - 6).setScale(k * (f < 4 ? 0.8 + f * 0.08 : 1.05)).setAlpha(f < 4 ? 1 : f < 6 ? 0.8 : 0.45);
      });
    }
    this.pool(this.partPool, g.particles.length, () => img(this, 0, 0, 'misc', 'dot').setDepth(2600));
    g.particles.forEach((p, i) => {
      const s = this.partPool[i];
      const k = clamp(p.life / p.max, 0, 1);
      const col = parseCol(p.color);
      s.setVisible(true).setPosition(p.x, p.y).setTint(col.c).setAlpha(k * col.a);
      if (p.kind === 'spark') {
        const len = Math.min(9, Math.hypot(p.vx, p.vy) * 0.02);
        if (s.frame.name !== 'spark') s.setFrame('spark');
        s.setRotation(Math.atan2(p.vy, p.vx)).setScale(Math.max(0.3, len * 2 / 19) / RES, p.size / 5 / RES);
      } else if (p.kind === 'feather') {
        if (s.frame.name !== 'feather') s.setFrame('feather');
        s.setRotation(p.rot).setScale(p.size / 3.5 / RES);
      } else if (p.kind === 'ring') {
        if (cpBoom) { s.setVisible(false); return; }
        if (s.frame.name !== 'ring') s.setFrame('ring');
        s.setRotation(0).setScale(p.size / 32 * (1 + (1 - k) * 0.4) / RES).setAlpha(k * 0.8);
      } else if (p.kind === 'smoke') {
        if (s.frame.name !== 'smoke') s.setFrame('smoke');
        s.setRotation(0).setScale((p.size * k + 0.5) / 12 / RES);
      } else {
        if (s.frame.name !== 'dot') s.setFrame('dot');
        const r = p.kind === 'ink' ? p.size : p.size * k + 0.5;
        s.setRotation(0).setScale(r / 7.5 / RES);
      }
    });
    this.pool(this.numPool, g.numbers.length, () => text(this, 0, 0, '', 28).setDepth(2700));
    g.numbers.forEach((n, i) => {
      const t = this.numPool[i];
      const k = clamp(n.life / n.max, 0, 1);
      if (t.text !== n.txt) t.setText(n.txt);
      if (t.__col !== n.col) { t.setColor(n.col); t.__col = n.col; }
      t.setVisible(true).setPosition(n.x, n.y).setAlpha(Math.min(1, k * 1.6)).setScale(n.big ? 40 / 28 : (22 + 6 * k) / 28);
    });
    this.pool(this.coinPool, g.coins.length, () => img(this, 0, 0, 'misc', 'coin').setDepth(HUD + 50).setScrollFactor(0));
    g.coins.forEach((co, i) => {
      const s = this.coinPool[i];
      const k = clamp(co.t / co.dur, 0, 1);
      if (k <= 0) { s.setVisible(false); return; }
      const e = k * k;
      const x = lerp(lerp(co.sx, co.cx, e), lerp(co.cx, co.tx, e), e);
      const y = lerp(lerp(co.sy, co.cy, e), lerp(co.cy, co.ty, e), e);
      s.setVisible(true).setPosition(x, y).setRotation(k * 7).setScale((1 - k * 0.5) / RES);
    });
    this.pool(this.birdPool, g.birds.length, () => img(this, 0, 0, 'misc', 'gull0').setDepth(2800));
    g.birds.forEach((b, i) => {
      const s = this.birdPool[i];
      let x, y;
      if (b.t < b.dive) { const e = (b.t / b.dive) ** 2; x = lerp(b.x, b.tx, e); y = lerp(b.y, b.ty, e); }
      else { const kk = (b.t - b.dive) / Math.max(0.001, b.life - b.dive); x = lerp(b.tx, b.tx + (b.tx - b.x) * 0.9, kk); y = lerp(b.ty, b.ty - 260, kk * kk); }
      s.setVisible(true).setPosition(x, y).setFrame('gull' + (Math.floor(b.flap / (TAU / 4)) % 4)).setFlipX(b.tx < b.x);
    });
  }

  hpBar(G, x, y, w, f) {
    f = clamp(f, 0, 1);
    G.fillStyle(0x0f0a06, 0.6).fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7);
    G.fillStyle(0x7a1f1f, 1).fillRect(x - w / 2, y, w, 4);
    G.fillStyle(f > 0.5 ? 0x7be06a : (f > 0.25 ? 0xffd45c : 0xef5b5b), 1).fillRect(x - w / 2, y, w * f, 4);
  }
  dashedCircle(G, x, y, r, col, alpha, lw = 2.5, off = 0) {
    G.lineStyle(lw, col, alpha);
    const n = Math.max(12, Math.round(r / 7));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + off, a1 = a0 + TAU / n * 0.55;
      G.beginPath(); G.arc(x, y, r, a0, a1); G.strokePath();
    }
  }
  drawOver() {
    const g = this.g, O = this.over, vt = this.vt;
    O.clear();
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (!e.boss && e.hp < e.maxHp) this.hpBar(O, e.x, e.y - e.airY - e.r * 1.25 - 16, Math.max(26, e.r * 1.7), e.hp / e.maxHp);
      if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = g.simT * 4 + i * TAU / 3; O.fillStyle(0xffe066, 0.85).fillCircle(e.x + Math.cos(a) * e.r * 1.1, e.y - e.r - e.airY - 8 + Math.sin(a) * 4, 2.6); }
    }
    for (const u of g.guards) if (u.hp > 0 && u.hp < u.maxHp) this.hpBar(O, u.x, u.y - 44 - u.lvl * 2, 26, u.hp / u.maxHp);
    const h = g.hero;
    if (h.hp > 0) {
      const f = h.hp / h.maxHp;
      O.fillStyle(0x0f0a06, 0.6).fillRoundedRect(h.x - 23.5, h.y - 84.5, 47, 8, 4);
      O.fillStyle(0x7a1f1f, 1).fillRoundedRect(h.x - 22, h.y - 83, 44, 5, 2.5);
      O.fillStyle(f > 0.5 ? 0x7be06a : (f > 0.25 ? 0xffd45c : 0xef5b5b), 1).fillRoundedRect(h.x - 22, h.y - 83, Math.max(5, 44 * f), 5, 2.5);
      if (this.heroSelected) this.dashedEllipse(O, h.x, h.y + 2, 30, 14, 0xffe066, 1, 3, vt);
    }
    if (this.drag && this.drag.moved && h.hp > 0) {
      O.lineStyle(4, 0xffec8c, 0.9).lineBetween(h.x, h.y, this.drag.x, this.drag.y);
      O.lineStyle(5, 0x2a1c14, 1).strokeEllipse(this.drag.x, this.drag.y, 48, 22);
      O.lineStyle(3, 0xffe066, 1).strokeEllipse(this.drag.x, this.drag.y, 48, 22);
    }
    if (g.moveMark) { const k = g.moveMark.t / 0.7; O.lineStyle(3, 0xffe066, k).strokeEllipse(g.moveMark.x, g.moveMark.y, (14 + (1 - k) * 18) * 2, (6 + (1 - k) * 8) * 2); }
    // 技能预览
    if (this.skillHold && h.hp > 0) {
      const { ang, hits } = g.skillAim();
      const on = this.skillHold.over;
      O.fillStyle(0xffec96, on ? 0.22 : 0.08);
      O.slice(h.x, h.y - 20, 280, ang - 0.62, ang + 0.62, false); O.fillPath();
      O.lineStyle(3, 0xffe066, on ? 1 : 0.4); O.slice(h.x, h.y - 20, 280, ang - 0.62, ang + 0.62, false); O.strokePath();
      for (const e of hits) O.lineStyle(3, 0xffe066, 1).strokeEllipse(e.x, e.y + 2, (e.r + 6) * 2, (e.r + 6) * 0.9);
      this.setPreviewText(h.x, h.y - 92, hits.length ? `能照到 ${hits.length} 个敌人` : '附近没有敌人', hits.length ? '#ffe066' : '#ff9a9a');
    } else if (this.gullMode) {
      const a = this.gullAim || this.hover;
      if (a && a.y < 1110) {
        let n = 0;
        O.fillStyle(0xffffff, 0.16).fillCircle(a.x, a.y, GULL_R);
        this.dashedCircle(O, a.x, a.y, GULL_R, 0xffffff, 1, 3, vt);
        for (const e of g.enemies) if (!e.dead && dist(a.x, a.y, e.x, e.y) < GULL_R) { n++; O.lineStyle(3, 0xffe066, 1).strokeEllipse(e.x, e.y + 2, (e.r + 6) * 2, (e.r + 6) * 0.9); }
        this.setPreviewText(a.x, a.y - 132, this.gullAim ? (n ? `能啄到 ${n} 个敌人` : '这里没有敌人') : '', n ? '#ffe066' : '#ff9a9a');
      } else this.setPreviewText(0, 0, '', '#fff');
    } else this.setPreviewText(0, 0, '', '#fff');
    // 塔菜单范围、集结点范围
    if (this.menu) {
      const p = this.menu.plot, sel = this.menu.sel;
      if (sel && sel.range) {
        if (p.tower) this.dashedCircle(O, p.x, p.y, TDEF[p.tower.type].lv[p.tower.level - 1].range, 0xffffff, 0.6);
        O.fillStyle(0xffe066, 0.12).fillCircle(p.x, p.y, sel.range);
        this.dashedCircle(O, p.x, p.y, sel.range, 0xffe066, 0.9);
      } else if (p.tower) {
        const r = TDEF[p.tower.type].lv[p.tower.level - 1].range;
        O.fillStyle(0xffe066, 0.12).fillCircle(p.x, p.y, r);
        this.dashedCircle(O, p.x, p.y, r, 0xffe066, 0.9);
      }
    }
    if (this.rallyMode && this.rallyMode.tower) {
      const r = TDEF.guard.lv[this.rallyMode.tower.level - 1].range;
      O.fillStyle(0x5fb6d8, 0.12).fillCircle(this.rallyMode.x, this.rallyMode.y, r);
      this.dashedCircle(O, this.rallyMode.x, this.rallyMode.y, r, 0xffe066, 0.9);
    }
    if (g.toast) this.setToast(g.toast); else this.setToast(null);
  }
  dashedEllipse(G, x, y, rx, ry, col, a, lw, off) {
    G.lineStyle(lw, col, a);
    for (let i = 0; i < 16; i++) {
      const a0 = i / 16 * TAU + off, a1 = a0 + TAU / 16 * 0.55;
      G.beginPath(); G.moveTo(x + Math.cos(a0) * rx, y + Math.sin(a0) * ry);
      for (let s = 1; s <= 4; s++) { const a2 = lerp(a0, a1, s / 4); G.lineTo(x + Math.cos(a2) * rx, y + Math.sin(a2) * ry); }
      G.strokePath();
    }
  }
  setPreviewText(x, y, s, col) {
    if (!this.hud.preview) this.hud.preview = text(this, 0, 0, '', 20).setDepth(3100);
    const t = this.hud.preview;
    t.setVisible(!!s);
    if (s) { if (t.text !== s) t.setText(s); t.setColor(col).setPosition(x, y); }
  }
  setToast(o) {
    if (!this.hud.toast) this.hud.toast = text(this, 0, 0, '', 26).setDepth(HUD + 60).setScrollFactor(0);
    const t = this.hud.toast;
    t.setVisible(!!o);
    if (o) { if (t.text !== o.text) t.setText(o.text); t.setColor(o.col).setPosition(o.x, o.y - (1.2 - o.t) * 30).setAlpha(clamp(o.t * 2, 0, 1)); }
  }

  /* ======================= 界面 ======================= */
  hudImg(x, y, key, frame?) { return img(this, x, y, key, frame).setScrollFactor(0).setDepth(HUD); }
  hudText(x, y, s, size, col?, align?, outline?) { return text(this, x, y, s, size, col, align, outline).setScrollFactor(0).setDepth(HUD + 2); }

  buildHud() {
    const H2 = this.hud;
    this.hudImg(14, 12, panelTex(this, 168, 54, '#4a3424'));
    H2.heart = this.hudImg(28, 21, heartTex(this));
    H2.lives = this.hudText(86, 40, '', 28, '#fff8e8', 'left');
    this.hudImg(190, 12, panelTex(this, 168, 54, '#4a3424'));
    H2.coin = this.hudImg(204, 21, coinTex(this, 16));
    H2.gold = this.hudText(258, 40, '', 28, '#ffe066', 'left');
    this.hudImg(376, 12, panelTex(this, 150, 54, '#2f4a55'));
    H2.wave = this.hudText(451, 40, '', 22);
    H2.speedBg = this.hudImg(580 - 27, 39 - 27, roundTex(this, 22, '#3f6a80'));
    H2.speedTx = this.hudText(580, 40, '1x', 19);
    this.hudImg(652 - 27, 39 - 27, roundTex(this, 22, '#3f6a80'));
    this.hudImg(652 - 10, 39 - 11, uiTex(this, 'pauseicon', 20, 22, c => { c.fillStyle = '#fff8e8'; c.strokeStyle = OL; c.lineWidth = 1.6; rr(c, 1, 2, 6, 18, 2); c.fill(); c.stroke(); rr(c, 11, 2, 6, 18, 2); c.fill(); c.stroke(); }, 2));
    // 守望人头像
    const cx = 76, cy = 1166, r = 44;
    this.hudImg(cx - r - 14, cy - r - 14, roundTex(this, r + 9, '#3a1a14'));
    H2.ring = this.add.graphics().setScrollFactor(0).setDepth(HUD + 1);
    H2.face = this.hudImg(cx - r, cy - r, faceTex(this, r)).setDepth(HUD + 1);
    H2.badge = this.hudImg(cx + 36 - 13, cy + 30 - 13, uiTex(this, 'badge', 26, 28, c => {
      const sh = () => { c.beginPath(); c.moveTo(2, 2); c.lineTo(24, 2); c.lineTo(24, 15); c.quadraticCurveTo(22, 23, 13, 27); c.quadraticCurveTo(4, 23, 2, 15); c.closePath(); };
      shade(c, sh, '#2c5a8a', 'rgba(0,10,30,0.35)', 'rgba(255,255,255,0.2)', 13, 13, 2);
      c.strokeStyle = '#e8c050'; c.lineWidth = 1.4; sh(); c.stroke();
    }, 3)).setDepth(HUD + 2);
    H2.lvl = this.hudText(cx + 36, cy + 31, '1', 15, '#ffe066').setDepth(HUD + 3);
    H2.dead = this.hudText(cx, cy, '', 26).setDepth(HUD + 4);
    // 灯光技能
    const sx = 156, sy = 1218;
    H2.skillOn = this.hudImg(sx - 32, sy - 32, roundTex(this, 27, '#e8b23a'));
    H2.skillOff = this.hudImg(sx - 32, sy - 32, roundTex(this, 27, '#5a6a72'));
    H2.skillIcon = this.hudImg(sx - 22, sy - 22, uiTex(this, 'skillicon', 44, 44, c => {
      c.translate(22, 22);
      c.fillStyle = '#fff4c0'; c.strokeStyle = OL; c.lineWidth = 1.3;
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a - 0.16) * 11, Math.sin(a - 0.16) * 11); c.lineTo(Math.cos(a) * (i % 2 ? 17 : 21), Math.sin(a) * (i % 2 ? 17 : 21)); c.lineTo(Math.cos(a + 0.16) * 11, Math.sin(a + 0.16) * 11); c.closePath(); c.fill(); c.stroke(); }
      shade(c, () => { rr(c, -6, -8, 12, 15, 3); }, '#3e4c55', 'rgba(0,0,0,0.3)', null, 0, 0, 1.4);
      c.fillStyle = '#ffe58a'; rr(c, -4, -6, 8, 11, 2); c.fill();
      c.fillStyle = '#3e4c55'; rr(c, -7, -11, 14, 4, 1.5); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke();
    }, 0)).setDepth(HUD + 1);
    H2.skillCd = this.hudText(sx, sy + 2, '', 18).setDepth(HUD + 4);
    this.hudText(sx, sy + 41, '灯光', 16);
    // 海鸥
    const gx = 636, gy = 1198;
    H2.gullOn = this.hudImg(gx - 47, gy - 47, roundTex(this, 42, '#3f9cc4'));
    H2.gullOff = this.hudImg(gx - 47, gy - 47, roundTex(this, 42, '#4a5a63'));
    H2.gullIcon = this.hudImg(gx - 30, gy - 24, uiTex(this, 'gullicon', 60, 40, c => { c.translate(30, 22); drawGull(c, 2); }, 2)).setDepth(HUD + 1);
    H2.gullCd = this.hudText(gx, gy + 2, '', 24).setDepth(HUD + 4);
    this.hudText(gx, gy + 58, '海鸥', 16);
    // 开战旗
    H2.flags = this.g.level.flags.map((f, fi) => {
      const c = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD - 10);
      const glow = this.add.graphics();
      const fl = img(this, f[0] - 34, f[1] - 92, warFlagTex(this));
      const t = text(this, f[0] + 1, f[1] - 40, '开战', 25);
      const bp = img(this, f[0] - 34, f[1] + 2, panelTex(this, 68, 28, '#7a5a1e'));
      const bc = img(this, f[0] - 24, f[1] + 8, coinTex(this, 7));
      const bt = text(this, f[0] + 7, f[1] + 17, '', 16, '#ffe066');
      c.add([glow, fl, t, bp, bc, bt]);
      return { c, glow, bt, bp, bc, x: f[0], y: f[1], idx: fi, prev: null, prevWave: -1 };
    });
    H2.hint = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 20);
    H2.banner = this.add.container(W / 2, 300).setScrollFactor(0).setDepth(HUD + 30);
    H2.banner.add(img(this, -290, -4, ribbonTex(this)));
    H2.bannerText = rv(this, 'header') ? text(this, 0, 47, '', 34, '#4a2e14', 'center', false) : text(this, 0, 43, '', 36);
    H2.banner.add(H2.bannerText);
    H2.boss = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 10);
    H2.boss.add(img(this, 150, 80, panelTex(this, 420, 46, '#4a3424')));
    H2.boss.add(text(this, 170, 104, ETYPES.boss.name, 19, '#ffd8c8', 'left'));
    H2.bossBar = this.add.graphics(); H2.boss.add(H2.bossBar);
    const bf = rv(this, 'bar_frame'), bfill = rv(this, 'bar_fill_red'), bsk = rv(this, 'skull');
    if (bf && bfill) {
      const k = 250 / bf.width;
      H2.boss.add(img(this, 300, 84, uiTex(this, 'rvbossframe', 250, Math.round(bf.height * k), c => c.drawImage(bf, 0, 0, 250, bf.height * k))));
      H2.bossFillW = Math.round(372 * k);
      H2.bossFill = img(this, 300 + 13 * k, 84 + 13 * k, uiTex(this, 'rvbossfill', H2.bossFillW, Math.round(29 * k), c => nine(c, bfill, [7, 0, 7, 0], 0, 0, H2.bossFillW, Math.round(29 * k), k)));
      H2.boss.add(H2.bossFill);
    }
    H2.bossTx = text(this, 425, 104, '', 15); H2.boss.add(H2.bossTx);
    H2.card = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 15);
    H2.mode = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 15);
    H2.mode.add(img(this, W / 2 - 215, 990, panelTex(this, 430, 46, '#2f4a55')));
    H2.modeTx = text(this, W / 2, 1013, '', 19, '#ffe066'); H2.mode.add(H2.modeTx);
    H2.menu = this.add.container(0, 0).setDepth(3200);
  }

  addRectHit(x, y, w, h, fn, id) { this.hits.push({ x, y, w, h, fn, id }); }
  addCircleHit(cx, cy, r, fn, id) { this.hits.push({ cx, cy, r, fn, id }); }
  hitTest(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (h.r !== undefined) { if ((x - h.cx) ** 2 + (y - h.cy) ** 2 <= h.r * h.r) return h; }
      else if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  drawHud() {
    const g = this.g, H2 = this.hud, vt = this.vt, h = g.hero;
    this.hits = [];
    const HG = this.hudG; HG.clear();
    if (H2.lives.text !== '' + g.lives) H2.lives.setText('' + g.lives);
    H2.lives.x = 86 + (g.lifeShake > 0 ? Math.sin(g.lifeShake * 40) * 4 * g.lifeShake : 0);
    if (H2.gold.text !== '' + g.gold) H2.gold.setText('' + g.gold);
    H2.gold.y = 40 - Math.abs(Math.sin(g.goldBounce * Math.PI)) * 2;
    H2.coin.setScale((1 + g.goldBounce * 0.18) / RES);
    const wt = `第 ${Math.max(1, g.wave)}/${g.level.waves.length} 波`;
    if (H2.wave.text !== wt) H2.wave.setText(wt);
    const sp = this.speed > 1 ? '2x' : '1x';
    if (H2.speedTx.text !== sp) { H2.speedTx.setText(sp); H2.speedBg.setTexture(roundTex(this, 22, this.speed > 1 ? '#d2553f' : '#3f6a80')); }
    this.addCircleHit(580, 39, 28, () => { this.speed = this.speed > 1 ? 1 : 2; AU.hammer(); }, 'speed');
    this.addCircleHit(652, 39, 28, () => this.showPause(), 'pause');

    // 开战旗
    const nw = g.nextWaveDef();
    for (const f of H2.flags) {
      const show = g.state === 'playing' && g.phase === 'prep';
      f.c.setVisible(show && !(this.menu && this.menu.sel));
      if (!show) continue;
      const pulse = 0.5 + 0.5 * Math.sin(vt * 3.4);
      f.glow.clear().fillStyle(0xffe58a, 0.18 + 0.18 * pulse).fillCircle(f.x, f.y - 30, 60);
      const b = g.bonusGold();
      f.bt.setText('+' + b);
      f.bt.setVisible(b > 0); f.bp.setVisible(b > 0); f.bc.setVisible(b > 0);
      this.addCircleHit(f.x, f.y - 30, 50, () => g.callWave(), 'wave');
      if (nw && f.prevWave !== g.wave) {
        f.prevWave = g.wave;
        if (f.prev) f.prev.destroy();
        const types = [], counts = {};
        nw.groups.filter(gr => (gr.path || 0) === f.idx).forEach(gr => { if (!types.includes(gr.type)) types.push(gr.type); counts[gr.type] = (counts[gr.type] || 0) + gr.n; });
        const pc = this.add.container(0, 0);
        if (types.length) {
          const pw = types.length * 46 + 18;
          const bx = clamp(f.x - pw / 2, 8, W - 8 - pw), by = f.y - 154;
          pc.add(img(this, bx, by, panelTex(this, pw, 62, '#2f4a55')));
          types.forEach((t, i) => {
            const ix = bx + 32 + i * 46;
            const A = EANIM[t];
            const ic = this.add.image(ix, by + 28, 'e_' + t, `${t}_0_0`);
            ic.setOrigin(ic.frame.pivotX, ic.frame.pivotY).setScale(Math.min(0.6, 15 / ETYPES[t].r) / RES);
            pc.add(ic);
            pc.add(text(this, ix, by + 50, '×' + counts[t], 15, '#ffe066'));
          });
          pc.add(text(this, clamp(f.x, 110, W - 110), by - 16, `第 ${g.wave + 1} 波 · ${nw.name}`, 18));
        }
        f.c.add(pc); f.prev = pc;
      }
    }

    // 守望人头像
    const cx = 76, cy = 1166, r = 44;
    const hp = clamp(h.hp / h.maxHp, 0, 1);
    H2.ring.clear();
    H2.ring.lineStyle(7, 0x3a1a14, 1).strokeCircle(cx, cy, r + 3.5);
    if (hp > 0) { H2.ring.lineStyle(5.5, hp > 0.5 ? 0x7be06a : (hp > 0.25 ? 0xffd45c : 0xef5b5b), 1); H2.ring.beginPath(); H2.ring.arc(cx, cy, r + 3.5, -Math.PI / 2, -Math.PI / 2 + TAU * hp); H2.ring.strokePath(); }
    if (this.heroSelected) this.dashedCircle(H2.ring, cx, cy, r + 13, 0xffe066, 1, 3, vt);
    if (h.hp <= 0) H2.ring.fillStyle(0x0a0604, 0.62).fillCircle(cx, cy, r);
    H2.ring.setDepth(h.hp <= 0 ? HUD + 3 : HUD + 1);
    if (H2.lvl.text !== '' + h.level) H2.lvl.setText('' + h.level);
    H2.dead.setText(h.hp <= 0 ? Math.ceil(h.respawn) + 's' : '');
    this.addCircleHit(cx, cy, r + 6, () => { if (h.hp <= 0) return; this.heroSelected = !this.heroSelected; AU.snap(); }, 'heroportrait');
    // 技能按钮
    const sx = 156, sy = 1218;
    const ready = h.skillCd <= 0 && h.hp > 0;
    H2.skillOn.setVisible(ready); H2.skillOff.setVisible(!ready);
    H2.skillIcon.setAlpha(ready ? 1 : 0.55);
    if (h.skillCd > 0) { HG.fillStyle(0x0e1418, 0.55); HG.slice(sx, sy, 27, -Math.PI / 2, -Math.PI / 2 + TAU * (h.skillCd / SKILL_CD), false); HG.fillPath(); }
    H2.skillCd.setText(h.skillCd > 0 ? '' + Math.ceil(h.skillCd) : '');
    if (g.glow && g.glow.id === 'skill') { const k = 0.5 + 0.5 * Math.sin(vt * 8); HG.lineStyle(4 + k * 3, 0xffe66e, 0.5 + 0.5 * k).strokeCircle(sx, sy, 37 + k * 5); }
    this.addCircleHit(sx, sy, 35, () => {
      if (h.hp <= 0) { AU.snap(); g.showToast('守望人复活后才能用', sx + 60, sy - 50, '#ff9a9a'); }
      else if (h.skillCd > 0) { AU.snap(); g.showToast('还要等 ' + Math.ceil(h.skillCd) + ' 秒', sx + 40, sy - 50, '#ff9a9a'); }
    }, 'heroskill');
    // 海鸥按钮
    const gx = 636, gy = 1198;
    const gr = g.gullCd <= 0;
    H2.gullOn.setVisible(gr); H2.gullOff.setVisible(!gr);
    H2.gullIcon.setRotation(this.gullMode ? Math.sin(vt * 8) * 0.2 : 0);
    if (!gr) { HG.fillStyle(0x0e1418, 0.6); HG.slice(gx, gy, 42, -Math.PI / 2, -Math.PI / 2 + TAU * (g.gullCd / GULL_CD), false); HG.fillPath(); }
    H2.gullCd.setText(gr ? '' : '' + Math.ceil(g.gullCd));
    if (this.gullMode) this.dashedCircle(HG, gx, gy, 52, 0xffe066, 1, 4, vt);
    if (g.glow && g.glow.id === 'gull') { const k = 0.5 + 0.5 * Math.sin(vt * 8); HG.lineStyle(4 + k * 3, 0xffe66e, 0.5 + 0.5 * k).strokeCircle(gx, gy, 52 + k * 5); }
    this.addCircleHit(gx, gy, 50, () => {
      if (g.gullCd > 0) { AU.snap(); g.showToast('还要等 ' + Math.ceil(g.gullCd) + ' 秒', gx - 30, gy - 60, '#ff9a9a'); return; }
      this.gullMode = !this.gullMode; this.menu = null; this.rallyMode = null; AU.gull();
    }, 'gull');

    // 提示气泡
    this.updateHint();
    // 横幅
    const bn = g.banner;
    H2.banner.setVisible(!!bn);
    if (bn) {
      const a = Math.min(clamp(bn.t * 4, 0, 1), clamp((bn.dur - bn.t) * 4, 0, 1));
      if (H2.bannerText.text !== bn.text) H2.bannerText.setText(bn.text);
      H2.banner.setAlpha(a).setScale(0.85 + 0.15 * a);
    }
    // Boss 血条
    const boss = g.enemies.find(e => e.boss && !e.dead);
    H2.boss.setVisible(!!boss);
    if (boss) {
      const bx = 282, bw = 268, f = clamp(boss.hp / boss.maxHp, 0, 1), B = H2.bossBar;
      B.clear();
      if (H2.bossFill) {
        const fr = H2.bossFill.frame;
        H2.bossFill.setCrop(0, 0, (8 + H2.bossFillW * f) * RES, fr.height);
        if (boss.shell > 0) H2.bossFill.setTint(0xb0b8bc); else H2.bossFill.clearTint();
        H2.bossTx.setText(boss.shell > 0 ? '缩壳中 · 无敌' : '');
      } else {
      B.fillStyle(0x5a1a1a, 1).fillRoundedRect(bx, 94, bw, 18, 9);
      if (f > 0) B.fillStyle(boss.shell > 0 ? 0x9aa4a8 : 0xe2533f, 1).fillRoundedRect(bx, 94, Math.max(18, bw * f), 18, 9);
      B.lineStyle(2.4, 0x2a1c14, 1).strokeRoundedRect(bx, 94, bw, 18, 9);
      B.lineStyle(2, 0x2a1c14, 0.7).lineBetween(bx + bw / 2, 94, bx + bw / 2, 112);
      H2.bossTx.setText(boss.shell > 0 ? '缩壳中 · 无敌' : '');
      }
    }
    this.updateEnemyCard(boss ? 136 : 80);
    // 模式提示
    let ms = null;
    if (this.skillHold) ms = this.skillHold.over ? '松手放灯光 · 手指移开可取消' : '已取消，移回按钮上可继续';
    else if (this.gullMode) ms = this.gullAim ? '松手召唤海鸥 · 虚线圈内都会被啄' : '点地面召唤海鸥 · 按住可拖动瞄准';
    else if (this.rallyMode) ms = '点击虚线圈内的道路，设置集结点';
    else if (this.heroSelected) ms = '点击地面，守望人会走过去';
    H2.mode.setVisible(!!ms);
    if (ms && H2.modeTx.text !== ms) H2.modeTx.setText(ms);
    this.updateMenu();
  }

  updateHint() {
    const g = this.g, H2 = this.hud;
    const show = !!g.hintText && !this.menu;
    H2.hint.setVisible(show);
    if (!show) return;
    if (H2.hintKey !== g.hintText) {
      H2.hintKey = g.hintText;
      H2.hint.removeAll(true);
      const t = text(this, 0, 0, g.hintText, 24, '#5a3a1a', 'center', false);
      const w = Math.min(W - 92, Math.max(310, Math.ceil((t.width / (RES * 1.5) * RES * 1.5) + 48)));
      const ww = Math.ceil(Math.max(310, t.displayWidth + 48) / 20) * 20;
      const x = 76, y = 1052, h = 66;
      H2.hint.add(img(this, x, y, parchTex(this, ww, h, 16)));
      H2.hint.add(img(this, x + 30, y + h - 5, uiTex(this, 'hinttail', 40, 26, c => {
        c.beginPath(); c.moveTo(14, 0); c.lineTo(2, 23); c.lineTo(40, 0); c.closePath(); c.fillStyle = '#ead6aa'; c.fill();
        c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); c.moveTo(14, 2.5); c.lineTo(2, 23); c.lineTo(40, 2.5); c.stroke();
      }, 2)));
      t.setPosition(x + ww / 2, y + h / 2 + 1);
      H2.hint.add(t);
    }
    H2.hint.setAlpha(clamp(g.hintT * 1.5, 0, 1));
  }

  updateEnemyCard(top) {
    const g = this.g, H2 = this.hud, ec = g.enemyCard;
    H2.card.setVisible(!!ec);
    if (!ec) return;
    const lines = EINFO[ec.type].split('，');
    const cw = 372, ch = lines.length > 1 ? 110 : 96;
    if (H2.cardKey !== ec.type) {
      H2.cardKey = ec.type;
      H2.card.removeAll(true);
      H2.card.add(img(this, 0, 0, parchTex(this, cw, ch)));
      H2.card.add(img(this, 50 - 37, ch / 2 - 37, roundTex(this, 32, '#2f5a6a')));
      const ic = this.add.image(50, ch / 2 + 6, 'e_' + ec.type, `${ec.type}_0_0`);
      ic.setOrigin(ic.frame.pivotX, ic.frame.pivotY).setScale(Math.min(0.95, 24 / ETYPES[ec.type].r) / RES);
      H2.card.add(ic);
      H2.card.add(img(this, 96, 12, panelTex(this, 68, 24, '#c0533f')));
      H2.card.add(text(this, 130, 25, '新敌人', 14, '#fff8e8', 'center', false));
      H2.card.add(text(this, 174, 25, ETYPES[ec.type].name, 22, '#5a3a10', 'left', false));
      lines.forEach((l, i) => H2.card.add(text(this, 96, 60 + i * 26, l + (i < lines.length - 1 ? '，' : ''), 17, '#6b5636', 'left', false)));
    }
    const slide = clamp(ec.t * 5, 0, 1) * clamp((ec.dur - ec.t) * 4, 0, 1);
    const x = W - 14 - cw + (1 - slide) * (cw + 30);
    H2.card.setPosition(x, top);
    this.addRectHit(x, top, cw, ch, () => { g.enemyCard = null; }, 'ecard');
  }

  /* ======================= 建塔菜单 ======================= */
  statLines(type: TowerType, a: number, b?: number) {
    const A = TDEF[type].lv[a], B = b !== undefined ? TDEF[type].lv[b] : null;
    const f = (v, w, s = '') => (B ? `${v}→${w}${s}` : `${v}${s}`);
    if (type === 'guard') return [`生命 ${f(A.hp, B && B.hp)} · 攻击 ${f(A.dmg, B && B.dmg)}`, `护甲 ${f(Math.round(A.armor * 100), B && Math.round(B.armor * 100), '%')} · 卫兵 ×3`];
    if (type === 'harpoon') return [`伤害 ${f(A.dmg, B && B.dmg)} · 射程 ${f(A.range, B && B.range)}`, `每 ${f(A.rate, B && B.rate, ' 秒')}射一发`];
    return [`伤害 ${f(A.dmg, B && B.dmg)} · 射程 ${f(A.range, B && B.range)}`, `爆炸半径 ${f(A.rad, B && B.rad)}`];
  }
  openMenu(plot: Plot) {
    const g = this.g, t = plot.tower, items = [];
    if (!t) {
      const defs: TowerType[] = ['guard', 'harpoon', 'firework'];
      const angles = [-2.62, -1.5708, -0.52];
      defs.forEach((d, i) => items.push({
        kind: d, angle: angles[i], price: TDEF[d].cost, cost: TDEF[d].cost,
        title: TDEF[d].name, lines: [TDEF[d].desc].concat(this.statLines(d, 0)), range: TDEF[d].lv[0].range,
        action: () => { if (!g.buildTower(plot, d)) { AU.snap(); g.showToast('金币不足', plot.x, plot.y - 40, '#ff9a9a'); } else this.menu = null; }
      }));
    } else {
      if (t.level < 3) {
        const c = upgradeCost(t.type, t.level);
        items.push({
          kind: 'up', angle: -2.45, price: c, cost: c, title: `升级到 ${t.level + 1} 级`, lines: this.statLines(t.type, t.level - 1, t.level), range: TDEF[t.type].lv[t.level].range,
          action: () => { if (g.upgradeTower(plot)) this.menu = null; else { AU.snap(); g.showToast('金币不足', plot.x, plot.y - 40, '#ff9a9a'); } }
        });
      }
      if (t.type === 'guard') items.push({ kind: 'rally', angle: -1.5708, price: 0, instant: true, action: () => { this.rallyMode = plot; this.menu = null; AU.snap(); } });
      const refund = Math.floor(t.invested * 0.7);
      items.push({ kind: 'sell', angle: -0.69, price: refund, title: '出售' + TDEF[t.type].name, lines: [`退还 ${refund} 金币（投入的 70%）`], action: () => { g.sellTower(plot); this.menu = null; } });
    }
    this.menu = { plot, items, t: 0, sel: null, ver: 0 };
    this.hud.menuVer = -1;
  }
  updateMenu() {
    const m = this.menu, C = this.hud.menu, g = this.g;
    C.setVisible(!!m);
    if (!m) { this.hud.menuSig = null; return; }
    const p = m.plot;
    const sig = m.items.map(it => (it.cost ? g.gold >= it.cost : 1) + (m.sel === it ? 's' : '')).join('|') + p.idx + (p.tower ? p.tower.level : 0);
    const k = clamp(m.t / 0.28, 0, 1);
    C.setAlpha(k);
    m.items.forEach(it => {
      it.px = p.x + Math.cos(it.angle) * 86;
      it.py = Math.max(66, p.y + Math.sin(it.angle) * 86);
    });
    if (this.hud.menuSig === sig) return;
    this.hud.menuSig = sig;
    C.removeAll(true);
    for (const it of m.items) {
      it.enabled = !it.cost || g.gold >= it.cost;
      const on = m.sel === it, r = 34 * (on ? 1.1 : 1);
      if (on) { const ring = this.add.graphics(); ring.lineStyle(4, 0xffe066, 1).strokeCircle(it.px, it.py, r + 8); C.add(ring); }
      C.add(img(this, it.px - r - 2, it.py - r - 2, roundTex(this, Math.round(r - 3), it.enabled ? '#e9d3a6' : '#8f8a80')));
      const ic = img(this, it.px - 20, it.py - 26, iconTex(this, it.kind)); C.add(ic);
      if (it.price > 0) {
        C.add(img(this, it.px - 26, it.py + r * 0.62, panelTex(this, 52, 22, it.enabled ? '#c48a1e' : '#6f6a60')));
        C.add(text(this, it.px, it.py + r * 0.62 + 12, '' + it.price, 15));
      }
      if (on) {
        const bx = it.px + r * 0.72, by = it.py - r * 0.72;
        C.add(img(this, bx - 15, by - 15, uiTex(this, it.enabled ? 'check_on' : 'check_off', 30, 30, c => {
          c.fillStyle = it.enabled ? '#5fb86f' : '#8c8579'; ell(c, 15, 15, 13, 13); c.fill(); c.strokeStyle = OL; c.lineWidth = 2.4; c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(9, 15); c.lineTo(13.5, 20); c.lineTo(21, 10); c.stroke();
        }, 2)));
      }
    }
    const sel = m.sel;
    if (sel && sel.title) {
      const lines = sel.lines, cw = 350, ch = 58 + lines.length * 28 + 30;
      const cx = clamp(p.x - cw / 2, 12, W - 12 - cw), cy = p.y > 860 ? p.y - 136 - ch : p.y + 50;
      C.add(img(this, cx, cy, parchTex(this, cw, ch)));
      C.add(text(this, cx + 20, cy + 28, sel.title, 24, '#5a3a10', 'left', false));
      lines.forEach((l, i) => C.add(text(this, cx + 20, cy + 62 + i * 28, l, 18, '#6b5636', 'left', false)));
      C.add(text(this, cx + cw - 18, cy + ch - 20, sel.enabled ? '再点一次确认' : '金币不足', 17, sel.enabled ? '#3f8f4f' : '#c0533f', 'right', false));
    }
  }

  /* ======================= 输入 ======================= */
  onDown(p) {
    AU.init();
    const x = p.worldX, y = p.worldY, g = this.g;
    if (this.overlay) return;
    if (g.state !== 'playing') return;
    const hb = this.hitTest(x, y), h = g.hero;
    if (hb && hb.id === 'heroskill' && h.hp > 0 && h.skillCd <= 0) {
      this.skillHold = { id: p.id, cx: 156, cy: 1218, r: 35, over: true };
      this.menu = null; this.gullMode = false; this.rallyMode = null;
      AU.snap();
      return;
    }
    if (this.gullMode && !hb) { this.gullAim = { id: p.id, x, y }; return; }
    if (this.heroGrab(x, y, hb)) { this.drag = { x, y, sx: x, sy: y, moved: false, id: p.id }; return; }
    this.handleTap(x, y, hb);
  }
  onMove(p) {
    const x = p.worldX, y = p.worldY;
    if (p.wasTouch === false || p.pointerType === 'mouse') this.hover = { x, y };
    if (this.skillHold && this.skillHold.id === p.id) { this.skillHold.over = dist(x, y, this.skillHold.cx, this.skillHold.cy) <= this.skillHold.r + 16; return; }
    if (this.gullAim && this.gullAim.id === p.id) { this.gullAim.x = x; this.gullAim.y = y; return; }
    const d = this.drag;
    if (d && d.id === p.id) { d.x = x; d.y = y; if (dist(d.sx, d.sy, x, y) > 14) d.moved = true; }
  }
  onUp(p) {
    const g = this.g;
    if (this.skillHold && this.skillHold.id === p.id) { const k = this.skillHold; this.skillHold = null; if (g.state === 'playing' && k.over) g.heroSkill(); return; }
    if (this.gullAim && this.gullAim.id === p.id) { const a = this.gullAim; this.gullAim = null; if (g.state === 'playing' && this.gullMode && g.castGull(a.x, a.y)) this.gullMode = false; return; }
    const d = this.drag;
    if (d && d.id === p.id) {
      this.drag = null;
      if (g.state !== 'playing') return;
      if (d.moved) { g.commandHero(d.x, d.y); this.heroSelected = false; }
      else { this.heroSelected = !this.heroSelected; AU.snap(); }
    }
  }
  heroGrab(x, y, hb) {
    const h = this.g.hero;
    if (this.menu || this.gullMode || this.rallyMode || h.hp <= 0 || hb) return false;
    const dh = dist(x, y, h.x, h.y - 30);
    if (dh > 50) return false;
    return !this.g.plots.some(p => dist(x, y, p.x, p.y) < dh);
  }
  handleTap(x, y, hb) {
    const g = this.g;
    if (hb) { hb.fn(); return; }
    if (this.menu) {
      const m = this.menu;
      for (const it of m.items) {
        if (it.px !== undefined && (x - it.px) ** 2 + (y - it.py) ** 2 <= 46 * 46) {
          if (it.instant || m.sel === it) it.action();
          else { m.sel = it; AU.snap(); }
          return;
        }
      }
      this.menu = null;
      for (const p of g.plots) if (p !== m.plot && dist(x, y, p.x, p.y) < 44) { this.openMenu(p); AU.snap(); return; }
      return;
    }
    if (this.rallyMode) {
      if (!g.setRally(this.rallyMode, x, y)) { g.showToast('太远了', x, y, '#ff9a9a'); AU.snap(); }
      this.rallyMode = null;
      return;
    }
    for (const p of g.plots) if (dist(x, y, p.x, p.y) < 44) { this.openMenu(p); AU.snap(); return; }
    const h = g.hero;
    if (h.hp > 0 && dist(x, y, h.x, h.y) < 44) { this.heroSelected = !this.heroSelected; AU.snap(); return; }
    if (this.heroSelected && h.hp > 0) { g.commandHero(x, y); this.heroSelected = false; return; }
    this.heroSelected = false;
  }

  /* ======================= 暂停与结算 ======================= */
  overlayBase(dimKey, c0, c1) {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(HUD + 100);
    c.add(img(this, 0, 0, dimTex(this, dimKey, c0, c1)));
    const blocker = this.add.zone(0, 0, W, H).setOrigin(0, 0).setInteractive();
    c.add(blocker);
    this.overlay = c;
    return c;
  }
  overlayButton(c, x, y, w, h, label, col, size, fn) {
    const b = this.add.container(x, y);
    b.add(img(this, 0, 0, btnTex(this, w, h, col)));
    const t = text(this, w / 2, h / 2 + 1, label, size); b.add(t);
    const z = this.add.zone(0, 0, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    z.on('pointerdown', () => { b.y = y + 3; });
    z.on('pointerout', () => { b.y = y; });
    z.on('pointerup', () => { b.y = y; AU.snap(); fn(); });
    b.add(z);
    c.add(b);
    return t;
  }
  showPause() {
    if (this.overlay || this.g.state !== 'playing') return;
    this.paused = true; this.drag = null; this.skillHold = null; this.gullAim = null;
    const c = this.overlayBase('dim_pause', 'rgba(8,20,26,0.55)', 'rgba(4,10,14,0.85)');
    c.add(img(this, W / 2, 330, titleTex(this, '暂停', 68)).setOrigin(0.5));
    this.overlayButton(c, W / 2 - 150, 430, 300, 84, '继续', '#4f9a5c', 36, () => this.hidePause());
    this.overlayButton(c, W / 2 - 150, 530, 300, 84, '重新开始', '#d2553f', 36, () => this.scene.restart({ level: this.levelIdx }));
    this.overlayButton(c, W / 2 - 150, 630, 300, 84, '返回地图', '#3f6a80', 36, () => this.scene.start('Map'));
    const s1 = this.overlayButton(c, W / 2 - 150, 750, 145, 62, AU.sfxOn ? '音效 开' : '音效 关', '#3f6a80', 22, () => { AU.sfxOn = !AU.sfxOn; saveSettings(); s1.setText(AU.sfxOn ? '音效 开' : '音效 关'); });
    const s2 = this.overlayButton(c, W / 2 + 5, 750, 145, 62, AU.musicOn ? '音乐 开' : '音乐 关', '#3f6a80', 22, () => { AU.musicOn = !AU.musicOn; saveSettings(); s2.setText(AU.musicOn ? '音乐 开' : '音乐 关'); if (AU.musicOn && AU.ctx) AU.nextT = AU.ctx.currentTime + 0.1; AU.applyMusic(); });
  }
  hidePause() {
    if (!this.overlay) return;
    this.overlay.destroy(true);
    this.overlay = null;
    this.paused = false;
  }
  showResult() {
    const g = this.g, win = g.state === 'victory', L = g.level;
    if (win) {
      const prev = progress.stars[L.id] || 0;
      if (g.stars > prev) { progress.stars[L.id] = g.stars; saveProgress(progress); }
    }
    const c = win ? this.overlayBase('dim_win', 'rgba(10,30,24,0.5)', 'rgba(4,14,10,0.85)') : this.overlayBase('dim_lose', 'rgba(30,10,12,0.55)', 'rgba(14,4,6,0.88)');
    const title = img(this, W / 2, 300, win ? titleTex(this, '胜利！', 76) : titleTex(this, '失守了…', 72, '#ffd0c8', '#e8604a')).setOrigin(0.5);
    c.add(title);
    this.tweens.add({ targets: title, y: 310, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (win) {
      for (let i = 0; i < 3; i++) {
        const s = img(this, W / 2 + (i - 1) * 110, 500, starTex(this, 44, i < g.stars)).setOrigin(0.5).setScale(0);
        c.add(s);
        this.tweens.add({ targets: s, scale: 1 / RES, duration: 380, delay: 300 + i * 260, ease: 'Back.out', onStart: () => { if (i < g.stars) AU.coin(); } });
      }
      c.add(text(this, W / 2, 620, '灯塔依然亮着。', 28, '#fdf4dc'));
      const txts = ['', '勉强守住，还得再练练。', `只丢了 ${g.livesLost} 颗心，不错！`, '一颗心都没丢，完美防守！'];
      c.add(text(this, W / 2, 668, txts[g.stars], 24, '#cfe8ef'));
    } else {
      c.add(text(this, W / 2, 470, '深海的东西涌进了灯塔。', 28, '#fdf4dc'));
      c.add(text(this, W / 2, 516, `你守到了第 ${g.wave} / ${L.waves.length} 波。`, 26, '#cfe8ef'));
      c.add(text(this, W / 2, 600, '试试多造火焰炮台对付铁壳，用守望人堵漏', 21, '#cfe8ef'));
    }
    const mm = Math.floor(g.simT / 60), ss = Math.floor(g.simT % 60);
    c.add(text(this, W / 2, win ? 712 : 650, `击败 ${g.totalKills} 个敌人 · 守望人 ${g.hero.level} 级 · 用时 ${mm}:${ss < 10 ? '0' : ''}${ss}`, 20, '#9fc6cf'));
    const next = win && this.levelIdx + 1 < LEVELS.length;
    if (next) this.overlayButton(c, W / 2 - 150, 760, 300, 86, '下一关', '#4f9a5c', 36, () => this.scene.start('Game', { level: this.levelIdx + 1 }));
    this.overlayButton(c, W / 2 - 150, next ? 864 : 760, 300, 76, '重新开始', '#d2553f', 32, () => this.scene.restart({ level: this.levelIdx }));
    this.overlayButton(c, W / 2 - 150, next ? 958 : 854, 300, 76, '返回地图', '#3f6a80', 32, () => this.scene.start('Map'));
  }
}
