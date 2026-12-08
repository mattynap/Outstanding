import { CAST_LOOK } from '../../pixel/cast';
import { PROP_KEYS } from '../../pixel/props';
import { OURS, type Kit, type Staging } from './kit';

/** Frecce sul maxischermo: x, y, angolo. Le prime sette ci sono già, le altre arrivano nella gag. */
const ARROWS: readonly (readonly [number, number, number])[] = [
  [30, 12, 10],
  [52, 22, -30],
  [76, 12, 170],
  [98, 22, -150],
  [122, 12, 60],
  [136, 24, -60],
  [64, 27, 20],
  [40, 20, 120],
  [88, 17, -100],
  [112, 26, 200],
  [60, 10, -10],
  [132, 10, 80],
  [24, 24, 30],
  [104, 10, -80],
];
const FIRST = 7;
/** Avversari dello schema: un colore caldo che si stacca dallo schermo blu. */
const RIVALS = 0xff8a6b;

/** Salotto TV: Moscardi ferma l'azione coperta di frecce; Bertazzi tiene il pennarello. */
export function replay(k: Kit): Staging {
  const { scene, still, move, later, cut, keep, person, pose, play, talkUp, talk, enter } = k;
  const { hand, bounce, mark, impact, lowered, desk } = k;
  // Sul maxischermo resta posto per lo schema: la scritta del confronto si copre.
  scene.add.rectangle(70, 20, 20, 10, 0x0f3a5c).setOrigin(0).setDepth(1);
  // Giocatori dello schema: pallini delle due squadre.
  const dots: readonly (readonly [number, number, number])[] = [
    [36, 18, OURS],
    [60, 15, OURS],
    [94, 24, OURS],
    [118, 18, OURS],
    [48, 27, RIVALS],
    [84, 9, RIVALS],
    [108, 14, RIVALS],
    [128, 27, RIVALS],
  ];
  for (const [x, y, c] of dots) {
    scene.add
      .rectangle(x - 2, y - 2, 5, 5, 0xf6f1e3)
      .setOrigin(0)
      .setDepth(2);
    scene.add
      .rectangle(x - 1, y - 1, 3, 3, c)
      .setOrigin(0)
      .setDepth(2);
  }
  const arrows = ARROWS.map(([x, y, a], i) =>
    keep(
      scene.add
        .image(x, y, PROP_KEYS.arrow)
        .setAngle(a)
        .setDepth(3)
        .setAlpha(i < FIRST ? 1 : 0),
    ),
  );
  const exit = keep(scene.add.image(100, 26, PROP_KEYS.arrow).setScale(2).setDepth(4).setAlpha(0));
  const ball = keep(scene.add.rectangle(62, 26, 3, 3, 0xffffff).setDepth(5).setAlpha(0));
  const freeze = keep(
    scene.add.rectangle(16, 6, 128, 40, 0xffffff).setOrigin(0).setDepth(6).setAlpha(0),
  );
  // Spia rossa della diretta a parete.
  const live = keep(
    scene.add.rectangle(19, 50, 9, 6, 0xff5a4a).setOrigin(0).setDepth(2).setAlpha(0),
  );
  const coachX = 42;
  const coach = person(CAST_LOOK.coach, coachX, 72, 'idle', 10);
  const hostX = 92;
  const host = person(CAST_LOOK.pundit, hostX, 72, 'idle', 10);
  desk(64);
  const g = hand(coachX, 72);
  const marker = keep(
    scene.add
      .image(g.x + 2, g.y - 2, PROP_KEYS.marker)
      .setAngle(-50)
      .setDepth(12),
  );

  const showFirst = () => arrows.forEach((a, i) => a.setScale(1).setAlpha(i < FIRST ? 1 : 0));
  const reset = () => {
    showFirst();
    exit.setAlpha(0).setPosition(100, 26);
    ball.setAlpha(0);
    freeze.setAlpha(0);
    live.setAlpha(0);
    pose(coach, 'hold');
    marker
      .setPosition(g.x + 2, g.y - 2)
      .setAngle(-50)
      .setAlpha(1);
    pose(host, 'hold');
  };
  /** Fermo immagine: lo schermo lampeggia bianco. */
  const stop = (delay: number) => {
    if (!still) scene.tweens.add({ targets: freeze, alpha: 0.5, duration: 70, delay, yoyo: true });
  };
  const blinkLive = () => {
    live.setAlpha(1);
    if (!still)
      scene.tweens.add({ targets: live, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
  };

  reset();
  pose(coach, 'idle');
  marker.setAlpha(0);
  enter(host, 1);
  stop(450);
  later(450, () => talkUp(host, 2400));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        pose(coach, 'idle');
        marker.setAlpha(0);
        talkUp(host, 2400);
      } else {
        // Il pennarello in mano al Mister; la spia è accesa.
        pose(host, 'idle');
        blinkLive();
      }
    },
    gag() {
      cut();
      reset();
      blinkLive();
      // Le frecce si moltiplicano: ottava, nona, decima versione.
      arrows.slice(FIRST).forEach((a, i) => {
        a.setScale(still ? 1 : 0).setAlpha(1);
        move(a, { scale: 1 }, 160, 200 + i * 180, 'Back.easeOut');
      });
      stop(200 + (ARROWS.length - FIRST) * 180);
      mark(hostX + 8, 30);
      later(400, () => play(host, 'speakUp', 'hold'));
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // Bertazzi cancella sei frecce; Moscardi guarda il tempo e tace.
        arrows.slice(1, FIRST).forEach((a, i) => move(a, { alpha: 0 }, 120, 300 + i * 200));
        if (!still) move(marker, { angle: -20 }, 200, 300);
        talkUp(coach, 1500);
        pose(host, 'doubt');
      } else if (choice === 1) {
        // Una freccia sola, enorme, verso l'uscita: lo studio ride.
        for (const a of arrows) move(a, { alpha: 0.3 }, 200);
        exit.setAlpha(1).setPosition(60, 26);
        move(exit, { x: 124 }, 500, 200, 'Quad.easeIn');
        impact(false, 600);
        later(600, () => pose(host, 'smile'));
        bounce(host.sprite, 72, 1, 200);
        later(700, () => pose(coach, 'doubt'));
        lowered(marker);
      } else {
        // Basta replay: resta una freccia e il pallone che la percorre, come domani in campo.
        for (const a of arrows.slice(1)) move(a, { alpha: 0 }, 200);
        const [x, y] = ARROWS[0]!;
        ball.setPosition(x - 8, y - 1).setAlpha(1);
        if (!still)
          scene.tweens.add({
            targets: ball,
            x: x + 8,
            y: y + 2,
            duration: 600,
            repeat: -1,
            repeatDelay: 250,
          });
        talk(host, 'idle', 1800);
        lowered(marker);
        play(coach, 'nod', 'smile');
      }
    },
  };
}
