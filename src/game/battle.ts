import { ATTACKS, type AttackKind, getBadgeSvg } from "./attacks";
import { playEffect } from "./audio";
import { Board } from "./board";
import type { DiskData, Point } from "./deal";
import { celebrate, getEffectsLayer, showPoints } from "./effects";
import styles from "./effects.module.scss";
import { boo, cheer } from "./feedback";
import type { Game, GameView } from "./game";
import { between } from "./random";
import {
	applyMatch,
	applyMiss,
	type Battle,
	createBattle,
	DOUBLE_POINTS_MS,
	FLIGHT_MS,
	getActiveAttacks,
	getMatchValue,
	getSide,
	type IncomingAttack,
	otherPlayer,
	type PlayerIndex,
	type Side,
	settle,
} from "./rules";
import { BATTLE, type Difficulty } from "./settings";

const COUNTS = 3;
const COMPUTER_COUNTDOWN_MS = 1_800;
const DOUBLE_POINTS_TEMPO = 1.15;

export type ShownAttack = { kind: AttackKind; isMega: boolean; endsAt: number; duration: number };
export type SideView = { score: number; bestStreak: number; attacksSent: number; foughtBack: number; wrong: number };
export type BattleView = GameView & {
	count: number;
	seconds: number;
	isDouble: boolean;
	isSuddenDeath: boolean;
	me: SideView;
	rival: SideView;
	/** Points the player's next match is worth. */
	value: number;
	/** When each recent quick match happened. Three launch an attack. */
	quickMatches: number[];
	quickMs: number;
	/** Attacks in the air towards the player, on the player, in the air towards the rival, and on the rival. */
	incoming: ShownAttack[];
	active: ShownAttack[];
	sent: ShownAttack[];
	onRival: ShownAttack[];
	hasWon: boolean;
};

const EMPTY_SIDE: SideView = { score: 0, bestStreak: 0, attacksSent: 0, foughtBack: 0, wrong: 0 };
export const INITIAL_BATTLE_VIEW: BattleView = {
	count: COUNTS,
	seconds: 90,
	isDouble: false,
	isSuddenDeath: false,
	me: EMPTY_SIDE,
	rival: EMPTY_SIDE,
	value: 1,
	quickMatches: [],
	quickMs: 5_000,
	incoming: [],
	active: [],
	sent: [],
	onRival: [],
	hasWon: false,
	isOver: false,
};

const toShown = ({ kind, isMega, landsAt, endsAt }: IncomingAttack): ShownAttack => ({
	kind,
	isMega,
	endsAt,
	duration: endsAt - landsAt,
});
/** A repeated attack prolongs the one already there, so each kind shows once, with its latest end. */
const showActive = (side: Side, now: number) => [
	...new Map(getActiveAttacks(side, now).map((attack) => [attack.kind, toShown(attack)])).values(),
];
const toSideView = ({ score, bestStreak, attacksSent, foughtBack, wrong }: SideView): SideView => ({
	score,
	bestStreak,
	attacksSent,
	foughtBack,
	wrong,
});

type TableOptions = {
	stage: HTMLElement;
	rivalStage: HTMLElement;
	symbolsPerDisk: number;
	battle: Battle;
	player: PlayerIndex;
	countdownMs: number;
	isRivalRemote: boolean;
	onMatch: (point: Point, symbol: number) => void;
	onMiss: (point: Point) => void;
	onRivalMatch?: () => void;
	onDeal?: () => void;
};

