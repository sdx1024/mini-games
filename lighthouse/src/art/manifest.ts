import Phaser from 'phaser';
import { hasInline } from '../util/assets';

/* 素材清单：public/assets/manifest.json 里登记的图片会替换程序画的占位图形。
   没有这个文件时游戏照常使用占位图形。格式见 public/assets/README.md */
export interface ArtEntry {
  file: string;
  frameWidth?: number;
  frameHeight?: number;
  frames?: number;
  fps?: number;
  anchor?: [number, number];
  scale?: number;
}

export const ART: Record<string, ArtEntry> = {};
export const artKey = (name: string) => 'art_' + name;
export const art = (name: string) => ART[name] || null;

export async function loadManifest(scene: Phaser.Scene) {
  if (hasInline) return;
  let list: Record<string, ArtEntry> = {};
  try {
    const r = await fetch('assets/manifest.json', { cache: 'no-cache' });
    if (!r.ok) return;
    list = await r.json();
  } catch (e) {
    return;
  }
  const names = Object.keys(list).filter(n => !n.startsWith('_') && list[n] && list[n].file);
  if (!names.length) return;
  for (const n of names) {
    const e = list[n];
    if (e.frameWidth && e.frameHeight) scene.load.spritesheet(artKey(n), 'assets/' + e.file, { frameWidth: e.frameWidth, frameHeight: e.frameHeight });
    else scene.load.image(artKey(n), 'assets/' + e.file);
  }
  await new Promise<void>(res => {
    scene.load.once('complete', () => res());
    scene.load.on('loaderror', (f: any) => console.warn('素材加载失败：', f.src));
    scene.load.start();
  });
  for (const n of names) if (scene.textures.exists(artKey(n))) ART[n] = list[n];
}
