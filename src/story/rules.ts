/** Story mode rules: plain data and no screen, so robots can play thousands of rounds. Times are in seconds. */
import type { AttackKind, HeroPower } from "@/game/attacks";
export type Power = AttackKind | HeroPower;
/** What the King can borrow. */
export const BORROWED: Power[] = ["spin", "blink", "swap", "spotlight", "jitter"];
export type Goal =
	| { type: "race"; to: number }
	| { type: "clock"; to: number }
	| { type: "row"; to: number }
	| { type: "basket"; to: number; tip: number }
	| { type: "powers"; to: number; rivalTo: number }
	| { type: "fake"; to: number }
	| { type: "spark"; to: number }
	| { type: "boss"; lead: number; phases: { kinds: AttackKind[]; level: number }[] };
export type Level = {
	world: number;
	name: string;
	text: string;
	goal: Goal;
	symbols: number;
	seconds?: number;
	/** The rival's average seconds for each match. */
	pace?: number;
	/** On your disks for the whole level. */
	always?: { kind: AttackKind; level: number }[];
	slots?: number;
};
export type World = { key: string; name: string; boss: string; bossName: string; power: AttackKind; teaches: string };
export const WORLDS: World[] = [
	{
		key: "donut",
		name: "Donut dash",
		boss: "donut",
		bossName: "Dizzy",
		power: "spin",
		teaches: "Dizzy spins a rival's disks.",
	},
	{
		key: "flame",
		name: "Flame camp",
		boss: "flame",
		bossName: "Flick",
		power: "blink",
		teaches: "Flick makes a rival's symbols fade in and out.",
	},
	{
		key: "cherry",
		name: "Cherry pair",
		boss: "cherries",
		bossName: "The twins",
		power: "swap",
		teaches: "The twins make a rival's symbols trade places.",
	},
	{
		key: "eye",
		name: "Eye tower",
		boss: "eyeball",
		bossName: "Iris",
		power: "spotlight",
		teaches: "Iris turns out a rival's lights.",
	},
	{
		key: "plant",
		name: "Power plant",
		boss: "bolt",
		bossName: "Zap",
		power: "jitter",
		teaches: "Zap shakes a rival's disks.",
	},
	{ key: "king", name: "Crown castle", boss: "king", bossName: "The King", power: "crowd", teaches: "" },
];
const boss = (kind: AttackKind, level: number, lead: number): Goal => ({
	type: "boss",
	lead,
	phases: [{ kinds: [kind], level }],
});
export const LEVELS: Level[] = [
	{
		world: 0,
		name: "First to 3",
		text: "Find 3 matches before Dizzy does.",
		goal: { type: "race", to: 3 },
		symbols: 4,
		pace: 5.6,
	},
	{
		world: 0,
		name: "Beat the clock",
		text: "Find 7 matches before time runs out.",
		goal: { type: "clock", to: 7 },
		symbols: 4,
		seconds: 38,
	},
	{
		world: 0,
		name: "Boss: Dizzy",
		text: "Push the star all the way to Dizzy. Watch out, the disks spin.",
		goal: boss("spin", 1, 6),
		symbols: 5,
		pace: 4.6,
	},
	{
		world: 1,
		name: "First to 5",
		text: "Find 5 matches before Flick does.",
		goal: { type: "race", to: 5 },
		symbols: 5,
		pace: 4.8,
	},
	{
		world: 1,
		name: "4 in a row",
		text: "Find 4 matches in a row. A wrong tap starts you over.",
		goal: { type: "row", to: 4 },
		symbols: 6,
		seconds: 40,
	},
	{
		world: 1,
		name: "Boss: Flick",
		text: "Push the star to Flick. The symbols fade in and out.",
		goal: boss("blink", 1, 6),
		symbols: 5,
		pace: 4.2,
	},
	{
		world: 2,
		name: "Fill the basket",
		text: "Pick 8 cherries. A wrong tap tips 2 out.",
		goal: { type: "basket", to: 8, tip: 2 },
		symbols: 5,
		seconds: 58,
		always: [{ kind: "swap", level: 1 }],
	},
	{
		world: 2,
		name: "Find the fake",
		text: "Three disks share a symbol. Tap the disk that does not.",
		goal: { type: "fake", to: 5 },
		symbols: 4,
		seconds: 60,
	},
	{
		world: 2,
		name: "Boss: The twins",
		text: "Push the star to the twins. Symbols keep trading places.",
		goal: boss("swap", 2, 7),
		symbols: 6,
		pace: 4,
	},
	{
		world: 3,
		name: "First to 5 in the dark",
		text: "Find 5 matches before Iris does. You can only see where the light is.",
		goal: { type: "race", to: 5 },
		symbols: 5,
		pace: 7.8,
		always: [{ kind: "spotlight", level: 1 }],
	},
	{
		world: 3,
		name: "Use 3 powers",
		text: "Two matches charge a teammate. Use 3 powers before Iris finds 9.",
		goal: { type: "powers", to: 3, rivalTo: 9 },
		symbols: 5,
		pace: 3.6,
	},
	{
		world: 3,
		name: "Boss: Iris",
		text: "Push the star to Iris. The lights go out.",
		goal: boss("spotlight", 1, 7),
		symbols: 5,
		pace: 4.2,
	},
	{
		world: 4,
		name: "Hold the spark",
		text: "Whoever matched last holds the spark. Hold it for 15 seconds in all.",
		goal: { type: "spark", to: 15 },
		symbols: 5,
		pace: 5,
	},
	{
		world: 4,
		name: "Beat the clock",
		text: "Find 10 matches while everything shakes.",
		goal: { type: "clock", to: 10 },
		symbols: 5,
		seconds: 58,
		always: [{ kind: "jitter", level: 1 }],
	},
	{
		world: 4,
		name: "Boss: Zap",
		text: "Push the star to Zap. The disks shake harder.",
		goal: boss("jitter", 2, 8),
		symbols: 6,
		pace: 3.9,
	},
	{
		world: 5,
		name: "The King of Crowns",
		text: "He uses the powers you leave behind, so pick your three with care.",
		goal: { type: "boss", lead: 10, phases: [] },
		symbols: 6,
		pace: 3.5,
		slots: 3,
	},
];
export const isBoss = (level: Level) => level.goal.type === "boss";
export type Speed = "easy" | "medium" | "hard";
const SPEEDS: Record<Speed, { pace: number; time: number }> = {
	easy: { pace: 1.8, time: 1.9 },
	medium: { pace: 1, time: 1 },
	hard: { pace: 0.62, time: 0.72 },
};
/** What the King does depends on who stayed at home. */
export function getKingPhases(squad: Power[]): { kinds: AttackKind[]; level: number }[] {
	const left = WORLDS.slice(0, 5)
		.map(({ power }) => power)
		.filter((power) => !squad.includes(power));
	const [a = "wiggle", b = "crowd"] = left;
	return [
		{ kinds: [a], level: 1 },
		{ kinds: [b], level: 2 },
		{ kinds: [a, b], level: 2 },
	];
}
/** How much longer the rival needs while each power is on them. */
const SLOW: Partial<Record<Power, number>> = { spin: 1.9, blink: 2.1, swap: 1.9, spotlight: 2.3, jitter: 2.1 };
const POWER_SECONDS = 7,
	FREEZE_SECONDS = 4,
	/** Long enough for two finds, which is worth as much as seven seconds with fewer symbols. */
	CLUE_SECONDS = 4,
	NIGHT_SECONDS = 3,
	DECREE_SECONDS = 12,
	CHARGE = 3,
	ATTACK_SECONDS = 7,
	BOSS_SECONDS = 90;
