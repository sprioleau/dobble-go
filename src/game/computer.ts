import { ATTACKS } from "./attacks";
import { between } from "./random";
import { type Battle, getActiveAttacks, getDiskSize, getSide } from "./rules";
import type { Rival } from "./settings";

const WRONG_PAUSE_SECONDS = 0.6;

/** Decides when a computer player finds a match, and when it taps the wrong symbol. */
export function createComputer({ pace, miss }: Pick<Rival, "pace" | "miss">, player: number, symbols: number) {
	let nextMoveIn = pace * between(1, 1.4);
	let lockedFor = 0;

	return {
		player,
		think(battle: Battle, now: number, seconds: number): "match" | "miss" | undefined {
			if (now < battle.startsAt || battle.winner !== null) return undefined;
			lockedFor -= seconds;
			if (lockedFor > 0) return undefined;
			const slowed = getActiveAttacks(getSide(battle, player), now).reduce(
				(slow, { kind, level }) => slow * (1 + (ATTACKS[kind].slow - 1) * (0.6 + level * 0.4)),
				1,
			);
			// Fewer symbols are quicker to search
			const ease = Math.min(1, getDiskSize(battle, player, now, symbols) / symbols);
			nextMoveIn -= seconds / (slowed * ease);
			if (nextMoveIn > 0) return undefined;
			nextMoveIn = pace * between(0.45, 1.55);
			if (Math.random() >= miss) return "match";
			lockedFor = WRONG_PAUSE_SECONDS;
			return "miss";
		},
	};
}
