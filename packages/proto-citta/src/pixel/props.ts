import type Phaser from 'phaser';
import { EMPTY, Pix, shade } from './pix';
import { ROOM_W, fill, paintBench, paintPanel, pixTexture } from './rooms';

/** Valori pseudo casuali fissi: la stessa folla è sempre uguale. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Oggetti delle prime otto scene. */
const FIRST_PROPS = [
  'bell',
  'pendulum',
  'ring',
  'phone',
  'bottle',
  'paper',
  'flash',
  'ball',
  'contract',
  'pen',
  'zero',
  'flap',
] as const;

/** Oggetti delle undici scene nuove (il telefono c'era già). */
export const NEW_PROPS = [
  'envelope',
  'cup',
  'socks',
  'sun',
  'cloud',
  'radiomic',
  'receipt',
  'chalkboard',
  'plate',
  'marker',
  'shirt',
  'trophy',
  'panel-off',
  'panel-on',
  'phone-big',
  'cone',
  'chair',
  'glass',
  'newspaper',
  'dish',
  'arrow',
] as const;

export type PropName = (typeof FIRST_PROPS)[number] | (typeof NEW_PROPS)[number];

/** Chiavi delle texture degli oggetti: la regia le usa da qui, non scritte a mano. */
export const PROP_KEYS = Object.fromEntries(
  [...FIRST_PROPS, ...NEW_PROPS].map((name) => [name, `prop-${name}`]),
) as { readonly [N in PropName]: `prop-${N}` };

/** Oggetti di scena: campanella, pendolino, lampi, telefono, pallone, contratto e simili. */
export function ensureProps(scene: Phaser.Scene): void {
  if (scene.textures.exists(PROP_KEYS['panel-on'])) return;
  const all = paintProps();
  for (const name of Object.keys(PROP_KEYS) as PropName[])
    pixTexture(scene, PROP_KEYS[name], all[name]);
}

