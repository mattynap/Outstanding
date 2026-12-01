import { colorIndex, EYE, OUTLINE, type Material, type Tone } from './palette';

/**
 * Manichino 3D minimo proiettato con la camera di tre quarti del campo e rasterizzato
 * alla risoluzione nativa: ogni fotogramma ha stesse proporzioni, stessa luce e
 * ancoraggio ai piedi fisso, in qualunque direzione e posa.
 * Unità: pixel di disegno. Assi locali: x destra, y avanti, z su.
 */

export const FRAME_W = 32;
export const FRAME_H = 40;
/** Punto a terra sotto il corpo: coincide con la posizione di campo. */
export const ANCHOR_X = 16;
export const ANCHOR_Y = 37;
/** Rapporto della profondità del campo (vScale della camera). */
const DEPTH = 0.8;
const COS_A = Math.cos((40 * Math.PI) / 180);
const SIN_A = Math.sin((40 * Math.PI) / 180);

type V3 = { x: number; y: number; z: number };
const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
const add3 = (a: V3, b: V3): V3 => v(a.x + b.x, a.y + b.y, a.z + b.z);
const sub3 = (a: V3, b: V3): V3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
const mul3 = (a: V3, k: number): V3 => v(a.x * k, a.y * k, a.z * k);
const len3 = (a: V3) => Math.hypot(a.x, a.y, a.z);

interface Part {
  a: V3;
  b: V3;
  r: number;
  mat: (t: number) => Material;
  head?: boolean;
  /** Lato dell'arto: -1 sinistro, 1 destro. Di profilo il lato lontano va in ombra. */
  side?: -1 | 1;
}

export type PoseInput =
  | { kind: 'idle'; breath: number }
  | { kind: 'run'; phase: number; gait: 'jog' | 'run'; lean: number }
  | { kind: 'brake'; depth: number; skid: number }
  /** swing: -1 gamba tutta indietro, 0 piede sulla palla, 1 gamba alta in avanti. */
  | { kind: 'kick'; swing: number };

export interface Skeleton {
  parts: Part[];
  eyes: V3[];
  facingDir: V3;
}

const PELVIS_Z = 11;
const THIGH = 5.2;
const SHIN = 5;
const ANKLE_Z = 1.3;

/** Gambe: dati anca e caviglia, il ginocchio va avanti nel piano della gamba. */
function knee(hip: V3, ankle: V3, forward: V3): V3 {
  const d = sub3(ankle, hip);
  const dist = Math.min(len3(d), THIGH + SHIN - 1e-3);
  const u = mul3(d, 1 / (len3(d) || 1));
  const a = (THIGH * THIGH - SHIN * SHIN + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a));
  // Direzione perpendicolare a u, verso "forward".
  const f = sub3(forward, mul3(u, forward.x * u.x + forward.y * u.y + forward.z * u.z));
  const fl = len3(f) || 1;
  return add3(add3(hip, mul3(u, a)), mul3(f, h / fl));
}

/** Rotazione di p attorno a un asse orizzontale passante per c, con angolo dato. */
function tilt(p: V3, c: V3, tx: number, ty: number): V3 {
  const ang = Math.hypot(tx, ty);
  if (ang < 1e-9) return p;
  // Asse perpendicolare alla direzione di inclinazione (tx, ty).
  const k = v(-ty / ang, tx / ang, 0);
  const q = sub3(p, c);
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const kxq = v(k.y * q.z - k.z * q.y, k.z * q.x - k.x * q.z, k.x * q.y - k.y * q.x);
  const kdq = k.x * q.x + k.y * q.y + k.z * q.z;
  const r = add3(add3(mul3(q, cos), mul3(kxq, sin)), mul3(k, kdq * (1 - cos)));
  return add3(r, c);
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export type Gait = 'jog' | 'run';

const GAITS: Record<Gait, { step: number; stance: number; lift: number }> = {
  jog: { step: 10, stance: 0.42, lift: 2.5 },
  run: { step: 16, stance: 0.3, lift: 4.5 },
};

/** Pixel percorsi dal corpo in un ciclo completo (due passi). */
export const RUN_CYCLE_PX: Record<Gait, number> = {
  jog: 2 * GAITS.jog.step,
  run: 2 * GAITS.run.step,
};

interface LegPlan {
  foot: V3; // caviglia
  toeDir: number; // inclinazione della punta (avanti positiva)
}

export function runLeg(q: number, side: number, gait: Gait): LegPlan {
  const g = GAITS[gait];
  // In appoggio il piede arretra esattamente quanto avanza il corpo: niente scivolamento.
  const travel = g.stance * 2 * g.step;
  const front = travel / 2 + 0.6;
  const x = side * 1.9;
  if (q < g.stance) {
    const u = q / g.stance;
    return { foot: v(x, front - travel * u, ANKLE_Z), toeDir: 0 };
  }
  const u = (q - g.stance) / (1 - g.stance);
  const y = front - travel + travel * smooth(u);
  // Il tallone sale verso il gluteo all'inizio dello slancio.
  const z = ANKLE_Z + g.lift * Math.sin(Math.PI * Math.min(1, u * 1.15));
  const back = gait === 'run' ? -2.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)) : 0;
  return { foot: v(x, y + back, z), toeDir: u < 0.5 ? -0.6 : 0.2 };
}

