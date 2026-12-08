import type Phaser from 'phaser';
import type { PlaceKind } from '../sim/career/story-content';
import { EMPTY, Pix, glyphs, shade } from './pix';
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

/** Come `ramp`, ma il retino resta in una fascia stretta fra un colore e l'altro: superfici più calme. */
function bands(x: number, y: number, t: number, colors: readonly number[], soft = 0.25): number {
  const pos = Math.max(0, Math.min(1, t)) * (colors.length - 1);
  const i = Math.floor(pos);
  const k = (pos - i - (1 - soft)) / soft;
  return colors[Math.min(colors.length - 1, k > dither(x, y) ? i + 1 : i)]!;
}

/** Luce a gradini: il fattore si arrotonda a passi fissi col retino, niente sfumature lisce. */
function lit(x: number, y: number, color: number, f: number, step = 0.12): number {
  const q = f / step;
  const k = Math.floor(q) + (q - Math.floor(q) > dither(x, y) ? 1 : 0);
  return shade(color, k * step);
}

function stamp(p: Pix, text: string, x0: number, y0: number, color: number, low = color) {
  const g = glyphs(text, color, low);
  blit(p, g, x0, y0);
  return g.w;
}

/** Copia una griglia sul fondale, saltando i pixel vuoti. */
function blit(p: Pix, src: Pix, x0: number, y0: number) {
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y);
      if (c !== EMPTY) p.set(x0 + x, y0 + y, c);
    }
}

/** Ombra portata: scurisce quello che c'è sotto, piena al centro e a retino verso il bordo. */
function shadow(p: Pix, cx: number, cy: number, rx: number, ry: number, f = 0.72) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1 && p.get(x, y) !== EMPTY && dither(x, y) < 1.5 - d)
        p.set(x, y, shade(p.get(x, y), f));
    }
}

/** Ombra rettangolare a retino: `amount` è la parte di pixel scuriti. */
function darken(p: Pix, x0: number, y0: number, w: number, h: number, amount: number, f = 0.8) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (p.get(x, y) !== EMPTY && dither(x, y) < amount) p.set(x, y, shade(p.get(x, y), f));
}

/** Cifre minute per numeri di maglia e borracce: il carattere comune non le ha. */
const DIGITS: Record<string, readonly string[]> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '9': ['.#.', '#.#', '.##', '..#', '.#.'],
};

function digit(p: Pix, d: string, x0: number, y0: number, color: number, scale = 1) {
  DIGITS[d]!.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] === '#') fill(p, x0 + x * scale, y0 + y * scale, scale, scale, color);
  });
}

/**
 * Rettangolo dove la regia mette i busti in primo piano (al centro, sopra tavoli e panche):
 * i fondali qui restano sfondo, senza i colori più chiari del primo piano.
 */
export const BUST_ZONE = { x: 58, y: 24, w: 44, h: 38 } as const;

/* ------------------------------------------------------------------ spogliatoio */

/** Panca di legno segnata da anni di tacchetti: la stessa nel fondale e in primo piano. */
export function paintBench(): Pix {
  const p = new Pix(ROOM_W, 18);
  const rnd = seeded(5);
  fill(p, 0, 0, ROOM_W, 6, (x, y) =>
    y === 0 ? 0xc89a62 : x % 31 === 0 ? 0x8a5a36 : y === 5 ? 0x936641 : 0xa97b4c,
  );
  // Graffi chiari col bordo scuro, qualche tacca sullo spigolo.
  for (let i = 0; i < 16; i++) {
    const x = 3 + Math.floor(rnd() * 152);
    const y = 1 + Math.floor(rnd() * 3);
    const len = 2 + Math.floor(rnd() * 5);
    const slope = rnd() < 0.5 ? 0 : 1;
    for (let k = 0; k < len; k++) {
      const yy = y + (slope && k > len / 2 ? 1 : 0);
      p.set(x + k, yy, 0xd8b07a);
      p.set(x + k, yy + 1, 0x8a5a36);
    }
  }
  for (let i = 0; i < 9; i++) p.set(4 + Math.floor(rnd() * 152), 0, 0x8a5a36);
  fill(p, 0, 6, ROOM_W, 2, 0x6e4528);
  for (const x of [10, 75, 145]) fill(p, x, 8, 4, 10, (lx) => (lx === x ? 0x5a3c28 : 0x4a3020));
  return p;
}

const LOCKERS = [40, 70, 100, 130] as const;

/** Scarpino infangato visto di lato, punta a destra: tomaia chiara, suola nera, fango. */
function boot(p: Pix, x0: number, y0: number, rnd: () => number) {
  // Tomaia alta due righe con i lacci, fascia, suola nera coi tacchetti: si legge anche nel buio.
  const rows = ['..###....', '.######..', '#########', '#########'];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#') continue;
      const mud = rnd() < (y === 3 ? 0.35 : y === 2 ? 0.2 : 0.08);
      let c = y === 3 ? 0x1b1b1f : y === 2 ? 0xb9b2a6 : y === 0 ? 0xfbf8f0 : 0xeeeae0;
      if (y === 1 && (x === 3 || x === 5)) c = 0x1b1b1f;
      p.set(x0 + x, y0 + y, mud ? 0x6b5434 : c);
    }
  });
  for (let x = 1; x < 9; x += 2) p.set(x0 + x, y0 + 4, 0x8a8f9a);
}

