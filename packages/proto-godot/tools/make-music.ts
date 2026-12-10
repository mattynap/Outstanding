/**
 * Musica e ambiente della prova Godot, scritti e sintetizzati qui: nessun file audio esterno.
 * Uso: pnpm exec tsx packages/proto-godot/tools/make-music.ts
 * Scrive assets/music/<nome>.wav (mono, 22050 Hz, 16 bit), tagliati per ripetersi senza stacco:
 * le code delle note oltre la fine rientrano all'inizio.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'music');

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#5" -> frequenza in Hz. */
function hz(name: string): number {
	const m = /^([A-G])([#b]?)(\d)$/.exec(name);
	if (!m) throw new Error(`nota non valida: ${name}`);
	const midi = 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
	return 440 * 2 ** ((midi - 69) / 12);
}

function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type Wave = 'pulse25' | 'pulse50' | 'triangle';
function osc(wave: Wave, phase: number): number {
	const p = phase - Math.floor(phase);
	if (wave === 'triangle') return 1 - 4 * Math.abs(p - 0.5);
	return p < (wave === 'pulse25' ? 0.25 : 0.5) ? 1 : -1;
}

class Mix {
	readonly data: Float64Array;
	constructor(readonly seconds: number) {
		this.data = new Float64Array(Math.round(seconds * RATE));
	}

	/** Nota con attacco breve, calo verso il sostegno e rilascio: niente scatti a inizio e fine. */
	tone(wave: Wave, freq: number, at: number, length: number, gain: number, vibrato = 0): void {
		const n = this.data.length;
		const start = Math.round(at * RATE);
		const release = 0.05;
		const total = Math.round((length + release) * RATE);
		let phase = 0;
		for (let i = 0; i < total; i++) {
			const t = i / RATE;
			const attack = Math.min(1, t / 0.006);
			const body = 0.55 + 0.45 * Math.exp(-t * 9);
			const tail = t > length ? Math.max(0, 1 - (t - length) / release) : 1;
			phase += (freq * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t))) / RATE;
			this.data[(start + i) % n] += osc(wave, phase) * gain * attack * body * tail;
		}
	}

	drum(kind: 'kick' | 'snare' | 'hat', at: number, gain: number, rand: () => number): void {
		const n = this.data.length;
		const start = Math.round(at * RATE);
		const length = kind === 'kick' ? 0.16 : kind === 'snare' ? 0.14 : 0.04;
		let phase = 0;
		for (let i = 0; i < Math.round(length * RATE); i++) {
			const t = i / RATE;
			let v: number;
			if (kind === 'kick') {
				phase += (48 + 110 * Math.exp(-t * 38)) / RATE;
				v = Math.sin(2 * Math.PI * phase) * Math.exp(-t * 22);
			} else if (kind === 'snare') {
				v = ((rand() * 2 - 1) * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.4) * Math.exp(-t * 28);
			} else {
				v = (rand() * 2 - 1) * Math.exp(-t * 90);
			}
			this.data[(start + i) % n] += v * gain;
		}
	}

	/** Filtro passa-basso a un polo, fatto girare due volte sul ciclo perché anche lui chiuda il giro. */
	soften(amount: number): void {
		let low = 0;
		for (let pass = 0; pass < 2; pass++) {
			for (let i = 0; i < this.data.length; i++) {
				low += (this.data[i] - low) * amount;
				if (pass === 1) this.data[i] = low;
			}
		}
	}

	save(name: string, peak: number): void {
		let max = 0;
		for (const v of this.data) max = Math.max(max, Math.abs(v));
		const k = max > 0 ? peak / max : 1;
		const header = Buffer.alloc(44);
		const bytes = this.data.length * 2;
		header.write('RIFF', 0);
		header.writeUInt32LE(36 + bytes, 4);
		header.write('WAVEfmt ', 8);
		header.writeUInt32LE(16, 16);
		header.writeUInt16LE(1, 20);
		header.writeUInt16LE(1, 22);
		header.writeUInt32LE(RATE, 24);
		header.writeUInt32LE(RATE * 2, 28);
		header.writeUInt16LE(2, 32);
		header.writeUInt16LE(16, 34);
		header.write('data', 36);
		header.writeUInt32LE(bytes, 40);
		const body = Buffer.alloc(bytes);
		for (let i = 0; i < this.data.length; i++) body.writeInt16LE(Math.round(this.data[i] * k * 32767), i * 2);
		writeFileSync(join(OUT, `${name}.wav`), Buffer.concat([header, body]));
		console.log(`${name}.wav  ${this.seconds.toFixed(2)} s`);
	}
}