export function buildSkeleton(pose: PoseInput): Skeleton {
  let pelvisZ = PELVIS_Z;
  let feet: [LegPlan, LegPlan];
  let lean = { x: 0, y: 0 };
  let arms: [V3, V3, V3, V3]; // gomito e mano sinistra, gomito e mano destra (relativi alla spalla)
  let breath = 0;
  let headBack = 0;

  if (pose.kind === 'idle') {
    breath = pose.breath;
    feet = [
      { foot: v(-2.3, 0.3, ANKLE_Z), toeDir: 0 },
      { foot: v(2.3, -0.2, ANKLE_Z), toeDir: 0 },
    ];
    arms = [v(-0.6, 0, -4), v(-0.4, 0.8, -7.5), v(0.6, 0, -4), v(0.4, 0.8, -7.5)];
  } else if (pose.kind === 'run') {
    const p = pose.phase;
    feet = [runLeg(p % 1, -1, pose.gait), runLeg((p + 0.5) % 1, 1, pose.gait)];
    // Il bacino scende in appoggio e sale in volo: il peso si vede nel saliscendi.
    const bob = Math.cos(4 * Math.PI * p);
    pelvisZ = PELVIS_Z - (pose.gait === 'run' ? 0.9 : 0.4) - 0.6 * bob;
    lean = { x: 0, y: pose.lean };
    // Di profilo il braccio si vede solo se oscilla ben oltre la sagoma del busto.
    const swing = (pose.gait === 'run' ? 4.6 : 2.6) * Math.sin(2 * Math.PI * p);
    // Braccia piegate, in opposizione alle gambe.
    arms = [
      v(-0.8, swing * 0.7, -3.4),
      v(-0.6, swing + 2.4, -5.0),
      v(0.8, -swing * 0.7, -3.4),
      v(0.6, -swing + 2.4, -5.0),
    ];
  } else if (pose.kind === 'kick') {
    const s = pose.swing;
    const back = Math.max(0, -s);
    const fwd = Math.max(0, s);
    // Piede d'appoggio sotto il corpo (di profilo è quello lontano: più in fuori sembrerebbe sollevato); la gamba destra carica dietro e passa oltre.
    feet = [
      { foot: v(-1.2, 0.3, ANKLE_Z), toeDir: 0 },
      {
        // Da dietro la gamba si legge solo se esce di lato: larga nel caricamento, incrociata alla fine.
        foot: v(
          1.9 + 2.6 * back - 2.2 * fwd,
          2 - 8 * back + 5 * fwd,
          ANKLE_Z + 0.9 + 5.2 * back + 6 * fwd * fwd,
        ),
        toeDir: -0.8 * back + 0.9 * fwd,
      },
    ];
    pelvisZ = PELVIS_Z - 0.8 - 0.6 * back + 1.2 * fwd;
    // Busto sopra la palla al contatto, poi si rialza con lo slancio.
    lean = { x: -0.08 - 0.14 * back + 0.1 * fwd, y: 0.18 - 0.26 * fwd };
    headBack = 0.5;
    // Braccia in opposizione alla gamba che calcia, la sinistra larga per l'equilibrio.
    arms = [
      v(-1.8, 1.6 * back - 1.2 * fwd, -3.2),
      v(-3.4, 3.6 * back - 2.6 * fwd, -4.2),
      v(1.0, -1.6 * back + 1.4 * fwd, -3.4),
      v(1.0, -3.2 * back + 3 * fwd, -5.2),
    ];
  } else {
    // Frenata: il piede davanti (nella direzione dello slittamento) si pianta, busto indietro.
    const d = pose.depth; // 0..1
    const sx = Math.sin(pose.skid);
    const sy = Math.cos(pose.skid);
    // Piedi larghi: da dietro la frenata si legge dall'appoggio aperto, non dall'altezza.
    // Il piede piantato va avanti e in fuori: da dietro si vede la V delle gambe.
    const along = (k: number, side: number, out: number) =>
      v(sx * k + sy * side * out, sy * k - sx * side * out, ANKLE_Z);
    feet = [
      { foot: along(1 + 2.5 * d, -1, 2.1 + 2.4 * d), toeDir: 0.5 * d },
      { foot: along(-1 - 1.5 * d, 1, 2.1 + 0.8 * d), toeDir: 0 },
    ];
    pelvisZ = PELVIS_Z - 0.9 * d;
    lean = { x: -sx * 0.26 * d, y: -sy * 0.26 * d };
    // Lo sguardo resta in avanti: il collo recupera parte dell'inclinazione del busto.
    headBack = 0.7;
    const fwd = 2 + 2.5 * d;
    // Braccia larghe per l'equilibrio.
    const wide = 1 + 1.4 * d;
    arms = [
      v(-1.4 - 0.6 * d, sy * 0.8, -3.6),
      v(-wide + sx * fwd, sy * fwd * 0.6, -4.5 + 2 * d),
      v(1.4 + 0.6 * d, sy * 0.8, -3.6),
      v(wide + sx * fwd, sy * fwd * 0.6, -4.5 + 2 * d),
    ];
  }

  const pelvis = v(0, 0, pelvisZ);
  const up = (p: V3) => tilt(add3(p, v(0, 0, 0)), pelvis, lean.x, lean.y);
  const chestZ = pelvisZ + 6.6 + breath * 0.6;
  const shL = up(v(-2.6, 0, chestZ));
  const shR = up(v(2.6, 0, chestZ));
  const armL = up(v(-4.2, 0, chestZ - 0.4));
  const armR = up(v(4.2, 0, chestZ - 0.4));
  const neckBase = up(v(0, 0, chestZ + 1));
  const headC = tilt(
    up(v(0, 0.3, chestZ + 5.6 + breath * 0.2)),
    neckBase,
    -lean.x * headBack,
    -lean.y * headBack,
  );
  const waist = up(v(0, 0, pelvisZ + 1.6));
  const hipL = v(-1.9, 0, pelvisZ);
  const hipR = v(1.9, 0, pelvisZ);
  const forward = v(0, 1, 0);

  const parts: Part[] = [];
  const solid = (m: Material) => () => m;
  // Gambe: coscia dentro i pantaloncini nella parte alta, poi ginocchio, calzettone, scarpa.
  for (const [hip, plan, side] of [
    [hipL, feet[0], -1],
    [hipR, feet[1], 1],
  ] as const) {
    const ankle = plan.foot;
    const k = knee(hip, ankle, forward);
    parts.push({ a: hip, b: k, r: 1.45, mat: (t) => (t < 0.45 ? 'shorts' : 'skin'), side });
    parts.push({ a: k, b: ankle, r: 1.2, mat: (t) => (t < 0.22 ? 'skin' : 'sock'), side });
    const toe = add3(ankle, v(0, 2.2, -0.5 + plan.toeDir));
    parts.push({ a: add3(ankle, v(0, -0.5, -0.2)), b: toe, r: 1.1, mat: solid('boot'), side });
  }
  parts.push({ a: hipL, b: hipR, r: 2.4, mat: solid('shorts') });
  parts.push({ a: waist, b: up(v(0, 0, chestZ - 1.2)), r: 3.2, mat: solid('shirt') });
  parts.push({ a: shL, b: shR, r: 2.0, mat: solid('shirt') });
  parts.push({ a: neckBase, b: up(v(0, 0.2, chestZ + 2.4)), r: 1.2, mat: solid('skin') });
  for (const [sh, el, ha, side] of [
    [armL, arms[0], arms[1], -1],
    [armR, arms[2], arms[3], 1],
  ] as const) {
    const elbow = add3(sh, el);
    const hand = add3(sh, ha);
    parts.push({ a: sh, b: elbow, r: 1.15, mat: (t) => (t < 0.45 ? 'shirt' : 'skin'), side });
    parts.push({ a: elbow, b: hand, r: 1.0, mat: solid('skin'), side });
  }
  parts.push({ a: headC, b: headC, r: 4.1, mat: solid('skin'), head: true });
  const eyes = [add3(headC, v(-1.5, 3.6, -0.2)), add3(headC, v(1.5, 3.6, -0.2))];
  return { parts, eyes, facingDir: forward };
}