function paintLocker(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  const rnd = seeded(41);
  // Soffitto col neon al centro: l'unica luce, le piastrelle scuriscono verso gli angoli.
  fill(p, 0, 0, ROOM_W, 4, (_x, y) => (y === 3 ? 0x6e6a5e : 0x8f8670));
  fill(p, 52, 1, 56, 2, (_x, y) => (y === 1 ? 0xfff6d6 : 0xf0e6c0));
  fill(p, 50, 3, 60, 1, 0x5a5648);
  fill(p, 0, 4, ROOM_W, 58, (x, y) => {
    const t = Math.hypot((x - 80) / 1.6, y - 2) / 72;
    const grout = x % 8 === 0 || y % 8 === 4;
    return ramp(x, y, t, grout ? [0xd8cfb6, 0xcfc6ad, 0xb5ab90] : [0xf3ecdb, 0xe9e2cf, 0xd6cdb5]);
  });
  // Tubo dell'acqua lungo il muro, sopra la lavagna.
  fill(p, 0, 5, 40, 2, (_x, y) => (y === 5 ? 0xa9b1b7 : 0x6f777e));
  for (const x of [6, 30]) fill(p, x, 4, 2, 4, 0x5d656c);

  // Lavagna tattica appesa, con la sua ombra sulle piastrelle.
  darken(p, 5, 11, 33, 25, 0.75, 0.78);
  fill(p, 3, 9, 33, 25, (x, y) =>
    x === 3 || y === 9 ? 0xc9d0d6 : x === 35 || y === 33 ? 0x6f777e : 0xa9b1b7,
  );
  fill(p, 4, 10, 31, 22, (x, y) => ((x * 7 + y * 3) % 23 === 0 ? 0xe3ddd0 : 0xf6f1e3));
  // Metà campo a pennarello sbiadito: X rosse, cerchi blu, frecce.
  for (let i = 0; i < 27; i++) {
    if (i % 3 === 0) continue;
    p.set(6 + i, 12, 0xbfcfc4);
    p.set(6 + i, 29, 0xbfcfc4);
    if (i < 18) {
      p.set(6, 12 + i, 0xbfcfc4);
      p.set(32, 12 + i, 0xbfcfc4);
    }
  }
  for (let y = 18; y < 24; y++) p.set(32 - (y === 18 || y === 23 ? 1 : 2), y, 0xbfcfc4);
  for (const [x, y] of [
    [10, 15],
    [9, 25],
    [14, 20],
  ] as const) {
    p.set(x, y, 0xd94a3a);
    p.set(x + 2, y, 0xd94a3a);
    p.set(x + 1, y + 1, 0xd94a3a);
    p.set(x, y + 2, 0xd94a3a);
    p.set(x + 2, y + 2, 0xd94a3a);
  }
  for (const [x, y] of [
    [24, 14],
    [27, 20],
    [23, 26],
  ] as const) {
    fill(p, x, y, 3, 1, 0x2f5d8a);
    fill(p, x, y + 2, 3, 1, 0x2f5d8a);
    p.set(x - 1, y + 1, 0x2f5d8a);
    p.set(x + 3, y + 1, 0x2f5d8a);
  }
  p.line(13, 16, 21, 14, (t) => ((t * 8) % 2 < 1.2 ? 0xd94a3a : 0xf6f1e3));
  p.set(20, 13, 0xd94a3a);
  p.set(20, 15, 0xd94a3a);
  p.line(17, 21, 23, 23, (t) => ((t * 6) % 2 < 1.2 ? 0x2f5d8a : 0xf6f1e3));
  // Vaschetta col pennarello.
  fill(p, 6, 34, 27, 2, (_x, y) => (y === 34 ? 0x9aa3ac : 0x5d656c));
  fill(p, 10, 33, 6, 1, 0xf6f1e3);
  fill(p, 16, 33, 2, 1, 0xd94a3a);

  // Armadietti sollevati da terra: sotto, lo spazio buio per gli scarpini.
  fill(p, 0, 56, 40, 6, (_x, y) => (y < 58 ? shade(0xd6cdb5, 0.92) : 0x8f8670));
  fill(p, 40, 56, 120, 6, (x, y) => (y === 56 ? 0x1b1614 : x % 29 === 10 ? 0x2b2420 : 0x3d332c));
  for (const [i, x0] of LOCKERS.entries()) {
    const far = Math.abs(x0 + 14 - 80) / 80;
    fill(p, x0, 6, 29, 50, 0x6e4528);
    fill(p, x0 + 2, 8, 25, 46, (x, y) =>
      ramp(x, y, ((y - 8) / 46) * 0.45 + far * 0.35, [0x94603a, 0x8a5a36, 0x7e5131]),
    );
    fill(p, x0 + 2, 8, 25, 1, 0xa7744a);
    fill(p, x0 + 1, 6, 1, 50, 0x8a5a36);
    for (let v = 0; v < 3; v++) fill(p, x0 + 8, 12 + v * 2, 13, 1, 0x5a3820);
    fill(p, x0 + 23, 30, 1, 4, 0xc9c5a8);
    p.set(x0 + 23, 34, 0x5a3820);
    // Graffi sulle ante.
    for (let k = 0; k < 3; k++) {
      const sx = x0 + 4 + Math.floor(rnd() * 18);
      const sy = 38 + Math.floor(rnd() * 13);
      fill(p, sx, sy, 2 + Math.floor(rnd() * 3), 1, 0xa7744a);
    }
    // Ombra dell'armadietto sulle piastrelle accanto.
    if (i < LOCKERS.length - 1) fill(p, x0 + 29, 6, 1, 50, 0xb5ab90);
    // Maglie appese ai lati: dietro la testa di chi parla resta l'anta chiusa.
    if (i === 0 || i === 2) {
      fill(p, x0 + 13, 20, 2, 2, 0xc9c5a8);
      const shirt = i === 0 ? 0xeeeae0 : ours;
      for (let y = 0; y < 14; y++) {
        const w = y < 4 ? 6 + y : 5;
        fill(p, x0 + 14 - w, 22 + y, w * 2, 1, y > 10 ? shade(shirt, 0.82) : shirt);
      }
      fill(p, x0 + 12, 22, 4, 2, shade(shirt, 0.6));
      fill(p, x0 + 14 + 3, 24, 1, 10, shade(shirt, 0.88));
    }
    boot(p, x0 + 3, 56, rnd);
    boot(p, x0 + 15, 56, rnd);
  }
  // Asciugamano umido buttato sull'anta dell'ultimo armadietto: gocciola.
  fill(p, 132, 5, 13, 3, (x, y) => (y === 5 ? 0xb9d6e2 : x % 3 === 0 ? 0x7ea4b6 : 0x9cc2d4));
  fill(p, 134, 8, 9, 19, (x, y) => {
    if (y === 21 || y === 23) return 0x2f5d8a;
    if (x === 142 || (x === 138 && y > 10)) return 0x7ea4b6;
    return y > 17 ? 0x86acbe : 0x9cc2d4;
  });
  for (let x = 134; x < 143; x += 2) p.set(x, 27, 0x7ea4b6);
  p.set(137, 30, 0x7ea4b6);
  p.set(141, 33, 0x7ea4b6);
  p.set(141, 34, 0x9cc2d4);

  // Pavimento bagnato: lastre in prospettiva, il neon che si riflette al centro.
  fill(p, 0, 62, ROOM_W, 34, (x, y) => {
    const u = 80 + ((x - 80) * 30) / (y - 40);
    const seam = Math.round(u) % 18 === 0 || [66, 71, 77, 85, 94].includes(y);
    if (seam) return 0x2b3d4a;
    const sheen = Math.abs(u - 80) < 10 && dither(x, y) < 0.55 - (y - 62) / 80;
    if (sheen) return y < 70 ? 0x5e7a8a : 0x4c6676;
    return (x * 13 + y * 7) % 31 === 0 ? 0x34495a : 0x3d5566;
  });
  fill(p, 0, 62, ROOM_W, 2, 0x22313c);
  for (let i = 0; i < 22; i++) {
    const x = 40 + Math.floor(rnd() * 118);
    p.set(x, 64 + Math.floor(rnd() * 3), 0x5a4a3a);
  }
  // Ombra della panca sul pavimento, fra le gambe.
  darken(p, 0, 72, ROOM_W, 6, 0.95, 0.72);
  darken(p, 0, 78, ROOM_W, 5, 0.5, 0.78);
  blit(p, paintBench(), 0, 64);
  // Griglia dello scarico, con l'alone bagnato intorno.
  shadow(p, 80, 89, 15, 5, 0.82);
  fill(p, 72, 87, 17, 5, (x, y) =>
    y === 87 || x === 72 ? 0x8a929b : y === 91 || x === 88 ? 0x4a5058 : x % 2 ? 0x161c22 : 0x5d656c,
  );
  // Cassetta delle borracce numerate.
  ['7', '9', '2'].forEach((n, i) => {
    const bx = 105 + i * 6;
    fill(p, bx + 1, 77, 3, 2, 0x2a2e33);
    fill(p, bx, 79, 5, 9, (x) => (x === bx ? 0xd7f1ff : x === bx + 4 ? 0x7fb4cf : 0xa9dbf2));
    fill(p, bx, 81, 5, 5, 0xf6f1e3);
    digit(p, n, bx + 1, 81, 0x1b1b1f);
  });
  shadow(p, 114, 95, 12, 2, 0.7);
  fill(p, 103, 86, 21, 9, (x, y) =>
    y === 86
      ? 0x4f86bd
      : x === 123
        ? 0x1f4466
        : (y === 89 || y === 90) && x % 5 > 0
          ? 0x1f4466
          : 0x2f5d8a,
  );
  return p;
}

