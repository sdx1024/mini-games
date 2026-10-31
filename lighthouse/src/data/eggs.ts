/* 彩蛋：第一次发现奖励 1 颗科技星 */
export interface EggDef { id: string; name: string; desc: string; hint: string; }
export const EGGS: EggDef[] = [
  { id: 'party', name: '灯塔派对', desc: '连点灯塔 5 次，灯光变成彩虹色', hint: '灯塔好像很怕痒……' },
  { id: 'whale', name: '路过的鲸鱼', desc: '海面偶尔会有鲸鱼喷水，趁它还没潜下去点它', hint: '战斗间隙多看看海面' },
  { id: 'bottle', name: '漂流瓶', desc: '灯塔小路的海边漂着一封老守望人的信', hint: '第一关的浅水里漂着什么东西' },
  { id: 'cat', name: '渔村的猫', desc: '渔村码头有只在屋檐下晒太阳的猫', hint: '渔村里有个懒洋洋的小家伙' },
  { id: 'snow', name: '山顶初雪', desc: '在选关地图上连点最高的雪山 3 次', hint: '地图上最高的那座山' },
  { id: 'ghost', name: '雾中的船', desc: '雾港的海面上漂着一艘若隐若现的旧船，连点 3 次它会敲响船钟', hint: '大雾里，海上好像有什么东西在漂' }
];
