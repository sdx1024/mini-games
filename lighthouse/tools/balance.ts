declare const process: { argv: string[] };
import { Game } from '../src/sim/game';
import { LEVELS } from '../src/data/levels';
import { type TowerType } from '../src/data/units';
/* 第二个参数 all 表示科技全满，例如 npm run balance 3 all */
const TECH_ARG = process.argv[3] === 'all' ? { guard: 3, harpoon: 3, firework: 3, hero: 3, logi: 3 } : {};

type Strategy = { name: string; order: (g: Game) => [number, TowerType][]; skills: boolean; early: boolean; maxTowers?: number };

function coverage(g: Game, x: number, y: number, r: number) {
  let L = 0;
  for (const p of g.paths) for (let d = 0; d < p.total; d += 6) { const q = p.at(d); if (Math.hypot(q.x - x, q.y - y) <= r) L += 6; }
  return L;
}
function rankedPlots(g: Game) {
  return g.plots.map((p, i) => ({ i, c: coverage(g, p.x, p.y, 215) })).sort((a, b) => b.c - a.c).map(o => o.i);
}
const cycle = (types: TowerType[]) => (g: Game) => rankedPlots(g).map((pi, k) => [pi, types[k % types.length]] as [number, TowerType]);

const STRATS: Strategy[] = [
  { name: '一座塔都不建', order: () => [], skills: false, early: false },
  { name: '只建2座塔再升满', order: cycle(['guard', 'harpoon']), skills: false, early: false, maxTowers: 2 },
  { name: '只造鱼叉弩塔', order: cycle(['harpoon']), skills: false, early: false },
  { name: '混合建造+不用技能', order: cycle(['guard', 'harpoon', 'firework', 'harpoon']), skills: false, early: false },
  { name: '混合建造+用技能', order: cycle(['guard', 'harpoon', 'firework', 'harpoon']), skills: true, early: false },
  { name: '混合建造+技能+提前开战', order: cycle(['guard', 'harpoon', 'firework', 'harpoon']), skills: true, early: true }
];

function run(levelIdx: number, s: Strategy) {
  const g = new Game(LEVELS[levelIdx], TECH_ARG);
  const order = s.order(g).slice(0, s.maxTowers ?? 99);
  let steps = 0;
  while (g.state === 'playing' && steps < 60 * 60 * 25) {
    let pending = false;
    for (const [pi, type] of order) {
      const pl = g.plots[pi];
      if (!pl.tower) { if (g.gold >= g.towerCost(type)) g.buildTower(pl, type); pending = true; break; }
    }
    if (!pending) {
      for (const [pi] of order) {
        const pl = g.plots[pi];
        if (pl.tower && pl.tower.level < 3) { if (g.gold >= g.upCost(pl.tower.type, pl.tower.level)) g.upgradeTower(pl); break; }
      }
    }
    if (s.skills) {
      const h = g.hero;
      if (h.skillCd <= 0 && g.skillAim().hits.length >= 2) g.heroSkill();
      if (g.gullCd <= 0) {
        const e = g.enemies.filter(e => !e.dead).sort((a, b) => b.d / g.paths[b.path].total - a.d / g.paths[a.path].total)[0];
        if (e && e.d / g.paths[e.path].total > 0.5) g.castGull(e.x, e.y);
      }
    }
    if (s.early && g.phase === 'prep' && g.prepT < 14) g.callWave();
    g.step(1 / 60);
    steps++;
  }
  const res = g.state === 'victory' ? `胜利 ${g.stars}星` : '失败';
  return `${s.name.padEnd(12, '　')} ${res.padEnd(6, ' ')} 剩命 ${String(g.lives).padStart(2)} 打到第 ${g.wave}/${g.level.waves.length} 波 用时 ${Math.round(steps / 60)}s`;
}

const only = process.argv[2] ? [Number(process.argv[2]) - 1] : LEVELS.map((_, i) => i);
for (const li of only) {
  console.log(`\n== 第 ${li + 1} 关 ${LEVELS[li].name} ==`);
  for (const s of STRATS) console.log(run(li, s));
}
