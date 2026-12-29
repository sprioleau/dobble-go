import { ConvexClient } from "convex/browser";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { Character } from "@/game/characters";
import type { DiskData } from "@/game/deal";
import { preferences } from "@/game/preferences";
import type { Difficulty } from "@/game/settings";
import { api } from "../../convex/_generated/api";

/** Online battles need a Convex deployment. Without one, the rest of the game works as usual. */
export const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL;

export type Room = NonNullable<FunctionReturnType<typeof api.games.get>>;
/** `seat` is 1 for the second person at this screen. */
export type Seat = { code: string; round: number; seat?: number };

let client: ConvexClient | undefined;
function getClient() {
	if (!CONVEX_URL) throw new Error("NEXT_PUBLIC_CONVEX_URL is not set");
	client ??= new ConvexClient(CONVEX_URL);
	return client;
}
const getToken = () => preferences.getPlayerToken();

const getPerson = (code: string) => ({ code, token: getToken() });
const getSeated = ({ code, seat, round }: Seat) => ({ ...getPerson(code), ...(seat ? { seat } : {}), round });

export const roomClient = {
	create: (name: string, character: Character, difficulty: Difficulty) =>
		getClient().mutation(api.games.create, { token: getToken(), name, character, difficulty }),
	join: (code: string, name: string, character: Character) =>
		getClient().mutation(api.games.join, { ...getPerson(code), name, character }),
	watchRoom: (code: string, onChange: (room: Room | null) => void) =>
		getClient().onUpdate(api.games.get, getPerson(code), onChange),
	configure: (code: string, settings: { difficulty?: Difficulty; isTeamGame?: boolean }) =>
		getClient().mutation(api.games.configure, { ...getPerson(code), ...settings }),
	choose: (code: string, choice: { character?: Character; seat?: number }) =>
		getClient().mutation(api.games.choose, { ...getPerson(code), ...choice }),
	switchTeam: (code: string, player: number, team: number) =>
		getClient().mutation(api.games.switchTeam, { ...getPerson(code), player, team }),
	addPartner: (code: string, name: string, character: Character) =>
		getClient().mutation(api.games.addPartner, { ...getPerson(code), name, character }),
	removePartner: (code: string) => getClient().mutation(api.games.removePartner, getPerson(code)),
	setReady: (code: string, isReady: boolean) =>
		getClient().mutation(api.games.setReady, { ...getPerson(code), isReady }),
	checkIn: (code: string) => getClient().mutation(api.games.checkIn, getPerson(code)),
	leave: (code: string) => getClient().mutation(api.games.leave, getPerson(code)),

	watchDisks: (code: string, player: number, onChange: (disks: DiskData[] | null) => void) =>
		getClient().onUpdate(api.games.getDisks, { ...getPerson(code), player }, onChange),
	deal: async (seat: Seat, disks: DiskData[]) => {
		await getClient().mutation(api.games.deal, { ...getSeated(seat), disks });
	},
	match: async (seat: Seat, symbol: number, disks: DiskData[]) => {
		await getClient().mutation(api.games.match, { ...getSeated(seat), symbol, disks });
	},
	miss: async (seat: Seat) => {
		await getClient().mutation(api.games.miss, getSeated(seat));
	},
};

/** The message our own functions sent, or a general one for anything unexpected. */
export const getErrorMessage = (error: unknown) =>
	error instanceof ConvexError && typeof error.data === "string"
		? error.data
		: "We couldn't reach the game server. Please try again.";
