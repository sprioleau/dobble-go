import { describe, expect, it } from "vitest";
import { CALM, getRate, getTension, getTravel, type Moment, RAMP_SECONDS, type Tension } from "@/game/tension";
import { createRound, LEVELS } from "@/story/rules";
import { getMoment } from "@/story/tension";

/** Plays moments one after the other, as a match does. */
const play = (moments: Moment[]) => {
	let tension: Tension = CALM;
	return moments.map((moment) => {
		tension = getTension(moment, tension);
		return tension;
	});
};
const boss = (danger: number): Moment => ({ elapsed: 5, clock: { left: 85, limit: 90 }, isBoss: true, danger });

describe("tension", () => {
	it("steps up at 50%, 30% and 15% of the clock and never comes down", () => {
		const lefts = [100, 51, 50, 31, 30, 16, 15, 40];
		const tensions = play(lefts.map((left) => ({ elapsed: 100 - left, clock: { left, limit: 100 } })));
		expect(tensions.map(({ level }) => level)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
	});

	it("steps up every 30 seconds without a clock, and once more at match point", () => {
		const levels = play([0, 29, 30, 60, 90, 300].map((elapsed) => ({ elapsed }))).map(({ level }) => level);
		expect(levels).toEqual([0, 0, 1, 2, 3, 3]);
		expect(getTension({ elapsed: 10, isMatchPoint: true }).level).toBe(1);
	});

	it("ticks on each of the last ten seconds, and twice as fast in the last three", () => {
		const beats: number[] = [];
		for (let left = 12; left >= 0; left -= 0.01) {
			const { beat } = getTension({ elapsed: 0, clock: { left, limit: 60 } });
			if (beat !== undefined && beat !== beats.at(-1)) beats.push(beat);
		}
		expect(beats).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2.5, 2, 1.5, 1, 0.5]);
	});

	it("is quiet while the clock stands still, but keeps its step", () => {
		const clock = { left: 5, limit: 60 };
		const [, frozen] = play([
			{ elapsed: 55, clock, danger: 0.9 },
			{ elapsed: 56, clock, danger: 0.9, isFrozen: true },
		]);
		expect(frozen).toMatchObject({ level: 3, heartbeat: 0, isMuffled: false });
		expect(frozen?.beat).toBeUndefined();
	});

	it("beats louder the closer a boss is to winning, without flapping at the edge", () => {
		const hearts = play([0, 0.4, 0.5, 0.4, 0.8, 0.2, 0.4].map(boss)).map(({ heartbeat }) => heartbeat);
		expect(hearts.map((heart) => heart > 0)).toEqual([false, false, true, true, true, false, false]);
		expect(hearts[4]).toBeGreaterThan(hearts[2] ?? 1);
	});

	it("only comes down in a boss fight once the player is clearly ahead", () => {
		expect(play([0.4, 0.7, 0.3, 0, -0.1, -0.2, 0].map(boss)).map(({ level }) => level)).toEqual([1, 2, 2, 2, 2, 0, 0]);
		const late = { ...boss(0.9), clock: { left: 40, limit: 90 } };
		expect(play([late, { ...late, danger: -0.5 }]).map(({ level }) => level)).toEqual([3, 1]);
	});

	it("does not muffle the last seconds for a player who is winning", () => {
		const clock = { left: 5, limit: 90 };
		expect(getTension({ elapsed: 85, clock, isBoss: true, danger: -0.5 }).isMuffled).toBe(false);
		expect(getTension({ elapsed: 85, clock }).isMuffled).toBe(true);
	});

	it("knows how far a tune has gone while its rate changes", () => {
		let sum = 0;
		for (let at = 0; at < 2; at += 0.0001) sum += getRate(at, 1, 1.12) * 0.0001;
		expect(getTravel(2, 1, 1.12)).toBeCloseTo(sum, 3);
		expect(getTravel(RAMP_SECONDS / 2, 1, 1)).toBeCloseTo(RAMP_SECONDS / 2);
	});

	it("reads every story level", () => {
		for (const level of LEVELS) {
			const round = createRound(level, ["clear"], { random: () => 0.5 });
			expect(getTension(getMoment(round, level.goal))).toMatchObject({ level: 0, heartbeat: 0 });
		}
	});
});
