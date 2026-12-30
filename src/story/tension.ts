import type { Moment } from "@/game/tension";
import type { Goal, Round } from "./rules";

/** Holding the spark is scored in seconds, so the last few count as match point. */
const SPARK_SECONDS = 4;

/** What the music needs to know about a level. Goals that are not a race go by their clock, or by the time played. */
export function getMoment({ state, limit }: Pick<Round, "state" | "limit">, goal: Goal): Moment {
	const { mine, theirs, used, push, time, elapsed } = state;
	const moment: Moment = {
		elapsed,
		isFrozen: state.freeze > 0 || state.night > 0 || state.card > 0,
		...(limit ? { clock: { left: time, limit } } : {}),
	};
	const isLast = (to: number, ...counts: number[]) => Math.max(...counts) >= to - 1;
	switch (goal.type) {
		case "boss":
			return { ...moment, isBoss: true, danger: -push / goal.lead };
		case "tug":
			return { ...moment, danger: -push / goal.lead };
		case "race":
		case "find":
			return { ...moment, isMatchPoint: isLast(goal.to, mine, theirs) };
		case "ghost":
			return { ...moment, isMatchPoint: state.lap === 2 && isLast(goal.to, mine, theirs) };
		case "powers":
			return { ...moment, isMatchPoint: used >= goal.to - 1 || theirs >= goal.rivalTo - 1 };
		case "spark":
			return { ...moment, isMatchPoint: Math.max(mine, theirs) >= goal.to - SPARK_SECONDS };
		case "hearts":
			return { ...moment, danger: state.wrong >= goal.hearts - 1 ? 0.5 : 0 };
		case "wave":
			return { ...moment, isMatchPoint: isLast(goal.to, mine), danger: state.missed >= goal.waves - 1 ? 0.5 : 0 };
		case "pile":
			return { ...moment, isMatchPoint: isLast(goal.to, mine), danger: state.stack / goal.most - 0.3 };
		// By the fire time is a friend, so only a low fire is tense
		case "fire":
			return { elapsed, isFrozen: moment.isFrozen, danger: 1 - state.fire * 2 };
		default:
			return moment;
	}
}
