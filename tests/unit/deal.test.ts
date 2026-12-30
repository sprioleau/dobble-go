import { describe, expect, it } from "vitest";
import {
	createDrawer,
	type DiskData,
	dealNextDisk,
	dealTable,
	findMatch,
	getLookAlikes,
	setSymbolPool,
	turnAwayFrom,
} from "@/game/deal";

function expectFairTable(disks: DiskData[], match: number) {
	expect(findMatch(disks)).toBe(match);
	for (const { symbols, isReal } of disks) expect(symbols.includes(match)).toBe(isReal);

	const all = new Set(disks.flatMap(({ symbols }) => symbols));
	for (const symbol of all) {
		for (const other of getLookAlikes(symbol)) expect(all.has(other)).toBe(false);
	}
}

function expectTidyDisk({ slots }: DiskData) {
	for (const [index, a] of slots.entries()) {
		expect(Math.hypot(a.x, a.y) + a.r).toBeLessThan(1);
		for (const b of slots.slice(index + 1))
			expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((a.r + b.r) * 0.97);
	}
	// Never just a ring: something always covers the middle
	expect(slots.some(({ x, y, r }) => Math.hypot(x, y) < r)).toBe(true);
}

describe("dealing", () => {
	it.each([4, 5, 6, 8, 9, 10])("deals fair, tidy tables with %i symbols a disk", (symbolsPerDisk) => {
		for (let round = 0; round < 25; round++) {
			const { match, disks } = dealTable({ symbolsPerDisk, decoys: symbolsPerDisk < 10 ? round % 3 : 0 });
			expectFairTable(disks, match);
			for (const disk of disks) expectTidyDisk(disk);
		}
	});

	it("never repeats the match on the next disk", () => {
		let { match, disks } = dealTable({ symbolsPerDisk: 8 });
		for (let round = 0; round < 100; round++) {
			const kept = disks[0] as DiskData;
			const next = dealNextDisk(kept, match);
			expect(next.match).not.toBe(match);
			expectFairTable([kept, next.disk], next.match);
			match = next.match;
			disks = [next.disk, kept];
		}
	});

	it("knows when a table isn't valid", () => {
		expect(findMatch([{ symbols: [1, 2] }, { symbols: [3, 4] }])).toBeUndefined();
		expect(findMatch([{ symbols: [1, 2] }, { symbols: [1, 2] }])).toBeUndefined();
		expect(findMatch([{ symbols: [1, 1] }, { symbols: [1, 2] }])).toBeUndefined();
	});
});

describe("turnAwayFrom", () => {
	it("never leaves the match under the player's finger", () => {
		for (let round = 0; round < 500; round++) {
			const angle = Math.random() * 7;
			const distance = 0.35 + Math.random() * 0.4;
			const slot = { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, r: 0.2, rotation: 0 };
			const finger = { x: Math.random() * 1.4 - 0.7, y: Math.random() * 1.4 - 0.7 };
			const turn = turnAwayFrom(slot, finger);
			if (turn === undefined) continue;
			const radians = (turn * Math.PI) / 180;
			const x = slot.x * Math.cos(radians) - slot.y * Math.sin(radians);
			const y = slot.x * Math.sin(radians) + slot.y * Math.cos(radians);
			expect(Math.hypot(x - finger.x, y - finger.y)).toBeGreaterThan(slot.r);
		}
	});

	it("says so when both are in the middle", () => {
		expect(turnAwayFrom({ x: 0, y: 0, r: 0.3, rotation: 0 }, { x: 0.05, y: 0 })).toBeUndefined();
	});
});

it("story mode deals only from its own symbols, and the rest of the game gets them all back", () => {
	const pool = Array.from({ length: 40 }, (_, index) => index + 50);
	setSymbolPool(pool);
	const { disks } = dealTable({ symbolsPerDisk: 6 });
	for (const symbol of disks.flatMap(({ symbols }) => symbols)) expect(pool).toContain(symbol);
	setSymbolPool();
	const draw = createDrawer(pool);
	expect(pool).not.toContain(draw());
});

it("deals the symbol it is asked for, and keeps another one off the disks", () => {
	for (let round = 0; round < 200; round++) {
		const wanted = dealTable({ symbolsPerDisk: 6, match: 7, without: 7 }, 7);
		expect(findMatch(wanted.disks)).toBe(7);
		const other = dealTable({ symbolsPerDisk: 8, decoys: 2, without: 7 }, 12);
		expect(findMatch(other.disks)).toBe(other.match);
		expect(other.disks.flatMap(({ symbols }) => symbols)).not.toContain(7);
	}
});
