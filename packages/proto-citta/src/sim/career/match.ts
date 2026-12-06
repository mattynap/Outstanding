import { PARAMS, scenariosWith, type Params } from '../params';
import { TIERS, type StageDef } from './content';

/** I parametri di una tappa: stessa azione, difficoltà del livello, scenari nell'ordine della tappa. */
export function matchParams(stage: StageDef, base: Params = PARAMS): Params {
  const d = TIERS[stage.tier]!.difficulty;
  const all = scenariosWith(stage.defenders, base.challenge.scenarios);
  const from = Math.max(
    0,
    all.findIndex((s) => s.id === stage.first),
  );
  const scenarios = [...all.slice(from), ...all.slice(0, from)];
  return {
    ...base,
    keeper: { ...base.keeper, speed: d.keeperSpeed, reactionTicks: d.keeperReactionTicks },
    defender: { ...base.defender, speed: d.defenderSpeed, tackleDelayTicks: d.tackleDelayTicks },
    mate: { ...base.mate, passing: d.matePassing, shotPower: d.mateShotPower },
    challenge: { ...base.challenge, target: stage.target, scenarios, secondScenarios: scenarios },
  };
}
