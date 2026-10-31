// @ts-nocheck
import Phaser from 'phaser';
import { RES } from '../art/textures';
import { assetUrl, hasInline } from '../util/assets';
import { panel, roundBtn, parchment, drawKeeperFace, menuIconDraw, drawHeart, drawCoinIcon, bigTitle, rr, ell, OL, hexMix, shade } from '../art/draw';

export const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';
export const INK = '#2b1d16';

/* 画一张界面用的贴图（逻辑尺寸 w×h，左上角为原点），已存在就直接复用 */
export function uiTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, pad = 8) {
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((w + pad * 2) * RES); cv.height = Math.ceil((h + pad * 2) * RES);
  const c = cv.getContext('2d');
  c.scale(RES, RES); c.translate(pad, pad);
  draw(c);
  const t = scene.textures.addCanvas(key, cv);
  t.get().customPivot = true;
  t.get().pivotX = pad / (w + pad * 2);
  t.get().pivotY = pad / (h + pad * 2);
  return key;
}
export function img(scene: Phaser.Scene, x: number, y: number, key: string, frame?: string) {
  const i = scene.add.image(x, y, key, frame);
  i.setScale(1 / RES);
  if (i.frame.customPivot) i.setOrigin(i.frame.pivotX, i.frame.pivotY);
  return i;
}
export function text(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color = '#fff8e8', align: 'center' | 'left' | 'right' = 'center', outline = true, weight = '700') {
  const t = scene.add.text(x, y, s, {
    fontFamily: FONT, fontSize: size + 'px', fontStyle: weight === '700' ? 'bold' : 'normal', color,
    stroke: outline ? INK : undefined, strokeThickness: outline ? Math.max(2, size * 0.22) : 0, resolution: RES * 1.5, align
  });
  t.setOrigin(align === 'center' ? 0.5 : align === 'left' ? 0 : 1, 0.5);
  return t;
}

/* Ravenmore 界面素材（CC-BY 3.0，作者 Ravenmore，dycha.net）。加载失败时退回程序画法 */
export const RV_FILES = ['panel_light', 'panel_dark', 'header', 'bar_frame', 'bar_fill_red', 'skull', 'side_button'];
export function rv(scene: Phaser.Scene, name: string) {
  const k = 'rv_' + name;
  return scene.textures.exists(k) ? (scene.textures.get(k).getSourceImage() as HTMLImageElement) : null;
}
/* CraftPix「Stone Tower Defense」素材（OGA-BY 3.0）：火焰炮台、火球、爆炸。加载失败时退回程序画法 */
export const CP_FILES = ['fire1', 'fire2', 'fire3', 'fireball', 'boom0', 'boom1', 'boom2', 'boom3', 'boom4', 'boom5', 'boom6', 'boom7'];
export const hasTex = (scene: Phaser.Scene, key: string) => scene.textures.exists(key);

const UI_SETS: [string, string, string[]][] = [['rv_', 'ui/ravenmore/', RV_FILES], ['cp_', 'art/craftpix/', CP_FILES]];
export function loadUi(scene: Phaser.Scene) {
  const all = UI_SETS.flatMap(([pre, dir, names]) => names.map(n => [pre + n, dir + n + '.png']));
  if (hasInline) {
    /* Phaser 的加载器不接受 data: 地址，内嵌图片自己解码后再登记 */
    return Promise.all(all.map(([key, path]) => new Promise<void>(res => {
      const url = assetUrl(path);
      if (!url.startsWith('data:')) { res(); return; }
      const im = new Image();
      im.onload = () => { if (!scene.textures.exists(key)) scene.textures.addImage(key, im); res(); };
      im.onerror = () => res();
      im.src = url;
    }))).then(() => {});
  }
  return new Promise<void>(res => {
    all.forEach(([key, path]) => scene.load.image(key, path));
    scene.load.once('complete', () => res());
    scene.load.start();
  });
}
/* 九宫格：四个角按比例 k 缩放、不变形，四条边和中间拉伸 */
export function nine(c, im, ins, x, y, w, h, k) {
  let [l, t, r, b] = ins;
  k = Math.min(k, w / (l + r), h / (t + b));
  const W = im.width, H = im.height;
  const sx = [0, l, W - r, W], sy = [0, t, H - b, H];
  const dx = [x, x + l * k, x + w - r * k, x + w], dy = [y, y + t * k, y + h - b * k, y + h];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const sw = sx[i + 1] - sx[i], sh = sy[j + 1] - sy[j], dw = dx[i + 1] - dx[i], dh = dy[j + 1] - dy[j];
    if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c.drawImage(im, sx[i], sy[j], sw, sh, dx[i], dy[j], dw + 0.5, dh + 0.5);
  }
}
function shadowBox(c, w, h, R) { c.fillStyle = 'rgba(10,6,2,0.38)'; rr(c, 2, 5, w, h, R); c.fill(); }

