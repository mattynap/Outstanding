/**
 * Esporta in PNG la grafica che il prototipo città disegna dal codice, così la prova Godot usa
 * le stesse immagini. Da lanciare dalla radice: pnpm exec tsx packages/proto-godot/tools/export-assets.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { CAST_LOOK } from '../../proto-citta/src/pixel/cast';
import { HAIRS, SKINS, ensurePlayer, textTexture } from '../../proto-citta/src/pixel/pixel-art';
import { ensureBust } from '../../proto-citta/src/pixel/pixel-people';
import { ensureProps } from '../../proto-citta/src/pixel/props';
import { ensurePlace } from '../../proto-citta/src/pixel/rooms';
import { buildAtlas } from '../../proto-citta/src/sprites/atlas';
import {
  DEFENDER_KIT,
  HOME_KIT,
  KEEPER_KIT,
  MATE_KIT,
  paletteColors,
  type Kit,
} from '../../proto-citta/src/sprites/palette';
import { STORY_SIGNS } from '../../proto-citta/src/text/story.it';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
mkdirSync(OUT, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}
function png(name: string, w: number, h: number, rgba: Uint8Array): void {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++)
    raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  const file = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(join(OUT, `${name}.png`), file);
  console.log(`${name}.png ${w}x${h}`);
}

/* Atlanti dei calciatori: indici di palette colorati con la divisa. */
const atlas = buildAtlas();
function kit(name: string, k: Kit): void {
  const pal = paletteColors(k).map((hex) => {
    const h = hex.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? 0 : 255);
  });
  const rgba = new Uint8Array(atlas.width * atlas.height * 4);
  atlas.pixels.forEach((p, i) => rgba.set(pal[p]!, i * 4));
  png(name, atlas.width, atlas.height, rgba);
}
kit('kit_player', HOME_KIT);
kit('kit_mate', MATE_KIT);
kit('kit_keeper', KEEPER_KIT);
kit('kit_defender', DEFENDER_KIT);

/* Pixel art delle scene: una scena finta raccoglie ciò che il codice disegnerebbe sulle tele. */
const made = new Map<string, { w: number; h: number; rgba: Uint8Array }>();
const scene = {
  textures: {
    exists: (key: string) => made.has(key),
    createCanvas(key: string, w: number, h: number) {
      const rgba = new Uint8Array(w * h * 4);
      made.set(key, { w, h, rgba });
      const ctx = {
        imageSmoothingEnabled: false,
        fillStyle: '#000000',
        fillRect(x0: number, y0: number, rw: number, rh: number) {
          const c = parseInt(this.fillStyle.slice(1), 16);
          for (let y = y0; y < y0 + rh; y++)
            for (let x = x0; x < x0 + rw; x++)
              if (x >= 0 && y >= 0 && x < w && y < h)
                rgba.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, 255], (y * w + x) * 4);
        },
      };
      return { getContext: () => ctx, add() {}, refresh() {} };
    },
  },
  anims: { create() {} },
} as never;

const save = (key: string, name: string) => {
  const t = made.get(key);
  if (!t) throw new Error(`texture ${key} non disegnata`);
  png(name, t.w, t.h, t.rgba);
};
const OURS = parseInt(HOME_KIT.shirt[1].slice(1), 16);
save(ensurePlace(scene, 'street', OURS), 'place_street');
save(ensureBust(scene, CAST_LOOK.rival), 'bust_rival');
save(
  ensurePlayer(scene, { shirt: 0xe0567a, shorts: 0x2a2335, skin: SKINS[1], hair: HAIRS[0] }),
  'kid',
);
ensureProps(scene);
for (const p of ['phone', 'ball', 'flash']) save(`prop-${p}`, `prop_${p}`);
save(textTexture(scene, STORY_SIGNS.viral, 0xe0567a), 'sign_viral');
