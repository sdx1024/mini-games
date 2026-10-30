import { clamp, lerp, dist, dist2 } from '../util/math';

export interface Pt { x: number; y: number; }

function cr(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
  };
}

export class Path {
  pts: Pt[] = [];
  cum: number[] = [];
  total = 0;

  constructor(cp: [number, number][]) {
    const p = cp.map(a => ({ x: a[0], y: a[1] }));
    const out: Pt[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i > 0 ? i - 1 : 0], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2 < p.length ? i + 2 : p.length - 1];
      const N = 26;
      for (let j = 0; j < N; j++) out.push(cr(p0, p1, p2, p3, j / N));
    }
    out.push({ x: p[p.length - 1].x, y: p[p.length - 1].y });
    this.pts = out;
    this.cum = [0];
    let acc = 0;
    for (let i = 1; i < out.length; i++) {
      acc += dist(out[i - 1].x, out[i - 1].y, out[i].x, out[i].y);
      this.cum.push(acc);
    }
    this.total = acc;
  }

  at(d: number) {
    d = clamp(d, 0, this.total);
    let lo = 0, hi = this.cum.length - 1;
    while (lo < hi - 1) {
      const m = (lo + hi) >> 1;
      if (this.cum[m] <= d) lo = m; else hi = m;
    }
    const a = this.pts[lo], b = this.pts[hi];
    const seg = (this.cum[hi] - this.cum[lo]) || 1;
    const t = (d - this.cum[lo]) / seg;
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  near(x: number, y: number, r: number) {
    const r2 = r * r;
    for (let i = 0; i < this.pts.length; i += 3) {
      const p = this.pts[i];
      if (dist2(x, y, p.x, p.y) < r2) return true;
    }
    return false;
  }

  nearest(x: number, y: number) {
    let best = 1e12, bd = 0;
    for (let i = 0; i < this.pts.length; i += 2) {
      const p = this.pts[i];
      const dd = dist2(x, y, p.x, p.y);
      if (dd < best) { best = dd; bd = this.cum[i]; }
    }
    const p = this.at(bd);
    return { d: bd, x: p.x, y: p.y, dist2: best };
  }
}

export function pointInPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
