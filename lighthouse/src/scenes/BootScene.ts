import Phaser from 'phaser';
import { buildTextures } from '../art/textures';
import { setupCamera, ensureTerrain } from './common';
import { loadManifest } from '../art/manifest';
import { loadUi } from '../ui/kit';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    setupCamera(this);
    const t = this.add.text(360, 640, '正在准备…', { fontSize: '28px', color: '#fff8e8' }).setOrigin(0.5);
    loadUi(this).then(() => loadManifest(this)).then(() => {
      buildTextures(this);
      ensureTerrain(this, 0);
      t.destroy();
      this.scene.start('Title');
    });
  }
}
