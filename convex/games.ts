import { ConvexError, v } from "convex/values";
import { ANIMALS, isCastName, isSamePerson } from "../src/game/characters";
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
import { getSidesProblem } from "../src/game/sides";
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
/** Two people can sit at one screen, and share its token. Seat 0 is whoever opened the room on it. */
const getSeat = ({ seat }: Player) => seat ?? 0;
const findSeat = (players: Player[], token: string, seat = 0) =>
	players.findIndex((player) => player.token === token && getSeat(player) === seat);
/** The screen each player is at, as a number that is safe to show to everybody. */
const getScreens = (players: Player[]) => {
	const tokens = [...new Set(players.map(({ token }) => token))];
	return players.map(({ token }) => tokens.indexOf(token));
};
const isSharing = (players: Player[]) => players.some((player) => !player.hasLeft && getSeat(player) > 0);
const isBattling = ({ battle }: Game) => battle !== null && battle.winner === null;
/** Whoever has been in the room longest picks the settings. */
const getHost = (players: Player[]) => players.findIndex(({ hasLeft }) => !hasLeft);

async function findPlayer(ctx: QueryCtx, { code, token, seat }: { code: string; token: string; seat?: number }) {
	const game = await getGame(ctx, code);
	const player = game ? findSeat(game.players, token, seat) : -1;
	if (!game || player < 0) throw new ConvexError("You're not in this battle.");
	return { game, player, now: Date.now() };
}

/** Finds the caller's side in the current round. Late messages from an earlier round return undefined. */
async function findSide(
	ctx: MutationCtx,
	{ round, ...args }: { code: string; token: string; seat?: number; round: number },
) {
	const { game, player, now } = await findPlayer(ctx, args);
	if (game.round !== round || !game.battle || player >= game.battle.sides.length) return undefined;
	return { game, player, now, battle: game.battle, table: await getTable(ctx, game, player) };
}

const updatePlayer = (players: Player[], player: number, changes: Partial<Player>) =>
	players.map((each, index) => (index === player ? { ...each, ...changes } : each));
/** Changes everybody at one screen. */
const updateScreen = (players: Player[], token: string, changes: Partial<Player>) =>
	players.map((each) => (each.token === token ? { ...each, ...changes } : each));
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
const seated = { ...person, seat: v.optional(v.number()) };
const seat = { ...seated, round: v.number() };

async function see(ctx: MutationCtx, game: Game, token: string, now: number) {
	const presence = await ctx.db
		.query("presences")
		.withIndex("by_game", (q) => q.eq("gameId", game._id).eq("token", token))
		.unique();
	if (presence) await ctx.db.patch(presence._id, { lastSeenAt: now });
	else await ctx.db.insert("presences", { gameId: game._id, token, lastSeenAt: now });
}

/** Leaves out a name that can't be anybody's. What a player looks like changes nothing in the game. */
const cleanCharacter = ({ animal, look, cast }: Player["character"]): Player["character"] =>
	isCastName(cast) ? { animal, look, cast } : { animal, look };

