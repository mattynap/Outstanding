import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS } from '../../pixel/props';
import { ROOM_W } from '../../pixel/rooms';
import { shade } from '../../pixel/pix';
import { OURS, type Kit, type Staging } from './kit';

/** Sala stampa allestita per la radio: Moscardi col microfono, Salvemini guarda l'orologio. */
export function connection(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, talk } = k;
  const { enter, hand, bounce, mark, lowered, desk } = k;
  const agentX = 120;
  const agent = person(CAST_LOOK.agent, agentX, 72, 'idle', 9);
  const host = person(CAST_LOOK.pundit, 70, 72, 'idle', 10);
  desk(62);
  // La targhetta del Mister sul telo non serve alla radio: sopra, altro telo.
  scene.add.rectangle(64, 71, 32, 9, OURS).setOrigin(0).setDepth(21);
  for (const x of [70, 84])
    scene.add.rectangle(x, 71, 2, 9, shade(OURS, 0.75)).setOrigin(0).setDepth(21);
  // Spia della diretta, sopra la sala.
  const lamp = keep(scene.add.rectangle(22, 12, 9, 5, 0xff3b30).setOrigin(0).setDepth(2));
  scene.add.rectangle(21, 11, 11, 7, 0x1b1b1f).setOrigin(0).setDepth(1);
  const grip = hand(70, 72);
  const inHand = { x: grip.x, y: grip.y + 2, scale: 1, angle: -6 };
  const towardYou = { x: 80, y: 72, scale: 2, angle: -24 };
  const mic = keep(
    scene.add.image(inHand.x, inHand.y, PROP_KEYS.radiomic).setOrigin(0.5, 0.3).setDepth(12),
  );

  const holdMic = () => {
    pose(host, 'hold');
    mic.setPosition(inHand.x, inHand.y).setScale(1).setAngle(inHand.angle).setAlpha(1).setDepth(12);
  };
  const offer = (ms: number) => {
    pose(host, 'idle');
    mic.setDepth(26);
    move(mic, towardYou, ms, 0, 'Quad.easeOut');
  };
  const onAir = (ms: number) => {
    lamp.setAlpha(1);
    if (!still) loop(lamp, { alpha: 0.25 }, ms);
  };
  const reset = () => {
    holdMic();
    lamp.setAlpha(1);
    agent.sprite.setX(agentX);
  };

  onAir(600);
  enter(host, -1);
  later(420, holdMic);
  later(450, () => talkUp(host, 2400));

  return {
    speak(step) {
      cut();
      reset();
      onAir(600);
      if (step === 'open') talkUp(host, 2400);
      else {
        // Il microfono arriva verso di te.
        offer(380);
        later(380, () => talk(host, 'idle', 2000));
      }
    },
    gag() {
      cut();
      reset();
      // Le rime: il microfono dondola a tempo, la spia lampeggia, Salvemini guarda l'ora.
      onAir(160);
      play(host, 'speakUp', 'hold');
      if (!still) loop(mic, { angle: 10 }, 220);
      bounce(host.sprite, 72, 1, 220);
      pose(agent, 'doubt');
      mark(agentX + 8, 30);
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // Moscardi ti lascia parlare; Salvemini perde il compenso.
        offer(300);
        later(300, () => play(host, 'nod', 'smile'));
        pose(agent, 'doubt');
        lamp.setAlpha(1);
      } else if (choice === 1) {
        // Collegamento chiuso: spia spenta, microfono giù; Salvemini ti porta via, contento.
        lamp.setAlpha(0.15);
        pose(host, 'wide');
        move(mic, { y: inHand.y + 30, angle: 40 }, 300, 100, 'Quad.easeIn');
        lowered(mic);
        play(agent, 'nod', 'smile');
        move(agent.sprite, { x: ROOM_W + BUST_W }, 600, 900, 'Quad.easeIn');
      } else {
        // Tre domande tecniche: Salvemini guarda l'orologio, l'ultima rima non arriva.
        onAir(600);
        pose(agent, 'doubt');
        bounce(agent.sprite, 72, 1, 400);
        later(200, () => pose(host, 'doubt'));
        move(mic, { y: inHand.y + 24, alpha: 0 }, 400, 400, 'Quad.easeIn');
      }
    },
  };
}
