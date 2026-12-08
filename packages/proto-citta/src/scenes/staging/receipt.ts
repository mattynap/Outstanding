import { CAST_LOOK } from '../../pixel/cast';
import { PROP_KEYS } from '../../pixel/props';
import { ROOM_H } from '../../pixel/rooms';
import { type Kit, type Staging } from './kit';

/** Trattoria: Salvemini srotola lo scontrino fino a terra, Bertazzi allunga il collo. */
export function receipt(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, enter } = k;
  const { hand, hop, bounce, mark, flashAt, impact, desk } = k;
  const coachY = 78;
  const coach = person(CAST_LOOK.coach, 34, coachY, 'idle', 9);
  const agent = person(CAST_LOOK.agent, 86, 72, 'idle', 10);
  desk(66);
  const grip = hand(86, 72);
  // Lo scontrino è un rotolo: due pezzi della stessa striscia, il secondo arriva a terra.
  const LONG = 43;
  const top = { x: grip.x, y: grip.y - 2 };
  const rest = { y: top.y + LONG - 4, from: 8 };
  const roll = keep(
    scene.add.image(top.x, top.y, PROP_KEYS.receipt).setOrigin(0.5, 0).setDepth(25),
  );
  const tail = keep(
    scene.add
      .image(top.x, rest.y - rest.from, PROP_KEYS.receipt)
      .setOrigin(0.5, 0)
      .setDepth(25),
  );
  const shown = keep({ head: 0, tail: 0 });
  const draw = () => {
    roll.setCrop(0, 0, 10, Math.round(shown.head));
    tail.setCrop(0, rest.from, 10, Math.round(shown.tail));
  };
  const tailMax = ROOM_H - rest.y;
  /** Srotola (o riavvolge) fino alle lunghezze date. */
  const unroll = (head: number, tailLen: number, ms: number, delay = 0) => {
    if (still) {
      shown.head = head;
      shown.tail = tailLen;
      draw();
      return;
    }
    scene.tweens.add({
      targets: shown,
      head,
      tail: tailLen,
      duration: ms,
      delay,
      ease: 'Sine.easeInOut',
      onUpdate: draw,
    });
  };
  const glass = keep(scene.add.image(0, 0, PROP_KEYS.glass).setDepth(12).setAlpha(0));
  const news = keep(
    scene.add.image(80, 84, PROP_KEYS.newspaper).setScale(2).setDepth(40).setAlpha(0),
  );
  const ball = keep(scene.add.image(80, 92, PROP_KEYS.ball).setDepth(40).setAlpha(0));

  const holdRoll = () => pose(agent, 'hold');
  const reset = () => {
    holdRoll();
    pose(coach, 'idle');
    coach.sprite.y = coachY;
    roll.setAngle(0);
    tail.setAngle(0);
    glass.setAlpha(0);
    news.setAlpha(0).setPosition(80, 84);
    ball.setAlpha(0);
    shown.head = LONG;
    shown.tail = tailMax;
    draw();
  };

  shown.head = 0;
  shown.tail = 0;
  draw();
  enter(agent, 1);
  later(420, holdRoll);
  unroll(LONG, 0, 700, 450);
  unroll(LONG, tailMax, 400, 1150);
  later(500, () => talkUp(agent, 2400));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') talkUp(agent, 2400);
      else {
        // Bertazzi allunga il collo oltre lo scontrino.
        move(coach.sprite, { y: coachY - 5 }, 260, 0, 'Back.easeOut');
        later(0, () => pose(coach, 'wide'));
      }
    },
    gag() {
      cut();
      reset();
      // Lo scontrino ondeggia, Bertazzi lo guarda a bocca aperta.
      roll.setAngle(-2);
      if (!still) loop(roll, { angle: 2 }, 500);
      coach.sprite.y = coachY - 5;
      pose(coach, 'wide');
      mark(34 + 8, coachY - 50);
      pose(agent, 'hold');
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // Un giro per tutti: Bertazzi alza il bicchiere, Salvemini riavvolge lo scontrino.
        const g = hand(34, coachY);
        pose(coach, 'hold');
        glass.setPosition(g.x, g.y - 2).setAlpha(1);
        bounce(coach.sprite, coachY, 2, 260);
        unroll(4, 0, 700, 200);
        later(900, () => pose(agent, 'idle'));
      } else if (choice === 1) {
        // Salvemini paga davvero; la promessa finisce sul giornale.
        pose(agent, 'doubt');
        pose(coach, 'doubt');
        news.setPosition(150, 70).setAngle(20);
        move(news, { alpha: 1, x: 80, y: 84, angle: -4 }, 420, 300, 'Quad.easeOut');
        flashAt(80, 74, 2, 700);
        impact(false, 700);
      } else {
        // Nessuna domanda: il pomeriggio è per le conclusioni, un tiro dopo l'altro.
        pose(agent, 'idle');
        unroll(4, 0, 600, 100);
        play(coach, 'nod', 'idle');
        if (!still) {
          scene.tweens.add({
            targets: ball,
            y: { from: 92, to: 40 },
            scale: { from: 3, to: 0.6 },
            alpha: { from: 1, to: 0 },
            duration: 600,
            delay: 300,
            repeat: -1,
            repeatDelay: 300,
            ease: 'Quad.easeOut',
          });
        } else ball.setAlpha(0);
        hop(coach.sprite, coachY, 1, 120, 300);
      }
    },
  };
}
