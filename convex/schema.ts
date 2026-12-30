import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const diskValidator = v.object({
	symbols: v.array(v.number()),
	slots: v.array(v.object({ x: v.number(), y: v.number(), r: v.number(), rotation: v.number() })),
	isReal: v.boolean(),
});

export const difficultyValidator = v.union(
	v.literal("easy"),
	v.literal("medium"),
	v.literal("hard"),
	v.literal("extreme"),
);

export const characterValidator = v.object({
	animal: v.union(
		v.literal("panda"),
		v.literal("fox"),
		v.literal("chick"),
		v.literal("rooster"),
		v.literal("giraffe"),
		v.literal("frog"),
	),
	look: v.union(v.literal("classic"), v.literal("battle"), v.literal("cool")),
	/** Somebody from story mode. Players without them, or with an older game, see the animal. */
	cast: v.optional(v.string()),
});

const attackKindValidator = v.union(
	v.literal("spin"),
	v.literal("jitter"),
	v.literal("wiggle"),
	v.literal("blink"),
	v.literal("decoy"),
	v.literal("shuffle"),
	v.literal("swap"),
	v.literal("spotlight"),
	v.literal("crowd"),
);

const sideValidator = v.object({
	team: v.number(),
	score: v.number(),
	wrong: v.number(),
	streak: v.number(),
	bestStreak: v.number(),
	attacksSent: v.number(),
	foughtBack: v.number(),
	grit: v.number(),
	isOut: v.boolean(),
	attacks: v.array(
		v.object({
			kind: attackKindValidator,
			level: v.number(),
			from: v.number(),
			landsAt: v.number(),
			endsAt: v.number(),
			isScored: v.boolean(),
		}),
	),
	clearUntil: v.optional(v.number()),
	screen: v.optional(v.number()),
});

export default defineSchema({
	/**
	 * One invite code. Players wait in the room until everyone is ready, battle, and come back to it
	 * for the next round. `battle.sides` follows the order `players` had when the round began.
	 */
	games: defineTable({
		code: v.string(),
		difficulty: difficultyValidator,
		isTeamGame: v.boolean(),
		round: v.number(),
		players: v.array(
			v.object({
				token: v.string(),
				/** 1 for the second person at a screen. They share its token. */
				seat: v.optional(v.number()),
				name: v.string(),
				character: characterValidator,
				/** Only used in team games: 0 or 1. */
				team: v.number(),
				isReady: v.boolean(),
				/** Their screen has gone quiet. They may come back. */
				isAway: v.boolean(),
				hasLeft: v.boolean(),
			}),
		),
		battle: v.union(
			v.null(),
			v.object({
				sides: v.array(sideValidator),
				combos: v.array(
					v.object({ team: v.number(), count: v.number(), lastAt: v.number(), players: v.array(v.number()) }),
				),
				startsAt: v.number(),
				endsAt: v.number(),
				comboMs: v.number(),
				winner: v.union(v.number(), v.null()),
			}),
		),
	}).index("by_code", ["code"]),

	/** The disks each player is looking at, kept apart from the game so updates stay small. */
	tables: defineTable({
		gameId: v.id("games"),
		player: v.number(),
		round: v.number(),
		disks: v.array(diskValidator),
		lastMatchAt: v.number(),
	}).index("by_game", ["gameId", "player"]),

	/** When each player's screen last checked in. */
	presences: defineTable({ gameId: v.id("games"), token: v.string(), lastSeenAt: v.number() }).index("by_game", [
		"gameId",
		"token",
	]),

	/** Battles from before the waiting room. The daily cleanup empties these. */
	rooms: defineTable(v.any()),
	boards: defineTable(v.any()),
});