/* ------------------------------------------------------------------ sala stampa */

/** Marchi inventati del pannello: solo forme, nessuna parola. */
const LOGOS: readonly (readonly string[])[] = [
  ['#######', '#######', '###.###', '##...##', '.#####.', '..###..', '...#...'],
  ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
  ['#..#..#', '##.##.#', '.##.##.', '..#..#.', '.......', '#######', '.......'],
];

function paintPress(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  // Sala buia con le tende ai lati; il faro in alto a sinistra illumina il pannello.
  fill(p, 0, 0, ROOM_W, 62, (x) => (x % 6 < 2 ? 0x0b1420 : 0x101b2a));
  fill(p, 8, 1, 144, 61, (x, y) =>
    bands(x, y, Math.hypot(x - 34, (y + 6) * 1.3) / 130, [0x1d4370, 0x183a62, 0x13304d, 0x102940]),
  );
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 7; col++) {
      const x0 = 12 + col * 24 + (row % 2 ? 12 : 0);
      const y0 = 4 + row * 14;
      const kind = (row + col * 2) % 3;
      const logo = LOGOS[kind]!;
      const color = kind === 0 ? shade(ours, 0.55) : kind === 1 ? 0x3d6a96 : 0x2b4c70;
      logo.forEach((line, y) => {
        for (let x = 0; x < line.length; x++)
          if (line[x] === '#' && x0 + x < 151) p.set(x0 + x, y0 + y, color);
      });
    }
  fill(p, 8, 1, 144, 1, 0x0a0f1c);
  for (const x of [6, 152]) fill(p, x, 0, 2, 62, (px) => (px === x ? 0x8a929b : 0x4a5058));

  // Tavolo: piano in legno, telo col colore del club e l'ombra del piano sul telo.
  fill(p, 0, 62, ROOM_W, 4, (x, y) => (y === 62 ? 0xdcae74 : x % 23 === 0 ? 0xa97b4c : 0xc89a62));
  fill(p, 0, 66, ROOM_W, 30, (x, y) =>
    x % 14 < 2 ? shade(ours, 0.75) : y > 90 ? shade(ours, 0.8) : ours,
  );
  fill(p, 0, 66, ROOM_W, 1, shade(ours, 0.6));
  darken(p, 0, 67, ROOM_W, 2, 0.5, 0.82);
  fill(p, 64, 71, 32, 9, 0xf6f1e3);
  const plate = glyphs('MISTER', 0x13304d);
  blit(p, plate, 80 - Math.floor(plate.w / 2), 72);

  // Sul tavolo: registratore acceso, due microfoni storti, un bicchiere a metà.
  fill(p, 27, 62, 15, 1, 0xa97b4c);
  fill(p, 28, 57, 12, 5, (x, y) => (y === 57 ? 0x5d656c : x === 39 ? 0x1b1d22 : 0x2a2e33));
  fill(p, 31, 59, 6, 2, 0x4a5058);
  p.set(32, 59, 0x8a929b);
  p.set(35, 59, 0x8a929b);
  p.set(29, 58, 0xff3b30);
  p.set(29, 57, 0xff8a6b);
  const deskMic = (bx: number, lean: number, flag: number) => {
    fill(p, bx - 2, 61, 5, 1, 0x2a2e33);
    p.line(bx, 60, bx + lean, 53, () => 0x3a3f46);
    const hx = bx + lean - 1;
    fill(p, hx, 48, 3, 4, (x, y) => ((x + y) % 2 ? 0x2a2e33 : 0x5d656c));
    fill(p, hx - 1, 52, 5, 2, (_x, y) => (y === 52 ? flag : shade(flag, 0.7)));
  };
  deskMic(47, -3, 0x2f8a5a);
  deskMic(137, 3, 0x7a4aa8);
  fill(p, 103, 62, 7, 1, 0xa97b4c);
  fill(p, 104, 55, 5, 7, (x, y) =>
    x === 104 ? 0xd8ecf6 : x === 108 ? 0x7fa9c2 : y >= 58 ? 0x6fa8dc : 0x2b4c70,
  );
  fill(p, 104, 58, 5, 1, 0xa9d4ec);
  // Cavi che pendono dal tavolo sul telo.
  const cable = (x0: number, x1: number) => {
    for (let y = 66; y < ROOM_H; y++) {
      const t = (y - 66) / 30;
      const x = Math.round(x0 + (x1 - x0) * t + Math.sin(t * 5) * 1.5);
      p.set(x, y, 0x1b1b1f);
    }
  };
  cable(34, 30);
  cable(46, 53);
  cable(138, 143);
  fill(p, 33, 62, 3, 4, 0x1b1b1f);
  fill(p, 45, 62, 3, 4, 0x1b1b1f);
  fill(p, 137, 62, 3, 4, 0x1b1b1f);
  // Schienali imbottiti delle sedie dei cronisti, in controluce davanti al tavolo.
  for (const x0 of [2, 38, 100, 136]) {
    for (let y = 82; y < 93; y++) {
      const inset = y === 82 ? 3 : y === 83 ? 1 : 0;
      const c = y === 82 ? 0x4a5058 : y === 83 ? 0x3a3f46 : y === 88 ? 0x1e2127 : 0x2a2e35;
      fill(p, x0 + inset, y, 22 - inset * 2, 1, c);
      p.set(x0 + 21 - inset, y, 0x1e2127);
    }
    for (const lx of [x0 + 4, x0 + 17]) fill(p, lx, 93, 1, 3, 0x5d656c);
  }
  return p;
}

/* ------------------------------------------------------------------ salotto TV */

