/**
 * The in-game music, written as notes and played by a small synth. That keeps it tiny,
 * makes it start instantly, and lets the tempo rise without changing the pitch.
 *
 * Melody and bass have one token per eighth note: a note, "-" to hold it, "." to rest.
 * Drums have one character per sixteenth.
 */
export type SongName = "bounce" | "arcade" | WorldSong;
/** Story mode has a tune for each world. */
export type WorldSong = "disco" | "campfire" | "duet" | "sneak" | "shock" | "march";

type Song = {
	bpm: number;
	swing: number;
	lead: "marimba" | "square" | "organ" | "pluck" | "whistle" | "theremin" | "buzz" | "brass";
	stab: "offbeat" | "arpeggio" | "strum" | "pizzicato";
	chords: string[];
	bass: string;
	melody: string;
	kick: string;
	snare: string;
	hat: string;
};

export const SONGS: Record<SongName, Song> = {
	bounce: {
		bpm: 126,
		swing: 0.16,
		lead: "marimba",
		stab: "offbeat",
		chords: ["C4 E4 G4", "A3 C4 E4", "F3 A3 C4", "G3 B3 D4", "C4 E4 G4", "E4 G4 B4", "F3 A3 C4", "G3 B3 F4"],
		bass: "C2 . G2 . C2 . G2 . | A1 . E2 . A1 . E2 . | F1 . C2 . F1 . C2 . | G1 . D2 . G1 . A1 B1 | C2 . G2 . C2 . G2 . | E2 . B1 . E2 . B1 . | F1 . C2 . F1 . F#1 . | G1 . D2 . G1 G1 A1 B1",
		melody:
			"E5 . G5 E5 . C5 D5 E5 | C5 . E5 C5 . A4 . . | A4 . C5 A4 . F4 A4 C5 | D5 . B4 . G4 . . . | E5 . G5 E5 . C6 B5 G5 | B5 . G5 E5 . . E5 F5 | A5 . F5 C5 . D5 E5 F5 | G5 G5 . F5 D5 . B4 .",
		kick: "x...x...x...x...",
		snare: "....x.......x..x",
		hat: "..x...x...x...x.",
	},
	arcade: {
		bpm: 132,
		swing: 0,
		lead: "square",
		stab: "arpeggio",
		chords: ["A3 C4 E4", "F3 A3 C4", "C4 E4 G4", "G3 B3 D4", "A3 C4 E4", "F3 A3 C4", "D4 F4 A4", "E4 G#4 B4"],
		bass: "A1 A2 A1 A2 A1 A2 A1 A2 | F1 F2 F1 F2 F1 F2 F1 F2 | C2 C3 C2 C3 C2 C3 C2 C3 | G1 G2 G1 G2 G1 G2 A1 B1 | A1 A2 A1 A2 A1 A2 A1 A2 | F1 F2 F1 F2 F1 F2 F1 F2 | D2 D3 D2 D3 D2 D3 D2 D3 | E1 E2 E1 E2 E1 E2 G#1 B1",
		melody:
			"A5 - E5 - C6 - B5 A5 | A5 - F5 - C5 - D5 F5 | G5 - E5 - C6 - B5 G5 | D5 - G5 - B5 - A5 G5 | A5 - E5 - C6 - D6 E6 | F6 - E6 C6 A5 - C6 - | D6 - C6 A5 F5 - A5 D6 | B5 - G#5 - E5 G#5 B5 D6",
		kick: "x...x...x...x.x.",
		snare: "....x.......x...",
		hat: "x.x.x.x.x.x.x.xx",
	},
	/* Donut world: roller disco */
	disco: {
		bpm: 118,
		swing: 0,
		lead: "organ",
		stab: "offbeat",
		chords: ["F3 A3 C4", "D3 F3 A3", "A#3 D4 F4", "C4 E4 G4", "F3 A3 C4", "D3 F3 A3", "A#3 D4 F4", "C4 E4 G4"],
		bass: "F1 . F2 . F1 F1 F2 . | D2 . D3 . D2 D2 D3 . | A#1 . A#2 . A#1 A#1 A#2 . | C2 . C3 . C2 C2 C3 . | F1 . F2 . F1 F1 F2 . | D2 . D3 . D2 D2 D3 . | A#1 . A#2 . A#1 A#1 A#2 . | C2 . C3 . C2 C2 C3 .",
		melody:
			"C5 - A4 C5 - D5 C5 . | A4 - F4 A4 - C5 A4 . | D5 - D5 F5 - D5 A#4 . | C5 D5 E5 - G5 - E5 . | F5 - C5 F5 - G5 F5 . | A5 - F5 D5 - F5 D5 . | D5 F5 D5 A#4 - D5 F5 - | E5 - C5 D5 E5 G5 . .",
		kick: "x...x...x...x...",
		snare: "....x.......x...",
		hat: "..x...x...x...xx",
	},
	/* Fire world: a singalong round the campfire */
	campfire: {
		bpm: 100,
		swing: 0.2,
		lead: "pluck",
		stab: "strum",
		chords: ["G3 B3 D4", "G3 B3 D4", "C4 E4 G4", "G3 B3 D4", "E3 G3 B3", "C4 E4 G4", "D3 F#3 A3", "D3 F#3 A3"],
		bass: "G1 . . D2 G1 . D2 . | G1 . . D2 G1 . B1 . | C2 . . G2 C2 . G2 . | G1 . . D2 G1 . F#1 . | E1 . . B1 E1 . B1 . | C2 . . G2 C2 . C#2 . | D2 . . A2 D2 . A2 . | D2 . C2 . B1 . A1 .",
		melody:
			"G4 A4 B4 D5 . B4 G4 . | A4 B4 A4 G4 . . D4 . | E4 G4 A4 C5 . A4 G4 . | B4 . A4 . G4 . . . | E5 . D5 B4 . G4 B4 . | C5 . B4 A4 . E4 G4 . | F#4 A4 D5 . E5 D5 A4 . | D5 C5 B4 A4 F#4 . D4 .",
		kick: "x.......x.......",
		snare: "....x.......x...",
		hat: "x.x.x.x.x.x.x.x.",
	},
	/* Cherry world: the twins whistle to each other, one high and one low */
	duet: {
		bpm: 122,
		swing: 0.1,
		lead: "whistle",
		stab: "offbeat",
		chords: ["D3 F#3 A3", "G3 B3 D4", "D3 F#3 A3", "A3 C#4 E4", "B3 D4 F#4", "G3 B3 D4", "A3 C#4 E4", "D3 F#3 A3"],
		bass: "D2 . A1 . D2 . A1 . | G1 . D2 . G1 . D2 . | D2 . A1 . D2 . F#2 . | A1 . E2 . A1 . E2 . | B1 . F#2 . B1 . F#2 . | G1 . D2 . G1 . G#1 . | A1 . E2 . A1 . C#2 . | D2 . A1 . D2 . . .",
		melody:
			"D6 . A5 . F#5 A5 . . | D5 . B4 . G4 B4 . . | F#5 G5 A5 . D6 . . . | C#5 D5 E5 . A4 . . . | B5 . F#5 . D5 F#5 . . | G4 . B4 . D5 G5 . . | A5 G5 F#5 E5 C#5 D5 E5 . | D5 . F#5 . D6 . . .",
		kick: "x.......x.......",
		snare: "....x.......x..x",
		hat: "..x...x...x...x.",
	},
	/* Eye world: tiptoeing past the searchlight */
	sneak: {
		bpm: 104,
		swing: 0.24,
		lead: "theremin",
		stab: "pizzicato",
		chords: ["E3 G3 B3", "E3 G3 B3", "A3 C4 E4", "E3 G3 B3", "C4 E4 G4", "A3 C4 E4", "B3 D#4 F#4", "B3 D#4 F#4"],
		bass: "E1 . G1 . A1 . A#1 B1 | E1 . G1 . A1 . A#1 B1 | A1 . C2 . D2 . D#2 E2 | E1 . G1 . A1 . A#1 B1 | C2 . E2 . G2 . F#2 F2 | A1 . C2 . D2 . D#2 E2 | B1 . D#2 . F#2 . D#2 . | B1 . A1 . G1 . F#1 .",
		melody:
			". . E5 - - D#5 E5 . | G5 - F#5 E5 . . B4 . | . . A4 - - G#4 A4 . | C5 - B4 G4 . . E4 . | . . G5 - - F#5 G5 . | A5 - G5 E5 . C5 . . | B4 - D#5 - F#5 - A5 - | G5 F#5 D#5 - B4 - . .",
		kick: "x.........x.....",
		snare: "....x.......x...",
		hat: "x..xx..xx..xx..x",
	},
	/* Lightning world: fast and buzzing */
	shock: {
		bpm: 148,
		swing: 0,
		lead: "buzz",
		stab: "arpeggio",
		chords: ["D3 F3 A3", "D3 F3 A3", "A#3 D4 F4", "C4 E4 G4", "D3 F3 A3", "D3 F3 A3", "G3 A#3 D4", "A3 C#4 E4"],
		bass: "D2 D2 . D3 D2 . D2 D3 | D2 D2 . D3 D2 . C2 C#2 | A#1 A#1 . A#2 A#1 . A#1 A#2 | C2 C2 . C3 C2 . C2 C#2 | D2 D2 . D3 D2 . D2 D3 | D2 D2 . D3 D2 . F2 F#2 | G1 G1 . G2 G1 . G1 G2 | A1 A1 . A2 A1 . B1 C#2",
		melody:
			"D5 . D5 F5 . D5 A5 G5 | F5 . D5 . C5 D5 . . | A#5 . A#5 A5 . F5 D5 F5 | G5 . E5 . C5 E5 G5 . | D6 . D6 C6 . A5 F5 A5 | D6 - - A5 F5 . D5 . | G5 A#5 D6 . A#5 . G5 A#5 | A5 . C#6 . E6 - C#6 A5",
		kick: "x...x..xx...x...",
		snare: "....x.......x.x.",
		hat: "x.xxx.xxx.xxx.xx",
	},
	/* The King's castle: a pompous march */
	march: {
		bpm: 112,
		swing: 0,
		lead: "brass",
		stab: "offbeat",
		chords: ["C4 D#4 G4", "C4 D#4 G4", "G#3 C4 D#4", "G3 B3 D4", "C4 D#4 G4", "F3 G#3 C4", "G3 B3 D4", "C4 D#4 G4"],
		bass: "C2 . G1 . C2 . G1 . | C2 . G1 . C2 . A#1 . | G#1 . D#2 . G#1 . D#2 . | G1 . D2 . G1 . B1 . | C2 . G1 . C2 . G1 . | F1 . C2 . F1 . F#1 . | G1 . D2 . G1 . B1 . | C2 . G1 . C2 . . .",
		melody:
			"C5 . C5 C5 G5 - - . | D#5 . D5 C5 G4 - . . | G#4 . G#4 C5 D#5 - - . | D5 . C5 B4 D5 - G4 . | C5 . C5 D5 D#5 - G5 - | G#5 . G5 F5 C5 - F5 - | D5 D#5 F5 D5 B4 - G4 - | C5 . G4 . C5 - . .",
		kick: "x...x...x...x...",
		snare: "..x.x.xx..x.xxxx",
		hat: "....x.......x...",
	},
};

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const VOLUME = 0.34;
const LOOKAHEAD_SECONDS = 0.18;

