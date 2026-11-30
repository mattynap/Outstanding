import type Phaser from 'phaser';
import type { Vec } from '../sim/types';
import { toScreen, type Camera } from '../view/projection';

type G = Phaser.GameObjects.Graphics;
type Pt = { x: number; y: number };
// fillPoints/strokePoints leggono solo x e y: i tipi di Phaser chiedono Vector2 completi.
const V = (p: Pt[]) => p as unknown as Phaser.Math.Vector2[];

export const COLORS = {
  grassA: 0x2f7a35,
  grassB: 0x2a6e30,
  beyond: 0x1f5626,
  line: 0xe8f2e4,
  net: 0xdfe8e0,
  post: 0xf7f7f2,
  shadow: 0x000000,
  outline: 0x1a1423,
  skin: 0xd9a066,
  hair: 0x3b2a20,
  player: 0x2457c8,
  mate: 0x3a78e0,
  keeper: 0xe8b828,
  shorts: 0xf0f0f0,
  ball: 0xffffff,
  ui: 0xffffff,
  accent: 0xffd23f,
};

const GOAL_HEIGHT = 2.44;
const NET_DEPTH = 1.8;

/** Quadrilatero di campo fra due coordinate y, proiettato. */
function band(g: G, cam: Camera, x0: number, x1: number, y0: number, y1: number, color: number) {
  const a = toScreen({ x: x0, y: y0 }, cam);
  const b = toScreen({ x: x1, y: y0 }, cam);
  const c = toScreen({ x: x1, y: y1 }, cam);
  const d = toScreen({ x: x0, y: y1 }, cam);
  g.fillStyle(color, 1);
  g.fillPoints(V([a, b, c, d]), true);
}

function fieldLine(g: G, cam: Camera, pts: Vec[], closed = false) {
  const s = pts.map((p) => toScreen(p, cam));
  g.lineStyle(2, COLORS.line, 0.85);
  g.strokePoints(V(s), closed, closed);
}

export function drawPitch(g: G, cam: Camera, halfWidth: number, goalLineY: number) {
  band(g, cam, -halfWidth - 6, halfWidth + 6, goalLineY, goalLineY + 8, COLORS.beyond);
  const stripe = 2.5;
  for (let y = -10, i = 0; y < goalLineY; y += stripe, i++) {
    band(
      g,
      cam,
      -halfWidth,
      halfWidth,
      y,
      Math.min(y + stripe, goalLineY),
      i % 2 ? COLORS.grassA : COLORS.grassB,
    );
  }
  band(g, cam, -halfWidth - 6, -halfWidth, -10, goalLineY, COLORS.beyond);
  band(g, cam, halfWidth, halfWidth + 6, -10, goalLineY, COLORS.beyond);

  const L = goalLineY;
  fieldLine(g, cam, [
    { x: -halfWidth, y: -10 },
    { x: -halfWidth, y: L },
    { x: halfWidth, y: L },
    { x: halfWidth, y: -10 },
  ]);
  fieldLine(g, cam, [
    { x: -16, y: L },
    { x: -16, y: L - 16 },
    { x: 16, y: L - 16 },
    { x: 16, y: L },
  ]);
  fieldLine(g, cam, [
    { x: -6, y: L },
    { x: -6, y: L - 5.5 },
    { x: 6, y: L - 5.5 },
    { x: 6, y: L },
  ]);
  const arc: Vec[] = [];
  for (let a = -0.93; a <= 0.93; a += 0.08)
    arc.push({ x: 9 * Math.sin(a), y: L - 11 - 9 * Math.cos(a) });
  fieldLine(
    g,
    cam,
    arc.filter((p) => p.y <= L - 16),
  );
  const spot = toScreen({ x: 0, y: L - 11 }, cam);
  g.fillStyle(COLORS.line, 0.9);
  g.fillRect(spot.x - 2, spot.y - 1, 4, 3);
}