function paintStudio(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  fill(p, 0, 0, ROOM_W, ROOM_H, (x, y) => {
    const beam = Math.abs(x - 30 - y * 0.4) < 6 || Math.abs(x - 130 + y * 0.4) < 6;
    const base = y < 48 ? 0x1a2340 : 0x151c33;
    return beam ? shade(base, 1.35) : x % 20 === 0 ? shade(base, 0.85) : base;
  });
  // Americana delle luci sopra lo schermo.
  fill(p, 0, 0, ROOM_W, 3, (x, y) => (y === 1 && x % 4 === 0 ? 0x5d656c : 0x0d1222));
  for (const x of [30, 130]) fill(p, x - 2, 2, 5, 2, (px) => (px === x ? 0xfff3c4 : 0x2a2e33));
  // Maxischermo: la cornice, il riflesso in alto a sinistra, la luce che cola sotto.
  fill(p, 14, 4, 132, 44, 0x0a0f1c);
  fill(p, 16, 6, 128, 40, (x, y) => ((x + y) % 4 === 0 ? 0x123f63 : 0x0f3a5c));
  for (let y = 6; y < 30; y++)
    for (let x = 16; x < 60; x++) {
      const k = x - 16 - (y - 6) * 1.4;
      if (k >= 8 && k < 12) p.set(x, y, 0x1a4a70);
      if (k >= 14 && k < 15) p.set(x, y, 0x1a4a70);
    }
  const vs = glyphs('VS', 0xf6f1e3);
  blit(p, vs, 80 - Math.floor(vs.w / 2), 22);
  fill(p, 14, 47, 132, 1, 0x23304a);
  for (const x of [40, 118]) fill(p, x, 48, 3, 16, (px) => (px === x ? 0x23304a : 0x0a0f1c));
  darken(p, 16, 48, 128, 3, 0.4, 1.25);
  // Striscia di led dietro il bancone, nel colore di casa, smorzata.
  fill(p, 0, 58, ROOM_W, 1, shade(ours, 0.7));
  fill(p, 0, 59, ROOM_W, 1, shade(ours, 0.4));
  // Spia della diretta sulla parete di sinistra (a 390 px i bordi estremi restano fuori).
  shadow(p, 23, 53, 6, 5, 1.5);
  fill(p, 19, 50, 9, 6, (x, y) =>
    x === 19 || x === 27 || y === 50 || y === 55 ? 0x2a0f12 : y === 51 ? 0xff8a6b : 0xff3b30,
  );

  // Bancone lucido con striscia luminosa e il riflesso dello schermo.
  fill(p, 0, 64, ROOM_W, 32, (x, y) =>
    y < 66 ? 0xf4f6f8 : y < 70 ? 0xdfe4e8 : y < 72 ? ours : x % 16 === 0 ? 0xb9c1c8 : 0xcfd6dc,
  );
  for (let y = 66; y < 69; y++)
    for (let x = 16; x < 144; x++) if (dither(x, y) < 0.35) p.set(x, y, 0xc9d6e6);
  fill(p, 0, 93, ROOM_W, 3, (x) => (x % 16 === 0 ? 0x9aa3ac : 0xb9c1c8));
  // Sul bancone: fogli annotati, auricolare col filo arricciato, tazza macchiata.
  // Fogli color carta, col bordo in ombra: sul bancone bianco si staccano.
  fill(p, 26, 63, 15, 6, (x, y) => (y === 68 || x === 26 ? 0x8a8f9a : 0xf3ead2));
  fill(p, 32, 64, 14, 5, (x, y) =>
    y === 68 || x === 45 ? 0x8a8f9a : y === 67 ? 0xd9cfb4 : 0xf6efdc,
  );
  for (const [x, y, w] of [
    [28, 65, 5],
    [35, 66, 7],
    [29, 66, 3],
  ] as const)
    fill(p, x, y, w, 1, 0x2f5d8a);
  p.set(41, 65, 0xd94a3a);
  p.set(42, 65, 0xd94a3a);
  p.set(43, 66, 0xd94a3a);
  fill(p, 102, 63, 3, 2, 0xd9c4a8);
  p.set(102, 63, 0xb9a488);
  for (let i = 0; i < 9; i++)
    p.set(105 + i, 64 + (i % 3 === 1 ? -1 : 0), i % 2 ? 0x9aa3ac : 0x6f777e);
  fill(p, 118, 66, 9, 1, 0xb9c1c8);
  // Tazza col contorno scuro: bianca sul bianco si perdeva.
  fill(p, 118, 58, 8, 8, 0x1a2340);
  fill(p, 119, 59, 6, 6, (x, y) => (x === 124 ? 0xc9c1b4 : y === 59 ? 0x5a3820 : 0xf2efe6));
  fill(p, 125, 60, 2, 3, (_x, y) => (y === 61 ? 0x1a2340 : 0xc9c1b4));
  p.set(121, 60, 0x8a5a36);
  p.set(121, 61, 0x8a5a36);
  p.set(122, 63, 0xb9a488);

  // Telecamera dello studio al bordo destro, puntata sul bancone: spia rossa accesa, si è in onda.
  // Sta sotto il punto dove la regia ingrandisce lo zero sul maxischermo (fino a y 41).
  const cam = new Pix(28, 62);
  fill(cam, 6, 24, 5, 34, (x) => (x === 6 ? 0x5d656c : x === 10 ? 0x1b1d22 : 0x3a3f46));
  fill(cam, 0, 58, 20, 4, (x, y) => (y === 58 ? 0x5d656c : x % 6 === 2 ? 0x111317 : 0x2a2e33));
  cam.line(0, 33, 5, 25, () => 0x4a5058, 2);
  fill(cam, 0, 7, 17, 17, (x, y) => {
    if (y === 7) return 0x6f777e;
    if (x === 16 || y === 23) return 0x15171c;
    return x < 3 || y === 8 ? 0x3a3f46 : 0x2a2e33;
  });
  fill(cam, 3, 11, 9, 6, 0x1b1d22);
  cam.set(4, 12, 0x4ad66d);
  cam.set(6, 12, 0xf2c555);
  cam.set(8, 12, 0x9aa3ac);
  cam.set(10, 12, 0x9aa3ac);
  fill(cam, 4, 14, 7, 2, (x) => (x % 2 ? 0x2f5d8a : 0x234a70));
  fill(cam, 3, 19, 12, 1, 0x4a5058);
  fill(cam, 17, 10, 6, 11, (x, y) =>
    y === 10 ? 0x4a5058 : x === 19 || x === 21 ? 0x3a3f46 : 0x15171c,
  );
  for (let x = 23; x < 28; x++)
    fill(cam, x, 9 - (x - 23), 1, 13 + (x - 23) * 2, (_x, y) =>
      y === 9 - (x - 23) ? 0x4a5058 : x === 27 ? 0x2a2e33 : 0x1b1d22,
    );
  fill(cam, 24, 12, 1, 6, 0x2f5d8a);
  cam.set(24, 13, 0x9fe0ff);
  fill(cam, 1, 1, 10, 6, (x, y) => (y === 1 ? 0x5d656c : x === 10 ? 0x15171c : 0x23272e));
  fill(cam, 2, 3, 4, 3, 0x0d1016);
  cam.set(3, 3, 0x4f86bd);
  fill(cam, 12, 3, 3, 3, 0xff3b30);
  cam.set(12, 3, 0xff8a6b);
  shadow(cam, 13, 4, 4, 3, 1.25);
  fill(cam, 12, 3, 3, 3, 0xff3b30);
  cam.set(12, 3, 0xff8a6b);
  for (let y = 0; y < cam.h; y++)
    for (let x = 0; x < cam.w; x++) {
      const c = cam.get(x, y);
      if (c !== EMPTY) p.set(114 + 27 - x, 34 + y, c);
    }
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
  // Toppe di cemento rifatto, macchie d'olio e chiazze d'umido: il campetto ha la sua età.
  for (const [x0, y0, w, h] of [
    [94, 73, 19, 7],
    [6, 87, 24, 6],
  ] as const)
    fill(p, x0, y0, w, h, (x, y) =>
      y === y0 || x === x0 ? 0x6d665e : dither(x, y) < 0.2 ? 0x8f877d : 0x9d958a,
    );
  shadow(p, 46, 81, 9, 2.5, 0.8);
  shadow(p, 47, 81, 4, 1.2, 0.85);
  shadow(p, 127, 91, 7, 2, 0.82);
  shadow(p, 150, 70, 10, 3, 0.9);
  for (let i = 0; i < 18; i++)
    p.set(Math.floor(rnd() * ROOM_W), 68 + Math.floor(rnd() * 28), 0x5e5850);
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
      // Una crepa si dirama a metà.
      if (i === Math.floor(len / 2)) p.line(x, y, x + 3, y + 3, () => 0x6a645c);
    }
    // Ciuffi d'erba dove il cemento si è aperto.
    p.set(sx, sy - 1, 0x5a8a3a);
    p.set(sx - 1, sy, 0x7aa84a);
  }
  for (const x of [43, 58, 104, 112, 151]) {
    p.set(x, 62, 0x5a8a3a);
    p.set(x + 1, 61, 0x7aa84a);
    p.set(x + 2, 62, 0x5a8a3a);
  }
  // Porta disegnata a vernice sul muretto, sbiadita e colata.
  // Pali e traversa pieni, due pixel, con l'ombra della vernice sotto: si legge da lontano.
  const paint = 0xf0ece0;
  const under = 0x9a9486;
  for (let x = 63; x <= 98; x++) {
    p.set(x, 54, paint);
    p.set(x, 55, dither(x, 55) < 0.85 ? paint : under);
  }
  for (const px of [63, 97])
    for (let y = 54; y < 62; y++) {
      p.set(px, y, paint);
      p.set(px + 1, y, dither(px + 1, y) < 0.8 ? paint : under);
    }
  for (let y = 57; y < 61; y += 2)
    for (let x = 66; x < 96; x += 3) if (dither(x, y) < 0.6) p.set(x, y, 0xc4beb0);
  p.set(71, 55, paint);
  p.set(71, 56, paint);
  p.set(88, 55, paint);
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
  // Ombre dei paletti sul pavimento lucido.
  for (const x of posts) shadow(p, x + 3, 81.5, 5, 1.2, 0.8);
  // Valigia lasciata nel varco fra le transenne, fuori dal nastro.
  shadow(p, 58, 83, 7, 1.6, 0.75);
  fill(p, 53, 70, 10, 13, (x, y) =>
    x === 62 ? 0x6b3a2a : y === 75 ? 0x5a2f22 : x === 53 ? 0xa05a40 : 0x8a4a34,
  );
  fill(p, 56, 67, 4, 1, 0x2b313b);
  fill(p, 56, 68, 1, 2, 0x2b313b);
  fill(p, 59, 68, 1, 2, 0x2b313b);
  fill(p, 54, 83, 2, 1, 0x2b313b);
  fill(p, 60, 83, 2, 1, 0x2b313b);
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

