/** Palette controllata, ricavata dalla tavola di riferimento. Indice 0 = trasparente. */
export type Material = 'skin' | 'hair' | 'shirt' | 'shorts' | 'sock' | 'boot';
export type Tone = 0 | 1 | 2; // ombra, base, luce

export const OUTLINE = 1;
export const EYE = 2;
const MATERIALS: Material[] = ['skin', 'hair', 'shirt', 'shorts', 'sock', 'boot'];

/** Indice di palette per materiale e tono. */
export function colorIndex(m: Material, tone: Tone): number {
  return 3 + MATERIALS.indexOf(m) * 3 + tone;
}

export type Kit = Record<Material, [string, string, string]>;

export const HOME_KIT: Kit = {
  skin: ['#a4603f', '#c98a62', '#e0aa80'],
  hair: ['#24140f', '#3a2220', '#5a3428'],
  shirt: ['#1c3474', '#2f56a8', '#4a74cc'],
  shorts: ['#b4b0b2', '#e8e8e6', '#ffffff'],
  sock: ['#b4b0b2', '#e8e8e6', '#ffffff'],
  boot: ['#2e1a16', '#4a2a22', '#6a3e30'],
};

/** Compagno: stessa squadra, maglia più chiara e capelli castani per distinguerlo. */
export const MATE_KIT: Kit = {
  ...HOME_KIT,
  hair: ['#4a2e16', '#6e4824', '#8e6234'],
  shirt: ['#2a5cb8', '#4583e4', '#6aa2f2'],
};

export const KEEPER_KIT: Kit = {
  ...HOME_KIT,
  shirt: ['#a8780c', '#e8b828', '#f6d660'],
  shorts: ['#16161e', '#2c2c38', '#46465a'],
  sock: ['#16161e', '#2c2c38', '#46465a'],
};

/** Difensore avversario: maglia rossa, pantaloncini scuri. */
export const DEFENDER_KIT: Kit = {
  ...HOME_KIT,
  hair: ['#15100e', '#2a201c', '#40302a'],
  shirt: ['#7c1a20', '#b82a30', '#dc4a48'],
  shorts: ['#16161e', '#2c2c38', '#46465a'],
  sock: ['#7c1a20', '#b82a30', '#dc4a48'],
};

/** Colori RGB in ordine di indice, da usare per costruire le texture. */
export function paletteColors(kit: Kit): string[] {
  const out = ['#00000000', '#1b1216', '#1b1216'];
  for (const m of MATERIALS) out.push(...kit[m]);
  return out;
}
