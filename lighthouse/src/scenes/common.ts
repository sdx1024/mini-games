import Phaser from 'phaser';
import { RES } from '../art/textures';
import { buildTerrain, buildBackdrop } from '../art/terrain';
import { Game } from '../sim/game';
import { LEVELS } from '../data/levels';
import { AU } from '../audio/sfx';
import { loadProgress, saveProgress, type Progress } from '../util/save';

export function setupCamera(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(RES).setScroll(0, 0);
}

export const progress: Progress = loadProgress();
AU.sfxOn = progress.sfx;
AU.musicOn = progress.music;
export function saveSettings() {
  progress.sfx = AU.sfxOn;
  progress.music = AU.musicOn;
  saveProgress(progress);
}

const backdrops: Record<number, string> = {};
/* 生成某一关的地形贴图（只生成一次），并把模糊版设置成网页背景，电脑宽屏两侧不再是空白 */
export function ensureTerrain(scene: Phaser.Scene, levelIdx: number) {
  const key = 'terrain_' + LEVELS[levelIdx].id;
  if (!scene.textures.exists(key)) {
    const cv = buildTerrain(new Game(LEVELS[levelIdx]), RES);
    scene.textures.addCanvas(key, cv);
    backdrops[levelIdx] = buildBackdrop(cv).toDataURL();
  }
  const bg = document.getElementById('bg');
  if (bg && backdrops[levelIdx]) bg.style.backgroundImage = `url(${backdrops[levelIdx]})`;
  return key;
}

export function isUnlocked(idx: number) {
  return idx === 0 || (progress.stars[LEVELS[idx - 1].id] || 0) > 0;
}

/* ---------- 科技星和彩蛋 ---------- */
import { techSpent } from '../data/tech';
export function starsEarned() {
  return LEVELS.reduce((s, L) => s + (progress.stars[L.id] || 0), 0) + Object.keys(progress.eggs || {}).filter(k => progress.eggs[k]).length;
}
export function starsAvailable() {
  return starsEarned() - techSpent(progress.tech || {});
}
/* 记录彩蛋，第一次发现返回 true */
export function findEgg(id: string) {
  progress.eggs = progress.eggs || {};
  if (progress.eggs[id]) return false;
  progress.eggs[id] = true;
  saveProgress(progress);
  return true;
}
