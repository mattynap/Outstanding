import { buildSkeleton, FRAME_H, FRAME_W, rasterize, type Gait, type PoseInput } from './figure';

export const DIRECTIONS = 8;
export const RUN_PHASES = 12;
export const IDLE_FRAMES = 4;
/** Calcio: caricamento, contatto, accompagnamento. KICK_CONTACT è il fotogramma del piede sulla palla. */
const KICK_SWING = [-0.35, -0.75, -1, 0.1, 0.65, 1];
export const KICK_FRAMES = KICK_SWING.length;
export const KICK_CONTACT = 3;
const IDLE_BREATH = [0, 0.5, 1, 0.5];
/** Inclinazione del busto in corsa (radianti): costante, accelerazione, scatto. */
const RUN_LEAN = [0.1, 0.24, 0.38];
/** Profondità della frenata: forte, media, leggera. */
const BRAKE_DEPTH = [1, 0.6, 0.3];

export type Lean = 0 | 1 | 2;
export type BrakeLevel = 0 | 1 | 2;
/** Direzione dello slittamento rispetto al corpo: avanti, destra, dietro, sinistra. */
export type Skid = 0 | 1 | 2 | 3;

export type Frame =
  | { pose: 'idle'; dir: number; index: number }
  | { pose: 'run'; dir: number; gait: Gait; lean: Lean; index: number }
  | { pose: 'brake'; dir: number; skid: Skid; level: BrakeLevel }
  | { pose: 'kick'; dir: number; index: number };

export function frameName(f: Frame): string {
  switch (f.pose) {
    case 'idle':
      return `idle:${f.dir}:${f.index}`;
    case 'run':
      return `run:${f.dir}:${f.gait}:${f.lean}:${f.index}`;
    case 'brake':
      return `brake:${f.dir}:${f.skid}:${f.level}`;
    case 'kick':
      return `kick:${f.dir}:${f.index}`;
  }
}

function poseOf(f: Frame): PoseInput {
  switch (f.pose) {
    case 'idle':
      return { kind: 'idle', breath: IDLE_BREATH[f.index]! };
    case 'run':
      return { kind: 'run', phase: f.index / RUN_PHASES, gait: f.gait, lean: RUN_LEAN[f.lean]! };
    case 'brake':
      return { kind: 'brake', depth: BRAKE_DEPTH[f.level]!, skid: (f.skid * Math.PI) / 2 };
    case 'kick':
      return { kind: 'kick', swing: KICK_SWING[f.index]! };
  }
}

export function allFrames(): Frame[] {
  const out: Frame[] = [];
  for (let dir = 0; dir < DIRECTIONS; dir++) {
    for (let index = 0; index < IDLE_FRAMES; index++) out.push({ pose: 'idle', dir, index });
    for (const gait of ['jog', 'run'] as const)
      for (const lean of [0, 1, 2] as const)
        for (let index = 0; index < RUN_PHASES; index++)
          out.push({ pose: 'run', dir, gait, lean, index });
    for (const skid of [0, 1, 2, 3] as const)
      for (const level of [0, 1, 2] as const) out.push({ pose: 'brake', dir, skid, level });
    for (let index = 0; index < KICK_FRAMES; index++) out.push({ pose: 'kick', dir, index });
  }
  return out;
}

export interface Atlas {
  width: number;
  height: number;
  /** Indici di palette, riga per riga. */
  pixels: Uint8Array;
  frames: Map<string, { x: number; y: number }>;
}

/** Tutti i fotogrammi in un'unica griglia di indici di palette, colorabile per ogni divisa. */
export function buildAtlas(): Atlas {
  const list = allFrames();
  const cols = 32;
  const rows = Math.ceil(list.length / cols);
  const width = cols * FRAME_W;
  const height = rows * FRAME_H;
  const pixels = new Uint8Array(width * height);
  const frames = new Map<string, { x: number; y: number }>();
  list.forEach((f, i) => {
    const x = (i % cols) * FRAME_W;
    const y = Math.floor(i / cols) * FRAME_H;
    const px = rasterize(buildSkeleton(poseOf(f)), (f.dir * Math.PI * 2) / DIRECTIONS);
    for (let r = 0; r < FRAME_H; r++)
      pixels.set(px.subarray(r * FRAME_W, (r + 1) * FRAME_W), (y + r) * width + x);
    frames.set(frameName(f), { x, y });
  });
  return { width, height, pixels, frames };
}
