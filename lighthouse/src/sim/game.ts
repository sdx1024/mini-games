import { TAU, clamp, dist, rnd } from '../util/math';
import { Path, pointInPoly } from './path';
import { TDEF, ETYPES, upgradeCost, type TowerType, type EnemyType } from '../data/units';
import type { LevelDef } from '../data/levels';
import { techMods, type TechLevels, type TechMods } from '../data/tech';

export const W = 720, H = 1280;
export const PREP_TIME = 18;
export const GULL_CD = 40, SKILL_CD = 20;
export const GULL_R = 118;

export interface Unit {
  type: string; x: number; y: number; hp: number; maxHp: number; armor: number;
  face: number; walk: number; swing: number; hitFlash: number; stun: number; calm: number;
  target: Enemy | null; side: number; idx?: number; moving: boolean; atkCd: number;
  fallT: number; fx: number; fy: number; fface: number;
}
export interface Guard extends Unit {
  dmg: number; regen: number; atkRate: number; respawn: number; plot: Plot; lvl: number; homeX: number; homeY: number; idx: number;
}
export interface Hero extends Unit {
  dmg: number; level: number; xp: number; moveTo: { x: number; y: number } | null; cmd: boolean;
  respawn: number; skillCd: number; beam: { ang: number; t: number } | null; dead: boolean;
}
export interface Enemy {
  id: number; type: EnemyType; hp: number; maxHp: number; speed: number; dmg: number; gold: number; armor: number;
  r: number; flying: boolean; boss: boolean; path: number; d: number; off: number; x: number; y: number; ang: number;
  face: number; airY: number; atkCd: number; swing: number; hitFlash: number; hitK: number; dead: boolean; deadT: number;
  walk: number; blockedBy: Unit | null; stun: number; invuln: number; shell: number; shellUsed: boolean; stompCd: number; inkCd: number;
  charge: boolean; ghost: number; healCd: number;
}
export interface Tower {
  type: TowerType; level: number; cd: number; ink: number; aimAng: number; recoil: number;
  range: number; dmg: number; rate: number; rad: number; invested: number; rallyX: number; rallyY: number; x: number; y: number; plot: Plot;
}
export interface Plot { x: number; y: number; tower: Tower | null; pulse: number; idx: number; }
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: string; grav: number; rot: number; vr: number; }
export interface Num { x: number; y: number; txt: string; life: number; max: number; col: string; vy: number; big?: boolean; }
export interface Coin { t: number; dur: number; sx: number; sy: number; tx: number; ty: number; cx: number; cy: number; }
export interface Bird { x: number; y: number; tx: number; ty: number; t: number; dive: number; life: number; flap: number; }
export interface Projectile {
  kind: 'harpoon' | 'shell'; x: number; y: number; ang: number; speed: number; dmg: number; target: Enemy | null; life: number;
  x0: number; y0: number; x1: number; y1: number; t: number; dur: number; rad: number;
}

type Sound = (name: string) => void;

let nextId = 1;

export class Game {
  level: LevelDef;
  paths: Path[];
  state: 'playing' | 'paused' | 'victory' | 'defeat' = 'playing';
  simT = 0;
  gold: number;
  lives: number;
  wave = 0;
  phase: 'prep' | 'wave' = 'prep';
  prepT: number;
  waveT = 0;
  enemies: Enemy[] = [];
  plots: Plot[];
  projectiles: Projectile[] = [];
  particles: Particle[] = [];
  numbers: Num[] = [];
  coins: Coin[] = [];
  booms: { x: number; y: number; rad: number; t: number }[] = [];
  burns: { x: number; y: number; rad: number; t: number; tick: number }[] = [];
  mods: TechMods;
  birds: Bird[] = [];
  spawnQueue: { t: number; type: EnemyType; path: number }[] = [];
  guards: Guard[] = [];
  hero: Hero;
  gull: { x: number; y: number; t: number; dur: number; tickAcc: number } | null = null;
  gullCd = 0;
  shake = 0; zoomPulse = 0; goldBounce = 0; lifeShake = 0;
  banner: { text: string; t: number; dur: number } | null = null;
  hintText: string | null = null; hintT = 0; hintQ: [string, number][] = [];
  hints = { build: false, guard: false, hero: false, skill: false, gull: false };
  glow: { id: string; t: number } | null = null;
  enemyCard: { type: EnemyType; t: number; dur: number } | null = null;
  toast: { text: string; x: number; y: number; col: string; t: number } | null = null;
  moveMark: { x: number; y: number; t: number } | null = null;
  seen: Partial<Record<EnemyType, boolean>> = {};
  livesLost = 0; totalKills = 0; stars = 0;
  sound: Sound = () => {};

  constructor(level: LevelDef, tech?: TechLevels) {
    this.mods = techMods(tech);
    this.level = level;
    this.paths = level.paths.map(p => new Path(p));
    this.gold = level.startGold + this.mods.gold;
    this.lives = level.lives;
    this.prepT = level.firstPrep;
    this.plots = level.plots.map((p, i) => ({ x: p[0], y: p[1], tower: null, pulse: Math.random() * TAU, idx: i }));
    const [hx, hy] = level.heroStart;
    this.hero = {
      type: 'hero', x: hx, y: hy, hp: Math.round(230 * this.mods.heroHp), maxHp: Math.round(230 * this.mods.heroHp), dmg: 16, level: 1, xp: 0, armor: 0.1,
      face: -1, walk: 0, moveTo: null, cmd: false, moving: false, target: null, side: 0, atkCd: 0, swing: 0,
      hitFlash: 0, stun: 0, respawn: 0, skillCd: 0, beam: null, dead: false, calm: 9, fallT: 0, fx: 0, fy: 0, fface: 1
    };
    this.showHint('点石台建塔', 7);
  }

