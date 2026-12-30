/** Recorded music, one tune at a time, through the game's own Web Audio context. Tunes cross over, loop without a gap and carry on where they were. */
import { onContext } from "@/game/audio";
import { preferences } from "@/game/preferences";
import { createMuffle } from "@/game/songs";
import { getRate, getTravel, RAMP_SECONDS } from "@/game/tension";
import CREDITS from "./credits.json";
import VERSIONS from "./music-versions.json";

export type Tune =
	| "map"
	| "rink"
	| "camp"
	| "noodle"
	| "orchard"
	| "studio"
	| "light"
	| "burger"
	| "trick"
	| "power"
	| "castle"
	| "rink-boss"
	| "castle-arrive"
	| "ending";
const FADE = 0.7,
	VOLUME = 0.36;
/** Decoded music is large (about 25 MB a tune), so only the last few stay in memory. */
const KEEP = 3;
type Loaded = { buffer: AudioBuffer; from: number; to: number };
const kept = new Map<Tune, Promise<Loaded>>();
const places = new Map<Tune, number>();
const played: string[] = [];

let context: AudioContext | undefined;
let wanted: Tune | undefined,
	isHeld = false;
let now:
	| {
			tune: Tune;
			source: AudioBufferSourceNode;
			gain: GainNode;
			muffle: ReturnType<typeof createMuffle>;
			/** Where in the tune it was at this moment, and the rate it had then and is on its way to. */
			at: number;
			from: number;
			rates: [number, number];
			loaded: Loaded;
	  }
	| undefined;
/** How tense the match is. */
let strain = { rate: 1, isMuffled: false };

/** The version is made from what is in the file, so browsers can keep it for good. */
export const getUrl = (path: string, type: "ogg" | "mp3") =>
	`/music/${path}.${type}?v=${VERSIONS[`${path}.${type}` as keyof typeof VERSIONS]}`;

/** An offline context decodes before the first tap. Ogg loops exactly; phones that can't read it get the MP3, cut to the same length. */
async function decode(path: string, channels = 2) {
	const read = async (type: "ogg" | "mp3") => {
		const response = await fetch(getUrl(path, type));
		if (!response.ok) throw new Error(`${path}.${type} ${response.status}`);
		return new OfflineAudioContext(channels, 1, 44_100).decodeAudioData(await response.arrayBuffer());
	};
	try {
		return await read("ogg");
	} catch {
		return read("mp3");
	}
}
function load(tune: Tune) {
	const loading =
		kept.get(tune) ??
		decode(tune).then((buffer) => {
			const extra = Math.max(0, buffer.duration - CREDITS[tune].seconds),
				from = extra < 0.005 ? 0 : Math.min(0.0251, extra);
			return { buffer, from, to: Math.min(buffer.duration, from + CREDITS[tune].seconds) };
		});
	kept.delete(tune);
	kept.set(tune, loading);
	loading.catch(() => {
		if (kept.get(tune) === loading) kept.delete(tune);
	});
	for (const old of kept.keys()) {
		if (kept.size <= KEEP) break;
		if (old !== tune && old !== now?.tune && old !== wanted) kept.delete(old);
	}
	return loading;
}
/** Downloads and decodes a tune that will play soon. */
export const preload = (tune: Tune) => load(tune);

