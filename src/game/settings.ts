import type { Character } from "./characters";

export const DIFFICULTIES = ["easy", "medium", "hard", "extreme"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const MODES = ["timed", "battle", "unlimited"] as const;
export type Mode = (typeof MODES)[number];

export const isDifficulty = (value: unknown): value is Difficulty => DIFFICULTIES.includes(value as Difficulty);
export const isMode = (value: unknown): value is Mode => MODES.includes(value as Mode);

/** Clear the whole deck before the clock runs out. Easy and medium match the original two difficulties. */
export const TIMED: Record<Difficulty, { symbols: number; seconds: number; matches: number; penalty: boolean }> = {
	easy: { symbols: 4, seconds: 45, matches: 11, penalty: false },
	medium: { symbols: 6, seconds: 120, matches: 29, penalty: true },
	hard: { symbols: 8, seconds: 150, matches: 40, penalty: true },
	extreme: { symbols: 10, seconds: 180, matches: 50, penalty: true },
};

/**
 * Matches refill a draining clock while the stages get stranger.
 * `more` adds symbols to every stage, `drain` scales how fast the clock empties.
 */
export const UNLIMITED: Record<Difficulty, { firstStage: number; more: number; drain: number }> = {
	easy: { firstStage: 1, more: 0, drain: 0.75 },
	medium: { firstStage: 2, more: 1, drain: 1 },
	hard: { firstStage: 4, more: 2, drain: 1.15 },
	extreme: { firstStage: 6, more: 3, drain: 1.35 },
};

export type Rival = { name: string; character: Character; pace: number; miss: number };

/** `comboMs` is how long a combo waits for the next match. `pace` is each computer player's average seconds per match. */
export const BATTLE: Record<Difficulty, { symbols: number; comboMs: number; pace: number; miss: number }> = {
	easy: { symbols: 5, comboMs: 4_500, pace: 3.4, miss: 0.1 },
	medium: { symbols: 6, comboMs: 3_500, pace: 2.5, miss: 0.08 },
	hard: { symbols: 8, comboMs: 3_000, pace: 2.1, miss: 0.06 },
	extreme: { symbols: 9, comboMs: 2_800, pace: 1.5, miss: 0.04 },
};

type Fighter = { name: string; character: Character };
/** The computer players. The first is the rival when there is only one. */
const FIGHTERS: Record<Difficulty, [Fighter, Fighter, Fighter, Fighter]> = {
	easy: [
		{ name: "Sunny", character: { animal: "chick", look: "classic" } },
		{ name: "Bamboo", character: { animal: "panda", look: "classic" } },
		{ name: "Hoppy", character: { animal: "frog", look: "classic" } },
		{ name: "Stretch", character: { animal: "giraffe", look: "classic" } },
	],
	medium: [
		{ name: "Bamboo", character: { animal: "panda", look: "classic" } },
		{ name: "Sass", character: { animal: "fox", look: "classic" } },
		{ name: "Stretch", character: { animal: "giraffe", look: "cool" } },
		{ name: "Hoppy", character: { animal: "frog", look: "cool" } },
	],
	hard: [
		{ name: "Sass", character: { animal: "fox", look: "cool" } },
		{ name: "Hoppy", character: { animal: "frog", look: "battle" } },
		{ name: "Bamboo", character: { animal: "panda", look: "cool" } },
		{ name: "Blaze", character: { animal: "rooster", look: "classic" } },
	],
	extreme: [
		{ name: "Blaze", character: { animal: "rooster", look: "battle" } },
		{ name: "Bamboo", character: { animal: "panda", look: "battle" } },
		{ name: "Sass", character: { animal: "fox", look: "battle" } },
		{ name: "Stretch", character: { animal: "giraffe", look: "battle" } },
	],
};

/** Everybody on the computer's side of the table, leaving out whoever looks like the player. */
export const getComputerPlayers = (difficulty: Difficulty, count: number, me: Character): Rival[] => {
	const { pace, miss } = BATTLE[difficulty];
	return FIGHTERS[difficulty]
		.filter(({ character }) => character.animal !== me.animal)
		.slice(0, count)
		.map((fighter, index) => ({ ...fighter, pace: pace * (1 + index * 0.08), miss }));
};

/** Battles against the computer. Each number is the team of one player, and the first player is you. */
export const FORMAT_KEYS = ["duel", "three", "four", "pairs", "outnumbered"] as const;
export type Format = (typeof FORMAT_KEYS)[number];
export const isFormat = (value: unknown): value is Format => FORMAT_KEYS.includes(value as Format);
export const FORMATS: Record<Format, { name: string; text: string; teams: readonly number[] }> = {
	duel: { name: "1 v 1", text: "You against one rival", teams: [0, 1] },
	three: { name: "3 solo", text: "Everyone against everyone", teams: [0, 1, 2] },
	four: { name: "4 solo", text: "Everyone against everyone", teams: [0, 1, 2, 3] },
	pairs: { name: "2 v 2", text: "You and a teammate share points and combos", teams: [0, 0, 1, 1] },
	outnumbered: { name: "1 v 2", text: "Two against you, but your points count double", teams: [0, 1, 1] },
};
