import { ATTACKS, type AttackKind, getBadgeSvg } from "./attacks";
import { getComboPitch, playEffect, playIncoming, playRivalCombo } from "./audio";
import type { BeamShare } from "./beam";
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
	getCombo,
	getMatchesPerAttack,
	getMatchValue,
	getShares,
	getSide,
	type IncomingAttack,
	isLastStand,
	settle,
} from "./rules";
import { BATTLE, type Difficulty, type Rival } from "./settings";

const COUNTS = 3;
const COMPUTER_COUNTDOWN_MS = 1_800;
const DOUBLE_POINTS_TEMPO = 1.15;
/** A rival's combo is worth a warning from its second match. */
const COMBO_TO_HEAR = 2;

export type ShownAttack = { kind: AttackKind; level: number; from: number; endsAt: number; duration: number };
export type PlayerView = {
	team: number;
	score: number;
	bestStreak: number;
	attacksSent: number;
	foughtBack: number;
	wrong: number;
	isOut: boolean;
	/** What is on them, and how long their team's combo is. */
	attacks: ShownAttack[];
	combo: number;
};
export type BattleView = GameView & {
	count: number;
	seconds: number;
	isDouble: boolean;
	/** The player's team is about to lose, and its matches count double. */
	isLastStand: boolean;
	isSuddenDeath: boolean;
	/** Which of the players this screen belongs to. */
	me: number;
	players: PlayerView[];
	/** The bar, from left to right. The player's own team is always on the left. */
	shares: BeamShare[];
	/** Points the player's next match is worth. */
	value: number;
	/** The team's running combo: how many matches so far, how many launch an attack, and when it runs out. */
	combo: { count: number; perAttack: number; lastAt: number; ms: number };
	/** Attacks in the air towards the player, and ones the player's team has in the air. */
	incoming: ShownAttack[];
	sent: (ShownAttack & { target: number })[];
	hasWon: boolean;
	winner: number | null;
};

export const createInitialBattleView = (teams: readonly number[], me = 0): BattleView => {
	const battle = createBattle(0, 1, [...teams]);
	return {
		count: COUNTS,
		seconds: 90,
		isDouble: false,
		isLastStand: false,
		isSuddenDeath: false,
		me,
		players: battle.sides.map((side) => ({ ...side, attacks: [], combo: 0 })),
		shares: getBeamShares(battle, me),
		value: getMatchValue(battle, me, 0),
		combo: { count: 0, perAttack: getMatchesPerAttack(battle, me), lastAt: 0, ms: 1 },
		incoming: [],
		sent: [],
		hasWon: false,
		winner: null,
		isOver: false,
	};
};

const toShown = ({ kind, level, from, landsAt, endsAt }: IncomingAttack): ShownAttack => ({
	kind,
	level,
	from,
	endsAt,
	duration: endsAt - landsAt,
});
/** Teams keep their color on every screen, with the player's own team first. */
function getBeamShares(battle: Battle, me: number): BeamShare[] {
	const { team: mine } = getSide(battle, me);
	const shares = getShares(battle).map(({ team, share }) => ({ color: team, share }));
	return [...shares.filter(({ color }) => color === mine), ...shares.filter(({ color }) => color !== mine)];
}

type TableOptions = {
	/** Where each player's disks go, in the same order as the battle's sides. */
	stages: HTMLElement[];
	symbolsPerDisk: number;
	battle: Battle;
	me: number;
	countdownMs: number;
	areOthersRemote: boolean;
	onMatch: (point: Point, symbol: number) => void;
	onMiss: (point: Point) => void;
	onOtherMatch?: (player: number) => void;
	onDeal?: () => void;
};

