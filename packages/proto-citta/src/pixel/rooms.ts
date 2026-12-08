import type Phaser from 'phaser';
import type { PlaceKind } from '../sim/career/story-content';
import { Pix, glyphs, shade } from './pix';
import { canvas } from './pixel-art';

/** Le scene della trama sono inquadrature strette: 160×96 pixel d'arte a zoom 3. */
export const ROOM_W = 160;
export const ROOM_H = 96;
export const ROOM_ZOOM = 3;

/* ------------------------------------------------------------------ strumenti */

/** Valori pseudo casuali fissi: lo stesso luogo è sempre uguale. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function fill(
  p: Pix,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c: number | ((x: number, y: number) => number),
) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) p.set(x, y, typeof c === 'number' ? c : c(x, y));
}

/** Crea la texture una volta sola: il disegno resta puro, qui si tocca la tela. */
export function pixTexture(scene: Phaser.Scene, key: string, p: Pix): string {
  if (scene.textures.exists(key)) return key;
  const { tex, ctx } = canvas(scene, key, p.w, p.h);
  p.blit(ctx, 0, 0);
  tex.refresh();
  return key;
}

function mix(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) & 255;
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

/** Soglia del retino ordinato: le sfumature diventano puntinato, come nella pixel art a mano. */
const dither = (x: number, y: number) => (BAYER[y & 3]![x & 3]! + 0.5) / 16;

/** Sfumatura a gradini fra i colori dati, con retino al passaggio. */
function ramp(x: number, y: number, t: number, colors: readonly number[]): number {
  const pos = Math.max(0, Math.min(1, t)) * (colors.length - 1);
  const i = Math.floor(pos);
  return colors[Math.min(colors.length - 1, pos - i > dither(x, y) ? i + 1 : i)]!;
}

/** Luce a gradini: il fattore si arrotonda a passi fissi col retino, niente sfumature lisce. */
function lit(x: number, y: number, color: number, f: number, step = 0.12): number {
  const q = f / step;
  const k = Math.floor(q) + (q - Math.floor(q) > dither(x, y) ? 1 : 0);
  return shade(color, k * step);
}

function stamp(p: Pix, text: string, x0: number, y0: number, color: number, low = color) {
  const g = glyphs(text, color, low);
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const c = g.get(x, y);
      if (c >= 0) p.set(x0 + x, y0 + y, c);
    }
  return g.w;
}

/* ------------------------------------------------------------------ fondali portati dall'app */

function paintLocker(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  fill(p, 0, 0, ROOM_W, 62, (x, y) => (x % 8 === 0 || y % 8 === 0 ? 0xcfc6ad : 0xe9e2cf));
  for (let i = 0; i < 5; i++) {
    const x0 = 4 + i * 31;
    fill(p, x0, 6, 28, 56, 0x6e4528);
    fill(p, x0 + 2, 8, 24, 52, 0x8a5a36);
    fill(p, x0 + 2, 8, 24, 1, 0xa7744a);
    for (let v = 0; v < 3; v++) fill(p, x0 + 8, 12 + v * 2, 12, 1, 0x5a3820);
    // Maglia appesa al gancio.
    fill(p, x0 + 13, 20, 2, 2, 0xc9c5a8);
    const shirt = i === 2 ? 0xf6f1e3 : ours;
    for (let y = 0; y < 14; y++) {
      const w = y < 4 ? 6 + y : 5;
      fill(p, x0 + 14 - w, 22 + y, w * 2, 1, y > 10 ? shade(shirt, 0.82) : shirt);
    }
    fill(p, x0 + 12, 22, 4, 2, shade(shirt, 0.6));
  }
  fill(p, 0, 62, ROOM_W, 34, (x, y) => ((x + (y - 62) * 2) % 20 === 0 ? 0x4c6676 : 0x3d5566));
  fill(p, 0, 62, ROOM_W, 2, 0x2b3d4a);
  return p;
}

