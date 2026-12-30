// @vitest-environment edge-runtime
import { convexTest, type TestConvex } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type DiskData, dealNextDisk, dealTable } from "@/game/deal";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = {
	"../../convex/_generated/api.js": () => import("../../convex/_generated/api"),
	"../../convex/games.ts": () => import("../../convex/games"),
};

const character = { animal: "panda", look: "classic" } as const;
const NAMES = ["Ada", "Femi", "Kira", "Tobi", "Zoe"];
const getToken = (player: number) => `${NAMES[player]}-secret`;

type Server = TestConvex<typeof schema>;

async function openRoom(server: Server, count = 2) {
	const { code } = await server.mutation(api.games.create, {
		token: getToken(0),
		name: "Ada",
		character,
		difficulty: "easy",
	});
	for (let player = 1; player < count; player++) await joinRoom(server, code, player);
	return code;
}
const joinRoom = (server: Server, code: string, player: number) =>
	server.mutation(api.games.join, {
		code: code.toLowerCase(),
		token: getToken(player),
		name: NAMES[player] as string,
		character,
	});
const setReady = (server: Server, code: string, player: number, isReady = true) =>
	server.mutation(api.games.setReady, { code, token: getToken(player), isReady });
const leave = (server: Server, code: string, player: number) =>
	server.mutation(api.games.leave, { code, token: getToken(player) });
const checkIn = (server: Server, code: string, player: number) =>
	server.mutation(api.games.checkIn, { code, token: getToken(player) });

async function getRoom(server: Server, code: string, player = 0) {
	const room = await server.query(api.games.get, { code, token: getToken(player) });
	if (!room) throw new Error("No room");
	return room;
}
async function getBattle(server: Server, code: string) {
	const { battle } = await getRoom(server, code);
	if (!battle) throw new Error("No battle");
	return battle;
}
async function startBattle(server: Server, count = 2) {
	const code = await openRoom(server, count);
	for (let player = 0; player < count; player++) await setReady(server, code, player);
	return code;
}

/** Plays for one person, the way the game does. */
async function createPlayer(server: Server, code: string, player: number, round = 1) {
	const seat = { code, token: getToken(player), round };
	let { match, disks } = dealTable({ symbolsPerDisk: 5 });
	await server.mutation(api.games.deal, { ...seat, disks });
	return {
		seat,
		getDisks: () => disks,
		async match(symbol = match) {
			const kept = disks[0] as DiskData;
			const next = dealNextDisk(kept, match);
			await server.mutation(api.games.match, { ...seat, symbol, disks: [kept, next.disk] });
			match = next.match;
			disks = [kept, next.disk];
		},
	};
}

beforeEach(() => {
	vi.useFakeTimers({ now: 1_800_000_000_000 });
});
afterEach(() => {
	vi.useRealTimers();
});

describe("fighters from story mode", () => {
	const slice = { animal: "panda", look: "cool", cast: "slice" } as const;

	it("shows a friend who was chosen, even somebody that friend has not beaten", async () => {
		const server = convexTest(schema, modules);
		const { code } = await server.mutation(api.games.create, {
			token: getToken(0),
			name: "Ada",
			character: slice,
			difficulty: "easy",
		});
		await joinRoom(server, code, 1);
		const { players } = await getRoom(server, code, 1);
		expect(players[0]?.character).toEqual(slice);
		// Nobody is shown as the panda yet, so the friend can be it
		expect(players[1]?.character).toEqual(character);

		await server.mutation(api.games.choose, {
			code,
			token: getToken(1),
			character: { animal: "fox", look: "classic", cast: "king" },
		});
		expect((await getRoom(server, code)).players[1]?.character.cast).toBe("king");
		await server.mutation(api.games.choose, { code, token: getToken(1), character });
		expect((await getRoom(server, code)).players[1]?.character).toEqual(character);
	});

	it("starts the second Slice as an animal, and drops names that can't be anybody's", async () => {
		const server = convexTest(schema, modules);
		const { code } = await server.mutation(api.games.create, {
			token: getToken(0),
			name: "Ada",
			character: slice,
			difficulty: "easy",
		});
		const join = (player: number, cast: string) =>
			server.mutation(api.games.join, {
				code,
				token: getToken(player),
				name: "Femi",
				character: { ...slice, cast },
			});
		await join(1, "slice");
		await join(2, "<b>not a name</b>");
		const { players } = await getRoom(server, code);
		expect(players[1]?.character.cast).toBeUndefined();
		expect(players[2]?.character.cast).toBeUndefined();
		expect(players[1]?.character.animal).not.toBe(players[2]?.character.animal);
	});
});