/** Tutti gli oggetti come griglie di pixel: puro, nessun Phaser, utile anche ai test. */
export function paintProps(): Record<PropName, Pix> {
  const out = {} as Record<PropName, Pix>;
  const bell = new Pix(11, 12);
  const gold = 0xf2c555;
  fill(bell, 4, 0, 3, 3, 0x8a5a36);
  for (let y = 3; y < 10; y++) {
    const w = Math.min(4, 1 + Math.floor((y - 3) / 1.5));
    for (let x = 5 - w; x <= 5 + w; x++)
      bell.set(x, y, x >= 5 + w - 1 ? shade(gold, 0.75) : x <= 5 - w + 1 ? shade(gold, 1.2) : gold);
  }
  fill(bell, 4, 10, 3, 1, 0x6b5428);
  out.bell = bell.outlined();

  const pend = new Pix(7, 30);
  for (let y = 0; y < 22; y++) pend.set(3, y, 0xd9d4bf);
  for (let y = 22; y < 29; y++) {
    const w = y < 26 ? Math.floor((y - 22) / 1.4) + 1 : 29 - y;
    for (let x = 3 - w; x <= 3 + w; x++) pend.set(x, y, x > 3 ? 0xc99a3b : 0xf2c555);
  }
  out.pendulum = pend.outlined();

  // Archi del suono: si mettono ai lati di ciò che squilla.
  const arcs = new Pix(5, 9);
  for (const [x, y] of [
    [1, 1],
    [2, 2],
    [3, 3],
    [3, 4],
    [3, 5],
    [2, 6],
    [1, 7],
  ] as const)
    arcs.set(x, y, 0xfff1b8);
  out.ring = arcs.outlined();

  const phone = new Pix(6, 8);
  fill(phone, 1, 1, 4, 6, 0x1b1b1f);
  fill(phone, 2, 2, 2, 4, 0x7fd0ff);
  out.phone = phone;

  const bottle = new Pix(7, 16);
  fill(bottle, 2, 0, 3, 2, 0x2f5d8a);
  fill(bottle, 1, 3, 5, 12, (x) => (x === 1 ? 0xd7f1ff : x === 5 ? 0x7fb4cf : 0xa9dbf2));
  fill(bottle, 1, 7, 5, 3, 0xf6f1e3);
  out.bottle = bottle.outlined();

  const paper = new Pix(3, 2);
  fill(paper, 0, 0, 3, 2, 0xf6f1e3);
  out.paper = paper;

  const flash = new Pix(9, 9);
  for (let i = 0; i < 9; i++) {
    flash.set(4, i, i === 4 ? 0xffffff : 0xfff6d6);
    flash.set(i, 4, i === 4 ? 0xffffff : 0xfff6d6);
  }
  fill(flash, 3, 3, 3, 3, 0xffffff);
  out.flash = flash;

  // Pallone del campetto, un po' consumato.
  const ball = new Pix(9, 9);
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++) {
      const d = (x - 4) ** 2 + (y - 4) ** 2;
      if (d <= 16) ball.set(x, y, x + y > 10 ? 0xc9c3b4 : 0xf6f1e3);
    }
  fill(ball, 3, 3, 3, 3, 0x2a2335);
  ball.set(1, 5, 0x2a2335);
  ball.set(7, 2, 0x2a2335);
  ball.set(6, 7, 0x2a2335);
  out.ball = ball.outlined();

  // Contratto: foglio con righe e firma in fondo.
  const sheet = new Pix(14, 18);
  fill(sheet, 0, 0, 14, 18, (x, y) => (x === 13 || y === 17 ? 0xd9d2c0 : 0xf6f1e3));
  for (let y = 3; y < 13; y += 2) fill(sheet, 2, y, y === 3 ? 6 : 10, 1, 0x8a8f9a);
  fill(sheet, 2, 15, 6, 1, 0x2f5d8a);
  out.contract = sheet.outlined();

  const pen = new Pix(12, 3);
  fill(pen, 0, 1, 9, 1, 0x1b1b1f);
  fill(pen, 0, 0, 9, 1, 0x4a4f58);
  fill(pen, 9, 1, 3, 1, 0xf2c555);
  out.pen = pen.outlined();

  // Zero gigante per il maxischermo del salotto TV: niente cifre nel carattere, si disegna.
  const zero = new Pix(22, 30);
  for (let y = 0; y < 30; y++)
    for (let x = 0; x < 22; x++) {
      const d = ((x - 10.5) / 10.5) ** 2 + ((y - 14.5) / 14.5) ** 2;
      const hole = ((x - 10.5) / 5) ** 2 + ((y - 14.5) / 9) ** 2;
      if (d <= 1 && hole > 1) zero.set(x, y, x > 14 ? 0xd94a3a : 0xff6b4a);
    }
  out.zero = zero.outlined(0x0b0f14);

  // Paletta del tabellone: gira quando cambia una riga.
  const flap = new Pix(60, 5);
  fill(flap, 0, 0, 60, 5, (_x, y) => (y === 2 ? 0x0e1116 : 0x1d222b));
  out.flap = flap;

  paintNewProps(out);
  return out;
}

/** Microfono con la bandierina della testata. */
export function microphone(scene: Phaser.Scene, flag: number): string {
  const p = new Pix(8, 18);
  for (let y = 9; y < 18; y++) p.set(4, y, 0x3a3f46);
  fill(p, 2, 0, 5, 6, (x, y) => ((x + y) % 2 ? 0x2a2e33 : 0x4a5058));
  fill(p, 1, 6, 7, 4, flag);
  fill(p, 1, 9, 7, 1, shade(flag, 0.7));
  return pixTexture(scene, `prop-mic-${flag}`, p.outlined());
}

/** Stemma inventato: scudo o cerchio con banda, solo forme e colori. */
export function crest(scene: Phaser.Scene, color: number, round: boolean): string {
  const p = new Pix(18, 20);
  const second = shade(color, 0.55);
  for (let y = 1; y < 19; y++)
    for (let x = 1; x < 17; x++) {
      const inside = round
        ? (x - 8.5) ** 2 + (y - 9.5) ** 2 <= 64
        : y < 12 || Math.abs(x - 8.5) < (19 - y) * 1.1;
      if (inside) p.set(x, y, Math.abs(x - y) < 3 ? 0xf6f1e3 : x < 9 ? color : second);
    }
  return pixTexture(scene, `prop-crest-${color}-${round ? 1 : 0}`, p.outlined());
}

