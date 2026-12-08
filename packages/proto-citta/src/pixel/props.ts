import type Phaser from 'phaser';
import { Pix, shade } from './pix';
import { fill, pixTexture } from './rooms';

/** Oggetti in mano ai personaggi: campanella dello spogliatoio e pendolino del salotto TV. */
export function ensureProps(scene: Phaser.Scene): void {
  if (scene.textures.exists('prop-bell')) return;
  const bell = new Pix(11, 12);
  const gold = 0xf2c555;
  fill(bell, 4, 0, 3, 3, 0x8a5a36);
  for (let y = 3; y < 10; y++) {
    const w = Math.min(4, 1 + Math.floor((y - 3) / 1.5));
    for (let x = 5 - w; x <= 5 + w; x++)
      bell.set(x, y, x >= 5 + w - 1 ? shade(gold, 0.75) : x <= 5 - w + 1 ? shade(gold, 1.2) : gold);
  }
  fill(bell, 4, 10, 3, 1, 0x6b5428);
  pixTexture(scene, 'prop-bell', bell.outlined());

  const pend = new Pix(7, 30);
  for (let y = 0; y < 22; y++) pend.set(3, y, 0xd9d4bf);
  for (let y = 22; y < 29; y++) {
    const w = y < 26 ? Math.floor((y - 22) / 1.4) + 1 : 29 - y;
    for (let x = 3 - w; x <= 3 + w; x++) pend.set(x, y, x > 3 ? 0xc99a3b : 0xf2c555);
  }
  pixTexture(scene, 'prop-pendulum', pend.outlined());
}
