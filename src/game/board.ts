import { arrange } from "./arrange";
import type { AttackKind } from "./attacks";
import styles from "./board.module.scss";
import {
	createDisk,
	createDrawer,
	type DiskData,
	dealNextDisk,
	dealTable,
	findMatch,
	type Point,
	type Slot,
	turnAwayFrom,
} from "./deal";
import { joinSymbols, shoutShuffle } from "./effects";
import { preferences } from "./preferences";
import { between, pick, shuffled } from "./random";
import { createSymbolImage } from "./symbols";

const TURN_SPEED = 9; // degrees per second
const WRONG_PAUSE_SECONDS = 0.6;
const SHUFFLE_SECONDS = 4.5;
const MINI_GAP = 12;
const BOARD_EDGE = 16;

type Disk = DiskData & {
	element: HTMLDivElement;
	face: HTMLDivElement;
	/** Degrees, and degrees per second. */
	angle: number;
	speed: number;
	direction: 1 | -1;
	joltIn: number;
	push: number;
};

export type BoardOptions = {
	symbolsPerDisk: number;
	realDisks?: number;
	decoys?: number;
	speed?: number;
	/** A small, look-only board for the rival. */
	isMini?: boolean;
	/** Start empty and wait for `show`, for a rival who deals their own disks. */
	isRemote?: boolean;
	onMatch?: (point: Point, symbol: number) => void;
	onMiss?: (point: Point) => void;
	/** The disks changed for any reason other than a match. */
	onDeal?: () => void;
};

const toPercent = (value: number) => `${(value * 50).toFixed(2)}%`;
function placeSymbol(element: HTMLElement, { x, y, r, rotation }: Slot) {
	element.style.left = toPercent(1 + x - r);
	element.style.top = toPercent(1 + y - r);
	element.style.width = element.style.height = toPercent(2 * r);
	element.style.rotate = `${rotation.toFixed(0)}deg`;
}

/** Where the player last pointed. Shared, so it still counts when a new stage brings a new board. */
let finger: Point | undefined;

/**
 * The disks on the table. It draws and animates outside React, because it changes every
 * frame and a tap has to show on the very next one.
 */
export class Board {
	readonly element = document.createElement("div");
	disks: Disk[] = [];
	private readonly options: BoardOptions;
	private readonly table = document.createElement("ul");
	private readonly space: Element;
	private readonly resizer: ResizeObserver;
	private room = { width: 0, height: 0 };
	private match = -1;
	private diskSize = 0;
	private lockedFor = 0;
	private isStopped = false;
	private attacks = new Set<AttackKind>();
	private shuffleIn = SHUFFLE_SECONDS;
	private swapIn = 0;
	private spunFor = 0;