function paintPress(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  fill(p, 0, 0, ROOM_W, ROOM_H, (_x, y) => (y < 30 ? 0x16365a : 0x13304d));
  const words = ['CALCIO', 'STAMPA'];
  for (let row = 0; row < 5; row++)
    for (let col = -1; col < 5; col++) {
      const g = glyphs(words[(row + col + 8) % 2]!, 0x2b4c70);
      const x = col * 44 + (row % 2 ? 22 : 0) + Math.floor((44 - g.w) / 2);
      for (let y = 0; y < g.h; y++)
        for (let gx = 0; gx < g.w; gx++)
          if (g.get(gx, y) >= 0) p.set(x + gx, row * 14 + 3 + y, 0x2b4c70);
    }
  // Tavolo: piano in legno e telo con il colore del club.
  fill(p, 0, 62, ROOM_W, 4, (x) => (x % 23 === 0 ? 0xa97b4c : 0xc89a62));
  fill(p, 0, 66, ROOM_W, 30, (x, y) =>
    x % 14 < 2 ? shade(ours, 0.75) : y > 90 ? shade(ours, 0.8) : ours,
  );
  fill(p, 0, 66, ROOM_W, 1, shade(ours, 0.6));
  fill(p, 64, 71, 32, 9, 0xf6f1e3);
  const plate = glyphs('MISTER', 0x13304d);
  for (let y = 0; y < plate.h; y++)
    for (let x = 0; x < plate.w; x++)
      if (plate.get(x, y) >= 0) p.set(80 - Math.floor(plate.w / 2) + x, 72 + y, 0x13304d);
  return p;
}

function paintStudio(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  fill(p, 0, 0, ROOM_W, ROOM_H, (x, y) => {
    const beam = Math.abs(x - 30 - y * 0.4) < 6 || Math.abs(x - 130 + y * 0.4) < 6;
    const base = y < 48 ? 0x1a2340 : 0x151c33;
    return beam ? shade(base, 1.35) : x % 20 === 0 ? shade(base, 0.85) : base;
  });
  // Maxischermo.
  fill(p, 14, 4, 132, 44, 0x0a0f1c);
  fill(p, 16, 6, 128, 40, (x, y) => ((x + y) % 4 === 0 ? 0x123f63 : 0x0f3a5c));
  const vs = glyphs('VS', 0xf6f1e3);
  for (let y = 0; y < vs.h; y++)
    for (let x = 0; x < vs.w; x++)
      if (vs.get(x, y) >= 0) p.set(80 - Math.floor(vs.w / 2) + x, 22 + y, 0xf6f1e3);
  // Bancone lucido con striscia luminosa.
  fill(p, 0, 64, ROOM_W, 32, (x, y) =>
    y < 66 ? 0xf4f6f8 : y < 70 ? 0xdfe4e8 : y < 72 ? ours : x % 16 === 0 ? 0xb9c1c8 : 0xcfd6dc,
  );
  return p;
}

/* ------------------------------------------------------------------ campetto di quartiere */

const DUSK = [0x2b2d5c, 0x4a3a72, 0x7d4776, 0xb8566d, 0xe2775e, 0xf4a965] as const;

interface Block {
  x: number;
  w: number;
  top: number;
  wall: number;
  shutter: number;
}

const BLOCKS: readonly Block[] = [
  { x: -3, w: 38, top: 9, wall: 0xd9a066, shutter: 0x3f6b4f },
  { x: 35, w: 34, top: 19, wall: 0xc97b6b, shutter: 0x6b4a32 },
  { x: 69, w: 36, top: 5, wall: 0xd8c9a6, shutter: 0x3f6b4f },
  { x: 129, w: 34, top: 13, wall: 0xb9835a, shutter: 0x2f4f6b },
];

