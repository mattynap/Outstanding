import type Phaser from 'phaser';
import { Pix, shade } from './pix';
import { ROOM_W, fill, pixTexture } from './rooms';

/** Valori pseudo casuali fissi: la stessa folla è sempre uguale. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Oggetti di scena: campanella, pendolino, lampi, telefono, pallone, contratto e simili. */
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
  pixTexture(scene, 'prop-ring', arcs.outlined());

  const phone = new Pix(6, 8);
  fill(phone, 1, 1, 4, 6, 0x1b1b1f);
  fill(phone, 2, 2, 2, 4, 0x7fd0ff);
  pixTexture(scene, 'prop-phone', phone);

  const bottle = new Pix(7, 16);
  fill(bottle, 2, 0, 3, 2, 0x2f5d8a);
  fill(bottle, 1, 3, 5, 12, (x) => (x === 1 ? 0xd7f1ff : x === 5 ? 0x7fb4cf : 0xa9dbf2));
  fill(bottle, 1, 7, 5, 3, 0xf6f1e3);
  pixTexture(scene, 'prop-bottle', bottle.outlined());

  const paper = new Pix(3, 2);
  fill(paper, 0, 0, 3, 2, 0xf6f1e3);
  pixTexture(scene, 'prop-paper', paper);

  const flash = new Pix(9, 9);
  for (let i = 0; i < 9; i++) {
    flash.set(4, i, i === 4 ? 0xffffff : 0xfff6d6);
    flash.set(i, 4, i === 4 ? 0xffffff : 0xfff6d6);
  }
  fill(flash, 3, 3, 3, 3, 0xffffff);
  pixTexture(scene, 'prop-flash', flash);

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
  pixTexture(scene, 'prop-ball', ball.outlined());

  // Contratto: foglio con righe e firma in fondo.
  const sheet = new Pix(14, 18);
  fill(sheet, 0, 0, 14, 18, (x, y) => (x === 13 || y === 17 ? 0xd9d2c0 : 0xf6f1e3));
  for (let y = 3; y < 13; y += 2) fill(sheet, 2, y, y === 3 ? 6 : 10, 1, 0x8a8f9a);
  fill(sheet, 2, 15, 6, 1, 0x2f5d8a);
  pixTexture(scene, 'prop-contract', sheet.outlined());

  const pen = new Pix(12, 3);
  fill(pen, 0, 1, 9, 1, 0x1b1b1f);
  fill(pen, 0, 0, 9, 1, 0x4a4f58);
  fill(pen, 9, 1, 3, 1, 0xf2c555);
  pixTexture(scene, 'prop-pen', pen.outlined());

  // Zero gigante per il maxischermo del salotto TV: niente cifre nel carattere, si disegna.
  const zero = new Pix(22, 30);
  for (let y = 0; y < 30; y++)
    for (let x = 0; x < 22; x++) {
      const d = ((x - 10.5) / 10.5) ** 2 + ((y - 14.5) / 14.5) ** 2;
      const hole = ((x - 10.5) / 5) ** 2 + ((y - 14.5) / 9) ** 2;
      if (d <= 1 && hole > 1) zero.set(x, y, x > 14 ? 0xd94a3a : 0xff6b4a);
    }
  pixTexture(scene, 'prop-zero', zero.outlined(0x0b0f14));

  // Paletta del tabellone: gira quando cambia una riga.
  const flap = new Pix(60, 5);
  fill(flap, 0, 0, 60, 5, (_x, y) => (y === 2 ? 0x0e1116 : 0x1d222b));
  pixTexture(scene, 'prop-flap', flap);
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
  const p = new Pix(ROOM_W, 18);
  fill(p, 0, 0, ROOM_W, 6, (x, y) => (y === 0 ? 0xc89a62 : x % 31 === 0 ? 0x8a5a36 : 0xa97b4c));
  fill(p, 0, 6, ROOM_W, 2, 0x6e4528);
  for (const x of [10, 75, 145]) fill(p, x, 8, 4, 10, 0x4a3020);
  return pixTexture(scene, 'room-bench', p);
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