/** Panca dello spogliatoio, in primo piano. */
export function bench(scene: Phaser.Scene): string {
  return pixTexture(scene, 'room-bench', paintBench());
}

/** Sagome dei cronisti in controluce, alcuni col telefono alzato verso il palco. */
export function pressCrowd(scene: Phaser.Scene): string {
  const key = 'room-journalists';
  if (scene.textures.exists(key)) return key;
  const p = new Pix(ROOM_W, 22);
  const rnd = seeded(11);
  const body = 0x0d141c;
  for (let i = 0; i < 9; i++) {
    const cx = 8 + i * 18 + Math.floor(rnd() * 6);
    const top = 6 + Math.floor(rnd() * 4);
    for (let y = top; y < top + 8; y++)
      for (let x = cx - 4; x <= cx + 4; x++)
        if ((x - cx) ** 2 / 16 + (y - top - 4) ** 2 / 16 <= 1) p.set(x, y, body);
    fill(p, cx - 8, top + 7, 17, 22 - top - 7, body);
    if (rnd() < 0.5) {
      fill(p, cx + 5, top - 4, 4, 6, 0x1b1b1f);
      fill(p, cx + 6, top - 3, 2, 4, 0x9fe0ff);
      p.line(cx + 6, top + 2, cx + 4, top + 8, () => body, 2);
    }
  }
  // Telecamera a sinistra.
  fill(p, 0, 2, 22, 11, 0x23272e);
  fill(p, 22, 4, 6, 7, 0x2f343c);
  fill(p, 24, 6, 3, 3, 0x6fa8dc);
  fill(p, 3, 4, 3, 2, 0xd33b3b);
  return pixTexture(scene, key, p.outlined(0x05080c));
}

/** Tifosi agli arrivi: teste in controluce e sciarpe tese col colore di casa. */
export function fans(scene: Phaser.Scene, ours: number, seed: number): string {
  const key = `room-fans-${ours}-${seed}`;
  if (scene.textures.exists(key)) return key;
  const w = 84;
  const p = new Pix(w, 24);
  const rnd = seeded(seed);
  const tones = [0x2b2433, 0x34293f, 0x3d3149];
  for (let i = 0; i < 7; i++) {
    const cx = 6 + i * 12 + Math.floor(rnd() * 4);
    const top = 6 + Math.floor(rnd() * 5);
    const body = tones[i % tones.length]!;
    for (let y = top; y < top + 7; y++)
      for (let x = cx - 3; x <= cx + 3; x++)
        if ((x - cx) ** 2 / 10 + (y - top - 3) ** 2 / 12 <= 1) p.set(x, y, body);
    fill(p, cx - 6, top + 6, 13, 24 - top - 6, body);
    if (i % 2 === 0) {
      // Sciarpa tesa sopra la testa, a strisce.
      p.line(cx - 6, top + 6, cx - 5, top - 3, () => body, 2);
      p.line(cx + 5, top + 6, cx + 4, top - 3, () => body, 2);
      fill(p, cx - 5, top - 5, 11, 3, (x) => (Math.floor(x / 2) % 2 ? ours : 0xf6f1e3));
    }
  }
  return pixTexture(scene, key, p.outlined(0x120e18));
}

/** Disegna una riga di schema ('#' pieno) con il colore scelto per ogni punto. */
function rows(
  p: Pix,
  pattern: readonly string[],
  x0: number,
  y0: number,
  color: (x: number, y: number) => number,
) {
  pattern.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '#') p.set(x0 + x, y0 + y, color(x, y));
  });
}

const STAR = ['..#..', '.###.', '#####', '.###.', '.#.#.'] as const;