describe("the waiting room", () => {
	it("starts only when everyone who joined is ready", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server);
		await setReady(server, code, 0);
		expect(await getRoom(server, code, 1)).toMatchObject({
			battle: null,
			me: 1,
			host: 0,
			players: [
				{ name: "Ada", isReady: true },
				{ name: "Femi", isReady: false },
			],
		});

		await joinRoom(server, code, 2);
		await setReady(server, code, 1);
		expect((await getRoom(server, code)).battle).toBeNull();
		await setReady(server, code, 2);
		const room = await getRoom(server, code);
		expect(room.round).toBe(1);
		expect(room.battle?.sides.map(({ team }) => team)).toEqual([0, 1, 2]);
		expect(room.players.some(({ isReady }) => isReady)).toBe(false);
	});

	it("can't start with one person, or with nobody to play against", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 1);
		await setReady(server, code, 0);
		expect((await getRoom(server, code)).battle).toBeNull();

		await joinRoom(server, code, 1);
		await joinRoom(server, code, 2);
		await server.mutation(api.games.configure, { code, token: getToken(0), isTeamGame: true });
		expect((await getRoom(server, code)).players.map(({ team }) => team)).toEqual([0, 1, 0]);
		await server.mutation(api.games.choose, { code, token: getToken(1), team: 0 });
		for (const player of [0, 1, 2]) await setReady(server, code, player);
		expect((await getRoom(server, code)).battle).toBeNull();

		await server.mutation(api.games.choose, { code, token: getToken(2), team: 1 });
		expect((await getRoom(server, code)).players.some(({ isReady }) => isReady)).toBe(false);
		for (const player of [0, 1, 2]) await setReady(server, code, player);
		expect((await getBattle(server, code)).sides.map(({ team }) => team)).toEqual([0, 0, 1]);
	});

	it("lets only the host change the settings, and passes that on when they leave", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server);
		await setReady(server, code, 0);
		await server.mutation(api.games.configure, { code, token: getToken(1), difficulty: "extreme" });
		expect(await getRoom(server, code)).toMatchObject({ difficulty: "easy", players: [{ isReady: true }, {}] });
		await server.mutation(api.games.configure, { code, token: getToken(0), difficulty: "hard" });
		expect(await getRoom(server, code)).toMatchObject({ difficulty: "hard", players: [{ isReady: false }, {}] });

		await leave(server, code, 0);
		expect(await getRoom(server, code, 1)).toMatchObject({ me: 0, host: 0, players: [{ name: "Femi" }] });
	});

	it("turns people away when it is full, already playing, or doesn't exist", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 4);
		await expect(joinRoom(server, code, 4)).rejects.toThrow("already has 4 players");
		await expect(joinRoom(server, "ZZZZ", 1)).rejects.toThrow("couldn't find");
		const playing = await startBattle(server);
		await expect(joinRoom(server, playing, 2)).rejects.toThrow("already started");
	});

	it("doesn't wait for somebody whose screen has gone quiet", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 3);
		vi.advanceTimersByTime(20_000);
		await checkIn(server, code, 1);
		await checkIn(server, code, 0);
		expect((await getRoom(server, code)).players.map(({ isAway }) => isAway)).toEqual([false, false, true]);
		await setReady(server, code, 0);
		await setReady(server, code, 1);
		expect((await getBattle(server, code)).sides).toHaveLength(2);
	});

	it("never shows anybody a token, or a room they aren't in", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		expect(JSON.stringify(await getRoom(server, code))).not.toMatch(/token|secret/);
		expect(await server.query(api.games.get, { code, token: "stranger" })).toBeNull();
		expect(await server.query(api.games.getDisks, { code, token: "stranger", player: 0 })).toBeNull();
	});
});

