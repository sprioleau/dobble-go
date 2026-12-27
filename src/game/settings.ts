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

export type Rival = { name: string; face: number; pace: number; miss: number };

/** `quickMs` is how fast three matches must be to launch an attack. `pace` is the rival's average seconds per match. */
export const BATTLE: Record<Difficulty, { symbols: number; quickMs: number; rival: Rival }> = {
	easy: { symbols: 5, quickMs: 8000, rival: { name: "Sunny", face: 16, pace: 3.4, miss: 0.1 } },
	medium: { symbols: 6, quickMs: 6000, rival: { name: "Grump", face: 14, pace: 2.5, miss: 0.08 } },
	hard: { symbols: 8, quickMs: 5000, rival: { name: "Sass", face: 3, pace: 2.1, miss: 0.06 } },
	extreme: { symbols: 9, quickMs: 5000, rival: { name: "Blaze", face: 47, pace: 1.5, miss: 0.04 } },
};
