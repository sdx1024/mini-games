declare const process: { argv: string[] };
import { Game } from '../src/sim/game';
import { LEVELS } from '../src/data/levels';
import { type TowerType } from '../src/data/units';
/* 第二个参数是科技档位，例如 npm run balance 3 all；第三个参数 quick 只跑混合建造的三种打法
   mid ≈ 打完前 4 关能攒到的 11 颗星，high ≈ 打完前 6 关的 18 颗星，all = 科技全满 */
const PRESETS: Record<string, Record<string, number>> = {
  mid: { guard: 2, harpoon: 2, firework: 1, hero: 1, logi: 2 },
  high: { guard: 3, harpoon: 2, firework: 2, hero: 2, logi: 2 },
  all: { guard: 3, harpoon: 3, firework: 3, hero: 3, logi: 3 }
};
const TECH_ARG = PRESETS[process.argv[3]] || {};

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

/* 调参用：环境变量 HPS=0.9 把这一关所有波次的血量乘 0.9；VERB=1 打印每波漏了哪些敌人 */
const VERB = !!(globalThis as any).process.env.VERB;
const HPS = Number((globalThis as any).process.env.HPS || 1);
function run(levelIdx: number, s: Strategy) {
  const L0 = LEVELS[levelIdx];
  const L = HPS === 1 ? L0 : { ...L0, waves: L0.waves.map(w => ({ ...w, hp: w.hp * HPS })) };
  const g = new Game(L, TECH_ARG);
  const order = s.order(g).slice(0, s.maxTowers ?? 99);
  const leaks: Record<number, Record<string, number>> = {};
  if (VERB) {
    const orig = g.reachGoal.bind(g);
    g.reachGoal = (e: any) => { const w = (leaks[g.wave] ||= {}); w[e.type] = (w[e.type] || 0) + 1; orig(e); };
  }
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
  if (VERB) for (const w in leaks) console.log(`    第${w}波漏掉`, JSON.stringify(leaks[w]));
  return `${s.name.padEnd(12, '　')} ${res.padEnd(6, ' ')} 剩命 ${String(g.lives).padStart(2)} 打到第 ${g.wave}/${g.level.waves.length} 波 用时 ${Math.round(steps / 60)}s`;
}

const only = process.argv[2] ? [Number(process.argv[2]) - 1] : LEVELS.map((_, i) => i);
for (const li of only) {
  console.log(`\n== 第 ${li + 1} 关 ${LEVELS[li].name} ==`);
  for (const s of process.argv[4] === 'quick' ? STRATS.slice(3) : STRATS) console.log(run(li, s));
}
