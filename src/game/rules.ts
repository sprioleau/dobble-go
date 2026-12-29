/**
 * The rules of Battle, shared by the game against the computer (which runs in the browser)
 * and online games (which run on Convex). Everything here is plain data and pure functions.
 * Times are in milliseconds.
 *
 * Two to four players each have a side. Sides with the same team number share a score, a combo
 * and a win. In a solo battle everyone is a team of one.
 */
import { ATTACK_KINDS, type AttackKind, SAME_SCREEN_ATTACKS } from "./attacks";
import type { Random } from "./random";
import { pick } from "./random";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const ROUND_MS = 90_000;
export const DOUBLE_POINTS_MS = 15_000;
export const FLIGHT_MS = 1_200;
export const MAX_LEVEL = 3;
/** This many different attacks can be on one player. The next one makes one of them stronger. */
export const MAX_ATTACKS_AT_ONCE = 3;
const SOLO_GOAL = 15;
const TEAM_GOAL = 22;
/** The part of a winning lead that puts the others in their last stand. */
const LAST_STAND_AT = 2 / 3;
/** The most that being behind adds to a match, so one tap never turns a whole battle around. */
const MAX_CATCH_UP = 3;
const MATCHES_PER_ATTACK = 3;
const ATTACK_MS = 8_000;
const MORE_MS_PER_LEVEL = 2_000;
/** Matches while under attack that earn a clear-out, how long it lasts, and the part of the wrong symbols it takes. */
const MATCHES_PER_CLEAR = 2;
const CLEAR_MS = 8_000;
const CLEAR_PART = 0.2;
/** Fewer symbols than this is no search, and more don't fit. */
export const MIN_DISK_SIZE = 3;
export const MAX_DISK_SIZE = 10;
/** How many points of lead double a player's chance of being the target. */
const LEAD_THAT_DRAWS_FIRE = 4;

export type IncomingAttack = {
	kind: AttackKind;
	level: number;
	from: number;
	landsAt: number;
	endsAt: number;
	isScored: boolean;
};
export type Side = {
	team: number;
	score: number;
	wrong: number;
	streak: number;
	bestStreak: number;
	attacksSent: number;
	/** Matches made while under attack, in total and during the current attack. */
	foughtBack: number;
	grit: number;
	/** Left the battle. Their points stay with their team. */
	isOut: boolean;
	attacks: IncomingAttack[];
	/** While this lasts, some of the wrong symbols are gone from the player's disks. */
	clearUntil?: number;
	/** Two players with the same number play at one screen, where each has one of the two disks. */
	screen?: number;
};
/** A team's run of quick matches. It ends when nobody matches in time, or with a wrong tap. */
export type Combo = { team: number; count: number; lastAt: number; players: number[] };
export type Battle = {
	sides: Side[];
	combos: Combo[];
	startsAt: number;
	endsAt: number;
	/** How long a combo lasts without another match. */
	comboMs: number;
	/** The lead that wins at once, if it isn't the usual one. */
	goal?: number;
	/** If set, a match is worth one more for every so many points its player is behind. */
	catchUp?: number;
	/** The winning team. */
	winner: number | null;
};

const createSide = (team: number, screen?: number): Side => ({
	...(screen === undefined ? {} : { screen }),
	team,
	score: 0,
	wrong: 0,
	streak: 0,
	bestStreak: 0,
	attacksSent: 0,
	foughtBack: 0,
	grit: 0,
	isOut: false,
	attacks: [],
});

/** `teams` has one entry for each player: the team they are on. So does `screens`, if anybody shares one. */
export function createBattle(
	startsAt: number,
	comboMs: number,
	teams: number[],
	{ screens = [], ...options }: Pick<Battle, "goal" | "catchUp"> & { screens?: (number | undefined)[] } = {},
): Battle {
	return {
		...options,
		sides: teams.map((team, player) => createSide(team, screens[player])),
		combos: [...new Set(teams)].map((team) => ({ team, count: 0, lastAt: 0, players: [] })),
		startsAt,
		endsAt: startsAt + ROUND_MS,
		comboMs,
		winner: null,
	};
}

