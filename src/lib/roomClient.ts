import { ConvexClient } from "convex/browser";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { DiskData } from "@/game/deal";
import { preferences } from "@/game/preferences";
import type { Difficulty } from "@/game/settings";
import { api } from "../../convex/_generated/api";

/** Online battles need a Convex deployment. Without one, the rest of the game works as usual. */
export const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL;

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.get>>;
export type Seat = { code: string; round: number };

let client: ConvexClient | undefined;
function getClient() {
	if (!CONVEX_URL) throw new Error("NEXT_PUBLIC_CONVEX_URL is not set");
	client ??= new ConvexClient(CONVEX_URL);
	return client;
}
const getToken = () => preferences.getPlayerToken();

export const roomClient = {
	create: (name: string, difficulty: Difficulty) =>
		getClient().mutation(api.rooms.create, { token: getToken(), name, difficulty }),
	join: (code: string, name: string) => getClient().mutation(api.rooms.join, { token: getToken(), code, name }),
	watchRoom: (code: string, onChange: (room: Room | null) => void) =>
		getClient().onUpdate(api.rooms.get, { code, token: getToken() }, onChange),
	watchRivalDisks: (code: string, onChange: (disks: DiskData[] | null) => void) =>
		getClient().onUpdate(api.rooms.getRivalDisks, { code, token: getToken() }, onChange),
	deal: async (seat: Seat, disks: DiskData[]) => {
		await getClient().mutation(api.rooms.deal, { ...seat, token: getToken(), disks });
	},
	match: async (seat: Seat, symbol: number, disks: DiskData[]) => {
		await getClient().mutation(api.rooms.match, { ...seat, token: getToken(), symbol, disks });
	},
	miss: async (seat: Seat) => {
		await getClient().mutation(api.rooms.miss, { ...seat, token: getToken() });
	},
	checkIn: (seat: Seat) => getClient().mutation(api.rooms.checkIn, { ...seat, token: getToken() }),
	rematch: (seat: Seat) => getClient().mutation(api.rooms.rematch, { ...seat, token: getToken() }),
	leave: (seat: Seat) => getClient().mutation(api.rooms.leave, { ...seat, token: getToken() }),
};

/** The message our own functions sent, or a general one for anything unexpected. */
export const getErrorMessage = (error: unknown) =>
	error instanceof ConvexError && typeof error.data === "string"
		? error.data
		: "We couldn't reach the game server. Please try again.";