function paintBlock(p: Pix, b: Block, rnd: () => number) {
  const dark = shade(b.wall, 0.72);
  const glow = 0xffd27a;
  fill(p, b.x, b.top, b.w, 62 - b.top, (x, y) => {
    // Il tramonto scalda il lato sinistro, la destra resta in ombra.
    if (x >= b.x + b.w - 3) return dark;
    return (x + y) % 9 === 0 ? shade(b.wall, 0.94) : b.wall;
  });
  fill(p, b.x, b.top, b.w, 1, shade(b.wall, 1.18));
  fill(p, b.x - 1, b.top + 1, b.w + 2, 1, shade(b.wall, 0.6));
  // Antenne e cisterna sul tetto.
  const ax = b.x + 6 + Math.floor(rnd() * (b.w - 14));
  for (let y = b.top - 6; y < b.top; y++) p.set(ax, y, 0x2a2335);
  fill(p, ax - 2, b.top - 5, 5, 1, 0x2a2335);
  fill(p, ax - 1, b.top - 3, 3, 1, 0x2a2335);
  if (b.w > 34) fill(p, b.x + b.w - 11, b.top - 4, 6, 4, (x) => (x % 2 ? 0x3b3048 : 0x4a3d58));
  for (let fy = b.top + 4; fy < 50; fy += 8) {
    for (let fx = b.x + 3; fx < b.x + b.w - 5; fx += 7) {
      const on = rnd() < 0.32;
      fill(p, fx, fy, 3, 4, (_x, y) => (on ? (y === fy ? 0xfff0b8 : glow) : 0x3a3350));
      p.set(fx - 1, fy, b.shutter);
      p.set(fx - 1, fy + 1, b.shutter);
      p.set(fx + 3, fy, shade(b.shutter, 0.8));
      p.set(fx + 3, fy + 1, shade(b.shutter, 0.8));
      fill(p, fx - 1, fy + 4, 5, 1, shade(b.wall, 0.62));
      if (rnd() < 0.25) p.set(fx + Math.floor(rnd() * 3), fy + 3, 0x4c8a4a);
    }
    // Ringhiera del balcone a ogni piano.
    for (let x = b.x + 1; x < b.x + b.w - 3; x++) if (x % 2 === 0) p.set(x, fy + 6, dark);
  }
}

