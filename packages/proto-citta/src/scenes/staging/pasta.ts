import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS } from '../../pixel/props';
import { type Kit, type Staging } from './kit';

/** Trattoria: Dario fa girare un piatto fumante accanto alla coppa; Salvemini cerca la foto. */
export function pasta(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talk, enter } = k;
  const { bounce, flashAt, impact, desk } = k;
  const agentX = 126;
  const agentY = 73;
  const agent = person(CAST_LOOK.agent, agentX, agentY, 'phone', 9);
  const rivalX = 68;
  const rival = person(CAST_LOOK.rival, rivalX, 72, 'idle', 10);
  desk(66);
  const TABLE = 67;
  const cupAt = { x: 100, y: TABLE };
  const cup = keep(scene.add.image(cupAt.x, cupAt.y, PROP_KEYS.cup).setOrigin(0.5, 1).setDepth(22));
  // Il piatto gira sul tavolo e passa davanti alla coppa.
  const plateAt = { x: 84, y: TABLE + 1 };
  const plate = keep(
    scene.add.image(plateAt.x, plateAt.y, PROP_KEYS.plate).setOrigin(0.5, 1).setDepth(23),
  );
  // La tavolata: altri piatti che arrivano; vuoti se si mangia dopo la foto.
  const more = [62, 116].map((x) =>
    keep(
      scene.add
        .image(x, TABLE + 1, PROP_KEYS.plate)
        .setOrigin(0.5, 1)
        .setDepth(23)
        .setAlpha(0),
    ),
  );
  const phoneAt = { x: agentX + 3, y: agentY - 13 };

  const full = () => {
    plate.setTexture(PROP_KEYS.plate);
    for (const m of more) m.setTexture(PROP_KEYS.plate);
  };
  const reset = () => {
    full();
    cup.setPosition(cupAt.x, cupAt.y).setScale(1);
    plate.setPosition(plateAt.x, plateAt.y).setAlpha(1);
    for (const m of more) m.setAlpha(0);
    rival.sprite.setX(rivalX);
    pose(agent, 'phone');
  };

  plate.setX(40);
  enter(rival, -1);
  move(plate, { x: plateAt.x }, 600, 300, 'Sine.easeOut');
  later(450, () => talk(rival, 'smile', 2400));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') talk(rival, 'smile', 2400);
      else {
        // Salvemini prova lo scatto; il piatto gira.
        pose(rival, 'idle');
        flashAt(phoneAt.x, phoneAt.y, 1, 200);
        bounce(agent.sprite, agentY, 1, 300);
      }
    },
    gag() {
      cut();
      reset();
      // Il piatto va avanti e indietro davanti alla coppa, che resta ferma.
      plate.setX(62);
      if (!still) loop(plate, { x: 116 }, 900);
      pose(rival, 'smile');
      flashAt(phoneAt.x, phoneAt.y, 3, 300);
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // La coppa si sposta per fare posto: piatti per tutti.
        move(cup, { x: 132, y: TABLE + 2 }, 400, 0, 'Quad.easeOut');
        more.forEach((m, i) => {
          m.setY(TABLE + 12);
          move(m, { alpha: 1, y: TABLE + 1 }, 300, 400 + i * 200, 'Back.easeOut');
        });
        later(400, () => pose(rival, 'smile'));
        bounce(rival.sprite, 72, 1, 260);
        play(agent, 'nod', 'smile');
      } else if (choice === 1) {
        // La foto parte; Dario se ne va col piatto, a servire gli altri.
        flashAt(phoneAt.x, phoneAt.y, 2, 0);
        impact(false, 0);
        move(cup, { y: TABLE - 3 }, 100, 0, 'Quad.easeOut');
        move(cup, { y: TABLE }, 160, 100, 'Bounce.easeOut');
        pose(rival, 'doubt');
        later(600, () => pose(rival, 'idle'));
        move(rival.sprite, { x: -BUST_W }, 700, 700, 'Quad.easeIn');
        move(plate, { x: -20 }, 700, 700, 'Quad.easeIn');
      } else {
        // Foto per lo sponsor; quando si mangia restano solo piatti vuoti.
        flashAt(phoneAt.x, phoneAt.y, 1, 0);
        for (const m of more) move(m, { alpha: 1 }, 200, 200);
        later(900, () => {
          plate.setTexture(PROP_KEYS.dish);
          for (const m of more) m.setTexture(PROP_KEYS.dish);
          pose(rival, 'doubt');
        });
        later(900, () => play(agent, 'nod', 'smile'));
      }
    },
  };
}
