import type { Moment } from "@/game/tension";
import type { Goal, Round } from "./rules";

/** Holding the spark is scored in seconds, so the last few count as match point. */
const SPARK_SECONDS = 4;

/** What the music needs to know about a level. Goals that are not a race go by their clock, or by the time played. */
export function getMoment({ state, limit }: Pick<Round, "state" | "limit">, goal: Goal): Moment {
	const { mine, theirs, used, push, time, elapsed } = state;
	const moment: Moment = {
		elapsed,
		isFrozen: state.freeze > 0 || state.night > 0,
		...(limit ? { clock: { left: time, limit } } : {}),
	};
	if (goal.type === "boss") return { ...moment, isBoss: true, danger: -push / goal.lead };
	if (goal.type === "race") return { ...moment, isMatchPoint: Math.max(mine, theirs) >= goal.to - 1 };
	if (goal.type === "powers") return { ...moment, isMatchPoint: used >= goal.to - 1 || theirs >= goal.rivalTo - 1 };
	if (goal.type === "spark") return { ...moment, isMatchPoint: Math.max(mine, theirs) >= goal.to - SPARK_SECONDS };
	return moment;
}
