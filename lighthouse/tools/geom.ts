import { Game } from '../src/sim/game';
import { LEVELS } from '../src/data/levels';
for (const L of LEVELS) {
  const g = new Game(L);
  console.log(`== ${L.id} ${L.name} 路径长度`, g.paths.map(p => Math.round(p.total)).join(','));
  g.plots.forEach((p, i) => {
    const np = g.nearestPath(p.x, p.y);
    const d = Math.sqrt(np.dist2);
    let cov = 0; for (const pa of g.paths) for (let s = 0; s < pa.total; s += 6) { const q = pa.at(s); if (Math.hypot(q.x - p.x, q.y - p.y) <= 215) cov += 6; }
    const close = g.plots.filter((o, j) => j !== i && Math.hypot(o.x - p.x, o.y - p.y) < 90).map(o => o.idx);
    const flags: string[] = [];
    if (d < 66) flags.push('离路太近');
    if (d > 150) flags.push('离路太远');
    if (g.inSea(p.x, p.y + 20)) flags.push('在海里');
    if (close.length) flags.push('和石台' + close.join(',') + '太挤');
    console.log(`  石台${i} (${p.x},${p.y}) 距路 ${d.toFixed(0)} 覆盖 ${cov} ${flags.join(' ')}`);
  });
  L.paths.forEach((pa, i) => { const [x, y] = pa[0]; if (g.inSea(x, y)) console.log('  路径', i, '起点在海里'); });
}