const createPlayer = (token: string, name: string, character: Player["character"], others: Player[]): Player => {
	const onTeam = (team: number) => others.filter((player) => !player.hasLeft && player.team === team).length;
	// Everyone starts out as a different animal. They can still switch to the same one
	const isTaken = (character: Player["character"]) =>
		others.some((player) => !player.hasLeft && isSamePerson(player.character, character));
	const wanted = cleanCharacter(character),
		{ look } = wanted;
	return {
		token,
		name: cleanName(name, `Player ${others.length + 1}`),
		character: isTaken(wanted)
			? { animal: ANIMALS.find((animal) => !isTaken({ animal, look })) ?? wanted.animal, look }
			: wanted,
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
		const player = findSeat(game.players, token);
		if (player >= 0) {
			const others = game.players.filter((each) => !each.hasLeft && each.token !== token).length;
			const free = MAX_PLAYERS - others;
			if (free < 1) throw new ConvexError(`That battle already has ${MAX_PLAYERS} players.`);
			// Their partner comes back too, if there is still room for both
			const isBack = (each: Player) => each.token === token && (free > 1 || getSeat(each) === 0);
			await ctx.db.patch(game._id, {
				players: game.players.map((each, index) => ({
					...each,
					...(isBack(each) ? { isAway: false, hasLeft: false } : {}),
					...(index === player
						? { name: cleanName(name, `Player ${player + 1}`), character: cleanCharacter(character) }
						: {}),
				})),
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

/** A second person sits down at the caller's screen. They start out as teammates. */
export const addPartner = mutation({
	args: { ...person, name: v.string(), character: characterValidator },
	handler: async (ctx, { name, character, ...args }) => {
		const { game, player } = await findPlayer(ctx, args);
		if (isBattling(game)) return;
		const known = findSeat(game.players, args.token, 1);
		if (known >= 0 && !game.players[known]?.hasLeft) return;
		if (game.players.filter(({ hasLeft }) => !hasLeft).length >= MAX_PLAYERS) {
			throw new ConvexError(`This battle already has ${MAX_PLAYERS} players.`);
		}
		const main = game.players[player] as Player;
		const partner: Player = {
			...createPlayer(args.token, name, character, game.players),
			name: cleanName(name, `${main.name.slice(0, 6)} 2`),
			seat: 1,
			team: main.team,
		};
		const players =
			known >= 0 ? game.players.map((each, index) => (index === known ? partner : each)) : [...game.players, partner];
		await ctx.db.patch(game._id, { players: clearReady(players), isTeamGame: true });
	},
});

export const removePartner = mutation({
	args: person,
	handler: async (ctx, args) => {
		const { game } = await findPlayer(ctx, args);
		const partner = findSeat(game.players, args.token, 1);
		if (isBattling(game) || partner < 0) return;
		await ctx.db.patch(game._id, {
			players: clearReady(
				game.battle === null
					? game.players.filter((_, index) => index !== partner)
					: updatePlayer(game.players, partner, { hasLeft: true }),
			),
		});
	},
});

/** Puts a player on the other team. The host can move everybody, and the rest only whoever is at their own screen. */
export const switchTeam = mutation({
	args: { ...person, player: v.number(), team: v.number() },
	handler: async (ctx, { player: target, team, ...args }) => {
		const { game, player } = await findPlayer(ctx, args);
		const isMine = game.players[target]?.token === args.token;
		if (isBattling(game) || !(isMine || player === getHost(game.players)) || (team !== 0 && team !== 1)) return;
		await ctx.db.patch(game._id, { players: clearReady(updatePlayer(game.players, target, { team })) });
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
			// Everyone for themselves isn't fair on two people who share one pair of disks
			isTeamGame: isSharing(game.players) || (isTeamGame ?? game.isTeamGame),
			players: clearReady(game.players),
		});
	},
});

export const choose = mutation({
	args: { ...seated, character: v.optional(characterValidator), team: v.optional(v.number()) },
	handler: async (ctx, { character, team, ...args }) => {
		const { game, player } = await findPlayer(ctx, args);
		if (isBattling(game)) return;
		const players = character
			? updatePlayer(game.players, player, { character: cleanCharacter(character) })
			: game.players;
		await ctx.db.patch(game._id, {
			// Changing sides changes the battle for everyone, so everyone gets ready again
			players: team === 0 || team === 1 ? clearReady(updatePlayer(players, player, { team })) : players,
		});
	},
});

/** One tap makes a whole screen ready. The round starts the moment the last screen is. */
export const setReady = mutation({
	args: { ...person, isReady: v.boolean() },
	handler: async (ctx, { isReady, ...args }) => {
		const { game, player, now } = await findPlayer(ctx, args);
		if (isBattling(game)) return;
		const { token } = game.players[player] as Player;
		const players = game.players.map((each) => {
			if (each.token !== token) return each;
			// A partner who got up doesn't come back with the next round
			if (getSeat(each) > 0 && each.hasLeft) return each;
			return { ...each, isReady, isAway: false, hasLeft: false };
		});
		const here = players.filter(isHere);
		const teams = here.map(({ team }, index) => (game.isTeamGame ? team : index));
		const screens = getScreens(here);
		const seats = here.map(({ team }, index) => ({ team, screen: screens[index] as number }));
		const canStart =
			here.length >= MIN_PLAYERS &&
			here.every((each) => each.isReady) &&
			getSidesProblem(seats, game.isTeamGame) === undefined;
		if (!canStart) {
			await ctx.db.patch(game._id, { players });
			return;
		}
		await ctx.db.patch(game._id, {
			players: clearReady(here),
			round: game.round + 1,
			battle: createBattle(now + COUNTDOWN_MS, BATTLE[game.difficulty].comboMs, teams, {
				// Only for screens with two people
				screens: screens.map((screen) => (screens.filter((other) => other === screen).length > 1 ? screen : undefined)),
			}),
		});
	},
});

/** Everything one player needs to draw the room and the battle. Tokens never leave the server. */
export const get = query({
	args: person,
	handler: async (ctx, { code, token }) => {
		const game = await getGame(ctx, code);
		const me = game ? findSeat(game.players, token) : -1;
		if (!game || me < 0) return null;
		const screens = getScreens(game.players);
		return {
			code: game.code,
			difficulty: game.difficulty,
			isTeamGame: game.isTeamGame,
			round: game.round,
			me,
			host: getHost(game.players),
			battle: game.battle,
			players: game.players.map(({ token: _, seat: __, ...player }, index) => ({
				...player,
				screen: screens[index] as number,
			})),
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
		if (findMatch(table.disks) !== symbol) throw new ConvexError("That isn't the matching symbol.");
		checkDisks(disks, found);
		if (now < battle.startsAt || now - table.lastMatchAt < MIN_MS_BETWEEN_MATCHES) {
			// No point for this one, but their screen has moved on, so the next one still counts
			await ctx.db.patch(table._id, { disks });
			return;
		}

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
		const { game, now } = await findPlayer(ctx, args);
		await see(ctx, game, args.token, now);
		const presences = await ctx.db
			.query("presences")
			.withIndex("by_game", (q) => q.eq("gameId", game._id))
			.collect();
		const lastSeen = new Map(presences.map(({ token, lastSeenAt }) => [token, lastSeenAt]));

		let battle = game.battle ? settle(game.battle, now) : null;
		const players = game.players.map((player, index) => {
			const isAway = player.token !== args.token && now - (lastSeen.get(player.token) ?? 0) > AWAY_AFTER_MS;
			if (isAway && battle && index < battle.sides.length) battle = applyLeave(battle, index, now);
			return isAway === player.isAway ? player : { ...player, isAway, isReady: player.isReady && !isAway };
		});

		const hasChanged =
			players.some((player, index) => player !== game.players[index]) || battle?.winner !== game.battle?.winner;
		if (hasChanged) await ctx.db.patch(game._id, { players, battle });
		return { now };
	},
});

/** Leaving during a round takes everyone at that screen out of the battle. The others play on if they still have a rival. */
export const leave = mutation({
	args: person,
	handler: async (ctx, args) => {
		const { game, now } = await findPlayer(ctx, args);
		let { battle } = game;
		for (const [player, { token }] of game.players.entries()) {
			if (token === args.token && battle && player < battle.sides.length) battle = applyLeave(battle, player, now);
		}
		await ctx.db.patch(game._id, {
			players:
				battle === null
					? game.players.filter(({ token }) => token !== args.token)
					: updateScreen(game.players, args.token, { isReady: false, hasLeft: true }),
			battle,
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
