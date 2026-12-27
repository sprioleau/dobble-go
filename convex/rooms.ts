import { ConvexError, v } from "convex/values";
import { findMatch, TOTAL_SYMBOLS } from "../src/game/deal";
import { applyMatch, applyMiss, createBattle, type PlayerIndex, settle } from "../src/game/rules";
import { BATTLE, type Difficulty } from "../src/game/settings";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";
import { difficultyValidator, diskValidator } from "./schema";

const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 4;
const COUNTDOWN_MS = 3_000;
/** Nobody finds a match faster than this, so anything quicker is a script. */
const MIN_MS_BETWEEN_MATCHES = 120;
const GONE_AFTER_MS = 15_000;
const ROOM_LIFETIME_MS = 24 * 60 * 60 * 1000;

type Disk = Doc<"boards">["disks"][number];

const cleanName = (name: string, fallback: string) => name.trim().slice(0, 8) || fallback;
const getRoom = (ctx: QueryCtx, code: string) =>
	ctx.db
		.query("rooms")
		.withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
		.unique();
const getBoard = (ctx: QueryCtx, room: Doc<"rooms">, player: number) =>
	ctx.db
		.query("boards")
		.withIndex("by_room", (q) => q.eq("roomId", room._id).eq("player", player))
		.unique();
const getPlayer = (room: Doc<"rooms">, token: string) => {
	const index = room.players.findIndex((player) => player.token === token);
	return index === 0 || index === 1 ? (index as PlayerIndex) : undefined;
};

/** Finds the caller's seat in the current round. Late messages from an earlier round return undefined. */
async function findSeat(ctx: MutationCtx, { code, token, round }: { code: string; token: string; round: number }) {
	const room = await getRoom(ctx, code);
	const player = room ? getPlayer(room, token) : undefined;
	if (!room || player === undefined) throw new ConvexError("You're not in this battle.");
	if (room.round !== round || !room.battle) return undefined;
	return { room, player, battle: room.battle, board: await getBoard(ctx, room, player) };
}

/** Checks a table a player dealt themselves: the right size, real symbols, and exactly one match. */
function checkDisks(disks: Disk[], difficulty: Difficulty) {
	const size = BATTLE[difficulty].symbols;
	const isValid =
		disks.length >= 2 &&
		disks.length <= 4 &&
		disks.filter(({ isReal }) => isReal).length === 2 &&
		disks.every(
			({ symbols, slots }) =>
				symbols.length === size &&
				slots.length === size &&
				symbols.every((symbol) => Number.isInteger(symbol) && symbol >= 0 && symbol < TOTAL_SYMBOLS),
		) &&
		findMatch(disks) !== undefined;
	if (!isValid) throw new ConvexError("Those disks aren't valid.");
}

const seat = { code: v.string(), token: v.string(), round: v.number() };

export const create = mutation({
	args: { token: v.string(), name: v.string(), difficulty: difficultyValidator },
	handler: async (ctx, { token, name, difficulty }) => {
		let code = "";
		do {
			code = Array.from(
				{ length: CODE_LENGTH },
				() => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)],
			).join("");
		} while (await getRoom(ctx, code));

		await ctx.db.insert("rooms", {
			code,
			difficulty,
			round: 0,
			players: [{ token, name: cleanName(name, "Player 1"), wantsRematch: false, hasLeft: false }],
			battle: null,
		});
		return { code };
	},
});

async function startRound(ctx: MutationCtx, room: Doc<"rooms">, players: Doc<"rooms">["players"]) {
	await ctx.db.patch(room._id, {
		players: players.map((player) => ({ ...player, wantsRematch: false, hasLeft: false })),
		round: room.round + 1,
		battle: createBattle(Date.now() + COUNTDOWN_MS, BATTLE[room.difficulty].quickMs),
	});
}

export const join = mutation({
	args: { code: v.string(), token: v.string(), name: v.string() },
	handler: async (ctx, { code, token, name }) => {
		const room = await getRoom(ctx, code);
		if (!room) throw new ConvexError("We couldn't find that battle. Check the code and try again.");
		if (getPlayer(room, token) !== undefined) return { code: room.code };
		if (room.players.length >= 2) throw new ConvexError("That battle already has two players.");

		await startRound(ctx, room, [
			...room.players,
			{ token, name: cleanName(name, "Player 2"), wantsRematch: false, hasLeft: false },
		]);
		return { code: room.code };
	},
});

/** Everything one player needs to draw the battle. Tokens never leave the server. */
export const get = query({
	args: { code: v.string(), token: v.string() },
	handler: async (ctx, { code, token }) => {
		const room = await getRoom(ctx, code);
		const player = room ? getPlayer(room, token) : undefined;
		if (!room || player === undefined) return null;
		return {
			code: room.code,
			difficulty: room.difficulty,
			round: room.round,
			player,
			battle: room.battle,
			players: room.players.map(({ name, wantsRematch, hasLeft }) => ({ name, wantsRematch, hasLeft })),
		};
	},
});