/* ------------------------------------------------------------------ trattoria */

/** Quadretti della tovaglia: rosso, bianco e il rosa dove si incrociano. */
function gingham(x: number, y: number, cell: number, shaded: boolean): number {
  const a = Math.floor(x / 3) % 2 === 0;
  const b = Math.floor(y / cell) % 2 === 0;
  if (shaded) return a && b ? 0x9e2620 : a || b ? 0xb9675e : 0xd8cfbf;
  return a && b ? 0xc8322b : a || b ? 0xe2877c : 0xf3ede0;
}

/** Lampada a sospensione: filo, piatto smaltato, lampadina. */
function pendant(p: Pix, x: number) {
  fill(p, x, 0, 1, 6, 0x1e140c);
  fill(p, x - 3, 6, 7, 1, 0x2f5d3f);
  fill(p, x - 4, 7, 9, 2, (px, y) => (y === 8 ? 0x1f3f2a : px < x ? 0x3f7a52 : 0x2f5d3f));
  fill(p, x - 1, 9, 3, 1, 0xfff0b8);
}

function paintTrattoria(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  const rnd = seeded(77);
  const lamps = [48, 117] as const;
  // Intonaco caldo: più chiaro sotto le due lampade, scuro negli angoli.
  fill(p, 0, 6, ROOM_W, 42, (x, y) => {
    const d = Math.min(...lamps.map((lx) => Math.hypot(x - lx, (y - 8) * 1.4)));
    return ramp(x, y, d / 72, [0xf0d29c, 0xe2bd85, 0xcfa56e, 0xb88d5c]);
  });
  // Crepe e intonaco scrostato, col mattone sotto.
  for (const [sx, sy, len] of [
    [50, 30, 9],
    [146, 8, 6],
  ] as const) {
    let x = sx;
    for (let y = sy; y < sy + len; y++) {
      p.set(x, y, 0xa98052);
      x += rnd() < 0.4 ? 1 : rnd() < 0.3 ? -1 : 0;
    }
  }
  fill(p, 93, 39, 6, 4, (x, y) =>
    y === 39 || x === 93 ? 0xa98052 : (x + y) % 3 ? 0xb5593a : 0x8f4a2e,
  );
  // Travi del soffitto.
  fill(p, 0, 0, ROOM_W, 6, (x, y) =>
    y === 5 || x % 20 < 2 ? 0x2a1a10 : y < 2 ? 0x4a2e1c : 0x3a2416,
  );
  // Boiserie di legno, consumata dove si appoggiano le sedie.
  fill(p, 0, 48, ROOM_W, 14, (x, y) => {
    if (y === 48) return 0xa46a3e;
    if (y === 49) return 0x8f5a34;
    if (x % 10 === 0) return 0x5e3820;
    return (x * 3 + y * 5) % 17 === 0 ? 0x6b4226 : 0x7a4a2a;
  });
  for (let i = 0; i < 10; i++)
    fill(p, 2 + Math.floor(rnd() * 150), 55 + Math.floor(rnd() * 5), 3, 1, 0x8f5a34);

  // Forno a legna: mattoni, bocca ad arco col fuoco e il bagliore sui mattoni intorno.
  for (let y = 8; y < 62; y++)
    for (let x = 3; x < 40; x++) {
      if (y < 20 && ((x - 21) / 18.5) ** 2 + ((y - 20) / 12) ** 2 > 1) continue;
      const row = Math.floor(y / 3);
      const mortar = y % 3 === 0 || (x + (row % 2 ? 3 : 0)) % 6 === 0;
      const glow = Math.hypot(x - 21, (y - 38) * 1.2) < 15 && dither(x, y) < 0.55;
      const brick =
        (row * 7 + Math.floor((x + (row % 2 ? 3 : 0)) / 6) * 3) % 4 ? 0xb5593a : 0x9a4630;
      p.set(x, y, mortar ? 0x7a3a26 : glow ? 0xd2774a : brick);
    }
  fill(p, 39, 20, 1, 42, 0x6b3020);
  for (let y = 26; y < 45; y++)
    for (let x = 9; x < 34; x++) {
      const d = ((x - 21) / 11.5) ** 2 + ((y - 36) / 9.5) ** 2;
      if (d <= 1) p.set(x, y, 0x2a1a14);
      else if (d <= 1.35 && y < 44) p.set(x, y, 0xd9b07a);
    }
  for (let x = 12; x < 31; x++) {
    const h = 3 + ((x * 7) % 5) + (x > 17 && x < 25 ? 2 : 0);
    for (let k = 0; k < h; k++)
      p.set(x, 43 - k, k < 2 ? 0xffd27a : k < h - 1 ? 0xff9a3c : 0xd9582b);
  }
  fill(p, 10, 44, 23, 1, (x) => (x % 3 ? 0xd9582b : 0xffd27a));
  fill(p, 8, 45, 27, 2, (_x, y) => (y === 45 ? 0xe2bd85 : 0xa98052));
  // Nicchia della legna sotto la bocca.
  fill(p, 8, 49, 27, 11, 0x2a1a14);
  for (const ly of [52, 57])
    for (let lx = 11; lx < 33; lx += 5) {
      fill(p, lx - 2, ly - 2, 5, 5, (x, y) =>
        Math.abs(x - lx) + Math.abs(y - ly) > 3
          ? 0x2a1a14
          : x === lx && y === ly
            ? 0x5e3820
            : (x + y) % 2
              ? 0xa46a3e
              : 0x7a4a2a,
      );
    }
  // Canna fumaria e pala appoggiata.
  fill(p, 15, 0, 12, 9, (x) => (x === 15 ? 0x8a929b : x === 26 ? 0x2a2e33 : 0x4a4f58));
  fill(p, 14, 7, 14, 1, 0x2a2e33);
  p.line(45, 22, 42, 55, () => 0xa46a3e);
  fill(p, 39, 55, 7, 7, (x, y) =>
    (x - 42) ** 2 / 10 + (y - 58) ** 2 / 9 <= 1 ? (x < 42 ? 0xd9b07a : 0xc89a62) : p.get(x, y),
  );

  // Passavivande: la cucina accesa dietro, i piatti pronti sul ripiano d'acciaio.
  fill(p, 55, 11, 51, 22, 0x5e3820);
  fill(p, 57, 13, 47, 18, (x, y) => {
    if (y < 16) return y === 15 ? 0x5d656c : 0x6f777e;
    return x % 5 === 0 || y % 5 === 0 ? 0xe0c48e : 0xf4d9a0;
  });
  fill(p, 62, 22, 9, 6, (x, y) => (y === 22 ? 0x5d656c : x === 70 ? 0x23272e : 0x3a3f46));
  fill(p, 86, 21, 8, 7, (x, y) => (y === 21 ? 0x5d656c : x === 93 ? 0x23272e : 0x3a3f46));
  for (const [x, y] of [
    [65, 19],
    [66, 18],
    [64, 17],
    [89, 18],
    [90, 17],
    [88, 16],
  ] as const)
    p.set(x, y, 0xfff6e0);
  fill(p, 60, 16, 41, 1, 0x8a929b);
  for (const x of [64, 72, 96]) {
    fill(p, x, 17, 4, 5, 0xe6dcc8);
    fill(p, x + 1, 18, 2, 1, 0x8a8f9a);
    fill(p, x + 1, 20, 2, 1, 0x8a8f9a);
  }
  fill(p, 54, 31, 53, 3, (_x, y) => (y === 31 ? 0xc9d0d6 : y === 32 ? 0x8a929b : 0x5d656c));
  for (const x of [61, 89]) {
    fill(p, x, 30, 10, 1, 0xe6dcc8);
    fill(p, x + 3, 29, 4, 1, 0xc8322b);
    p.set(x + 4, 28, 0x4c8a4a);
  }
  fill(p, 78, 28, 5, 3, (x, y) => (y === 28 ? 0xf2d27a : x === 82 ? 0x8a6a2a : 0xc99a3b));
  p.set(80, 27, 0x5d656c);
  darken(p, 55, 34, 51, 2, 0.7, 0.85);

  // Lavagna del menu appesa al chiodo: righe a gesso e prezzi a puntini, niente parole.
  p.line(117, 14, 107, 18, () => 0x3a2416);
  p.line(117, 14, 127, 18, () => 0x3a2416);
  darken(p, 108, 20, 22, 26, 0.7, 0.82);
  fill(p, 106, 18, 22, 26, (x, y) =>
    x === 106 || y === 18 ? 0xa46a3e : x === 127 || y === 43 ? 0x5e3820 : 0x8f5a34,
  );
  fill(p, 108, 20, 18, 22, (x, y) => ((x * 5 + y * 3) % 13 === 0 ? 0x34463a : 0x2b3a30));
  for (let x = 110; x < 124; x++) if (x % 4 !== 3) p.set(x, 21, 0xe8e4d8);
  for (let r = 0; r < 5; r++) {
    const y = 24 + r * 3 + (r > 2 ? 1 : 0);
    const w = 4 + ((r * 5) % 6);
    for (let x = 110; x < 110 + w; x++) if ((x + r) % 5 !== 0) p.set(x, y, 0xe8e4d8);
    for (let x = 119; x < 124; x += 2) p.set(x, y, 0x9fa89c);
  }
  // Un piatto fumante disegnato in fondo alla lavagna.
  fill(p, 112, 40, 6, 1, 0xe8e4d8);
  p.set(113, 39, 0x9fa89c);
  p.set(116, 39, 0x9fa89c);
  p.set(114, 37, 0x9fa89c);
  p.set(115, 36, 0x9fa89c);
  for (const x of lamps) pendant(p, x);

  // Porta d'ingresso col vetro smerigliato, la sciarpa inventata appesa sopra.
  fill(p, 131, 15, 28, 47, 0x3a2416);
  fill(p, 133, 17, 24, 45, (x) => (x % 5 === 0 ? 0x5e3820 : 0x6b4226));
  fill(p, 136, 20, 18, 17, (x, y) => ((x + y) % 3 ? 0xa9bcc6 : 0xc2d2da));
  fill(p, 144, 20, 1, 17, 0x3a2416);
  fill(p, 136, 28, 18, 1, 0x3a2416);
  for (const y0 of [40, 50])
    fill(p, 136, y0, 18, 8, (x, y) =>
      y === y0 || x === 136 ? 0x4a2e1c : y === y0 + 7 || x === 153 ? 0x8f5a34 : 0x7a4a2a,
    );
  fill(p, 134, 44, 1, 3, 0xc9a24a);
  for (let x = 131; x < 159; x++) {
    const sag = Math.round(Math.sin(((x - 131) / 27) * Math.PI) * 2);
    const c =
      Math.floor((x - 131) / 3) % 3 === 2
        ? 0xefe6d2
        : Math.floor((x - 131) / 3) % 3
          ? shade(ours, 0.7)
          : ours;
    fill(p, x, 9 + sag, 1, 3, (_x, y) => (y === 11 + sag ? shade(c, 0.8) : c));
  }
  for (const fx of [131, 133, 156, 158]) fill(p, fx, 12, 1, 3, ours);
  p.set(131, 8, 0x2a1a10);
  p.set(158, 8, 0x2a1a10);

  // Pavimento di cotto, consumato nel passaggio verso la cucina.
  const rows = [62, 65, 69, 74, 80, 87, 95];
  fill(p, 0, 62, ROOM_W, 34, (x, y) => {
    const u = 80 + ((x - 80) * 30) / (y - 40);
    if (rows.includes(y) || Math.round(u) % 14 === 0) return 0x7a4028;
    const r = rows.findIndex((ry) => ry > y);
    const base = (Math.floor(u / 14) + r) % 2 ? 0xb8643f : 0xa45634;
    if (Math.abs(u - 80) < 15 && dither(x, y) < 0.45) return 0xc97a52;
    return y < 66 && dither(x, y) < 0.6 ? 0x8f4a2e : base;
  });
  fill(p, 133, 62, 24, 3, (x) => (x % 4 ? 0x5e4a3a : 0x4a3a2e));

  // Tavolo accostato al muro, con due sedie che non si somigliano.
  shadow(p, 121, 73, 18, 2.5, 0.75);
  fill(p, 104, 58, 32, 3, (x, y) => gingham(x, y, 1, y === 60));
  fill(p, 104, 61, 32, 11, (x, y) => gingham(x, y, 2, true));
  const chair = (x0: number, top: number, wood: number) => {
    fill(p, x0, top, 2, 72 - top, shade(wood, 1.15));
    fill(p, x0 + 6, top, 2, 72 - top, shade(wood, 0.8));
    for (let y = top + 2; y < top + 10; y += 3) fill(p, x0, y, 8, 1, wood);
    fill(p, x0 - 1, top + 12, 10, 2, (_x, y) =>
      y === top + 12 ? shade(wood, 1.15) : shade(wood, 0.7),
    );
  };
  chair(96, 50, 0x3f6b4f);
  chair(137, 49, 0x8a5a36);

  // Tavolo in primo piano: tovaglia a quadretti, caraffa d'acqua e un bicchiere.
  darken(p, 28, 66, 8, 30, 0.6, 0.72);
  darken(p, 125, 66, 8, 30, 0.6, 0.72);
  fill(p, 32, 65, 96, 1, 0x5e3820);
  fill(p, 32, 66, 96, 4, (x, y) => gingham(x, y, 2, false));
  fill(p, 32, 70, 96, 1, 0x9e2620);
  fill(p, 32, 71, 96, 25, (x, y) =>
    gingham(x, y, 3, x < 34 || x > 125 || (x - 32) % 19 < 2 || y > 91),
  );
  fill(p, 51, 67, 9, 1, 0xb9675e);
  fill(p, 50, 55, 7, 12, (x, y) => {
    if (y < 58) return x > 51 && x < 55 ? (x === 52 ? 0xe6f4fa : 0x9fbccb) : p.get(x, y);
    if (x === 50 || x === 56) return 0x7fa2b4;
    if (x === 51) return 0xe6f4fa;
    return y > 60 ? 0x8cc0d8 : 0xcfe6f2;
  });
  fill(p, 115, 61, 4, 6, (x, y) => (x === 115 ? 0xe6f4fa : y > 63 ? 0x8cc0d8 : 0xcfe6f2));
  fill(p, 115, 67, 5, 1, 0xb9675e);

  // Sedie spaiate in primo piano, viste di schiena.
  const back = (x0: number, wood: number, straw: boolean) => {
    const hi = shade(wood, 1.2);
    const lo = shade(wood, 0.7);
    fill(p, x0, 60, 2, 36, hi);
    fill(p, x0 + 12, 60, 2, 36, lo);
    fill(p, x0, 60, 14, 3, (_x, y) => (y === 60 ? hi : wood));
    if (straw) for (const x of [x0 + 4, x0 + 7, x0 + 10]) fill(p, x, 63, 1, 8, wood);
    else for (const y of [66, 71]) fill(p, x0 + 2, y, 10, 2, (_x, yy) => (yy === y ? hi : wood));
    fill(p, x0 - 1, 80, 16, 3, (_x, y) =>
      y === 80 ? (straw ? 0xd9b26a : hi) : straw ? 0xb08a4a : lo,
    );
    fill(p, x0, 71, 14, 1, lo);
  };
  back(2, 0x8a5a36, true);
  back(145, 0x3f6b4f, false);
  return p;
}

