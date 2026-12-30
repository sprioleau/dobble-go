import { getBadgeSvg } from "./attacks";
import { playEffect, playIncoming } from "./audio";
import { cheerMatch, getBattleMoment, getBeamShares, type OnlineMoves, type ShownAttack, toShown } from "./battle";
import type { BeamShare } from "./beam";
import { Board } from "./board";
import { createComputer } from "./computer";
import { type DiskData, dealTable, type Point } from "./deal";
import { celebrate, flyBadge, getEffectsLayer, joinSymbols, showPoints } from "./effects";
import { boo } from "./feedback";
import type { Game, GameView } from "./game";
import {
	applyMatch,
	applyMiss,
	type Battle,
	createBattle,
	DOUBLE_POINTS_MS,
	FLIGHT_MS,
	getActiveAttacks,
	getCombo,
	getMatchesPerAttack,
	getMatchValue,
	getSide,
	type IncomingAttack,
	isLastStand,
	MAX_LEVEL,
	ROUND_MS,
	settle,
} from "./rules";
import { BATTLE, type Difficulty, type Rival } from "./settings";

const COUNTS = 3;
/** Long enough for two people to put their hands in place. */
const COUNTDOWN_MS = 2_700;
/** After a point in a race, both players see what the match was, and then get two new disks at the same moment. */
const RACE_REVEAL_MS = 850;
/** Teammates have both seen it already, and their rivals aren't waiting. */
const TOGETHER_REVEAL_MS = 300;
/** Once one teammate has found the match, the other gets a nudge, and later new disks. Nobody can freeze the team. */
const NUDGE_MS = 3_500;
const MOVE_ON_MS = 8_000;
/** In a race only one player scores each time, so a run of matches is broken by a wrong tap and never by time. */
const RACE_COMBO_MS = ROUND_MS * 10;
/** Two people are rarely equally quick. Without this, the first to pull ahead mostly stays there. */
const CLOSE_FIGHT = { goal: 20, catchUp: 3 };
/** Two people at one pair of disks find fewer matches than two people with a pair each, so computers wait for them. */
const COMPUTER_PATIENCE: Record<Difficulty, number> = { easy: 1.3, medium: 1.15, hard: 1.15, extreme: 1.15 };
/** A key for each symbol, by the keys' places on the keyboard. */
export const SEAT_KEYS = ["QWERASDF", "YUIOHJKL"] as const;

export type SharedPlayer = {
	team: number;
	score: number;
	bestStreak: number;
	attacksSent: number;
	wrong: number;
	isOut: boolean;
	attacks: ShownAttack[];
	/** What the next match is worth. */
	value: number;
	/** Matches towards the team's next attack, how many it takes, and how strong it will be. */
	charge: number;
	perAttack: number;
	level: number;
	isLastStand: boolean;
};
export type SharedView = GameView & {
	count: number;
	/** The part of the round that is left, from 1 to 0. */
	timeLeft: number;
	isDouble: boolean;
	isSuddenDeath: boolean;
	/** Which players sit at this screen. */
	seats: readonly [number, number];
	/** They are on the same team. */
	isTogether: boolean;
	players: SharedPlayer[];
	/** The bar, with the first seat's team at its start. */
	shares: BeamShare[];
	winner: number | null;
};

export const getSharedTeamScore = ({ players }: SharedView, team: number) =>
	players.reduce((total, player) => total + (player.team === team ? player.score : 0), 0);

type PairOptions = {
	/** The two players here, and where their disks go. */
	seats: readonly [number, number];
	stages: HTMLElement[];
	/** Where attacks to and from everyone else fly. */
	getFace: (player: number) => Element | undefined;
	/** How many degrees each seat is turned on the screen right now. */
	getTurn: (seat: number) => number;
	battle: Battle;
	symbols: number;
	countdownMs: number;
	onMatch: (seat: number, point: Point, symbol: number) => void;
	onMiss: (seat: number, point: Point) => void;
	/** A seat got new disks without finding the match. */
	onSkip?: (seat: number) => void;
};
type Pair = { match: number; disks: DiskData[] };

/**
 * Two people at one screen, each with one disk of a pair. Rivals race: whoever taps the match on their own disk
 * first gets the point. Teammates both find it: the first to do so shows the other what to look for.
 */
