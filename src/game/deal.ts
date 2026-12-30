import { between, pick, type Random, shuffled } from "./random";
import { SYMBOL_FILL } from "./symbolFill";

export const TOTAL_SYMBOLS = 100;

/** A symbol's place on a disk, in units of the disk's radius, with (0, 0) in the middle. */
export type Slot = { x: number; y: number; r: number; rotation: number };
export type DiskData = { symbols: number[]; slots: Slot[]; isReal: boolean };

/** Symbols so alike that having both on the table feels unfair. They are never dealt together. */
const LOOK_ALIKES = [
	[28, 30],
	[10, 12, 16],
	[76, 94],
	[71, 90],
];
export const getLookAlikes = (symbol: number) =>
	(LOOK_ALIKES.find((group) => group.includes(symbol)) ?? []).filter((other) => other !== symbol);

const ALL_SYMBOLS: readonly number[] = Array.from({ length: TOTAL_SYMBOLS }, (_, index) => index);
let symbolPool = ALL_SYMBOLS;
/** Deals only from these symbols, for story mode. Call it with nothing to deal from all of them again. */
export function setSymbolPool(symbols: readonly number[] = ALL_SYMBOLS) {
	symbolPool = symbols;
}

/** Draws random symbols that aren't in use, and don't look like anything in use. */
export function createDrawer(inUse: readonly number[], random: Random = Math.random) {
	const banned = new Set(inUse.flatMap((symbol) => [symbol, ...getLookAlikes(symbol)]));
	const pool = shuffled(symbolPool, random);
	return () => {
		const symbol = pool.find((candidate) => !banned.has(candidate));
		if (symbol === undefined) throw new Error("Ran out of symbols to deal");
		for (const used of [symbol, ...getLookAlikes(symbol)]) banned.add(used);
		return symbol;
	};
}

const SIZES = { small: 0.8, medium: 1, large: 1.22 };
const RING_SIZES = ["small", "medium", "large", "small", "medium", "small", "large", "medium", "small"] as const;
const EDGE = 0.95;

/**
 * Scatters symbols over a disk: always a large one in the middle, alternating sizes
 * around it, then everything gets nudged about so no two disks look the same.
 */
export function layoutSymbols(symbols: readonly number[], random: Random = Math.random): Slot[] {
	const count = symbols.length;
	const ringOffset = Math.floor(random() * RING_SIZES.length);
	const turn = random() * Math.PI * 2;

	const items = symbols.map((symbol, index) => {
		const size =
			index === 0
				? "large"
				: count < 7
					? index % 2
						? "small"
						: "medium"
					: RING_SIZES[(index + ringOffset) % RING_SIZES.length];
		const angle = turn + (index / (count - 1)) * Math.PI * 2 + between(-0.25, 0.25, random);
		const distance = index === 0 ? between(0, 0.1, random) : between(0.45, 0.75, random);
		return {
			// Artwork fills its round frame unevenly, so size by what is visible
			weight: SIZES[size ?? "medium"] * Math.min(1 / (SYMBOL_FILL[symbol] ?? 1), 1.4),
			x: Math.cos(angle) * distance,
			y: Math.sin(angle) * distance,
			r: 0,
			rotation: between(0, 360, random),
		};
	});
	const middle = items[0];
	if (!middle) return [];

	const area = Math.min(0.7, 0.12 + 0.085 * (count - 1));
	let scale = Math.sqrt(area / items.reduce((total, { weight }) => total + weight * weight, 0));
	const resize = () => {
		for (const item of items) item.r = item.weight * scale;
	};
	resize();

	// Push overlapping symbols apart, shrinking everything a little until they fit
	for (let round = 0; round < 40; round++) {
		let worst = 0;
		for (let step = 0; step < 40; step++) {
			worst = 0;
			for (let i = 0; i < count; i++) {
				const a = items[i] as (typeof items)[number];
				for (let j = i + 1; j < count; j++) {
					const b = items[j] as (typeof items)[number];
					const dx = b.x - a.x;
					const dy = b.y - a.y;
					const distance = Math.hypot(dx, dy) || 0.001;
					const overlap = a.r + b.r - distance;
					if (overlap <= 0) continue;
					worst = Math.max(worst, overlap);
					a.x -= ((dx / distance) * overlap) / 2;
					a.y -= ((dy / distance) * overlap) / 2;
					b.x += ((dx / distance) * overlap) / 2;
					b.y += ((dy / distance) * overlap) / 2;
				}
				const distance = Math.hypot(a.x, a.y);
				const outside = distance + a.r - EDGE;
				if (outside > 0 && distance > 0) {
					worst = Math.max(worst, outside);
					a.x -= (a.x / distance) * outside;
					a.y -= (a.y / distance) * outside;
				}
			}
			// The middle symbol stays put and the rest make room
			const drift = Math.hypot(middle.x, middle.y);
			if (drift > 0.09) {
				middle.x *= 0.09 / drift;
				middle.y *= 0.09 / drift;
			}
			if (worst < 0.004) break;
		}
		if (worst < 0.015) break;
		scale *= 0.97;
		resize();
	}
	scale *= 0.95;
	resize();

	// Small random moves that stay near home, so no side of the disk empties out
	const homes = items.map(({ x, y }) => ({ x, y }));
	for (let move = 0; move < 120; move++) {
		const index = Math.floor(random() * count);
		const item = items[index] as (typeof items)[number];
		const home = homes[index] as { x: number; y: number };
		const x = item.x + between(-0.14, 0.14, random);
		const y = item.y + between(-0.14, 0.14, random);
		const fromCenter = Math.hypot(x, y);
		if (fromCenter + item.r >= EDGE || Math.hypot(x - home.x, y - home.y) >= 0.12) continue;
		if (item === middle && fromCenter >= 0.14) continue;
		if (items.some((other) => other !== item && Math.hypot(other.x - x, other.y - y) <= other.r + item.r)) continue;
		item.x = x;
		item.y = y;
	}

	return items.map(({ x, y, r, rotation }) => ({ x, y, r, rotation }));
}