function paintStreet(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  const rnd = seeded(23);
  fill(p, 0, 0, ROOM_W, 62, (x, y) => ramp(x, y, y / 44, DUSK));
  // Sole basso fra i palazzi.
  for (let y = 18; y < 46; y++)
    for (let x = 100; x < 136; x++) {
      const d = Math.hypot(x - 117, y - 31);
      if (d < 8) p.set(x, y, d < 6.5 ? 0xffe6a8 : 0xffc978);
      else if (d < 14 && dither(x, y) < (14 - d) / 10) p.set(x, y, 0xf7b56c);
    }
  // Seconda fila di palazzi, solo sagome viola.
  for (let x = 0; x < ROOM_W; x++) {
    const gap = x > 104 && x < 130 ? 10 : 0;
    const top = 22 + gap + (Math.floor(x / 13) % 3) * 4 + (Math.floor(x / 29) % 2) * 3;
    for (let y = top; y < 62; y++) {
      const win = y > top + 2 && y % 5 === 0 && x % 4 === 1 && (x * 7 + y) % 11 < 3;
      p.set(x, y, win ? 0xe8b86a : x % 13 === 12 ? 0x463056 : 0x553a64);
    }
  }
  for (const b of BLOCKS) paintBlock(p, b, rnd);
  // Panni stesi fra il primo e il secondo palazzo.
  p.line(30, 27, 40, 29, () => 0x2a2335);
  const clothes = [0xf6f1e3, ours, 0x6fa8dc, 0xe0567a];
  clothes.forEach((c, i) => fill(p, 31 + i * 2 + (i > 1 ? 1 : 0), 28 + (i > 1 ? 1 : 0), 2, 3, c));

  // Rete metallica del campetto con muretto alla base.
  const poles = [1, 41, 119, 158];
  for (let y = 16; y < 54; y++)
    for (let x = 0; x < ROOM_W; x++) {
      const m = (((x + y) % 6) + 6) % 6 === 0 || (((x - y) % 6) + 6) % 6 === 0;
      if (m) p.set(x, y, mix(p.get(x, y), 0xc6ccd0, y < 18 ? 0.9 : 0.4));
    }
  fill(p, 0, 16, ROOM_W, 2, (_x, y) => (y === 16 ? 0xb4bcc2 : 0x6f777e));
  for (const px of poles) fill(p, px, 14, 2, 40, (x) => (x === px ? 0xa9b1b7 : 0x5d656c));
  fill(p, 0, 53, ROOM_W, 9, (x, y) => {
    if (y === 53) return 0xb9b2a6;
    const stain = (x * 31 + y * 17) % 23 === 0;
    return stain ? 0x7a746b : y > 59 ? 0x857f76 : 0x9b948a;
  });
  // Scritta sul muretto, a spray.
  const tagX = 122;
  const g = glyphs('FORZA', ours, shade(ours, 0.78)).outlined(0x2a2335);
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const c = g.get(x, y);
      if (c >= 0) p.set(tagX + x, 54 + y, c);
    }
  fill(p, 9, 56, 3, 3, 0x6fa8dc);
  p.set(13, 55, 0x6fa8dc);

  // Porta da calcetto, verniciata e un po' arrugginita.
  const white = 0xeeeae0;
  for (let y = 36; y < 62; y++)
    for (let x = 6; x < 36; x++)
      if ((x + y) % 3 === 0) p.set(x, y, mix(p.get(x, y), 0xdad6cc, 0.5));
  fill(p, 5, 35, 32, 2, (x) => (x % 7 === 3 ? 0xb06a3a : white));
  fill(p, 5, 35, 2, 27, (_x, y) => (y % 9 === 4 ? 0xb06a3a : white));
  fill(p, 35, 35, 2, 27, (_x, y) => (y % 8 === 2 ? 0xb06a3a : shade(white, 0.82)));

  // Cemento: lastre, crepe, linee consumate e ombra della rete.
  fill(p, 0, 62, ROOM_W, 34, (x, y) => {
    const n = rnd();
    const base = ramp(x, y, (y - 62) / 34, [0xa39a8e, 0x948c82, 0x837c74]);
    const joint = y === 72 || y === 86 || Math.round(80 + ((x - 80) * 34) / (y - 40)) % 40 === 0;
    if (joint) return shade(base, 0.82);
    const shadow = y < 69 && ((x + y * 2) % 6 === 0 || (x - y * 2 + 600) % 6 === 0);
    if (shadow) return shade(base, 0.86);
    return n < 0.07 ? shade(base, 1.08) : n > 0.94 ? shade(base, 0.9) : base;
  });
  fill(p, 0, 62, ROOM_W, 1, 0x6d665e);
  for (let a = 0; a < 180; a += 1) {
    const x = Math.round(80 + 46 * Math.cos((a * Math.PI) / 180));
    const y = Math.round(102 - 22 * Math.sin((a * Math.PI) / 180));
    if (y < ROOM_H && dither(x, y) < 0.75) p.set(x, y, 0xe6e1d6);
  }
  for (let x = 0; x < ROOM_W; x++) if (dither(x, 66) < 0.7) p.set(x, 66, 0xe6e1d6);
  for (const [sx, sy, len] of [
    [20, 76, 14],
    [134, 80, 11],
    [60, 90, 9],
  ] as const) {
    let x = sx;
    let y = sy;
    for (let i = 0; i < len; i++) {
      p.set(x, y, 0x6a645c);
      x += 1;
      y += rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : -1;
    }
  }
  return p;
}

/* ------------------------------------------------------------------ sala arrivi */

