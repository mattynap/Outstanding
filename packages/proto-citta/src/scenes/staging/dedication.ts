import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS, bench } from '../../pixel/props';
import { ROOM_H, ROOM_W } from '../../pixel/rooms';
import { KEEPER, type Kit, type Staging } from './kit';

/**
 * La firma in grande: un ghirigoro di pennarello sulla maglia, senza lettere leggibili
 * (x, y, larghezza, altezza). Un'onda che si stringe, poi una sottolineatura.
 */
const BIG_NAME: readonly (readonly [number, number, number, number])[] = [
  ...Array.from({ length: 22 }, (_, i) => {
    const x = 60 + i;
    return [x, Math.round(53 + 3 * Math.sin(i / 1.6) * (1 - i / 30)), 1, 2] as const;
  }),
  [62, 58, 20, 1],
];
const INK = 0x1b1b1f;

/** Spogliatoio: Dario stende la maglia bianca accanto al trofeo; manca la dedica. */
export function dedication(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talk, enter } = k;
  const { hand, bounce, flashAt, impact, lowered } = k;
  const keeper = person(KEEPER, -BUST_W, 72, 'smile', 10);
  scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
  // Maglia stesa sulla panca, trofeo accanto.
  const shirtAt = { x: 70, y: 66 };
  const shirt = keep(
    scene.add.image(shirtAt.x, shirtAt.y, PROP_KEYS.shirt).setOrigin(0.5, 1).setDepth(21),
  );
  scene.add.image(102, 64, PROP_KEYS.trophy).setOrigin(0.5, 1).setDepth(21);
  const pens = [54, 86].map((x, i) =>
    keep(
      scene.add
        .image(x, 67, PROP_KEYS.marker)
        .setOrigin(0.5, 1)
        .setAngle(i ? 8 : -6)
        .setDepth(22)
        .setAlpha(0),
    ),
  );
  const name = BIG_NAME.map(([x, y, w, h]) =>
    keep(scene.add.rectangle(x, y, w, h, INK).setOrigin(0).setDepth(23).setAlpha(0)),
  );
  // Lo spazio dello sponsor: toppa col colore della cravatta del procuratore e un cerchio.
  const sponsor = [
    scene.add.rectangle(63, 49, 14, 8, 0x7a2f8f).setOrigin(0),
    scene.add.rectangle(68, 51, 4, 4, 0xf6f1e3).setOrigin(0),
  ].map((r) => keep(r.setDepth(23).setAlpha(0)));
  const rivalX = 34;
  const rival = person(CAST_LOOK.rival, rivalX, ROOM_H, 'idle', 30);
  const agentX = 128;
  const agent = person(CAST_LOOK.agent, agentX, ROOM_H, 'idle', 30);
  const grip = hand(rivalX, ROOM_H);
  const pen = keep(
    scene.add
      .image(grip.x + 3, grip.y - 3, PROP_KEYS.marker)
      .setAngle(-40)
      .setDepth(31),
  );

  const outside = () =>
    [
      [22, 16],
      [138, 20],
      [30, 40],
    ].forEach(([x, y], i) => flashAt(x!, y!, 2, 200 + i * 260));
  const reset = () => {
    shirt.setPosition(shirtAt.x, shirtAt.y).setScale(1).setAlpha(1).setDepth(21);
    for (const p of pens) p.setAlpha(1);
    for (const n of name) n.setAlpha(0);
    for (const s of sponsor) s.setAlpha(0);
    pen
      .setPosition(grip.x + 3, grip.y - 3)
      .setAngle(-40)
      .setAlpha(0);
    rival.sprite.setX(rivalX).setFlipX(false);
    agent.sprite.setX(agentX);
    keeper.sprite.setX(-BUST_W);
    pose(rival, 'idle');
  };
  const raisePen = () => {
    pose(rival, 'hold');
    pen.setAlpha(1);
  };

  reset();
  for (const p of pens) p.setAlpha(0);
  agent.sprite.setX(ROOM_W + BUST_W);
  shirt.setScale(0.3, 1);
  enter(rival, -1);
  move(shirt, { scaleX: 1 }, 400, 400, 'Back.easeOut');
  later(450, () => talk(rival, 'idle', 2400));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        for (const p of pens) p.setAlpha(0);
        agent.sprite.setX(ROOM_W + BUST_W);
        talk(rival, 'idle', 2400);
      } else {
        // Salvemini posa due pennarelli; fuori, i fotografi.
        for (const p of pens) p.setAlpha(0);
        enter(agent, 1);
        pens.forEach((p, i) => move(p, { alpha: 1 }, 150, 500 + i * 200));
        outside();
      }
    },
    gag() {
      cut();
      reset();
      raisePen();
      // Il pennarello gira sopra la maglia: chi scrive, e cosa?
      if (!still) {
        loop(pen, { x: grip.x + 8 }, 300);
        loop(pen, { y: grip.y - 6 }, 220);
      }
      outside();
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // Arriva il custode: Dario gli consegna la maglia.
        keeper.sprite.setX(-BUST_W);
        move(keeper.sprite, { x: 64 }, 500, 0, 'Quad.easeOut');
        later(500, () => play(keeper, 'nod', 'smile'));
        later(600, () => shirt.setDepth(12));
        move(shirt, { y: 72, scale: 0.8 }, 300, 600, 'Quad.easeOut');
        pose(rival, 'smile');
      } else if (choice === 1) {
        // Il nome enorme; i fotografi si avvicinano, Dario lascia cadere il pennarello.
        name.forEach((n, i) => move(n, { alpha: 1 }, 40, 100 + i * 35));
        outside();
        impact(false, 900);
        later(900, () => {
          pose(rival, 'doubt');
          pen.setPosition(grip.x + 3, grip.y - 3).setAlpha(1);
        });
        move(pen, { y: 94, angle: 120 }, 360, 950, 'Quad.easeIn');
        later(1500, () => rival.sprite.setFlipX(true));
      } else {
        // Lo spazio allo sponsor: Salvemini chiude l'accordo, i cronisti passano oltre.
        for (const s of sponsor) move(s, { alpha: 1 }, 200, 200);
        later(300, () => play(agent, 'nod', 'smile'));
        bounce(agent.sprite, ROOM_H, 1, 260);
        lowered(pen);
      }
    },
  };
}