export const getRivalDisks = query({
	args: { code: v.string(), token: v.string() },
	handler: async (ctx, { code, token }) => {
		const room = await getRoom(ctx, code);
		const player = room ? getPlayer(room, token) : undefined;
		if (!room || player === undefined) return null;
		const board = await getBoard(ctx, room, player === 0 ? 1 : 0);
		return board && board.round === room.round ? board.disks : null;
	},
});

/** Stores the disks a player is looking at: the first deal of a round, and every re-deal. */
export const deal = mutation({
	args: { ...seat, disks: v.array(diskValidator) },
	handler: async (ctx, { disks, ...args }) => {
		const found = await findSeat(ctx, args);
		if (!found) return;
		checkDisks(disks, found.room.difficulty);

		const board = { roomId: found.room._id, player: found.player, round: args.round, disks, lastSeenAt: Date.now() };
		if (found.board) await ctx.db.patch(found.board._id, board);
		else await ctx.db.insert("boards", { ...board, lastMatchAt: 0 });
	},
});

/** The player picked `symbol` on the disks we have stored for them, and dealt `disks` next. */
export const match = mutation({
	args: { ...seat, symbol: v.number(), disks: v.array(diskValidator) },
	handler: async (ctx, { symbol, disks, ...args }) => {
		const found = await findSeat(ctx, args);
		if (!found?.board || found.board.round !== args.round) return;
		const now = Date.now();
		const { room, player, battle, board } = found;
		if (now < battle.startsAt || now - board.lastMatchAt < MIN_MS_BETWEEN_MATCHES) return;
		if (findMatch(board.disks) !== symbol) throw new ConvexError("That isn't the matching symbol.");
		checkDisks(disks, room.difficulty);

		await ctx.db.patch(board._id, { disks, lastMatchAt: now, lastSeenAt: now });
		await ctx.db.patch(room._id, { battle: applyMatch(battle, player, now).battle });
	},
});

export const miss = mutation({
	args: seat,
	handler: async (ctx, args) => {
		const found = await findSeat(ctx, args);
		if (!found || Date.now() < found.battle.startsAt) return;
		await ctx.db.patch(found.room._id, { battle: applyMiss(found.battle, found.player, Date.now()) });
	},
});

/**
 * Sent every few seconds, and when a player's screen shows the round should be over.
 * Returns the server's time so both screens can share one clock.
 */
export const checkIn = mutation({
	args: seat,
	handler: async (ctx, args) => {
		const now = Date.now();
		const found = await findSeat(ctx, args);
		if (!found) return { now };
		const { room, player, board } = found;
		if (board) await ctx.db.patch(board._id, { lastSeenAt: now });

		const settled = settle(found.battle, now);
		const rival = await getBoard(ctx, room, player === 0 ? 1 : 0);
		const lastSign = Math.max(rival?.round === room.round ? rival.lastSeenAt : 0, found.battle.startsAt);
		const isRivalGone = settled.winner === null && now - lastSign > GONE_AFTER_MS;
		if (isRivalGone) {
			await ctx.db.patch(room._id, {
				battle: { ...settled, winner: player },
				players: room.players.map((other, index) => (index === player ? other : { ...other, hasLeft: true })),
			});
		} else if (settled.winner !== found.battle.winner) {
			await ctx.db.patch(room._id, { battle: settled });
		}
		return { now };
	},
});

export const rematch = mutation({
	args: seat,
	handler: async (ctx, args) => {
		const found = await findSeat(ctx, args);
		if (!found || found.battle.winner === null) return;
		const players = found.room.players.map((player, index) =>
			index === found.player ? { ...player, wantsRematch: true, hasLeft: false } : player,
		);
		if (players.every(({ wantsRematch }) => wantsRematch)) await startRound(ctx, found.room, players);
		else await ctx.db.patch(found.room._id, { players });
	},
});

/** Leaving during a round hands the win to the rival. */
export const leave = mutation({
	args: seat,
	handler: async (ctx, args) => {
		const found = await findSeat(ctx, args);
		if (!found) return;
		const { room, player, battle } = found;
		await ctx.db.patch(room._id, {
			players: room.players.map((other, index) =>
				index === player ? { ...other, wantsRematch: false, hasLeft: true } : other,
			),
			battle: battle.winner === null ? { ...battle, winner: player === 0 ? 1 : 0 } : battle,
		});
	},
});

export const removeOld = internalMutation({
	args: {},
	handler: async (ctx) => {
		const old = await ctx.db
			.query("rooms")
			.withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - ROOM_LIFETIME_MS))
			.take(200);
		for (const room of old) {
			const boards = await ctx.db
				.query("boards")
				.withIndex("by_room", (q) => q.eq("roomId", room._id))
				.collect();
			for (const board of boards) await ctx.db.delete(board._id);
			await ctx.db.delete(room._id);
		}
	},
});
