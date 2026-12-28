import { ConvexError, v } from "convex/values";
import { ANIMALS } from "../src/game/characters";
import { findMatch, TOTAL_SYMBOLS } from "../src/game/deal";
import {
	applyLeave,
	applyMatch,
	applyMiss,
	createBattle,
	getDiskSize,
	MAX_LEVEL,
	MAX_PLAYERS,
	MIN_PLAYERS,
	settle,
} from "../src/game/rules";
import { BATTLE } from "../src/game/settings";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";
import { characterValidator, difficultyValidator, diskValidator } from "./schema";

const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 4;
const COUNTDOWN_MS = 3_000;
/** Nobody finds a match faster than this, so anything quicker is a script. */
const MIN_MS_BETWEEN_MATCHES = 120;
const SIZE_LAG_MS = 2_500;
const AWAY_AFTER_MS = 15_000;
const GAME_LIFETIME_MS = 24 * 60 * 60 * 1000;
/** The two real disks, and the decoys of the strongest attack. */
const MAX_DISKS = 2 + MAX_LEVEL + 1;

type Game = Doc<"games">;
type Player = Game["players"][number];
type Disk = Doc<"tables">["disks"][number];

const cleanName = (name: string, fallback: string) => name.trim().slice(0, 8) || fallback;
const getGame = (ctx: QueryCtx, code: string) =>
	ctx.db
		.query("games")
		.withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
		.unique();
const getTable = (ctx: QueryCtx, game: Game, player: number) =>
	ctx.db
		.query("tables")
		.withIndex("by_game", (q) => q.eq("gameId", game._id).eq("player", player))
		.unique();

const isHere = ({ hasLeft, isAway }: Player) => !hasLeft && !isAway;
const isBattling = ({ battle }: Game) => battle !== null && battle.winner === null;
/** Whoever has been in the room longest picks the settings. */
const getHost = (players: Player[]) => players.findIndex(({ hasLeft }) => !hasLeft);

async function findPlayer(ctx: QueryCtx, { code, token }: { code: string; token: string }) {
	const game = await getGame(ctx, code);
	const player = game?.players.findIndex((each) => each.token === token) ?? -1;
	if (!game || player < 0) throw new ConvexError("You're not in this battle.");
	return { game, player, now: Date.now() };
}

/** Finds the caller's side in the current round. Late messages from an earlier round return undefined. */
async function findSide(ctx: MutationCtx, { round, ...args }: { code: string; token: string; round: number }) {
	const { game, player, now } = await findPlayer(ctx, args);
	if (game.round !== round || !game.battle || player >= game.battle.sides.length) return undefined;
	return { game, player, now, battle: game.battle, table: await getTable(ctx, game, player) };
}

const updatePlayer = (players: Player[], player: number, changes: Partial<Player>) =>
	players.map((each, index) => (index === player ? { ...each, ...changes } : each));
const clearReady = (players: Player[]) => players.map((player) => ({ ...player, isReady: false }));

/** Checks a table a player dealt themselves: the right size, real symbols, and exactly one match. */
function checkDisks(disks: Disk[], { game, player, now }: { game: Game; player: number; now: number }) {
	const usual = BATTLE[game.difficulty].symbols;
	// Power-ups change the size, and a message can be a little behind or ahead of the server
	const sizes = [-SIZE_LAG_MS, 0, SIZE_LAG_MS].map((lag) =>
		game.battle ? getDiskSize(game.battle, player, now + lag, usual) : usual,
	);
	const [smallest, largest] = [Math.min(...sizes), Math.max(...sizes)];
	const isValid =
		disks.length >= 2 &&
		disks.length <= MAX_DISKS &&
		disks.filter(({ isReal }) => isReal).length === 2 &&
		disks.every(
			({ symbols, slots }) =>
				symbols.length >= smallest &&
				symbols.length <= largest &&
				slots.length === symbols.length &&
				symbols.every((symbol) => Number.isInteger(symbol) && symbol >= 0 && symbol < TOTAL_SYMBOLS),
		) &&
		findMatch(disks) !== undefined;
	if (!isValid) throw new ConvexError("Those disks aren't valid.");
}

const person = { code: v.string(), token: v.string() };
const seat = { ...person, round: v.number() };

async function see(ctx: MutationCtx, game: Game, token: string, now: number) {
	const presence = await ctx.db
		.query("presences")
		.withIndex("by_game", (q) => q.eq("gameId", game._id).eq("token", token))
		.unique();
	if (presence) await ctx.db.patch(presence._id, { lastSeenAt: now });
	else await ctx.db.insert("presences", { gameId: game._id, token, lastSeenAt: now });
}

