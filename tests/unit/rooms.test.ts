// @vitest-environment edge-runtime
import { convexTest, type TestConvex } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type DiskData, dealNextDisk, dealTable } from "@/game/deal";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = {
	"../../convex/_generated/api.js": () => import("../../convex/_generated/api"),
	"../../convex/rooms.ts": () => import("../../convex/rooms"),
};

const ada = { token: "ada-token", name: "Ada" };
const femi = { token: "femi-token", name: "Femi" };

type Server = TestConvex<typeof schema>;

async function startBattle(server: Server) {
	const { code } = await server.mutation(api.rooms.create, { ...ada, difficulty: "easy" });
	await server.mutation(api.rooms.join, { code: code.toLowerCase(), ...femi });
	return code;
}
const getRoom = async (server: Server, code: string, token = ada.token) => {
	const room = await server.query(api.rooms.get, { code, token });
	if (!room?.battle) throw new Error("No battle");
	return { ...room, battle: room.battle };
};

/** Plays for one person, the way the game does. */
async function createPlayer(server: Server, code: string, token: string, round = 1) {
	const seat = { code, token, round };
	let { match, disks } = dealTable({ symbolsPerDisk: 5 });
	await server.mutation(api.rooms.deal, { ...seat, disks });
	return {
		seat,
		getDisks: () => disks,
		async match(symbol = match) {
			const kept = disks[0] as DiskData;
			const next = dealNextDisk(kept, match);
			await server.mutation(api.rooms.match, { ...seat, symbol, disks: [kept, next.disk] });
			match = next.match;
			disks = [kept, next.disk];
		},
	};
}

describe("online battles", () => {
	beforeEach(() => vi.useFakeTimers({ now: 1_800_000_000_000 }));
	afterEach(() => vi.useRealTimers());

	it("starts when a second player joins, and turns away a third", async () => {
		const server = convexTest(schema, modules);
		const { code } = await server.mutation(api.rooms.create, { ...ada, difficulty: "easy" });
		expect((await server.query(api.rooms.get, { code, token: ada.token }))?.battle).toBeNull();

		await server.mutation(api.rooms.join, { code, ...femi });
		expect(await getRoom(server, code, femi.token)).toMatchObject({
			round: 1,
			player: 1,
			players: [{ name: "Ada" }, { name: "Femi" }],
		});
		await expect(server.mutation(api.rooms.join, { code, token: "third", name: "Kira" })).rejects.toThrow(
			"already has two players",
		);
		await expect(server.mutation(api.rooms.join, { code: "ZZZZ", ...femi })).rejects.toThrow("couldn't find");
	});

	it("never shows anybody a token, or a room they aren't in", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		expect(JSON.stringify(await getRoom(server, code))).not.toContain("token");
		expect(await server.query(api.rooms.get, { code, token: "stranger" })).toBeNull();
		expect(await server.query(api.rooms.getRivalDisks, { code, token: "stranger" })).toBeNull();
	});

	it("scores matches, launches attacks and shows the rival's disks", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const player = await createPlayer(server, code, ada.token);
		vi.advanceTimersByTime(3_500);
		for (let turn = 0; turn < 3; turn++) {
			vi.advanceTimersByTime(500);
			await player.match();
		}
		const { battle } = await getRoom(server, code);
		expect(battle.sides[0]?.score).toBe(3);
		expect(battle.sides[1]?.attacks).toHaveLength(1);
		expect(await server.query(api.rooms.getRivalDisks, { code, token: femi.token })).toEqual(player.getDisks());
	});

	it("refuses wrong symbols, made-up disks, and moves before the start", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const player = await createPlayer(server, code, ada.token);
		await player.match();
		expect((await getRoom(server, code)).battle.sides[0]?.score).toBe(0);

		vi.advanceTimersByTime(4_000);
		const fresh = await createPlayer(server, code, ada.token);
		await expect(fresh.match(-1)).rejects.toThrow("isn't the matching symbol");
		const { disks } = dealTable({ symbolsPerDisk: 4 });
		await expect(server.mutation(api.rooms.deal, { ...player.seat, disks })).rejects.toThrow("aren't valid");
	});

	it("starts a rematch once both players ask, and ignores moves from the last round", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		await server.mutation(api.rooms.leave, { code, token: femi.token, round: 1 });
		const over = await getRoom(server, code);
		expect(over.battle.winner).toBe(0);
		expect(over.players[1]?.hasLeft).toBe(true);

		await server.mutation(api.rooms.rematch, { code, token: ada.token, round: 1 });
		expect((await getRoom(server, code)).round).toBe(1);
		await server.mutation(api.rooms.rematch, { code, token: femi.token, round: 1 });
		const next = await getRoom(server, code);
		expect(next.round).toBe(2);
		expect(next.battle.winner).toBeNull();

		vi.advanceTimersByTime(4_000);
		await server.mutation(api.rooms.miss, { code, token: ada.token, round: 1 });
		expect((await getRoom(server, code)).battle.sides[0]?.wrong).toBe(0);
	});

	it("gives the win to whoever is still there", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		await createPlayer(server, code, ada.token);
		await createPlayer(server, code, femi.token);
		vi.advanceTimersByTime(10_000);
		await server.mutation(api.rooms.checkIn, { code, token: ada.token, round: 1 });
		expect((await getRoom(server, code)).battle.winner).toBeNull();
		vi.advanceTimersByTime(12_000);
		await server.mutation(api.rooms.checkIn, { code, token: ada.token, round: 1 });
		expect((await getRoom(server, code)).battle.winner).toBe(0);
	});
});