/** Oggetti delle scene nuove: misure pensate accanto ai busti 36x44 e alla campanella 11x12. */
function paintNewProps(out: Record<PropName, Pix>) {
  // Busta chiusa col sigillo di ceralacca.
  const env = new Pix(16, 11);
  for (let x = 1; x < 15; x++) {
    const vy = 1 + Math.round(Math.min(x - 1, 14 - x) * 0.7);
    for (let y = 1; y < 10; y++)
      env.set(
        x,
        y,
        y === vy ? 0xb9ad8c : x === 14 || y === 9 ? 0xd9cfb4 : y < vy ? 0xe8dcc0 : 0xf3ead2,
      );
  }
  fill(env, 7, 5, 2, 2, 0xb8322b);
  env.set(7, 5, 0xe0567a);
  out.envelope = env.outlined();

  // Coppa piccola del torneo di quartiere.
  const cup = new Pix(13, 14);
  const gold = (x: number, l: number, r: number) =>
    x <= l ? 0xfff1b8 : x >= r ? 0xc99a3b : 0xf2c555;
  for (let y = 1; y < 8; y++) {
    const w = y < 5 ? 4 : 8 - y;
    for (let x = 6 - w; x <= 6 + w; x++) cup.set(x, y, y === 1 ? 0xfff1b8 : gold(x, 6 - w, 6 + w));
  }
  for (const [x, y] of [
    [1, 3],
    [1, 4],
    [2, 2],
    [2, 5],
  ] as const) {
    cup.set(x, y, 0xd9ae48);
    cup.set(12 - x, y, 0xc99a3b);
  }
  fill(cup, 6, 8, 1, 2, 0xc99a3b);
  fill(cup, 4, 10, 5, 1, 0xf2c555);
  fill(cup, 3, 11, 7, 2, (x) => (x === 3 ? 0x7a5030 : 0x5a3820));
  out.cup = cup.outlined();

  // Due calzettoni rossi portafortuna, lunghi fino al ginocchio.
  const socks = new Pix(16, 18);
  const sock = (x0: number, y0: number) => {
    fill(socks, x0, y0, 4, 12, (x, y) => {
      if (y === y0) return 0xf6f1e3;
      if (y === y0 + 1) return 0xd9d2c0;
      if (y === y0 + 3) return 0xf6f1e3;
      return x === x0 ? 0xe0564a : x === x0 + 3 ? 0xa82a2a : 0xd33b3b;
    });
    fill(socks, x0, y0 + 12, 6, 2, (x, y) =>
      y === y0 + 13 ? 0xa82a2a : x === x0 ? 0xe0564a : 0xd33b3b,
    );
    socks.set(x0 + 6, y0 + 13, 0xa82a2a);
    socks.set(x0 + 1, y0 + 14, 0x8a2020);
    socks.set(x0 + 2, y0 + 14, 0x8a2020);
  };
  sock(1, 1);
  sock(8, 2);
  out.socks = socks.outlined();

  // Cartelli del sole e della nuvola, col manico.
  const card = (bg: number) => {
    const p = new Pix(16, 22);
    fill(p, 1, 1, 14, 14, (x, y) =>
      x === 1 || y === 1 ? shade(bg, 1.06) : x === 14 || y === 14 ? shade(bg, 0.8) : bg,
    );
    fill(p, 7, 15, 2, 6, (x) => (x === 7 ? 0x8a5a36 : 0x6b4226));
    return p;
  };
  const sun = card(0xfff6dc);
  for (let y = 2; y < 14; y++)
    for (let x = 2; x < 14; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      const ray = Math.abs(((Math.atan2(y - 7.5, x - 7.5) / Math.PI) * 4) % 1) < 0.3;
      if (d < 3.3) sun.set(x, y, x + y < 14 ? 0xffe08a : 0xffc94a);
      else if (d > 4.2 && d < 5.6 && ray) sun.set(x, y, 0xf29a2a);
    }
  out.sun = sun.outlined();
  const cloud = card(0xdce8f0);
  for (let y = 2; y < 11; y++)
    for (let x = 2; x < 14; x++) {
      const inside =
        Math.hypot(x - 5, y - 7.5) < 2.6 ||
        Math.hypot(x - 8, y - 6) < 3.1 ||
        Math.hypot(x - 11, y - 7.5) < 2.4;
      if (inside && y < 10) cloud.set(x, y, y < 6 ? 0xf2f5f7 : y > 8 ? 0x8a929b : 0xb9c1c8);
    }
  for (const [x, y] of [
    [5, 11],
    [8, 12],
    [11, 11],
    [6, 13],
    [10, 13],
  ] as const)
    cloud.set(x, y, 0x2f8ad0);
  out.cloud = cloud.outlined();

  // Microfono della radio locale, col filo che pende.
  const mic = new Pix(9, 30);
  rows(mic, ['.###.', '#####', '#####', '#####', '.###.'], 2, 1, (x, y) =>
    x === 1 && y === 1 ? 0x9aa3ac : (x + y) % 2 ? 0x2a2e33 : 0x5d656c,
  );
  fill(mic, 1, 6, 7, 4, (x, y) => (y === 9 ? 0x8a2420 : x === 1 ? 0xe0564a : 0xb8322b));
  fill(mic, 4, 7, 1, 1, 0xf6f1e3);
  fill(mic, 3, 10, 3, 8, (x) => (x === 3 ? 0x3a3f46 : 0x1b1b1f));
  const wire = [
    [4, 18],
    [4, 20],
    [2, 22],
    [2, 24],
    [6, 26],
    [7, 28],
  ] as const;
  for (let i = 1; i < wire.length; i++)
    mic.line(wire[i - 1]![0], wire[i - 1]![1], wire[i]![0], wire[i]![1], () => 0x2a2e33);
  out.radiomic = mic.outlined();

  // Scontrino lunghissimo, arrotolato in cima e strappato in fondo.
  const rec = new Pix(10, 43);
  fill(rec, 1, 1, 8, 40, (x, y) =>
    y === 1 ? 0xd9d2c0 : y === 3 ? 0xb9b2a6 : x === 8 ? 0xe6e1d6 : 0xf6f1e3,
  );
  const rnd = seeded(3);
  for (let y = 6; y < 33; y += 2) {
    fill(rec, 2, y, 2 + Math.floor(rnd() * 3), 1, 0x8a8f9a);
    rec.set(7, y, 0x4a4f58);
  }
  fill(rec, 2, 35, 6, 1, 0x4a4f58);
  fill(rec, 2, 37, 6, 1, 0x4a4f58);
  for (let x = 1; x < 9; x++) rec.set(x, 41, x % 2 ? 0xf6f1e3 : EMPTY);
  out.receipt = rec.outlined();

  // Lavagna mobile: scarpa e stella a gesso, unite da una linea tratteggiata.
  const board = new Pix(30, 36);
  fill(board, 1, 1, 28, 22, (x, y) =>
    x < 2 || y < 2 ? 0xa46a3e : x > 26 || y > 20 ? 0x6b4226 : 0x8a5a36,
  );
  fill(board, 3, 3, 24, 18, (x, y) => ((x * 5 + y * 3) % 11 === 0 ? 0x34463a : 0x2b3a30));
  rows(board, ['.##....', '.###...', '.#####.', '#######', '#.#.#..'], 5, 14, () => 0xe8e4d8);
  rows(board, STAR, 19, 4, () => 0xe8e4d8);
  board.line(12, 15, 19, 8, (t) => (Math.round(t * 7) % 2 ? 0x2b3a30 : 0x9fa89c));
  fill(board, 8, 21, 3, 1, 0xf6f1e3);
  board.line(5, 23, 2, 33, () => 0x6b4226, 2);
  board.line(23, 23, 26, 33, () => 0x6b4226, 2);
  fill(board, 4, 28, 22, 1, 0x6b4226);
  fill(board, 1, 34, 3, 1, 0x2a2e33);
  fill(board, 26, 34, 3, 1, 0x2a2e33);
  out.chalkboard = board.outlined();

  // Piatto di pasta fumante.
  const plate = new Pix(18, 15);
  for (let y = 5; y < 14; y++)
    for (let x = 1; x < 17; x++) {
      const dish = ((x - 8.5) / 7.6) ** 2 + ((y - 11) / 2.6) ** 2 <= 1;
      const pasta = y <= 10 && ((x - 8.5) / 5) ** 2 + ((y - 9) / 3.2) ** 2 <= 1;
      const sauce = ((x - 8.5) / 3) ** 2 + ((y - 7.5) / 1.5) ** 2 <= 1;
      if (sauce) plate.set(x, y, x > 9 ? 0x9e2620 : 0xc8322b);
      else if (pasta) plate.set(x, y, (x + y) % 3 === 0 ? 0xd9b04a : 0xf2d27a);
      else if (dish) plate.set(x, y, y === 13 ? 0xb9b2a6 : y > 11 ? 0xd9d2c0 : 0xf6f1e3);
    }
  plate.set(9, 6, 0x4c8a4a);
  const steamy = plate.outlined();
  for (const [x, y] of [
    [6, 3],
    [7, 2],
    [6, 1],
    [7, 0],
    [11, 4],
    [10, 3],
    [11, 2],
    [10, 1],
  ] as const)
    steamy.set(x, y, y % 2 ? 0xe6eaee : 0xc9d0d6);
  out.plate = steamy;

  // Pennarello della lavagna tattica.
  const marker = new Pix(15, 5);
  fill(marker, 1, 1, 9, 3, (_x, y) => (y === 3 ? 0xd9d2c0 : 0xf6f1e3));
  fill(marker, 4, 1, 3, 3, 0x2f5d8a);
  fill(marker, 10, 1, 3, 3, (_x, y) => (y === 1 ? 0x4f86bd : 0x2f5d8a));
  marker.set(13, 2, 0x1f4466);
  out.marker = marker.outlined();

  // Maglia bianca stesa, da firmare.
  const shirt = new Pix(28, 22);
  for (let y = 1; y < 21; y++)
    for (let x = 1; x < 27; x++) {
      const torso = x >= 7 && x <= 20 && y >= 2;
      const shoulders = y <= 2 && x >= 4 && x <= 23;
      const sleeve = y >= 2 && y <= 7 && (x <= 6 || x >= 21) && !(y === 7 && (x === 1 || x === 26));
      if (!torso && !shoulders && !sleeve) continue;
      const collar = y <= 3 && Math.abs(x - 13.5) < 4.5 - y;
      let c = 0xf6f1e3;
      if (collar) c = y === 1 ? 0x8a8f9a : 0xd9d2c0;
      else if (sleeve && (y === 7 || x === 1 || x === 26)) c = 0x8a8f9a;
      else if (x === 20 || y === 20 || (torso && (x - y + 40) % 9 === 0)) c = 0xd9d2c0;
      shirt.set(x, y, c);
    }
  out.shirt = shirt.outlined();

  // Trofeo grande della finale, da reggere in due.
  const tro = new Pix(24, 34);
  for (let y = 1; y < 15; y++) {
    const w = y < 7 ? 8 : Math.max(1, Math.round(8 - (y - 6) * 0.85));
    for (let x = 12 - w; x < 12 + w; x++)
      tro.set(
        x,
        y,
        y === 1
          ? 0xfff1b8
          : y === 2 && x > 12 - w && x < 11 + w
            ? 0x8a6a2a
            : gold(x, 13 - w, 10 + w),
      );
  }
  for (const [x, y] of [
    [2, 3],
    [3, 3],
    [1, 4],
    [1, 5],
    [1, 6],
    [1, 7],
    [2, 8],
    [2, 9],
    [3, 10],
    [4, 11],
  ] as const) {
    tro.set(x, y, 0xd9ae48);
    tro.set(23 - x, y, 0xc99a3b);
  }
  fill(tro, 10, 15, 4, 3, (x) => gold(x, 10, 13));
  fill(tro, 9, 18, 6, 2, (x) => gold(x, 9, 14));
  fill(tro, 10, 20, 4, 3, (x) => gold(x, 10, 13));
  fill(tro, 7, 23, 10, 2, (x) => gold(x, 7, 16));
  fill(tro, 5, 25, 14, 8, (x) => (x === 5 ? 0x5a4030 : x === 18 ? 0x24180e : 0x3a2a1a));
  fill(tro, 9, 28, 6, 2, (_x, y) => (y === 28 ? 0xf2c555 : 0xc99a3b));
  tro.set(6, 4, 0xffffff);
  tro.set(7, 5, 0xffffff);
  out.trophy = tro.outlined();

  out['panel-off'] = paintPanel(false);
  out['panel-on'] = paintPanel(true);
  paintStagingProps(out);
}