function createPair(options: PairOptions) {
	const { seats, stages, getTurn, symbols, countdownMs } = options;
	const isTogether = getSide(options.battle, seats[0]).team === getSide(options.battle, seats[1]).team;
	const seen = new Map<string, "flying" | "landed">();
	const hasFound = [false, false];
	let now = 0;
	let firstFoundAt: number | undefined;
	let hasNudged = false;
	let dealAt: number | undefined;
	let isStopped = false;
	let isHidden = true;
	let wasOver = false;

	const dealPair = (previous?: Pair): Pair => dealTable({ symbolsPerDisk: symbols }, previous?.match);
	let pair = dealPair();
	// Dealt early, so an online player can send it along with the match
	let nextPair = dealPair(pair);

	const boards = stages.slice(0, 2).map(
		(stage, seat) =>
			new Board(stage, {
				symbolsPerDisk: symbols,
				shared: { getTurn: () => getTurn(seat), keys: SEAT_KEYS[seat] ?? "", isTogether },
				onMatch: (point) => find(seat, point),
				onMiss: (point) => options.onMiss(seat, point),
			}),
	);
	const getBoard = (seat: number) => boards[seat] as Board;
	const getSeat = (player: number) => seats.indexOf(player);
	const getPlace = (player: number) =>
		(boards[getSeat(player)]?.element ?? options.getFace(player))?.getBoundingClientRect();

	function showPair() {
		for (const [seat, board] of boards.entries()) board.show(pair.disks.slice(seat, seat + 1), pair.match);
	}
	showPair();

	function find(seat: number, point: Point) {
		if (dealAt !== undefined || hasFound[seat]) return;
		const symbol = pair.match;
		if (isTogether) hasFound[seat] = true;
		else hasFound.fill(true);
		firstFoundAt ??= now;
		options.onMatch(seat, point, symbol);
		if (!hasFound.every(Boolean)) {
			getBoard(seat).reveal();
			return;
		}
		joinSymbols(
			symbol,
			boards.flatMap((board) => board.reveal()),
		);
		dealAt = now + (isTogether ? TOGETHER_REVEAL_MS : RACE_REVEAL_MS);
		// Whoever lost the race, or was never asked, has new disks too
		if (!isTogether) options.onSkip?.(1 - seat);
	}

	function moveOn() {
		pair = nextPair;
		nextPair = dealPair(pair);
		hasFound.fill(false);
		hasNudged = false;
		firstFoundAt = undefined;
		dealAt = undefined;
		showPair();
	}

	/** Keeps the team going when one of them can't find it, or has walked off. */
	function helpAlong() {
		if (firstFoundAt === undefined || dealAt !== undefined) return;
		const late = hasFound.indexOf(false);
		if (now - firstFoundAt >= MOVE_ON_MS) {
			hasFound[late] = true;
			options.onSkip?.(late);
			moveOn();
		} else if (!hasNudged && now - firstFoundAt >= NUDGE_MS) {
			hasNudged = true;
			getBoard(late).hint();
		}
	}

	function fly(target: number, { kind, level, from: sender, landsAt }: IncomingAttack) {
		const [from, to] = [getPlace(sender), getPlace(target)];
		const isOurs = getSeat(sender) >= 0 || getSeat(target) >= 0;
		if (from && to) {
			flyBadge(getBadgeSvg(kind, level), {
				level,
				size: isOurs ? 1 : 0.5,
				from,
				to,
				duration: FLIGHT_MS,
				elapsed: Math.max(0, FLIGHT_MS - (landsAt - now)),
			});
		}
		if (getSeat(target) >= 0) playIncoming(level);
		else if (isOurs) playEffect("levelUp", (level - 1) * 3);
	}

	function land(target: number, { level, from }: IncomingAttack) {
		const board = boards[getSeat(target)];
		if (board) {
			board.shake(false);
			playEffect("incorrect", (1 - level) * 3);
		}
		const sender = getPlace(from);
		if (getSeat(from) < 0 || !sender) return;
		const { x, y, width, height } = sender;
		showPoints(x + width / 2, y + height / 2, `+${level}`, "bonus", getTurn(getSeat(from)));
	}

	/** Starts, lands and ends attacks to match the rules' view of the battle. */
	function showAttacks(battle: Battle) {
		for (const [target, side] of battle.sides.entries()) {
			for (const attack of side.attacks) {
				const key = `${target}-${attack.from}-${attack.kind}-${attack.landsAt}`;
				if (!seen.has(key)) {
					seen.set(key, "flying");
					if (attack.landsAt > now) fly(target, attack);
				}
				if (attack.landsAt > now || seen.get(key) === "landed") continue;
				seen.set(key, "landed");
				land(target, attack);
			}
			boards[getSeat(target)]?.setAttacks(getActiveAttacks(side, now));
		}
	}

	function updateBoards() {
		for (const board of boards) board.setStopped(isStopped || isHidden);
	}
	function handleKeyDown({ code, repeat, metaKey, ctrlKey, altKey }: KeyboardEvent) {
		if (repeat || metaKey || ctrlKey || altKey) return;
		for (const [seat, keys] of SEAT_KEYS.entries()) {
			const index = code.startsWith("Key") ? keys.indexOf(code.slice(3)) : -1;
			if (index >= 0) boards[seat]?.pressKey(index);
		}
	}
	addEventListener("keydown", handleKeyDown);

	return {
		/** Two rivals at one screen share the music, so only a team hears its own heartbeat. */
		getMoment: (battle: Battle, time: number) => getBattleMoment(battle, time, isTogether ? seats[0] : undefined),
		/** The disks a seat searches next. */
		getDisks: (seat: number) => (hasFound[seat] ? nextPair : pair).disks,
		tick(battle: Battle, time: number, seconds: number) {
			now = time;
			const shouldHide = now < battle.startsAt || battle.winner !== null;
			if (shouldHide !== isHidden) {
				isHidden = shouldHide;
				updateBoards();
				if (!shouldHide) playEffect("start");
			}
			if (battle.winner !== null) {
				if (wasOver) return;
				wasOver = true;
				getEffectsLayer().replaceChildren();
				const hasWon = seats.some((player) => getSide(battle, player).team === battle.winner);
				playEffect(hasWon ? "levelUp" : "incorrect");
				if (hasWon) celebrate(stages[0]?.parentElement);
				return;
			}
			if (dealAt !== undefined && now >= dealAt) moveOn();
			helpAlong();
			showAttacks(battle);
			for (const board of boards) board.tick(seconds);
		},
		getView: (battle: Battle, time: number, pendingPoints: readonly number[] = []) =>
			getView(battle, time, { seats, countdownMs, pendingPoints }),
		setStopped(value: boolean) {
			isStopped = value;
			updateBoards();
		},
		destroy() {
			removeEventListener("keydown", handleKeyDown);
			for (const board of boards) board.destroy();
		},
	};
}

