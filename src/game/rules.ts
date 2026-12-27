/**
 * The rules of Battle, shared by the game against the computer (which runs in the browser)
 * and online games (which run on Convex). Everything here is plain data and pure functions.
 * Times are in milliseconds.
 */
import { ATTACK_KINDS, type AttackKind } from "./attacks";
import { pick, type Random } from "./random";

export const POINTS_AHEAD_TO_WIN = 15;
export const ROUND_MS = 90_000;
export const DOUBLE_POINTS_MS = 15_000;
export const FLIGHT_MS = 1_200;
const ATTACK_MS = 8_000;
const MEGA_ATTACK_MS = 12_000;
const MATCHES_PER_ATTACK = 3;
const MAX_ATTACKS_AT_ONCE = 2;

export type PlayerIndex = 0 | 1;
export type IncomingAttack = { kind: AttackKind; isMega: boolean; landsAt: number; endsAt: number; isScored: boolean };
export type Side = {
	score: number;
	wrong: number;
	streak: number;
	bestStreak: number;
	attacksSent: number;
	/** Matches made while under attack, in total and during the current attack. */
	foughtBack: number;
	grit: number;
	lastAttackAt: number;
	quickMatches: number[];
	attacks: IncomingAttack[];
};
export type Battle = {
	sides: Side[];
	startsAt: number;
	endsAt: number;
	quickMs: number;
	winner: PlayerIndex | null;
};

const createSide = (): Side => ({
	score: 0,
	wrong: 0,
	streak: 0,
	bestStreak: 0,
	attacksSent: 0,
	foughtBack: 0,
	grit: 0,
	lastAttackAt: -1_000_000,
	quickMatches: [],
	attacks: [],
});

export const createBattle = (startsAt: number, quickMs: number): Battle => ({
	sides: [createSide(), createSide()],
	startsAt,
	endsAt: startsAt + ROUND_MS,
	quickMs,
	winner: null,
});

export const otherPlayer = (player: PlayerIndex): PlayerIndex => (player === 0 ? 1 : 0);
export const getSide = (battle: Battle, player: PlayerIndex) => battle.sides[player] as Side;
export const getLead = (battle: Battle, player: PlayerIndex) =>
	getSide(battle, player).score - getSide(battle, otherPlayer(player)).score;

/** Attacks that have landed and not worn off yet. */
export const getActiveAttacks = (side: Side, now: number) =>
	side.attacks.filter(({ landsAt, endsAt }) => landsAt <= now && now < endsAt);

/** What the player's next match is worth: more under attack, and double near the end. */
export function getMatchValue(battle: Battle, player: PlayerIndex, now: number) {
	const side = getSide(battle, player);
	const bonus = getActiveAttacks(side, now).length === 0 ? 0 : side.grit < 2 ? 1 : 2;
	return (1 + bonus) * (now >= battle.endsAt - DOUBLE_POINTS_MS ? 2 : 1);
}

function copy(battle: Battle): Battle {
	return {
		...battle,
		sides: battle.sides.map((side) => ({
			...side,
			quickMatches: [...side.quickMatches],
			attacks: side.attacks.map((attack) => ({ ...attack })),
		})),
	};
}

/** Scores attacks that have landed, and decides whether somebody has won. */
export function settle(previous: Battle, now: number): Battle {
	if (previous.winner !== null) return previous;
	const battle = copy(previous);

	for (const player of [0, 1] as const) {
		for (const attack of getSide(battle, player).attacks) {
			if (attack.isScored || attack.landsAt > now) continue;
			attack.isScored = true;
			getSide(battle, otherPlayer(player)).score += 1;
		}
	}

	const lead = getLead(battle, 0);
	// Level at the end means sudden death: whoever scores next wins
	if (Math.abs(lead) >= POINTS_AHEAD_TO_WIN || (now >= battle.endsAt && lead !== 0)) battle.winner = lead > 0 ? 0 : 1;
	return battle;
}

/** The player found the matching symbol. Three quick ones in a row launch an attack at the rival. */
export function applyMatch(previous: Battle, player: PlayerIndex, now: number, random: Random = Math.random) {
	const battle = settle(previous, now);
	if (battle.winner !== null) return { battle, points: 0 };

	const side = getSide(battle, player);
	const points = getMatchValue(battle, player, now);
	if (getActiveAttacks(side, now).length > 0) {
		side.grit += 1;
		side.foughtBack += 1;
	} else {
		side.grit = 0;
	}
	side.score += points;
	side.streak += 1;
	side.bestStreak = Math.max(side.bestStreak, side.streak);
	side.quickMatches = [...side.quickMatches.filter((time) => now - time < battle.quickMs), now];
	if (side.quickMatches.length >= MATCHES_PER_ATTACK) launchAttack(battle, player, now, random);

	return { battle: settle(battle, now), points };
}

export function applyMiss(previous: Battle, player: PlayerIndex, now: number) {
	const battle = settle(previous, now);
	if (battle.winner !== null) return battle;

	const side = getSide(battle, player);
	side.score = Math.max(0, side.score - 1);
	side.wrong += 1;
	side.streak = 0;
	side.grit = 0;
	side.quickMatches = [];
	return settle(battle, now);
}

function launchAttack(battle: Battle, from: PlayerIndex, now: number, random: Random) {
	const side = getSide(battle, from);
	const target = getSide(battle, otherPlayer(from));
	target.attacks = target.attacks.filter(({ endsAt }) => endsAt > now);

	// At most two different attacks at a time. A third one prolongs one that is already there.
	const busy = [...new Set(target.attacks.map(({ kind }) => kind))];
	const kind = pick(
		busy.length < MAX_ATTACKS_AT_ONCE ? ATTACK_KINDS.filter((candidate) => !busy.includes(candidate)) : busy,
		random,
	);
	// Two attacks back to back make the second one a mega, which lasts longer
	const isMega = now - side.lastAttackAt < battle.quickMs * 1.6;
	const landsAt = now + FLIGHT_MS;
	if (target.attacks.length === 0) target.grit = 0;
	target.attacks.push({
		kind,
		isMega,
		landsAt,
		endsAt: landsAt + (isMega ? MEGA_ATTACK_MS : ATTACK_MS),
		isScored: false,
	});
	side.attacksSent += 1;
	side.lastAttackAt = now;
	side.quickMatches = [];
}
