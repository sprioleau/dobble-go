/** Who can play whom, for the waiting room and the server. */
type Seated = { team: number; screen: number };

export type SidesProblem = "alone" | "same-team" | "uneven";

/**
 * Two rivals at one screen race for each symbol, so each of them scores about half as often as somebody with a
 * screen of their own. That is only fair when both teams are the same size.
 */
export function getSidesProblem(players: Seated[], isTeamGame: boolean): SidesProblem | undefined {
	if (new Set(players.map(({ screen }) => screen)).size < 2) return "alone";
	if (!isTeamGame) return undefined;
	const [blue, red] = [0, 1].map((team) => players.filter((player) => player.team === team).length);
	if (!blue || !red) return "same-team";
	const hasRivalsAtOneScreen = players.some((player) =>
		players.some((other) => other.screen === player.screen && other.team !== player.team),
	);
	return hasRivalsAtOneScreen && blue !== red ? "uneven" : undefined;
}