/* ------------------------------------------------------------------ podio della finale */

export const PANEL_W = 24;
export const PANEL_H = 12;
/** Dove stanno i tre pannelli luminosi nel fondale del podio (angolo in alto a sinistra). */
export const PODIUM_PANELS = [
  { x: 30, y: 3 },
  { x: 68, y: 3 },
  { x: 106, y: 3 },
] as const;

const STAR = ['..#..', '.###.', '#####', '.###.', '.#.#.'] as const;

/** Pannello a led: spento è un riquadro scuro puntinato, acceso è luce calda con la stella. */
export function paintPanel(on: boolean): Pix {
  const p = new Pix(PANEL_W, PANEL_H);
  fill(p, 0, 0, PANEL_W, PANEL_H, (x, y) => {
    if (x === 0 || y === 0 || x === PANEL_W - 1 || y === PANEL_H - 1)
      return on ? 0x8a7a4a : 0x3a3f46;
    const dot = x % 2 === 1 && y % 2 === 1;
    if (!on) return dot ? 0x232838 : 0x141820;
    const d = Math.hypot((x - 11.5) / 11, (y - 5.5) / 5);
    return dot ? (d < 0.6 ? 0xffffff : 0xfff3c4) : d < 0.7 ? 0xffe08a : 0xf2c555;
  });
  STAR.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] === '#') p.set(10 + x, 3 + y, on ? 0xffffff : 0x1c2130);
  });
  return p;
}

