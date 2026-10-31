export interface Progress { stars: Record<string, number>; sfx: boolean; music: boolean; tech: Record<string, number>; eggs: Record<string, boolean>; }

const KEY = 'lhw_progress_v2';

export function loadProgress(): Progress {
  const def: Progress = { stars: {}, sfx: true, music: true, tech: {}, eggs: {} };
  try {
    const s = localStorage.getItem(KEY);
    if (s) return Object.assign(def, JSON.parse(s));
  } catch (e) { /* 隐私模式等情况下读不到存档，用默认值 */ }
  return def;
}

export function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* 写入失败不影响游戏 */ }
}
