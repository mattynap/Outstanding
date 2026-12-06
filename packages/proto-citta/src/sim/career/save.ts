import { CAREER, ITEMS, SKILL_IDS, STAGES, type ItemKind } from './content';
import { newCareer, SAVE_VERSION, type CareerState } from './career';

export function serialize(c: CareerState): string {
  return JSON.stringify(c);
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, Math.round(v)))
    : fallback;
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];

export type Migrations = Record<number, (old: Json) => Json>;

/** Una funzione per ogni cambio di formato: porta dalla versione dell'indice alla successiva. */
const MIGRATIONS: Migrations = {};

/**
 * Porta un salvataggio alla versione `target` un passo per volta. `undefined` se la versione non è
 * valida, è più nuova di `target` o manca un passo.
 */
export function migrate(raw: Json, target: number, steps: Migrations): Json | undefined {
  const from = raw.version;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1 || from > target) {
    return undefined;
  }
  let data = raw;
  for (let v = from; v < target; v++) {
    const up = steps[v];
    if (!up) return undefined;
    data = { ...up(data), version: v + 1 };
  }
  return data;
}

/**
 * Legge un salvataggio. Torna `undefined` se il testo non è una carriera o viene da una versione
 * più nuova; i campi mancanti o fuori scala prendono il valore di una carriera nuova.
 */
export function deserialize(text: string): CareerState | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isObj(raw)) return undefined;
  const data = migrate(raw, SAVE_VERSION, MIGRATIONS);
  return data && sanitize(data);
}

function sanitize(d: Json): CareerState {
  const fresh = newCareer();
  const skillsIn = isObj(d.skills) ? d.skills : {};
  const skills = { ...fresh.skills };
  for (const k of SKILL_IDS) skills[k] = int(skillsIn[k], 0, CAREER.maxSkill, fresh.skills[k]);

  const known = new Set(ITEMS.map((i) => i.id));
  const owned = strings(d.owned).filter((id) => known.has(id));
  for (const id of fresh.owned) if (!owned.includes(id)) owned.unshift(id);

  const equippedIn = isObj(d.equipped) ? d.equipped : {};
  const equipped: Partial<Record<ItemKind, string>> = {};
  for (const item of ITEMS) {
    if (equippedIn[item.kind] === item.id && owned.includes(item.id)) equipped[item.kind] = item.id;
  }
  equipped.home ??= fresh.equipped.home;

  const ladder = int(d.ladder, 0, STAGES.length, 0);
  const record: CareerState['record'] = {};
  if (isObj(d.record)) {
    for (const [id, r] of Object.entries(d.record)) {
      if (!isObj(r)) continue;
      const played = int(r.played, 0, Number.MAX_SAFE_INTEGER, 0);
      record[id] = { played, won: int(r.won, 0, played, 0) };
    }
  }
  // I trofei seguono la scala: un file ritoccato non ne regala e non ne toglie.
  const trophies = STAGES.slice(0, ladder).flatMap((s) => (s.trophy ? [s.trophy] : []));
  const totalsIn = isObj(d.totals) ? d.totals : {};
  const count = (k: string) => int(totalsIn[k], 0, Number.MAX_SAFE_INTEGER, 0);
  return {
    version: SAVE_VERSION,
    skills,
    money: int(d.money, 0, Number.MAX_SAFE_INTEGER, fresh.money),
    fame: STAGES.slice(0, ladder).reduce((sum, s) => sum + s.fame, 0),
    ladder,
    record,
    owned,
    equipped,
    trophies,
    places: strings(d.places),
    totals: {
      // Le vittorie sono partite giocate: un file che ne dichiara di più viene allineato.
      matches: Math.max(count('matches'), count('wins')),
      wins: count('wins'),
      goals: count('goals'),
      assists: count('assists'),
      drills: count('drills'),
    },
    endingSeen: d.endingSeen === true,
  };
}
