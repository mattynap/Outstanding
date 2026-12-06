import type { Scenario, ScenarioId, Vec } from './types';

// Posizioni in metri (spec del 2026-12-03, §5). Il portiere parte sempre al centro della porta.
const SCENARIOS: Scenario[] = [
  {
    id: 'counter',
    setup: { player: { x: 0, y: 4 }, mate: { x: 6, y: 18 }, defenders: [{ x: 0, y: 16 }] },
  },
  {
    id: 'wing',
    setup: { player: { x: -15, y: 16 }, mate: { x: -2, y: 24 }, defenders: [{ x: -11, y: 20 }] },
  },
  {
    id: 'between',
    setup: { player: { x: 0, y: 12 }, mate: { x: -7, y: 17 }, defenders: [{ x: 0, y: 17 }] },
  },
  {
    id: 'longshot',
    setup: { player: { x: 3, y: 9 }, mate: { x: -9, y: 20 }, defenders: [{ x: 2, y: 19 }] },
  },
  {
    id: 'box',
    setup: { player: { x: 4, y: 21 }, mate: { x: -4, y: 23 }, defenders: [{ x: 2, y: 25 }] },
  },
];

// Difensori in più, per scenario. Il primo marca il compagno dal lato della porta (regola A), il
// secondo copre la porta a metà fra il primo difensore e il centro (regola B): le due regole di
// `reports/proto-citta/tappa2c-sonde.md`. La seconda sfida usa solo il primo.
export const EXTRA_DEFENDERS: Record<ScenarioId, Vec[]> = {
  counter: [
    { x: 5, y: 20 },
    { x: 0, y: 23 },
  ],
  wing: [
    { x: -1.5, y: 26 },
    { x: -5.5, y: 25 },
  ],
  between: [
    { x: -6, y: 19 },
    { x: 0, y: 23.5 },
  ],
  longshot: [
    { x: -7.5, y: 21.5 },
    { x: 1, y: 24.5 },
  ],
  box: [
    { x: -3, y: 24.5 },
    { x: 1, y: 27.5 },
  ],
};

/** Gli scenari con `count` difensori in tutto (da 1 a 3), anche partendo da scenari già ampliati. */
export function scenariosWith(count: number, base: Scenario[] = SCENARIOS): Scenario[] {
  return base.map((s) => ({
    id: s.id,
    setup: {
      ...s.setup,
      defenders: [
        ...s.setup.defenders.slice(0, 1),
        ...EXTRA_DEFENDERS[s.id].slice(0, Math.max(0, count - 1)),
      ],
    },
  }));
}
const SECOND_SCENARIOS: Scenario[] = scenariosWith(2);

/**
 * Tutti i numeri del prototipo. Unità: metri, m/s, tick a 60 Hz.
 * Campo in verticale, attacco verso y crescenti; porta sulla linea y = goalLineY.
 */