type TableOptions = {
	symbolsPerDisk: number;
	realDisks?: number;
	decoys?: number;
	/** The match has to be this symbol. */
	match?: number;
	/** This symbol stays off the disks, unless it is the match. */
	without?: number;
};

export function createDisk(
	{ have = [], symbolsPerDisk, isReal }: { have?: number[]; symbolsPerDisk: number; isReal: boolean },
	draw: () => number,
): DiskData {
	const symbols = [...have];
	while (symbols.length < symbolsPerDisk) symbols.push(draw());
	const mixed = shuffled(symbols);
	return { symbols: mixed, slots: layoutSymbols(mixed), isReal };
}

/** Deals a full table: one symbol is on every real disk, and everything else appears once. */
export function dealTable(
	{ symbolsPerDisk, realDisks = 2, decoys = 0, match: wanted, without }: TableOptions,
	previousMatch?: number,
) {
	const draw = createDrawer([previousMatch, wanted, without].filter((symbol) => symbol !== undefined));
	const match = wanted ?? draw();
	const roles = shuffled([...Array(realDisks).fill(true), ...Array(decoys).fill(false)] as boolean[]);
	const disks = roles.map((isReal) => createDisk({ have: isReal ? [match] : [], symbolsPerDisk, isReal }, draw));
	return { match, disks };
}

/** Deals one new disk that shares exactly one symbol with the disk that stays, like turning over the next card. */
export function dealNextDisk(kept: DiskData, previousMatch: number, symbolsPerDisk = kept.symbols.length) {
	const draw = createDrawer(kept.symbols);
	const match = pick(kept.symbols.filter((symbol) => symbol !== previousMatch));
	return { match, disk: createDisk({ have: [match], symbolsPerDisk, isReal: true }, draw) };
}

/** The one symbol on more than one disk, or undefined if the table isn't valid. */
export function findMatch(disks: readonly { symbols: readonly number[] }[]) {
	const seen = new Set<number>();
	const shared = new Set<number>();
	for (const { symbols } of disks) {
		if (new Set(symbols).size !== symbols.length) return undefined;
		for (const symbol of symbols) {
			if (seen.has(symbol)) shared.add(symbol);
			seen.add(symbol);
		}
	}
	return shared.size === 1 ? [...shared][0] : undefined;
}

export type Point = { x: number; y: number };

/**
 * Picks how to turn a new disk so its matching symbol isn't under the player's finger.
 * `finger` is relative to the disk's middle, in radii. Returns the angle in degrees, or
 * undefined when no angle works because both are near the middle.
 */
export function turnAwayFrom(slot: Slot, finger: Point | undefined, random: Random = Math.random) {
	if (!finger) return random() * 360;
	const reach = Math.hypot(slot.x, slot.y);
	const start = random() * 360;
	const good: number[] = [];
	for (let step = 0; step < 36; step++) {
		const angle = (start + step * 10) % 360;
		const radians = (angle * Math.PI) / 180;
		const x = slot.x * Math.cos(radians) - slot.y * Math.sin(radians);
		const y = slot.x * Math.sin(radians) + slot.y * Math.cos(radians);
		if (Math.hypot(x - finger.x, y - finger.y) > slot.r + 0.3) good.push(angle);
	}
	if (good.length === 0) return undefined;
	return reach < 0.2 ? start : pick(good, random);
}
