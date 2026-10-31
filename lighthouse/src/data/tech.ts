/* 科技树：用通关得到的星星（和彩蛋奖励的星星）购买永久加成。每条分支 3 级，必须按顺序购买 */
export type TechBranch = 'guard' | 'harpoon' | 'firework' | 'hero' | 'logi';
export interface TechNode { name: string; desc: string; cost: number; }
export interface TechDef { id: TechBranch; name: string; icon: string; nodes: TechNode[]; }

export const TECH: TechDef[] = [
  {
    id: 'guard', name: '卫兵', icon: 'guard', nodes: [
      { name: '厚实铠甲', desc: '卫兵生命 +25%', cost: 1 },
      { name: '急行军', desc: '卫兵阵亡后 6 秒复活（原来 10 秒）', cost: 2 },
      { name: '增派人手', desc: '每座哨所派出 4 名卫兵（原来 3 名）', cost: 3 }
    ]
  },
  {
    id: 'harpoon', name: '弩塔', icon: 'harpoon', nodes: [
      { name: '鹰眼', desc: '鱼叉弩塔射程 +12%', cost: 1 },
      { name: '倒钩鱼叉', desc: '鱼叉弩塔伤害 +20%', cost: 2 },
      { name: '致命一击', desc: '每发鱼叉有 15% 几率造成 2.5 倍伤害', cost: 3 }
    ]
  },
  {
    id: 'firework', name: '炮台', icon: 'firework', nodes: [
      { name: '猛火油', desc: '火焰炮台爆炸半径 +15%', cost: 1 },
      { name: '工匠协会', desc: '火焰炮台建造和升级费用 -15%', cost: 2 },
      { name: '焦土', desc: '火球落地后地面燃烧 3 秒，持续灼烧敌人', cost: 3 }
    ]
  },
  {
    id: 'hero', name: '守望人', icon: 'hero', nodes: [
      { name: '老当益壮', desc: '守望人生命 +30%，阵亡后 10 秒复活（原来 15 秒）', cost: 1 },
      { name: '明灯', desc: '「灯光」冷却 14 秒（原来 20 秒）', cost: 2 },
      { name: '灯塔之怒', desc: '「灯光」伤害 +60%，定身 2.5 秒（原来 1.5 秒）', cost: 3 }
    ]
  },
  {
    id: 'logi', name: '后勤', icon: 'coin', nodes: [
      { name: '渔村捐款', desc: '每关开局金币 +50', cost: 1 },
      { name: '旧物回收', desc: '出售塔返还 90% 的投入（原来 70%）', cost: 2 },
      { name: '海鸥朋友', desc: '「海鸥」冷却 28 秒（原来 40 秒），伤害 +40%', cost: 3 }
    ]
  }
];

export type TechLevels = Partial<Record<TechBranch, number>>;

export function techSpent(t: TechLevels) {
  let s = 0;
  for (const b of TECH) for (let i = 0; i < (t[b.id] || 0); i++) s += b.nodes[i].cost;
  return s;
}

export interface TechMods {
  guardHp: number; guardRespawn: number; guardCount: number;
  harpRange: number; harpDmg: number; harpCrit: number;
  fwRad: number; fwCost: number; fwBurn: boolean;
  heroHp: number; heroRespawn: number; skillCd: number; skillDmg: number; skillStun: number;
  gold: number; sell: number; gullCd: number; gullDmg: number;
}

export function techMods(t: TechLevels = {}): TechMods {
  const L = (b: TechBranch) => t[b] || 0;
  return {
    guardHp: L('guard') >= 1 ? 1.25 : 1,
    guardRespawn: L('guard') >= 2 ? 6 : 10,
    guardCount: L('guard') >= 3 ? 4 : 3,
    harpRange: L('harpoon') >= 1 ? 1.12 : 1,
    harpDmg: L('harpoon') >= 2 ? 1.2 : 1,
    harpCrit: L('harpoon') >= 3 ? 0.15 : 0,
    fwRad: L('firework') >= 1 ? 1.15 : 1,
    fwCost: L('firework') >= 2 ? 0.85 : 1,
    fwBurn: L('firework') >= 3,
    heroHp: L('hero') >= 1 ? 1.3 : 1,
    heroRespawn: L('hero') >= 1 ? 10 : 15,
    skillCd: L('hero') >= 2 ? 14 : 20,
    skillDmg: L('hero') >= 3 ? 1.6 : 1,
    skillStun: L('hero') >= 3 ? 2.5 : 1.5,
    gold: L('logi') >= 1 ? 50 : 0,
    sell: L('logi') >= 2 ? 0.9 : 0.7,
    gullCd: L('logi') >= 3 ? 28 : 40,
    gullDmg: L('logi') >= 3 ? 1.4 : 1
  };
}