const createPlayer = (token: string, name: string, character: Player["character"], others: Player[]): Player => {
	const onTeam = (team: number) => others.filter((player) => !player.hasLeft && player.team === team).length;
	// Everyone starts out as a different animal. They can still switch to the same one
	const isTaken = (animal: Player["character"]["animal"]) =>
		others.some((player) => !player.hasLeft && player.character.animal === animal);
	return {
		token,
		name: cleanName(name, `Player ${others.length + 1}`),
		character: isTaken(character.animal)
			? { ...character, animal: ANIMALS.find((animal) => !isTaken(animal)) ?? character.animal }
			: character,
		team: onTeam(0) <= onTeam(1) ? 0 : 1,
		isReady: false,
		isAway: false,
		hasLeft: false,
	};
};

/* The waiting room */

export const create = mutation({
	args: { token: v.string(), name: v.string(), character: characterValidator, difficulty: difficultyValidator },
	handler: async (ctx, { token, name, character, difficulty }) => {
		let code = "";
		do {
			code = Array.from(
				{ length: CODE_LENGTH },
				() => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)],
			).join("");
		} while (await getGame(ctx, code));

		await ctx.db.insert("games", {
			code,
			difficulty,
			isTeamGame: false,
			round: 0,
			players: [createPlayer(token, name, character, [])],
			battle: null,
		});
		const game = await getGame(ctx, code);
		if (game) await see(ctx, game, token, Date.now());
		return { code };
	},
});

export const join = mutation({
	args: { ...person, name: v.string(), character: characterValidator },
	handler: async (ctx, { code, token, name, character }) => {
		const game = await getGame(ctx, code);
		if (!game) throw new ConvexError("We couldn't find that battle. Check the code and try again.");
		const player = game.players.findIndex((each) => each.token === token);
		if (player >= 0) {
			await ctx.db.patch(game._id, {
				players: updatePlayer(game.players, player, {
					name: cleanName(name, `Player ${player + 1}`),
					character,
					isAway: false,
					hasLeft: false,
				}),
			});
		} else {
			if (isBattling(game)) throw new ConvexError("That battle has already started. Try again when it's over.");
			if (game.players.filter(({ hasLeft }) => !hasLeft).length >= MAX_PLAYERS) {
				throw new ConvexError(`That battle already has ${MAX_PLAYERS} players.`);
			}
			await ctx.db.patch(game._id, {
				players: [...game.players, createPlayer(token, name, character, game.players)],
			});
		}
		await see(ctx, game, token, Date.now());
		return { code: game.code };
	},
});

/** The host changes the settings. Everyone has to agree to them again. */
export const configure = mutation({
	args: { ...person, difficulty: v.optional(difficultyValidator), isTeamGame: v.optional(v.boolean()) },
	handler: async (ctx, { difficulty, isTeamGame, ...args }) => {
		const { game, player } = await findPlayer(ctx, args);
		if (isBattling(game) || player !== getHost(game.players)) return;
		await ctx.db.patch(game._id, {
			difficulty: difficulty ?? game.difficulty,
			isTeamGame: isTeamGame ?? game.isTeamGame,
			players: clearReady(game.players),
		});
	},
});

export const choose = mutation({
	args: { ...person, character: v.optional(characterValidator), team: v.optional(v.number()) },
	handler: async (ctx, { character, team, ...args }) => {
		const { game, player } = await findPlayer(ctx, args);
		if (isBattling(game)) return;
		const players = character ? updatePlayer(game.players, player, { character }) : game.players;
		await ctx.db.patch(game._id, {
			// Changing sides changes the battle for everyone, so everyone gets ready again
			players: team === 0 || team === 1 ? clearReady(updatePlayer(players, player, { team })) : players,
		});
	},
});

/** The round starts the moment the last person here is ready. */
export const setReady = mutation({
	args: { ...person, isReady: v.boolean() },
	handler: async (ctx, { isReady, ...args }) => {
		const { game, player, now } = await findPlayer(ctx, args);
		if (isBattling(game)) return;
		const players = updatePlayer(game.players, player, { isReady, isAway: false, hasLeft: false });
		const here = players.filter(isHere);
		const teams = here.map(({ team }, index) => (game.isTeamGame ? team : index));
		const canStart = here.length >= MIN_PLAYERS && here.every((each) => each.isReady) && new Set(teams).size >= 2;
		if (!canStart) {
			await ctx.db.patch(game._id, { players });
			return;
		}
		await ctx.db.patch(game._id, {
			players: clearReady(here),
			round: game.round + 1,
			battle: createBattle(now + COUNTDOWN_MS, BATTLE[game.difficulty].comboMs, teams),
		});
	},
});

/** Everything one player needs to draw the room and the battle. Tokens never leave the server. */
export const get = query({
	args: person,
	handler: async (ctx, { code, token }) => {
		const game = await getGame(ctx, code);
		const me = game?.players.findIndex((player) => player.token === token) ?? -1;
		if (!game || me < 0) return null;
		return {
			code: game.code,
			difficulty: game.difficulty,
			isTeamGame: game.isTeamGame,
			round: game.round,
			me,
			host: getHost(game.players),
			battle: game.battle,
			players: game.players.map(({ token: _, ...player }) => player),
		};
	},
});