/** Draws a battle: every board, the attacks flying between them and what is on each of them. */
function createTable(options: TableOptions) {
	const { me, countdownMs, stages, symbolsPerDisk } = options;
	const seen = new Map<string, "flying" | "landed">();
	const heard = new Map<number, number>();
	const myTeam = getSide(options.battle, me).team;
	let isStopped = false;
	let isHidden = true;
	let wasOver = false;

	const boards = stages.map(
		(stage, player) =>
			new Board(
				stage,
				player === me
					? { symbolsPerDisk, onMatch: options.onMatch, onMiss: options.onMiss, onDeal: options.onDeal }
					: {
							symbolsPerDisk,
							isMini: true,
							isRemote: options.areOthersRemote,
							onMatch: () => options.onOtherMatch?.(player),
						},
			),
	);
	const getBoard = (player: number) => boards[player] as Board;
	const mine = getBoard(me);

	function fly(target: number, { kind, level, from: sender, landsAt }: IncomingAttack, now: number) {
		const from = getBoard(sender).element.getBoundingClientRect();
		const to = getBoard(target).element.getBoundingClientRect();
		const badge = document.createElement("div");
		badge.className = styles.shot ?? "";
		badge.dataset.level = String(level);
		badge.innerHTML = getBadgeSvg(kind, level);
		getEffectsLayer().append(badge);
		const middle = ({ x, y, width, height }: DOMRect) => ({ x: x + width / 2, y: y + height / 2 });
		const [start, end] = [middle(from), middle(to)];
		// Attacks between two other players stay small, so they never cover the player's own disks
		const size = sender === me || target === me ? 1 : 0.5;
		const frames = Array.from({ length: 13 }, (_, index) => {
			const progress = index / 12;
			const arc = Math.sin(progress * Math.PI);
			const x = start.x + (end.x - start.x) * progress;
			const y = start.y + (end.y - start.y) * progress - arc * 90 * size;
			return {
				transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${progress * 360}deg) scale(${(0.8 + arc * 0.8) * size})`,
			};
		});
		const animation = badge.animate(frames, { duration: FLIGHT_MS });
		animation.currentTime = Math.max(0, FLIGHT_MS - (landsAt - now));
		animation.onfinish = () => badge.remove();
		if (target === me) playIncoming(level);
		else if (getSide(options.battle, sender).team === myTeam) playEffect("levelUp", (level - 1) * 3);
	}

	function land(target: number, { level, from }: IncomingAttack) {
		const board = getBoard(target);
		board.shake(false);
		if (target === me) playEffect("incorrect", (1 - level) * 3);
		if (from !== me) return;
		playEffect("correct");
		const { x, y, width, height } = board.element.getBoundingClientRect();
		showPoints(x + width / 2, y + height / 2, `+${level}`);
	}

	/** Starts, lands and ends attacks to match the rules' view of the battle. */
	function showAttacks(battle: Battle, now: number) {
		for (const [player, side] of battle.sides.entries()) {
			for (const attack of side.attacks) {
				const key = `${player}-${attack.from}-${attack.kind}-${attack.landsAt}`;
				if (!seen.has(key)) {
					seen.set(key, "flying");
					if (attack.landsAt > now) fly(player, attack, now);
				}
				if (attack.landsAt <= now && seen.get(key) === "flying") {
					seen.set(key, "landed");
					land(player, attack);
				}
			}
			getBoard(player).setAttacks(getActiveAttacks(side, now));
		}
	}

	/** Every match in a rival's combo sounds higher than the last. */
	function hearCombos(battle: Battle) {
		for (const { team, count } of battle.combos) {
			if (team !== myTeam && count > (heard.get(team) ?? 0) && count >= COMBO_TO_HEAR) playRivalCombo(count);
			heard.set(team, count);
		}
	}

	function updateBoards() {
		mine.setStopped(isStopped || isHidden);
		// Everybody else's disks stay on show next to the results
		for (const board of boards) if (board !== mine) board.setStopped((isStopped || isHidden) && !wasOver);
	}

	return {
		mine,
		getBoard,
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
				playEffect(battle.winner === myTeam ? "levelUp" : "incorrect");
				if (battle.winner === myTeam) celebrate();
				return;
			}
			showAttacks(battle, now);
			hearCombos(battle);
			for (const board of boards) board.tick(seconds);
		},
		getView(battle: Battle, now: number, pendingPoints = 0): BattleView {
			const msLeft = battle.endsAt - now;
			const isOver = battle.winner !== null;
			const isDouble = msLeft <= DOUBLE_POINTS_MS;
			const count = Math.ceil(((battle.startsAt - now) / countdownMs) * COUNTS);
			const combo = getCombo(battle, me, now);
			const inTheAir = battle.sides.flatMap(({ attacks }, target) =>
				attacks.filter(({ landsAt }) => landsAt > now).map((attack) => ({ ...toShown(attack), target })),
			);
			return {
				count: isOver ? 0 : Math.min(COUNTS, Math.max(0, count)),
				seconds: Math.min(90, Math.max(0, Math.ceil(msLeft / 1000))),
				isDouble,
				isLastStand: !isOver && isLastStand(battle, me),
				isSuddenDeath: msLeft <= 0 && !isOver,
				me,
				players: battle.sides.map((side, player) => ({
					team: side.team,
					score: Math.max(0, side.score + (player === me && !isOver ? pendingPoints : 0)),
					bestStreak: side.bestStreak,
					attacksSent: side.attacksSent,
					foughtBack: side.foughtBack,
					wrong: side.wrong,
					isOut: side.isOut,
					attacks: getActiveAttacks(side, now).map(toShown),
					combo: getCombo(battle, player, now).count,
				})),
				shares: getBeamShares(battle, me),
				value: getMatchValue(battle, me, now),
				combo: {
					count: combo.count,
					perAttack: getMatchesPerAttack(battle, me),
					lastAt: combo.lastAt,
					ms: battle.comboMs,
				},
				incoming: inTheAir.filter(({ target }) => target === me),
				sent: inTheAir.filter(({ from }) => getSide(battle, from).team === myTeam),
				hasWon: battle.winner === myTeam,
				winner: battle.winner,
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

/** The pop of a match: worth more under attack, and higher with every match in the combo. */
function cheerMatch(battle: Battle, player: number, now: number, point: Point, points: number) {
	const isUnderAttack = getActiveAttacks(getSide(battle, player), now).length > 0;
	const { count } = getCombo(battle, player, now);
	cheer(point, `+${points}`, isUnderAttack ? "bonus" : "good", getComboPitch(count + 1));
}

/** Points for the results: a team's points together. */
export const getViewTeamScore = ({ players }: BattleView, team: number) =>
	players.reduce((total, player) => total + (player.team === team ? player.score : 0), 0);

/** Battle against computer players. The whole game runs in this browser. */
export function createComputerBattle(
	stages: HTMLElement[],
	{ difficulty, teams, rivals }: { difficulty: Difficulty; teams: readonly number[]; rivals: Rival[] },
): Game<BattleView> {
	const { symbols, comboMs } = BATTLE[difficulty];
	const ME = 0;
	let now = 0;
	let battle = createBattle(COMPUTER_COUNTDOWN_MS, comboMs, [...teams]);
	const computers = rivals.map((rival, index) => ({
		...rival,
		player: index + 1,
		nextMoveIn: rival.pace * between(1, 1.4),
	}));

	const table = createTable({
		stages,
		symbolsPerDisk: symbols,
		battle,
		me: ME,
		countdownMs: COMPUTER_COUNTDOWN_MS,
		areOthersRemote: false,
		onMatch(point) {
			const before = battle;
			const result = applyMatch(battle, ME, now);
			battle = result.battle;
			cheerMatch(before, ME, now, point, result.points);
		},
		onMiss(point) {
			battle = applyMiss(battle, ME, now);
			boo(point, "-1");
		},
		onOtherMatch(player) {
			battle = applyMatch(battle, player, now).battle;
		},
	});

	function move(computer: (typeof computers)[number], seconds: number) {
		const board = table.getBoard(computer.player);
		if (board.isLocked) return;
		const slowed = getActiveAttacks(getSide(battle, computer.player), now).reduce(
			(slow, { kind, level }) => slow * (1 + (ATTACKS[kind].slow - 1) * (0.6 + level * 0.4)),
			1,
		);
		computer.nextMoveIn -= seconds / slowed;
		if (computer.nextMoveIn > 0) return;
		computer.nextMoveIn = computer.pace * between(0.45, 1.55);
		if (Math.random() >= computer.miss) {
			board.playMatch();
			return;
		}
		board.shake();
		battle = applyMiss(battle, computer.player, now);
	}

	return {
		tick(seconds) {
			now += seconds * 1000;
			battle = settle(battle, now);
			for (const computer of computers) {
				if (now >= battle.startsAt && battle.winner === null) move(computer, seconds);
			}
			// After everyone's moves, so a winning move ends the battle on screen in the same frame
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
	showDisks: (player: number, disks: DiskData[]) => void;
};

/**
 * Battle against other people. The server keeps score and picks the attacks. The player's
 * own points show right away, and settle when the server confirms them.
 */
export function createOnlineBattle(
	stages: HTMLElement[],
	{
		difficulty,
		me,
		moves,
		...rest
	}: {
		difficulty: Difficulty;
		me: number;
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
		stages,
		symbolsPerDisk: BATTLE[difficulty].symbols,
		battle,
		me,
		countdownMs: rest.countdownMs,
		areOthersRemote: true,
		onMatch(point, symbol) {
			const now = moves.getNow();
			const points = getMatchValue(battle, me, now);
			cheerMatch(battle, me, now, point, points);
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
		showDisks: (player, disks) => table.getBoard(player).show(disks),
	};
}
