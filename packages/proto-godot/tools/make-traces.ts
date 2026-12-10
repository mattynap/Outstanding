import { writeFileSync } from 'node:fs';
import { createAction, step, INITIAL_SKILLS } from '../../proto-citta/src/sim/action';
import { PARAMS, EXTRA_DEFENDERS, scenariosWith } from '../../proto-citta/src/sim/params';
import * as challenge from '../../proto-citta/src/sim/challenge';
import { ALL_CAUSES } from '../../proto-citta/src/sim/types';
import type { ActionSetup, ActionState, TickInput, Vec } from '../../proto-citta/src/sim/types';

const v = (x: number, y: number): Vec => ({ x, y });
const setup = (player = v(0, 20), mate = v(-6, 23), defenders: Vec[] = []): ActionSetup => ({ player, mate, defenders });
const snapshot = (s: ActionState) => ({
	player: s.player.pos, ball: s.ball.pos, mate: s.mate.pos, keeper: s.keeper.pos,
	defenders: s.defenders.map(d => d.pos), owner: s.ball.owner,
});
type Policy = (s: ActionState, i: number) => TickInput;
function run(name: string, scenario: ActionSetup, policy: Policy, skill = 40) {
	const skills = { ...INITIAL_SKILLS, shooting: skill, passing: skill, control: skill, dribbling: skill };
	let s = createAction(scenario, skills, PARAMS);
	const inputs: TickInput[] = [];
	const ticks: ReturnType<typeof snapshot>[] = [];
	const events: { tick: number; event: unknown }[] = [];
	for (let i = 0; i < PARAMS.maxTicks && !s.outcome; i++) {
		const input = policy(s, i);
		inputs.push(input);
		s = step(s, input, PARAMS);
		ticks.push(snapshot(s));
		for (const event of s.events) events.push({ tick: s.tick, event });
	}
	if (!s.outcome) throw new Error(`${name}: manca outcome`);
	return { name, setup: scenario, skills, inputs, ticks, events, outcome: s.outcome };
}
const still: TickInput = { move: v(0, 0) };
const shot = (dir: Vec, power = 1): Policy => (_s, i) => i === 0 ? { move: v(0, 0), shoot: { dir, power, curve: 0 } } : still;
const traces: ReturnType<typeof run>[] = [];
function keep(t: ReturnType<typeof run>, check: boolean) {
	if (!check) throw new Error(`Copertura non raggiunta: ${t.name} ${JSON.stringify(t.outcome)}`);
	traces.push(t);
}
let t = run('tiro-gol', setup(v(-2, 26)), shot(v(0, 1)), 100);
keep(t, t.outcome.kind === 'goal');
t = run('tiro-parato', setup(), shot(v(0, 1), 0.3));
keep(t, t.outcome.kind === 'saved');
// Cerca una mira sul palo senza cambiare stato o parametri della simulazione.
let post: ReturnType<typeof run> | undefined;
for (let x = 2.40; x <= 2.61 && !post; x += 0.005) {
	const candidate = run('tiro-palo', setup(v(x, 26)), shot(v(0, 1)), 100);
	if (candidate.events.some(e => (e.event as {type: string}).type === 'post')) post = candidate;
}
if (!post) throw new Error('Nessuna traccia palo');
keep(post, true);
t = run('tiro-fuori', setup(v(6, 24)), shot(v(0, 1)));
keep(t, t.outcome.kind === 'wide');
t = run('passaggio-tiro-compagno', setup(v(-6, 20), v(2, 26)), (_s, i) => i === 0 ? { ...still, pass: true } : still, 100);
keep(t, t.events.some(e => (e.event as {type: string; by?: string}).type === 'shot' && (e.event as {by?: string}).by === 'mate'));
t = run('passaggio-intercettato', setup(v(0, 12), v(0, 22), [v(0, 17)]), (_s, i) => i === 0 ? { ...still, pass: true } : still);
keep(t, t.outcome.kind === 'intercepted');
for (const [name, gap, result] of [['dribbling-riuscito', 2, 'beaten'], ['dribbling-anticipo', 5, 'early'], ['dribbling-ritardo', 0.5, 'late']] as const) {
	t = run(name, setup(v(0, 12), v(-7, 17), [v(0, 12 + 1.08 + gap)]), (_s, i) => i === 0 ? { move: v(1, 0), dribble: true } : still);
	keep(t, t.events.some(e => (e.event as {type: string; result?: string}).type === 'dribble' && (e.event as {result?: string}).result === result));
}
t = run('contrasto-subito', setup(v(0, 12), v(-7, 17), [v(0, 14)]), () => still);
keep(t, t.events.some(e => (e.event as {type: string}).type === 'tackle'));
t = run('palla-condotta-fuori', setup(v(18, 12)), () => ({ move: v(1, 0) }));
keep(t, t.outcome.cause === 'carried_out');
t = run('tempo-scaduto', setup(v(0, 4)), () => still);
keep(t, t.outcome.kind === 'timeout');
t = run('richiamo-compagno', setup(v(-6, 20), v(2, 26)), (s, i) => i === 0 || s.ball.owner === 'mate' ? { ...still, pass: true } : still, 100);
keep(t, t.inputs.some((input, i) => i > 0 && input.pass && t.ticks[i - 1].owner === 'mate') && t.events.some(e => (e.event as {type: string; by?: string}).type === 'received' && (e.event as {by?: string}).by === 'player'));
const challengeCases: unknown[] = [];
for (const round of [0, 1] as const) {
	let c = challenge.createChallenge(round);
	const commands: { kind: string; outcome?: ActionState['outcome']; ms?: number }[] = [
		{ kind: 'record', outcome: traces[0].outcome },
		{ kind: 'start' },
		{ kind: 'start' },
	];
	for (const [i, outcome] of [traces[0].outcome, traces[4].outcome, traces[1].outcome, traces[3].outcome, traces[5].outcome].entries()) {
		commands.push({ kind: 'record', outcome }, { kind: 'record', outcome },
			{ kind: 'advance', ms: -5 }, { kind: 'advance', ms: 500 },
			{ kind: i % 2 === 0 ? 'advance' : 'skip', ms: 2000 });
	}
	commands.push({ kind: 'skip' }, { kind: 'advance', ms: 2000 });
	const expected = [];
	for (const command of commands) {
		switch (command.kind) {
			case 'start': c = challenge.startChallenge(c); break;
			case 'record': c = challenge.recordOutcome(c, command.outcome!, PARAMS); break;
			case 'advance': c = challenge.advanceTransition(c, command.ms!, PARAMS); break;
			case 'skip': c = challenge.skipTransition(c, PARAMS); break;
		}
		expected.push({ state: c, summary: challenge.summarize(c, PARAMS), points: challenge.points(c), scenario: challenge.currentScenario(c, PARAMS) });
	}
	challengeCases.push({ round, commands, expected });
}
const contracts = {
	params: PARAMS, extras: EXTRA_DEFENDERS,
	scenarios: [0, 1, 2, 3, 4].map(count => ({ count, value: scenariosWith(count) })),
	families: ALL_CAUSES.map(cause => ({ cause, family: challenge.familyOf(cause) ?? null })),
	challenges: challengeCases,
};
writeFileSync(new URL('../test/traces.json', import.meta.url), JSON.stringify({ version: 1, contracts, traces }));
for (const trace of traces) console.log(`${trace.name}: ${trace.inputs.length} tick ${JSON.stringify(trace.outcome)}`);
console.log(`TRACES OK ${traces.length}`);
