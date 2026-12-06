export type Vec = { x: number; y: number };
export type Skills = { shooting: number; dribbling: number; passing: number; control: number };
/** dir unitario in coordinate campo, power 0..1, curve -1..1 */
export type ShotInput = { dir: Vec; power: number; curve: number };
/** move: lunghezza 0..1 */
export type TickInput = { move: Vec; shoot?: ShotInput; dribble?: true; pass?: true };

export const ALL_CAUSES = [
  'goal',
  'goal_carried',
  'goal_post',
  'goal_parried',
  'goal_tackled',
  'carried_saved',
  'shot_wide_left',
  'shot_wide_right',
  'shot_post',
  'shot_saved',
  'rebound_saved',
  'parried_out',
  'shot_too_weak',
  'shot_blocked',
  'shot_backward',
  'tackled_ball_far',
  'tackled_closed_down',
  'tackled_out',
  'dribble_early',
  'dribble_late',
  'pass_lane_blocked',
  'pass_slow',
  'pass_out',
  'return_missed',
  'return_intercepted',
  'loose_ball_lost',
  'carried_out',
  'mate_tackled',
  'time_up',
] as const;
export type CauseCode = (typeof ALL_CAUSES)[number];

/** Chi può calciare la palla: il protagonista o il compagno. */
export type Kicker = 'player' | 'mate';

export type Outcome = {
  kind: 'goal' | 'saved' | 'wide' | 'lost' | 'intercepted' | 'timeout';
  cause: CauseCode;
  /** Solo sui gol: l'ultimo dei due che ha controllato o calciato la palla. */
  scorer?: Kicker;
  /** Solo quando la causa è la fine di un tiro (SHOT_CAUSES). */
  shotBy?: Kicker;
  /** Gol del compagno su una palla che gli ho passato io. */
  assist?: true;
};

/** Cause che descrivono la fine di un tiro. */
export const SHOT_CAUSES: ReadonlySet<CauseCode> = new Set<CauseCode>([
  'goal',
  'goal_post',
  'goal_parried',
  'shot_wide_left',
  'shot_wide_right',
  'shot_post',
  'shot_saved',
  'rebound_saved',
  'parried_out',
  'shot_too_weak',
  'shot_blocked',
  'shot_backward',
]);

export type DribbleResult = 'beaten' | 'early' | 'late';

export type SimEvent =
  | { type: 'windup'; by: Kicker }
  | { type: 'shot'; by: Kicker }
  | { type: 'save' }
  | { type: 'post' }
  | { type: 'parry'; speed: number }
  /** speed: velocità con cui la palla parte dal contrasto; assente se l'azione finisce lì. */
  | { type: 'tackle'; speed?: number }
  | { type: 'pass' }
  | { type: 'received'; by: 'mate' | 'player' }
  | { type: 'dribble'; result: DribbleResult }
  | { type: 'intercepted' };

/**
 * Gesto del calcio in corso. In 'windup' la palla è ancora al piede e parte quando ticksLeft
 * arriva a zero; in 'recover' il corpo non risponde al joystick finché ticksLeft non finisce.
 */
export type KickState = {
  phase: 'windup' | 'recover';
  ticksLeft: number;
  total: number;
} & (
  | { kind: 'shot'; shot: ShotInput }
  /** Destinazione e linea libera o chiusa sono fissate al tocco sul compagno. */
  | { kind: 'pass'; target: Vec; laneBlocked: boolean }
);

export type BallOwner = 'player' | 'mate' | 'none';

export interface Mover {
  pos: Vec;
  vel: Vec;
}

export interface DefenderState extends Mover {
  stunnedTicks: number;
  pressTicks: number;
  tackleTicks: number;
  /**
   * Mentre contrasta: l'ultima direzione difensore → palla che esisteva. Resta quella anche quando
   * arriva proprio sopra la palla, così il colpo segue l'intervento.
   */
  tackleDir?: Vec;
}

/** Il portiere parte sempre a (0, field.goalLineY). */
export interface ActionSetup {
  player: Vec;
  mate: Vec;
  defenders: Vec[];
}

/** Le cinque situazioni della sfida, nell'ordine in cui si giocano. */
export type ScenarioId = 'counter' | 'wing' | 'between' | 'longshot' | 'box';
export interface Scenario {
  id: ScenarioId;
  setup: ActionSetup;
}

/** Tiro del compagno: mira e potenza sono fissate all'inizio della preparazione. */
export type MateKick = {
  phase: 'windup' | 'recover';
  ticksLeft: number;
  total: number;
  aim: Vec;
  power: number;
};

export interface ActionState {
  tick: number;
  skills: Skills;
  player: Mover & {
    facing: Vec;
    dribbleTicks: number;
    dribbleCooldown: number;
    lastDribble?: { result: 'early' | 'late'; tick: number };
    kick?: KickState;
  };
  ball: Mover & {
    owner: BallOwner;
    /** Ultimo dei due che l'ha controllata o calciata. */
    lastBy: Kicker;
    /** Chi ha tirato: resta attraverso palo e respinta, cade a ogni presa. */
    shotBy?: Kicker;
    /** «Servita da me»: il compagno l'ha ricevuta da un mio passaggio. */
    served?: true;
    shot?: { speed: number };
    pass?: { from: 'player' | 'mate'; target: Vec; laneBlockedAtStart: boolean };
    /** Palla di nessuno dopo un urto: rotola, rallenta e la prende chi ci arriva per primo. */
    loose?: {
      from: 'post' | 'keeper' | 'tackle';
      /**
       * Dopo un contrasto: il motivo per cui la palla era contrastabile, se poi la prende chi difende.
       * Finché c'è, la palla si prende solo se è abbastanza lenta (control.looseTakeSpeed).
       */
      cause?: CauseCode;
    };
  };
  mate: Mover & {
    holdTicks: number;
    /** «Ridammela»: chiesto col tocco sul compagno, vale finché lascia la palla o la riprendo io. */
    recalled: boolean;
    facing: Vec;
    kick?: MateKick;
  };
  keeper: Mover & { reactTicks: number };
  defenders: DefenderState[];
  /** Solo gli eventi dell'ultimo passo. */
  events: SimEvent[];
  outcome?: Outcome;
}
