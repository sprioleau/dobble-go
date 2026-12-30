/**
 * Every sound plays through one Web Audio context. Mixing in <audio> elements gives iPhones two things to
 * manage, and they can go on playing one while the other is silent.
 *
 * Effects are downloaded and decoded before anyone taps, so they start with the tap instead of after a download.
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

/** Decoded music is large, so the files are mono at this rate and stay that way in memory. */
const LOOP_SAMPLE_RATE = 32_000;
type LoopName = keyof typeof LOOPS;

type Clip = { buffer: AudioBuffer; start: number };
const clips = new Map<Effect, Clip>();
let loading: Promise<unknown> | undefined;
const loops = new Map<LoopName, Promise<AudioBuffer>>();

let context: AudioContext | undefined;
/** The context's clock when it was last checked. A clock that stands still means the context is dead. */
let checked = { clock: 0, at: 0 };
let isOpenedByTap = false;
const STARTUP_MS = 1000;

/** What should be playing now, so it can carry on in a new context. */
type Music = { type: "song"; name: SongName } | { type: "loop"; name: LoopName };
let music: Music | undefined;
let songs: ReturnType<typeof createSongPlayer> | undefined;
/** How tense the match is. A new context picks the song up the same way. */
let strain = { rate: 1, isMuffled: false };
let loop: AudioBufferSourceNode | undefined;

/** MP3s start with a sliver of silence. Skipping it makes every effect land on the tap. */
function findStart(buffer: AudioBuffer) {
	const samples = buffer.getChannelData(0);
	const first = samples.findIndex((sample) => Math.abs(sample) > 0.012);
	return Math.max(0, first) / buffer.sampleRate;
}

/** An offline context can decode before the player has touched the page. A live one can't start until then. */
async function download(url: URL, sampleRate = 44_100) {
	const response = await fetch(url);
	return new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(await response.arrayBuffer());
}

export function loadEffects() {
	loading ??= Promise.allSettled(
		(Object.keys(EFFECTS) as Effect[]).map(async (name) => {
			const buffer = await download(EFFECTS[name].url);
			clips.set(name, { buffer, start: findStart(buffer) });
		}),
	);
	return loading;
}

/**
 * iPhones treat Web Audio like a ringtone and mute it with the silent switch, even with the volume up.
 * As "playback", games are heard anyway. Turning sound off gives the phone back to other apps.
 */
function claimSpeaker() {
	const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
	if (audioSession) audioSession.type = preferences.isSoundOn() && !document.hidden ? "playback" : "auto";
}

/** Story mode plays recorded music through this same context, so it has to hear when one opens and closes. */
type ContextListener = (context: AudioContext | undefined) => void;
let contextListener: ContextListener | undefined;
export function onContext(listener: ContextListener | undefined) {
	contextListener = listener;
	if (listener && context) listener(context);
}

function closeContext() {
	contextListener?.(undefined);
	songs?.stop();
	songs = undefined;
	loop = undefined;
	pulse = undefined;
	context?.close().catch(() => {
		// Already closed
	});
	context = undefined;
}

function openContext() {
	closeContext();
	context = new AudioContext({ latencyHint: "interactive" });
	checked = { clock: 0, at: performance.now() };
	playMusic();
	contextListener?.(context);
}

/**
 * After a call, a locked screen or a visit to another app, iPhones can leave a context that says it's running
 * but never makes another sound, and resuming it does nothing. Its clock gives it away.
 */
function isDead({ state, currentTime }: AudioContext) {
	if (!isOpenedByTap) return state !== "running" || currentTime === 0;
	return currentTime === checked.clock && performance.now() - checked.at > STARTUP_MS;
}

/** Browsers only allow sound after a tap or key press. Called on each one, because phones can stop sound again. */
export function unlockAudio() {
	claimSpeaker();
	if (!context || isDead(context)) {
		isOpenedByTap = true;
		openContext();
	} else if (context.currentTime !== checked.clock) {
		checked = { clock: context.currentTime, at: performance.now() };
	}
	if (context?.state !== "running") resume();
}

