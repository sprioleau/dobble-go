import { getBadgeSvg, SAME_SCREEN_ATTACKS } from "./attacks";
import { getComboPitch, playEffect, playIncoming } from "./audio";
import { type ShownAttack, toShown } from "./battle";
import type { BeamShare } from "./beam";
import { Board } from "./board";
import { dealTable, type Point } from "./deal";
import { celebrate, flyBadge, getEffectsLayer, joinSymbols, showPoints } from "./effects";
import { boo, cheer } from "./feedback";
import type { Game, GameView } from "./game";
import {
	applyMatch,
	applyMiss,
	createBattle,
	DOUBLE_POINTS_MS,
	FLIGHT_MS,
	getActiveAttacks,
	getCombo,
	getMatchesPerAttack,
	getMatchValue,
	getShares,
	getSide,
	isLastStand,
	MAX_LEVEL,
	ROUND_MS,
	settle,
} from "./rules";
import { BATTLE, type Difficulty } from "./settings";

const COUNTS = 3;
/** Long enough for two people to put their hands in place. */
const COUNTDOWN_MS = 2_700;
/** After each point both players see what the match was, and then get two new disks at the same moment. */
const REVEAL_MS = 850;
const DOUBLE_POINTS_TEMPO = 1.15;
/** Only one player scores each time, so a run of matches is broken by a wrong tap and never by time. */
const COMBO_MS = ROUND_MS * 10;
/** Two people are rarely equally quick. Without this, the first to pull ahead mostly stays there. */
const CLOSE_FIGHT = { goal: 20, catchUp: 3 };
/** A key for each symbol, by the keys' places on the keyboard. */
export const SEAT_KEYS = ["QWERASDF", "YUIOHJKL"] as const;

export type SeatView = {
	score: number;
	bestStreak: number;
	attacksSent: number;
	wrong: number;
	/** What the next match is worth. */
	value: number;
	/** Matches towards the next attack, and how strong it will be. */
	charge: number;
	level: number;
	attacks: ShownAttack[];
	isLastStand: boolean;
};
export type SharedView = GameView & {
	count: number;
	/** The part of the round that is left, from 1 to 0. */
	timeLeft: number;
	isDouble: boolean;
	isSuddenDeath: boolean;
	perAttack: number;
	seats: [SeatView, SeatView];
	shares: BeamShare[];
	winner: number | null;
};

const EMPTY_SEAT: SeatView = {
	score: 0,
	bestStreak: 0,
	attacksSent: 0,
	wrong: 0,
	value: 1,
	charge: 0,
	level: 1,
	attacks: [],
	isLastStand: false,
};
export const INITIAL_SHARED_VIEW: SharedView = {
	count: COUNTS,
	timeLeft: 1,
	isDouble: false,
	isSuddenDeath: false,
	perAttack: 3,
	seats: [EMPTY_SEAT, EMPTY_SEAT],
	shares: [
		{ color: 0, share: 0.5 },
		{ color: 1, share: 0.5 },
	],
	winner: null,
	isOver: false,
};

type Options = {
	difficulty: Difficulty;
	/** How many degrees each seat is turned on the screen right now. */
	getTurn: (seat: number) => number;
};

