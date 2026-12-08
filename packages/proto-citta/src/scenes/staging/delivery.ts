import { CAST_LOOK } from '../../pixel/cast';
import { PROP_KEYS } from '../../pixel/props';
import { ROOM_H } from '../../pixel/rooms';
import { REPORTER, type Kit, type Staging } from './kit';

/** Campetto: Bertazzi indica la busta sul muretto, il cronista sbuca da dietro il muretto. */
export function delivery(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, enter } = k;
  const { hop, bounce, mark, desk } = k;
  // Dietro il muretto: il fondale ritagliato dalla cima del muretto in giù lo copre fino al petto.
  const LOOK_Y = 66;
  const HIDDEN_Y = 104;
  const reporter = person(REPORTER, 126, HIDDEN_Y, 'idle', 10);
  reporter.sprite.setFlipX(true);
  desk(53);
  const coach = person(CAST_LOOK.coach, 62, ROOM_H, 'idle', 25);
  const envAt = { x: 98, y: 53 };
  const env = keep(
    scene.add.image(envAt.x, envAt.y, PROP_KEYS.envelope).setOrigin(0.5, 1).setDepth(22),
  );
  const ballAt = { x: 100, y: 88 };
  const ball = keep(scene.add.image(ballAt.x, ballAt.y, PROP_KEYS.ball).setScale(2).setDepth(30));

  const reset = () => {
    env.setPosition(envAt.x, envAt.y).setScale(1).setAngle(0).setAlpha(1);
    ball.setPosition(ballAt.x, ballAt.y);
  };
  /** Il braccio alzato verso la busta: la busta trema un poco. */
  const point = () => {
    pose(coach, 'hold');
    env.setAngle(-4);
    loop(env, { angle: 4 }, 300);
  };
  const lookOut = () => {
    reporter.sprite.y = LOOK_Y;
    pose(reporter, 'doubt');
  };

  enter(coach, -1);
  later(450, point);
  later(500, () => talkUp(coach, 2200));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        reporter.sprite.y = HIDDEN_Y;
        point();
        talkUp(coach, 2200);
      } else {
        // Il cronista sale da dietro il muretto, penna in mano.
        pose(coach, 'idle');
        pose(reporter, 'hold');
        reporter.sprite.y = HIDDEN_Y;
        move(reporter.sprite, { y: LOOK_Y }, 380, 0, 'Back.easeOut');
        later(900, () => pose(reporter, 'doubt'));
      }
    },
    gag() {
      cut();
      reset();
      lookOut();
      // Il Mister insiste sulla busta: lei saltella, il cronista si sporge.
      pose(coach, 'hold');
      if (!still) {
        scene.tweens.add({
          targets: env,
          y: envAt.y - 4,
          duration: 120,
          yoyo: true,
          repeat: -1,
          repeatDelay: 500,
          ease: 'Quad.easeOut',
        });
      }
      mark(envAt.x + 6, envAt.y - 16);
      hop(reporter.sprite, LOOK_Y, 3, 160, 300);
      later(300, () => pose(reporter, 'hold'));
    },
    react(choice) {
      cut();
      reset();
      lookOut();
      if (choice === 0) {
        // Bertazzi annuisce, il cronista sbadiglia: niente titolo.
        play(coach, 'nod', 'smile');
        pose(reporter, 'yawn');
        move(reporter.sprite, { y: LOOK_Y + 2 }, 600, 300);
      } else if (choice === 1) {
        // La busta si ripiega e torna nella mano del Mister; il cronista ha il titolo.
        pose(coach, 'doubt');
        move(env, { scaleY: 0.5, angle: -8 }, 300, 200);
        move(env, { x: 78, y: 62, alpha: 0 }, 400, 700, 'Quad.easeIn');
        pose(reporter, 'smile');
        later(500, () => pose(reporter, 'hold'));
        mark(reporter.sprite.x - 6, 30);
      } else {
        // Il cronista sparisce dietro il muretto, tu resti col pallone.
        pose(coach, 'idle');
        move(reporter.sprite, { y: HIDDEN_Y }, 500, 300, 'Quad.easeIn');
        bounce(ball, ballAt.y, 14, 300);
      }
    },
  };
}
