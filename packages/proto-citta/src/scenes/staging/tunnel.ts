import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { ROOM_H, ROOM_W } from '../../pixel/rooms';
import { STORY_SIGNS } from '../../text/story.it';
import { type Kit, type Staging } from './kit';

export function tunnel(k: Kit): Staging {
  const {
    scene,
    still,
    move,
    loop,
    impact,
    later,
    cut,
    keep,
    person,
    pose,
    play,
    talk,
    enter,
    sign,
  } = k;
  const glow = keep(
    scene.add.rectangle(64, 27, 32, 30, 0xfffbe8).setOrigin(0).setDepth(1).setAlpha(0),
  );
  const rival = person(CAST_LOOK.rival, 124, ROOM_H, 'idle', 18);
  const coach = person(CAST_LOOK.coach, 38, ROOM_H, 'idle', 20);
  const breathe = (ms: number, peak: number) => {
    glow.setAlpha(0);
    if (!still) loop(glow, { alpha: peak }, ms);
  };
  breathe(1200, 0.25);
  enter(coach, -1);
  enter(rival, 1, 500);
  later(450, () => talk(coach, 'idle', 2400));

  return {
    speak(step) {
      cut();
      breathe(1200, 0.25);
      if (step === 'open') {
        pose(rival, 'idle');
        talk(coach);
      } else {
        // Seconda battuta: tocca al Rivale, il Mister tace.
        pose(coach, 'doubt');
        talk(rival);
      }
    },
    gag() {
      cut();
      // Faccia a faccia: il Rivale fa un passo avanti, la luce dello stadio pulsa.
      pose(coach, 'doubt');
      pose(rival, 'idle');
      move(rival.sprite, { x: 108 }, 300, 0, 'Quad.easeOut');
      breathe(500, 0.45);
      sign(STORY_SIGNS.final, 0xfff3c4, 200);
    },
    react(choice) {
      cut();
      rival.sprite.x = 108;
      if (choice === 0) {
        // L'abbraccio: il Rivale ti viene incontro, il Mister sbuffa.
        play(rival, 'nod', 'smile');
        move(rival.sprite, { x: 92 }, 300, 0, 'Quad.easeOut');
        pose(coach, 'doubt');
      } else if (choice === 1) {
        // La provocazione: pugni stretti, poi se ne va verso la luce.
        pose(rival, 'slam');
        impact(false, 0);
        move(rival.sprite, { x: ROOM_W + BUST_W }, 600, 900, 'Quad.easeIn');
        later(400, () => play(coach, 'nod', 'smile'));
      } else {
        // Lo ignori: il Rivale resta lì, offeso; il Mister approva.
        pose(rival, 'wide');
        later(700, () => pose(rival, 'doubt'));
        play(coach, 'nod', 'smile');
      }
    },
  };
}
