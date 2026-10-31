import Phaser from 'phaser';
import { setupCamera, ensureTerrain, saveSettings } from './common';
import { img, text, uiTex, titleTex, makeButton } from '../ui/kit';
import { RES } from '../art/textures';
import { AU } from '../audio/sfx';
import { parchTex } from '../ui/kit';
import { CREDITS } from '../data/credits';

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
    AU.setTrack('menu');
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
      AU.init(); AU.musicOn = !AU.musicOn; saveSettings(); AU.applyMusic();
      mus.label.setText(AU.musicOn ? '音乐 开' : '音乐 关');
    });
    makeButton(this, 270, 812, 180, 56, '鸣谢', '#6b5a3a', 22, () => { AU.init(); AU.snap(); this.showCredits(); });
    text(this, 360, 920, '点石台建塔 · 拖动守望人去支援', 21, '#cfe8ef');
    text(this, 360, 956, '八关战役，雾港、黄昏和深夜等你守护', 21, '#cfe8ef');
    this.input.once('pointerdown', () => AU.init());
  }
  showCredits() {
    const c = this.add.container(0, 0).setDepth(100);
    c.add(img(this, 0, 0, dimTex(this, 'dim_credits', 'rgba(6,16,22,0.7)', 'rgba(4,10,14,0.92)')));
    const blocker = this.add.zone(0, 0, 720, 1280).setOrigin(0, 0).setInteractive();
    c.add(blocker);
    const x = 50, y = 110, w = 620, h = 1010;
    c.add(img(this, x, y, parchTex(this, w, h)));
    c.add(text(this, 360, y + 52, '素材鸣谢', 34, '#5a3a1a', 'center', false));
    c.add(text(this, 360, y + 92, '以下素材来自 OpenGameArt.org，感谢各位作者', 17, '#7a6040', 'center', false));
    let yy = y + 140;
    for (const g of CREDITS) {
      c.add(text(this, x + 40, yy, g.group, 24, '#8a3a20', 'left', false));
      yy += 38;
      for (const [title, author, lic] of g.items) {
        c.add(text(this, x + 56, yy, title, 19, '#4a3018', 'left', false));
        c.add(text(this, x + w - 40, yy, lic, 16, '#3f6a80', 'right', false));
        c.add(text(this, x + 56, yy + 25, author, 16, '#7a6040', 'left', false));
        yy += 58;
      }
      yy += 10;
    }
    c.add(text(this, 360, y + h - 120, '地图、其余塔和角色等美术为本作原创', 17, '#7a6040', 'center', false));
    c.add(text(this, 360, y + h - 92, '完整信息见项目中的 CREDITS.md', 17, '#7a6040', 'center', false));
    const b = makeButton(this, 270, y + h - 70, 180, 56, '关闭', '#3f6a80', 24, () => { b.zone.destroy(); c.destroy(true); });
    b.cont.setDepth(101); b.zone.setDepth(102);
    c.add(b.cont);
  }
  update() {
    AU.intensity = 0;
    AU.scheduleMusic();
  }
}
