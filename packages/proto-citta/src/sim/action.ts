import { recoverDefenders, resolveTackles, updateDefender } from './defender';
import { startDribble } from './dribble';
import { stepLooseBall } from './loose';
import { bodyRates, steerVelocity, turnFacing } from './movement';
import { PARAMS, type Params } from './params';
import { closeAction } from './possession';
import {
  bounceOffPost,
  keeperHolds,
  parryOffKeeper,
  firstBallContact,
  kickWindupTicks,
  lineCrossingX,
  outOfField,
  pointAt,
  postCentres,
  segmentCircleEntry,
  shotDirection,
  shotOutcome,
  shotSpeed,
} from './shot';
import { passLaneBlocked, passSpeed, passWindupTicks, stepPassBall } from './pass';
import { placeMateBall, stepMateHold, stepMateKick } from './mate';
import type { ActionSetup, ActionState, Skills, TickInput } from './types';
import { add, clamp, len, lerp, norm, scale, sub } from './vec';

export const INITIAL_SKILLS: Skills = { shooting: 40, dribbling: 40, passing: 40, control: 40 };

export function createAction(
  setup: ActionSetup,
  skills: Skills,
  params: Params = PARAMS,
): ActionState {
  const facing = { x: 0, y: 1 };
  const player = { pos: { ...setup.player }, vel: { x: 0, y: 0 } };
  const toPlayer = sub(setup.player, setup.mate);
  return {
    tick: 0,
    skills: { ...skills },
    player: { ...player, facing, dribbleTicks: 0, dribbleCooldown: 0 },
    ball: {
      pos: add(player.pos, scale(facing, ballOffset(skills, params))),
      vel: { x: 0, y: 0 },
      owner: 'player',
      lastBy: 'player',
    },
    mate: {
      pos: { ...setup.mate },
      vel: { x: 0, y: 0 },
      holdTicks: 0,
      recalled: false,
      facing: len(toPlayer) > 0 ? norm(toPlayer) : { x: 0, y: -1 },
    },
    keeper: { pos: { x: 0, y: params.field.goalLineY }, vel: { x: 0, y: 0 }, reactTicks: 0 },
    defenders: setup.defenders.map((p) => ({
      pos: { ...p },
      vel: { x: 0, y: 0 },
      stunnedTicks: 0,
      pressTicks: 0,
      tackleTicks: 0,
    })),
    events: [],
  };
}

/** Distanza palla–piede: più controllo, palla più vicina. */
export function ballOffset(skills: Skills, params: Params): number {
  return lerp(params.control.ballOffsetAt0, params.control.ballOffsetAt100, skills.control / 100);
}

