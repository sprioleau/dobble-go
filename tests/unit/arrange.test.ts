import { describe, expect, it } from "vitest";
import { arrange } from "@/game/arrange";

const GAP = 26;
const EDGE = 16;

describe("arranging the disks", () => {
	it("stacks two disks on tall screens and sets them side by side on wide ones", () => {
		expect(arrange({ width: 380, height: 600, count: 2, gap: GAP, edge: EDGE }).columns).toBe(1);
		expect(arrange({ width: 1200, height: 560, count: 2, gap: GAP, edge: EDGE }).columns).toBe(2);
	});

	it("makes four disks a 2x2 grid, never a single column", () => {
		for (const [width, height] of [
			[380, 780],
			[380, 480],
			[620, 760],
			[870, 440],
			[1140, 500],
		] as const) {
			expect(arrange({ width, height, count: 4, gap: GAP, edge: EDGE }).columns, `${width} x ${height}`).toBe(2);
		}
	});

	it("uses one row when a 2x2 grid would shrink the disks too much", () => {
		expect(arrange({ width: 750, height: 200, count: 4, gap: GAP, edge: EDGE }).columns).toBe(4);
	});

	it("always leaves room between the disks and around them", () => {
		for (const count of [2, 3, 4, 5]) {
			for (const [width, height] of [
				[300, 700],
				[500, 500],
				[1400, 400],
			] as const) {
				const { columns, size } = arrange({ width, height, count, gap: GAP, edge: EDGE });
				const rows = Math.ceil(count / columns);
				expect(columns * size + (columns - 1) * GAP + 2 * EDGE).toBeLessThanOrEqual(width + 0.01);
				expect(rows * size + (rows - 1) * GAP + 2 * EDGE).toBeLessThanOrEqual(height + 0.01);
			}
		}
	});
});