/* The battle */

export const getDisks = query({
	args: { ...person, player: v.number() },
	handler: async (ctx, { code, token, player }) => {
		const game = await getGame(ctx, code);
		if (!game?.players.some((each) => each.token === token)) return null;
		const table = await getTable(ctx, game, player);
		return table && table.round === game.round ? table.disks : null;
	},
});

/** Stores the disks a player is looking at: the first deal of a round, and every re-deal. */
export const deal = mutation({
	args: { ...seat, disks: v.array(diskValidator) },
	handler: async (ctx, { disks, ...args }) => {
		const found = await findSide(ctx, args);
		if (!found) return;
		checkDisks(disks, found);
		if (found.table) await ctx.db.patch(found.table._id, { round: args.round, disks });
		else {
			const { game, player } = found;
			await ctx.db.insert("tables", { gameId: game._id, player, round: args.round, disks, lastMatchAt: 0 });
		}
	},
});

/** The player picked `symbol` on the disks we have stored for them, and dealt `disks` next. */
export const match = mutation({
	args: { ...seat, symbol: v.number(), disks: v.array(diskValidator) },
	handler: async (ctx, { symbol, disks, ...args }) => {
		const found = await findSide(ctx, args);
		if (!found?.table || found.table.round !== args.round) return;
		const { game, player, battle, table, now } = found;
		if (now < battle.startsAt || now - table.lastMatchAt < MIN_MS_BETWEEN_MATCHES) return;
		if (findMatch(table.disks) !== symbol) throw new ConvexError("That isn't the matching symbol.");
		checkDisks(disks, found);

		await ctx.db.patch(table._id, { disks, lastMatchAt: now });
		await ctx.db.patch(game._id, { battle: applyMatch(battle, player, now).battle });
	},
});

export const miss = mutation({
	args: seat,
	handler: async (ctx, args) => {
		const found = await findSide(ctx, args);
		if (!found || found.now < found.battle.startsAt) return;
		await ctx.db.patch(found.game._id, { battle: applyMiss(found.battle, found.player, found.now) });
	},
});

/**
 * Sent every few seconds from the waiting room and the battle, and when a player's screen shows
 * the round should be over. Returns the server's time so every screen can share one clock.
 */
export const checkIn = mutation({
	args: person,
	handler: async (ctx, args) => {
		const { game, player: me, now } = await findPlayer(ctx, args);
		await see(ctx, game, args.token, now);
		const presences = await ctx.db
			.query("presences")
			.withIndex("by_game", (q) => q.eq("gameId", game._id))
			.collect();
		const lastSeen = new Map(presences.map(({ token, lastSeenAt }) => [token, lastSeenAt]));

		let battle = game.battle ? settle(game.battle, now) : null;
		const players = game.players.map((player, index) => {
			const isAway = index !== me && now - (lastSeen.get(player.token) ?? 0) > AWAY_AFTER_MS;
			if (isAway && battle && index < battle.sides.length) battle = applyLeave(battle, index, now);
			return isAway === player.isAway ? player : { ...player, isAway, isReady: player.isReady && !isAway };
		});

		const hasChanged =
			players.some((player, index) => player !== game.players[index]) || battle?.winner !== game.battle?.winner;
		if (hasChanged) await ctx.db.patch(game._id, { players, battle });
		return { now };
	},
});

/** Leaving during a round takes the player out of the battle. The others play on if they still have a rival. */
export const leave = mutation({
	args: person,
	handler: async (ctx, args) => {
		const { game, player, now } = await findPlayer(ctx, args);
		await ctx.db.patch(game._id, {
			players:
				game.battle === null
					? game.players.filter((_, index) => index !== player)
					: updatePlayer(game.players, player, { isReady: false, hasLeft: true }),
			battle: game.battle && player < game.battle.sides.length ? applyLeave(game.battle, player, now) : game.battle,
		});
	},
});

export const removeOld = internalMutation({
	args: {},
	handler: async (ctx) => {
		const old = await ctx.db
			.query("games")
			.withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - GAME_LIFETIME_MS))
			.take(200);
		for (const game of old) {
			for (const table of ["tables", "presences"] as const) {
				const rows = await ctx.db
					.query(table)
					.withIndex("by_game", (q) => q.eq("gameId", game._id))
					.collect();
				for (const row of rows) await ctx.db.delete(row._id);
			}
			await ctx.db.delete(game._id);
		}
		for (const table of ["rooms", "boards"] as const) {
			for (const row of await ctx.db.query(table).take(500)) await ctx.db.delete(row._id);
		}
	},
});