/** Draws a battle: both boards, the attacks flying between them and what is on each side. */
function createTable(options: TableOptions) {
	const { player, countdownMs } = options;
	const rivalPlayer = otherPlayer(player);
	const seen = new Map<string, "flying" | "landed">();
	let isStopped = false;
	let isHidden = true;
	let wasOver = false;

	const mine = new Board(options.stage, {
		symbolsPerDisk: options.symbolsPerDisk,
		onMatch: options.onMatch,
		onMiss: options.onMiss,
		onDeal: options.onDeal,
	});
	const rival = new Board(options.rivalStage, {
		symbolsPerDisk: options.symbolsPerDisk,
		isMini: true,
		isRemote: options.isRivalRemote,
		onMatch: options.onRivalMatch,
	});
	const boards = [mine, rival];
	const getBoard = (side: PlayerIndex) => (side === player ? mine : rival);

	function fly(target: PlayerIndex, { kind, isMega, landsAt }: IncomingAttack, now: number) {
		const from = getBoard(otherPlayer(target)).element.getBoundingClientRect();
		const to = getBoard(target).element.getBoundingClientRect();
		const badge = document.createElement("div");
		badge.className = styles.shot ?? "";
		badge.dataset.mega = String(isMega);
		badge.innerHTML = getBadgeSvg(kind);
		getEffectsLayer().append(badge);
		const middle = ({ x, y, width, height }: DOMRect) => ({ x: x + width / 2, y: y + height / 2 });
		const [start, end] = [middle(from), middle(to)];
		const frames = Array.from({ length: 13 }, (_, index) => {
			const progress = index / 12;
			const arc = Math.sin(progress * Math.PI);
			const x = start.x + (end.x - start.x) * progress;
			const y = start.y + (end.y - start.y) * progress - arc * 90;
			return {
				transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${progress * 360}deg) scale(${0.8 + arc * 0.8})`,
			};
		});
		const animation = badge.animate(frames, { duration: FLIGHT_MS });
		animation.currentTime = Math.max(0, FLIGHT_MS - (landsAt - now));
		animation.onfinish = () => badge.remove();
		playEffect(target === player ? "select" : "levelUp");
	}

	function land(target: PlayerIndex) {
		const board = getBoard(target);
		board.shake(false);
		playEffect(target === player ? "incorrect" : "correct");
		if (target === player) return;
		const { x, y, width, height } = board.element.getBoundingClientRect();
		showPoints(x + width / 2, y + height / 2, "+1");
	}

	/** Starts, lands and ends attacks to match the rules' view of the battle. */
	function showAttacks(battle: Battle, now: number) {
		for (const side of [0, 1] as const) {
			const { attacks } = getSide(battle, side);
			for (const attack of attacks) {
				const key = `${side}-${attack.kind}-${attack.landsAt}`;
				if (!seen.has(key)) {
					seen.set(key, "flying");
					if (attack.landsAt > now) fly(side, attack, now);
				}
				if (attack.landsAt <= now && seen.get(key) === "flying") {
					seen.set(key, "landed");
					land(side);
				}
			}
			getBoard(side).setAttacks(getActiveAttacks(getSide(battle, side), now).map(({ kind }) => kind));
		}
	}

	function updateBoards() {
		mine.setStopped(isStopped || isHidden);
		// The rival's disks stay on show next to the results
		rival.setStopped((isStopped || isHidden) && !wasOver);
	}

	return {
		mine,
		rival,
		tick(battle: Battle, now: number, seconds: number) {
			const shouldHide = now < battle.startsAt || battle.winner !== null;
			if (shouldHide !== isHidden) {
				isHidden = shouldHide;
				updateBoards();
				if (!shouldHide) playEffect("start");
			}
			if (battle.winner !== null) {
				if (wasOver) return;
				wasOver = true;
				updateBoards();
				getEffectsLayer().replaceChildren();
				playEffect(battle.winner === player ? "levelUp" : "incorrect");
				if (battle.winner === player) celebrate();
				return;
			}
			showAttacks(battle, now);
			for (const board of boards) board.tick(seconds);
		},
		getView(battle: Battle, now: number, pendingPoints = 0): BattleView {
			const me = getSide(battle, player);
			const rivalSide = getSide(battle, rivalPlayer);
			const msLeft = battle.endsAt - now;
			const isOver = battle.winner !== null;
			const isDouble = msLeft <= DOUBLE_POINTS_MS;
			const count = Math.ceil(((battle.startsAt - now) / countdownMs) * COUNTS);
			return {
				count: isOver ? 0 : Math.min(COUNTS, Math.max(0, count)),
				seconds: Math.min(90, Math.max(0, Math.ceil(msLeft / 1000))),
				isDouble,
				isSuddenDeath: msLeft <= 0 && !isOver,
				me: { ...toSideView(me), score: Math.max(0, me.score + (isOver ? 0 : pendingPoints)) },
				rival: toSideView(rivalSide),
				value: getMatchValue(battle, player, now),
				quickMatches: me.quickMatches.filter((time) => now - time < battle.quickMs),
				quickMs: battle.quickMs,
				incoming: me.attacks.filter(({ landsAt }) => landsAt > now).map(toShown),
				active: showActive(me, now),
				sent: rivalSide.attacks.filter(({ landsAt }) => landsAt > now).map(toShown),
				onRival: showActive(rivalSide, now),
				hasWon: battle.winner === player,
				isOver,
				tempo: isDouble ? DOUBLE_POINTS_TEMPO : 1,
			};
		},
		setStopped(value: boolean) {
			isStopped = value;
			updateBoards();
		},
		destroy() {
			for (const board of boards) board.destroy();
		},
	};
}

type Stages = { stage: HTMLElement; rivalStage: HTMLElement };

const getPointsStyle = (battle: Battle, player: PlayerIndex, now: number) =>
	getActiveAttacks(getSide(battle, player), now).length > 0 ? "bonus" : "good";

/** Battle against a computer rival. The whole game runs in this browser. */
export function createComputerBattle({ stage, rivalStage }: Stages, difficulty: Difficulty): Game<BattleView> {
	const { symbols, quickMs, rival } = BATTLE[difficulty];
	const ME = 0;
	const RIVAL = 1;
	let now = 0;
	let battle = createBattle(COMPUTER_COUNTDOWN_MS, quickMs);
	let nextMoveIn = rival.pace * 1.2;

	const table = createTable({
		stage,
		rivalStage,
		symbolsPerDisk: symbols,
		battle,
		player: ME,
		countdownMs: COMPUTER_COUNTDOWN_MS,
		isRivalRemote: false,
		onMatch(point) {
			const style = getPointsStyle(battle, ME, now);
			const result = applyMatch(battle, ME, now);
			battle = result.battle;
			cheer(point, `+${result.points}`, style);
		},
		onMiss(point) {
			battle = applyMiss(battle, ME, now);
			boo(point, "-1");
		},
		onRivalMatch() {
			battle = applyMatch(battle, RIVAL, now).battle;
		},
	});

	function moveRival(seconds: number) {
		if (table.rival.isLocked) return;
		const slowed = getActiveAttacks(getSide(battle, RIVAL), now).reduce(
			(slow, { kind }) => slow * ATTACKS[kind].slow,
			1,
		);
		nextMoveIn -= seconds / slowed;
		if (nextMoveIn > 0) return;
		nextMoveIn = rival.pace * between(0.45, 1.55);
		if (Math.random() >= rival.miss) {
			table.rival.playMatch();
			return;
		}
		table.rival.shake();
		battle = applyMiss(battle, RIVAL, now);
	}

	return {
		tick(seconds) {
			now += seconds * 1000;
			battle = settle(battle, now);
			if (now >= battle.startsAt && battle.winner === null) moveRival(seconds);
			// After the rival's move, so a winning move ends the battle on screen in the same frame
			table.tick(battle, now, seconds);
		},
		getView: () => table.getView(battle, now),
		setStopped: table.setStopped,
		destroy: table.destroy,
	};
}

export type OnlineMoves = {
	getNow: () => number;
	/** Each resolves once the server's battle includes the move. */
	sendMatch: (symbol: number, disks: DiskData[]) => Promise<void>;
	sendMiss: () => Promise<void>;
	sendDeal: (disks: DiskData[]) => Promise<void>;
	askIfOver: () => void;
};
export type OnlineBattle = Game<BattleView> & {
	setBattle: (battle: Battle) => void;
	showRivalDisks: (disks: DiskData[]) => void;
};

/**
 * Battle against another person. The server keeps score and picks the attacks. The player's
 * own points show right away, and settle when the server confirms them.
 */
export function createOnlineBattle(
	{ stage, rivalStage }: Stages,
	{
		difficulty,
		player,
		moves,
		...rest
	}: {
		difficulty: Difficulty;
		player: PlayerIndex;
		battle: Battle;
		countdownMs: number;
		moves: OnlineMoves;
	},
): OnlineBattle {
	let battle = rest.battle;
	let pendingPoints = 0;

	async function settlePoints(points: number, move: Promise<void>) {
		pendingPoints += points;
		try {
			await move;
		} catch {
			// The server saw different disks, so send it the ones on screen
			await moves.sendDeal(table.mine.data).catch(() => undefined);
		} finally {
			pendingPoints -= points;
		}
	}

	const table = createTable({
		stage,
		rivalStage,
		symbolsPerDisk: BATTLE[difficulty].symbols,
		battle,
		player,
		countdownMs: rest.countdownMs,
		isRivalRemote: true,
		onMatch(point, symbol) {
			const now = moves.getNow();
			const points = getMatchValue(battle, player, now);
			cheer(point, `+${points}`, getPointsStyle(battle, player, now));
			void settlePoints(points, moves.sendMatch(symbol, table.mine.data));
		},
		onMiss(point) {
			boo(point, "-1");
			void settlePoints(-1, moves.sendMiss());
		},
		onDeal() {
			void moves.sendDeal(table.mine.data).catch(() => undefined);
		},
	});
	void moves.sendDeal(table.mine.data).catch(() => undefined);

	return {
		tick(seconds) {
			const now = moves.getNow();
			table.tick(battle, now, seconds);
			if (battle.winner === null && settle(battle, now).winner !== null) moves.askIfOver();
		},
		getView() {
			const now = moves.getNow();
			// Landed attacks score here right away. Only the server says who has won
			return table.getView({ ...settle(battle, now), winner: battle.winner }, now, pendingPoints);
		},
		setStopped: table.setStopped,
		destroy: table.destroy,
		setBattle(next) {
			battle = next;
		},
		showRivalDisks: (disks) => table.rival.show(disks),
	};
}
