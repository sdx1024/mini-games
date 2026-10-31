// @ts-nocheck
import { W, H, Game } from '../sim/game';
import {
  ell, setSeed, srnd, srange, drawRock, drawFence, drawHouse, drawJetty, drawLighthouseStatic, drawPlotStatic, setOutline
} from './draw';

/* 地图背景：参考塔防游戏常见的构图——远离道路处是成片森林，道路两侧留出空地；
   地面颜色偏沉稳，有大块明暗和干湿变化；背景物体只用细而浅的描边 */

function polyline(c, pts) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
}
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function makeNoise(seed) {
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 0.013) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y, oct = 3) => { let s = 0, amp = 1, tot = 0, f = 1; for (let i = 0; i < oct; i++) { s += n(x * f, y * f) * amp; tot += amp; amp *= 0.5; f *= 2; } return s / tot; };
}

const GRASS_DEEP = hexRgb('#3d5a2a'), GRASS_DARK = hexRgb('#4c6b31'), GRASS_MID = hexRgb('#617f3a'), GRASS_LIGHT = hexRgb('#7d9346'), GRASS_DRY = hexRgb('#8f8a52');


const leafCols = (tone) => ({
  base: mixRgb(hexRgb('#263f1d'), hexRgb('#3a5726'), tone),
  mid: mixRgb(hexRgb('#365a26'), hexRgb('#55782f'), tone),
  hi: mixRgb(hexRgb('#4f7a33'), hexRgb('#7c9a43'), tone)
});
/* 一团树冠：没有粗黑描边，靠深浅三层颜色和高光表现体积 */
export function drawCanopy(c, x, y, r, tone) {
  const C = leafCols(tone);
  c.fillStyle = rgb(C.base); ell(c, x, y, r, r * 0.92); c.fill();
  c.strokeStyle = 'rgba(18,30,12,0.55)'; c.lineWidth = Math.max(0.6, r / 18); c.stroke();
  c.fillStyle = rgb(C.mid); ell(c, x - r * 0.14, y - r * 0.2, r * 0.78, r * 0.7); c.fill();
  c.fillStyle = rgb(C.hi, 0.85);
  for (let i = 0; i < 4; i++) { const a = srange(3.5, 5.1), d = r * srange(0.25, 0.6); ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, r * srange(0.16, 0.28), r * srange(0.12, 0.2)); c.fill(); }
  c.fillStyle = rgb(C.base, 0.6);
  for (let i = 0; i < 3; i++) { const a = srange(0.2, 1.6), d = r * srange(0.35, 0.7); ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.18, r * 0.14); c.fill(); }
}
export function drawPineTop(c, x, y, r, tone) {
  const C = leafCols(tone * 0.6);
  for (let i = 0; i < 3; i++) {
    const w = r * (1 - i * 0.24), yb = y + r * 0.5 - i * r * 0.55;
    c.beginPath(); c.moveTo(x - w, yb); c.quadraticCurveTo(x - w * 0.3, yb - r * 0.4, x, yb - r * 0.95); c.quadraticCurveTo(x + w * 0.3, yb - r * 0.4, x + w, yb); c.closePath();
    c.fillStyle = rgb(i ? C.mid : C.base); c.fill();
    c.strokeStyle = 'rgba(18,30,12,0.55)'; c.lineWidth = Math.max(0.6, r / 18); c.stroke();
    c.fillStyle = rgb(C.hi, 0.5); ell(c, x - w * 0.35, yb - r * 0.3, w * 0.25, r * 0.12, -0.4); c.fill();
  }
}
/* 手绘感草地：多层噪声混合几种草色，返回一张低分辨率画布，用时放大绘制 */
export function paintGrass(noise, gw, gh, Wd, Hd) {
  const gcv = document.createElement('canvas'); gcv.width = gw; gcv.height = gh;
  const gctx = gcv.getContext('2d');
  const img = gctx.createImageData(gw, gh), dd = img.data;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const wx = x * Wd / gw, wy = y * Hd / gh;
    const n1 = noise(wx / 210, wy / 210, 3), n2 = noise(wx / 55 + 40, wy / 55 + 40, 2), n3 = noise(wx / 150 + 90, wy / 150 + 90, 2);
    const t = n1 * 0.75 + n2 * 0.25;
    let col = mixRgb(GRASS_DEEP, GRASS_DARK, smooth(0.25, 0.42, t));
    col = mixRgb(col, GRASS_MID, smooth(0.42, 0.56, t));
    col = mixRgb(col, GRASS_LIGHT, smooth(0.6, 0.78, t) * 0.6);
    col = mixRgb(col, GRASS_DRY, smooth(0.62, 0.8, n3) * 0.55);
    const light = 1.07 - 0.16 * (wx / Wd * 0.35 + wy / Hd * 0.65);
    const j = (Math.random() - 0.5) * 6;
    const i4 = (y * gw + x) * 4;
    dd[i4] = col[0] * light + j; dd[i4 + 1] = col[1] * light + j; dd[i4 + 2] = col[2] * light + j; dd[i4 + 3] = 255;
  }
  gctx.putImageData(img, 0, 0);
  return gcv;
}

