export type TowerType = 'guard' | 'harpoon' | 'firework';
export type EnemyType = 'crab' | 'loach' | 'octo' | 'flyer' | 'turtle' | 'jelly' | 'shark' | 'boss';

export interface TowerLevel { hp?: number; dmg: number; armor?: number; regen?: number; rate?: number; range: number; rad?: number; }
export interface TowerDef { name: string; cost: number; desc: string; lv: TowerLevel[]; }

export const TDEF: Record<TowerType, TowerDef> = {
  guard: {
    name: '卫兵哨所', cost: 70, desc: '派出 3 名卫兵拦路肉搏',
    lv: [
      { hp: 130, dmg: 9, armor: 0.10, regen: 9, range: 190 },
      { hp: 190, dmg: 14, armor: 0.25, regen: 13, range: 190 },
      { hp: 270, dmg: 20, armor: 0.40, regen: 18, range: 190 }
    ]
  },
  harpoon: {
    name: '鱼叉弩塔', cost: 80, desc: '射得快，能打飞行敌人',
    lv: [
      { dmg: 16, rate: 0.85, range: 215 },
      { dmg: 26, rate: 0.70, range: 240 },
      { dmg: 40, rate: 0.55, range: 265 }
    ]
  },
  firework: {
    name: '火焰炮台', cost: 120, desc: '抛出火球范围爆炸、无视护甲，打不到飞行',
    lv: [
      { dmg: 40, rate: 2.2, range: 200, rad: 64 },
      { dmg: 64, rate: 2.0, range: 215, rad: 78 },
      { dmg: 95, rate: 1.75, range: 230, rad: 92 }
    ]
  }
};

export const upgradeCost = (type: TowerType, level: number) => Math.round(TDEF[type].cost * (level === 1 ? 1 : 1.5));

export interface EnemyDef { hp: number; speed: number; dmg: number; gold: number; armor: number; r: number; name: string; flying?: boolean; boss?: boolean; }

export const ETYPES: Record<EnemyType, EnemyDef> = {
  crab: { hp: 70, speed: 44, dmg: 9, gold: 13, armor: 0.30, r: 17, name: '螃蟹兵' },
  loach: { hp: 36, speed: 80, dmg: 5, gold: 9, armor: 0, r: 14, name: '泥鳅怪' },
  octo: { hp: 110, speed: 26, dmg: 7, gold: 22, armor: 0, r: 20, name: '章鱼巫师' },
  flyer: { hp: 52, speed: 62, dmg: 6, gold: 15, armor: 0, r: 16, name: '飞鱼', flying: true },
  turtle: { hp: 260, speed: 28, dmg: 16, gold: 30, armor: 0.60, r: 22, name: '铁壳海龟' },
  jelly: { hp: 120, speed: 32, dmg: 6, gold: 24, armor: 0, r: 18, name: '治愈水母' },
  shark: { hp: 210, speed: 50, dmg: 22, gold: 32, armor: 0.25, r: 21, name: '锤头鲨' },
  boss: { hp: 1250, speed: 24, dmg: 34, gold: 200, armor: 0.20, r: 40, name: '寄居蟹将军', boss: true }
};

export const EINFO: Record<EnemyType, string> = {
  crab: '硬壳能挡掉 30% 物理伤害',
  loach: '跑得飞快，但身子很脆',
  octo: '会朝塔喷墨让它变慢，优先干掉！',
  flyer: '会飞！卫兵和火焰炮台都打不到',
  turtle: '铁壳挡掉一半多物理伤害，用火焰炮台轰它',
  jelly: '每隔几秒给周围敌人回血，优先干掉！',
  shark: '第一次被拦住时会撞开卫兵冲过去，用弩塔和炮台集火',
  boss: '血很厚，半血时缩壳无敌，还会跺脚震退卫兵'
};