const CHORDS: Record<string, string[]> = {
	Am: ['A2', 'A3', 'C4', 'E4'], F: ['F2', 'F3', 'A3', 'C4'], C: ['C3', 'G3', 'C4', 'E4'],
	G: ['G2', 'G3', 'B3', 'D4'], Em: ['E2', 'G3', 'B3', 'E4'], D: ['D3', 'F#3', 'A3', 'D4'],
	B: ['B2', 'F#3', 'B3', 'D#4'], Dm: ['D3', 'F3', 'A3', 'D4'], Bb: ['Bb2', 'F3', 'Bb3', 'D4'],
};

interface Song {
	name: string;
	bpm: number;
	chords: string[];
	/** Una battuta per riga, otto crome: nota, "-" la tiene, "." tace. */
	lead: string[];
	leadWave: Wave;
	leadGain: number;
	/** Basso: crome suonate nella battuta (indici 0..7). */
	bass: number[];
	/** Arpeggio: semicrome suonate (indici 0..15) sulle tre note alte dell'accordo. */
	arp: number[];
	arpGain: number;
	/** Batteria per battuta, sedici semicrome: k cassa, s rullante, h charleston, . niente. */
	drums: string;
	drumGain: number;
	soften: number;
}

function render(song: Song): void {
	const beat = 60 / song.bpm;
	const bar = beat * 4;
	const mix = new Mix(bar * song.chords.length);
	const rand = rng(7);
	song.chords.forEach((chord, b) => {
		const notes = CHORDS[chord];
		const t0 = b * bar;
		for (const e of song.bass) mix.tone('triangle', hz(notes[0]), t0 + (e * beat) / 2, beat * 0.42, 0.34);
		song.arp.forEach((s, k) => {
			mix.tone('pulse50', hz(notes[1 + (k % 3)]) * 2, t0 + (s * beat) / 4, beat * 0.2, song.arpGain);
		});
		[...song.drums].forEach((d, s) => {
			const at = t0 + (s * beat) / 4;
			if (d === 'k') mix.drum('kick', at, 0.55 * song.drumGain, rand);
			if (d === 's') mix.drum('snare', at, 0.32 * song.drumGain, rand);
			if (d === 'h') mix.drum('hat', at, 0.12 * song.drumGain, rand);
		});
		const cells = song.lead[b].trim().split(/\s+/);
		if (cells.length !== 8) throw new Error(`${song.name}, battuta ${b + 1}: servono 8 crome`);
		for (let i = 0; i < 8; i++) {
			if (cells[i] === '-' || cells[i] === '.') continue;
			let held = 1;
			while (i + held < 8 && cells[i + held] === '-') held++;
			mix.tone(song.leadWave, hz(cells[i]), t0 + (i * beat) / 2, (held * beat) / 2 - 0.03, song.leadGain, 0.004);
		}
	});
	mix.soften(song.soften);
	mix.save(song.name, 0.7);
}