export function buildTerrain(game: Game, res: number): HTMLCanvasElement {
  const L = game.level, T = L.terrain;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * res);
  cv.height = Math.round(H * res);
  const c = cv.getContext('2d');
  c.scale(res, res);
  setSeed(T.seed);
  const noise = makeNoise(T.seed % 9973);

  /* ---------- 到道路、石台等的“空地距离”，决定哪里长森林 ---------- */
  const [lx, ly] = T.lighthouse;
  const pathDist = (x, y) => { let b = 1e9; for (const P of game.paths) for (let i = 0; i < P.pts.length; i += 2) { const q = P.pts[i]; const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
  const shoreDist = (x, y) => { let b = 1e9; for (const p of T.shore) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
  const clearance = (x, y) => {
    let d = pathDist(x, y) - 36;
    for (const p of L.plots) d = Math.min(d, Math.hypot(x - p[0], y - p[1]) - 50);
    for (const f of L.flags) d = Math.min(d, Math.hypot(x - f[0], y - f[1] + 40) - 60);
    for (const q of T.clear) d = Math.min(d, Math.hypot(x - q[0], y - q[1]) - q[2] * 0.6);
    for (const h of T.houses) d = Math.min(d, Math.hypot(x - h[0], y - h[1] + 30) - 70 * h[2]);
    d = Math.min(d, Math.hypot(x - lx, (y - (ly - 60)) * 0.8) - 110);
    d = Math.min(d, Math.hypot(x - L.heroStart[0], y - L.heroStart[1]) - 50);
    if (game.inSea(x, y)) d = -1;
    else d = Math.min(d, shoreDist(x, y) - 40);
    return d;
  };

  /* ---------- 地面：逐像素混合几种草色，再整体模糊一点，形成手绘的大色块 ---------- */
  const gcv = paintGrass(noise, 360, 640, W, H);
  c.imageSmoothingEnabled = true;
  c.drawImage(gcv, 0, 0, W, H);

  // 草叶细节：数量少、颜色接近底色，只做质感，不抢眼
  c.lineCap = 'round';
  const tuftCols = ['rgba(40,62,26,0.45)', 'rgba(96,124,58,0.45)', 'rgba(120,138,70,0.35)', 'rgba(52,78,32,0.4)'];
  for (let gi = 0; gi < tuftCols.length; gi++) {
    c.strokeStyle = tuftCols[gi]; c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 260; i++) {
      const cx = srange(0, W), cy = srange(0, H);
      for (let k = 0; k < 6; k++) {
        const x = cx + srange(-7, 7), y = cy + srange(-4, 4), l = srange(3, 6), a = -Math.PI / 2 + srange(-0.6, 0.6);
        c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
    }
    c.stroke();
  }
  // 零星的裸土斑
  for (let i = 0; i < 26; i++) {
    const x = srange(20, W - 20), y = srange(60, H - 60);
    if (clearance(x, y) < 10 || clearance(x, y) > 90) continue;
    const r = srange(10, 24);
    c.fillStyle = 'rgba(120,98,62,0.22)'; ell(c, x, y, r, r * 0.55, srange(-0.4, 0.4)); c.fill();
    c.fillStyle = 'rgba(150,126,84,0.18)'; ell(c, x - 3, y - 2, r * 0.6, r * 0.32); c.fill();
  }

  /* ---------- 沙滩和海：边缘不规则，浅水到深水有过渡 ---------- */
  const sand = document.createElement('canvas'); sand.width = W; sand.height = H;
  const sc = sand.getContext('2d');
  const stampShore = (r0, amp, col) => {
    sc.fillStyle = col;
    for (let i = 0; i < T.shore.length - 1; i++) {
      const [x0, y0] = T.shore[i], [x1, y1] = T.shore[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
      for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; const r = r0 + (noise(x / 40, y / 40, 2) - 0.5) * amp; ell(sc, x, y, r, r); sc.fill(); }
    }
  };
  stampShore(38, 26, '#b9a476');
  stampShore(30, 22, '#cbb88a');
  c.drawImage(sand, 0, 0);
  c.fillStyle = 'rgba(110,90,60,0.25)';
  for (let i = 0; i < 260; i++) { const p = T.shore[(srnd() * T.shore.length) | 0]; ell(c, p[0] + srange(-28, 28), p[1] + srange(-28, 28), srange(0.6, 1.5), srange(0.5, 1)); c.fill(); }
  let sx = 0, sy = 0; T.sea.forEach(p => { sx += p[0]; sy += p[1]; }); sx /= T.sea.length; sy /= T.sea.length;
  let shx = 0, shy = 0; T.shore.forEach(p => { shx += p[0]; shy += p[1]; }); shx /= T.shore.length; shy /= T.shore.length;
  polyline(c, T.sea); c.closePath();
  const sg = c.createLinearGradient(shx, shy, sx + (sx - shx) * 1.4, sy + (sy - shy) * 1.4);
  sg.addColorStop(0, '#3f7f8c'); sg.addColorStop(0.35, '#2b6178'); sg.addColorStop(1, '#173e57');
  c.fillStyle = sg; c.fill();
  c.save();
  polyline(c, T.sea); c.closePath(); c.clip();
  polyline(c, T.shore); c.strokeStyle = 'rgba(150,170,140,0.35)'; c.lineWidth = 40; c.lineJoin = 'round'; c.stroke();
  polyline(c, T.shore); c.strokeStyle = 'rgba(190,190,150,0.35)'; c.lineWidth = 16; c.stroke();
  for (let i = 0; i < 70; i++) {
    const x = srange(-20, W + 20), y = srange(250, H + 20);
    if (!game.inSea(x, y)) continue;
    c.fillStyle = srnd() < 0.5 ? 'rgba(10,35,55,0.22)' : 'rgba(120,170,180,0.10)';
    ell(c, x, y, srange(25, 70), srange(5, 12)); c.fill();
  }
  c.strokeStyle = 'rgba(200,225,230,0.10)'; c.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = srange(-20, W), y = srange(250, H);
    if (!game.inSea(x, y)) continue;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 28, y); c.stroke();
  }
  c.restore();
  setOutline('rgba(28,34,26,0.75)', 0.75);
  T.jetties.forEach(j => drawJetty(c, j[0], j[1], j[2]));

  /* ---------- 道路：盖章式画出不规则的边缘，再加车辙和泥土斑 ---------- */
  const road = document.createElement('canvas'); road.width = W * 2; road.height = H * 2;
  const rc = road.getContext('2d'); rc.scale(2, 2);
  const stampRoad = (extra, col, amp) => {
    rc.fillStyle = col;
    game.paths.forEach((P, pi) => {
      for (let d = 0; d < P.total; d += 2.5) {
        const p = P.at(d);
        const w = 27 + extra + (noise(d / 70 + pi * 13, pi * 7.3, 2) - 0.5) * amp;
        ell(rc, p.x, p.y, w, w); rc.fill();
      }
    });
  };
  stampRoad(6, '#55432a', 12);
  stampRoad(2, '#7b6141', 12);
  stampRoad(-1, '#94784f', 10);
  stampRoad(-12, '#a68a5d', 14);
  rc.save();
  rc.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) {
    const P = game.paths[(srnd() * game.paths.length) | 0], p = P.at(srange(0, P.total));
    rc.fillStyle = srnd() < 0.55 ? 'rgba(70,52,30,0.12)' : 'rgba(190,165,120,0.10)';
    ell(rc, p.x + srange(-26, 26), p.y + srange(-26, 26), srange(4, 14), srange(2, 7), srange(0, 3)); rc.fill();
  }
  game.paths.forEach((P, pi) => {
    for (const off of [-10, 10]) {
      rc.beginPath();
      for (let d = 0; d < P.total; d += 4) {
        const p = P.at(d), a = p.ang + Math.PI / 2, o = off + (noise(d / 40, off + pi * 5, 2) - 0.5) * 5;
        const x = p.x + Math.cos(a) * o, y = p.y + Math.sin(a) * o;
        if (!d) rc.moveTo(x, y); else rc.lineTo(x, y);
      }
      rc.strokeStyle = 'rgba(70,52,30,0.22)'; rc.lineWidth = 4; rc.lineJoin = 'round'; rc.stroke();
      rc.strokeStyle = 'rgba(200,178,130,0.10)'; rc.lineWidth = 1.5; rc.translate(0.8, 1.6); rc.stroke(); rc.translate(-0.8, -1.6);
    }
  });
  for (let i = 0; i < 380; i++) {
    const P = game.paths[(srnd() * game.paths.length) | 0], p = P.at(srange(0, P.total));
    const x = p.x + srange(-22, 22), y = p.y + srange(-22, 22), r = srange(0.8, 2.2);
    rc.fillStyle = 'rgba(50,38,22,0.35)'; ell(rc, x + 0.6, y + 0.7, r, r * 0.7); rc.fill();
    rc.fillStyle = srnd() < 0.5 ? '#8d7a5e' : '#b3a07e'; ell(rc, x, y, r, r * 0.7); rc.fill();
  }
  rc.restore();
  c.drawImage(road, 0, 0, W, H);
  // 路边杂草压在路沿上，边缘更自然
  c.lineWidth = 1.2;
  for (const col of ['rgba(52,78,32,0.7)', 'rgba(78,104,46,0.7)', 'rgba(96,120,56,0.6)']) {
    c.strokeStyle = col; c.beginPath();
    for (const P of game.paths) for (let i = 0; i < 160 * P.total / 1460; i++) {
      const p = P.at(srange(0, P.total)), side = srnd() < 0.5 ? -1 : 1;
      const nx = Math.cos(p.ang + Math.PI / 2) * side, ny = Math.sin(p.ang + Math.PI / 2) * side;
      const o = srange(28, 34), x = p.x + nx * o, y = p.y + ny * o;
      if (game.nearAnyPath(x, y, 24)) continue;
      for (let k = 0; k < 3; k++) {
        const bx = x + srange(-3, 3), by = y + srange(-2, 2), l = srange(3, 7), a = Math.atan2(-ny, -nx) * 0.4 - Math.PI / 2 * 0.6 + srange(-0.6, 0.6);
        c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * l, by + Math.sin(a) * l);
      }
    }
    c.stroke();
  }

  /* ---------- 森林：按“空地距离”生成，离路越远越密，形成成片的林子 ---------- */
  const clumps = [], loners = [], shrubs = [];
  const step = 17;
  for (let gy = 40; gy < H + 30; gy += step) for (let gx = -10; gx < W + 20; gx += step) {
    const x = gx + srange(-6, 6), y = gy + srange(-6, 6);
    const cl = clearance(x, y);
    if (cl < 0) continue;
    const dn = noise(x / 130 + 200, y / 130 + 200, 2);
    const th = 42 + dn * 66;
    if (cl > th) clumps.push({ x, y, r: srange(15, 23), tone: noise(x / 70 + 50, y / 70, 2), pine: srnd() < T.pines * 0.6 });
    else if (cl > th - 28 && srnd() < 0.08) shrubs.push({ x, y, r: srange(8, 12), tone: srnd() });
    else if (cl > 30 && cl < th - 28 && srnd() < 0.012) loners.push({ x, y });
  }
  // 林下阴影：先把整片林子的影子压在地上
  c.fillStyle = 'rgba(14,26,10,0.32)';
  for (const k of clumps) { ell(c, k.x + 7, k.y + 12, k.r * 1.25, k.r * 1.0); c.fill(); }
  for (const k of shrubs) { ell(c, k.x + 3, k.y + 5, k.r * 1.2, k.r * 0.7); c.fill(); }

  const items = [];
  for (const k of clumps) items.push({ y: k.y, f: () => (k.pine ? drawPineTop(c, k.x, k.y, k.r * 1.05, k.tone) : drawCanopy(c, k.x, k.y, k.r, k.tone)) });
  for (const k of shrubs) items.push({ y: k.y, f: () => drawCanopy(c, k.x, k.y, k.r, 0.6 + k.tone * 0.4) });
  for (const t of loners) items.push({
    y: t.y, f: () => {
      c.fillStyle = 'rgba(14,26,10,0.32)'; ell(c, t.x + 8, t.y + 3, 22, 8); c.fill();
      c.fillStyle = '#4a3423'; c.beginPath(); c.moveTo(t.x - 3.5, t.y + 2); c.lineTo(t.x - 2, t.y - 22); c.lineTo(t.x + 2, t.y - 22); c.lineTo(t.x + 4, t.y + 2); c.closePath(); c.fill();
      const tone = srnd() * 0.6 + 0.3;
      for (const [ox, oy, r] of [[-10, -30, 12], [10, -31, 12], [0, -42, 14], [0, -28, 13]]) drawCanopy(c, t.x + ox, t.y + oy, r, tone);
    }
  });
  // 岸边礁石和零散石头：数量少、描边浅
  for (let i = 0; i < 8; i++) {
    const p = T.shore[(srange(0.05, 0.95) * T.shore.length) | 0];
    if (L.paths.some(pp => Math.hypot(p[0] - pp[0][0], p[1] - pp[0][1]) < 80)) continue;
    const x = p[0] + srange(-8, 12), y = p[1] + srange(-6, 6), s = srange(0.5, 0.95);
    items.push({ y, f: () => drawRock(c, x, y, s) });
  }
  for (let i = 0, n = 0; i < 160 && n < 10; i++) {
    const x = srange(30, W - 30), y = srange(70, H - 80), cl = clearance(x, y);
    if (cl < 15 || cl > 60) continue;
    const s = srange(0.45, 0.75);
    items.push({ y, f: () => drawRock(c, x, y, s) });
    n++;
  }
  // 小片野花：颜色偏淡，成簇出现
  for (let i = 0; i < 10; i++) {
    const x = srange(30, W - 30), y = srange(80, H - 80), cl = clearance(x, y);
    if (cl < 10 || cl > 50) continue;
    const col = ['rgba(230,215,150,0.8)', 'rgba(220,200,215,0.75)', 'rgba(240,240,225,0.75)'][(srnd() * 3) | 0];
    for (let k = 0; k < 9; k++) { c.fillStyle = col; ell(c, x + srange(-12, 12), y + srange(-6, 6), 1.3, 1.1); c.fill(); }
  }
  L.plots.forEach(p => drawPlotStatic(c, p[0], p[1]));
  T.houses.forEach(h => items.push({ y: h[1], f: () => drawHouse(c, h[0], h[1], h[2]) }));
  T.fences.forEach(f => items.push({ y: f[1], f: () => drawFence(c, f[0], f[1], f[2]) }));
  items.push({ y: ly, f: () => { c.save(); c.translate(lx - 300, ly - 292); drawLighthouseStatic(c); c.restore(); } });
  items.sort((a, b) => a.y - b.y);
  items.forEach(it => it.f());
  setOutline();

  /* ---------- 整体调色：左上角暖光、四周压暗；雾天、黄昏、夜晚各有一套 ---------- */
  const mood = T.mood || 'day';
  c.save();
  c.globalCompositeOperation = 'soft-light';
  const lg = c.createLinearGradient(0, 0, W, H);
  if (mood === 'dusk') { lg.addColorStop(0, 'rgba(255,170,90,0.75)'); lg.addColorStop(0.55, 'rgba(200,110,90,0.25)'); lg.addColorStop(1, 'rgba(60,30,90,0.65)'); }
  else { lg.addColorStop(0, 'rgba(255,230,170,0.55)'); lg.addColorStop(0.5, 'rgba(128,128,128,0)'); lg.addColorStop(1, 'rgba(20,40,70,0.5)'); }
  c.fillStyle = lg; c.fillRect(0, 0, W, H);
  c.restore();
  if (mood === 'fog') {
    // 去饱和 + 发白，再盖几层大片的雾团
    c.save();
    c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(128,128,128,0.45)'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(205,215,218,0.22)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = srange(-60, W + 60), y = srange(60, H), r = srange(90, 200);
      const fg = c.createRadialGradient(x, y, 0, x, y, r);
      fg.addColorStop(0, 'rgba(225,232,235,0.22)'); fg.addColorStop(1, 'rgba(225,232,235,0)');
      c.fillStyle = fg; c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  } else if (mood === 'dusk') {
    // 整体染成橘粉色，右上角是落日方向
    c.save();
    c.globalCompositeOperation = 'multiply';
    // 陆地染暖色，海面染暮紫色，分开调免得海水发褐
    c.save();
    c.beginPath(); c.rect(0, 0, W, H); polyline(c, T.sea); c.closePath(); c.clip('evenodd');
    const dg = c.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, 'rgb(255,196,140)'); dg.addColorStop(1, 'rgb(196,150,186)');
    c.fillStyle = dg; c.fillRect(0, 0, W, H);
    c.restore();
    c.save();
    polyline(c, T.sea); c.closePath(); c.clip();
    c.fillStyle = 'rgb(206,176,214)'; c.fillRect(0, 0, W, H);
    c.restore();
    c.globalCompositeOperation = 'screen';
    const sun = c.createRadialGradient(W * 0.9, 0, 0, W * 0.9, 0, H * 0.7);
    sun.addColorStop(0, 'rgba(255,160,70,0.5)'); sun.addColorStop(1, 'rgba(255,160,70,0)');
    c.fillStyle = sun; c.fillRect(0, 0, W, H);
    c.restore();
    // 海面上的落日反光
    c.save();
    polyline(c, T.sea); c.closePath(); c.clip();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 90; i++) {
      const x = srange(0, W), y = srange(0, H);
      if (!game.inSea(x, y)) continue;
      c.fillStyle = `rgba(255,${(150 + srnd() * 60) | 0},90,${(0.18 + srnd() * 0.2).toFixed(2)})`;
      ell(c, x, y, srange(10, 34), srange(1.2, 2.6)); c.fill();
    }
    c.restore();
  } else if (mood === 'night') {
    // 整体压成深蓝，再点亮灯塔、窗户和岸边的火把
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgb(92,108,150)'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, col, a) => {
      const gg = c.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, `rgba(${col},${a})`); gg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gg; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    };
    glow(lx, ly - 150, 260, '255,200,110', 0.32);
    glow(lx, ly - 10, 160, '255,190,100', 0.22);
    T.houses.forEach(h => glow(h[0], h[1] - 30 * h[2], 90 * h[2], '255,180,90', 0.3));
    L.flags.forEach(f => glow(f[0], f[1] - 50, 80, '255,150,70', 0.25));
    c.restore();
    // 月光倒影和星星点点的海面反光
    c.save();
    polyline(c, T.sea); c.closePath(); c.clip();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 70; i++) {
      const x = srange(0, W), y = srange(0, H);
      if (!game.inSea(x, y)) continue;
      c.fillStyle = `rgba(190,215,255,${(0.12 + srnd() * 0.18).toFixed(2)})`;
      ell(c, x, y, srange(6, 22), srange(1, 2)); c.fill();
    }
    c.restore();
  }
  const vg = c.createRadialGradient(W / 2, H * 0.5, H * 0.28, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, mood === 'night' ? 'rgba(4,8,20,0.7)' : mood === 'fog' ? 'rgba(40,50,55,0.35)' : 'rgba(8,16,12,0.5)');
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
