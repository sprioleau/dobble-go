import { describe, expect, it } from "vitest";
import {
	applyMatch,
	applyMiss,
	type Battle,
	createBattle,
	FLIGHT_MS,
	getActiveAttacks,
	getMatchValue,
	getSide,
	POINTS_AHEAD_TO_WIN,
	ROUND_MS,
	settle,
} from "@/game/rules";

const start = () => createBattle(0, 5_000);
/** Makes one match at each time. */
const matchAt = (battle: Battle, player: 0 | 1, times: number[]) =>
	times.reduce((current, time) => applyMatch(current, player, time).battle, battle);

describe("battle rules", () => {
	it("launches an attack after three fast matches", () => {
		const slow = matchAt(start(), 0, [0, 3_000, 6_000]);
		expect(getSide(slow, 1).attacks).toHaveLength(0);

		const fast = matchAt(start(), 0, [0, 1_000, 2_000]);
		expect(getSide(fast, 1).attacks).toHaveLength(1);
		expect(getSide(fast, 0).attacksSent).toBe(1);
	});

	it("scores a point when the attack lands, once", () => {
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

	it("never puts more than two attacks on one player", () => {
		const battle = matchAt(start(), 0, [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1_000, 1_100]);
		expect(new Set(getSide(battle, 1).attacks.map(({ kind }) => kind)).size).toBeLessThanOrEqual(2);
	});

	it("takes a point for a miss, but never below zero", () => {
		expect(getSide(applyMiss(start(), 0, 100), 0).score).toBe(0);
		expect(getSide(applyMiss(matchAt(start(), 0, [0, 10]), 0, 100), 0).score).toBe(1);
	});

	it("doubles points at the end", () => {
		expect(getMatchValue(start(), 0, 1_000)).toBe(1);
		expect(getMatchValue(start(), 0, ROUND_MS - 1_000)).toBe(2);
	});

	it("ends when somebody is far enough ahead, and ignores moves after that", () => {
		const times = Array.from({ length: POINTS_AHEAD_TO_WIN }, (_, index) => index * 3_000);
		const battle = matchAt(start(), 1, times);
		expect(battle.winner).toBe(1);
		expect(applyMatch(battle, 0, 80_000).battle).toBe(battle);
	});

	it("goes to sudden death when the time runs out level", () => {
		const level = settle(start(), ROUND_MS + 5_000);
		expect(level.winner).toBeNull();
		expect(applyMatch(level, 0, ROUND_MS + 6_000).battle.winner).toBe(0);
	});
});