/** Fascio di luce di un faro: schiarisce a retino lungo la retta, più largo man mano che scende. */
function beam(p: Pix, sx: number, sy: number, tx: number, ty: number) {
  const len = Math.hypot(tx - sx, ty - sy);
  const [dx, dy] = [(tx - sx) / len, (ty - sy) / len];
  for (let y = sy; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) {
      const t = ((x - sx) * dx + (y - sy) * dy) / len;
      if (t <= 0 || t > 1.1) continue;
      const off = Math.abs((x - sx) * dy - (y - sy) * dx);
      if (off < 2 + t * 14 && dither(x, y) < 0.3 * (1 - t * 0.6))
        p.set(x, y, shade(p.get(x, y), 1.45));
    }
}

function paintPodium(ours: number): Pix {
  const p = new Pix(ROOM_W, ROOM_H);
  const rnd = seeded(91);
  fill(p, 0, 0, ROOM_W, 20, (x, y) => ramp(x, y, y / 20, [0x070a1a, 0x0b1026, 0x141a3a]));
  // Tribuna piena: file di tifosi al buio, qualche viso, le sciarpe alzate.
  fill(p, 0, 16, ROOM_W, 28, (x, y) => {
    if ((y - 16) % 4 === 3) return 0x1a1f33;
    const n = (x * 7 + y * 13 + Math.floor(x / 3) * 5) % 11;
    return n < 3 ? 0x2a2f4a : n < 5 ? 0x3a3150 : n < 6 ? 0x6b5a5a : 0x23283f;
  });
  const scarves = [
    [ours, shade(ours, 0.55)],
    [0xefe6d2, ours],
    [0x2f8a5a, 0xefe6d2],
  ] as const;
  for (let i = 0; i < 16; i++) {
    const sx = Math.floor(rnd() * 150);
    const sy = 17 + Math.floor(rnd() * 6) * 4;
    const len = 7 + Math.floor(rnd() * 6);
    const [a, b] = scarves[i % 3]!;
    for (let k = 0; k < len; k++) fill(p, sx + k, sy, 1, 2, Math.floor(k / 2) % 2 ? a : b);
    p.set(sx - 1, sy + 2, 0x6b5a5a);
    p.set(sx + len, sy + 2, 0x6b5a5a);
  }
  // Parapetto della tribuna con i tabelloni (solo frecce, nessun marchio).
  fill(p, 0, 44, ROOM_W, 2, (_x, y) => (y === 44 ? 0x8a929b : 0x4a5058));
  fill(p, 0, 46, ROOM_W, 8, (x, y) => {
    if (y === 46) return 0x6f7888;
    if (y === 53) return 0x15192a;
    const seg = Math.floor(x / 40);
    const chevron = Math.abs((x % 8) - 4) === Math.abs(y - 49.5) - 0.5;
    if (seg === 1 || seg === 3) return chevron ? shade(ours, 0.85) : shade(ours, 0.45);
    return chevron ? 0x2f5d8a : 0x1f3a66;
  });
  // Prato di notte: strisce di taglio e una pozza di luce al centro.
  fill(p, 0, 54, ROOM_W, 42, (x, y) => {
    const band = Math.floor((y - 54) ** 1.2 / 6) % 2;
    const pool = Math.hypot((x - 80) / 1.8, y - 82) / 58;
    return bands(
      x,
      y,
      pool,
      band ? [0x4f8a52, 0x3f7444, 0x2e5a34, 0x22462a] : [0x5a9a5c, 0x467d49, 0x356a3c, 0x284f30],
    );
  });
  // Fari sui tralicci, ai due lati.
  for (const tx of [16, 134]) {
    for (let y = 6; y < 46; y++) {
      p.set(tx, y, 0x8a929b);
      p.set(tx + 9, y, 0x4a5058);
      const k = (y - 6) % 16;
      p.set(tx + 1 + (k < 8 ? k : 15 - k), y, 0x5d656c);
    }
    fill(p, tx - 2, 0, 14, 7, 0x2a2e33);
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 3; c++)
        fill(p, tx - 1 + c * 4, 1 + r * 3, 3, 2, (_x, y) =>
          y === 1 + r * 3 ? 0xffffff : 0xfff6d6,
        );
  }
  beam(p, 21, 7, 72, 80);
  beam(p, 139, 7, 88, 80);
  // Pannelli spenti appesi alla struttura: la regia li accende uno alla volta.
  fill(p, 24, 1, 112, 2, (x, y) => (y === 1 && x % 3 === 0 ? 0x5d656c : 0x3a3f46));
  for (const at of PODIUM_PANELS) blit(p, paintPanel(false), at.x, at.y);

  // Pedana a tre gradini, col bordo nel colore di casa e l'ombra sul prato.
  shadow(p, 80, 89, 50, 2.5, 0.6);
  const step = (x0: number, w: number, top: number, n: string) => {
    fill(p, x0, top, w, 3, (_x, y) => (y === top ? 0xf4f5f8 : 0xdfe2ea));
    fill(p, x0, top + 3, w, 88 - top - 2, (x, y) => {
      if (y === top + 3) return ours;
      if (y === top + 4) return shade(ours, 0.7);
      if (x === x0) return 0xc9ccd6;
      if (x === x0 + w - 1) return 0x7d8294;
      return y > 84 ? 0x9a9eac : 0xa9adb9;
    });
    digit(p, n, x0 + Math.floor(w / 2) - 3, top + 8, 0x6f7488, 2);
  };
  step(34, 26, 68, '2');
  step(100, 26, 72, '3');
  step(60, 40, 62, '1');
  // Piedistallo della coppa, a destra della pedana.
  shadow(p, 137, 90, 9, 2, 0.6);
  fill(p, 131, 86, 13, 4, (_x, y) => (y === 86 ? 0x4a5058 : 0x23262c));
  fill(p, 133, 58, 9, 28, (x, y) =>
    y === 60 || y === 83 ? 0xc99a3b : x === 133 ? 0x4a5058 : x === 141 ? 0x15171c : 0x2a2e33,
  );
  fill(p, 131, 56, 13, 2, (_x, y) => (y === 56 ? 0xd9dde4 : 0x8a8f9e));

  // Transenne in primo piano.
  const barrier = (x0: number, x1: number) => {
    for (let x = x0; x <= x1; x++) {
      fill(p, x, 71, 1, 2, (_x, y) => (y === 71 ? 0xd0d6dc : 0x5d656c));
      fill(p, x, 87, 1, 2, (_x, y) => (y === 87 ? 0xb3bcc4 : 0x5d656c));
      if ((x - x0) % 3 === 0) fill(p, x, 73, 1, 14, 0x9aa3ac);
    }
    for (const fx of [x0 + 2, x1 - 2]) {
      shadow(p, fx, 93, 4, 1.2, 0.6);
      p.line(fx, 89, fx - 3, 93, () => 0x5d656c);
      p.line(fx, 89, fx + 3, 93, () => 0x5d656c);
    }
  };
  barrier(0, 26);
  barrier(148, 162);
  // Cavi a terra fermati col nastro.
  const cable = (x0: number, y0: number, x1: number, y1: number) => {
    for (let x = x0; x <= x1; x++) {
      const y = Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + Math.sin(x / 5));
      p.set(x, y, 0x111317);
      if ((x - x0) % 13 === 6)
        fill(p, x - 1, y - 1, 3, 3, (x - x0) % 39 === 6 ? 0xd8b04a : 0x8a8f9a);
    }
  };
  cable(0, 94, 60, 90);
  cable(100, 91, 159, 93);
  // Coriandoli: a terra davanti alla pedana e qualcuno ancora in aria ai lati.
  const confetti = [shade(ours, 1.2), 0xfaf6ec, 0xe0567a, 0x6fa8dc, 0x4ad66d];
  // Solo dove si posano: prato e piani dei gradini, non sulle facce in verticale.
  const lands = (c: number) => {
    const [r, g, b] = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
    return (g > r + 20 && g > b + 10) || c === 0xf4f5f8 || c === 0xdfe2ea;
  };
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(rnd() * ROOM_W);
    const y = 63 + Math.floor(rnd() * 33);
    const c = confetti[Math.floor(rnd() * confetti.length)]!;
    if (!lands(p.get(x, y))) continue;
    p.set(x, y, c);
    if (rnd() < 0.35 && lands(p.get(x + 1, y))) p.set(x + 1, y, c);
  }
  for (let i = 0; i < 12; i++) {
    const left = rnd() < 0.5;
    const x = left ? 16 + Math.floor(rnd() * 36) : 108 + Math.floor(rnd() * 36);
    const y = 22 + Math.floor(rnd() * 36);
    fill(p, x, y, 2, 1, confetti[i % confetti.length]!);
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
  trattoria: paintTrattoria,
  podium: paintPodium,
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