describe("two people at one screen", () => {
	const addPartner = (server: Server, code: string, player: number) =>
		server.mutation(api.games.addPartner, { code, token: getToken(player), name: "", character });
	const getSides = async (server: Server, code: string) =>
		(await getBattle(server, code)).sides.map(({ team, screen }) => [team, screen]);

	it("starts them as teammates, and waits for another screen", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 1);
		await addPartner(server, code, 0);
		await addPartner(server, code, 0);
		const room = await getRoom(server, code);
		expect(room).toMatchObject({
			isTeamGame: true,
			players: [
				{ team: 0, screen: 0 },
				{ team: 0, screen: 0, name: "Ada 2" },
			],
		});
		expect(JSON.stringify(room)).not.toMatch(/token|secret/);
		await setReady(server, code, 0);
		expect((await getRoom(server, code)).battle).toBeNull();

		await joinRoom(server, code, 1);
		await setReady(server, code, 0);
		await setReady(server, code, 1);
		expect(await getSides(server, code)).toEqual([
			[0, 0],
			[0, 0],
			[1, undefined],
		]);
	});

	it("plays two screens of two, and four people at most", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 2);
		await addPartner(server, code, 0);
		await addPartner(server, code, 1);
		await expect(joinRoom(server, code, 2)).rejects.toThrow("already has 4 players");
		await setReady(server, code, 1);
		await setReady(server, code, 0);
		expect(await getSides(server, code)).toEqual([
			[0, 0],
			[1, 1],
			[0, 0],
			[1, 1],
		]);
	});

	it("never deals a fight that can't be fair", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 2);
		await addPartner(server, code, 0);
		await server.mutation(api.games.configure, { code, token: getToken(0), isTeamGame: false });
		expect((await getRoom(server, code)).isTeamGame).toBe(true);
		const move = (by: number, player: number, team: number) =>
			server.mutation(api.games.switchTeam, { code, token: getToken(by), player, team });
		// Rivals at one screen, against somebody with a screen of their own
		await move(0, 2, 1);
		for (const player of [0, 1]) await setReady(server, code, player);
		expect((await getRoom(server, code)).battle).toBeNull();
		// Only the host can move people at other screens
		await move(1, 0, 1);
		expect((await getRoom(server, code)).players[0]?.team).toBe(0);
		await joinRoom(server, code, 2);
		await move(0, 3, 0);
		for (const player of [0, 1, 2]) await setReady(server, code, player);
		expect(await getSides(server, code)).toEqual([
			[0, 0],
			[1, undefined],
			[1, 0],
			[0, undefined],
		]);
	});

	it("scores both of them on the same two disks", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 2);
		await addPartner(server, code, 0);
		for (const player of [0, 1]) await setReady(server, code, player);
		vi.advanceTimersByTime(4_000);
		const [first, second] = [dealTable({ symbolsPerDisk: 5 }), dealTable({ symbolsPerDisk: 5 })];
		const place = { code, token: getToken(0), round: 1 };
		for (const seat of [0, 1]) {
			await server.mutation(api.games.deal, { ...place, seat, disks: first.disks });
			await server.mutation(api.games.match, { ...place, seat, symbol: first.match, disks: second.disks });
		}
		expect((await getBattle(server, code)).sides.map(({ score }) => score)).toEqual([1, 0, 1]);
	});

	it("leaves, goes quiet and comes back as one", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 2);
		await addPartner(server, code, 0);
		for (const player of [0, 1]) await setReady(server, code, player);
		vi.advanceTimersByTime(10_000);
		await checkIn(server, code, 0);
		vi.advanceTimersByTime(4_000);
		await checkIn(server, code, 1);
		expect((await getRoom(server, code)).players.some(({ isAway }) => isAway)).toBe(false);
		await leave(server, code, 0);
		expect(await getRoom(server, code, 1)).toMatchObject({
			host: 1,
			battle: { winner: 1 },
			players: [{ hasLeft: true }, { hasLeft: false }, { hasLeft: true }],
		});
		await joinRoom(server, code, 0);
		expect((await getRoom(server, code)).players.every(({ hasLeft }) => !hasLeft)).toBe(true);
	});

	it("never fits more than four people when a screen comes back", async () => {
		const server = convexTest(schema, modules);
		const code = await openRoom(server, 2);
		await addPartner(server, code, 0);
		for (const player of [0, 1]) await setReady(server, code, player);
		await leave(server, code, 0);
		await joinRoom(server, code, 2);
		await joinRoom(server, code, 3);
		// One of the two still fits
		await joinRoom(server, code, 0);
		const isHere = (await getRoom(server, code)).players.map(({ name, hasLeft }) => [name, !hasLeft]);
		expect(isHere.filter(([, isIn]) => isIn)).toHaveLength(4);
		expect(isHere).toContainEqual(["Ada 2", false]);
		await leave(server, code, 0);
		await joinRoom(server, code, 4);
		await expect(joinRoom(server, code, 0)).rejects.toThrow("already has 4 players");
	});

	it("keeps going after a match that came too fast to count", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const player = await createPlayer(server, code, 0);
		vi.advanceTimersByTime(4_000);
		await player.match();
		vi.advanceTimersByTime(50);
		await player.match();
		vi.advanceTimersByTime(500);
		await player.match();
		expect((await getBattle(server, code)).sides[0]?.score).toBe(2);
	});
});

