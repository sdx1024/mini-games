// @ts-nocheck
import { W, H, Game } from '../sim/game';
import {
  ell, OL, setSeed, srnd, srange, drawTree, drawPine, drawBush, drawRock, drawFlowers, drawFence, drawHouse,
  drawJetty, drawLighthouseStatic, drawPlotStatic
} from './draw';

const GREENS = ['#5b8a37', '#76a84a', '#86b852', '#4f7d31', '#93c35d'];

function polyline(c, pts) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
}

export function buildTerrain(game: Game, res: number): HTMLCanvasElement {
  const L = game.level, T = L.terrain;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * res);
  cv.height = Math.round(H * res);
  const c = cv.getContext('2d');
  c.scale(res, res);
  setSeed(T.seed);

  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7aa84c'); g.addColorStop(0.5, '#6c9c44'); g.addColorStop(1, '#5c8c3c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = srange(-30, W + 30), y = srange(-30, H + 30), r = srange(30, 110);
    c.fillStyle = srnd() < 0.5 ? 'rgba(255,240,170,0.05)' : 'rgba(20,50,10,0.07)';
    ell(c, x, y, r, r * 0.62); c.fill();
  }
  c.lineCap = 'round';
  for (let gi = 0; gi < GREENS.length; gi++) {
    c.strokeStyle = GREENS[gi]; c.lineWidth = gi === 4 ? 0.9 : 1.1;
    c.beginPath();
    for (let i = 0; i < 9000; i++) {
      const x = srange(0, W), y = srange(0, H), l = srange(2.5, 6), a = -Math.PI / 2 + srange(-0.5, 0.5);
      c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    c.stroke();
  }

  // 沙滩
  c.lineJoin = 'round';
  polyline(c, T.shore); c.strokeStyle = '#d9c48f'; c.lineWidth = 62; c.stroke();
  polyline(c, T.shore); c.strokeStyle = '#e8d6a6'; c.lineWidth = 42; c.stroke();
  c.fillStyle = 'rgba(160,130,80,0.35)';
  for (let i = 0; i < 260; i++) {
    const p = T.shore[(srnd() * T.shore.length) | 0];
    ell(c, p[0] + srange(-24, 24), p[1] + srange(-24, 24), srange(0.8, 1.8), srange(0.6, 1.2)); c.fill();
  }
  // 海
  const seaPoly = () => polyline(c, T.sea);
  let sx = 0, sy = 0; T.sea.forEach(p => { sx += p[0]; sy += p[1]; }); sx /= T.sea.length; sy /= T.sea.length;
  let shx = 0, shy = 0; T.shore.forEach(p => { shx += p[0]; shy += p[1]; }); shx /= T.shore.length; shy /= T.shore.length;
  seaPoly(); c.closePath();
  const sg = c.createLinearGradient(shx, shy, sx + (sx - shx), sy + (sy - shy));
  sg.addColorStop(0, '#3c9cbf'); sg.addColorStop(0.45, '#28779f'); sg.addColorStop(1, '#174d6e');
  c.fillStyle = sg; c.fill();
  c.save();
  seaPoly(); c.closePath(); c.clip();
  polyline(c, T.shore); c.strokeStyle = 'rgba(205,190,140,0.45)'; c.lineWidth = 26; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 7;
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    const yy = 300 + i * 46;
    for (let x = -40; x <= W + 40; x += 24) {
      const y = yy + Math.sin(x * 0.021 + i * 1.7) * 9;
      if (x === -40) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.fillStyle = 'rgba(10,40,60,0.25)';
  for (let i = 0; i < 60; i++) { ell(c, srange(-20, W + 20), srange(300, H + 20), srange(20, 60), srange(4, 10)); c.fill(); }
  c.restore();
  T.jetties.forEach(j => drawJetty(c, j[0], j[1], j[2]));
  const starts = L.paths.map(p => p[0]);
  for (let i = 0; i < 9; i++) {
    const p = T.shore[(srange(0.05, 0.95) * T.shore.length) | 0];
    if (starts.some(s => Math.hypot(p[0] - s[0], p[1] - s[1]) < 80)) continue;
    drawRock(c, p[0] + srange(-6, 10), p[1] + srange(-4, 4), srange(0.5, 0.9));
  }

  // 道路：所有路径先画外圈再画内圈，交汇处更自然
  const road = (lw, col) => {
    for (const P of game.paths) {
      c.beginPath();
      P.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    }
  };
  road(80, 'rgba(30,40,10,0.18)');
  road(66, '#7c5d36');
  road(60, '#a9834f');
  road(50, '#c29c66');
  road(22, 'rgba(255,240,200,0.10)');
  for (const P of game.paths) {
    for (const off of [-11, 11]) {
      c.beginPath();
      P.pts.forEach((p, i) => {
        const q = P.pts[Math.min(i + 1, P.pts.length - 1)], r = P.pts[Math.max(i - 1, 0)];
        const a = Math.atan2(q.y - r.y, q.x - r.x) + Math.PI / 2;
        const x = p.x + Math.cos(a) * off, y = p.y + Math.sin(a) * off;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      });
      c.strokeStyle = 'rgba(110,80,40,0.22)'; c.lineWidth = 5; c.stroke();
    }
    for (let i = 0; i < 700 * P.total / 1460; i++) {
      const p = P.at(srange(0, P.total));
      const nx = Math.cos(p.ang + Math.PI / 2), ny = Math.sin(p.ang + Math.PI / 2);
      const off = srange(-25, 25), x = p.x + nx * off, y = p.y + ny * off, r = srange(0.9, 3);
      c.fillStyle = 'rgba(60,40,20,0.35)'; ell(c, x + 0.8, y + 0.9, r, r * 0.7); c.fill();
      c.fillStyle = srnd() < 0.5 ? '#a88d6a' : '#d8c3a0'; ell(c, x, y, r, r * 0.7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.25); c.fill();
    }
    c.lineWidth = 1.2;
    for (let gi = 0; gi < GREENS.length; gi++) {
      c.strokeStyle = GREENS[gi];
      c.beginPath();
      for (let i = 0; i < 500 * P.total / 1460; i++) {
        const p = P.at(srange(0, P.total));
        const side = srnd() < 0.5 ? -1 : 1;
        const nx = Math.cos(p.ang + Math.PI / 2) * side, ny = Math.sin(p.ang + Math.PI / 2) * side;
        const o = srange(27, 33), x = p.x + nx * o, y = p.y + ny * o;
        if (game.nearAnyPath(x, y, 25)) continue;
        const l = srange(3, 7), a = Math.atan2(-ny, -nx) + srange(-0.7, 0.7);
        c.moveTo(x - nx * 3, y - ny * 3); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      c.stroke();
    }
  }

  // 装饰物
  const [lx, ly] = T.lighthouse;
  const avoid = (x, y, r) => game.nearAnyPath(x, y, 70 + r) || game.inSea(x, y - 10) || game.inSea(x, y + 26) ||
    Math.hypot(x - lx, y - (ly - 50)) < 115 ||
    L.plots.some(p => Math.hypot(x - p[0], y - p[1]) < 66 + r) ||
    T.houses.some(h => Math.hypot(x - h[0], y - h[1] + 30) < 80) ||
    T.clear.some(q => Math.hypot(x - q[0], y - q[1]) < q[2]) ||
    L.flags.some(f => Math.hypot(x - f[0], y - f[1] + 30) < 70);
  const trees = [], bushes = [], rocks = [], flowers = [];
  for (let i = 0; i < 600 && trees.length < 20; i++) {
    const x = srange(30, W - 30), y = srange(70, H - 110);
    if (avoid(x, y, 6) || trees.some(t => Math.hypot(t.x - x, t.y - y) < 74)) continue;
    trees.push({ x, y, s: srange(0.85, 1.2), pine: srnd() < T.pines });
  }
  for (let i = 0; i < 600 && bushes.length < 26; i++) {
    const x = srange(30, W - 30), y = srange(70, H - 110);
    if (avoid(x, y, 0) || bushes.some(t => Math.hypot(t.x - x, t.y - y) < 50) || trees.some(t => Math.hypot(t.x - x, t.y - y) < 40)) continue;
    bushes.push({ x, y, s: srange(0.7, 1.1) });
  }
  for (let i = 0; i < 400 && rocks.length < 14; i++) {
    const x = srange(30, W - 30), y = srange(70, H - 100);
    if (avoid(x, y, 0) || rocks.some(t => Math.hypot(t.x - x, t.y - y) < 54)) continue;
    rocks.push({ x, y, s: srange(0.6, 1.05) });
  }
  for (let i = 0; i < 500 && flowers.length < 50; i++) {
    const x = srange(20, W - 20), y = srange(40, H - 90);
    if (game.nearAnyPath(x, y, 44) || game.inSea(x, y + 30) || L.plots.some(p => Math.hypot(x - p[0], y - p[1]) < 50)) continue;
    flowers.push({ x, y });
  }
  flowers.forEach(f => drawFlowers(c, f.x, f.y));
  L.plots.forEach(p => drawPlotStatic(c, p[0], p[1]));
  const items = [];
  rocks.forEach(r => items.push({ y: r.y, f: () => drawRock(c, r.x, r.y, r.s) }));
  bushes.forEach(b => items.push({ y: b.y, f: () => drawBush(c, b.x, b.y, b.s) }));
  trees.forEach(t => items.push({ y: t.y, f: () => (t.pine ? drawPine(c, t.x, t.y, t.s) : drawTree(c, t.x, t.y, t.s)) }));
  T.houses.forEach(h => items.push({ y: h[1], f: () => drawHouse(c, h[0], h[1], h[2]) }));
  T.fences.forEach(f => items.push({ y: f[1], f: () => drawFence(c, f[0], f[1], f[2]) }));
  items.push({ y: ly, f: () => { c.save(); c.translate(lx - 300, ly - 292); drawLighthouseStatic(c); c.restore(); } });
  items.sort((a, b) => a.y - b.y);
  items.forEach(it => it.f());

  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.32, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,25,20,0.38)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
  return cv;
}

export function buildBackdrop(terrain: HTMLCanvasElement) {
  const cv = document.createElement('canvas');
  cv.width = 135; cv.height = 240;
  const b = cv.getContext('2d');
  b.drawImage(terrain, 0, 0, cv.width, cv.height);
  const w = cv.width, h = cv.height;
  const img = b.getImageData(0, 0, w, h), d = img.data, tmp = new Float32Array(d.length);
  const R = 5;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
      let a = 0, n = 0;
      for (let i = -R; i <= R; i++) { const xx = x + i; if (xx >= 0 && xx < w) { a += d[(y * w + xx) * 4 + k]; n++; } }
      tmp[(y * w + x) * 4 + k] = a / n;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
      let a = 0, n = 0;
      for (let i = -R; i <= R; i++) { const yy = y + i; if (yy >= 0 && yy < h) { a += tmp[(yy * w + x) * 4 + k]; n++; } }
      d[(y * w + x) * 4 + k] = a / n;
    }
  }
  b.putImageData(img, 0, 0);
  return cv;
}
