/** What story mode remembers on this device. */
import { canPlay, HEROES, type HeroId, OUTFITS } from "./heroes";
import { isBoss, LEVELS, type Power, type Speed } from "./rules";

export type MapName = "roadtrip" | "skyway";
export type Save = {
	stars: number[];
	speed: Speed;
	squad: Power[];
	losses: Record<number, number>;
	/** Worlds whose boss has stepped out of the shadows. */
	met: number[];
	/** Every level can be played, for looking around. */
	open: boolean;
	/** Where Slice stood on the map last time. */
	stop: number;
	map: MapName;
	/** Who the player is. */
	hero: HeroId;
	/** What each hero wears. Nothing here means their own look. */
	outfits: Partial<Record<HeroId, number>>;
};

export const KEY = "dobble-go-story:2";
/** The first version of story mode had the same sixteen levels, so its progress still counts. */
export const OLD_KEY = "dobble-go-story:1";

const SPEEDS: Speed[] = ["easy", "medium", "hard"];
const POWERS: Power[] = ["clear", "clue", "night", "decree", "spin", "blink", "swap", "spotlight", "jitter"];
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isCount = (value: unknown, most: number): value is number =>
	Number.isInteger(value) && Number(value) >= 0 && Number(value) <= most;

/** Takes what makes sense from saved text and leaves out the rest, so no old or broken save can stop the game. */
export function parseSave(text: string | null, levels: number): Save {
	let data: Record<string, unknown> = {};
	try {
		const parsed: unknown = JSON.parse(text ?? "{}");
		if (isObject(parsed)) data = parsed;
	} catch {
		/* not ours, so start fresh */
	}
	const stars = Array.isArray(data.stars) ? data.stars : [];
	const count = Math.min(levels, stars.length);
	const squad = Array.isArray(data.squad) ? POWERS.filter((power) => (data.squad as unknown[]).includes(power)) : [];
	const losses = isObject(data.losses) ? Object.entries(data.losses) : [];
	const saved = Array.from({ length: count }, (_, index) => (isCount(stars[index], 3) ? (stars[index] as number) : 0));
	const next = saved.findIndex((stars) => !stars);
	const isBeaten = (world: number) =>
		LEVELS.every((level, index) => level.world !== world || !isBoss(level) || Boolean(saved[index]));
	const open = data.open === true;
	// Somebody who can't be chosen on this device yet is not the hero either
	const hero = HEROES.find(({ id }) => id === data.hero && (open || canPlay(id, isBeaten)))?.id ?? "slice";
	const outfits = isObject(data.outfits) ? data.outfits : {};
	return {
		stars: saved,
		speed: SPEEDS.find((speed) => speed === data.speed) ?? "easy",
		squad: squad.length ? squad : ["clear"],
		losses: Object.fromEntries(
			losses.filter(([level, lost]) => Number(level) < levels && isCount(lost, 1e6)),
		) as Record<number, number>,
		met: Array.isArray(data.met) ? data.met.filter((world) => isCount(world, 5)) : [],
		open,
		// An older save has no place on the map, so Slice starts where the player left off
		stop: isCount(data.stop, levels) ? data.stop : next < 0 ? count : next,
		map: data.map === "skyway" ? "skyway" : "roadtrip",
		hero,
		outfits: Object.fromEntries(
			HEROES.flatMap(({ id }) => (isCount(outfits[id], OUTFITS - 1) && outfits[id] ? [[id, outfits[id]]] : [])),
		),
	};
}

export function readSave(levels: number) {
	try {
		return parseSave(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY), levels);
	} catch {
		// Storage is blocked, so start fresh
		return parseSave(null, levels);
	}
}

export function writeSave(save: Save) {
	try {
		localStorage.setItem(KEY, JSON.stringify(save));
	} catch {
		/* lasts until the page closes */
	}
}