interface Projected {
  sx: number;
  sy: number;
  depth: number;
}

function project(p: V3, facing: number): Projected {
  // facing: angolo del verso del corpo sul campo (0 = verso la porta, cioè y+ del campo).
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  const wx = p.x * c + p.y * s;
  const wy = -p.x * s + p.y * c;
  return {
    sx: ANCHOR_X + wx,
    sy: ANCHOR_Y - p.z - wy * DEPTH,
    depth: wy * COS_A - p.z * SIN_A,
  };
}

const LIGHT = (() => {
  const l = { x: -0.5, y: 0.62, z: 0.6 };
  const n = Math.hypot(l.x, l.y, l.z);
  return { x: l.x / n, y: l.y / n, z: l.z / n };
})();

/** Seno minimo dell'angolo di vista oltre cui un lato del corpo conta come lontano. */
const FAR_SIDE = 0.38;

function tone(nx: number, ny: number, nz: number): Tone {
  const lum = nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z;
  return lum > 0.7 ? 2 : lum > 0.12 ? 1 : 0;
}

/**
 * Rasterizza lo scheletro: z-buffer per pixel, luce fissa a tre toni, contorno esterno
 * e contorno interno dove una parte ne copre un'altra molto più lontana.
 * facing: radianti, 0 = verso l'alto dello schermo (la porta), positivo in senso orario.
 */
