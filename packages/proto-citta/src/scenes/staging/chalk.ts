import { CAST_LOOK } from '../../pixel/cast';
import { PROP_KEYS, bench } from '../../pixel/props';
import { type Kit, type Staging } from './kit';

/** Lavagna del disegno: legno, cornice, poi il verde su cui si scrive. */
const SLATE = 0x2b3a30;
const CHALK = 0xe8e4d8;

/** Spogliatoio: Bertazzi unisce col gesso una scarpa e una stella; Dario aspetta coi coni. */
export function chalk(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, enter } = k;
  const { hand, bounce, mark, flashAt, impact } = k;
  const rival = person(CAST_LOOK.rival, 40, 72, 'idle', 10);
  scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
  // Lavagna mobile a terra, a destra; il Mister le sta accanto, girato verso di lei.
  const board = { x: 70, y: 59 };
  scene.add.image(board.x, board.y, PROP_KEYS.chalkboard).setOrigin(0).setDepth(24);
  const at = (x: number, y: number) => ({ x: board.x + x, y: board.y + y });
  const coachX = 118;
  const coachY = 104;
  const coach = person(CAST_LOOK.coach, coachX, coachY, 'idle', 26);
  coach.sprite.setFlipX(true);
  const g = hand(coachX, coachY);
  const grip = { x: 2 * coachX - g.x, y: g.y };
  // Il gesso: un punto che corre lungo il tratteggio, dalla scarpa alla stella.
  const shoe = at(12, 15);
  const star = at(21, 6);
  const dot = keep(scene.add.rectangle(grip.x, grip.y, 2, 2, 0xffffff).setDepth(27));
  const twinkle = keep(
    scene.add
      .image(star.x, star.y + 1, 'prop-flash')
      .setDepth(27)
      .setAlpha(0),
  );
  // Per le risposte: gomma sulla stella, tre movimenti al posto dello slogan.
  const erase = keep(
    scene.add
      .rectangle(star.x - 3, star.y - 3, 7, 7, SLATE)
      .setOrigin(0)
      .setDepth(25)
      .setAlpha(0),
  );
  const wipe = keep(
    scene.add
      .rectangle(at(3, 3).x, at(3, 3).y, 24, 18, SLATE)
      .setOrigin(0)
      .setDepth(25)
      .setAlpha(0),
  );
  const moves = [0, 1, 2].map((i) => {
    const y = at(0, 6 + i * 5).y;
    const parts = [
      scene.add.rectangle(at(6, 0).x, y, 12, 1, CHALK).setOrigin(0),
      scene.add.rectangle(at(17, 0).x, y - 1, 1, 3, CHALK).setOrigin(0),
      scene.add.rectangle(at(4, 0).x, y - 1, 1, 3, CHALK).setOrigin(0),
    ];
    for (const p of parts) keep(p.setDepth(26).setAlpha(0));
    return parts;
  });
  const cones = [24, 40, 56].map((x, i) =>
    keep(
      scene.add
        .image(x, 92 - (i % 2) * 2, PROP_KEYS.cone)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(30),
    ),
  );
  const coneAt = cones.map((c) => ({ x: c.x, y: c.y }));

  const reset = () => {
    pose(coach, 'hold');
    dot.setPosition(grip.x, grip.y).setAlpha(1);
    twinkle.setAlpha(0);
    erase.setAlpha(0);
    wipe.setAlpha(0);
    for (const p of moves.flat()) p.setAlpha(0);
    cones.forEach((c, i) => c.setPosition(coneAt[i]!.x, coneAt[i]!.y).setAlpha(1));
    rival.sprite.y = 72;
  };
  /** Il gesso va dalla scarpa alla stella; in fondo la stella brilla. */
  const trace = (delay: number, repeat: number) => {
    if (still) {
      dot.setPosition(star.x, star.y + 3);
      return;
    }
    dot.setPosition(shoe.x, shoe.y);
    scene.tweens.add({
      targets: dot,
      x: star.x - 1,
      y: star.y + 3,
      duration: 700,
      delay,
      repeat,
      repeatDelay: 500,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: twinkle,
      alpha: 1,
      duration: 90,
      delay: delay + 700,
      yoyo: true,
      repeat,
      repeatDelay: 1110,
    });
  };

  pose(rival, 'idle');
  enter(coach, 1);
  later(420, () => pose(coach, 'hold'));
  trace(500, 0);
  later(500, () => talkUp(coach, 2200));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        trace(0, 0);
        talkUp(coach, 2200);
      } else {
        // Dario, accanto ai coni, guarda la lavagna e poi te.
        pose(coach, 'hold');
        pose(rival, 'doubt');
        later(900, () => pose(rival, 'idle'));
        dot.setPosition(star.x - 1, star.y + 3);
      }
    },
    gag() {
      cut();
      reset();
      trace(0, -1);
      mark(star.x + 4, star.y - 6);
      pose(rival, 'idle');
      bounce(rival.sprite, 72, 1, 400);
    },
    react(choice) {
      cut();
      reset();
      dot.setPosition(star.x - 1, star.y + 3);
      if (choice === 0) {
        // Dario prende metà dei coni.
        later(200, () => pose(rival, 'hold'));
        cones.slice(0, 2).forEach((c, i) => {
          move(c, { x: 48, y: 64, scale: 1 }, 380, 200 + i * 180, 'Quad.easeOut');
          move(c, { alpha: 0 }, 120, 560 + i * 180);
        });
        later(800, () => pose(rival, 'smile'));
        play(coach, 'nod', 'smile');
      } else if (choice === 1) {
        // Dario fotografa la lavagna; Bertazzi cancella la stella col dorso della mano.
        pose(rival, 'phone');
        flashAt(48, 60, 1, 200);
        pose(coach, 'doubt');
        later(700, () => pose(coach, 'hold'));
        move(erase, { alpha: 1 }, 260, 800);
        move(dot, { alpha: 0 }, 100, 800);
        impact(false, 800);
      } else {
        // Via lo slogan: tre movimenti da provare, e i coni li sposta il Mister.
        move(wipe, { alpha: 1 }, 260, 0);
        move(dot, { alpha: 0 }, 100, 0);
        moves.forEach((parts, i) => {
          for (const p of parts) move(p, { alpha: 1 }, 120, 400 + i * 350);
        });
        talkUp(coach, 1400);
        later(1500, () => play(coach, 'nod', 'smile'));
        if (!still) cones.forEach((c, i) => loop(c, { x: coneAt[i]!.x + 6 }, 700, 1500 + i * 120));
        pose(rival, 'idle');
      }
    },
  };
}