	constructor(parent: HTMLElement, options: BoardOptions) {
		this.options = options;
		this.element.className = styles.board ?? "";
		this.element.dataset.mini = String(options.isMini ?? false);
		this.table.className = styles.table ?? "";
		this.element.append(this.table);
		parent.append(this.element);
		// The rival's panel hugs its disks, so measure the room around the panel instead
		this.space = (options.isMini && parent.closest("aside")) || this.element;
		this.resizer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			this.room = entry.contentRect;
			this.fit();
		});
		this.resizer.observe(this.space);
		if (!options.isRemote) this.deal();
		if (options.isMini) return;
		this.element.addEventListener("pointermove", this.trackFinger);
		this.element.addEventListener("pointerdown", this.handlePointerDown);
		this.element.addEventListener("click", this.handleClick);
	}

	destroy() {
		this.resizer.disconnect();
		this.element.remove();
	}

	private get decoys() {
		return (this.options.decoys ?? 0) + (this.attacks.has("decoy") ? 2 : 0);
	}
	private get realDisks() {
		return this.options.realDisks ?? 2;
	}
	get isLocked() {
		return this.lockedFor > 0;
	}
	get data(): DiskData[] {
		return this.disks.map(({ symbols, slots, isReal }) => ({ symbols, slots, isReal }));
	}

	/* Dealing */

	private deal() {
		const { match, disks } = dealTable(
			{ symbolsPerDisk: this.options.symbolsPerDisk, realDisks: this.realDisks, decoys: this.decoys },
			this.match < 0 ? undefined : this.match,
		);
		this.match = match;
		this.replaceAll(disks);
	}

	private dealNext(tapped: Disk) {
		const kept = this.disks.find((disk) => disk !== tapped);
		// With decoys or three real disks everything changes, or the disk that stayed would give it away
		if (this.decoys > 0 || this.realDisks > 2 || !kept) {
			this.deal();
			return;
		}
		const { match, disk: data } = dealNextDisk(kept, this.match);
		this.match = match;
		const next = this.createDisk(data, this.disks.indexOf(tapped));
		tapped.element.replaceWith(next.element);
		this.disks = this.disks.map((disk) => (disk === tapped ? next : disk));
		this.keepClearOfFinger();
	}

	/** Shows disks dealt somewhere else, for the rival in an online battle. */
	show(disks: DiskData[]) {
		this.match = findMatch(disks) ?? -1;
		const changed = disks.map((disk) => disk.symbols.join());
		if (disks.length !== this.disks.length) {
			this.replaceAll(disks);
			return;
		}
		// Leave the disk that didn't change spinning where it was
		this.disks = this.disks.map((disk, index) => {
			if ([...disk.symbols].join() === changed[index]) return disk;
			const next = this.createDisk(disks[index] as DiskData, index);
			disk.element.replaceWith(next.element);
			return next;
		});
	}

	private replaceAll(disks: DiskData[]) {
		this.disks = disks.map((disk, index) => this.createDisk(disk, index));
		this.table.replaceChildren(...this.disks.map(({ element }) => element));
		this.fit();
		this.keepClearOfFinger();
	}

	private createDisk(data: DiskData, index: number): Disk {
		const element = document.createElement("li") as unknown as HTMLDivElement;
		element.className = styles.disk ?? "";
		const clip = document.createElement("div");
		clip.className = styles.clip ?? "";
		const face = document.createElement("div");
		face.className = styles.face ?? "";
		if (!this.options.isMini) face.dataset.testid = "card";
		const dark = document.createElement("div");
		dark.className = styles.dark ?? "";
		clip.append(face, dark);
		element.append(clip);
		const disk: Disk = {
			...data,
			element,
			face,
			angle: between(0, 360),
			speed: 0,
			direction: index % 2 ? -1 : 1,
			joltIn: 0,
			push: 0,
		};
		this.drawSymbols(disk);
		this.turnTo(disk, disk.angle);
		return disk;
	}

	private drawSymbols(disk: Disk) {
		disk.face.replaceChildren(
			...disk.symbols.map((symbol, index) => {
				const element = document.createElement(this.options.isMini ? "span" : "button");
				if (element instanceof HTMLButtonElement) {
					element.type = "button";
					element.setAttribute("aria-label", `Symbol ${symbol + 1}`);
				}
				element.className = styles.symbol ?? "";
				element.dataset.symbol = String(symbol);
				element.style.setProperty("--delay", `${-between(0, 2.4).toFixed(2)}s`);
				placeSymbol(element, disk.slots[index] as Slot);
				element.append(createSymbolImage(symbol));
				return element;
			}),
		);
	}

	private getSymbolElement(disk: Disk, symbol: number) {
		return disk.face.querySelector<HTMLElement>(`[data-symbol="${symbol}"]`);
	}

	/** Turns new disks so the symbol to find is never where the player just tapped. */
	private keepClearOfFinger() {
		if (!finger || this.options.isMini) return;
		for (const disk of this.disks) {
			const index = disk.symbols.indexOf(this.match);
			if (index < 0) continue;
			const { x, y, width, height } = disk.element.getBoundingClientRect();
			const radius = (this.diskSize || width) / 2;
			const local = { x: (finger.x - x - width / 2) / radius, y: (finger.y - y - height / 2) / radius };
			if (Math.hypot(local.x, local.y) > 1.2) continue;

			let angle = turnAwayFrom(disk.slots[index] as Slot, local);
			if (angle === undefined) {
				// Both are in the middle: trade places with a symbol nearer the edge
				const outer = pick(disk.slots.flatMap((slot, i) => (Math.hypot(slot.x, slot.y) > 0.4 ? [i] : [])));
				this.tradePlaces(disk, index, outer);
				angle = turnAwayFrom(disk.slots[index] as Slot, local) ?? disk.angle;
			}
			this.turnTo(disk, angle);
		}
	}

	/* Taps */

	private trackFinger = ({ clientX: x, clientY: y }: PointerEvent) => {
		finger = { x, y };
	};
	private handlePointerDown = (event: PointerEvent) => {
		this.trackFinger(event);
		this.choose(event.target, { x: event.clientX, y: event.clientY });
	};
	private handleClick = (event: MouseEvent) => {
		// Pointers already acted on press. This is for keyboards and assistive tech
		if (event.detail > 0 || !(event.target instanceof Element)) return;
		const { x, y, width, height } = event.target.getBoundingClientRect();
		this.choose(event.target, { x: x + width / 2, y: y + height / 2 });
	};

	private choose(target: EventTarget | null, point: Point) {
		if (this.isStopped || this.isLocked || !(target instanceof Element)) return;
		const button = target.closest<HTMLElement>("[data-symbol]");
		const disk = this.disks.find(({ element }) => element.contains(target));
		if (!button || !disk) return;
		if (Number(button.dataset.symbol) === this.match) {
			this.takeMatch(disk, point);
			return;
		}
		this.shake();
		this.options.onMiss?.(point);
	}

	private takeMatch(disk: Disk, point: Point) {
		const symbol = this.match;
		joinSymbols(
			symbol,
			this.disks.flatMap((each) => this.getSymbolElement(each, symbol)?.getBoundingClientRect() ?? []),
		);
		this.dealNext(disk);
		this.options.onMatch?.(point, symbol);
	}

	/** Makes the match for the computer rival. */
	playMatch() {
		const disk = pick(this.disks.filter(({ isReal }) => isReal));
		if (disk) this.takeMatch(disk, { x: 0, y: 0 });
	}

	/** A wrong pick: the board shakes and ignores taps for a moment. */
	shake(isPenalty = true) {
		if (isPenalty) this.lockedFor = WRONG_PAUSE_SECONDS;
		this.element.animate(
			[0, -10, 9, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
			400,
		);
	}

	/* Attacks */

	setAttacks(kinds: Iterable<AttackKind>) {
		const next = new Set(kinds);
		const started = [...next].filter((kind) => !this.attacks.has(kind));
		const ended = [...this.attacks].filter((kind) => !next.has(kind));
		if (started.length === 0 && ended.length === 0) return;
		this.attacks = next;
		this.element.dataset.attacks = [...next].join(" ");
		if (started.includes("spin")) this.spunFor = 0;
		if (started.includes("shuffle")) this.shuffleIn = SHUFFLE_SECONDS;
		if (started.includes("swap")) this.swapIn = 0.4;
		if (this.options.isRemote) return;
		if (started.includes("decoy")) this.addDecoys();
		if (ended.includes("decoy")) this.removeDecoys();
	}

	/** Decoys join and leave without touching the two disks the player is studying. */
	private addDecoys() {
		const draw = createDrawer(this.disks.flatMap(({ symbols }) => symbols));
		for (let i = 0; i < 2; i++) {
			const disk = createDisk({ symbolsPerDisk: this.options.symbolsPerDisk, isReal: false }, draw);
			this.disks.splice(Math.floor(between(0, this.disks.length + 1)), 0, this.createDisk(disk, i));
		}
		this.table.replaceChildren(...this.disks.map(({ element }) => element));
		this.fit();
		this.options.onDeal?.();
	}
	private removeDecoys() {
		let toRemove = 2;
		this.disks = this.disks.filter(({ isReal, element }) => {
			if (isReal || toRemove === 0) return true;
			toRemove--;
			element.remove();
			return false;
		});
		this.fit();
		this.options.onDeal?.();
	}

	/** New symbols on the same disks, without moving the disks themselves. */
	private shuffleSymbols() {
		this.shuffleIn = SHUFFLE_SECONDS;
		shoutShuffle(this.element);
		if (this.options.isRemote) return;
		const { match, disks } = dealTable(
			{ symbolsPerDisk: this.options.symbolsPerDisk, realDisks: this.realDisks, decoys: this.decoys },
			this.match,
		);
		this.match = match;
		for (const [index, disk] of this.disks.entries()) {
			Object.assign(disk, disks[index]);
			this.drawSymbols(disk);
		}
		this.keepClearOfFinger();
		this.options.onDeal?.();
	}

	private tradePlaces(disk: Disk, a: number, b: number) {
		const [slotA, slotB] = [disk.slots[a], disk.slots[b]];
		if (!slotA || !slotB) return;
		disk.slots[a] = slotB;
		disk.slots[b] = slotA;
		for (const index of [a, b]) {
			const element = this.getSymbolElement(disk, disk.symbols[index] as number);
			if (element) placeSymbol(element, disk.slots[index] as Slot);
		}
	}

	private swapSymbols() {
		for (const disk of this.disks) {
			const order = shuffled(disk.symbols.map((_, index) => index));
			const pairs = Math.min(order.length > 6 ? 3 : 2, Math.floor(order.length / 2));
			for (let pair = 0; pair < pairs; pair++) {
				this.tradePlaces(disk, order[pair * 2] as number, order[pair * 2 + 1] as number);
			}
		}
	}

	/* Movement */

	private turnTo(disk: Disk, angle: number) {
		disk.angle = angle % 360;
		disk.face.style.transform = `rotate(${disk.angle.toFixed(2)}deg)`;
	}

	private getTurnSpeed(disk: Disk, seconds: number) {
		const spin = this.attacks.has("spin") ? Math.min(160, 25 + this.spunFor * 30) : 0;
		if (this.attacks.has("jitter")) {
			disk.joltIn -= seconds;
			if (disk.joltIn <= 0) {
				disk.joltIn = between(0.12, 0.55);
				disk.push = Math.random() < 0.18 ? 0 : between(60, 190 + spin * 0.4) * pick([-1, 1]);
			}
			return disk.push;
		}
		return disk.direction * (spin + (preferences.isRotationOn() ? TURN_SPEED * (this.options.speed ?? 1) : 0));
	}

	tick(seconds: number) {
		this.lockedFor = Math.max(0, this.lockedFor - seconds);
		if (this.isStopped) return;
		if (this.attacks.has("spin")) this.spunFor += seconds;
		if (this.attacks.has("shuffle")) {
			this.shuffleIn -= seconds;
			if (this.shuffleIn <= 0) this.shuffleSymbols();
		}
		if (this.attacks.has("swap")) {
			this.swapIn -= seconds;
			if (this.swapIn <= 0) {
				this.swapIn = between(0.9, 1.5);
				this.swapSymbols();
			}
		}
		const grip = Math.min(1, seconds * (this.attacks.has("jitter") ? 22 : 5));
		for (const disk of this.disks) {
			disk.speed += (this.getTurnSpeed(disk, seconds) - disk.speed) * grip;
			if (Math.abs(disk.speed) > 0.01) this.turnTo(disk, disk.angle + disk.speed * seconds);
		}
	}

	/** Hides the disks and ignores taps, while paused and once the game is over. */
	setStopped(isStopped: boolean) {
		this.isStopped = isStopped;
		this.element.dataset.stopped = String(isStopped);
		this.table.inert = isStopped;
	}

	/** Sizes the disks to the space around them. */
	private fit() {
		const { width, height } = this.room;
		if (!width || !height || !this.disks.length) return;
		const { isMini = false } = this.options;
		const gap = isMini ? MINI_GAP : Math.min(40, Math.max(26, Math.min(width, height) * 0.06));
		const edge = isMini ? gap : BOARD_EDGE;
		const { columns, size } = arrange({ width, height, count: this.disks.length, gap, edge, isMini });
		this.diskSize = size;
		this.table.style.setProperty("--disk-size", `${size}px`);
		this.table.style.gap = `${gap}px`;
		// The rival's panel hugs their disks, so its padding is even too
		if (isMini) this.table.style.padding = `${gap}px`;
		this.table.style.width = `${columns * size + (columns + (isMini ? 1 : -1)) * gap + 1}px`;
	}
}