const where = () => {
	if (!now || !context) return 0;
	const { from, to } = now.loaded,
		long = to - from;
	return from + ((now.from - from + getTravel(context.currentTime - now.at, ...now.rates)) % long);
};
function quiet(seconds = FADE) {
	if (!now || !context) return;
	const { gain, source, tune } = now,
		at = context.currentTime;
	places.set(tune, where());
	gain.gain.cancelScheduledValues(at);
	gain.gain.setValueAtTime(gain.gain.value, at);
	gain.gain.linearRampToValueAtTime(0, at + seconds);
	source.stop(at + seconds + 0.05);
	now = undefined;
}
async function sync() {
	const isOn = preferences.isSoundOn() && !isHeld && !document.hidden;
	if (now && (!isOn || now.tune !== wanted)) quiet(isOn ? FADE : 0.15);
	if (!context || !isOn || !wanted || now) return;
	const target = context,
		tune = wanted;
	const loaded = await load(tune).catch(() => undefined);
	// The player may have moved on while it downloaded
	if (!loaded || target !== context || wanted !== tune || now || isHeld || document.hidden || !preferences.isSoundOn())
		return;
	const source = target.createBufferSource(),
		gain = target.createGain(),
		muffle = createMuffle(target, strain.isMuffled),
		from = places.get(tune) ?? loaded.from;
	source.buffer = loaded.buffer;
	source.playbackRate.value = strain.rate;
	source.loop = true;
	source.loopStart = loaded.from;
	source.loopEnd = loaded.to;
	gain.gain.setValueAtTime(0, target.currentTime);
	gain.gain.linearRampToValueAtTime(VOLUME, target.currentTime + FADE);
	source.connect(muffle.node).connect(gain).connect(target.destination);
	source.start(0, from);
	now = {
		tune,
		source,
		gain,
		muffle,
		at: target.currentTime,
		from,
		rates: [strain.rate, strain.rate],
		loaded,
	};
	played.push(tune);
}
/** Speed and pitch go up together. Muffled music leaves room for the ticks and the heartbeat. */
export function setTuneStrain(rate: number, isMuffled: boolean) {
	strain = { rate, isMuffled };
	if (!now || !context) return;
	now.muffle.set(isMuffled);
	if (now.rates[1] === rate) return;
	const at = context.currentTime,
		current = getRate(at - now.at, ...now.rates),
		{ playbackRate } = now.source;
	now.from = where();
	now.at = at;
	now.rates = [current, rate];
	playbackRate.cancelScheduledValues(at);
	playbackRate.setValueAtTime(current, at);
	playbackRate.linearRampToValueAtTime(rate, at + RAMP_SECONDS);
}
/** A tune that comes back later starts from the top. One that was only held goes on from the same place. */
export function setTune(tune: Tune) {
	if (tune !== wanted) {
		places.delete(tune);
		wanted = tune;
	}
	isHeld = false;
	void sync();
}
export function holdTune(next: boolean) {
	isHeld = next;
	void sync();
}
export const refreshSound = () => {
	void sync();
};
/** Room for the winning sound. */
export function duck(seconds = 1.6) {
	if (!now || !context) return;
	const { gain } = now.gain,
		at = context.currentTime;
	gain.cancelScheduledValues(at);
	gain.setValueAtTime(gain.value, at);
	gain.linearRampToValueAtTime(VOLUME * 0.25, at + 0.12);
	gain.setValueAtTime(VOLUME * 0.25, at + seconds);
	gain.linearRampToValueAtTime(VOLUME, at + seconds + 0.8);
}
/** Listens for the game's audio context. The function it returns stops the music for good. */
export function startMusic() {
	onContext((next) => {
		if (!next) {
			if (now) places.set(now.tune, where());
			now = undefined;
			context = undefined;
			return;
		}
		context = next;
		void sync();
	});
	return () => {
		quiet(0.3);
		onContext(undefined);
		wanted = undefined;
		context = undefined;
		isHeld = false;
		kept.clear();
		places.clear();
	};
}

const starts = new Map<string, AudioBuffer>();
const STARTS = ["level-start-a", "boss-start-a"];
/** The two short sounds that open a level. */
export const loadStarts = () =>
	Promise.all(STARTS.filter((name) => !starts.has(name)).map(async (name) => starts.set(name, await decode(name, 1))));
export function playStart(isBossLevel: boolean) {
	const name = isBossLevel ? "boss-start-a" : "level-start-a",
		buffer = starts.get(name);
	if (!buffer || !context || !preferences.isSoundOn()) return;
	const source = context.createBufferSource(),
		gain = context.createGain();
	source.buffer = buffer;
	gain.gain.value = 0.6;
	source.connect(gain).connect(context.destination);
	source.start();
	played.push(name);
}
/** For the tests. */
export const music = {
	played,
	get now() {
		return now?.tune;
	},
	get wanted() {
		return isHeld || !preferences.isSoundOn() ? undefined : wanted;
	},
	get place() {
		return where();
	},
	get rate() {
		return now && context ? getRate(context.currentTime - now.at, ...now.rates) : strain.rate;
	},
	get isMuffled() {
		return strain.isMuffled;
	},
	get kept() {
		return [...kept.keys()];
	},
	get context() {
		return context?.state;
	},
};