export const getSide = (battle: Battle, player: number) => battle.sides[player] as Side;
/** The player at the other end of the same screen. */
export const getPartner = (battle: Battle, player: number) => {
	const { screen } = getSide(battle, player);
	if (screen === undefined) return undefined;
	return battle.sides.find((side, index) => index !== player && side.screen === screen);
};
const isSharing = (battle: Battle, player: number) => getPartner(battle, player) !== undefined;
const getTeams = (battle: Battle) => battle.combos.map(({ team }) => team);
const getTeamSize = (battle: Battle, team: number) => battle.sides.filter((side) => side.team === team).length;
const isTeamIn = (battle: Battle, team: number) => battle.sides.some((side) => side.team === team && !side.isOut);
export const getTeamScore = (battle: Battle, team: number) =>
	battle.sides.reduce((total, side) => total + (side.team === team ? side.score : 0), 0);

/** The teams still in the battle, best first. */
const getStandings = (battle: Battle) =>
	getTeams(battle)
		.filter((team) => isTeamIn(battle, team))
		.map((team) => ({ team, score: getTeamScore(battle, team) }))
		.sort((a, b) => b.score - a.score);

const getBiggestTeam = (battle: Battle) => Math.max(...getTeams(battle).map((team) => getTeamSize(battle, team)));
export const isTeamBattle = (battle: Battle) => getBiggestTeam(battle) > 1;
/** How far ahead of everyone else a team must be to win before the time is up. */
export const getGoal = (battle: Battle) => battle.goal ?? (isTeamBattle(battle) ? TEAM_GOAL : SOLO_GOAL);

/** How much of the bar each team holds. A full bar is a win. */
export function getShares(battle: Battle) {
	const teams = getTeams(battle).filter((team) => isTeamIn(battle, team));
	const average = teams.reduce((total, team) => total + getTeamScore(battle, team), 0) / teams.length;
	const shares = teams.map((team) => ({
		team,
		share: Math.max(0, 1 / teams.length + (getTeamScore(battle, team) - average) / getGoal(battle)),
	}));
	const total = shares.reduce((sum, { share }) => sum + share, 0);
	return shares.map(({ team, share }) => ({ team, share: share / total }));
}

/** What is on a player now. Repeats of one attack count once, at the highest level and with the latest end. */
export function getActiveAttacks(side: Side, now: number) {
	const active = new Map<AttackKind, IncomingAttack>();
	for (const attack of side.attacks) {
		if (attack.landsAt > now || now >= attack.endsAt) continue;
		const known = active.get(attack.kind);
		active.set(attack.kind, {
			...attack,
			level: Math.max(attack.level, known?.level ?? 0),
			endsAt: Math.max(attack.endsAt, known?.endsAt ?? 0),
		});
	}
	return [...active.values()];
}

export const isCleared = (side: Side, now: number) => now < (side.clearUntil ?? 0);

/** How many symbols a player's disks have now, in a battle that is played with `symbols` on each. */
export function getDiskSize(battle: Battle, player: number, now: number, symbols: number) {
	// Two people read each other's disks, so those always stay the same size
	if (isSharing(battle, player)) return symbols;
	const getCrowd = (side: Side, isMine: (attack: IncomingAttack) => boolean) =>
		getActiveAttacks(side, now).find((attack) => attack.kind === "crowd" && isMine(attack))?.level ?? 0;
	const side = getSide(battle, player);
	const received = getCrowd(side, () => true);
	const given = Math.max(...battle.sides.map((other) => getCrowd(other, ({ from }) => from === player)));
	const size = Math.min(MAX_DISK_SIZE, symbols + received) - given;
	const cleared = isCleared(side, now) ? Math.ceil((size - 1) * CLEAR_PART) : 0;
	return Math.max(MIN_DISK_SIZE, size - cleared);
}

