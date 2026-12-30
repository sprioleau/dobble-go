import { playEffect } from "./audio";
import { Board } from "./board";
import { celebrate } from "./effects";
import { boo, cheer } from "./feedback";
import type { Game, GameView } from "./game";
import { type Difficulty, TIMED } from "./settings";

export type TimedView = GameView & { seconds: number; remaining: number; score: number; hasWon: boolean };

export const getInitialTimedView = (difficulty: Difficulty): TimedView => ({
	seconds: TIMED[difficulty].seconds,
	remaining: TIMED[difficulty].matches,
	score: 0,
	hasWon: false,
	isOver: false,
});

/** Clear the deck before the clock runs out. Every second left over is worth a point. */
export function createTimedGame(stage: HTMLElement, difficulty: Difficulty): Game<TimedView> {
	const { symbols, seconds, matches, penalty } = TIMED[difficulty];
	let timeLeft = seconds;
	let remaining = matches;
	let score = 0;
	let isOver = false;

	const board = new Board(stage, {
		symbolsPerDisk: symbols,
		onMatch(point) {
			remaining -= 1;
			score += 1;
			cheer(point, "+1");
			if (remaining > 0) return;
			score += Math.ceil(timeLeft);
			end();
			playEffect("levelUp");
			celebrate();
		},
		onMiss(point) {
			if (penalty) score = Math.max(0, score - 1);
			boo(point, penalty ? "-1" : "Nope");
		},
	});

	function end() {
		isOver = true;
		board.setStopped(true);
	}

	return {
		tick(elapsed) {
			if (isOver) return;
			board.tick(elapsed);
			timeLeft = Math.max(0, timeLeft - elapsed);
			if (timeLeft > 0) return;
			end();
			playEffect("incorrect");
		},
		getView: () => ({ seconds: Math.ceil(timeLeft), remaining, score, hasWon: remaining === 0, isOver }),
		getMoment: () => ({ elapsed: seconds - timeLeft, clock: { left: timeLeft, limit: seconds } }),
		setStopped: (isStopped) => board.setStopped(isStopped || isOver),
		destroy: () => board.destroy(),
	};
}
