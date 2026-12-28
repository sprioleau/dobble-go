/**
 * Sound effects are downloaded and decoded before anyone taps, then played through Web Audio,
 * so they start with the tap instead of after a download.
 */
import { preferences } from "./preferences";
import { createSongPlayer, type SongName } from "./songs";

const EFFECTS = {
	correct: { url: new URL("../assets/sounds/correct.mp3", import.meta.url), volume: 0.45 },
	incorrect: { url: new URL("../assets/sounds/incorrect.mp3", import.meta.url), volume: 0.4 },
	levelUp: { url: new URL("../assets/sounds/level-up.mp3", import.meta.url), volume: 0.5 },
	start: { url: new URL("../assets/sounds/start-game.mp3", import.meta.url), volume: 0.5 },
	select: { url: new URL("../assets/sounds/menu-select.mp3", import.meta.url), volume: 0.45 },
	navigate: { url: new URL("../assets/sounds/menu-navigate.mp3", import.meta.url), volume: 0.4 },
} as const;
export type Effect = keyof typeof EFFECTS;

const LOOPS = {
	menu: { url: new URL("../assets/sounds/menu-music.mp3", import.meta.url), volume: 0.35 },
	ended: { url: new URL("../assets/sounds/game-ended.mp3", import.meta.url), volume: 0.35 },
} as const;

type Clip = { buffer: AudioBuffer; start: number };
const clips = new Map<Effect, Clip>();
let loading: Promise<unknown> | undefined;
let context: AudioContext | undefined;
let songs: ReturnType<typeof createSongPlayer> | undefined;

/** MP3s start with a sliver of silence. Skipping it makes every effect land on the tap. */
function findStart(buffer: AudioBuffer) {
	const samples = buffer.getChannelData(0);
	const first = samples.findIndex((sample) => Math.abs(sample) > 0.012);
	return Math.max(0, first) / buffer.sampleRate;
}

export function loadEffects() {
	loading ??= Promise.allSettled(
		(Object.keys(EFFECTS) as Effect[]).map(async (name) => {
			const response = await fetch(EFFECTS[name].url);
			// An offline context can decode before the player has touched the page. A live one can't start until then.
			const buffer = await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(await response.arrayBuffer());
			clips.set(name, { buffer, start: findStart(buffer) });
		}),
	);
	return loading;
}

/**
 * iPhones treat Web Audio like a ringtone and mute it with the silent switch, while the menu music plays on.
 * As "playback", games are heard whenever the volume is up. Turning sound off gives the phone back to other apps.
 */
function claimSpeaker() {
	const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
	if (audioSession) audioSession.type = preferences.isSoundOn() ? "playback" : "auto";
}

/** Browsers only allow sound after a tap or key press. Called on each one, because phones can suspend sound again. */
export function unlockAudio() {
	claimSpeaker();
	context ??= new AudioContext({ latencyHint: "interactive" });
	if (context.state !== "running") void context.resume();
	return context;
}

const toRate = (semitones: number) => 2 ** (semitones / 12);

export function playEffect(name: Effect, semitones = 0) {
	const clip = clips.get(name);
	if (!clip || !context || !preferences.isSoundOn()) return;
	const source = context.createBufferSource();
	const gain = context.createGain();
	source.buffer = clip.buffer;
	source.playbackRate.value = toRate(semitones);
	gain.gain.value = EFFECTS[name].volume;
	source.connect(gain).connect(context.destination);
	source.start(0, clip.start);
}

/** A bright major scale, so a combo sounds like it is climbing towards something. */
const COMBO_STEPS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
export const getComboPitch = (count: number) =>
	COMBO_STEPS[Math.min(COMBO_STEPS.length, Math.max(1, count)) - 1] as number;

type Sweep = { type: OscillatorType; from: number; to: number; seconds: number; volume: number };
function playSweep({ type, from, to, seconds, volume }: Sweep) {
	if (!context || !preferences.isSoundOn()) return;
	const at = context.currentTime;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = type;
	oscillator.frequency.setValueAtTime(from, at);
	oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds);
	gain.gain.setValueAtTime(0.0001, at);
	gain.gain.linearRampToValueAtTime(volume, at + 0.01);
	gain.gain.setValueAtTime(volume, at + seconds * 0.7);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
	oscillator.connect(gain).connect(context.destination);
	oscillator.start(at);
	oscillator.stop(at + seconds + 0.02);
}

/** A rival's combo is growing. Each match sounds higher, so you can hear something big coming. */
export function playRivalCombo(count: number) {
	const note = 233 * toRate(getComboPitch(count));
	playSweep({ type: "square", from: note, to: note * 1.06, seconds: 0.13, volume: 0.05 });
}

/** An attack is on its way: a siren that starts higher and climbs further at each level. */
export function playIncoming(level: number) {
	const from = 220 * toRate(level * 4);
	playSweep({ type: "sawtooth", from, to: from * toRate(7 + level * 5), seconds: 1.1, volume: 0.07 });
}

export function playSong(name: SongName, rate = 1) {
	if (!preferences.isSoundOn()) return;
	songs ??= createSongPlayer(unlockAudio());
	songs.play(name, rate);
}
export const stopSong = () => songs?.stop();

/** Longer background tracks are streamed, since nobody is waiting on them. */
let loop: HTMLAudioElement | undefined;
export function playLoop(name: keyof typeof LOOPS) {
	stopLoop();
	if (!preferences.isSoundOn()) return;
	loop = new Audio(LOOPS[name].url.href);
	loop.loop = true;
	loop.volume = LOOPS[name].volume;
	loop.play().catch(() => {
		// Blocked until the first tap; the page tries again then
	});
}
export function stopLoop() {
	loop?.pause();
	loop = undefined;
}