/** The combo that is still running for a player's team. */
export function getCombo(battle: Battle, player: number, now: number) {
	const combo = battle.combos.find(({ team }) => team === getSide(battle, player).team) as Combo;
	return now - combo.lastAt < battle.comboMs ? combo : { ...combo, count: 0, players: [] };
}
/** Teams find matches faster together, so their attacks take one more match for each extra player. */
export const getMatchesPerAttack = (battle: Battle, player: number) =>
	MATCHES_PER_ATTACK + getTeamSize(battle, getSide(battle, player).team) - 1;

/** One team is a big push from beating everyone. Until its lead shrinks, matches by all the others count double. */
export function isLastStand(battle: Battle, player: number) {
	const { team } = getSide(battle, player);
	const [first, second] = getStandings(battle);
	if (!first || !second || first.team === team) return false;
	return first.score - second.score >= getGoal(battle) * LAST_STAND_AT;
}

/** What the player's next match is worth: more under attack, double when it matters most, and more for the smaller team. */
export function getMatchValue(battle: Battle, player: number, now: number) {
	const side = getSide(battle, player);
	const bonus = getActiveAttacks(side, now).length === 0 ? 0 : side.grit < 2 ? 1 : 2;
	const handicap = Math.round(getBiggestTeam(battle) / getTeamSize(battle, side.team));
	const isDouble = now >= battle.endsAt - DOUBLE_POINTS_MS || isLastStand(battle, player);
	const behind = (getStandings(battle)[0]?.score ?? 0) - getTeamScore(battle, side.team);
	const catchUp = battle.catchUp ? Math.min(MAX_CATCH_UP, Math.floor(behind / battle.catchUp)) : 0;
	return (1 + bonus) * (isDouble ? 2 : 1) * handicap + catchUp;
}

function copy(battle: Battle): Battle {
	return {
		...battle,
		combos: battle.combos.map((combo) => ({ ...combo, players: [...combo.players] })),
		sides: battle.sides.map((side) => ({ ...side, attacks: side.attacks.map((attack) => ({ ...attack })) })),
	};
}

/** Scores attacks that have landed, and decides whether somebody has won. */
export function settle(previous: Battle, now: number): Battle {
	if (previous.winner !== null) return previous;
	const battle = copy(previous);

	for (const { attacks } of battle.sides) {
		for (const attack of attacks) {
			if (attack.isScored || attack.landsAt > now) continue;
			attack.isScored = true;
			getSide(battle, attack.from).score += attack.level;
		}
	}

	const [first, second] = getStandings(battle);
	if (!first) return battle;
	const lead = second ? first.score - second.score : Number.POSITIVE_INFINITY;
	// Level at the end means sudden death: whoever scores next wins
	if (lead >= getGoal(battle) || (now >= battle.endsAt && lead > 0)) battle.winner = first.team;
	return battle;
}

/** The player found the matching symbol. Enough of them in one combo launch an attack, and longer combos launch bigger ones. */
export function applyMatch(
	previous: Battle,
	player: number,
	now: number,
	random: Random = Math.random,
	kinds: readonly AttackKind[] = ATTACK_KINDS,
) {
	const battle = settle(previous, now);
	const side = getSide(battle, player);
	if (battle.winner !== null || side.isOut) return { battle, points: 0 };

	const points = getMatchValue(battle, player, now);
	if (getActiveAttacks(side, now).length > 0) {
		side.grit += 1;
		side.foughtBack += 1;
		if (side.grit % MATCHES_PER_CLEAR === 0) side.clearUntil = now + CLEAR_MS;
	} else {
		side.grit = 0;
	}
	side.score += points;
	side.streak += 1;
	side.bestStreak = Math.max(side.bestStreak, side.streak);

	const running = getCombo(battle, player, now);
	const combo = {
		...running,
		count: running.count + 1,
		lastAt: now,
		players: [...new Set([...running.players, player])],
	};
	const perAttack = getMatchesPerAttack(battle, player);
	if (combo.count % perAttack === 0) {
		launchAttack(battle, {
			from: player,
			level: Math.min(MAX_LEVEL, combo.count / perAttack),
			// Teammates who build an attack together hit everyone
			hitsEveryone: combo.players.length > 1,
			now,
			random,
			kinds,
		});
		combo.players = [];
	}
	battle.combos = battle.combos.map((other) => (other.team === side.team ? combo : other));

	return { battle: settle(battle, now), points };
}

