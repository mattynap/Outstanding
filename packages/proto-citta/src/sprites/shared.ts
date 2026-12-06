import type Phaser from 'phaser';
import { buildAtlas, type Atlas } from './atlas';
import type { Kit } from './palette';
import { addKitTexture } from './texture';

let atlas: Atlas | undefined;

/** L'atlante si costruisce una volta sola e serve a tutte le scene. */
export function kitTexture(textures: Phaser.Textures.TextureManager, key: string, kit: Kit): void {
  atlas ??= buildAtlas();
  addKitTexture(textures, key, atlas, kit);
}
