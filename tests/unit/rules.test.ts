import { describe, expect, it } from "vitest";
import { SAME_SCREEN_ATTACKS } from "@/game/attacks";
import {
	applyLeave,
	applyMatch,
	applyMiss,
	type Battle,
	createBattle,
	FLIGHT_MS,
	getActiveAttacks,
	getDiskSize,
	getGoal,
	getMatchValue,
	getShares,
	getSide,
	MAX_ATTACKS_AT_ONCE,
	MAX_LEVEL,
	ROUND_MS,
	settle,
} from "@/game/rules";

const COMBO_MS = 5_000;
const start = (teams = [0, 1]) => createBattle(0, COMBO_MS, teams);
/** Makes one match at each time. */
const matchAt = (battle: Battle, player: number, times: number[], random?: () => number) =>
	times.reduce((current, time) => applyMatch(current, player, time, random).battle, battle);
const quickly = (count: number, from = 0) => Array.from({ length: count }, (_, index) => from + index * 100);
const withScores = (battle: Battle, scores: number[]): Battle => ({
	...battle,
	sides: battle.sides.map((side, player) => ({ ...side, score: scores[player] ?? 0 })),
});
const countAttacks = (battle: Battle) => battle.sides.map(({ attacks }) => attacks.length);

describe("battle rules", () => {
	it("launches an attack after three fast matches", () => {
		expect(countAttacks(matchAt(start(), 0, [0, COMBO_MS, COMBO_MS * 2]))).toEqual([0, 0]);

		const fast = matchAt(start(), 0, [0, 1_000, 2_000]);
		expect(countAttacks(fast)).toEqual([0, 1]);
		expect(getSide(fast, 0).attacksSent).toBe(1);
	});

	it("sends stronger attacks the longer a combo runs, and starts over after a miss", () => {
		const levels = getSide(matchAt(start(), 0, quickly(9)), 1).attacks.map(({ level }) => level);
		expect(levels).toEqual([1, 2, 3]);

		const missed = matchAt(applyMiss(matchAt(start(), 0, quickly(3)), 0, 400), 0, quickly(3, 500));
		expect(getSide(missed, 1).attacks.at(-1)?.level).toBe(1);
	});

	it("scores the attack's level when it lands, once", () => {
		const landed = settle(matchAt(start(), 0, [0, 1_000, 2_000]), 2_000 + FLIGHT_MS);
		expect(getSide(landed, 0).score).toBe(4);
		expect(getSide(settle(landed, 5_000), 0).score).toBe(4);
		expect(getActiveAttacks(getSide(landed, 1), 4_000)).toHaveLength(1);
	});

	it("pays more for matches made under attack", () => {
		let battle = matchAt(start(), 0, [0, 1_000, 2_000]);
		const points = [3_500, 4_000, 4_500].map((time) => {
			const result = applyMatch(battle, 1, time);
			battle = result.battle;
			return result.points;
		});
		expect(points).toEqual([2, 2, 3]);
		expect(getSide(battle, 1).foughtBack).toBe(3);
	});

	it("makes an attack stronger once a player has as many as fit", () => {
		// Combos far enough apart to stay at level 1, close enough for the attacks to overlap
		let battle = withScores(start(), [0, 0]);
		for (const from of [0, 2_000, 4_000, 6_000]) {
			battle = matchAt(battle, 0, quickly(3, from));
			battle = applyMiss(battle, 0, from + 300);
		}
		const { attacks } = getSide(battle, 1);
		expect(new Set(attacks.map(({ kind }) => kind)).size).toBe(MAX_ATTACKS_AT_ONCE);
		expect(attacks.map(({ level }) => level)).toEqual([1, 1, 1, 2]);
		expect(Math.max(...attacks.map(({ level }) => level))).toBeLessThanOrEqual(MAX_LEVEL);
		expect(getActiveAttacks(getSide(battle, 1), 7_500).map(({ level }) => level)).toContain(2);
	});

	it("takes a point for a miss, but never below zero", () => {
		expect(getSide(applyMiss(start(), 0, 100), 0).score).toBe(0);
		expect(getSide(applyMiss(matchAt(start(), 0, [0, 10]), 0, 100), 0).score).toBe(1);
	});

	it("doubles points at the end", () => {
		expect(getMatchValue(start(), 0, 1_000)).toBe(1);
		expect(getMatchValue(start(), 0, ROUND_MS - 1_000)).toBe(2);
	});

	it("doubles points for a side that is about to lose", () => {
		const behind = withScores(start(), [0, 10]);
		expect(getMatchValue(behind, 0, 1_000)).toBe(2);
		expect(getMatchValue(behind, 1, 1_000)).toBe(1);
		expect(getMatchValue(withScores(start(), [0, 9]), 0, 1_000)).toBe(1);
		// Nobody is about to win this one
		expect(getMatchValue(withScores(start([0, 1, 2]), [0, 10, 9]), 0, 1_000)).toBe(1);
	});

	it("ends when somebody is far enough ahead, and ignores moves after that", () => {
		const battle = settle(withScores(start(), [0, getGoal(start())]), 1_000);
		expect(battle.winner).toBe(1);
		expect(applyMatch(battle, 0, 80_000).battle).toBe(battle);
	});

	it("goes to sudden death when the time runs out level", () => {
		const level = settle(start(), ROUND_MS + 5_000);
		expect(level.winner).toBeNull();
		expect(applyMatch(level, 0, ROUND_MS + 6_000).battle.winner).toBe(0);
	});
});

