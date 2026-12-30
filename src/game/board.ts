import { arrange } from "./arrange";
import { ATTACK_KINDS, ATTACKS, type AttackKind, getRingBadgeSvg } from "./attacks";
import styles from "./board.module.scss";
import {
	createDisk,
	createDrawer,
	type DiskData,
	dealNextDisk,
	dealTable,
	findMatch,
	layoutSymbols,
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
/** On a shared screen, tapping at random must never beat looking. */
const SHARED_WRONG_PAUSE_SECONDS = 1.4;
const MOVE_MS = 450;
const MINI_GAP = 14;
const BOARD_EDGE = 16;
/** Just enough for the outline and its ring, because two disks share the height of one screen. */
const SHARED_EDGE = { part: 0.035, most: 14 };
const THINNEST_LINE = 3;
/** Between the arcs of a ring that several attacks share. */
const ARC_GAP_DEGREES = 6;

/** How each attack gets worse, from level 1 to level 3. */
const SPIN = [
	{ start: 25, more: 30, top: 160 },
	{ start: 40, more: 50, top: 235 },
	{ start: 60, more: 75, top: 320 },
];
const JITTER = [
	{ push: 190, wait: 0.55, jump: 0 },
	{ push: 280, wait: 0.42, jump: 7 },
	{ push: 380, wait: 0.3, jump: 13 },
];
const SHUFFLE_SECONDS = [4.5, 3.2, 2.2];
const SWAP_SECONDS = [1.2, 0.85, 0.6];

type Levels = ReadonlyMap<AttackKind, number>;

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
	/** One of two boards on a shared screen. It holds one disk, and the match is on the other board too. */
	shared?: {
		/** How many degrees the board itself is turned on the screen. */
		getTurn: () => number;
		/** A key for each symbol, for two people at one keyboard. */
		keys: string;
		/** The other player is a teammate, so a wrong tap costs less time. */
		isTogether?: boolean;
	};
	/** Asked before each deal: the symbol that has to be the match, or one that has to stay off the disks. Every deal is a whole new table then. */
	getWanted?: () => { match?: number; without?: number };
	/** How many times longer Shuffle waits, for slow readers. */
	shuffleCalm?: number;
	onMatch?: (point: Point, symbol: number) => void;
	onMiss?: (point: Point) => void;
	/** The disks changed for any reason other than a match. */
	onDeal?: () => void;
};

