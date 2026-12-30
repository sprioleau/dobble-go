/** What story mode remembers on this device. */

import type { HeroId } from "./heroes";
import { OUTFITS } from "./heroes";
import { isBoss, LEVELS, type Power, type Speed, WORLDS } from "./rules";

export type MapName = "roadtrip" | "skyway";
export type Save = {
	/** By level id, so that new levels never move anybody's stars. Only what was really won. */
	stars: Record<string, number>;
	/** The furthest level that can be played, or "end". Levels before it stay open, even ones that are newer than the player's progress. */
	reached: string;
	speed: Speed;
	squad: Power[];
	/** Losses in a row, by level id. */
	losses: Record<string, number>;
	/** The keys of worlds whose boss has stepped out of the shadows. */
	met: string[];
	/** The id of the level where the hero stood on the map last time, or "end". */
	stop: string;
	/** The hero is at the levels that were passed over, not at the furthest one. */
	catchUp?: boolean;
	map: MapName;
	/** Who the player is. */
	hero: HeroId;
	/** What each hero wears. Nothing here means their own look. */
	outfits: Partial<Record<HeroId, number>>;
};

export const KEY = "dobble-go-story:3";
/** The newest first. Both had the same sixteen levels and kept stars in their order. */
export const OLD_KEYS = ["dobble-go-story:2", "dobble-go-story:1"];
/** Those sixteen levels, by the ids they have now. */
export const OLD_LEVELS = [
	"donut-race",
	"donut-clock",
	"donut-boss",
	"flame-race",
	"flame-row",
	"flame-boss",
	"cherry-basket",
	"cherry-fake",
	"cherry-boss",
	"eye-race",
	"eye-powers",
	"eye-boss",
	"plant-spark",
	"plant-clock",
	"plant-boss",
	"king-boss",
];
const OLD_WORLDS = ["donut", "flame", "cherry", "eye", "plant", "king"];
export const END = "end";

const STARTERS: HeroId[] = ["slice", "dot", "hoot"];
const SPEEDS: Speed[] = ["easy", "medium", "hard"];
const POWERS: Power[] = ["clear", "clue", "night", "decree", ...WORLDS.slice(0, -1).map(({ power }) => power)];
const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown, most: number): value is number =>
	Number.isInteger(value) && Number(value) >= 0 && Number(value) <= most;
const getOwn = (data: unknown, key: string) => (isObject(data) && Object.hasOwn(data, key) ? data[key] : undefined);

/** Whether this world's boss has been beaten. */
export const isBeaten = ({ stars }: Pick<Save, "stars">, world: number) =>
	LEVELS.some((level) => level.world === world && isBoss(level) && Boolean(stars[level.id]));

/** Where the furthest level is in the list. It is one past the last level when everything has been played. */
export const getReached = ({ reached }: Pick<Save, "reached">) =>
	reached === END
		? LEVELS.length
		: Math.max(
				0,
				LEVELS.findIndex(({ id }) => id === reached),
			);

/** The first level that is open and was never won, because it is newer than the player's progress. */
export const getPassed = (save: Pick<Save, "reached" | "stars">) => {
	const index = LEVELS.slice(0, getReached(save)).findIndex(({ id }) => !save.stars[id]);
	return index < 0 ? undefined : index;
};

/** Remembers a win. The best result counts, and the next level opens. */
export function addWin(save: Save, index: number, stars: number) {
	const level = LEVELS[index];
	if (!level) return;
	save.stars[level.id] = Math.max(save.stars[level.id] ?? 0, stars);
	delete save.losses[level.id];
	if (index + 1 > getReached(save)) save.reached = LEVELS[index + 1]?.id ?? END;
}