export const panelTex = (s, w, h, col = '#4a3424') => {
  const im = h >= 40 ? rv(s, 'panel_dark') : null;
  if (im) return uiTex(s, `rvpanel_${w}x${h}`, w, h, c => { shadowBox(c, w, h, 8); nine(c, im, [20, 20, 20, 20], 0, 0, w, h, 0.5); });
  return uiTex(s, `panel_${w}x${h}_${col}`, w, h, c => panel(c, 0, 0, w, h, col));
};
export const roundTex = (s, r, col) => uiTex(s, `round_${r}_${col}`, r * 2 + 10, r * 2 + 12, c => roundBtn(c, r + 5, r + 5, r, col, false));
export const parchTex = (s, w, h, R = 14) => {
  const im = rv(s, 'panel_light');
  if (im) return uiTex(s, `rvparch_${w}x${h}`, w, h, c => { shadowBox(c, w, h, 10); nine(c, im, [32, 32, 32, 32], 0, 0, w, h, 0.55); });
  return uiTex(s, `parch_${w}x${h}`, w, h, c => parchment(c, 0, 0, w, h, R));
};
export const faceTex = (s, r) => uiTex(s, `face_${r}`, r * 2, r * 2, c => drawKeeperFace(c, r, r, r));
export const iconTex = (s, kind) => {
  if (kind === 'firework' && s.textures.exists('cp_fire1')) {
    const im = s.textures.get('cp_fire1').getSourceImage() as HTMLImageElement;
    return uiTex(s, 'icon_firework_cp', 40, 40, c => {
      const k = 44 / Math.max(im.width, im.height);
      c.drawImage(im, 20 - im.width * k / 2, 24 - im.height * k / 2, im.width * k, im.height * k);
    });
  }
  return uiTex(s, `icon_${kind}`, 40, 40, c => menuIconDraw(c, kind, 20, 20, 20));
};
export const heartTex = (s) => uiTex(s, 'heart', 36, 36, c => drawHeart(c, 18, 18, 17, '#e04a5a'));
export const coinTex = (s, r = 16) => uiTex(s, 'coinui_' + r, r * 2 + 4, r * 2 + 4, c => drawCoinIcon(c, r + 2, r + 2, r));
export const titleTex = (s, str, size, c1?, c2?) => {
  const w = Math.ceil(str.length * size * 1.08 + size * 0.6), h = Math.ceil(size * 1.5);
  return uiTex(s, `title_${str}_${size}_${c1 || ''}`, w, h, c => bigTitle(c, str, w / 2, h / 2, size, c1, c2), 10);
};
export function btnTex(s, w, h, col) {
  return uiTex(s, `btn_${w}x${h}_${col}`, w, h, c => {
    const R = Math.min(16, h * 0.3);
    const rim = c.createLinearGradient(0, 0, 0, h);
    rim.addColorStop(0, '#f0d488'); rim.addColorStop(0.5, '#c79a45'); rim.addColorStop(1, '#7f5a1e');
    c.fillStyle = 'rgba(10,6,2,0.4)'; rr(c, 2, 6, w, h, R); c.fill();
    c.fillStyle = rim; rr(c, 0, 0, w, h, R); c.fill();
    c.strokeStyle = OL; c.lineWidth = 2.6; c.stroke();
    const ig = c.createLinearGradient(0, 4, 0, h - 4);
    ig.addColorStop(0, hexMix(col, 0.22)); ig.addColorStop(0.55, col); ig.addColorStop(1, hexMix(col, -0.3));
    c.fillStyle = ig; rr(c, 4, 4, w - 8, h - 8, R - 3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.20)'; rr(c, 9, 7, w - 18, (h - 8) * 0.32, Math.min(8, R - 4)); c.fill();
  });
}
export function ribbonTex(s) {
  const im = rv(s, 'header');
  if (im) return uiTex(s, 'rvribbon', 580, 100, c => { nine(c, im, [64, 30, 64, 34], 0, 0, 580, 100, 0.9); });
  return uiTex(s, 'ribbon', 580, 100, c => {
    c.translate(290, 4);
    const tail = (sg) => {
      c.beginPath();
      c.moveTo(sg * 218, 14); c.lineTo(sg * 282, 14); c.lineTo(sg * 262, 46); c.lineTo(sg * 282, 78); c.lineTo(sg * 218, 78); c.closePath();
      c.fillStyle = '#8a2a20'; c.fill(); c.strokeStyle = OL; c.lineWidth = 2.6; c.stroke();
      c.beginPath(); c.moveTo(sg * 218, 78); c.lineTo(sg * 236, 92); c.lineTo(sg * 236, 70); c.closePath();
      c.fillStyle = '#5a1a12'; c.fill(); c.stroke();
    };
    tail(-1); tail(1);
    c.fillStyle = 'rgba(10,6,2,0.4)'; rr(c, -233, 6, 472, 84, 10); c.fill();
    const g = c.createLinearGradient(0, 0, 0, 84);
    g.addColorStop(0, '#d8503c'); g.addColorStop(0.6, '#b8382a'); g.addColorStop(1, '#8a2a20');
    c.fillStyle = g; rr(c, -236, 0, 472, 84, 10); c.fill();
    c.strokeStyle = OL; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#e8c050'; c.lineWidth = 2; rr(c, -228, 7, 456, 70, 7); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, -226, 9, 452, 22, 6); c.fill();
  });
}
export function warFlagTex(s) {
  return uiTex(s, 'warflag', 70, 100, c => {
    const x = 34, y = 88;
    c.fillStyle = 'rgba(20,15,5,0.35)'; ell(c, x - 24, y + 20 - 18, 12, 4); c.fill();
    c.beginPath(); c.moveTo(x - 26, y + 2); c.lineTo(x - 26, y - 82);
    c.strokeStyle = OL; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#7a5530'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#c9a24a'; ell(c, x - 26, y - 84, 3.5, 3.5); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.3; c.stroke();
    const flag = () => { c.beginPath(); c.moveTo(x - 26, y - 78); c.quadraticCurveTo(x, y - 74, x + 30, y - 80); c.lineTo(x + 22, y - 59); c.lineTo(x + 30, y - 38); c.quadraticCurveTo(x, y - 34, x - 26, y - 38); c.closePath(); };
    shade(c, flag, '#c23b2c', 'rgba(60,0,0,0.3)', 'rgba(255,220,200,0.18)', x, y - 58, 2.2);
    c.strokeStyle = '#e8c050'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x - 22, y - 73); c.quadraticCurveTo(x, y - 69, x + 22, y - 74); c.stroke();
    c.beginPath(); c.moveTo(x - 22, y - 43); c.quadraticCurveTo(x, y - 39, x + 22, y - 44); c.stroke();
  }, 4);
}

/* 带按下效果的矩形按钮 */
export function makeButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, col: string, size: number, onClick: () => void) {
  const cont = scene.add.container(x, y);
  const bg = img(scene, 0, 0, btnTex(scene, w, h, col));
  const t = text(scene, w / 2, h / 2 + 1, label, size);
  cont.add([bg, t]);
  const zone = scene.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', () => { cont.y = y + 3; });
  zone.on('pointerout', () => { cont.y = y; });
  zone.on('pointerup', () => { cont.y = y; onClick(); });
  return { cont, zone, label: t, setVisible(v: boolean) { cont.setVisible(v); zone.setVisible(v); if (v) zone.setInteractive(); else zone.disableInteractive(); } };
}