describe("online battles", () => {
	it("scores matches, launches attacks and shows the others' disks", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const player = await createPlayer(server, code, 0);
		vi.advanceTimersByTime(3_500);
		for (let turn = 0; turn < 3; turn++) {
			vi.advanceTimersByTime(500);
			await player.match();
		}
		const { sides } = await getBattle(server, code);
		expect(sides[0]?.score).toBe(3);
		expect(sides[1]?.attacks).toHaveLength(1);
		expect(await server.query(api.games.getDisks, { code, token: getToken(1), player: 0 })).toEqual(player.getDisks());
	});

	it("refuses wrong symbols, made-up disks, and moves before the start", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const player = await createPlayer(server, code, 0);
		await player.match();
		expect((await getBattle(server, code)).sides[0]?.score).toBe(0);

		vi.advanceTimersByTime(4_000);
		const fresh = await createPlayer(server, code, 0);
		await expect(fresh.match(-1)).rejects.toThrow("isn't the matching symbol");
		const { disks } = dealTable({ symbolsPerDisk: 4 });
		await expect(server.mutation(api.games.deal, { ...player.seat, disks })).rejects.toThrow("aren't valid");
	});

	it("accepts bigger and smaller disks only while a power-up changes them", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		const [ada, femi] = [await createPlayer(server, code, 0), await createPlayer(server, code, 1)];
		const deal = ({ seat }: typeof ada, symbolsPerDisk: number) =>
			server.mutation(api.games.deal, { ...seat, disks: dealTable({ symbolsPerDisk }).disks });
		vi.advanceTimersByTime(4_000);
		await expect(deal(femi, 6)).rejects.toThrow("aren't valid");

		for (let match = 0; match < 3; match++) {
			// The last attack on the list is Pile on
			if (match === 2) vi.spyOn(Math, "random").mockReturnValue(0.99);
			await ada.match();
			vi.advanceTimersByTime(500);
		}
		vi.restoreAllMocks();
		expect((await getBattle(server, code)).sides[1]?.attacks[0]?.kind).toBe("crowd");
		vi.advanceTimersByTime(1_500);
		await deal(femi, 6);
		await deal(ada, 4);
		await expect(deal(femi, 7)).rejects.toThrow("aren't valid");
		await expect(deal(ada, 3)).rejects.toThrow("aren't valid");
	});

	it("plays on when one of three leaves, and ends when one is left", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server, 3);
		await leave(server, code, 1);
		expect(await getBattle(server, code)).toMatchObject({ winner: null, sides: [{}, { isOut: true }, {}] });
		await leave(server, code, 2);
		expect((await getBattle(server, code)).winner).toBe(0);
	});

	it("plays another round with whoever is still there, and ignores moves from the last one", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server, 3);
		await leave(server, code, 0);
		await leave(server, code, 1);
		await joinRoom(server, code, 1);
		await setReady(server, code, 1);
		expect((await getRoom(server, code, 1)).round).toBe(1);
		await setReady(server, code, 2);
		const next = await getRoom(server, code, 1);
		expect(next).toMatchObject({ round: 2, me: 0, players: [{ name: "Femi" }, { name: "Kira" }] });

		vi.advanceTimersByTime(4_000);
		await server.mutation(api.games.miss, { code, token: getToken(1), round: 1 });
		expect((await getRoom(server, code, 1)).battle?.sides[0]?.wrong).toBe(0);
	});

	it("gives the win to whoever is still there", async () => {
		const server = convexTest(schema, modules);
		const code = await startBattle(server);
		vi.advanceTimersByTime(10_000);
		await checkIn(server, code, 0);
		expect((await getBattle(server, code)).winner).toBeNull();
		vi.advanceTimersByTime(12_000);
		await checkIn(server, code, 0);
		expect((await getBattle(server, code)).winner).toBe(0);
	});

	it("removes day-old games", async () => {
		const server = convexTest(schema, modules);
		await startBattle(server);
		vi.advanceTimersByTime(25 * 60 * 60 * 1000);
		await server.mutation(internal.games.removeOld, {});
		expect(await server.run((ctx) => ctx.db.query("games").collect())).toEqual([]);
	});
});
