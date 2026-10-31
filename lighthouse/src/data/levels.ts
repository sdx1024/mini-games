import type { EnemyType } from './units';

export interface WaveGroup { type: EnemyType; n: number; gap: number; start: number; path?: number; }
export interface WaveDef { name: string; hp: number; dmg: number; groups: WaveGroup[]; }

export type Mood = 'day' | 'fog' | 'dusk' | 'night';

export interface TerrainDef {
  seed: number;
  mood?: Mood;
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

/* 波次简写：G(敌人, 数量, 间隔秒, 开始秒, 走第几条路) */
const G = (type: EnemyType, n: number, gap: number, start: number, path?: number): WaveGroup => ({ type, n, gap, start, path });
const wv = (name: string, hp: number, dmg: number, ...groups: WaveGroup[]): WaveDef => ({ name, hp, dmg, groups });

const shore1 = quadShore([-40, 680], [120, 900], [500, 1320]);
const shore2 = waveShore(-40, 760, 1118, 8);
const shore3 = quadShore([760, 470], [560, 820], [690, 1320]);
const shore4 = quadShore([150, -40], [20, 700], [190, 1320]);
const shore5 = quadShore([760, 420], [600, 1180], [-40, 1100]);
const shore6 = quadShore([-40, 520], [160, 1080], [520, 1320]);
const shore7 = quadShore([300, -40], [520, 560], [760, 1080]);
const shore8 = [...quadShore([-40, 420], [110, 880], [200, 1130]), ...waveShore(200, 520, 1130, 6, 12).slice(1), ...quadShore([520, 1130], [610, 880], [760, 420]).slice(1)];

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
    mapPos: [170, 950]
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
    mapPos: [390, 960]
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
    mapPos: [580, 850]
  },
  {
    id: 4,
    name: '盐沼小径',
    desc: '西边的盐沼退潮了，一条长长的小路绕到灯塔。会发光的水母能给同伴回血，先打它！',
    startGold: 320,
    lives: 20,
    firstPrep: 28,
    paths: [[[150, 935], [280, 960], [420, 995], [550, 930], [575, 825], [480, 765], [350, 760], [255, 690], [275, 590], [400, 548], [540, 560], [625, 470], [595, 370], [520, 320], [520, 290]]],
    plots: [[225, 820], [370, 880], [480, 1075], [650, 985], [455, 670], [340, 650], [175, 540], [470, 450], [655, 600], [390, 330]],
    flags: [[140, 860]],
    heroStart: [560, 380],
    waves: [
      wv('潮间带', 1.98, 1.2, G('crab', 10, 1.2, 0.5), G('loach', 8, 0.8, 6)),
      wv('发光的水母', 2.2, 1.3, G('crab', 10, 1.1, 0.5), G('jelly', 2, 4, 3)),
      wv('泥鳅过境', 2.53, 1.4, G('loach', 20, 0.45, 0.5), G('jelly', 2, 3, 5)),
      wv('铁壳与水母', 2.86, 1.5, G('turtle', 4, 3, 0.5), G('jelly', 3, 3, 2), G('crab', 8, 0.9, 8)),
      wv('飞鱼掠过', 3.19, 1.6, G('flyer', 14, 0.6, 0.5), G('crab', 12, 0.8, 3)),
      wv('墨与光', 3.63, 1.7, G('octo', 4, 3, 0.5), G('jelly', 4, 3, 2), G('loach', 14, 0.5, 8)),
      wv('盐沼大军', 4.07, 1.85, G('turtle', 6, 2.2, 0.5), G('jelly', 4, 2.5, 3), G('crab', 14, 0.7, 5)),
      wv('天空之潮', 4.51, 2.0, G('flyer', 18, 0.5, 0.5), G('turtle', 5, 2.4, 4), G('jelly', 3, 3, 8)),
      wv('水母海', 5.06, 2.1, G('jelly', 10, 1.2, 0.5), G('crab', 16, 0.6, 2), G('octo', 3, 3, 10)),
      wv('退潮之前', 5.72, 2.3, G('turtle', 8, 1.8, 0.5), G('jelly', 6, 2, 3), G('flyer', 14, 0.6, 6), G('loach', 20, 0.4, 10))
    ],
    terrain: {
      seed: 55120931,
      shore: shore4,
      sea: [...shore4, [-40, 1320], [-40, -40]],
      houses: [[170, 380, 0.85], [655, 1110, 0.8]],
      fences: [[200, 420, 3], [560, 1130, 2]],
      jetties: [[125, 940, 3.0]],
      lighthouse: [520, 290],
      clear: [[140, 850, 70]],
      pines: 0.25
    },
    mapPos: [430, 740]
  },
  {
    id: 5,
    name: '双子礁',
    desc: '东边和南边两片礁石同时有敌人上岸。锤头鲨第一次被拦住会把卫兵撞开，多造弩塔！',
    startGold: 360,
    lives: 20,
    firstPrep: 28,
    paths: [
      [[630, 665], [520, 700], [400, 660], [280, 700], [170, 640], [150, 530], [250, 470], [380, 450], [470, 380], [400, 320], [250, 300]],
      [[400, 990], [380, 880], [280, 840], [200, 760], [170, 640], [150, 530], [250, 470], [380, 450], [470, 380], [400, 320], [250, 300]]
    ],
    plots: [[460, 775], [330, 770], [100, 760], [300, 585], [60, 560], [400, 550], [565, 560], [580, 420], [310, 380], [160, 420], [250, 940], [560, 300]],
    flags: [[600, 770], [320, 1000]],
    heroStart: [300, 380],
    waves: [
      wv('两片礁石', 1.7, 1.3, G('crab', 8, 1.3, 0.5, 0), G('crab', 8, 1.3, 2, 1)),
      wv('锤头鲨', 1.95, 1.4, G('shark', 2, 5, 0.5, 0), G('loach', 10, 0.7, 2, 1)),
      wv('左右开弓', 2.21, 1.5, G('shark', 2, 4, 0.5, 1), G('crab', 10, 1.0, 1, 0), G('flyer', 8, 0.8, 6, 1)),
      wv('硬壳与水母', 2.46, 1.6, G('turtle', 4, 3, 0.5, 0), G('jelly', 3, 3, 2, 0), G('loach', 14, 0.5, 1, 1)),
      wv('鲨群', 2.8, 1.7, G('shark', 5, 2.5, 0.5, 1), G('crab', 12, 0.8, 0.5, 0), G('octo', 2, 4, 6, 0)),
      wv('海上风暴', 3.15, 1.8, G('flyer', 12, 0.6, 0.5, 0), G('flyer', 12, 0.6, 1.5, 1), G('shark', 3, 3, 6, 0)),
      wv('铁甲船队', 3.48, 1.95, G('turtle', 5, 2.6, 0.5, 0), G('turtle', 5, 2.6, 2, 1), G('jelly', 4, 3, 4, 1), G('crab', 14, 0.7, 8, 0)),
      wv('双线突破', 3.91, 2.1, G('shark', 6, 2, 0.5, 0), G('loach', 20, 0.4, 0.5, 1), G('jelly', 4, 2.5, 6, 0), G('octo', 3, 3, 9, 1)),
      wv('深渊来客', 4.33, 2.25, G('turtle', 6, 2.2, 0.5, 1), G('shark', 6, 2, 3, 0), G('flyer', 16, 0.5, 6, 1), G('jelly', 4, 2.5, 10, 0)),
      wv('礁石合围', 4.84, 2.4, G('shark', 5, 2, 0.5, 0), G('shark', 5, 2, 0.5, 1), G('turtle', 6, 2, 5, 0), G('jelly', 6, 2, 6, 1), G('flyer', 16, 0.5, 10, 0))
    ],
    terrain: {
      seed: 77031245,
      shore: shore5,
      sea: [...shore5, [-40, 1320], [760, 1320]],
      houses: [[650, 330, 0.85], [100, 920, 0.8]],
      fences: [[590, 380, 3], [40, 960, 2]],
      jetties: [[655, 690, 0.5], [400, 1020, 1.4]],
      lighthouse: [250, 300],
      clear: [[600, 760, 70], [320, 990, 70]],
      pines: 0.3
    },
    mapPos: [220, 720]
  },
  {
    id: 6,
    name: '雾港',
    desc: '大雾笼罩了旧港口，敌人从西岸和南岸摸过来。章鱼巫师躲在雾里喷墨，留意它们。',
    startGold: 380,
    lives: 20,
    firstPrep: 30,
    paths: [
      [[80, 725], [190, 700], [280, 760], [260, 870], [350, 950], [470, 910], [530, 810], [470, 710], [460, 610], [560, 530], [590, 430], [520, 300]],
      [[380, 1160], [410, 1060], [480, 990], [540, 890], [530, 810], [470, 710], [460, 610], [560, 530], [590, 430], [520, 300]]
    ],
    plots: [[160, 800], [360, 830], [180, 590], [340, 660], [600, 980], [620, 720], [360, 540], [670, 560], [470, 420], [650, 320], [215, 985], [560, 1080]],
    flags: [[60, 650], [470, 1110]],
    heroStart: [520, 380],
    waves: [
      wv('雾里的脚步', 1.76, 1.4, G('crab', 10, 1.1, 0.5, 0), G('loach', 10, 0.7, 3, 1)),
      wv('墨色迷雾', 2, 1.5, G('octo', 4, 3, 0.5, 0), G('crab', 10, 1.0, 2, 1)),
      wv('雾中鳍影', 2.24, 1.6, G('shark', 3, 3, 0.5, 1), G('jelly', 3, 3, 3, 0), G('loach', 12, 0.5, 5, 0)),
      wv('看不清的翅膀', 2.48, 1.7, G('flyer', 10, 0.6, 0.5, 0), G('turtle', 4, 3, 2, 1)),
      wv('潮湿的甲壳', 2.8, 1.8, G('turtle', 6, 2.4, 0.5, 0), G('jelly', 4, 3, 3, 0), G('octo', 3, 3, 4, 1)),
      wv('雾港夜袭', 3.12, 1.9, G('shark', 5, 2.2, 0.5, 0), G('loach', 18, 0.4, 0.5, 1), G('crab', 12, 0.7, 6, 1)),
      wv('海雾翻涌', 3.44, 2.05, G('flyer', 8, 0.6, 0.5, 1), G('octo', 4, 2.5, 2, 0), G('jelly', 4, 2.5, 4, 1), G('turtle', 4, 2.5, 8, 0)),
      wv('鲨与龟', 3.84, 2.2, G('turtle', 6, 2, 0.5, 1), G('shark', 6, 2, 2, 0), G('crab', 14, 0.6, 6, 1)),
      wv('雾中合唱', 4.24, 2.35, G('jelly', 8, 1.5, 0.5, 0), G('octo', 5, 2.2, 1, 1), G('loach', 20, 0.4, 6, 0), G('flyer', 8, 0.6, 8, 1)),
      wv('浓雾', 4.64, 2.5, G('turtle', 8, 1.8, 0.5, 0), G('shark', 6, 2, 2, 1), G('jelly', 5, 2, 4, 0), G('flyer', 8, 0.6, 9, 0)),
      wv('雾散之前', 5.12, 2.65, G('shark', 8, 1.6, 0.5, 1), G('turtle', 6, 2, 1, 0), G('octo', 5, 2, 5, 0), G('crab', 18, 0.5, 8, 1)),
      wv('港口最后一夜', 5.6, 2.8, G('turtle', 8, 1.6, 0.5, 0), G('turtle', 6, 1.8, 2, 1), G('jelly', 6, 2, 4, 0), G('shark', 8, 1.5, 6, 1), G('flyer', 11, 0.6, 10, 0))
    ],
    terrain: {
      seed: 31415926,
      mood: 'fog',
      shore: shore6,
      sea: [...shore6, [-40, 1320]],
      houses: [[160, 330, 0.85], [660, 880, 0.8]],
      fences: [[200, 370, 3], [620, 930, 2]],
      jetties: [[55, 740, 2.6], [380, 1190, 1.9]],
      lighthouse: [520, 300],
      clear: [[60, 640, 70], [470, 1100, 70]],
      pines: 0.4
    },
    mapPos: [190, 540]
  },
  {
    id: 7,
    name: '黄昏峭壁',
    desc: '灯塔建在悬崖下的海角，敌人从北边峭壁绕下来，东边还有一条近路，别让它们抄近道！',
    startGold: 400,
    lives: 20,
    firstPrep: 30,
    paths: [
      [[370, 190], [260, 200], [160, 270], [150, 380], [260, 440], [340, 530], [260, 620], [150, 680], [140, 800], [230, 880], [350, 900], [450, 960], [540, 1010]],
      [[520, 630], [440, 700], [440, 800], [350, 900], [450, 960], [540, 1010]]
    ],
    plots: [[270, 320], [150, 170], [440, 560], [240, 540], [60, 600], [240, 740], [80, 880], [330, 800], [360, 690], [300, 1000], [430, 1060]],
    flags: [[380, 280], [580, 690]],
    heroStart: [470, 900],
    waves: [
      wv('夕阳下的螃蟹', 2.33, 1.5, G('crab', 12, 1.0, 0.5, 0), G('loach', 6, 0.8, 8, 1)),
      wv('峭壁上的影子', 2.62, 1.6, G('flyer', 8, 0.6, 0.5, 0), G('crab', 8, 1.0, 4, 1)),
      wv('抄近路', 2.92, 1.7, G('shark', 3, 3, 0.5, 1), G('octo', 3, 3, 1, 0), G('crab', 12, 0.8, 4, 0)),
      wv('晚潮', 3.3, 1.8, G('turtle', 5, 2.6, 0.5, 0), G('jelly', 4, 3, 2, 0), G('loach', 12, 0.5, 6, 1)),
      wv('余晖', 3.69, 1.9, G('shark', 4, 2.5, 0.5, 0), G('flyer', 10, 0.6, 2, 1), G('jelly', 4, 2.5, 5, 0)),
      wv('石阶', 4.08, 2.0, G('turtle', 6, 2.2, 0.5, 0), G('octo', 4, 2.5, 3, 0), G('crab', 12, 0.7, 4, 1)),
      wv('两头堵', 4.57, 2.15, G('shark', 5, 2, 0.5, 1), G('loach', 22, 0.35, 0.5, 0), G('jelly', 4, 2.5, 6, 0)),
      wv('落日飞鱼', 5.05, 2.3, G('flyer', 13, 0.6, 0.5, 0), G('flyer', 8, 0.7, 4, 1), G('turtle', 5, 2.4, 6, 0)),
      wv('崖下的鲨', 5.54, 2.45, G('shark', 8, 1.6, 0.5, 0), G('jelly', 5, 2, 3, 0), G('crab', 10, 0.7, 6, 1)),
      wv('暮色合围', 6.12, 2.6, G('turtle', 8, 1.8, 0.5, 0), G('octo', 5, 2, 3, 0), G('shark', 4, 2, 6, 1), G('flyer', 8, 0.6, 8, 0)),
      wv('天快黑了', 6.71, 2.75, G('jelly', 8, 1.4, 0.5, 0), G('shark', 8, 1.5, 2, 0), G('loach', 16, 0.4, 4, 1), G('turtle', 6, 2, 9, 0)),
      wv('将军归来', 7.29, 2.9, G('turtle', 6, 2, 0.5, 0), G('boss', 1, 1, 5, 0), G('jelly', 6, 2, 8, 0), G('shark', 6, 1.8, 10, 1), G('flyer', 10, 0.6, 14, 0))
    ],
    terrain: {
      seed: 90817263,
      mood: 'dusk',
      shore: shore7,
      sea: [...shore7, [760, -40]],
      houses: [[680, 960, 0.85], [60, 300, 0.8]],
      fences: [[620, 1010, 2], [20, 340, 2]],
      jetties: [[395, 175, -0.6], [545, 605, -0.8]],
      lighthouse: [540, 1010],
      clear: [[380, 270, 70], [580, 680, 70]],
      pines: 0.45
    },
    mapPos: [400, 530]
  },
  {
    id: 8,
    name: '最后的灯火',
    desc: '深夜，三面海岸同时亮起敌人的火把。守住最后一座灯塔，深海的将军会带着卫队登陆。',
    startGold: 450,
    lives: 20,
    firstPrep: 32,
    paths: [
      [[110, 760], [220, 800], [290, 880], [360, 820], [360, 700], [260, 630], [250, 520], [360, 450], [450, 380], [360, 300]],
      [[360, 1080], [340, 960], [290, 880], [360, 820], [360, 700], [260, 630], [250, 520], [360, 450], [450, 380], [360, 300]],
      [[610, 760], [500, 800], [430, 880], [360, 820], [360, 700], [470, 630], [480, 520], [360, 450], [450, 380], [360, 300]]
    ],
    plots: [[200, 700], [520, 700], [170, 890], [230, 970], [490, 970], [360, 560], [140, 550], [590, 550], [170, 410], [560, 420], [250, 300], [540, 300]],
    flags: [[100, 680], [460, 1080], [620, 680]],
    heroStart: [360, 380],
    waves: [
      wv('三处火光', 1.82, 1.6, G('crab', 6, 1.2, 0.5, 0), G('crab', 6, 1.2, 1, 1), G('crab', 6, 1.2, 1.5, 2)),
      wv('黑水', 2.03, 1.7, G('loach', 12, 0.5, 0.5, 0), G('jelly', 3, 3, 2, 1), G('loach', 12, 0.5, 0.5, 2)),
      wv('夜鳍', 2.24, 1.8, G('shark', 3, 3, 0.5, 0), G('shark', 3, 3, 0.5, 2), G('octo', 3, 3, 4, 1)),
      wv('夜空', 2.45, 1.9, G('flyer', 8, 0.6, 0.5, 1), G('turtle', 4, 3, 1, 0), G('turtle', 4, 3, 1, 2)),
      wv('潮声', 2.73, 2.0, G('crab', 12, 0.7, 0.5, 0), G('jelly', 4, 2.5, 2, 2), G('shark', 4, 2.5, 4, 1), G('loach', 12, 0.5, 6, 2)),
      wv('无月之夜', 3.01, 2.1, G('octo', 4, 2.5, 0.5, 0), G('octo', 4, 2.5, 0.5, 2), G('flyer', 8, 0.6, 4, 1), G('jelly', 4, 2.5, 6, 1)),
      wv('铁甲夜行', 3.29, 2.25, G('turtle', 6, 2.2, 0.5, 1), G('turtle', 4, 2.4, 2, 0), G('shark', 5, 2, 4, 2), G('crab', 12, 0.6, 8, 0)),
      wv('三面潮水', 3.64, 2.4, G('loach', 16, 0.4, 0.5, 0), G('loach', 16, 0.4, 0.5, 2), G('jelly', 6, 2, 3, 1), G('flyer', 8, 0.6, 6, 0)),
      wv('暗礁', 3.99, 2.55, G('shark', 6, 1.8, 0.5, 1), G('turtle', 5, 2.2, 1, 2), G('octo', 4, 2.5, 3, 0), G('jelly', 4, 2.5, 7, 2)),
      wv('将军的先锋', 4.34, 2.7, G('crab', 14, 0.6, 0.5, 0), G('boss', 1, 1, 4, 1), G('flyer', 8, 0.6, 8, 2), G('jelly', 4, 2.5, 10, 1)),
      wv('满潮', 4.76, 2.85, G('turtle', 6, 2, 0.5, 0), G('turtle', 6, 2, 0.5, 2), G('shark', 6, 1.8, 4, 1), G('jelly', 6, 2, 6, 1)),
      wv('海雾里的歌', 5.18, 3.0, G('jelly', 6, 1.8, 0.5, 0), G('jelly', 6, 1.8, 0.5, 2), G('octo', 5, 2, 3, 1), G('loach', 22, 0.35, 6, 1), G('flyer', 10, 0.6, 8, 0)),
      wv('黎明前', 5.6, 3.15, G('shark', 7, 1.6, 0.5, 0), G('shark', 7, 1.6, 0.5, 2), G('turtle', 6, 2, 4, 1), G('crab', 16, 0.5, 8, 1)),
      wv('最黑的时刻', 6.02, 3.3, G('turtle', 7, 1.8, 0.5, 0), G('turtle', 7, 1.8, 0.5, 2), G('jelly', 6, 2, 3, 1), G('flyer', 12, 0.6, 6, 1), G('octo', 5, 2, 9, 0)),
      wv('深海将军', 6.44, 3.5, G('crab', 14, 0.6, 0.5, 1), G('boss', 1, 1, 3, 0), G('boss', 1, 1, 9, 2), G('shark', 8, 1.6, 6, 1), G('jelly', 6, 2, 10, 1), G('flyer', 11, 0.6, 14, 0))
    ],
    terrain: {
      seed: 20261031,
      mood: 'night',
      shore: shore8,
      sea: [...shore8, [760, 1320], [-40, 1320]],
      houses: [[90, 250, 0.85], [660, 200, 0.85]],
      fences: [[120, 290, 3], [580, 240, 3]],
      jetties: [[80, 770, 3.0], [360, 1110, 1.57], [640, 770, 0.1]],
      lighthouse: [360, 300],
      clear: [[100, 670, 70], [460, 1070, 70], [620, 670, 70]],
      pines: 0.35
    },
    mapPos: [330, 330]
  }
];
