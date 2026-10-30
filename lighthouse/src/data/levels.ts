import type { EnemyType } from './units';

export interface WaveGroup { type: EnemyType; n: number; gap: number; start: number; path?: number; }
export interface WaveDef { name: string; hp: number; dmg: number; groups: WaveGroup[]; }

export interface TerrainDef {
  seed: number;
  shore: [number, number][];
  sea: [number, number][];
  houses: [number, number, number][];
  fences: [number, number, number][];
  jetties: [number, number, number][];
  lighthouse: [number, number];
  clear: [number, number, number][];
  pines: number;
}

export interface LevelDef {
  id: number;
  name: string;
  desc: string;
  startGold: number;
  lives: number;
  firstPrep: number;
  paths: [number, number][][];
  plots: [number, number][];
  flags: [number, number][];
  heroStart: [number, number];
  waves: WaveDef[];
  terrain: TerrainDef;
  mapPos: [number, number];
}

function quadShore(a: [number, number], c: [number, number], b: [number, number], n = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]
    ]);
  }
  return out;
}
function waveShore(x0: number, x1: number, y: number, amp: number, n = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    out.push([x, y + Math.sin(i * 0.7) * amp + Math.sin(i * 0.23) * amp * 1.6]);
  }
  return out;
}

const shore1 = quadShore([-40, 680], [120, 900], [500, 1320]);
const shore2 = waveShore(-40, 760, 1118, 8);
const shore3 = quadShore([760, 470], [560, 820], [690, 1320]);

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: '灯塔小路',
    desc: '涨潮了，螃蟹兵沿着海边小路爬上来。先熟悉三种塔和守望人。',
    startGold: 220,
    lives: 20,
    firstPrep: 24,
    paths: [[[235, 975], [330, 1010], [455, 975], [525, 875], [455, 780], [320, 780], [235, 690],
      [300, 590], [440, 580], [520, 480], [440, 390], [325, 350], [300, 285]]],
    plots: [[295, 880], [450, 1100], [600, 800], [390, 690], [140, 610], [555, 640], [620, 480], [410, 270], [200, 480]],
    flags: [[142, 852]],
    heroStart: [360, 335],
    waves: [
      { name: '潮水初探', hp: 1.0, dmg: 1.0, groups: [{ type: 'crab', n: 7, gap: 1.6, start: 0.8 }] },
      { name: '泥泞小径', hp: 1.2, dmg: 1.1, groups: [{ type: 'crab', n: 8, gap: 1.3, start: 0.5 }, { type: 'loach', n: 8, gap: 0.9, start: 5 }] },
      { name: '墨色低语', hp: 1.5, dmg: 1.2, groups: [{ type: 'loach', n: 10, gap: 0.8, start: 0.5 }, { type: 'crab', n: 8, gap: 1.2, start: 3 }, { type: 'octo', n: 2, gap: 4, start: 10 }] },
      { name: '泥鳅冲锋', hp: 1.8, dmg: 1.3, groups: [{ type: 'loach', n: 16, gap: 0.5, start: 0.5 }, { type: 'crab', n: 10, gap: 1.0, start: 4 }] },
      { name: '巫师结队', hp: 2.1, dmg: 1.4, groups: [{ type: 'crab', n: 12, gap: 0.9, start: 0.5 }, { type: 'octo', n: 4, gap: 3, start: 3 }, { type: 'loach', n: 10, gap: 0.6, start: 9 }] },
      { name: '大潮', hp: 2.4, dmg: 1.5, groups: [{ type: 'crab', n: 16, gap: 0.8, start: 0.5 }, { type: 'loach', n: 14, gap: 0.5, start: 4 }, { type: 'octo', n: 4, gap: 3, start: 8 }] }
    ],
    terrain: {
      seed: 987654321,
      shore: shore1,
      sea: [...shore1, [-40, 1320]],
      houses: [[620, 930, 0.92], [110, 350, 1.0]],
      fences: [[58, 392, 4], [676, 1010, 3]],
      jetties: [[205, 1000, 2.35]],
      lighthouse: [300, 292],
      clear: [[142, 840, 80]],
      pines: 0.35
    },
    mapPos: [190, 860]
  },
  {
    id: 2,
    name: '渔村码头',
    desc: '敌人从两个码头同时上岸，飞鱼也来凑热闹。守住两条路的交汇口。',
    startGold: 260,
    lives: 20,
    firstPrep: 26,
    paths: [
      [[110, 1080], [150, 985], [95, 890], [150, 800], [280, 770], [360, 690], [290, 600], [180, 540], [200, 440], [330, 410], [470, 400], [520, 330], [430, 300], [360, 300]],
      [[610, 1080], [570, 985], [625, 890], [570, 800], [440, 770], [360, 690], [290, 600], [180, 540], [200, 440], [330, 410], [470, 400], [520, 330], [430, 300], [360, 300]]
    ],
    plots: [[250, 900], [470, 900], [360, 830], [230, 680], [490, 680], [360, 540], [90, 460], [220, 250], [600, 420], [600, 240]],
    flags: [[52, 1010], [668, 1010]],
    heroStart: [420, 360],
    waves: [
      { name: '两路来客', hp: 1.26, dmg: 1.0, groups: [{ type: 'crab', n: 6, gap: 1.5, start: 0.5, path: 0 }, { type: 'crab', n: 6, gap: 1.5, start: 3, path: 1 }] },
      { name: '码头骚动', hp: 1.49, dmg: 1.1, groups: [{ type: 'loach', n: 10, gap: 0.7, start: 0.5, path: 0 }, { type: 'crab', n: 8, gap: 1.2, start: 2, path: 1 }, { type: 'octo', n: 2, gap: 4, start: 8, path: 0 }] },
      { name: '海面的影子', hp: 1.72, dmg: 1.2, groups: [{ type: 'flyer', n: 10, gap: 0.9, start: 0.5, path: 1 }, { type: 'crab', n: 10, gap: 1.0, start: 2, path: 0 }] },
      { name: '铁壳行军', hp: 2.07, dmg: 1.35, groups: [{ type: 'turtle', n: 4, gap: 3.2, start: 0.5, path: 0 }, { type: 'crab', n: 10, gap: 1.0, start: 2, path: 1 }, { type: 'octo', n: 2, gap: 5, start: 9, path: 1 }] },
      { name: '左右夹击', hp: 2.42, dmg: 1.5, groups: [{ type: 'loach', n: 12, gap: 0.5, start: 0.5, path: 0 }, { type: 'loach', n: 12, gap: 0.5, start: 0.5, path: 1 }, { type: 'turtle', n: 3, gap: 3, start: 7, path: 1 }, { type: 'flyer', n: 8, gap: 0.8, start: 10, path: 0 }] },
      { name: '涨潮时分', hp: 2.76, dmg: 1.6, groups: [{ type: 'crab', n: 14, gap: 0.8, start: 0.5, path: 0 }, { type: 'octo', n: 3, gap: 3, start: 4, path: 1 }, { type: 'flyer', n: 12, gap: 0.7, start: 6, path: 1 }, { type: 'turtle', n: 4, gap: 3, start: 10, path: 0 }] },
      { name: '深海大军', hp: 3.22, dmg: 1.75, groups: [{ type: 'turtle', n: 5, gap: 2.4, start: 0.5, path: 0 }, { type: 'turtle', n: 5, gap: 2.4, start: 2, path: 1 }, { type: 'crab', n: 16, gap: 0.7, start: 4, path: 0 }, { type: 'flyer', n: 12, gap: 0.6, start: 6, path: 1 }, { type: 'octo', n: 4, gap: 3, start: 10, path: 1 }] },
      { name: '最后的浪', hp: 3.68, dmg: 1.9, groups: [{ type: 'loach', n: 16, gap: 0.45, start: 0.5, path: 1 }, { type: 'crab', n: 16, gap: 0.7, start: 2, path: 0 }, { type: 'turtle', n: 6, gap: 2.2, start: 6, path: 1 }, { type: 'flyer', n: 14, gap: 0.6, start: 9, path: 0 }, { type: 'octo', n: 4, gap: 2.5, start: 12, path: 0 }] }
    ],
    terrain: {
      seed: 24681357,
      shore: shore2,
      sea: [...shore2, [760, 1320], [-40, 1320]],
      houses: [[90, 640, 0.85], [640, 610, 0.9], [70, 280, 0.85]],
      fences: [[20, 720, 3], [600, 700, 3]],
      jetties: [[110, 1105, 1.57], [610, 1105, 1.57], [360, 1110, 1.57]],
      lighthouse: [360, 300],
      clear: [[52, 990, 70], [668, 990, 70]],
      pines: 0.2
    },
    mapPos: [420, 620]
  },
  {
    id: 3,
    name: '礁石海湾',
    desc: '寄居蟹将军亲自率军登陆，最长的一条路，也是最后的防线。',
    startGold: 300,
    lives: 20,
    firstPrep: 28,
    paths: [[[600, 1080], [470, 1040], [330, 1060], [190, 1000], [160, 900], [290, 860], [430, 860], [500, 780],
      [430, 700], [280, 700], [150, 640], [150, 540], [280, 500], [420, 500], [480, 420], [400, 350], [270, 340], [200, 290]]],
    plots: [[400, 960], [250, 960], [80, 940], [360, 780], [560, 690], [220, 790], [350, 610], [70, 560], [250, 420], [530, 560], [550, 380], [330, 270]],
    flags: [[560, 990]],
    heroStart: [330, 360],
    waves: [
      { name: '礁石边的脚步', hp: 1.62, dmg: 1.1, groups: [{ type: 'crab', n: 10, gap: 1.2, start: 0.5 }, { type: 'loach', n: 8, gap: 0.8, start: 6 }] },
      { name: '墨潮', hp: 1.88, dmg: 1.2, groups: [{ type: 'octo', n: 3, gap: 3, start: 0.5 }, { type: 'crab', n: 12, gap: 1.0, start: 2 }] },
      { name: '飞鱼群', hp: 2.12, dmg: 1.3, groups: [{ type: 'flyer', n: 16, gap: 0.6, start: 0.5 }, { type: 'loach', n: 10, gap: 0.6, start: 6 }] },
      { name: '铁甲方阵', hp: 2.5, dmg: 1.4, groups: [{ type: 'turtle', n: 6, gap: 2.4, start: 0.5 }, { type: 'octo', n: 3, gap: 4, start: 4 }] },
      { name: '混编部队', hp: 2.88, dmg: 1.55, groups: [{ type: 'turtle', n: 6, gap: 2.2, start: 0.5 }, { type: 'flyer', n: 10, gap: 0.7, start: 4 }, { type: 'crab', n: 10, gap: 0.8, start: 8 }] },
      { name: '泥沼', hp: 3.25, dmg: 1.7, groups: [{ type: 'loach', n: 24, gap: 0.4, start: 0.5 }, { type: 'octo', n: 4, gap: 2.5, start: 5 }, { type: 'turtle', n: 4, gap: 2.5, start: 9 }] },
      { name: '天上地下', hp: 3.75, dmg: 1.85, groups: [{ type: 'flyer', n: 16, gap: 0.5, start: 0.5 }, { type: 'turtle', n: 8, gap: 2.0, start: 2 }, { type: 'crab', n: 12, gap: 0.7, start: 6 }] },
      { name: '深海大军', hp: 4.25, dmg: 2.0, groups: [{ type: 'turtle', n: 7, gap: 2.0, start: 0.5 }, { type: 'flyer', n: 14, gap: 0.6, start: 3 }, { type: 'crab', n: 18, gap: 0.6, start: 5 }, { type: 'octo', n: 5, gap: 2.5, start: 9 }] },
      { name: '前锋', hp: 4.75, dmg: 2.15, groups: [{ type: 'loach', n: 20, gap: 0.4, start: 0.5 }, { type: 'turtle', n: 8, gap: 1.8, start: 4 }, { type: 'flyer', n: 14, gap: 0.6, start: 8 }] },
      { name: '将军登陆', hp: 5.25, dmg: 2.3, groups: [{ type: 'crab', n: 14, gap: 0.8, start: 0.5 }, { type: 'turtle', n: 4, gap: 3, start: 4 }, { type: 'boss', n: 1, gap: 1, start: 8 }, { type: 'flyer', n: 12, gap: 0.7, start: 12 }, { type: 'octo', n: 4, gap: 3, start: 15 }] }
    ],
    terrain: {
      seed: 13572468,
      shore: shore3,
      sea: [...shore3, [760, 1320], [760, 470]],
      houses: [[620, 300, 0.85], [80, 760, 0.8]],
      fences: [[560, 350, 3]],
      jetties: [[640, 1080, 0.2]],
      lighthouse: [200, 290],
      clear: [[560, 980, 70]],
      pines: 0.55
    },
    mapPos: [330, 330]
  }
];
