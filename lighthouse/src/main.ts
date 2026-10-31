import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { MapScene } from './scenes/MapScene';
import { GameScene } from './scenes/GameScene';
import { TechScene } from './scenes/TechScene';
import { RES } from './art/textures';
import { AU } from './audio/sfx';

const game = new Phaser.Game({
  type: location.search.includes('canvas') ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'app',
  backgroundColor: '#0b2b3a',
  width: 720 * RES,
  height: 1280 * RES,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  render: { antialias: true, powerPreference: 'high-performance' },
  scene: [BootScene, TitleScene, MapScene, GameScene, TechScene]
});

(window as any).__game = game;
(window as any).__res = RES;
(window as any).__audio = AU;