/** Oggetti chiesti dalle regie delle scene nuove: telefono grande, coni, sedia, bicchiere... */
function paintStagingProps(out: Record<PropName, Pix>) {
  // Telefono grande, schermo acceso: si deve leggere anche in mano a un busto.
  const phone = new Pix(8, 14);
  fill(phone, 0, 0, 8, 14, (x, y) =>
    x === 0 || y === 0 || x === 7 || y === 13 ? 0x0b0f14 : 0x2a2e33,
  );
  fill(phone, 2, 2, 4, 9, (x, y) =>
    x - y === -1 || x - y === -2 ? 0xe8f7ff : y < 5 ? 0xbfeaff : y < 8 ? 0x7fd0ff : 0x4f9fd0,
  );
  fill(phone, 3, 1, 2, 1, 0x5d656c);
  fill(phone, 3, 11, 2, 1, 0x8a8f9a);
  out['phone-big'] = phone;

  // Cono d'allenamento arancione con la fascia bianca.
  const cone = new Pix(9, 9);
  for (let y = 1; y < 7; y++) {
    const w = Math.floor(y / 2);
    for (let x = 4 - w; x <= 4 + w; x++)
      cone.set(x, y, y === 4 ? 0xf6f1e3 : x > 4 ? 0xd96a1f : 0xf28a2e);
  }
  fill(cone, 1, 7, 7, 1, 0xb8551a);
  out.cone = cone.outlined();

  // Sedia di legno vista di fronte.
  const chair = new Pix(12, 16);
  const wood = (x: number) => (x <= 2 ? 0xa46a3e : x >= 9 ? 0x6b4226 : 0x8a5a36);
  fill(chair, 2, 1, 8, 2, wood);
  fill(chair, 2, 5, 8, 1, wood);
  fill(chair, 2, 1, 1, 14, () => 0xa46a3e);
  fill(chair, 9, 1, 1, 14, () => 0x6b4226);
  fill(chair, 1, 8, 10, 2, (_x, y) => (y === 8 ? 0xc48a52 : 0x8a5a36));
  out.chair = chair.outlined();

  // Bicchiere per il brindisi.
  const glass = new Pix(7, 10);
  fill(glass, 1, 1, 5, 7, (x, y) =>
    y < 3 ? 0xfff6dc : x === 1 ? 0xffe08a : x === 5 ? 0xc99a3b : 0xf2c555,
  );
  fill(glass, 2, 8, 3, 1, 0xd9e4ea);
  out.glass = glass.outlined();

  // Giornale locale piegato: testata scura, foto, colonne.
  const news = new Pix(18, 13);
  fill(news, 1, 1, 16, 11, (x, y) => (x === 16 || y === 11 ? 0xd9d2c0 : 0xf6f1e3));
  fill(news, 2, 2, 14, 2, 0x2a2e33);
  fill(news, 2, 5, 6, 5, (x, y) => ((x + y) % 2 ? 0x8a8f9a : 0xb9b2a6));
  for (let y = 5; y < 11; y += 2) fill(news, 9, y, 6, 1, 0x8a8f9a);
  out.newspaper = news.outlined();

  // Piatto vuoto, con la scia del sugo.
  const dish = new Pix(18, 7);
  for (let y = 1; y < 6; y++)
    for (let x = 1; x < 17; x++)
      if (((x - 8.5) / 7.6) ** 2 + ((y - 3) / 2.6) ** 2 <= 1)
        dish.set(x, y, y === 5 ? 0xb9b2a6 : y > 3 ? 0xd9d2c0 : 0xf6f1e3);
  fill(dish, 6, 2, 4, 1, 0xc8322b);
  dish.set(11, 3, 0x9e2620);
  out.dish = dish.outlined();

  // Freccia gialla da lavagna tattica.
  const arrow = new Pix(15, 7);
  fill(arrow, 1, 3, 9, 1, 0xffd86b);
  rows(arrow, ['#...', '##..', '###.', '####', '###.', '##..', '#...'], 10, 0, (x) =>
    x === 3 ? 0xf2a53a : 0xffd86b,
  );
  out.arrow = arrow.outlined(0x0b0f14);
}
