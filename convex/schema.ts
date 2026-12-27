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

const attackKindValidator = v.union(
	v.literal("spin"),
	v.literal("jitter"),
	v.literal("wiggle"),
	v.literal("blink"),
	v.literal("decoy"),
	v.literal("shuffle"),
	v.literal("swap"),
	v.literal("spotlight"),
);

const sideValidator = v.object({
	score: v.number(),
	wrong: v.number(),
	streak: v.number(),
	bestStreak: v.number(),
	attacksSent: v.number(),
	foughtBack: v.number(),
	grit: v.number(),
	lastAttackAt: v.number(),
	quickMatches: v.array(v.number()),
	attacks: v.array(
		v.object({
			kind: attackKindValidator,
			isMega: v.boolean(),
			landsAt: v.number(),
			endsAt: v.number(),
			isScored: v.boolean(),
		}),
	),
});

export default defineSchema({
	/** One invite code. The same room is reused for rematches, with `round` going up each time. */
	rooms: defineTable({
		code: v.string(),
		difficulty: difficultyValidator,
		round: v.number(),
		players: v.array(
			v.object({ token: v.string(), name: v.string(), wantsRematch: v.boolean(), hasLeft: v.boolean() }),
		),
		battle: v.union(
			v.null(),
			v.object({
				sides: v.array(sideValidator),
				startsAt: v.number(),
				endsAt: v.number(),
				quickMs: v.number(),
				winner: v.union(v.literal(0), v.literal(1), v.null()),
			}),
		),
	}).index("by_code", ["code"]),

	/** The disks each player is looking at, kept apart from the room so updates stay small. */
	boards: defineTable({
		roomId: v.id("rooms"),
		player: v.number(),
		round: v.number(),
		disks: v.array(diskValidator),
		lastMatchAt: v.number(),
		lastSeenAt: v.number(),
	}).index("by_room", ["roomId", "player"]),
});