function paintAirport(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  // Soffitto con faretti.
  fill(p, 0, 0, ROOM_W, 6, (x, y) =>
    y === 5 ? 0x4b535e : x % 20 === 10 && y === 3 ? 0xfff6d6 : 0x353c46,
  );
  // Vetrata sulla pista.
  fill(p, 0, 6, ROOM_W, 38, (x, y) => {
    if (y >= 37) return y === 37 ? 0x9aa0a6 : (x + y) % 7 === 0 ? 0x7d838a : 0x8a9097;
    const sky = ramp(x, y, (y - 6) / 31, [0x6fb3e0, 0x8ec6ea, 0xb4daf2, 0xd6edf8]);
    // Riflessi obliqui sul vetro.
    const glint = (x - y * 0.6 + 200) % 52 < 3;
    return glint ? mix(sky, 0xffffff, 0.45) : sky;
  });
  // Aereo parcheggiato: muso a destra, deriva col colore di casa a sinistra.
  fill(p, 4, 29, 68, 7, (_x, y) => (y === 29 ? 0xffffff : y > 33 ? 0xcfd6dc : 0xf2f4f6));
  for (let x = 72; x < 80; x++) {
    const cut = Math.round(((x - 72) / 8) ** 2 * 4);
    fill(p, x, 29 + cut, 1, 7 - cut - Math.floor(cut / 2), (_x, y) =>
      y > 33 ? 0xcfd6dc : 0xf2f4f6,
    );
  }
  fill(p, 73, 30, 3, 1, 0x2b3a4c);
  for (let x = 14; x < 68; x += 3) p.set(x, 31, 0x3a4a5c);
  fill(p, 4, 33, 68, 1, ours);
  for (let y = 13; y < 29; y++) {
    const x0 = 3 + Math.round((y - 13) * 0.1);
    const x1 = 9 + Math.round((y - 13) * 0.8);
    fill(p, x0, y, x1 - x0, 1, (x) => (x > x1 - 3 ? 0xd2d8de : y > 17 && y < 22 ? ours : 0xeef1f4));
  }
  fill(p, 2, 27, 10, 2, 0xdfe4e8);
  fill(p, 28, 35, 26, 2, 0xb3bcc4);
  fill(p, 34, 37, 8, 3, (x) => (x === 34 ? 0x5a636c : 0x8a949d));
  // Montanti della vetrata.
  for (let x = 0; x < ROOM_W; x += 32)
    fill(p, x, 6, 2, 38, (mx) => (mx === x ? 0x5a626c : 0x3b434d));
  fill(p, 0, 24, ROOM_W, 1, 0x4b535e);

  // Parete sotto la vetrata: porta scorrevole degli arrivi e cartellone luminoso.
  fill(p, 0, 44, ROOM_W, 18, (x, y) => (y === 44 ? 0xeef0f2 : x % 16 === 0 ? 0xc3c8ce : 0xd8dce1));
  fill(p, 4, 44, 36, 18, 0x4b535e);
  fill(p, 6, 46, 15, 16, (x, y) => ((x + y) % 5 === 0 ? 0xcfe6f2 : 0xa9c9db));
  fill(p, 23, 46, 15, 16, (x, y) => ((x + y) % 5 === 0 ? 0xcfe6f2 : 0xa9c9db));
  fill(p, 21, 46, 2, 16, 0x2b313b);
  fill(p, 8, 37, 28, 7, 0x1f8a4c);
  stamp(p, 'USCITA', 9, 37, 0xf6f1e3);
  fill(p, 120, 46, 34, 13, (_x, y) => (y < 50 ? ours : shade(ours, 0.78)));
  fill(p, 119, 45, 36, 1, 0x8a929b);
  fill(p, 119, 59, 36, 1, 0x8a929b);
  for (let x = 124; x < 150; x += 1) if ((x * 3) % 7 < 3) p.set(x, 54, 0xf6f1e3);
  fill(p, 124, 51, 10, 2, 0xf6f1e3);

  // Tabellone appeso al soffitto.
  p.line(52, 0, 52, 4, () => 0x2b313b);
  p.line(107, 0, 107, 4, () => 0x2b313b);
  fill(p, 46, 4, 68, 24, 0x2b313b);
  fill(p, 47, 5, 66, 22, (_x, y) => (y % 7 === 4 ? 0x0e1116 : 0x14181f));
  stamp(p, 'ARRIVI', 49, 4, 0xf2b632, 0xd99a1f);
  fill(p, 103, 6, 7, 3, 0xf2b632);
  p.set(106, 5, 0xf2b632);
  p.set(106, 9, 0xf2b632);
  const rows = ['MILANO', 'NAPOLI'];
  rows.forEach((city, i) => {
    const y = 11 + i * 7;
    const w = stamp(p, city, 49, y, 0xffd86b, 0xf2b632);
    for (let k = 0; k < 4; k++) fill(p, 49 + w + 4 + k * 4, y + 3, 3, 1, 0xffd86b);
    fill(p, 106, y + 2, 4, 3, i === 0 ? 0x4ad66d : 0xff6b4a);
  });

  // Pavimento lucido a grandi lastre, con il riflesso della vetrata.
  fill(p, 0, 62, ROOM_W, 34, (x, y) => {
    const row = y < 70 ? 0 : y < 81 ? 1 : 2;
    const col = Math.floor((80 + ((x - 80) * 30) / (y - 32)) / 24);
    const base = (row + col) % 2 ? 0xc4c8cd : 0xd2d5d9;
    const seam = y === 70 || y === 81 || Math.round(80 + ((x - 80) * 30) / (y - 32)) % 24 === 0;
    if (seam) return shade(base, 0.86);
    const reflect = Math.round(80 + ((x - 80) * 30) / (y - 32)) % 32 < 2 && dither(x, y) < 0.5;
    return reflect ? shade(base, 0.9) : y < 66 && dither(x, y) < 0.4 ? 0xe6eaee : base;
  });
  fill(p, 0, 62, ROOM_W, 1, 0x8a929b);

  // Transenne con nastro teso fra i paletti.
  const belt = 0x2f5d8a;
  const posts = [8, 44, 116, 152];
  for (let i = 0; i < posts.length - 1; i++) {
    if (i === 1) continue;
    const a = posts[i]!;
    const b = posts[i + 1]!;
    for (let x = a + 2; x < b; x++) {
      const sag = Math.round(Math.sin(((x - a) / (b - a)) * Math.PI) * 2);
      p.set(x, 63 + sag, belt);
      p.set(x, 64 + sag, shade(belt, 0.7));
    }
  }
  for (const x of posts) {
    fill(p, x, 61, 2, 17, (px, y) => (y === 61 ? 0x5a626c : px === x ? 0xf2f4f6 : 0x8a949d));
    fill(p, x - 3, 78, 8, 2, (_px, y) => (y === 78 ? 0xb3bcc4 : 0x5a626c));
    fill(p, x - 2, 80, 6, 1, 0x9aa3ac);
  }
  // Valigia lasciata accanto alla porta.
  fill(p, 30, 66, 9, 12, (x, y) => (x === 38 ? 0x6b3a2a : y === 70 ? 0x5a2f22 : 0x8a4a34));
  fill(p, 33, 64, 3, 2, 0x2b313b);
  return p;
}