export function rasterize(sk: Skeleton, facing: number): Uint8Array {
  const W = FRAME_W;
  const H = FRAME_H;
  const idx = new Uint8Array(W * H);
  const zbuf = new Float32Array(W * H).fill(Infinity);
  const owner = new Int16Array(W * H).fill(-1);
  const proj = sk.parts.map((p) => [project(p.a, facing), project(p.b, facing)] as const);
  const c = Math.cos(facing);
  const s = Math.sin(facing);
  // Di profilo e di tre quarti gli arti lontani stanno un tono sotto: le due gambe non si fondono.
  const far = (side: number | undefined) => side !== undefined && -side * s > FAR_SIDE;

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = px + 0.5;
      const y = py + 0.5;
      for (let i = 0; i < sk.parts.length; i++) {
        const part = sk.parts[i]!;
        const [A, B] = proj[i]!;
        const dx = B.sx - A.sx;
        const dy = B.sy - A.sy;
        const l2 = dx * dx + dy * dy;
        const t =
          l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((x - A.sx) * dx + (y - A.sy) * dy) / l2));
        const cx = A.sx + dx * t;
        const cy = A.sy + dy * t;
        const ex = x - cx;
        const ey = y - cy;
        const d2 = ex * ex + ey * ey;
        if (d2 > part.r * part.r) continue;
        const h = Math.sqrt(part.r * part.r - d2);
        const depth = A.depth + (B.depth - A.depth) * t - h;
        const k = py * W + px;
        if (depth >= zbuf[k]!) continue;
        zbuf[k] = depth;
        owner[k] = i;
        // Normale nello schermo: x a destra, y in alto, z verso la camera.
        const nx = ex / part.r;
        const ny = -ey / part.r;
        const nz = h / part.r;
        let mat = part.mat(t);
        if (part.head) {
          // Normale nel mondo, poi nel corpo: decide capelli o viso.
          const wy = ny * SIN_A - nz * COS_A;
          const wz = ny * COS_A + nz * SIN_A;
          const fwd = nx * s + wy * c;
          const hair = wz > 0.42 || fwd < -0.2 || (fwd < 0.35 && wz > 0.05);
          mat = hair ? 'hair' : 'skin';
        }
        const tn = tone(nx, ny, nz);
        idx[k] = colorIndex(mat, far(part.side) ? 0 : tn);
      }
    }
  }

  // Occhi: un pixel ciascuno, solo se rivolti verso la camera.
  for (const e of sk.eyes) {
    const p = project(e, facing);
    const k = Math.floor(p.sy) * W + Math.floor(p.sx);
    const headIdx = sk.parts.findIndex((q) => q.head);
    if (owner[k] === headIdx && p.depth <= zbuf[k]! + 1.2) idx[k] = EYE;
  }

  // Contorno interno: il pixel lontano accanto a una parte molto più vicina diventa linea.
  const out = idx.slice();
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const k = py * W + px;
      if (!idx[k]) {
        const near = [k - 1, k + 1, k - W, k + W].some(
          (n, j) => n >= 0 && n < W * H && idx[n] && (j > 1 || Math.floor(n / W) === py),
        );
        if (near) out[k] = OUTLINE;
        continue;
      }
      for (const n of [k - 1, k + 1, k - W, k + W]) {
        if (n < 0 || n >= W * H || !idx[n]) continue;
        if (owner[n] !== owner[k] && zbuf[n]! < zbuf[k]! - 2.2) {
          out[k] = OUTLINE;
          break;
        }
      }
    }
  }
  return out;
}