function toFrequency(note: string) {
	const semitone = (SEMITONES[note[0] ?? "C"] ?? 0) + (note[1] === "#" ? 1 : 0);
	const midi = semitone + 12 * (Number(note.at(-1)) + 1);
	return 440 * 2 ** ((midi - 69) / 12);
}
export const parseNotes = (row: string) => row.split("|").flatMap((bar) => bar.trim().split(/\s+/));

const PARSED = Object.fromEntries(
	Object.entries(SONGS).map(([name, song]) => [
		name,
		{
			...song,
			bassNotes: parseNotes(song.bass),
			melodyNotes: parseNotes(song.melody),
			chordNotes: song.chords.map((chord) => chord.split(" ").map(toFrequency)),
		},
	]),
) as Record<SongName, Song & { bassNotes: string[]; melodyNotes: string[]; chordNotes: number[][] }>;

type ToneOptions = {
	cutoff?: number;
	cutoffTo?: number;
	frequencyTo?: number;
	isHeld?: boolean;
	attack?: number;
	/** How far the pitch wobbles, as a share of the note. */
	vibrato?: number;
};

export function createSongPlayer(context: AudioContext) {
	const output = context.createGain();
	output.gain.value = VOLUME;
	output.connect(context.createDynamicsCompressor()).connect(context.destination);

	const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
	const samples = noise.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

	let current: SongName | undefined;
	let tempo = 1;
	let timer: ReturnType<typeof setInterval> | undefined;

	function tone(
		type: OscillatorType,
		frequency: number,
		at: number,
		length: number,
		volume: number,
		options?: ToneOptions,
	) {
		const { cutoff = 9000, cutoffTo, frequencyTo, isHeld, attack = 0.006, vibrato } = options ?? {};
		const oscillator = context.createOscillator();
		const filter = context.createBiquadFilter();
		const gain = context.createGain();
		oscillator.type = type;
		oscillator.frequency.setValueAtTime(frequency, at);
		if (frequencyTo) oscillator.frequency.exponentialRampToValueAtTime(frequencyTo, at + length);
		filter.type = "lowpass";
		filter.frequency.setValueAtTime(cutoff, at);
		if (cutoffTo) filter.frequency.exponentialRampToValueAtTime(cutoffTo, at + length);
		gain.gain.setValueAtTime(0.0001, at);
		gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, length / 2));
		if (isHeld) gain.gain.setValueAtTime(volume * 0.8, at + length * 0.7);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
		oscillator.connect(filter).connect(gain).connect(output);
		if (vibrato) {
			const wobble = context.createOscillator();
			const depth = context.createGain();
			wobble.frequency.value = 5.5;
			depth.gain.value = frequency * vibrato;
			wobble.connect(depth).connect(oscillator.frequency);
			wobble.start(at);
			wobble.stop(at + length + 0.02);
		}
		oscillator.start(at);
		oscillator.stop(at + length + 0.02);
	}

	function hiss(at: number, length: number, volume: number, cutoff: number) {
		const source = context.createBufferSource();
		const filter = context.createBiquadFilter();
		const gain = context.createGain();
		source.buffer = noise;
		filter.type = "highpass";
		filter.frequency.value = cutoff;
		gain.gain.setValueAtTime(volume, at);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
		source.connect(filter).connect(gain).connect(output);
		source.start(at, Math.random() * 0.2);
		source.stop(at + length);
	}

	/** Schedules one sixteenth note. */
	function playStep(song: (typeof PARSED)[SongName], step: number, at: number, sixteenth: number) {
		const beat = step % 16;
		const chord = song.chordNotes[Math.floor(step / 16) % song.chordNotes.length] ?? [];

		if (song.kick[beat] === "x") tone("sine", 150, at, 0.2, 0.95, { frequencyTo: 45 });
		if (song.snare[beat] === "x") {
			hiss(at, 0.13, beat % 4 ? 0.16 : 0.42, 1400);
			tone("triangle", 210, at, 0.09, 0.3, { frequencyTo: 130 });
		}
		if (song.hat[beat] === "x") hiss(at, beat % 4 === 2 ? 0.07 : 0.03, 0.15, 7500);
		if (song.stab === "offbeat" && beat % 4 === 2) {
			for (const frequency of chord) tone("triangle", frequency, at, 0.11, 0.17);
		}
		if (song.stab === "arpeggio") {
			const frequency = (chord[beat % chord.length] ?? 220) * (beat % 8 > 3 ? 2 : 1);
			tone("square", frequency, at, 0.08, 0.055, { cutoff: 3500 });
		}
		if (song.stab === "strum" && (beat === 4 || beat === 10 || beat === 12)) {
			// A guitar strum: the strings sound one after the other
			for (const [i, frequency] of chord.entries())
				tone("triangle", frequency, at + i * 0.014, 0.24, 0.16, { cutoff: 2600 });
		}
		if (song.stab === "pizzicato" && beat % 8 === 4) {
			for (const frequency of chord) tone("triangle", frequency * 2, at, 0.07, 0.12);
		}

		if (step % 2) return;
		const eighth = (step / 2) % song.melodyNotes.length;
		const bass = song.bassNotes[eighth] ?? ".";
		if (bass !== "." && bass !== "-") {
			tone("triangle", toFrequency(bass), at, sixteenth * 2.1, 0.62, { isHeld: true });
			tone("sawtooth", toFrequency(bass), at, sixteenth * 1.6, 0.16, { cutoff: 700, cutoffTo: 160 });
		}
		const note = song.melodyNotes[eighth] ?? ".";
		if (note === "." || note === "-") return;
		const frequency = toFrequency(note);
		if (song.lead === "marimba") {
			tone("sine", frequency, at, 0.34, 0.5);
			tone("sine", frequency * 4, at, 0.08, 0.16);
			return;
		}
		if (song.lead === "pluck") {
			tone("sawtooth", frequency, at, 0.4, 0.3, { cutoff: 3800, cutoffTo: 500 });
			tone("triangle", frequency, at, 0.5, 0.3);
			return;
		}
		let eighths = 1;
		while (song.melodyNotes[(eighth + eighths) % song.melodyNotes.length] === "-") eighths++;
		const length = sixteenth * 2 * eighths * 0.92;
		if (song.lead === "organ") {
			for (const [harmonic, volume] of [
				[1, 0.26],
				[2, 0.15],
				[3, 0.09],
				[4, 0.05],
			] as const) {
				tone("sine", frequency * harmonic, at, length, volume, { isHeld: true, attack: 0.012, vibrato: 0.006 });
			}
			return;
		}
		if (song.lead === "whistle") {
			tone("sine", frequency, at, Math.max(length, 0.2), 0.36, { isHeld: true, attack: 0.03, vibrato: 0.008 });
			tone("sine", frequency * 2, at, 0.09, 0.07);
			return;
		}
		if (song.lead === "theremin") {
			tone("sine", frequency, at, length, 0.34, { isHeld: true, attack: 0.05, vibrato: 0.014 });
			tone("triangle", frequency, at, length, 0.12, { isHeld: true, attack: 0.05, vibrato: 0.014 });
			return;
		}
		if (song.lead === "buzz") {
			tone("sawtooth", frequency, at, length, 0.15, { cutoff: 5200, cutoffTo: 1600, isHeld: true });
			tone("sawtooth", frequency * 1.009, at, length, 0.11, { cutoff: 4200, cutoffTo: 1400, isHeld: true });
			return;
		}
		if (song.lead === "brass") {
			tone("sawtooth", frequency, at, length, 0.24, { cutoff: 900, cutoffTo: 2600, isHeld: true, attack: 0.025 });
			tone("sawtooth", frequency / 2, at, length, 0.16, { cutoff: 700, cutoffTo: 1500, isHeld: true, attack: 0.025 });
			return;
		}
		tone("square", frequency, at, length, 0.17, { cutoff: 4200, isHeld: true });
		tone("square", frequency * 1.006, at, length, 0.09, { cutoff: 3000, isHeld: true });
	}

	function stop() {
		clearInterval(timer);
		current = undefined;
		output.gain.cancelScheduledValues(0);
		output.gain.setTargetAtTime(0, context.currentTime, 0.04);
	}

	function play(name: SongName, rate = 1) {
		tempo = rate;
		if (current === name) return;
		stop();
		current = name;
		const song = PARSED[name];
		output.gain.cancelScheduledValues(0);
		output.gain.setValueAtTime(VOLUME, context.currentTime);

		let step = 0;
		let next = context.currentTime + 0.05;
		function schedule() {
			// Catch up if the tab was asleep
			if (next < context.currentTime - 0.3) next = context.currentTime + 0.05;
			while (next < context.currentTime + LOOKAHEAD_SECONDS) {
				const sixteenth = 60 / (song.bpm * tempo) / 4;
				playStep(song, step, next + (step % 2 ? sixteenth * song.swing : 0), sixteenth);
				next += sixteenth;
				step++;
			}
		}
		schedule();
		timer = setInterval(schedule, 45);
	}

	return { play, stop };
}