/* ------------------------------------------------------------------ tunnel dello stadio */

const VP_X = 80;
const VP_Y = 42;
const HOLE_W = 16;
const HOLE_H = 15;
const RING = 0.18;

/** Quello che si vede dalla bocca del tunnel: tribuna, fari e prato, abbagliati dalla luce. */
function pitchView(x: number, y: number, ou: number, ov: number, ours: number): number {
  let c: number;
  if (ov < 0.16) {
    const tower = Math.abs(ou - 0.16) < 0.08 || Math.abs(ou - 0.84) < 0.08;
    c = tower && ov < 0.1 ? 0xffffff : 0xdfe8ee;
  } else if (ov < 0.5) {
    const tier = Math.floor((ov - 0.16) * 30);
    const seat = (x * 7 + y * 13 + tier * 5) % 9;
    c = y % 2 ? 0x8a99a8 : seat < 3 ? ours : seat < 5 ? 0xf6f1e3 : seat < 6 ? 0x6fa8dc : 0x7b8a99;
  } else if (ov < 0.58) c = (x + Math.floor(y / 2)) % 8 < 4 ? ours : 0xf6f1e3;
  else if (Math.abs(ov - 0.66) < 0.03) c = 0xffffff;
  else c = Math.floor((ov - 0.58) * 20) % 2 ? 0x6cbf62 : 0x7ccf70;
  return mix(c, 0xfffbe8, 0.3);
}