/** Two people at one screen, each with a disk of their own. Whoever taps the match on their disk first gets the point. */
export function createSharedBattle(stages: HTMLElement[], { difficulty, getTurn }: Options): Game<SharedView> {
	const { symbols } = BATTLE[difficulty];
	const seen = new Map<string, "flying" | "landed">();
	let now = 0;
	let battle = createBattle(COUNTDOWN_MS, COMBO_MS, [0, 1], CLOSE_FIGHT);
	let match: number | undefined;
	let dealAt: number | undefined;
	let isStopped = false;
	let isHidden = true;

	const boards = stages.map(
		(stage, seat) =>
			new Board(stage, {
				symbolsPerDisk: symbols,
				shared: { getTurn: () => getTurn(seat), keys: SEAT_KEYS[seat] ?? "" },
				onMatch: (point) => score(seat, point),
				onMiss(point) {
					battle = applyMiss(battle, seat, now);
					boo(point, "-1", getTurn(seat));
				},
			}),
	);

	function deal() {
		const table = dealTable({ symbolsPerDisk: symbols }, match);
		match = table.match;
		dealAt = undefined;
		for (const [seat, board] of boards.entries()) board.show(table.disks.slice(seat, seat + 1), table.match);
	}
	deal();

	function score(seat: number, point: Point) {
		if (match === undefined || dealAt !== undefined) return;
		const isUnderAttack = getActiveAttacks(getSide(battle, seat), now).length > 0;
		const { count } = getCombo(battle, seat, now);
		const result = applyMatch(battle, seat, now, Math.random, SAME_SCREEN_ATTACKS);
		battle = result.battle;
		cheer(point, `+${result.points}`, isUnderAttack ? "bonus" : "good", getComboPitch(count + 1), getTurn(seat));
		joinSymbols(
			match,
			boards.flatMap((board) => board.reveal()),
		);
		dealAt = now + REVEAL_MS;
	}

	/** Starts, lands and ends attacks to match the rules' view of the battle. */
	function showAttacks() {
		for (const [target, board] of boards.entries()) {
			const side = getSide(battle, target);
			for (const attack of side.attacks) {
				const { kind, level, from, landsAt } = attack;
				const key = `${target}-${kind}-${landsAt}`;
				if (!seen.has(key)) {
					seen.set(key, "flying");
					flyBadge(getBadgeSvg(kind, level), {
						level,
						size: 1,
						from: (boards[from] as Board).element.getBoundingClientRect(),
						to: board.element.getBoundingClientRect(),
						duration: FLIGHT_MS,
						elapsed: Math.max(0, FLIGHT_MS - (landsAt - now)),
					});
					playIncoming(level);
				}
				if (landsAt > now || seen.get(key) === "landed") continue;
				seen.set(key, "landed");
				board.shake(false);
				playEffect("incorrect", (1 - level) * 3);
				const { x, y, width, height } = (boards[from] as Board).element.getBoundingClientRect();
				showPoints(x + width / 2, y + height / 2, `+${level}`, "good", getTurn(from));
			}
			board.setAttacks(getActiveAttacks(side, now));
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
		tick(seconds) {
			if (battle.winner !== null) return;
			now += seconds * 1000;
			battle = settle(battle, now);
			if (battle.winner !== null) {
				isHidden = true;
				updateBoards();
				getEffectsLayer().replaceChildren();
				playEffect("levelUp");
				celebrate();
				return;
			}
			if (isHidden && now >= battle.startsAt) {
				isHidden = false;
				updateBoards();
				playEffect("start");
			}
			if (dealAt !== undefined && now >= dealAt) deal();
			showAttacks();
			for (const board of boards) board.tick(seconds);
		},
		getView() {
			const { winner, startsAt, endsAt } = battle;
			const isOver = winner !== null;
			const isDouble = now >= endsAt - DOUBLE_POINTS_MS;
			const perAttack = getMatchesPerAttack(battle, 0);
			return {
				count: isOver ? 0 : Math.max(0, Math.ceil(((startsAt - now) / COUNTDOWN_MS) * COUNTS)),
				// In steps, so the screen isn't drawn again on every frame
				timeLeft: Math.min(1, Math.max(0, Math.ceil((endsAt - now) / 250) / (ROUND_MS / 250))),
				isDouble,
				isSuddenDeath: now >= endsAt && !isOver,
				perAttack,
				seats: [0, 1].map((seat) => {
					const side = getSide(battle, seat);
					const { count } = getCombo(battle, seat, now);
					return {
						score: side.score,
						bestStreak: side.bestStreak,
						attacksSent: side.attacksSent,
						wrong: side.wrong,
						value: getMatchValue(battle, seat, now),
						charge: count % perAttack,
						level: Math.min(MAX_LEVEL, Math.floor(count / perAttack) + 1),
						attacks: getActiveAttacks(side, now).map(toShown),
						isLastStand: !isOver && isLastStand(battle, seat),
					};
				}) as [SeatView, SeatView],
				shares: getShares(battle).map(({ team, share }) => ({ color: team, share })),
				winner,
				isOver,
				tempo: isDouble ? DOUBLE_POINTS_TEMPO : 1,
			};
		},
		setStopped(value) {
			isStopped = value;
			updateBoards();
		},
		destroy() {
			removeEventListener("keydown", handleKeyDown);
			for (const board of boards) board.destroy();
		},
	};
}