/** Brusio di tribuna: rumore scuro con respiri lenti che tornano uguali a fine ciclo. */
function crowd(): void {
	const seconds = 8;
	const mix = new Mix(seconds);
	const rand = rng(21);
	const n = mix.data.length;
	const raw = new Float64Array(n);
	let low = 0;
	let lower = 0;
	// Due passate: il filtro parte già a regime e la giunta non si sente.
	for (let pass = 0; pass < 2; pass++) {
		for (let i = 0; i < n; i++) {
			const white = pass === 0 ? (raw[i] = rand() * 2 - 1) : raw[i];
			low += (white - low) * 0.11;
			lower += (low - lower) * 0.018;
			if (pass === 1) {
				const t = i / n;
				// Solo cicli interi sulla durata: l'onda del respiro si richiude.
				const swell = 0.72 + 0.16 * Math.sin(2 * Math.PI * 3 * t) + 0.12 * Math.sin(2 * Math.PI * 7 * t + 1.3);
				mix.data[i] = (low - lower) * swell;
			}
		}
	}
	mix.save('crowd', 0.6);
}

mkdirSync(OUT, { recursive: true });

render({
	name: 'title', bpm: 100, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
	lead: [
		'E5 - A5 - G5 E5 - -', 'F5 - A5 - C6 A5 - -', 'G5 - E5 - C5 E5 G5 -', 'D5 - G5 - B5 - - -',
		'E5 - A5 - C6 B5 A5 -', 'F5 - A5 - C6 - D6 -', 'E6 - D6 C6 G5 - E5 -', 'D5 - E5 - G5 - B5 -',
	],
	leadWave: 'pulse25', leadGain: 0.2, bass: [0, 3, 4, 6], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpGain: 0.07,
	drums: 'k.h.s.h.k.h.s.h.', drumGain: 0.7, soften: 0.5,
});
render({
	name: 'city', bpm: 92, chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'],
	lead: [
		'E5 . G5 . E5 D5 C5 .', '. A4 C5 . E5 . C5 .', 'F5 . A5 . F5 E5 D5 .', '. G4 B4 . D5 . G5 .',
		'E5 . G5 . C6 . G5 E5', 'A5 . . E5 . C5 . A4', 'F5 . A5 . C6 . A5 F5', 'G5 . . D5 . B4 . D5',
	],
	leadWave: 'triangle', leadGain: 0.3, bass: [0, 3, 4], arp: [2, 6, 10, 14], arpGain: 0.06,
	drums: 'k...h...k.k.h...', drumGain: 0.5, soften: 0.4,
});
render({
	name: 'match', bpm: 138, chords: ['Em', 'C', 'D', 'Em', 'Em', 'C', 'D', 'B'],
	lead: [
		'E5 E5 G5 E5 B5 - G5 E5', 'C5 C5 E5 C5 G5 - E5 C5', 'D5 D5 F#5 D5 A5 - F#5 D5', 'E5 G5 B5 E6 - - B5 G5',
		'E5 E5 G5 E5 B5 - G5 E5', 'C5 E5 G5 C6 - - G5 E5', 'D5 F#5 A5 D6 - - A5 F#5', 'B4 D#5 F#5 B5 - F#5 D#5 B4',
	],
	leadWave: 'pulse25', leadGain: 0.18, bass: [0, 1, 2, 3, 4, 5, 6, 7], arp: [0, 3, 6, 8, 11, 14], arpGain: 0.06,
	drums: 'k.hhs.hhk.hhs.hh', drumGain: 0.9, soften: 0.55,
});
render({
	name: 'story', bpm: 70, chords: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C'],
	lead: [
		'A4 - - - D5 - F5 -', 'D5 - - - Bb4 - - -', 'C5 - - - F5 - A5 -', 'G5 - - - E5 - - -',
		'F5 - - - A5 - D6 -', 'D6 - - - Bb5 - F5 -', 'A5 - - - F5 - C5 -', 'E5 - - - C5 - - -',
	],
	leadWave: 'triangle', leadGain: 0.34, bass: [0, 4], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpGain: 0.07,
	drums: '................', drumGain: 0, soften: 0.35,
});
crowd();