type ViewOptions = Pick<PairOptions, "seats" | "countdownMs"> & { pendingPoints?: readonly number[] };
function getView(battle: Battle, now: number, { seats, countdownMs, pendingPoints = [] }: ViewOptions): SharedView {
	const { winner, startsAt, endsAt } = battle;
	const isOver = winner !== null;
	const isDouble = now >= endsAt - DOUBLE_POINTS_MS;
	return {
		count: isOver ? 0 : Math.min(COUNTS, Math.max(0, Math.ceil(((startsAt - now) / countdownMs) * COUNTS))),
		// In steps, so the screen isn't drawn again on every frame
		timeLeft: Math.min(1, Math.max(0, Math.ceil((endsAt - now) / 250) / (ROUND_MS / 250))),
		isDouble,
		isSuddenDeath: now >= endsAt && !isOver,
		seats,
		isTogether: getSide(battle, seats[0]).team === getSide(battle, seats[1]).team,
		players: battle.sides.map((side, player) => {
			const { count } = getCombo(battle, player, now);
			const perAttack = getMatchesPerAttack(battle, player);
			const pending = isOver ? 0 : (pendingPoints[seats.indexOf(player)] ?? 0);
			return {
				team: side.team,
				score: Math.max(0, side.score + pending),
				bestStreak: side.bestStreak,
				attacksSent: side.attacksSent,
				wrong: side.wrong,
				isOut: side.isOut,
				attacks: getActiveAttacks(side, now).map(toShown),
				value: getMatchValue(battle, player, now),
				charge: count % perAttack,
				perAttack,
				level: Math.min(MAX_LEVEL, Math.floor(count / perAttack) + 1),
				isLastStand: !isOver && isLastStand(battle, player),
			};
		}),
		shares: getBeamShares(battle, seats[0]),
		winner,
		isOver,
	};
}

export const createInitialSharedView = (teams: readonly number[], seats: readonly [number, number] = [0, 1]) =>
	getView(createBattle(COUNTDOWN_MS, 1, [...teams]), 0, { seats, countdownMs: COUNTDOWN_MS });

type Options = Pick<PairOptions, "getFace" | "getTurn"> & {
	difficulty: Difficulty;
	/** The two people come first, and then the computers. */
	teams: readonly number[];
	rivals: Rival[];
};