export function step(state: ActionState, input: TickInput, params: Params = PARAMS): ActionState {
  if (state.outcome) return state;
  const dt = params.dt;
  const s: ActionState = structuredClone(state);
  s.tick += 1;
  s.events = [];

  // Richiamo: vale con la palla al compagno o col mio passaggio già in volo. L'input si legge prima
  // di ogni calcio di questo passo: durante la mia preparazione la palla non è partita, non conta.
  if (input.pass && (s.ball.owner === 'mate' || s.ball.pass?.from === 'player')) {
    s.mate.recalled = true;
  }

  const rates = bodyRates(s, params);
  const pending = s.player.kick;
  // Il recupero a zero tick resta visibile solo nel tick del contatto; senza palla il gesto si interrompe.
  if (
    pending?.phase === 'recover' ? pending.ticksLeft <= 0 : pending && s.ball.owner !== 'player'
  ) {
    delete s.player.kick;
  }
  if (!s.player.kick && s.ball.owner === 'player' && (input.shoot || input.pass)) {
    // Un tick in più: il conteggio qui sotto lo toglie subito, così restano `total` tick pieni.
    if (input.shoot) {
      const total = kickWindupTicks(s.skills.shooting, params);
      const shot = { ...input.shoot, dir: { ...input.shoot.dir } };
      s.player.kick = { kind: 'shot', phase: 'windup', ticksLeft: total + 1, total, shot };
    } else {
      const total = passWindupTicks(s.skills.passing, params);
      const target = { ...s.mate.pos };
      const laneBlocked = passLaneBlocked(s, s.ball.pos, target, params);
      s.player.kick = {
        kind: 'pass',
        phase: 'windup',
        ticksLeft: total + 1,
        total,
        target,
        laneBlocked,
      };
    }
    s.events.push({ type: 'windup', by: 'player' });
    // Il gesto interrompe lo scatto del dribbling: da qui il corpo frena.
    if (s.player.dribbleTicks > 0) {
      s.player.dribbleTicks = 0;
      s.player.dribbleCooldown = params.player.dribbleCooldownTicks;
    }
  }
  const kick = s.player.kick;
  if (s.player.dribbleTicks > 0) {
    s.player.dribbleTicks -= 1;
    if (s.player.dribbleTicks === 0) s.player.dribbleCooldown = params.player.dribbleCooldownTicks;
  } else if (s.player.dribbleCooldown > 0) {
    s.player.dribbleCooldown -= 1;
  }
  const ready = s.player.dribbleTicks === 0 && s.player.dribbleCooldown === 0;
  if (input.dribble && ready && !kick && s.ball.owner === 'player') {
    startDribble(s, input.move, params);
  }
  const bursting = s.player.dribbleTicks > 0;
  // Durante il gesto il corpo non segue il joystick: frena e si gira verso il bersaglio,
  // portandosi la palla davanti (parte dal piede, non dal fianco).
  const move = kick ? { x: 0, y: 0 } : input.move;
  const aim = kick?.kind === 'shot' ? kick.shot.dir : kick && sub(kick.target, s.player.pos);
  const look = kick?.phase === 'windup' && aim ? aim : bursting ? s.player.vel : move;
  // Nello scatto la velocità resta quella fissata alla pressione del pulsante.
  if (!bursting) {
    s.player.vel = steerVelocity(s.player.vel, move, rates, params.player.speed, dt);
  }
  s.player.facing = turnFacing(s.player.facing, look, rates.faceRate, dt);
  s.player.pos = add(s.player.pos, scale(s.player.vel, dt));

  if (s.ball.owner === 'player') {
    // Palla al piede: portiere e linee chiudono l'azione, anche a gesto del calcio iniziato.
    const foot = add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
    const f = params.field;
    const from = s.ball.pos;
    const crossed = from.y <= f.goalLineY && foot.y > f.goalLineY;
    const tLine = crossed ? (f.goalLineY - from.y) / (foot.y - from.y) : 1;
    // Il portiere blocca la palla condotta con la stessa portata dei tiri: conta la palla, non
    // il corpo, e vale solo se ci arriva prima che superi la linea.
    // Come per i tiri, il portiere fa prima il suo passo di questo tick verso la palla.
    const keeperPos = { x: keeperNextX(s.keeper.pos.x, from.x, params), y: s.keeper.pos.y };
    const tKeeper = segmentCircleEntry(keeperPos, params.keeper.reach, from, foot);
    if (tKeeper !== undefined && tKeeper <= tLine) {
      s.ball.pos = pointAt(from, foot, tKeeper);
      s.ball.vel = { x: 0, y: 0 };
      closeAction(s, 'saved', 'carried_saved');
      s.events.push({ type: 'save' });
      return s;
    }
    if (outOfField(foot, params)) {
      // Oltre la linea di porta decide il punto di attraversamento, come per i tiri.
      const crossX = from.x + (foot.x - from.x) * tLine;
      const inGoal = crossed && Math.abs(crossX) < f.goalHalfWidth;
      s.ball.pos = foot;
      s.ball.vel = { x: 0, y: 0 };
      if (inGoal) closeAction(s, 'goal', 'goal_carried');
      else closeAction(s, 'lost', 'carried_out');
      return s;
    }
  }

  if (kick) {
    kick.ticksLeft -= 1;
    if (kick.ticksLeft <= 0) {
      if (kick.phase === 'windup') {
        // La palla parte dal piede di questo tick, non da dove stava nel precedente.
        s.ball.pos = add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
        s.ball.owner = 'none';
        s.ball.lastBy = 'player';
        if (kick.kind === 'shot') {
          const speed = shotSpeed(kick.shot.power, params);
          s.ball.shot = { speed };
          s.ball.shotBy = 'player';
          s.ball.vel = scale(norm(shotDirection(kick.shot, s.skills.shooting, params)), speed);
          s.keeper.reactTicks = params.keeper.reactionTicks;
          s.events.push({ type: 'shot', by: 'player' });
        } else {
          const dir = norm(sub(kick.target, s.ball.pos));
          s.ball.vel = scale(dir, passSpeed(s.skills.passing, params));
          s.ball.pass = {
            from: 'player',
            target: kick.target,
            laneBlockedAtStart: kick.laneBlocked,
          };
          s.events.push({ type: 'pass' });
        }
        const total = kick.kind === 'shot' ? params.shot.recoverTicks : params.pass.recoverTicks;
        s.player.kick = { ...kick, phase: 'recover', ticksLeft: total, total };
      } else if (kick.total > 0) {
        delete s.player.kick;
      }
    }
  }

  // Il compagno calcia prima del portiere, come il giocatore: il tiro vola già in questo passo.
  stepMateKick(s, params);
  updateKeeper(s, params);

  if (s.ball.owner === 'player') {
    s.ball.vel = { ...s.player.vel };
    s.ball.pos = add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
  } else if (s.ball.owner === 'mate') {
    placeMateBall(s, params);
  }
  // I difensori si muovono sulla palla di questo tick e prima del suo volo: chi entra
  // sulla linea adesso intercetta già in questo passo.
  s.defenders = s.defenders.map((d) => updateDefender(d, s, params));
  resolveTackles(s, params);

  if (s.outcome || s.ball.owner === 'player') {
    // Niente volo: palla al piede o azione già decisa dal contrasto.
  } else if (s.ball.owner === 'mate') {
    stepMateHold(s, params);
  } else if (s.ball.pass) {
    stepPassBall(s, params);
  } else if (s.ball.shot) {
    const from = s.ball.pos;
    const to = add(from, scale(s.ball.vel, dt));
    const contact = firstBallContact(s, from, to, params);
    if (contact) {
      const at = pointAt(from, to, contact.t);
      s.ball.pos = at;
      const kind = contact.kind;
      if (kind === 'post') {
        // Il palo non chiude l'azione: da qui la palla è di chi ci arriva.
        const post = postCentres(params)[contact.index ?? 0]!;
        s.ball.vel = bounceOffPost(s.ball.vel, at, post, params);
        delete s.ball.shot;
        s.ball.loose = { from: 'post' };
        s.events.push({ type: 'post' });
      } else if (kind === 'keeper' && !keeperHolds(s.ball.vel, at, s.keeper.pos, params)) {
        // Respinta: la palla resta in gioco, come dopo il palo.
        s.events.push({ type: 'parry', speed: len(s.ball.vel) });
        s.ball.vel = parryOffKeeper(s.ball.vel, at, s.keeper, params);
        delete s.ball.shot;
        s.ball.loose = { from: 'keeper' };
      } else {
        const end = shotOutcome(kind, at, s.ball.vel, params);
        closeAction(s, end.kind, end.cause);
        s.ball.vel = { x: 0, y: 0 };
        if (kind === 'keeper') s.events.push({ type: 'save' });
      }
    } else {
      s.ball.pos = to;
    }
  } else if (s.ball.loose) {
    stepLooseBall(s, params);
  }

  recoverDefenders(s);
  if (!s.outcome && s.tick >= params.maxTicks) closeAction(s, 'timeout', 'time_up');
  return s;
}

/** Dove arriva il portiere in un tick andando verso targetX, senza uscire dai pali. */
function keeperNextX(x: number, targetX: number, params: Params): number {
  const half = params.field.goalHalfWidth;
  const maxStep = params.keeper.speed * params.dt;
  return x + clamp(clamp(targetX, -half, half) - x, -maxStep, maxStep);
}

/** Prima del tiro il portiere segue la palla fra i pali; dopo il tiro reagisce e va sul punto d'arrivo. */
function updateKeeper(s: ActionState, params: Params): void {
  const k = s.keeper;
  let targetX: number;
  if (s.ball.shot) {
    if (k.reactTicks > 0) {
      k.reactTicks -= 1;
      k.vel = { x: 0, y: 0 };
      return;
    }
    targetX = lineCrossingX(s.ball.pos, s.ball.vel, params.field.goalLineY) ?? k.pos.x;
  } else {
    targetX = s.ball.pos.x;
  }
  const dx = keeperNextX(k.pos.x, targetX, params) - k.pos.x;
  k.vel = { x: dx / params.dt, y: 0 };
  k.pos = { x: k.pos.x + dx, y: params.field.goalLineY };
}