export function applyMiss(previous: Battle, player: number, now: number) {
	const battle = settle(previous, now);
	const side = getSide(battle, player);
	if (battle.winner !== null || side.isOut) return battle;

	side.score = Math.max(0, side.score - 1);
	side.wrong += 1;
	side.streak = 0;
	side.grit = 0;
	// Next to a teammate, a wrong tap costs a point but never the work of both.
	if (getPartner(battle, player)?.team !== side.team) {
		battle.combos = battle.combos.map((combo) =>
			combo.team === side.team ? { ...combo, count: 0, players: [] } : combo,
		);
	}
	return settle(battle, now);
}

/** The player left. The battle goes on while two teams still have somebody in it. */
export function applyLeave(previous: Battle, player: number, now: number) {
	const battle = settle(previous, now);
	if (battle.winner !== null) return battle;
	getSide(battle, player).isOut = true;
	return settle(battle, now);
}

/** Picks one rival at random. The further ahead somebody's team is, the likelier they are to be hit. */
function pickTarget(battle: Battle, rivals: Side[], random: Random) {
	const scores = rivals.map(({ team }) => getTeamScore(battle, team));
	const lowest = Math.min(...scores);
	const weights = scores.map((score) => 1 + (score - lowest) / LEAD_THAT_DRAWS_FIRE);
	let ticket = random() * weights.reduce((total, weight) => total + weight, 0);
	return rivals.find((_, index) => {
		ticket -= weights[index] as number;
		return ticket < 0;
	});
}

type Launch = {
	from: number;
	level: number;
	hitsEveryone: boolean;
	now: number;
	random: Random;
	/** The attacks to pick from. */
	kinds: readonly AttackKind[];
};

function launchAttack(battle: Battle, { from, level, hitsEveryone, now, random, kinds }: Launch) {
	const side = getSide(battle, from);
	const rivals = battle.sides.filter(({ team, isOut }) => team !== side.team && !isOut);
	const target = pickTarget(battle, rivals, random) ?? rivals[0];
	const landsAt = now + FLIGHT_MS;
	const canCrowd = !isSharing(battle, from);
	for (const rival of hitsEveryone ? rivals : target ? [target] : []) {
		rival.attacks = rival.attacks.filter(({ endsAt }) => endsAt > now);
		if (rival.attacks.length === 0) rival.grit = 0;

		const levels = new Map<AttackKind, number>();
		for (const attack of rival.attacks) {
			levels.set(attack.kind, Math.max(attack.level, levels.get(attack.kind) ?? 0));
		}
		const isAtSharedScreen = isSharing(battle, battle.sides.indexOf(rival));
		const fitting = kinds.filter((kind) =>
			isAtSharedScreen ? (SAME_SCREEN_ATTACKS as readonly AttackKind[]).includes(kind) : canCrowd || kind !== "crowd",
		);
		const isFull = levels.size >= Math.min(MAX_ATTACKS_AT_ONCE, fitting.length);
		const known = fitting.filter((kind) => levels.has(kind));
		const kind = pick(isFull && known.length > 0 ? known : fitting.filter((each) => !levels.has(each)), random);
		const nextLevel = Math.min(MAX_LEVEL, (levels.get(kind) ?? 0) + level);
		rival.attacks.push({
			kind,
			level: nextLevel,
			from,
			landsAt,
			endsAt: landsAt + ATTACK_MS + (nextLevel - 1) * MORE_MS_PER_LEVEL,
			isScored: false,
		});
	}
	side.attacksSent += 1;
}
