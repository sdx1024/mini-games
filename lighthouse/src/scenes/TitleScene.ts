import Phaser from 'phaser';
import { setupCamera, ensureTerrain, saveSettings } from './common';
import { img, text, uiTex, titleTex, makeButton } from '../ui/kit';
import { RES } from '../art/textures';
import { AU } from '../audio/sfx';

export function dimTex(scene: Phaser.Scene, key: string, c0: string, c1: string) {
  return uiTex(scene, key, 720, 1280, c => {
    const g = c.createRadialGradient(360, 540, 80, 360, 640, 960);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    c.fillStyle = g; c.fillRect(0, 0, 720, 1280);
  }, 0);
}

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    setupCamera(this);
    const tk = ensureTerrain(this, 0);
    this.add.image(0, 0, tk).setOrigin(0, 0).setScale(1 / RES);
    img(this, 0, 0, dimTex(this, 'dim_title', 'rgba(10,26,34,0.35)', 'rgba(6,16,22,0.82)'));
    const title = img(this, 360, 300, titleTex(this, '灯塔守望', 90)).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 310, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    text(this, 360, 372, 'LIGHTHOUSE  WATCH', 24, '#bfe8f2');
    text(this, 360, 440, '涨潮了，深海的东西正在爬上岸。', 26, '#fdf4dc');
    text(this, 360, 482, '守住通往灯塔的每一条小路。', 26, '#fdf4dc');
    makeButton(this, 220, 600, 280, 88, '开始游戏', '#d2553f', 38, () => {
      AU.init();
      AU.horn();
      this.scene.start('Map');
    });
    const snd = makeButton(this, 170, 730, 180, 62, AU.sfxOn ? '音效 开' : '音效 关', '#3f6a80', 22, () => {
      AU.init(); AU.sfxOn = !AU.sfxOn; saveSettings();
      snd.label.setText(AU.sfxOn ? '音效 开' : '音效 关');
      if (AU.sfxOn) AU.coin();
    });
    const mus = makeButton(this, 370, 730, 180, 62, AU.musicOn ? '音乐 开' : '音乐 关', '#3f6a80', 22, () => {
      AU.init(); AU.musicOn = !AU.musicOn; saveSettings();
      mus.label.setText(AU.musicOn ? '音乐 开' : '音乐 关');
    });
    text(this, 360, 900, '点石台建塔 · 拖动守望人去支援', 21, '#cfe8ef');
    text(this, 360, 936, '三关战役，用星星记录你的战绩', 21, '#cfe8ef');
    this.input.once('pointerdown', () => AU.init());
  }
  update() {
    AU.intensity = 0;
    AU.scheduleMusic();
  }
}
