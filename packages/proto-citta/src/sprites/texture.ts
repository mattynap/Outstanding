import type Phaser from 'phaser';
import type { Atlas } from './atlas';
import { FRAME_H, FRAME_W } from './figure';
import { paletteColors, type Kit } from './palette';

function rgba(hex: string): [number, number, number, number] {
  const h = hex.replace('#', '');
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), a];
}

/** Colora l'atlante con una divisa e lo registra come texture con un frame per posa. */
export function addKitTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  atlas: Atlas,
  kit: Kit,
): void {
  if (textures.exists(key)) return;
  const pal = paletteColors(kit).map(rgba);
  const canvas = document.createElement('canvas');
  canvas.width = atlas.width;
  canvas.height = atlas.height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(atlas.width, atlas.height);
  for (let i = 0; i < atlas.pixels.length; i++) img.data.set(pal[atlas.pixels[i]!]!, i * 4);
  ctx.putImageData(img, 0, 0);
  const tex = textures.addCanvas(key, canvas);
  if (!tex) throw new Error(`texture ${key} non creata`);
  for (const [name, p] of atlas.frames) tex.add(name, 0, p.x, p.y, FRAME_W, FRAME_H);
}