/** The boss winds up for this long before an attack. A match (or a teammate's power) in that time blocks it. */
export const WARN_SECONDS = 1.2;
/** Seconds from one attack to the next warning-and-attack, and the same after a block. */
/** A new phase opens with a short tantrum, then an attack. */
const PHASE_GAP = 2.8;
const ATTACK_GAP = 5,
	BLOCK_GAP = 3.5;
export type Event =
	| { type: "rival" }
	| { type: "attack"; kinds: AttackKind[] }
	| { type: "attackEnds" }
	| { type: "warn"; kinds: AttackKind[] }
	| { type: "blocked"; kinds: AttackKind[] }
	| { type: "phase"; phase: number }
	| { type: "end" };
export type Round = ReturnType<typeof createRound>;
/** `help` is how many times in a row the player lost this level: each one slows the rival and the clock a little. */
export function createRound(
	level: Level,
	squad: Power[],
	{ speed = "medium" as Speed, help = 0, random = Math.random } = {},
) {
	const { goal } = level;
	const ease = 1 + Math.min(4, help) * 0.12;
	const pace = (level.pace ?? 0) * SPEEDS[speed].pace * ease;
	const hasClock = level.seconds !== undefined;
	const limit = hasClock
		? Math.round((level.seconds as number) * SPEEDS[speed].time * ease)
		: goal.type === "boss"
			? BOSS_SECONDS
			: 0;
	const phases = goal.type === "boss" ? (goal.phases.length ? goal.phases : getKingPhases(squad)) : [];
	const perCharge = goal.type === "powers" ? 2 : CHARGE;
	const state = {
		mine: 0,
		theirs: 0,
		wrong: 0,
		row: 0,
		used: 0,
		best: 0,
		time: limit,
		elapsed: 0,
		holder: null as null | "me" | "rival",
		/** Where the boss's star is: +lead is a win, -lead is a loss. */
		push: 0,
		phase: 0,
		freeze: 0,
		clear: 0,
		clue: 0,
		/** Everybody but the player is asleep. */
		night: 0,
		powers: squad.map((kind) => ({ kind, charge: 0, left: 0, as: kind })),
		attack: [] as { kind: AttackKind; level: number }[],
		attackLeft: 0,
		nextAttack: 6,
		isWarned: false,
		blocked: 0,
		won: null as null | boolean,
	};
	const nextPace = () => pace * (0.65 + random() * 0.7);
	/** Work left before the rival's next match. The first match gets a small head start. */
	let work = pace ? nextPace() + 1 : Number.POSITIVE_INFINITY;
	const end = (won: boolean): Event[] => {
		if (state.won === null) state.won = won;
		return [{ type: "end" }];
	};
	const getSlow = () =>
		state.powers.reduce((slow, { as, left }) => (left > 0 ? Math.max(slow, SLOW[as] ?? 1) : slow), 1);
	function check(): Event[] {
		if (state.won !== null) return [];
		const { mine, theirs, push } = state;
		if (goal.type === "race") {
			if (mine >= goal.to) return end(true);
			if (theirs >= goal.to) return end(false);
		}
		if ((goal.type === "clock" || goal.type === "basket" || goal.type === "fake") && mine >= goal.to) return end(true);
		if (goal.type === "row" && state.row >= goal.to) return end(true);
		if (goal.type === "powers") {
			if (state.used >= goal.to) return end(true);
			if (theirs >= goal.rivalTo) return end(false);
		}
		if (goal.type === "spark") {
			if (mine >= goal.to) return end(true);
			if (theirs >= goal.to) return end(false);
		}
		if (goal.type === "boss") {
			if (push >= goal.lead) return end(true);
			if (push <= -goal.lead) return end(false);
			const phase = Math.max(
				state.phase,
				Math.min(phases.length - 1, Math.floor((Math.max(0, push) / goal.lead) * phases.length)),
			);
			if (phase > state.phase) {
				state.phase = phase;
				if (!state.isWarned) state.nextAttack = Math.min(state.nextAttack, PHASE_GAP);
				return [{ type: "phase", phase }];
			}
		}
		return [];
	}
	/** Interrupts the boss's wind-up, so the attack never comes. */
	function block(): Event[] {
		const now = phases[state.phase];
		if (!now || !state.isWarned || state.attack.length) return [];
		state.isWarned = false;
		state.nextAttack = BLOCK_GAP;
		state.blocked += 1;
		return [{ type: "blocked", kinds: now.kinds }];
	}
	/** Matches count double while a boss's attack is on you, so fighting through it pays. */
	const getValue = () => (goal.type === "boss" && state.attack.length ? 2 : 1);
	return {
		state,
		limit,
		pace,
		phases,
		perCharge,
		getValue,
		match(): Event[] {
			if (state.won !== null) return [];
			const value = getValue(),
				blocked = block();
			state.row += 1;
			state.best = Math.max(state.best, state.row);
			if (goal.type === "spark") state.holder = "me";
			else state.mine += 1;
			if (goal.type === "boss") state.push += value;
			// Everybody who isn't busy gets some charge
			for (const power of state.powers) if (power.left <= 0) power.charge = Math.min(perCharge, power.charge + 1);
			return [...blocked, ...check()];
		},
		miss(): Event[] {
			if (state.won !== null) return [];
			state.wrong += 1;
			state.row = 0;
			if (goal.type === "basket") state.mine = Math.max(0, state.mine - goal.tip);
			if (goal.type === "boss") state.push -= 1;
			return check();
		},
		use(index: number): Event[] | undefined {
			const power = state.powers[index];
			if (!power || power.charge < perCharge || power.left > 0 || state.won !== null) return undefined;
			power.charge = 0;
			state.used += 1;
			power.as = power.kind === "decree" ? (BORROWED[Math.floor(random() * BORROWED.length)] ?? "spin") : power.kind;
			if (power.kind === "clear") {
				state.clear = POWER_SECONDS;
				power.left = POWER_SECONDS;
			} else if (power.kind === "clue") {
				state.clue = CLUE_SECONDS;
				power.left = CLUE_SECONDS;
			} else if (power.kind === "night") {
				state.night = NIGHT_SECONDS;
				power.left = NIGHT_SECONDS;
				return [...block(), ...check()];
			} else if (hasClock) {
				state.freeze = FREEZE_SECONDS;
				power.left = FREEZE_SECONDS;
			} else {
				// The King can't choose, so what he borrows lasts longer
				power.left = power.kind === "decree" ? DECREE_SECONDS : POWER_SECONDS;
				return [...block(), ...check()];
			}
			return check();
		},
		tick(seconds: number): Event[] {
			if (state.won !== null) return [];
			const events: Event[] = [];
			state.elapsed += seconds;
			for (const power of state.powers) power.left = Math.max(0, power.left - seconds);
			state.clear = Math.max(0, state.clear - seconds);
			state.clue = Math.max(0, state.clue - seconds);
			const isAsleep = state.night > 0;
			state.night = Math.max(0, state.night - seconds);
			if (isAsleep) {
				/* the clock waits too */
			} else if (state.freeze > 0) state.freeze = Math.max(0, state.freeze - seconds);
			else if (limit) state.time = Math.max(0, state.time - seconds);
			if (goal.type === "spark" && state.holder) {
				if (state.holder === "me") state.mine += seconds;
				else if (!isAsleep) state.theirs += seconds;
			}
			if (!isAsleep) work -= seconds / getSlow();
			if (work <= 0) {
				work = nextPace();
				if (goal.type === "spark") state.holder = "rival";
				else state.theirs += 1;
				if (goal.type === "boss") state.push -= 1;
				events.push({ type: "rival" });
			}
			const now = phases[state.phase];
			if (now) {
				if (state.attack.length) {
					state.attackLeft -= seconds;
					if (state.attackLeft <= 0) {
						state.attack = [];
						state.nextAttack = ATTACK_GAP;
						state.isWarned = false;
						events.push({ type: "attackEnds" });
					}
				} else if (!isAsleep) {
					state.nextAttack -= seconds;
					if (!state.isWarned && state.nextAttack <= WARN_SECONDS) {
						state.isWarned = true;
						events.push({ type: "warn", kinds: now.kinds });
					}
					if (state.nextAttack <= 0) {
						state.attack = now.kinds.map((kind) => ({ kind, level: now.level }));
						state.attackLeft = ATTACK_SECONDS;
						events.push({ type: "attack", kinds: now.kinds });
					}
				}
			}
			events.push(...check());
			if (state.won === null && limit && state.time <= 0) events.push(...end(goal.type === "boss" && state.push > 0));
			return events;
		},
		/** One star for winning, one for hardly any wrong taps, one for winning with room to spare. */
		getStars() {
			if (!state.won) return { won: false, careful: false, fast: false, count: 0 };
			const careful = state.wrong <= 1;
			const fast =
				goal.type === "boss"
					? state.time > BOSS_SECONDS * 0.4
					: goal.type === "powers"
						? state.theirs <= 5
						: goal.type === "race" || goal.type === "spark"
							? state.theirs <= goal.to / 2
							: state.time >= limit * 0.3;
			return { won: true, careful, fast, count: 1 + Number(careful) + Number(fast) };
		},
	};
}