export const PARAMS = {
  dt: 1 / 60,
  maxTicks: 900,
  maxStepsPerFrame: 5,
  field: { halfWidth: 20, goalLineY: 30, goalHalfWidth: 2.5, postRadius: 0.12 },
  player: { speed: 6, dribbleBurstSpeed: 9, dribbleBurstTicks: 18, dribbleCooldownTicks: 40 },
  // Peso del corpo, in m/s² (accelerazioni) e rad/s (rotazione del verso).
  // Con la palla: il dribbling decide lo spunto, il controllo frenata, cambi di direzione e rotazione.
  body: {
    withBall: {
      accelAt0: 14,
      accelAt100: 28,
      brakeAt0: 18,
      brakeAt100: 36,
      turnAt0: 12,
      turnAt100: 30,
      faceRateAt0: 6,
      faceRateAt100: 14,
    },
    free: { accel: 26, brake: 32, turn: 26, faceRate: 14 },
  },
  control: {
    // Palla libera dopo un contrasto: si prende solo quando sul campo va più piano di così (m/s).
    // Prima taratura.
    looseTakeSpeed: 3,
    ballOffsetAt0: 1.4,
    ballOffsetAt100: 0.6,
    ballFarThreshold: 1.0,
  },
  shot: {
    minSpeed: 8,
    maxSpeed: 26,
    weakSpeed: 11,
    maxScatterRad: 0.35,
    skillScatterReduction: 0.8,
    // Tempi del gesto in tick: il tiro accorcia la preparazione, il recupero è uguale per tutti.
    windupTicksAt0: 14,
    windupTicksAt100: 7,
    recoverTicks: 16,
  },
  // Palla libera dopo un urto: quota di velocità che il palo restituisce, frenata sull'erba in m/s².
  rebound: { postRestitution: 0.6, decel: 16 },
  keeper: {
    speed: 3,
    reach: 0.9,
    reactionTicks: 8,
    // Trattiene il tiro che gli passa entro holdRadius dal centro o che non supera holdSpeed;
    // gli altri li respinge: la parte di velocità che va verso di lui torna ridotta a parryRestitution.
    holdRadius: 0.45,
    holdSpeed: 14,
    parryRestitution: 0.6,
  },
  defender: {
    speed: 5.2,
    pressDistance: 2.2,
    closeInAfterTicks: 30,
    tackleRange: 0.9,
    tackleDelayTicks: 14,
    recoverTicks: 45,
    // Contrasto riuscito: la palla parte nella direzione difensore → palla, a tackleKickGain volte
    // la velocità con cui difensore e portatore si vengono incontro lungo quella direzione, mai
    // sotto tackleKickMinSpeed. Poi il difensore resta fermo tackleRecoverTicks.
    tackleKickMinSpeed: 6,
    tackleKickGain: 1.2,
    tackleRecoverTicks: 12,
    blockRadius: 0.5,
    // Entro pressDistance + pressTolerance dalla palla il difensore sta pressando.
    pressTolerance: 0.3,
    // Il difensore non attraversa il giocatore: gli resta almeno a questa distanza.
    bodyRadius: 0.5,
    // Angolo palla–giocatore–difensore oltre il quale il corpo copre la palla; il controllo lo stringe.
    shieldAngleDegAt0: 110,
    shieldAngleDegAt100: 60,
  },
  dribble: { engageNear: 1.0, engageFarAt0: 2.0, engageFarAt100: 3.2, blameWindowTicks: 60 },
  pass: {
    speedAt0: 10,
    speedAt100: 18,
    interceptRadius: 0.8,
    receiveRadiusAt0: 0.6,
    receiveRadiusAt100: 1.2,
    mateHoldTicks: 30,
    mateBallOffset: 0.6,
    // Frenata in m/s² della palla che ha superato la destinazione senza essere ricevuta.
    looseDecel: 16,
    // Tempi del gesto in tick: più breve del tiro, la gamba carica meno.
    windupTicksAt0: 8,
    windupTicksAt100: 4,
    recoverTicks: 10,
  },
  // Il compagno con la palla: prime proposte, da provare giocando.
  mate: {
    // Abilità con cui restituisce la palla.
    passing: 40,
    // Metri dal centro della porta entro cui prova il tiro.
    shootRange: 15,
    // Metri dal palo verso l'interno a cui mira.
    aimMargin: 0.5,
    // Potenza 0..1, come lo swipe del giocatore.
    shotPower: 0.7,
    // Tick di preparazione del tiro, dopo il controllo.
    windupTicks: 18,
  },
  // La sfida: gol da fare sulle azioni della sequenza, abilità uguale in tutte, pausa fra due azioni.
  challenge: {
    target: 3,
    skill: 40,
    transitionMs: 1500,
    scenarios: SCENARIOS,
    secondScenarios: SECOND_SCENARIOS,
  },
};

export type Params = typeof PARAMS;

/** Copia dei parametri con alcune voci sostituite (per i test e il pannello di prova). */
export function withParams(over: Partial<Params>): Params {
  return { ...PARAMS, ...over };
}