/** Rete e fondo della porta: si disegnano prima di tutto il resto. */
export function drawGoalBack(g: G, cam: Camera, goalHalfWidth: number, goalLineY: number) {
  const h = GOAL_HEIGHT * cam.scale;
  const back = goalLineY + NET_DEPTH;
  const bl = toScreen({ x: -goalHalfWidth, y: back }, cam);
  const br = toScreen({ x: goalHalfWidth, y: back }, cam);
  const fl = toScreen({ x: -goalHalfWidth, y: goalLineY }, cam);
  const fr = toScreen({ x: goalHalfWidth, y: goalLineY }, cam);
  g.fillStyle(0x0f2a14, 0.55);
  g.fillPoints(
    V([
      { x: bl.x, y: bl.y - h * 0.85 },
      { x: br.x, y: br.y - h * 0.85 },
      { x: fr.x, y: fr.y },
      { x: fl.x, y: fl.y },
    ]),
    true,
  );
  g.lineStyle(1, COLORS.net, 0.45);
  const cols = 12;
  for (let i = 0; i <= cols; i++) {
    const t = i / cols;
    const x = bl.x + (br.x - bl.x) * t;
    g.lineBetween(x, bl.y, x, bl.y - h * 0.85);
  }
  for (let j = 0; j <= 5; j++) {
    const y = bl.y - (h * 0.85 * j) / 5;
    g.lineBetween(bl.x, y, br.x, y);
  }
  // Fianchi della rete.
  for (const [f, b] of [
    [fl, bl],
    [fr, br],
  ] as const) {
    g.lineBetween(f.x, f.y - h, b.x, b.y - h * 0.85);
    g.lineBetween(f.x, f.y, b.x, b.y);
  }
}

/** Pali e traversa: entità alla profondità della linea. */
export function drawGoalFrame(g: G, cam: Camera, goalHalfWidth: number, goalLineY: number) {
  const h = GOAL_HEIGHT * cam.scale;
  const l = toScreen({ x: -goalHalfWidth, y: goalLineY }, cam);
  const r = toScreen({ x: goalHalfWidth, y: goalLineY }, cam);
  const w = Math.max(3, Math.round(cam.scale * 0.16));
  g.fillStyle(COLORS.outline, 1);
  g.fillRect(l.x - w / 2 - 1, l.y - h - 1, w + 2, h + 2);
  g.fillRect(r.x - w / 2 - 1, r.y - h - 1, w + 2, h + 2);
  g.fillRect(l.x - w / 2 - 1, l.y - h - 1, r.x - l.x + w + 2, w + 2);
  g.fillStyle(COLORS.post, 1);
  g.fillRect(l.x - w / 2, l.y - h, w, h);
  g.fillRect(r.x - w / 2, r.y - h, w, h);
  g.fillRect(l.x - w / 2, l.y - h, r.x - l.x + w, w);
}

/** Figura pixel semplice: piedi sul punto di campo. */
export function drawFigure(
  g: G,
  cam: Camera,
  pos: Vec,
  shirt: number,
  faceLeft: boolean,
  tick: number,
  moving: boolean,
) {
  const p = toScreen(pos, cam);
  const u = Math.max(2, Math.round(cam.scale / 7));
  g.fillStyle(COLORS.shadow, 0.28);
  g.fillEllipse(p.x, p.y, u * 7, u * 2.4);
  const x0 = Math.round(p.x - u * 3);
  const y0 = Math.round(p.y - u * 14);
  const px = (cx: number, cy: number, w: number, h: number, c: number) => {
    g.fillStyle(c, 1);
    g.fillRect(x0 + cx * u, y0 + cy * u, w * u, h * u);
  };
  const step = moving ? Math.floor(tick / 8) % 2 : 0;
  // Contorno.
  px(1, 0, 4, 1, COLORS.outline);
  px(0, 1, 6, 12, COLORS.outline);
  // Gambe.
  px(1, 10, 2, 3 - step, COLORS.skin);
  px(3, 10, 2, 3 - (1 - step), COLORS.skin);
  px(1, 12 - step, 2, 1, COLORS.outline);
  px(3, 11 + step, 2, 1, COLORS.outline);
  // Pantaloncini, maglia, braccia.
  px(1, 8, 4, 2, COLORS.shorts);
  px(1, 4, 4, 4, shirt);
  px(0, 4, 1, 3, shirt);
  px(5, 4, 1, 3, shirt);
  // Testa.
  px(1, 1, 4, 3, COLORS.skin);
  px(1, 1, 4, 1, COLORS.hair);
  px(faceLeft ? 4 : 1, 1, 1, 2, COLORS.hair);
}

export function drawBall(g: G, cam: Camera, pos: Vec) {
  const p = toScreen(pos, cam);
  const r = Math.max(3, Math.round(cam.scale * 0.17));
  g.fillStyle(COLORS.shadow, 0.3);
  g.fillEllipse(p.x + r * 0.4, p.y + r * 0.3, r * 2.4, r * 1.1);
  g.fillStyle(COLORS.outline, 1);
  g.fillCircle(p.x, p.y - r, r + 1);
  g.fillStyle(COLORS.ball, 1);
  g.fillCircle(p.x, p.y - r, r);
  g.fillStyle(COLORS.outline, 0.7);
  g.fillRect(p.x - 1, p.y - r - 1, 2, 2);
}