/** Two people at one screen, with or without computer players. The whole game runs in this browser. */
export function createSharedBattle(
	stages: HTMLElement[],
	{ difficulty, teams, rivals, getFace, getTurn }: Options,
): Game<SharedView> {
	const { symbols, comboMs } = BATTLE[difficulty];
	const isDuel = teams.length === 2;
	const isTogether = teams[0] === teams[1];
	let now = 0;
	let battle = createBattle(COUNTDOWN_MS, isDuel ? RACE_COMBO_MS : comboMs, [...teams], {
		...(isDuel ? CLOSE_FIGHT : {}),
		...(isTogether ? {} : { catchUp: CLOSE_FIGHT.catchUp }),
		screens: [0, 0],
	});
	const computers = rivals.map(({ miss }, index) =>
		// Computers on both sides are equally quick, so the people decide it
		createComputer({ pace: BATTLE[difficulty].pace * COMPUTER_PATIENCE[difficulty], miss }, index + 2, symbols),
	);

	const pair = createPair({
		seats: [0, 1],
		stages,
		getFace,
		getTurn,
		battle,
		symbols,
		countdownMs: COUNTDOWN_MS,
		onMatch(seat, point) {
			const before = battle;
			const result = applyMatch(battle, seat, now);
			battle = result.battle;
			cheerMatch(before, seat, now, point, result.points, getTurn(seat));
		},
		onMiss(seat, point) {
			battle = applyMiss(battle, seat, now);
			boo(point, "-1", getTurn(seat));
		},
	});

	return {
		tick(seconds) {
			now += seconds * 1000;
			battle = settle(battle, now);
			for (const computer of computers) {
				const move = computer.think(battle, now, seconds);
				if (move === "match") battle = applyMatch(battle, computer.player, now).battle;
				if (move === "miss") battle = applyMiss(battle, computer.player, now);
			}
			pair.tick(battle, now, seconds);
		},
		getView: () => pair.getView(battle, now),
		getMoment: () => pair.getMoment(battle, now),
		setStopped: pair.setStopped,
		destroy: pair.destroy,
	};
}

export type SharedOnlineBattle = Game<SharedView> & { setBattle: (battle: Battle) => void };

/**
 * Two people at this screen, and others on their own. The server keeps score, and knows both people here as
 * players with the same two disks. `moves` has one entry for each seat.
 */
export function createSharedOnlineBattle(
	stages: HTMLElement[],
	{
		moves,
		difficulty,
		...options
	}: Pick<PairOptions, "seats" | "getFace" | "getTurn" | "battle" | "countdownMs"> & {
		difficulty: Difficulty;
		moves: readonly [OnlineMoves, OnlineMoves];
	},
): SharedOnlineBattle {
	const { seats, getTurn } = options;
	let { battle } = options;
	const pendingPoints = [0, 0];
	const getMoves = (seat: number) => moves[seat] as OnlineMoves;
	const { getNow, askIfOver } = moves[0];
	const sendDisks = (seat: number) =>
		void getMoves(seat)
			.sendDeal(pair.getDisks(seat))
			.catch(() => undefined);

	async function settlePoints(seat: number, points: number, move: Promise<void>) {
		pendingPoints[seat] = (pendingPoints[seat] ?? 0) + points;
		try {
			await move;
		} catch {
			// The server saw different disks, so send it the ones this seat searches next
			sendDisks(seat);
		} finally {
			pendingPoints[seat] = (pendingPoints[seat] ?? 0) - points;
		}
	}

	const pair = createPair({
		...options,
		stages,
		symbols: BATTLE[difficulty].symbols,
		onMatch(seat, point, symbol) {
			const now = getNow();
			const player = seats[seat] as number;
			const points = getMatchValue(battle, player, now);
			cheerMatch(battle, player, now, point, points, getTurn(seat));
			void settlePoints(seat, points, getMoves(seat).sendMatch(symbol, pair.getDisks(seat)));
		},
		onMiss(seat, point) {
			boo(point, "-1", getTurn(seat));
			void settlePoints(seat, -1, getMoves(seat).sendMiss());
		},
		onSkip: sendDisks,
	});
	for (const seat of seats.keys()) sendDisks(seat);

	return {
		tick(seconds) {
			const now = getNow();
			pair.tick(battle, now, seconds);
			if (battle.winner === null && settle(battle, now).winner !== null) askIfOver();
		},
		getView() {
			const now = getNow();
			// Landed attacks score here right away. Only the server says who has won
			return pair.getView({ ...settle(battle, now), winner: battle.winner }, now, pendingPoints);
		},
		getMoment: () => pair.getMoment(battle, getNow()),
		setStopped: pair.setStopped,
		destroy: pair.destroy,
		setBattle(next) {
			battle = next;
		},
	};
}