  inSea(x: number, y: number) { return pointInPoly(x, y, this.level.terrain.sea); }
  nearestPath(x: number, y: number) {
    let best = null as null | ReturnType<Path['nearest']>;
    for (const p of this.paths) { const n = p.nearest(x, y); if (!best || n.dist2 < best.dist2) best = n; }
    return best!;
  }
  nearAnyPath(x: number, y: number, r: number) { return this.paths.some(p => p.near(x, y, r)); }

  showBanner(text: string, dur = 2.1) { this.banner = { text, t: 0, dur }; }
  showHint(text: string, dur = 5) {
    if (this.hintText) { this.hintQ.push([text, dur]); return; }
    this.hintText = text; this.hintT = dur;
  }
  showToast(text: string, x: number, y: number, col = '#fff') { this.toast = { text, x, y, col, t: 1.2 }; }

  /* ---------- 特效 ---------- */
  addParticle(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, kind = 'dot', grav = 0) {
    if (this.particles.length >= 300) return;
    this.particles.push({ x, y, vx, vy, life, max: life, size, color, kind, grav, rot: Math.random() * TAU, vr: rnd(-6, 6) });
  }
  puff(x: number, y: number, n: number, col = '#e6dcc6') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rnd(20, 70);
      this.addParticle(x, y + 4, Math.cos(a) * s, Math.sin(a) * s * 0.6 - 20, rnd(0.3, 0.6), rnd(3, 7), col, 'smoke', -30);
    }
  }
  sparks(x: number, y: number, n: number, col = '#ffe9a8') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = rnd(60, 190);
      this.addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.2, 0.42), rnd(1.8, 3.6), col, 'spark', 260);
    }
  }
  addNumber(x: number, y: number, v: number | string, col = '#ffffff', big = false) {
    if (this.numbers.length > 60) this.numbers.shift();
    const life = big ? 1.3 : 0.85;
    this.numbers.push({ x, y, txt: typeof v === 'string' ? v : '' + Math.round(v), life, max: life, col, vy: -58, big });
  }
  spawnCoins(x: number, y: number, n: number) {
    for (let i = 0; i < Math.min(n, 7); i++) {
      this.coins.push({ t: -Math.random() * 0.12, dur: rnd(0.5, 0.75), sx: x + rnd(-14, 14), sy: y + rnd(-14, 14), tx: 222 + rnd(-10, 10), ty: 39 + rnd(-6, 6), cx: rnd(80, 260), cy: rnd(300, 600) });
    }
  }

  /* ---------- 波次 ---------- */
  startWave() {
    this.wave++;
    this.phase = 'wave';
    this.waveT = 0;
    const w = this.level.waves[this.wave - 1];
    const list: { t: number; type: EnemyType; path: number }[] = [];
    w.groups.forEach(g => { for (let i = 0; i < g.n; i++) list.push({ t: g.start + i * g.gap, type: g.type, path: g.path || 0 }); });
    list.sort((a, b) => a.t - b.t);
    this.spawnQueue = list;
    this.showBanner('第 ' + this.wave + ' 波 · ' + w.name, 2.2);
    this.sound('horn');
    if (!this.hints.hero) { this.hints.hero = true; this.showHint('拖动我，我能去任何地方帮忙', 6); }
  }
  bonusGold() { return clamp(Math.round(this.prepT * 2), 0, 40); }
  callWave() {
    if (this.phase !== 'prep' || this.state !== 'playing') return;
    const b = this.bonusGold();
    this.gold += b;
    this.goldBounce = 1;
    if (b > 0) this.sound('coin');
    this.prepT = 0;
    this.startWave();
  }
  nextWaveDef() { return this.level.waves[this.wave] || null; }

  /* ---------- 敌人 ---------- */
  spawnEnemy(type: EnemyType, path: number) {
    const T = ETYPES[type];
    const w = this.level.waves[Math.max(0, this.wave - 1)];
    const hp = Math.round(T.hp * (w ? w.hp : 1));
    const e: Enemy = {
      id: nextId++, type, hp, maxHp: hp, speed: T.speed, dmg: Math.round(T.dmg * (w ? w.dmg : 1)), gold: T.gold, armor: T.armor,
      r: T.r, flying: !!T.flying, boss: !!T.boss, path, d: 0, off: T.boss ? 0 : rnd(-16, 16), x: 0, y: 0, ang: 0, face: 1, airY: 0,
      atkCd: 0, swing: 0, hitFlash: 0, hitK: 0, dead: false, deadT: 0, walk: Math.random() * 10,
      blockedBy: null, stun: 0, invuln: 0, shell: 0, shellUsed: false, stompCd: 3.5, inkCd: 5,
      charge: type === 'shark', ghost: 0, healCd: 3
    };
    this.updateEnemyPos(e);
    e.face = Math.cos(e.ang) >= 0 ? 1 : -1;
    this.enemies.push(e);
    if (!this.seen[type]) { this.seen[type] = true; this.enemyCard = { type, t: 0, dur: 6 }; }
    if (T.boss) {
      this.showBanner('寄居蟹将军 登陆！', 2.6);
      this.zoomPulse = 1; this.shake = 6;
      this.sound('roar');
    }
  }
  updateEnemyPos(e: Enemy) {
    const p = this.paths[e.path].at(e.d);
    e.ang = p.ang;
    e.x = p.x + Math.cos(p.ang + Math.PI / 2) * e.off;
    e.y = p.y + Math.sin(p.ang + Math.PI / 2) * e.off;
    if (e.flying) e.airY = 40 + Math.sin(this.simT * 2.6 + e.walk) * 7;
  }
  damageEnemy(e: Enemy, amt: number, kind: 'phys' | 'magic', crit = false) {
    if (!e || e.dead || e.invuln > 0) return;
    const d = kind === 'phys' && e.armor ? amt * (1 - e.armor) : amt;
    e.hp -= d;
    e.hitFlash = 0.14;
    e.hitK = 0.16;
    if (crit) this.addNumber(e.x + rnd(-8, 8), e.y - e.r - e.airY - 6, Math.round(d) + '!', '#ffb347', true);
    else this.addNumber(e.x + rnd(-8, 8), e.y - e.r - e.airY, rnd(0.85, 1.15) * d, kind === 'phys' ? '#ffffff' : '#ffd45c');
    if (e.hp <= 0) this.killEnemy(e);
  }
  killEnemy(e: Enemy) {
    if (e.dead) return;
    e.dead = true; e.deadT = 0;
    if (e.blockedBy) { if (e.blockedBy.target === e) e.blockedBy.target = null; e.blockedBy = null; }
    this.gold += e.gold;
    this.goldBounce = 1;
    this.totalKills++;
    this.spawnCoins(e.x, e.y - e.r, Math.min(7, 2 + Math.floor(e.gold / 6)));
    this.puff(e.x, e.y - e.r * 0.4, e.boss ? 14 : 6, e.boss ? '#d8b48a' : '#cfd8c4');
    this.sparks(e.x, e.y - e.r * 0.5, e.boss ? 18 : 6, '#ffd9a0');
    if (e.boss) { this.shake = 10; this.sound('boomBig'); }
    const h = this.hero;
    if (h.hp > 0) { h.xp += e.boss ? 120 : 10; this.checkHeroLevel(); }
  }
  hitBlocker(e: Enemy, b: Unit) {
    if (!b || b.hp <= 0) return;
    const dmg = e.dmg * (1 - (b.armor || 0));
    b.hp -= dmg; b.hitFlash = 0.16; b.calm = 0;
    this.addNumber(b.x + rnd(-6, 6), b.y - 34, dmg, '#ff9a9a');
    if (e.type === 'crab' && Math.random() < 0.5) this.sound('bite');
    if (b.hp <= 0) this.killBlocker(b);
  }
  killBlocker(b: Unit) {
    if (b.target && b.target.blockedBy === b) b.target.blockedBy = null;
    b.fallT = 0.9; b.fx = b.x; b.fy = b.y; b.fface = b.face;
    if (b.type === 'guard') {
      const g = b as Guard;
      g.hp = 0; g.respawn = this.mods.guardRespawn; g.target = null;
      this.puff(g.x, g.y - 8, 7, '#c9d6dd');
      g.x = g.plot.x; g.y = g.plot.y + 10;
    } else {
      const h = b as Hero;
      h.hp = 0; h.dead = true; h.respawn = this.mods.heroRespawn; h.target = null; h.moveTo = null; h.cmd = false;
      this.puff(h.x, h.y - 10, 10, '#ffe0a0');
      this.sound('lose');
    }
  }
  reachGoal(e: Enemy) {
    const loss = e.boss ? 5 : 1;
    this.lives -= loss; this.livesLost += loss;
    this.lifeShake = 1;
    this.shake = Math.max(this.shake, e.boss ? 12 : 6);
    this.puff(e.x, e.y, 8, '#ffe9b0');
    if (e.blockedBy) { if (e.blockedBy.target === e) e.blockedBy.target = null; e.blockedBy = null; }
    const i = this.enemies.indexOf(e);
    if (i >= 0) this.enemies.splice(i, 1);
    if (this.lives <= 0) { this.lives = 0; this.defeat(); }
  }
  bossStomp(e: Enemy) {
    this.shake = Math.max(this.shake, 7);
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      if (dist(g.x, g.y, e.x, e.y) < 110) {
        g.hp -= 18; g.stun = 0.6; g.calm = 0;
        const a = Math.atan2(g.y - e.y, g.x - e.x);
        g.x += Math.cos(a) * 42; g.y += Math.sin(a) * 42;
        if (g.hp <= 0) this.killBlocker(g);
      }
    }
    const h = this.hero;
    if (h.hp > 0 && dist(h.x, h.y, e.x, e.y) < 110) {
      h.hp -= 18; h.stun = 0.6; h.calm = 0;
      if (h.hp <= 0) this.killBlocker(h);
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * TAU;
      this.addParticle(e.x, e.y + 6, Math.cos(a) * rnd(60, 150), Math.sin(a) * rnd(30, 80) - 20, rnd(0.3, 0.6), rnd(4, 9), '#c9bda0', 'smoke', -40);
    }
    this.sound('boomBig');
  }
  jellyHeal(e: Enemy) {
    let n = 0;
    for (const o of this.enemies) {
      if (o.dead || o === e || o.hp >= o.maxHp) continue;
      if (dist(o.x, o.y, e.x, e.y) > 100) continue;
      const amt = Math.min(o.maxHp - o.hp, o.maxHp * 0.1);
      o.hp += amt; n++;
      this.addNumber(o.x, o.y - o.r - o.airY - 6, '+' + Math.round(amt), '#7be06a');
    }
    this.addParticle(e.x, e.y - 18, 0, 0, 0.6, 100, '#9be08a', 'ring', 0);
    if (n) for (let i = 0; i < 8; i++) this.addParticle(e.x + rnd(-20, 20), e.y - 20, rnd(-20, 20), rnd(-60, -30), rnd(0.4, 0.7), rnd(2, 3.5), '#b8ffb0', 'dot', -10);
  }
  octoInk(e: Enemy) {
    let best: Plot | null = null, bd = 1e9;
    for (const p of this.plots) {
      if (!p.tower) continue;
      const d = dist(e.x, e.y, p.x, p.y);
      if (d < 280 && d < bd) { bd = d; best = p; }
    }
    if (!best) return;
    best.tower!.ink = 4;
    for (let i = 0; i < 8; i++) this.addParticle(e.x, e.y - 20, rnd(-90, 90), rnd(-160, -40), rnd(0.3, 0.5), rnd(2, 5), '#6b3fa0', 'dot', 320);
    this.addParticle(best.x, best.y - 44, 0, -20, 0.5, 10, '#5a2f8f', 'ink', 0);
  }
  updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) { e.deadT += dt; if (e.deadT > 0.8) this.enemies.splice(i, 1); continue; }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.hitK > 0) e.hitK -= dt;
      if (e.swing > 0) e.swing -= dt;
      if (e.invuln > 0) e.invuln -= dt;
      if (e.boss) {
        if (e.shell > 0) { e.shell -= dt; this.updateEnemyPos(e); continue; }
        if (!e.shellUsed && e.hp <= e.maxHp * 0.5) {
          e.shellUsed = true; e.shell = 3; e.invuln = 3.1;
          if (e.blockedBy) { if (e.blockedBy.target === e) e.blockedBy.target = null; e.blockedBy = null; }
          this.puff(e.x, e.y - 10, 10, '#e2c8a0');
          this.showBanner('将军缩进壳里了！', 1.8);
          continue;
        }
        e.stompCd -= dt;
        if (e.stompCd <= 0) { e.stompCd = 4.5; this.bossStomp(e); }
      }
      if (e.stun > 0) { e.stun -= dt; this.updateEnemyPos(e); continue; }
      if (e.type === 'octo') { e.inkCd -= dt; if (e.inkCd <= 0) { e.inkCd = 6; this.octoInk(e); } }
      if (e.type === 'jelly') { e.healCd -= dt; if (e.healCd <= 0) { e.healCd = 4; this.jellyHeal(e); } }
      if (e.ghost > 0) e.ghost -= dt;
      let b = e.blockedBy;
      if (b && b.hp <= 0) { e.blockedBy = null; b = null; }
      if (b && e.charge && dist(e.x, e.y, b.x, b.y) < e.r + 34) {
        // 锤头鲨冲撞：第一次被拦住时撞开拦路的人，冲过去 1.2 秒内不会再被拦
        e.charge = false; e.ghost = 1.2; e.swing = 0.3;
        this.hitBlocker(e, b);
        if (b.hp > 0) {
          const a = Math.atan2(b.y - e.y, b.x - e.x);
          b.x += Math.cos(a) * 34; b.y += Math.sin(a) * 34; b.stun = 0.9;
        }
        this.releaseTarget(b);
        e.blockedBy = null; b = null;
        this.shake = Math.max(this.shake, 4);
        this.sound('boomBig');
      }
      if (b) {
        e.face = b.x > e.x ? 1 : -1;
        if (dist(e.x, e.y, b.x, b.y) < e.r + 30) {
          e.atkCd -= dt;
          if (e.atkCd <= 0) { e.atkCd = 1.1; e.swing = 0.3; this.hitBlocker(e, b); }
        }
      } else {
        e.d += e.speed * dt;
        e.walk += dt;
        const cx = Math.cos(e.ang);
        if (Math.abs(cx) > 0.25) e.face = cx > 0 ? 1 : -1;
        if (e.d >= this.paths[e.path].total) { this.reachGoal(e); continue; }
      }
      this.updateEnemyPos(e);
    }
  }

  /* ---------- 近战（卫兵和守望人共用） ---------- */
  releaseTarget(u: Unit) {
    if (u.target && u.target.blockedBy === u) u.target.blockedBy = null;
    u.target = null;
  }
  engage(u: Unit, e: Enemy) {
    this.releaseTarget(u);
    u.target = e;
    const helper = !!(e.blockedBy && e.blockedBy !== u);
    if (!e.blockedBy) e.blockedBy = u;
    u.side = Math.atan2(u.y - e.y, u.x - e.x) + (helper ? ((u.idx || 0) % 2 ? 0.9 : -0.9) : 0);
  }
  findMelee(cx: number, cy: number, rad: number) {
    let free: Enemy | null = null, fd = 1e9, busy: Enemy | null = null, bd = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.flying || e.invuln > 0 || e.ghost > 0) continue;
      const dd = dist(cx, cy, e.x, e.y);
      if (dd > rad) continue;
      if (!e.blockedBy) { if (dd < fd) { fd = dd; free = e; } }
      else if (dd < bd) { bd = dd; busy = e; }
    }
    return free || busy;
  }
  meleeStep(u: Unit, tgt: Enemy, dt: number, speed: number) {
    if (!tgt.blockedBy || tgt.blockedBy.hp <= 0) tgt.blockedBy = u;
    const R = tgt.r + 13;
    const sx = tgt.x + Math.cos(u.side) * R, sy = tgt.y + Math.sin(u.side) * R * 0.75;
    const dx = sx - u.x, dy = sy - u.y, dd = Math.sqrt(dx * dx + dy * dy);
    u.face = tgt.x > u.x ? 1 : -1;
    if (dd > 3) {
      const sp = Math.min(speed * dt, dd);
      u.x += dx / dd * sp; u.y += dy / dd * sp;
      u.walk += dt * 8; u.moving = true;
    } else { u.moving = false; u.walk += dt * 1.6; }
    return dist(u.x, u.y, tgt.x, tgt.y) <= R + 10;
  }

  /* ---------- 卫兵 ---------- */
  makeGuard(t: Tower, idx: number): Guard {
    const st = this.towerStat('guard', t.level - 1);
    const g: Guard = {
      type: 'guard', hp: st.hp!, maxHp: st.hp!, dmg: st.dmg, armor: st.armor!, regen: st.regen!,
      x: t.x, y: t.y + 8, idx, walk: Math.random() * 10, face: 1, moving: false, side: 0,
      target: null, atkCd: 0, atkRate: 0.95, swing: 0, hitFlash: 0, stun: 0, respawn: 0, calm: 9,
      plot: t.plot, lvl: t.level, homeX: 0, homeY: 0, fallT: 0, fx: 0, fy: 0, fface: 1
    };
    this.placeGuardHome(g);
    return g;
  }
  placeGuardHome(g: Guard) {
    const t = g.plot.tower!;
    const ang = g.idx * TAU / this.mods.guardCount + 0.3;
    g.homeX = t.rallyX + Math.cos(ang) * 18;
    g.homeY = t.rallyY + Math.sin(ang) * 14;
  }
  respawnGuard(g: Guard) {
    const t = g.plot.tower!;
    const st = this.towerStat('guard', t.level - 1);
    g.hp = st.hp!; g.maxHp = st.hp!; g.dmg = st.dmg; g.armor = st.armor!; g.regen = st.regen!;
    g.lvl = t.level; g.x = g.plot.x; g.y = g.plot.y + 8; g.stun = 0; g.target = null; g.atkCd = 0; g.calm = 9;
    this.placeGuardHome(g);
    this.puff(g.x, g.y, 4, '#cfe3ff');
  }
  updateGuards(dt: number) {
    for (const g of this.guards) {
      if (g.hp <= 0) {
        if (g.fallT > 0) g.fallT -= dt;
        g.respawn -= dt;
        if (g.respawn <= 0) this.respawnGuard(g);
        continue;
      }
      if (g.hitFlash > 0) g.hitFlash -= dt;
      if (g.swing > 0) g.swing -= dt;
      g.calm += dt;
      if (g.stun > 0) { g.stun -= dt; continue; }
      let tgt = g.target;
      if (tgt && (tgt.dead || tgt.invuln > 0 || dist(g.homeX, g.homeY, tgt.x, tgt.y) > 125)) { this.releaseTarget(g); tgt = null; }
      if (!tgt) { const best = this.findMelee(g.homeX, g.homeY, 92); if (best) { this.engage(g, best); tgt = best; } }
      if (tgt) {
        if (this.meleeStep(g, tgt, dt, 110)) {
          g.atkCd -= dt;
          if (g.atkCd <= 0) {
            g.atkCd = g.atkRate; g.swing = 0.3;
            this.damageEnemy(tgt, g.dmg, 'phys');
            if (Math.random() < 0.45) this.sound('clang');
          }
        }
      } else {
        if (g.calm > 1.5) g.hp = Math.min(g.maxHp, g.hp + g.regen * dt);
        this.placeGuardHome(g);
        const dx = g.homeX - g.x, dy = g.homeY - g.y, dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > 5) {
          const sp = Math.min(80 * dt, dd);
          g.x += dx / dd * sp; g.y += dy / dd * sp; g.walk += dt * 8; g.moving = true;
          g.face = dx > 0 ? 1 : -1;
        } else { g.moving = false; g.walk += dt * 1.6; }
      }
    }
  }

  /* ---------- 守望人 ---------- */
  checkHeroLevel() {
    const h = this.hero;
    const need = h.level * 100;
    if (h.xp >= need && h.level < 5) {
      h.xp -= need; h.level++;
      h.maxHp += 40; h.hp = Math.min(h.maxHp, h.hp + 40); h.dmg += 6;
      this.shake = 5;
      this.addNumber(h.x, h.y - 70, '升级!', '#ffe066', true);
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * TAU;
        this.addParticle(h.x, h.y - 16, Math.cos(a) * rnd(40, 140), Math.sin(a) * rnd(40, 140) - 40, rnd(0.4, 0.8), rnd(2, 4), '#ffe066', 'spark', -60);
      }
      this.sound('upgrade');
      this.checkHeroLevel();
    }
  }
  reviveHero() {
    const h = this.hero;
    h.hp = h.maxHp; h.dead = false;
    [h.x, h.y] = this.level.heroStart;
    h.moveTo = null; h.cmd = false; h.respawn = 0; h.target = null; h.stun = 0; h.calm = 9;
    this.puff(h.x, h.y, 8, '#ffe9b8');
  }
  commandHero(x: number, y: number) {
    const h = this.hero;
    if (h.hp <= 0) return;
    x = clamp(x, 30, W - 30); y = clamp(y, 90, H - 60);
    this.releaseTarget(h);
    h.moveTo = { x, y }; h.cmd = true;
    this.moveMark = { x, y, t: 0.7 };
    this.sound('snap');
  }
  updateHero(dt: number) {
    const h = this.hero;
    if (h.beam) { h.beam.t -= dt; if (h.beam.t <= 0) h.beam = null; }
    if (h.hp <= 0) {
      if (h.fallT > 0) h.fallT -= dt;
      h.respawn -= dt;
      if (h.respawn <= 0) this.reviveHero();
      return;
    }
    if (h.hitFlash > 0) h.hitFlash -= dt;
    if (h.swing > 0) h.swing -= dt;
    if (h.skillCd > 0) h.skillCd -= dt;
    h.calm += dt;
    if (h.stun > 0) { h.stun -= dt; return; }
    if (h.cmd && h.moveTo) {
      const dx = h.moveTo.x - h.x, dy = h.moveTo.y - h.y, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > 4) {
        const sp = Math.min(155 * dt, dd);
        h.x += dx / dd * sp; h.y += dy / dd * sp; h.walk += dt * 11; h.moving = true; h.face = dx > 0 ? 1 : -1;
        if (Math.random() < dt * 10) this.addParticle(h.x - 6, h.y + 2, rnd(-20, 20), rnd(-30, -8), rnd(0.3, 0.5), rnd(2, 4), '#e8dcc0', 'smoke', -20);
        return;
      }
      h.moveTo = null; h.cmd = false;
    }
    let tgt = h.target;
    if (tgt && (tgt.dead || tgt.invuln > 0 || dist(h.x, h.y, tgt.x, tgt.y) > 150)) { this.releaseTarget(h); tgt = null; }
    if (!tgt) { const best = this.findMelee(h.x, h.y, 95); if (best) { this.engage(h, best); tgt = best; } }
    if (tgt) {
      if (this.meleeStep(h, tgt, dt, 140)) {
        h.atkCd -= dt;
        if (h.atkCd <= 0) {
          h.atkCd = 0.85; h.swing = 0.3;
          this.damageEnemy(tgt, h.dmg + h.level * 2, 'phys');
          this.sound('clang');
        }
      }
    } else {
      h.moving = false; h.walk += dt * 1.8;
      if (h.calm > 3) h.hp = Math.min(h.maxHp, h.hp + 10 * dt);
    }
  }
  skillAim() {
    const h = this.hero;
    let best: Enemy | null = null, bd = 1e9;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dd = dist(h.x, h.y, e.x, e.y);
      if (dd < 320 && dd < bd) { bd = dd; best = e; }
    }
    const ang = best ? Math.atan2(best.y - h.y, best.x - h.x) : (h.face > 0 ? 0 : Math.PI);
    const hits: Enemy[] = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (dist(h.x, h.y, e.x, e.y) > 280) continue;
      const a = Math.atan2(e.y - h.y, e.x - h.x);
      const da = ((a - ang + Math.PI * 3) % TAU) - Math.PI;
      if (Math.abs(da) < 0.62) hits.push(e);
    }
    return { ang, hits };
  }
  heroSkill() {
    const h = this.hero;
    if (h.hp <= 0 || h.skillCd > 0) return false;
    const { ang, hits } = this.skillAim();
    h.skillCd = this.mods.skillCd;
    h.beam = { ang, t: 0.55 };
    h.face = Math.cos(ang) > 0 ? 1 : -1;
    for (const e of hits) {
      this.damageEnemy(e, (42 + h.level * 16) * this.mods.skillDmg, 'magic');
      if (!e.dead) e.stun = this.mods.skillStun;
    }
    this.shake = 6;
    this.sound('beam');
    return true;
  }

  /* ---------- 塔（数值都经过科技加成） ---------- */
  towerStat(type: TowerType, idx: number) {
    const m = this.mods, st = { ...TDEF[type].lv[idx] };
    if (type === 'guard') { st.hp = Math.round(st.hp! * m.guardHp); }
    if (type === 'harpoon') { st.range = Math.round(st.range * m.harpRange); st.dmg = Math.round(st.dmg * m.harpDmg); }
    if (type === 'firework') { st.rad = Math.round(st.rad! * m.fwRad); }
    return st;
  }
  towerCost(type: TowerType) { return Math.round(TDEF[type].cost * (type === 'firework' ? this.mods.fwCost : 1)); }
  upCost(type: TowerType, level: number) { return Math.round(upgradeCost(type, level) * (type === 'firework' ? this.mods.fwCost : 1)); }
  buildTower(plot: Plot, type: TowerType) {
    const cost = this.towerCost(type);
    if (plot.tower || this.gold < cost) return false;
    this.gold -= cost;
    const st = this.towerStat(type, 0);
    const np = this.nearestPath(plot.x, plot.y);
    const t: Tower = {
      type, level: 1, cd: 0, ink: 0, aimAng: -Math.PI / 2, recoil: 0,
      range: st.range, dmg: st.dmg, rate: st.rate || 1, rad: st.rad || 0,
      invested: cost, rallyX: np.x, rallyY: np.y, x: plot.x, y: plot.y, plot
    };
    plot.tower = t;
    if (type === 'guard') {
      for (let i = 0; i < this.mods.guardCount; i++) this.guards.push(this.makeGuard(t, i));
      if (!this.hints.guard) { this.hints.guard = true; this.showHint('卫兵会拦住敌人', 6); }
    }
    this.puff(plot.x, plot.y - 20, 8, '#e0cfae');
    this.sound('hammer'); this.sound('upgrade');
    return true;
  }
  upgradeTower(plot: Plot) {
    const t = plot.tower;
    if (!t || t.level >= 3) return false;
    const cost = this.upCost(t.type, t.level);
    if (this.gold < cost) return false;
    this.gold -= cost; t.invested += cost; t.level++;
    const st = this.towerStat(t.type, t.level - 1);
    if (t.type === 'guard') {
      for (const g of this.guards) {
        if (g.plot === plot) { g.lvl = t.level; g.maxHp = st.hp!; g.hp = st.hp!; g.dmg = st.dmg; g.armor = st.armor!; g.regen = st.regen!; }
      }
    } else {
      t.dmg = st.dmg; t.rate = st.rate!; t.range = st.range; if (st.rad) t.rad = st.rad;
    }
    this.puff(plot.x, plot.y - 30, 8, '#ffe066');
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * TAU;
      this.addParticle(plot.x, plot.y - 24, Math.cos(a) * rnd(30, 90), Math.sin(a) * rnd(30, 90) - 50, rnd(0.4, 0.8), rnd(2, 4), '#ffe066', 'spark', -40);
    }
    this.sound('upgrade');
    return true;
  }
  sellTower(plot: Plot) {
    const t = plot.tower;
    if (!t) return;
    this.gold += Math.floor(t.invested * this.mods.sell);
    this.goldBounce = 1;
    if (t.type === 'guard') {
      for (let i = this.guards.length - 1; i >= 0; i--) {
        if (this.guards[i].plot === plot) { this.releaseTarget(this.guards[i]); this.guards.splice(i, 1); }
      }
    }
    this.puff(plot.x, plot.y - 20, 10, '#e0d0b0');
    plot.tower = null;
    this.sound('coin'); this.sound('hammer');
  }
  setRally(plot: Plot, x: number, y: number) {
    const t = plot.tower;
    if (!t || t.type !== 'guard') return false;
    if (dist(x, y, plot.x, plot.y) > this.towerStat('guard', t.level - 1).range) return false;
    const np = this.nearestPath(x, y);
    t.rallyX = np.x; t.rallyY = np.y;
    for (const g of this.guards) if (g.plot === plot) this.releaseTarget(g);
    this.puff(np.x, np.y, 6, '#e0cfae');
    this.moveMark = { x: np.x, y: np.y, t: 0.7 };
    this.sound('hammer');
    return true;
  }
  findTarget(t: Tower) {
    let best: Enemy | null = null, bd = -1;
    for (const e of this.enemies) {
      if (e.dead || e.invuln > 0) continue;
      if (t.type === 'firework' && e.flying) continue;
      if (dist(t.x, t.y, e.x, e.y) > t.range) continue;
      const prog = e.d / this.paths[e.path].total;
      if (prog > bd) { bd = prog; best = e; }
    }
    return best;
  }
  fireTower(t: Tower, target: Enemy) {
    if (t.type === 'harpoon') {
      const sy = t.y - 72;
      const ang = Math.atan2(target.y - target.airY - sy, target.x - t.x);
      this.projectiles.push({ kind: 'harpoon', x: t.x, y: sy, ang, speed: 620, dmg: t.dmg, target, life: 1.6, x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 0, rad: 0 });
      t.recoil = 0.16;
      this.sound('bow');
    } else if (t.type === 'firework') {
      const d = dist(t.x, t.y - 48, target.x, target.y);
      this.projectiles.push({ kind: 'shell', x: t.x, y: t.y - 48, x0: t.x, y0: t.y - 48, x1: target.x, y1: target.y, t: 0, dur: clamp(d / 430, 0.35, 0.9), dmg: t.dmg, rad: t.rad, ang: 0, speed: 0, target: null, life: 0 });
      t.recoil = 0.24;
      this.shake = Math.max(this.shake, 2.2);
      this.sound('cannon');
    }
  }
  updateTowers(dt: number) {
    for (const p of this.plots) {
      const t = p.tower;
      if (!t) continue;
      if (t.ink > 0) t.ink -= dt;
      if (t.recoil > 0) t.recoil -= dt;
      if (t.type === 'guard') continue;
      const tg = this.findTarget(t);
      if (tg) t.aimAng = Math.atan2(tg.y - tg.airY - 20 - (t.y - 72), tg.x - t.x);
      t.cd -= dt;
      if (t.cd <= 0) {
        if (tg) { this.fireTower(t, tg); t.cd = t.rate * (t.ink > 0 ? 2 : 1); }
        else t.cd = 0.08;
      }
    }
  }
  updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.kind === 'harpoon') {
        p.life -= dt;
        if (p.target && !p.target.dead) {
          const want = Math.atan2(p.target.y - p.target.airY - p.y, p.target.x - p.x);
          const da = ((want - p.ang + Math.PI * 3) % TAU) - Math.PI;
          p.ang += clamp(da, -9 * dt, 9 * dt);
        }
        p.x += Math.cos(p.ang) * p.speed * dt;
        p.y += Math.sin(p.ang) * p.speed * dt;
        let hit = false;
        if (p.target && !p.target.dead && dist(p.x, p.y, p.target.x, p.target.y - p.target.airY) < p.target.r + 12) hit = true;
        if (!hit) {
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (dist(p.x, p.y, e.x, e.y - e.airY) < e.r + 10) { p.target = e; hit = true; break; }
          }
        }
        if (hit || p.life <= 0) {
          if (p.target && !p.target.dead && hit) {
            const crit = this.mods.harpCrit > 0 && Math.random() < this.mods.harpCrit;
            this.damageEnemy(p.target, p.dmg * (crit ? 2.5 : 1), 'phys', crit);
            this.sparks(p.x, p.y, crit ? 12 : 5, crit ? '#ffb347' : '#ffe9a8');
          }
          this.projectiles.splice(i, 1);
        }
      } else {
        p.t += dt;
        const k = clamp(p.t / p.dur, 0, 1);
        p.x = p.x0 + (p.x1 - p.x0) * k;
        p.y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 110;
        if (Math.random() < 0.7) this.addParticle(p.x, p.y, rnd(-14, 14), rnd(-10, 10), rnd(0.2, 0.4), rnd(1.5, 3), '#ffd06e', 'spark', -20);
        if (k >= 1) { this.explode(p.x, p.y, p.dmg, p.rad); this.projectiles.splice(i, 1); }
      }
    }
  }
  explode(x: number, y: number, dmg: number, rad: number) {
    for (const e of this.enemies) {
      if (e.dead || e.flying) continue;
      const d = dist(x, y, e.x, e.y);
      if (d < rad + e.r) this.damageEnemy(e, dmg * clamp(1 - (d / (rad + e.r)) * 0.5, 0.5, 1), 'magic');
    }
    const cols = ['#ffd45c', '#ff8fb1', '#8fe0ff', '#b7ff9c', '#ffa94d'];
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * TAU, s = rnd(50, 220);
      this.addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.35, 0.75), rnd(2, 5), cols[i % cols.length], 'spark', 180);
    }
    for (let i = 0; i < 8; i++) this.addParticle(x, y, rnd(-40, 40), rnd(-70, -10), rnd(0.4, 0.8), rnd(6, 12), 'rgba(255,220,150,0.8)', 'smoke', -20);
    this.addParticle(x, y, 0, 0, 0.35, rad, '#fff3c0', 'ring', 0);
    if (this.booms.length < 12) this.booms.push({ x, y, rad, t: 0 });
    if (this.mods.fwBurn && this.burns.length < 10) this.burns.push({ x, y, rad: rad * 0.85, t: 3, tick: 0 });
    this.shake = Math.max(this.shake, 4);
    this.sound('crackle');
  }

  /* ---------- 海鸥 ---------- */
  castGull(x: number, y: number) {
    if (this.gullCd > 0) return false;
    this.gull = { x, y, t: 0, dur: 1.6, tickAcc: 0 };
    this.gullCd = this.mods.gullCd;
    this.sound('gull');
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * TAU;
      this.birds.push({ x: x + Math.cos(ang) * rnd(240, 380), y: y + Math.sin(ang) * rnd(180, 300) - 80, tx: x + rnd(-58, 58), ty: y + rnd(-40, 40), t: rnd(0, 0.25), dive: rnd(0.42, 0.62), life: 2.4, flap: Math.random() * TAU });
    }
    return true;
  }
  updateGull(dt: number) {
    const g = this.gull;
    if (g) {
      g.t += dt; g.tickAcc += dt;
      while (g.tickAcc >= 0.15) {
        g.tickAcc -= 0.15;
        for (const e of this.enemies) if (!e.dead && dist(g.x, g.y, e.x, e.y) < GULL_R) this.damageEnemy(e, 11 * this.mods.gullDmg, 'phys');
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * TAU;
          this.addParticle(g.x + rnd(-50, 50), g.y + rnd(-30, 30), Math.cos(a) * rnd(20, 90), Math.sin(a) * rnd(20, 90) - 20, rnd(0.5, 1.0), rnd(2, 4), '#ffffff', 'feather', 30);
        }
      }
      if (g.t > g.dur) this.gull = null;
    }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.t += dt; b.flap += dt * 16;
      if (b.t > b.life) this.birds.splice(i, 1);
    }
    if (this.gullCd > 0) this.gullCd -= dt;
  }

  /* ---------- 主循环 ---------- */
  updateBurns(dt: number) {
    for (let i = this.burns.length - 1; i >= 0; i--) {
      const b = this.burns[i];
      b.t -= dt; b.tick += dt;
      if (Math.random() < dt * 14) this.addParticle(b.x + rnd(-b.rad, b.rad) * 0.7, b.y + rnd(-b.rad, b.rad) * 0.35, rnd(-6, 6), rnd(-50, -25), rnd(0.35, 0.7), rnd(1.5, 3), Math.random() < 0.5 ? '#ffb347' : '#ff7a3c', 'dot', -20);
      while (b.tick >= 0.5) {
        b.tick -= 0.5;
        for (const e of this.enemies) if (!e.dead && !e.flying && dist(b.x, b.y, e.x, e.y) < b.rad + e.r * 0.5) this.damageEnemy(e, 6, 'magic');
      }
      if (b.t <= 0) this.burns.splice(i, 1);
    }
  }
  updateEffects(dt: number) {
    for (let i = this.booms.length - 1; i >= 0; i--) { this.booms[i].t += dt; if (this.booms[i].t > 0.75) this.booms.splice(i, 1); }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= 0.985; p.rot += p.vr * dt;
    }
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.life -= dt; n.y += n.vy * dt; n.vy += 140 * dt;
      if (n.life <= 0) this.numbers.splice(i, 1);
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.t += dt;
      if (c.t > c.dur) { this.coins.splice(i, 1); this.goldBounce = 1; if (this.coins.length % 2 === 0) this.sound('coin'); }
    }
  }
  step(dt: number) {
    if (this.state !== 'playing') return;
    this.simT += dt;
    if (this.goldBounce > 0) this.goldBounce = Math.max(0, this.goldBounce - dt * 3.2);
    if (this.lifeShake > 0) this.lifeShake = Math.max(0, this.lifeShake - dt * 2.4);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.zoomPulse > 0) this.zoomPulse = Math.max(0, this.zoomPulse - dt * 1.5);
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) { this.hintText = null; const n = this.hintQ.shift(); if (n) this.showHint(n[0], n[1]); }
    }
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
    if (this.enemyCard) { this.enemyCard.t += dt; if (this.enemyCard.t > this.enemyCard.dur) this.enemyCard = null; }
    if (this.toast) { this.toast.t -= dt; if (this.toast.t <= 0) this.toast = null; }
    if (this.moveMark) { this.moveMark.t -= dt; if (this.moveMark.t <= 0) this.moveMark = null; }
    if (this.glow) { this.glow.t -= dt; if (this.glow.t <= 0) this.glow = null; }
    if (this.phase === 'wave' && !this.hintText) {
      const h = this.hero;
      if (!this.hints.skill && h.hp > 0 && h.skillCd <= 0 && this.enemies.some(e => !e.dead && dist(e.x, e.y, h.x, h.y) < 260)) {
        this.hints.skill = true;
        this.showHint('敌人来了！点下面的「灯光」照它们', 6);
        this.glow = { id: 'skill', t: 6 };
      } else if (!this.hints.gull && this.hints.skill && this.gullCd <= 0 && this.enemies.filter(e => !e.dead).length >= 5) {
        this.hints.gull = true;
        this.showHint('敌人太多？点右下角「海鸥」帮忙', 6);
        this.glow = { id: 'gull', t: 6 };
      }
    }
    if (this.phase === 'prep') {
      this.prepT -= dt;
      if (this.prepT <= 0) { this.prepT = 0; this.startWave(); }
    } else {
      this.waveT += dt;
      let guard = 0;
      while (this.spawnQueue.length && this.spawnQueue[0].t <= this.waveT && guard < 6) {
        const s = this.spawnQueue.shift()!;
        this.spawnEnemy(s.type, s.path);
        guard++;
      }
    }
    this.updateEnemies(dt);
    this.updateGuards(dt);
    this.updateHero(dt);
    this.updateTowers(dt);
    this.updateProjectiles(dt);
    this.updateGull(dt);
    this.updateBurns(dt);
    this.updateEffects(dt);
    if (this.state === 'playing' && this.phase === 'wave' && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      if (this.wave >= this.level.waves.length) this.victory();
      else { this.phase = 'prep'; this.prepT = PREP_TIME; }
    }
  }
  victory() {
    this.state = 'victory';
    this.stars = this.livesLost === 0 ? 3 : (this.livesLost <= 5 ? 2 : 1);
    this.sound('win');
  }
  defeat() {
    this.state = 'defeat';
    this.sound('lose');
  }
}