/** A line around a disk, in proportion to the disk. */
const scaleLine = (diskSize: number, part: number, widest: number) =>
	Math.min(widest, Math.max(THINNEST_LINE, diskSize * part)).toFixed(1);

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
	/** The disk that joined the table last. */
	private newest: Disk | undefined;
	private readonly table = document.createElement("ul");
	private readonly space: Element;
	private readonly resizer: ResizeObserver;
	private room = { width: 0, height: 0 };
	private match = -1;
	private wanted: { match?: number; without?: number } = {};
	/** How many symbols each disk has now. */
	private size: number;
	private diskSize = 0;
	private lockedFor = 0;
	private isStopped = false;
	private attacks: Levels = new Map();
	private clue: HTMLElement | undefined;
	private shuffleIn = 0;
	private swapIn = 0;
	private spunFor = 0;
	/** Where this player last pointed, when somebody else is pointing at another board. */
	private ownFinger: Point | undefined;
	/** The point is won and new disks are on their way. Late taps don't count as wrong. */
	private isWaiting = false;

	constructor(parent: HTMLElement, options: BoardOptions) {
		this.options = options;
		this.size = options.symbolsPerDisk;
		this.element.className = styles.board ?? "";
		this.element.dataset.mini = String(options.isMini ?? false);
		this.element.dataset.isShared = String(Boolean(options.shared));
		this.table.className = styles.table ?? "";
		this.element.append(this.table);
		parent.append(this.element);
		// The rival's panel hugs its disks, so measure the room around the panel instead
		this.space = (options.isMini && parent.closest("[data-room]")) || this.element;
		this.resizer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			this.room = entry.contentRect;
			this.fit();
		});
		this.resizer.observe(this.space);
		if (!options.isRemote && !options.shared) this.deal();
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
		return (this.options.decoys ?? 0) + this.attackDecoys;
	}
	/** The decoys an attack adds: two, and one more for each level. */
	private get attackDecoys() {
		const level = this.attacks.get("decoy") ?? 0;
		return level > 0 ? level + 1 : 0;
	}
	private pickByLevel<T>(kind: AttackKind, levels: readonly T[]) {
		return levels[Math.min(levels.length, this.attacks.get(kind) ?? 1) - 1] as T;
	}
	private getShuffleSeconds() {
		return this.pickByLevel("shuffle", SHUFFLE_SECONDS) * (this.options.shuffleCalm ?? 1);
	}
	private get realDisks() {
		return this.options.realDisks ?? 2;
	}
	get isLocked() {
		return this.lockedFor > 0;
	}
	/** Ignores taps for this long, for modes with their own rules about wrong taps. */
	lock(seconds: number) {
		this.lockedFor = seconds;
		this.showLock();
	}
	get data(): DiskData[] {
		return this.disks.map(({ symbols, slots, isReal }) => ({ symbols, slots, isReal }));
	}

	/* Dealing */

	private deal() {
		this.wanted = this.options.getWanted?.() ?? {};
		const { match, disks } = dealTable(
			{ symbolsPerDisk: this.size, realDisks: this.realDisks, decoys: this.decoys, ...this.wanted },
			this.match < 0 ? undefined : this.match,
		);
		this.match = match;
		this.replaceAll(disks);
	}

	/** For symbols that join the disks on the table. */
	private createDrawer() {
		const { without } = this.wanted;
		return createDrawer([...this.disks.flatMap(({ symbols }) => symbols), ...(without === undefined ? [] : [without])]);
	}

	private dealNext(tapped: Disk) {
		// The older disk always leaves, whichever was tapped. Otherwise a player could keep one disk and learn it by heart
		const kept = this.disks.find((disk) => disk === this.newest) ?? this.disks.find((disk) => disk !== tapped);
		const leaving = this.disks.find((disk) => disk !== kept);
		// With decoys or three real disks everything changes, or the disk that stayed would give it away
		if (this.decoys > 0 || this.realDisks > 2 || this.options.getWanted || !kept || !leaving) {
			this.deal();
			return;
		}
		const { match, disk: data } = dealNextDisk(kept, this.match, this.size);
		this.match = match;
		const next = this.createDisk(data, this.disks.indexOf(leaving));
		this.newest = next;
		leaving.element.replaceWith(next.element);
		this.disks = this.disks.map((disk) => (disk === leaving ? next : disk));
		this.keepClearOfFinger();
	}

	/** Takes everything away and deals again, because nobody was in time. */
	redeal() {
		this.deal();
	}

	/** Shows disks dealt somewhere else, for the rival in an online battle. */
	show(disks: DiskData[], match = findMatch(disks) ?? -1) {
		this.match = match;
		this.isWaiting = false;
		this.element.dataset.found = "false";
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
		if (this.options.shared) this.keepClearOfFinger();
	}

	/** Points out the match on this board, and ignores taps until the next disk. */
	reveal() {
		this.isWaiting = true;
		this.lockedFor = 0;
		this.showLock();
		this.element.dataset.found = "true";
		const elements = this.disks.flatMap((disk) => this.getSymbolElement(disk, this.match) ?? []);
		for (const element of elements) element.dataset.isMatch = "true";
		return elements.map((element) => element.getBoundingClientRect());
	}

	/** Circles the match on one disk. It follows along when new disks come. */
	setClue(isOn: boolean) {
		const disk = isOn ? this.disks.find(({ isReal }) => isReal) : undefined;
		const element = disk && !this.isWaiting ? this.getSymbolElement(disk, this.match) : undefined;
		if (element === this.clue) return;
		if (this.clue) delete this.clue.dataset.clue;
		if (element) element.dataset.clue = "true";
		this.clue = element ?? undefined;
	}

	/** Makes the match wiggle, for somebody whose teammate has been waiting. */
	hint() {
		for (const disk of this.disks) {
			this.getSymbolElement(disk, this.match)?.animate(
				[1, 1.35, 1, 1.35, 1].map((scale) => ({ scale })),
				900,
			);
		}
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
		// The rival's panel only counts their decoys
		element.hidden = Boolean(this.options.isMini) && !data.isReal;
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
		this.drawRing(disk);
		this.turnTo(disk, disk.angle);
		return disk;
	}

	private drawSymbols(disk: Disk) {
		disk.face.replaceChildren(...disk.symbols.map((_, index) => this.createSymbol(disk, index)));
	}

	private createSymbol(disk: Disk, index: number) {
		const symbol = disk.symbols[index] as number;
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
		const key = this.options.shared?.keys[index];
		if (key) {
			const label = document.createElement("kbd");
			label.textContent = key;
			label.style.setProperty("--tilt", `${-(disk.slots[index] as Slot).rotation}deg`);
			element.append(label);
		}
		return element;
	}

	/** Symbols join or leave the disks that are on the table. The one to find always stays. */
	setSize(size: number) {
		if (size === this.size || this.options.isRemote) return;
		this.size = size;
		const draw = this.createDrawer();
		for (const disk of this.disks) {
			const before = disk.symbols;
			const leaving = shuffled(before.filter((symbol) => symbol !== this.match)).slice(
				0,
				Math.max(0, before.length - size),
			);
			const symbols = before.filter((symbol) => !leaving.includes(symbol));
			while (symbols.length < size) symbols.push(draw());
			Object.assign(disk, { symbols, slots: layoutSymbols(symbols) });

			for (const symbol of leaving) {
				const element = this.getSymbolElement(disk, symbol);
				if (!element) continue;
				delete element.dataset.symbol;
				element.style.pointerEvents = "none";
				element.animate({ scale: [1, 1.3, 0] }, { duration: MOVE_MS, fill: "forwards" }).onfinish = () =>
					element.remove();
			}
			for (const [index, symbol] of symbols.entries()) {
				const element = this.getSymbolElement(disk, symbol);
				if (element) {
					element.dataset.isMoving = "true";
					placeSymbol(element, disk.slots[index] as Slot);
					setTimeout(() => delete element.dataset.isMoving, MOVE_MS);
					continue;
				}
				const added = this.createSymbol(disk, index);
				disk.face.append(added);
				added.animate({ scale: [0, 1.2, 1] }, MOVE_MS);
			}
		}
		this.options.onDeal?.();
	}

	private getSymbolElement(disk: Disk, symbol: number) {
		return disk.face.querySelector<HTMLElement>(`[data-symbol="${symbol}"]`);
	}

	/** Turns new disks so the symbol to find is never where the player just tapped. */
	private keepClearOfFinger() {
		const { shared, isMini } = this.options;
		const point = shared ? this.ownFinger : finger;
		if (!point || isMini) return;
		const turn = (-(shared?.getTurn() ?? 0) * Math.PI) / 180;
		for (const disk of this.disks) {
			const index = disk.symbols.indexOf(this.match);
			if (index < 0) continue;
			const { x, y, width, height } = disk.element.getBoundingClientRect();
			const radius = (this.diskSize || width) / 2;
			const right = (point.x - x - width / 2) / radius;
			const down = (point.y - y - height / 2) / radius;
			const local = {
				x: right * Math.cos(turn) - down * Math.sin(turn),
				y: right * Math.sin(turn) + down * Math.cos(turn),
			};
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
		this.ownFinger = finger;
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
		if (this.isStopped || this.isLocked || this.isWaiting || !(target instanceof Element)) return;
		const button = target.closest<HTMLElement>("[data-symbol]");
		const disk = this.disks.find(({ element }) => element.contains(target));
		if (!button || !disk) return;
		if (Number(button.dataset.symbol) === this.match) {
			if (this.options.shared) this.options.onMatch?.(point, this.match);
			else this.takeMatch(disk, point);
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

	/** Taps the symbol that a key stands for. */
	pressKey(index: number) {
		const [disk] = this.disks;
		const symbol = disk?.symbols[index];
		const element = disk && symbol !== undefined && this.getSymbolElement(disk, symbol);
		if (!element) return;
		const { x, y, width, height } = element.getBoundingClientRect();
		this.choose(element, { x: x + width / 2, y: y + height / 2 });
	}

	private showLock() {
		const isFrozen = Boolean(this.options.shared) && this.isLocked;
		if (this.element.dataset.frozen !== String(isFrozen)) this.element.dataset.frozen = String(isFrozen);
	}

	/** A wrong pick: the board shakes and ignores taps for a moment. */
	shake(isPenalty = true) {
		const isRace = this.options.shared && !this.options.shared.isTogether;
		if (isPenalty) this.lockedFor = isRace ? SHARED_WRONG_PAUSE_SECONDS : WRONG_PAUSE_SECONDS;
		this.showLock();
		this.element.animate(
			[0, -10, 9, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
			400,
		);
	}

	/* Attacks */

	setAttacks(attacks: Iterable<{ kind: AttackKind; level: number }>) {
		const next: Levels = new Map([...attacks].map(({ kind, level }) => [kind, level]));
		const changed = ATTACK_KINDS.filter((kind) => next.get(kind) !== this.attacks.get(kind));
		if (changed.length === 0) return;
		const started = changed.filter((kind) => !this.attacks.has(kind));
		this.attacks = next;
		this.element.dataset.attacks = [...next.keys()].join(" ");
		for (const kind of changed) this.element.dataset[kind] = String(next.get(kind) ?? 0);
		for (const disk of this.disks) this.drawRing(disk, started.length > 0);
		if (started.includes("spin")) this.spunFor = 0;
		if (changed.includes("shuffle")) this.shuffleIn = this.getShuffleSeconds();
		if (started.includes("swap")) this.swapIn = 0.4;
		if (!next.has("jitter")) for (const { element } of this.disks) element.style.translate = "";
		if (this.options.isRemote || !changed.includes("decoy")) return;
		const missing = this.decoys - this.disks.filter(({ isReal }) => !isReal).length;
		if (missing > 0) this.addDecoys(missing);
		if (missing < 0) this.removeDecoys(-missing);
	}

	/** One ring around the disk, shared out between the attacks on it. */
	private drawRing(disk: Disk, isStarting = false) {
		const kinds = [...this.attacks.keys()];
		const known = disk.element.querySelector<HTMLElement>("[data-ring]");
		if (kinds.length === 0) {
			known?.remove();
			return;
		}
		const ring = isStarting || !known ? document.createElement("div") : known;
		ring.className = styles.ring ?? "";
		ring.dataset.ring = kinds.join(" ");
		ring.dataset.isStarting = String(isStarting);
		const share = 360 / kinds.length;
		const gap = kinds.length > 1 ? ARC_GAP_DEGREES / 2 : 0;
		const parts = kinds.map((kind, index) => {
			const [from, to] = [index * share + gap, (index + 1) * share - gap];
			return `transparent 0 ${from}deg, ${ATTACKS[kind].tint} 0 ${to}deg`;
		});
		// Starts at the badges, so the first and the last one sit next to their own color
		ring.style.setProperty("--parts", `conic-gradient(from -45deg, ${parts.join(", ")}, transparent 0)`);
		if (known !== ring) {
			known?.remove();
			disk.element.append(ring);
		}
		this.drawBadges(disk, kinds);
	}

	/** What each color stands for. With several disks to look at, the colors alone are enough. */
	private drawBadges(disk: Disk, kinds: AttackKind[]) {
		for (const badge of disk.element.querySelectorAll("[data-badge]")) badge.remove();
		if (!this.options.shared) return;
		for (const [index, kind] of kinds.entries()) {
			const badge = document.createElement("span");
			badge.className = styles.badge ?? "";
			badge.dataset.badge = kind;
			badge.style.setProperty("--tint", ATTACKS[kind].tint);
			badge.style.setProperty("--place", String(index - (kinds.length - 1) / 2));
			badge.innerHTML = getRingBadgeSvg(kind);
			disk.element.append(badge);
		}
	}

	/** Decoys join and leave without touching the two disks the player is studying. */
	private addDecoys(count: number) {
		const draw = this.createDrawer();
		for (let i = 0; i < count; i++) {
			const disk = createDisk({ symbolsPerDisk: this.size, isReal: false }, draw);
			this.disks.splice(Math.floor(between(0, this.disks.length + 1)), 0, this.createDisk(disk, i));
		}
		this.table.replaceChildren(...this.disks.map(({ element }) => element));
		this.fit();
		this.options.onDeal?.();
	}
	private removeDecoys(count: number) {
		let toRemove = count;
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
		this.shuffleIn = this.getShuffleSeconds();
		if (!this.options.isMini) shoutShuffle(this.element);
		if (this.options.isRemote) return;
		const { match, disks } = dealTable(
			{ symbolsPerDisk: this.size, realDisks: this.realDisks, decoys: this.decoys, ...this.wanted },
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
		if (this.options.shared) disk.face.style.setProperty("--upright", `${-disk.angle.toFixed(2)}deg`);
	}

	private getTurnSpeed(disk: Disk, seconds: number) {
		const { start, more, top } = this.pickByLevel("spin", SPIN);
		const spin = this.attacks.has("spin") ? Math.min(top, start + this.spunFor * more) : 0;
		if (this.attacks.has("jitter")) {
			disk.joltIn -= seconds;
			if (disk.joltIn <= 0) {
				const { push, wait, jump } = this.pickByLevel("jitter", JITTER);
				disk.joltIn = between(0.12, wait);
				disk.push = Math.random() < 0.18 ? 0 : between(60, push + spin * 0.4) * pick([-1, 1]);
				const distance = this.options.isMini ? jump / 4 : jump;
				disk.element.style.translate = `${between(-distance, distance)}px ${between(-distance, distance)}px`;
			}
			return disk.push;
		}
		return disk.direction * (spin + (preferences.isRotationOn() ? TURN_SPEED * (this.options.speed ?? 1) : 0));
	}

	tick(seconds: number) {
		this.lockedFor = Math.max(0, this.lockedFor - seconds);
		this.showLock();
		if (this.isStopped) return;
		if (this.attacks.has("spin")) this.spunFor += seconds;
		if (this.attacks.has("shuffle")) {
			this.shuffleIn -= seconds;
			if (this.shuffleIn <= 0) this.shuffleSymbols();
		}
		if (this.attacks.has("swap")) {
			this.swapIn -= seconds;
			if (this.swapIn <= 0) {
				this.swapIn = this.pickByLevel("swap", SWAP_SECONDS) * between(0.75, 1.25);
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

	private showDecoyCount(count: number) {
		if (count > 0) this.table.dataset.more = `+${count}`;
		else delete this.table.dataset.more;
	}

	/** Sizes the disks to the space around them. */
	private fit() {
		const { width, height } = this.room;
		if (!width || !height || !this.disks.length) return;
		const { isMini = false } = this.options;
		const gap = isMini ? MINI_GAP : Math.min(40, Math.max(26, Math.min(width, height) * 0.06));
		const sharedEdge = Math.min(SHARED_EDGE.most, Math.min(width, height) * SHARED_EDGE.part);
		const edge = isMini ? gap : this.options.shared ? sharedEdge : BOARD_EDGE;
		const decoys = this.disks.filter(({ isReal }) => !isReal).length;
		const count = this.disks.length - (isMini ? decoys : 0);
		if (isMini) this.showDecoyCount(decoys);
		const { columns, size } = arrange({ width, height, count, gap, edge, isMini });
		this.diskSize = size;
		this.table.style.setProperty("--disk-size", `${size}px`);
		this.table.style.gap = `${gap}px`;
		this.table.style.setProperty("--outline", `${scaleLine(size, 0.017, 6)}px`);
		this.table.style.setProperty("--ring", `${scaleLine(size, 0.022, 8)}px`);
		// The rival's panel hugs their disks, so its padding is even too
		if (isMini) this.table.style.padding = `${gap}px`;
		this.table.style.width = `${columns * size + (columns + (isMini ? 1 : -1)) * gap + 1}px`;
	}
}