function resume() {
	context?.resume().catch(() => {
		// Not allowed yet, or closed since. The next tap tries again
	});
}

/** Phones keep playing sound from a page nobody can see, so it stops here and starts afresh on the way back. */
export function handleVisibility() {
	claimSpeaker();
	if (document.hidden) {
		closeContext();
		return;
	}
	if (context || (!music && !contextListener)) return;
	isOpenedByTap = false;
	openContext();
	resume();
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

/** Ticks and heartbeats share one way out, so that both can stop in the middle of a sound. */
let pulse: GainNode | undefined;
type Thump = { type: OscillatorType; from: number; to: number; seconds: number; volume: number; after?: number };
function playThump({ type, from, to, seconds, volume, after = 0 }: Thump) {
	if (!context || !preferences.isSoundOn()) return;
	if (!pulse) {
		pulse = context.createGain();
		pulse.connect(context.destination);
	}
	const at = context.currentTime + after;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = type;
	oscillator.frequency.setValueAtTime(from, at);
	oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds);
	gain.gain.setValueAtTime(0.0001, at);
	gain.gain.linearRampToValueAtTime(volume, at + 0.006);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
	oscillator.connect(gain).connect(pulse);
	oscillator.start(at);
	oscillator.stop(at + seconds + 0.02);
}
/** A soft wooden tick, a little higher when time is nearly up. */
export function playTick(isFast: boolean) {
	const from = isFast ? 1175 : 880;
	playThump({ type: "sine", from, to: from * 0.8, seconds: 0.06, volume: 0.12 });
}
/** Lub-dub. High enough for a phone's speaker. */
export function playHeartbeat(strength: number) {
	const volume = 0.08 + 0.14 * strength;
	playThump({ type: "triangle", from: 150, to: 75, seconds: 0.14, volume });
	playThump({ type: "triangle", from: 120, to: 62, seconds: 0.16, volume: volume * 0.7, after: 0.2 });
}
export function stopPulse() {
	if (!pulse || !context) return;
	const old = pulse;
	pulse = undefined;
	old.gain.setTargetAtTime(0, context.currentTime, 0.008);
	setTimeout(() => old.disconnect(), 100);
}

function loadLoop(name: LoopName) {
	const loading = loops.get(name) ?? download(LOOPS[name].url, LOOP_SAMPLE_RATE);
	loops.set(name, loading);
	loading.catch(() => loops.delete(name));
	return loading;
}

async function startLoop(name: LoopName) {
	const target = context;
	const buffer = await loadLoop(name).catch(() => undefined);
	// The player may have moved on while it downloaded
	if (!buffer || !target || target !== context || loop || music?.name !== name) return;
	loop = target.createBufferSource();
	const gain = target.createGain();
	loop.buffer = buffer;
	loop.loop = true;
	gain.gain.value = LOOPS[name].volume;
	loop.connect(gain).connect(target.destination);
	loop.start();
}

function playMusic() {
	if (!context || !music || !preferences.isSoundOn()) return;
	if (music.type === "loop") {
		void startLoop(music.name);
		return;
	}
	songs ??= createSongPlayer(context);
	songs.setStrain(strain.rate, strain.isMuffled);
	songs.play(music.name);
}

function setMusic(next: Music) {
	music = next;
	if (document.hidden) return;
	if (context) playMusic();
	else {
		isOpenedByTap = false;
		openContext();
	}
}

export function playSong(name: SongName) {
	stopLoop();
	setMusic({ type: "song", name });
}
/** Speed and pitch go up together. Muffled music leaves room for the ticks and the heartbeat. */
export function setSongStrain(rate: number, isMuffled: boolean) {
	strain = { rate, isMuffled };
	songs?.setStrain(rate, isMuffled);
}
export function stopSong() {
	if (music?.type === "song") music = undefined;
	songs?.stop();
}

export function playLoop(name: LoopName) {
	stopLoop();
	stopSong();
	setMusic({ type: "loop", name });
}
export function stopLoop() {
	if (music?.type === "loop") music = undefined;
	loop?.stop();
	loop = undefined;
}