/** Rewrites a save with numbers for levels as one with ids. */
function renameOld(data: Record<string, unknown>): Record<string, unknown> {
	const list = Array.isArray(data.stars) ? data.stars : [];
	const stars = Object.fromEntries(
		OLD_LEVELS.flatMap((id, index) => (isCount(list[index], 3) ? [[id, list[index]]] : [])),
	);
	const last = OLD_LEVELS.findLastIndex((id) => stars[id]);
	return {
		...data,
		stars,
		// The level they could already play stays open, and so does everything before it
		reached: last < 0 ? undefined : (OLD_LEVELS[last + 1] ?? END),
		losses: Object.fromEntries(OLD_LEVELS.map((id, index) => [id, getOwn(data.losses, String(index))])),
		met: Array.isArray(data.met) ? data.met.map((world) => OLD_WORLDS[world as number]) : [],
		stop: data.stop === OLD_LEVELS.length ? END : OLD_LEVELS[data.stop as number],
	};
}

/** Takes what makes sense from saved text and leaves out the rest, so no old or broken save can stop the game. */
export function parseSave(text: string | null): Save {
	let data: Record<string, unknown> = {};
	try {
		const parsed: unknown = JSON.parse(text ?? "{}");
		if (isObject(parsed)) data = Array.isArray(parsed.stars) ? renameOld(parsed) : parsed;
	} catch {
		/* not ours, so start fresh */
	}
	const stars = Object.fromEntries(
		LEVELS.flatMap(({ id }) => {
			const count = getOwn(data.stars, id);
			return count && isCount(count, 3) ? [[id, count]] : [];
		}),
	);
	// A level that is newer than the player's progress can be passed over, so nobody is ever sent backwards
	const reached = Math.max(
		0,
		data.reached === END ? LEVELS.length : LEVELS.findIndex(({ id }) => id === data.reached),
		LEVELS.findLastIndex(({ id }) => stars[id]) + 1,
	);
	const next = LEVELS[reached]?.id ?? END;
	const stop = data.stop === END ? LEVELS.length : LEVELS.findIndex(({ id }) => id === data.stop);

	const squad = Array.isArray(data.squad) ? POWERS.filter((power) => (data.squad as unknown[]).includes(power)) : [];
	const heroes = [
		...STARTERS,
		// Somebody who can't be chosen on this device yet is not the hero either
		...WORLDS.flatMap(({ hero }, world) => (isBeaten({ stars }, world) ? [hero as HeroId] : [])),
	];
	return {
		stars,
		reached: next,
		speed: SPEEDS.find((speed) => speed === data.speed) ?? "easy",
		squad: squad.length ? squad : ["clear"],
		losses: Object.fromEntries(
			LEVELS.flatMap(({ id }) => {
				const lost = getOwn(data.losses, id);
				return lost && isCount(lost, 1e6) ? [[id, lost]] : [];
			}),
		),
		met: WORLDS.flatMap(({ key }) => (Array.isArray(data.met) && data.met.includes(key) ? [key] : [])),
		// Never past the level that comes next
		stop: stop >= 0 && stop <= reached ? (LEVELS[stop]?.id ?? END) : next,
		...(data.catchUp === true && { catchUp: true }),
		map: data.map === "skyway" ? "skyway" : "roadtrip",
		hero: heroes.find((id) => id === data.hero) ?? "slice",
		outfits: Object.fromEntries(
			[...STARTERS, ...WORLDS.map(({ hero }) => hero)].flatMap((id) => {
				const outfit = getOwn(data.outfits, id);
				return outfit && isCount(outfit, OUTFITS - 1) ? [[id, outfit]] : [];
			}),
		),
	};
}

const isReadable = (text: string | null): text is string => {
	try {
		return isObject(JSON.parse(text ?? ""));
	} catch {
		return false;
	}
};
export function readSave(): Save {
	try {
		// When the newest save is damaged, an older one is better than nothing
		return parseSave([KEY, ...OLD_KEYS].map((key) => localStorage.getItem(key)).find(isReadable) ?? null);
	} catch {
		// Storage is blocked, so start fresh
		return parseSave(null);
	}
}

export function writeSave(save: Save) {
	try {
		localStorage.setItem(KEY, JSON.stringify(save));
	} catch {
		/* lasts until the page closes */
	}
}
