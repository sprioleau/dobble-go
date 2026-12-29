import { getSidesProblem } from "@/game/sides";
import type { Room } from "./roomClient";

type RoomState = Pick<Room, "me" | "players" | "isTeamGame">;
export type RoomStatus = {
	/** What everyone is waiting for, and what happens next. */
	text: string;
	/** What the main button does, or undefined while there is nothing to press. */
	button?: string;
	isReady: boolean;
};

const join = (names: string[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(names);
const be = (names: string[]) => (names.length > 1 ? "are" : "is");

/**
 * Puts the state of the room into words for one player. Each screen always says who it is
 * waiting for, and what pressing the button will do.
 */
export function describeRoom(
	{ me, players, isTeamGame }: RoomState,
	wording: "battle" | "rematch" = "battle",
): RoomStatus {
	const isReady = players[me]?.isReady ?? false;
	// Whoever sits at the same screen is in on everything already
	const screen = players[me]?.screen;
	const others = players.filter((player) => player.screen !== screen && !player.hasLeft);
	const partners = players.filter((player) => player.screen === screen && !player.hasLeft);
	const here = others.filter(({ isAway }) => !isAway);
	const away = others.filter(({ isAway }) => isAway).map(({ name }) => name);
	const ready = here.filter((player) => player.isReady).map(({ name }) => name);
	const waiting = here.filter((player) => !player.isReady).map(({ name }) => name);
	const awayText = away.length > 0 ? `${join(away)} ${be(away)} away. ` : "";

	if (here.length === 0) {
		return { isReady, text: `${awayText}Share the code. You can start once a friend is here.` };
	}
	const problem = getSidesProblem([...partners, ...here], isTeamGame);
	if (problem === "same-team") {
		return { isReady, text: "Everyone is on the same team. Somebody needs to switch." };
	}
	if (problem === "uneven") {
		return { isReady, text: "Two rivals share a screen. That needs even teams, so somebody has to switch." };
	}
	if (!isReady) {
		if (waiting.length === 0) {
			return {
				isReady,
				text: `${awayText}${join(ready)} ${be(ready)} ready. The ${wording} starts when you press Start ${wording}.`,
				button: `Start ${wording}`,
			};
		}
		return {
			isReady,
			text: `${awayText}${ready.length > 0 ? `${join(ready)} ${be(ready)} ready. ` : ""}The ${wording} starts once everyone is ready.`,
			button: "I'm ready",
		};
	}
	if (waiting.length === 0) {
		return { isReady, text: `${awayText}You can start without them.`, button: `Start ${wording}` };
	}
	return {
		isReady,
		text: `${awayText}You're ready! The ${wording} starts when ${join(waiting)} ${waiting.length > 1 ? "are ready" : "presses start"}.`,
	};
}