function paintTunnel(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  const wallBase = 0x55606e;
  const band = shade(ours, 0.9);
  for (let y = 0; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) {
      const u = (x + 0.5 - VP_X) / HOLE_W;
      const v = (y + 0.5 - VP_Y) / HOLE_H;
      if (Math.abs(u) <= 1 && Math.abs(v) <= 1) {
        p.set(x, y, pitchView(x, y, (u + 1) / 2, (v + 1) / 2, ours));
        continue;
      }
      const d = Math.max(Math.abs(u), Math.abs(v));
      const z = 1 / d;
      const wall = Math.abs(u) >= Math.abs(v);
      // Anelli di struttura a distanza costante: in prospettiva si addensano verso la luce.
      const out = wall ? 1 / (Math.abs(u) + 1 / HOLE_W) : 1 / (Math.abs(v) + 1 / HOLE_H);
      const ring = Math.floor(z / RING) !== Math.floor(out / RING);
      let c: number;
      if (wall) {
        const t = v / Math.abs(u);
        if (Math.abs(t + 0.08) < 0.035) c = 0xc9d1d8;
        else if (t > 0.12 && t < 0.32) c = band;
        else if (t >= 0.32) c = 0x3b4450;
        else c = Math.floor(z / (RING / 3)) % 2 ? shade(wallBase, 1.06) : wallBase;
        if (ring) c = shade(c, 0.7);
      } else if (v < 0) {
        const s = u / Math.abs(v);
        const lamp = Math.abs(s) < 0.22 && (z / RING) % 1 > 0.3 && (z / RING) % 1 < 0.7;
        c = lamp ? 0xfff3c4 : ring ? 0x262b33 : 0x343b45;
      } else {
        const s = u / Math.abs(v);
        const runner = Math.abs(s) < 0.5;
        c = runner ? (Math.abs(s) > 0.44 ? 0xd8dccf : 0x2f6b45) : 0x2c323a;
        if (ring && !runner) c = shade(c, 0.8);
        // Riflesso della luce sul pavimento.
        if (Math.abs(s) < 0.18 && dither(x, y) < z * 0.9) c = mix(c, 0xfff6d8, 0.35);
      }
      const light = 0.32 + 1.05 * Math.pow(z, 0.8);
      c = c === 0xfff3c4 ? c : lit(x, y, c, light);
      // Alone abbagliante intorno alla bocca del tunnel.
      if (d < 1.28 && dither(x, y) < (1.28 - d) / 0.28) c = mix(c, 0xfff8e0, 0.55);
      p.set(x, y, c);
    }
  return p;
}

/* ------------------------------------------------------------------ ingresso */

const PAINTERS: Record<PlaceKind, (ours: number) => Pix> = {
  street: paintStreet,
  locker: paintLocker,
  press: paintPress,
  tv: paintStudio,
  airport: paintAirport,
  tunnel: paintTunnel,
  // provvisorio: fondale in arrivo (blocco 9b)
  trattoria: paintLocker,
  // provvisorio: fondale in arrivo (blocco 9b)
  podium: paintTunnel,
};

/** Fondale di un luogo: puro, nessun Phaser né DOM, utile anche ai test. */
export function paintPlace(place: PlaceKind, ours: number): Pix {
  return PAINTERS[place](ours);
}

export function ensurePlace(scene: Phaser.Scene, place: PlaceKind, ours: number): string {
  const key = `place-${place}-${ours}`;
  if (scene.textures.exists(key)) return key;
  return pixTexture(scene, key, paintPlace(place, ours));
}
