import { ATTACK_KINDS, ATTACKS, type AttackKind, RIVAL_ATTACKS } from "./attacks";
import { playEffect } from "./audio";
import { Board } from "./board";
import { celebrate } from "./effects";
import { boo, cheer } from "./feedback";
import type { Game, GameView } from "./game";
import { preferences } from "./preferences";
import { type Random, shuffled } from "./random";
import { type Difficulty, UNLIMITED } from "./settings";

const MATCHES_PER_STAGE = 6;
const FULL_CLOCK_SECONDS = 15;
const MISS_SECONDS = 2;
const NEW_STAGE_SECONDS = 3;
/** Below this much of a full clock, it is close. */
const LOW_CLOCK = 0.7;
const MAX_SYMBOLS = 9;
const FIRST_ATTACK_STAGE = 9;
const FIRST_DOUBLE_ATTACK_STAGE = 13;

type Stage = { symbolsPerDisk: number; decoys: number; speed: number; attacks: AttackKind[]; note: string };

const OPENING_STAGES = [
	{ symbols: 4, note: "Two disks" },
	{ symbols: 5, note: "One more symbol" },
	{ symbols: 6, note: "One more symbol" },
	{ symbols: 5, decoys: 1, note: "Three disks, one is a decoy" },
	{ symbols: 6, decoys: 1, speed: 3, note: "Three disks, spinning faster" },
	{ symbols: 4, decoys: 2, note: "Four disks, two are decoys" },
	{ symbols: 6, decoys: 2, note: "Four disks, more symbols" },
	{ symbols: 8, note: "Two disks, packed full" },
];
const LATER_SHAPES = [
	{ symbols: 7, decoys: 0 },
	{ symbols: 6, decoys: 1 },
	{ symbols: 5, decoys: 2 },
];

/** After the opening stages, every stage adds one random attack, and later two. */
export function getStage(stage: number, more = 0, random: Random = Math.random): Stage {
	const opening = OPENING_STAGES[stage - 1];
	if (opening) {
		const { symbols, decoys = 0, speed = 1, note } = opening;
		return { symbolsPerDisk: Math.min(MAX_SYMBOLS, symbols + more), decoys, speed, attacks: [], note };
	}
	const { symbols, decoys } = LATER_SHAPES[stage % LATER_SHAPES.length] ?? { symbols: 7, decoys: 0 };
	const kinds = ATTACK_KINDS.filter((kind) => !RIVAL_ATTACKS.includes(kind));
	const count = stage < FIRST_DOUBLE_ATTACK_STAGE ? 1 : 2;
	const attacks = stage < FIRST_ATTACK_STAGE ? [] : shuffled(kinds, random).slice(0, count);
	return {
		symbolsPerDisk: Math.min(MAX_SYMBOLS, symbols + more),
		decoys,
		speed: 1,
		attacks,
		note: attacks.map((kind) => ATTACKS[kind].name).join(" and "),
	};
}

export type UnlimitedView = GameView & {
	stage: number;
	note: string;
	attacks: AttackKind[];
	matches: number;
	score: number;
	/** How full the clock is, from 0 to 100. */
	clock: number;
	isBest: boolean;
};

export const getInitialUnlimitedView = (difficulty: Difficulty): UnlimitedView => ({
	stage: UNLIMITED[difficulty].firstStage,
	note: getStage(UNLIMITED[difficulty].firstStage).note,
	attacks: [],
	matches: 0,
	score: 0,
	clock: 100,
	isBest: false,
	isOver: false,
});

/** No finish line: matches refill a draining clock, and every few matches the table gets stranger. */
export function createUnlimitedGame(parent: HTMLElement, difficulty: Difficulty): Game<UnlimitedView> {
	const { firstStage, more, drain } = UNLIMITED[difficulty];
	let stage = firstStage;
	let current = getStage(stage, more);
	let clock = FULL_CLOCK_SECONDS;
	let matches = 0;
	let score = 0;
	let streak = 0;
	let sinceLastMatch = 0;
	let played = 0;
	let isOver = false;
	let isBest = false;
	let board = createBoard();

	function createBoard() {
		const { symbolsPerDisk, decoys, speed, attacks } = current;
		const next: Board = new Board(parent, {
			symbolsPerDisk,
			decoys,
			speed,
			onMatch(point) {
				matches += 1;
				streak += 1;
				const speedBonus = Math.max(0, Math.round(10 - sinceLastMatch * 3));
				const points = 10 + speedBonus + Math.min(streak, 10) + current.attacks.length * 5;
				score += points;
				sinceLastMatch = 0;
				clock = Math.min(FULL_CLOCK_SECONDS, clock + Math.max(1.8, 4.2 - stage * 0.18));
				cheer(point, `+${points}`, current.attacks.length > 0 ? "bonus" : "good");
				if (matches % MATCHES_PER_STAGE === 0) enterNextStage();
			},
			onMiss(point) {
				streak = 0;
				clock -= MISS_SECONDS;
				boo(point, `-${MISS_SECONDS}s`);
			},
		});
		next.setAttacks(attacks.map((kind) => ({ kind, level: 1 })));
		return next;
	}

	function enterNextStage() {
		stage += 1;
		current = getStage(stage, more);
		clock = Math.min(FULL_CLOCK_SECONDS, clock + NEW_STAGE_SECONDS);
		board.destroy();
		board = createBoard();
		playEffect("levelUp");
	}

	return {
		tick(elapsed) {
			if (isOver) return;
			board.tick(elapsed);
			sinceLastMatch += elapsed;
			played += elapsed;
			clock -= elapsed * drain * (1 + stage * 0.03);
			if (clock > 0) return;
			isOver = true;
			board.setStopped(true);
			isBest = score > preferences.getBest(difficulty);
			playEffect(isBest ? "levelUp" : "incorrect");
			if (!isBest) return;
			preferences.setBest(difficulty, score);
			celebrate();
		},
		getView: () => ({
			stage,
			note: current.note,
			attacks: current.attacks,
			matches,
			score,
			clock: Math.max(0, Math.round((clock / FULL_CLOCK_SECONDS) * 100)),
			isBest,
			isOver,
		}),
		// Matches keep filling this clock, so the music climbs with the time played and the heartbeat follows the clock
		getMoment: () => ({ elapsed: played, danger: Math.max(0, 1 - clock / FULL_CLOCK_SECONDS / LOW_CLOCK) }),
		setStopped: (isStopped) => board.setStopped(isStopped || isOver),
		destroy: () => board.destroy(),
	};
}