describe("battles with more players", () => {
	it("hits one rival at a time, more often the one in the lead", () => {
		const battle = withScores(start([0, 1, 2]), [0, 0, 8]);
		const hits = [0, 0, 0];
		for (let ticket = 0.005; ticket < 1; ticket += 0.01) {
			const counts = countAttacks(matchAt(battle, 0, quickly(3), () => ticket));
			expect(counts.reduce((sum, count) => sum + count)).toBe(1);
			hits[counts.indexOf(1)] = (hits[counts.indexOf(1)] ?? 0) + 1;
		}
		expect(hits[0]).toBe(0);
		expect(hits[2]).toBeGreaterThan((hits[1] ?? 0) * 2);
	});

	it("plays on until one side is left", () => {
		const two = applyLeave(start([0, 1, 2]), 1, 1_000);
		expect(two.winner).toBeNull();
		expect(getShares(two).map(({ team }) => team)).toEqual([0, 2]);
		expect(applyMatch(two, 1, 2_000).points).toBe(0);
		expect(applyLeave(two, 0, 3_000).winner).toBe(2);
	});

	it("lets teammates build an attack together that hits every rival", () => {
		const teams = start([0, 0, 1, 1]);
		const alone = matchAt(teams, 0, quickly(4));
		expect(countAttacks(alone).reduce((sum, count) => sum + count)).toBe(1);

		const together = matchAt(matchAt(teams, 0, quickly(2)), 1, quickly(2, 300));
		expect(countAttacks(together)).toEqual([0, 0, 1, 1]);
	});

	it("adds up a team's points, and pays a smaller team more", () => {
		const teams = start([0, 1, 1]);
		expect(getMatchValue(teams, 0, 0)).toBe(2);
		expect(getMatchValue(teams, 1, 0)).toBe(1);
		expect(settle(withScores(teams, [0, 11, 11]), 100).winner).toBe(1);
		expect(applyLeave(teams, 1, 100).winner).toBeNull();
	});

	it("shares the whole bar out between the teams", () => {
		const shares = getShares(withScores(start([0, 1, 2, 3]), [5, 0, 2, 9]));
		expect(shares.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1);
		expect(Math.max(...shares.map(({ share }) => share))).toBe(shares[3]?.share);
	});

	it("can give whoever is behind more for a match, and only launch some attacks", () => {
		const battle = withScores(createBattle(0, COMBO_MS, [0, 1], { goal: 20, catchUp: 3 }), [7, 0]);
		expect(getGoal(battle)).toBe(20);
		expect(getMatchValue(battle, 0, 0)).toBe(1);
		expect(getMatchValue(battle, 1, 0)).toBe(3);
		expect(getMatchValue(withScores(start(), [7, 0]), 1, 0)).toBe(1);

		const attacked = quickly(3).reduce(
			(current, time) => applyMatch(current, 1, time, () => 0.99, ["spin"]).battle,
			battle,
		);
		expect(getSide(attacked, 0).attacks.map(({ kind }) => kind)).toEqual(["spin"]);
	});

	it("moves symbols from the attacker's disks to the target's", () => {
		const launched = quickly(3).reduce(
			(current, time) => applyMatch(current, 0, time, () => 0, ["crowd"]).battle,
			start([0, 1, 2]),
		);
		const target = launched.sides.findIndex(({ attacks }) => attacks.length > 0);
		const sizes = (now: number) => [0, 1, 2].map((player) => getDiskSize(launched, player, now, 5));
		expect(sizes(200)).toEqual([5, 5, 5]);
		const during = sizes(200 + FLIGHT_MS);
		expect(during[0]).toBe(4);
		expect(during[target]).toBe(6);
		expect(sizes(60_000)).toEqual([5, 5, 5]);
	});

	it("clears a fifth of the wrong symbols for a player who fights back twice", () => {
		const attacked = quickly(3).reduce(
			(current, time) => applyMatch(current, 0, time, () => 0, ["spin"]).battle,
			start(),
		);
		const once = applyMatch(attacked, 1, 2_000).battle;
		expect(getDiskSize(once, 1, 2_100, 5)).toBe(5);
		const twice = applyMatch(once, 1, 2_200).battle;
		expect(getDiskSize(twice, 1, 2_300, 5)).toBe(4);
		expect(getDiskSize(twice, 1, 2_300, 8)).toBe(6);
		expect(getDiskSize(twice, 1, 20_000, 5)).toBe(5);
	});

	it("sends two people at one screen only what both can still play with", () => {
		const shared = () => createBattle(0, COMBO_MS, [0, 0, 1], { screens: [0, 0] });
		for (let ticket = 0; ticket < 1; ticket += 0.05) {
			const hit = matchAt(shared(), 2, quickly(3), () => ticket);
			const kinds = hit.sides.flatMap(({ attacks }) => attacks.map(({ kind }) => kind));
			expect(kinds).toHaveLength(1);
			for (const kind of kinds) expect(SAME_SCREEN_ATTACKS).toContain(kind);
			// Pile on would take symbols off the disks of whoever sent it
			const sent = matchAt(shared(), 0, quickly(4), () => ticket);
			expect(sent.sides[2]?.attacks).toHaveLength(1);
			expect(sent.sides[2]?.attacks[0]?.kind).not.toBe("crowd");
			expect(getDiskSize(sent, 0, 1_500, 5)).toBe(5);
		}
	});

	it("keeps a team's combo when somebody next to a teammate taps wrong", () => {
		const together = matchAt(createBattle(0, COMBO_MS, [0, 0, 1], { screens: [0, 0] }), 0, [0, 100]);
		expect(applyMiss(together, 1, 200).combos[0]?.count).toBe(2);
		const apart = matchAt(start([0, 0, 1]), 0, [0, 100]);
		expect(applyMiss(apart, 1, 200).combos[0]?.count).toBe(0);
	});
});
