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

export function playEffect(name: Effect) {
	const clip = clips.get(name);
	if (!clip || !context || !preferences.isSoundOn()) return;
	const source = context.createBufferSource();
	const gain = context.createGain();
	source.buffer = clip.buffer;
	gain.gain.value = EFFECTS[name].volume;
	source.connect(gain).connect(context.destination);
	source.start(0, clip.start);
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
