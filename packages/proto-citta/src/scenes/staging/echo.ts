import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS } from '../../pixel/props';
import { PODIUM_PANELS, ROOM_H, ROOM_W } from '../../pixel/rooms';
import { GOLD, OURS, type Kit, type Actor, type Staging } from './kit';

/** Coriandoli: gli stessi colori della tribuna. */
const CONFETTI = [0xfaf6ec, GOLD, 0x3fbf9f, 0xe0567a, OURS];

/**
 * Podio: Moscardi annuncia tre volte mentre i pannelli si accendono; poi salgono tutti.
 * Dario sul secondo gradino, il Mister sul terzo, il primo resta a te.
 */
export function echo(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, enter } = k;
  const { hand, bounce, flashAt, impact } = k;
  const panels = PODIUM_PANELS.map(({ x, y }) =>
    keep(scene.add.image(x, y, PROP_KEYS['panel-on']).setOrigin(0).setDepth(2).setAlpha(0)),
  );
  // La coppa aspetta sul primo gradino, il tuo: a 390 px il bordo destro della stanza non si vede.
  const trophyAt = { x: 80, y: 62 };
  const trophy = keep(
    scene.add.image(trophyAt.x, trophyAt.y, PROP_KEYS.trophy).setOrigin(0.5, 1).setDepth(5),
  );
  // Sul podio: il bordo dei gradini resta davanti a chi ci sta sopra.
  const steps = {
    second: { x: 46, y: 68 },
    third: { x: 112, y: 72 },
    first: { x: 80, y: 62 },
  };
  const rival = person(CAST_LOOK.rival, steps.second.x, steps.second.y, 'idle', 10);
  const coach = person(CAST_LOOK.coach, steps.third.x, steps.third.y, 'idle', 10);
  // Moscardi e Salvemini in primo piano, più bassi: dietro di loro si vede chi sta sul podio.
  const FRONT = ROOM_H + 8;
  const agentX = 124;
  const agent = person(CAST_LOOK.agent, agentX, FRONT, 'idle', 30);
  const hostX = 36;
  const host = person(CAST_LOOK.pundit, hostX, FRONT, 'hold', 32);
  const g = hand(hostX, FRONT);
  const mic = keep(
    scene.add
      .image(g.x, g.y + 2, PROP_KEYS.radiomic)
      .setOrigin(0.5, 0.3)
      .setAngle(-8)
      .setDepth(33),
  );
  if (!still) {
    scene.add
      .particles(0, -4, 'prop-paper', {
        x: { min: 0, max: ROOM_W },
        speedY: { min: 14, max: 30 },
        speedX: { min: -8, max: 8 },
        rotate: { min: 0, max: 360 },
        tint: CONFETTI,
        lifespan: 6000,
        frequency: 120,
      })
      .setDepth(40);
  }

  const away = (a: Actor, from: -1 | 1) => a.sprite.setX(from < 0 ? -BUST_W : ROOM_W + BUST_W);
  const onPodium = () => {
    rival.sprite.setPosition(steps.second.x, steps.second.y);
    coach.sprite.setPosition(steps.third.x, steps.third.y);
    agent.sprite.setX(agentX);
  };
  const reset = () => {
    onPodium();
    for (const p of panels) p.setAlpha(0);
    trophy.setPosition(trophyAt.x, trophyAt.y).setDepth(5);
    pose(rival, 'idle');
    pose(coach, 'idle');
    pose(agent, 'idle');
    pose(host, 'hold');
    mic.setAlpha(1);
  };
  /** Le tre accensioni: a ogni pannello, un annuncio. */
  const announce = (delay: number) =>
    panels.forEach((p, i) => {
      const at = delay + i * 600;
      move(p, { alpha: 1 }, 80, at);
      later(at, () => play(host, 'speakUp', 'hold'));
      impact(false, at);
    });

  reset();
  away(rival, -1);
  away(coach, 1);
  away(agent, 1);
  enter(host, -1);
  announce(500);
  later(2300, () => talkUp(host, 1800));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        away(rival, -1);
        away(coach, 1);
        away(agent, 1);
        announce(0);
      } else {
        // Salgono tutti; i pannelli si spengono uno alla volta.
        for (const p of panels) p.setAlpha(1);
        panels.forEach((p, i) => move(p, { alpha: 0 }, 120, 400 + i * 500));
        enter(rival, -1);
        enter(coach, 1, 200);
        enter(agent, 1, 400);
        later(900, () => {
          pose(rival, 'smile');
          pose(coach, 'smile');
        });
      }
    },
    gag() {
      cut();
      reset();
      // I pannelli si rincorrono, i flash della tribuna, il microfono a tempo.
      panels.forEach((p, i) => {
        p.setAlpha(still ? 1 : 0);
        if (!still)
          scene.tweens.add({
            targets: p,
            alpha: 1,
            duration: 120,
            delay: i * 200,
            yoyo: true,
            hold: 200,
            repeat: -1,
            repeatDelay: 400,
          });
      });
      [
        [24, 30],
        [60, 24],
        [100, 30],
        [140, 26],
      ].forEach(([x, y], i) => flashAt(x!, y!, 3, i * 170));
      play(host, 'speakUp', 'hold');
      if (!still) loop(mic, { angle: 6 }, 200);
      pose(rival, 'smile');
      pose(coach, 'smile');
      bounce(rival.sprite, steps.second.y, 1, 240);
      bounce(coach.sprite, steps.third.y, 1, 260);
    },
    react(choice) {
      cut();
      reset();
      /** Sale sul primo gradino e alza il trofeo. */
      const lift = (a: Actor) => {
        move(a.sprite, { x: steps.first.x, y: steps.first.y }, 500, 0, 'Quad.easeInOut');
        later(500, () => pose(a, 'hold'));
        const top = hand(steps.first.x, steps.first.y);
        later(500, () => trophy.setDepth(12));
        move(trophy, { x: top.x, y: top.y + 22 }, 500, 500, 'Quad.easeOut');
        impact(false, 1000);
      };
      if (choice === 0) {
        // Il Mister sale al tuo posto e regge la coppa; le telecamere ti perdono.
        lift(coach);
        later(1000, () => pose(rival, 'smile'));
        later(300, () => pose(host, 'wide'));
        flashAt(80, 20, 2, 1000);
      } else if (choice === 1) {
        // Moscardi riprende fiato e riaccende il secondo pannello; Dario incrocia le braccia.
        pose(host, 'wide');
        later(600, () => play(host, 'speakUp', 'hold'));
        move(panels[1]!, { alpha: 1 }, 80, 600);
        impact(false, 600);
        later(800, () => pose(rival, 'doubt'));
        pose(coach, 'idle');
      } else {
        // Dario sale a reggere l'originale con te; Salvemini prende nota.
        lift(rival);
        later(1000, () => pose(rival, 'smile'));
        pose(agent, 'phone');
        later(300, () => pose(coach, 'smile'));
      }
    },
  };
}
