/** How a level is going, in the card at the top. It has to be clear at a glance, so it is pictures and hardly any words. */
import { createSymbolImage } from "@/game/symbols";
import { BURST, HEART } from "./icons";
import { getProgress, type Level, type Round } from "./rules";

const dots = (done: number, total: number, kind = "") =>
	`<span class="dots ${kind}" data-many="${total > 5}">${Array.from({ length: total }, (_, n) => `<i data-on="${n < done}"></i>`).join("")}</span>`;
const two = (a: string, first: string, b: string, second: string) =>
	`<div class="two"><b>${a}</b>${first}<b>${b}</b>${second}</div>`;
const hearts = (left: number, total: number) =>
	`<span class="hearts">${Array.from({ length: total }, (_, n) => `<i data-on="${n < left}">${HEART}</i>`).join("")}</span>`;
const percent = (part: number) => `${(Math.min(1, Math.max(0, part)) * 100).toFixed(0)}%`;

/** `rival` is a short name for whoever plays against the player. */
export function drawMeter(level: Level, { state }: Pick<Round, "state">, rival: string) {
	const { goal } = level;
	const { mine, theirs } = state;
	const draw = () => {
		switch (goal.type) {
			case "race":
				return two("You", dots(mine, goal.to), rival, dots(theirs, goal.to, "red"));
			case "clock":
			case "fake":
			case "card":
				return dots(mine, goal.to);
			case "basket":
				return dots(mine, goal.to, "cherry");
			case "row":
				return dots(state.row, goal.to);
			case "powers":
				return two("Powers", dots(state.used, goal.to), rival, dots(theirs, goal.rivalTo, "red"));
			case "spark":
				return `<div class="hold" data-holder="${state.holder}"><b>You</b><span><i style="width:${percent(mine / goal.to)}"></i></span><b>${rival}</b><span class="red"><i style="width:${percent(theirs / goal.to)}"></i></span></div>`;
			case "find":
				return `<div class="want">${createSymbolImage(goal.symbol).outerHTML}${two("You", dots(mine, goal.to), rival, dots(theirs, goal.to, "red"))}</div>`;
			case "hearts":
				return dots(mine, goal.to) + hearts(goal.hearts - state.wrong, goal.hearts);
			case "wave":
				return dots(mine, goal.to) + hearts(goal.waves - state.missed, goal.waves);
			case "tug":
				// The player stands on the left, so that is the way the rope has to go
				return `<div class="rope"><b>You</b><span>${Array.from({ length: goal.lead * 2 + 1 }, () => "<i></i>").join("")}<em style="left:${percent(0.5 - state.push / goal.lead / 2)}">${BURST}</em></span><b>${rival}</b></div>`;
			case "fire":
				return `<div class="fire" data-low="${state.fire < 0.35}"><span><i style="width:${percent(state.fire)}"></i></span></div>`;
			case "pile":
				return `${dots(mine, goal.to)}<div class="pile" data-high="${state.stack >= goal.most - 1}"><b>Stack</b>${Array.from({ length: goal.most }, (_, n) => `<i data-on="${n < state.stack}"></i>`).join("")}</div>`;
			case "ghost":
				return state.lap === 1
					? `<b class="lap">First try</b>${dots(mine, goal.to)}`
					: two("You", dots(mine, goal.to), "Ghost", dots(theirs, goal.to, "red"));
			default:
				return "";
		}
	};
	return `<div role="img" aria-label="${getProgress(level, state)}">${draw()}</div>`;
}

/** What the ring shows: how much is left of `limit`, and the number in it. Undefined when nothing is timed. */
export function getRing(level: Level, { state, limit }: Pick<Round, "state" | "limit">, wave: number) {
	const { goal } = level;
	if (goal.type === "wave")
		return { left: Math.max(0, state.wave), limit: wave, isAlarm: true, label: "Seconds until the next one" };
	if (goal.type === "ghost") {
		if (state.lap === 1) return { left: Math.floor(state.lapTime), limit: 0, isAlarm: false, label: "Seconds so far" };
		const all = state.ghost.at(-1) ?? 1;
		return {
			left: Math.max(0, all - state.lapTime),
			limit: all,
			isAlarm: true,
			label: "Seconds until the ghost is done",
		};
	}
	// Time running out is good news by the fire
	return limit ? { left: state.time, limit, isAlarm: goal.type !== "fire", label: "Seconds left" } : undefined;
}
