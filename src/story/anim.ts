/** Plays the rigs and effects live: one loop for the whole app, and a drawing that only touches the attributes that changed. */
// @ts-nocheck the drawings are plain JavaScript
import { frame, pose } from "./drawings/cast/engine.mjs";

export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* The loop. Everything that moves runs from here, at 60 fps or less, and stops while the tab is hidden */
type Task = (seconds: number, now: number) => void;
const tasks = new Set<Task>();
/** Scripting time of each frame, for the tests. */
export const cost = { on: false, frames: [] as number[] };
let last = 0;
let isRunning = false;
function loop(now: number) {
	if (!tasks.size) {
		isRunning = false;
		return;
	}
	requestAnimationFrame(loop);
	if (now - last < 14) return;
	const seconds = Math.min(0.1, (now - last) / 1000);
	last = now;
	if (document.hidden) return;
	const start = cost.on ? performance.now() : 0;
	for (const task of [...tasks]) if (tasks.has(task)) task(seconds, now);
	if (cost.on) cost.frames.push(performance.now() - start);
}
export function onFrame(task: Task) {
	tasks.add(task);
	if (!isRunning) {
		isRunning = true;
		requestAnimationFrame(loop);
	}
	return () => {
		tasks.delete(task);
	};
}

/* Ids have to be different in every drawing on the page */
let drawings = 0;
const ID = /\bid="([^"]+)"/g,
	URL_REF = /url\(#([^)]+)\)/g,
	HREF = /href="#([^"]+)"/g;
export const nextPrefix = () => `k${++drawings}-`;
export const uniq = (markup: string, prefix = nextPrefix()) =>
	markup.replace(ID, `id="${prefix}$1"`).replace(URL_REF, `url(#${prefix}$1)`).replace(HREF, `href="#${prefix}$1"`);

const SVG = "http://www.w3.org/2000/svg";
/** Splitting at the quotes gives markup, value, markup, value... In a rig the markup is the same in every pose, so only values have to be compared. */
const split = (markup: string) => markup.split('"');

/* Effects and films add and drop shapes as they go. For those the two pictures are compared as trees, and whatever is still there stays */
type Branch = {
	tag: string;
	names: string[];
	values: string[];
	children: Branch[];
	count: number;
	text?: string;
	el?: Node;
};
const steps = new Map<string, [kind: number, text: string][]>();
const OPEN = 0,
	CLOSE = 1,
	NAME = 2,
	TEXT = 3;
/** What one piece of markup between two quotes does: open a tag, close one, name an attribute. */
function readMarkup(piece: string) {
	let list = steps.get(piece);
	if (list) return list;
	list = [];
	for (const [all, open, name, text] of piece.matchAll(/\/>|<\/[^>]+>|<([a-zA-Z][\w:-]*)|([\w:-]+)=$|>([^<]*)/g)) {
		if (open) list.push([OPEN, open]);
		else if (name) list.push([NAME, name]);
		else if (all[0] === ">") {
			if (text) list.push([TEXT, text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")]);
		} else list.push([CLOSE, ""]);
	}
	if (steps.size > 4000) steps.clear();
	steps.set(piece, list);
	return list;
}
function grow(parts: string[]) {
	const root: Branch = { tag: "", names: [], values: [], children: [], count: 0 },
		path = [root];
	for (let i = 0; i < parts.length; i += 2) {
		for (const [kind, text] of readMarkup(parts[i])) {
			const top = path[path.length - 1];
			if (kind === OPEN) {
				const next = { tag: text, names: [], values: [], children: [], count: 0 };
				top.children.push(next);
				path.push(next);
			} else if (kind === CLOSE) {
				if (path.length > 1) {
					path.pop();
					path[path.length - 1].count += top.count + 1;
				}
			} else if (kind === TEXT) top.children.push({ tag: "#", names: [], values: [], children: [], count: 0, text });
			else {
				top.names.push(text);
				top.values.push(parts[i + 1]);
			}
		}
	}
	return root;
}

export class Drawing {
	readonly prefix = nextPrefix();
	private parts?: string[];
	private slots?: ({ el: Element; name: string } | undefined)[];
	private tree?: Branch;
	constructor(readonly element: SVGElement) {}
	show(markup: string) {
		this.showParts(split(markup));
	}
	showParts(next: string[]) {
		const old = this.parts;
		if (old === next) return;
		this.parts = next;
		if (!old) {
			this.element.innerHTML = uniq(next.join('"'), this.prefix);
			return;
		}
		if (old.length !== next.length || !this.isAlike(old, next)) {
			const from = this.tree ?? this.plant(grow(old)),
				to = grow(next);
			this.compare(this.element, from.children, to.children);
			this.tree = to;
			this.slots = undefined;
			return;
		}
		this.tree = undefined;
		for (let i = 1; i < next.length; i += 2) {
			if (next[i] === old[i]) continue;
			this.slots ??= this.findSlots(next);
			const slot = this.slots[i];
			if (slot) this.set(slot.el, slot.name, next[i]);
		}
	}
	private set(el: Element, name: string, value: string) {
		const own =
			name === "id"
				? this.prefix + value
				: value.startsWith("url(#")
					? `url(#${this.prefix}${value.slice(5)}`
					: name === "href" && value[0] === "#"
						? `#${this.prefix}${value.slice(1)}`
						: value;
		if (name === "xmlns") return;
		el.setAttribute(name, own);
	}
	private isAlike(a: string[], b: string[]) {
		for (let i = 0; i < a.length; i += 2) if (a[i] !== b[i]) return false;
		return true;
	}
	private findSlots(parts: string[]) {
		const elements = this.element.querySelectorAll("*"),
			slots = [];
		let at = -1;
		for (let i = 0; i < parts.length - 1; i += 2) {
			at += parts[i].match(/<[a-zA-Z]/g)?.length ?? 0;
			slots[i + 1] = { el: elements[at], name: /([\w:-]+)=$/.exec(parts[i])?.[1] ?? "data-x" };
		}
		return slots;
	}
	/** Ties a tree to the elements that are on the page already. */
	private plant(root: Branch) {
		const walk = (branch: Branch, node: Node) => {
			branch.el = node;
			let child = node.firstChild;
			for (const each of branch.children) {
				if (!child) return;
				walk(each, child);
				child = child.nextSibling;
			}
		};
		walk(root, this.element);
		return root;
	}
	private make(branch: Branch): Node {
		if (branch.text !== undefined) {
			branch.el = document.createTextNode(branch.text);
			return branch.el;
		}
		const el = document.createElementNS(SVG, branch.tag);
		for (let i = 0; i < branch.names.length; i++) this.set(el, branch.names[i], branch.values[i]);
		for (const child of branch.children) el.append(this.make(child));
		branch.el = el;
		return el;
	}
	private compare(parent: Node, from: Branch[], to: Branch[]) {
		let at = 0;
		const drop = (branch: Branch) => {
			(branch.el as ChildNode | undefined)?.remove();
		};
		for (const next of to) {
			// The same shape may be a few places further on, when small ones in front of it have gone
			let found = at,
				passed = 0;
			while (
				found < from.length &&
				(from[found].tag !== next.tag || from[found].count !== next.count || !from[found].el)
			) {
				passed += from[found].count + 1;
				found = passed > 12 ? from.length : found + 1;
			}
			if (found >= from.length) {
				parent.insertBefore(this.make(next), from[at]?.el ?? null);
				continue;
			}
			while (at < found) drop(from[at++]);
			const old = from[at++],
				el = old.el as Element;
			next.el = el;
			if (next.text !== undefined) {
				if (next.text !== old.text) el.textContent = next.text;
				continue;
			}
			const isSame = old.names.length === next.names.length && old.names.every((name, i) => name === next.names[i]);
			if (!isSame) for (const name of old.names) if (!next.names.includes(name)) el.removeAttribute(name);
			for (let i = 0; i < next.names.length; i++)
				if (next.values[i] !== (isSame ? old.values[i] : old.values[old.names.indexOf(next.names[i])]))
					this.set(el, next.names[i], next.values[i]);
			this.compare(el, old.children, next.children);
		}
		while (at < from.length) drop(from[at++]);
	}
}

/* Poses are drawn at 30 fps. Loops come back to the same frames, so a drawn frame is kept */
const FPS = 30,
	MOST = 900;
/** Slice's quick answer to a tap: two frames wound up, a lunge, and the arm fully out at 0.1 s. It is his attack, played faster, with the whole body thrown forward. */
const STRIKE = [
	[0, 0, 0],
	[0.034, 0, 0],
	[0.067, 0.085, 0.5],
	[0.1, 0.167, 1],
	[0.2, 0.22, 0.95],
	[0.43, 0.42, 0],
] as const;
/** How much of the way to the enemy he has covered. */
function dash(time: number) {
	let i = 1;
	while (i < STRIKE.length - 1 && time > STRIKE[i]![0]) i++;
	const a = STRIKE[i - 1]!,
		b = STRIKE[i]!;
	return a[2] + (b[2] - a[2]) * Math.min(1, (time - a[0]) / (b[0] - a[0]));
}
function posed(rig, clip: string, time: number, options = {}) {
	if (clip === "strike") {
		let i = 1;
		while (i < STRIKE.length - 1 && time > STRIKE[i]![0]) i++;
		const a = STRIKE[i - 1]!,
			b = STRIKE[i]!,
			k = Math.min(1, (time - a[0]) / (b[0] - a[0]));
		return pose(rig, "attack", a[1] + (b[1] - a[1]) * k);
	}
	const p = pose(rig, clip, time, options);
	// The hand at his moustache reads as a raised finger when he is small, so here it is a closed glove
	if (rig.id === "king" && Math.abs(p.hL - 2) < 0.9) p.hL = 1;
	return p;
}
const kept = new Map<string, string[]>(),
	first = new Map<string, string[]>();
export const forgetFrames = () => {
	kept.clear();
};
function getParts(rig, clip: string, index: number, line = 1) {
	const name = rig.key ?? rig.id,
		key = `${name}/${clip}/${index}/${line}`,
		drawn = `${name}/${line}`;
	let parts = kept.get(key);
	if (parts) return parts;
	parts = split(frame(rig, posed(rig, clip, index / FPS), line));
	// Share the strings that never change, which also makes comparing them quick
	const base = first.get(drawn);
	if (!base) first.set(drawn, parts);
	else if (base.length === parts.length)
		for (let i = 0; i < parts.length; i++) if (parts[i] === base[i]) parts[i] = base[i];
	if (kept.size >= MOST) kept.delete(kept.keys().next().value);
	kept.set(key, parts);
	return parts;
}

/** Works out how somebody moves before they turn up, one clip at a time. */
export const learnMoves = (rig) => Object.keys(rig.clips).map((clip) => () => void posed(rig, clip, 0));

/** Draws frames ahead of time, one for each frame of the screen, so that a sudden move costs no more than standing still. */
export function warmUp(list: [actor: Actor, clips: string[]][], isBusy: () => boolean) {
	if (isStill()) return () => {};
	const jobs = list.flatMap(([{ rig, line }, clips]) =>
		clips.flatMap((clip) => {
			const { dur, loop } = rig.clips[clip] ?? { dur: 0 };
			return Array.from({ length: dur ? Math.round(dur * FPS) + (loop ? 0 : 1) : 0 }, (_, index) => [
				rig,
				clip,
				index,
				line,
			]);
		}),
	);
	let at = 0;
	let wait = 0;
	// Quickly while "Ready" is on the screen, and then only now and then
	const stop = onFrame(() => {
		if (isBusy() && wait++ % 3) return;
		for (let i = isBusy() ? 1 : 4; i > 0; i--) {
			const job = jobs[at++];
			if (!job) {
				stop();
				return;
			}
			getParts(...job);
		}
	});
	return stop;
}

/** The one pose that tells each clip, for people who asked for less motion. */
const KEY_TIME = {
	idle: 0,
	windup: 1,
	windupTwo: 1.2,
	attack: 0.17,
	strike: 0.1,
	attackTwo: 0.2,
	hit: 0.17,
	hitSpin: 1.1,
	hitBlink: 0.6,
	hitSwap: 0.66,
	hitSpotlight: 0.5,
	hitJitter: 1.0,
	defeat: 1.8,
	cheer: 0.34,
	talk: 0.3,
	rage: 0.72,
};
/** A clip can only be cut off by one that matters as much. */
const RANK = {
	idle: 0,
	talk: 0,
	cheer: 2,
	hit: 3,
	strike: 3,
	hitSpin: 4,
	hitBlink: 4,
	hitSwap: 4,
	hitSpotlight: 4,
	hitJitter: 4,
	attack: 5,
	attackTwo: 5,
	windup: 6,
	windupTwo: 6,
	rage: 7,
	defeat: 9,
};
const BLEND = 0.12;
const seen = new IntersectionObserver((entries) => {
	for (const entry of entries) (entry.target as { actor?: Actor }).actor!.isSeen = entry.isIntersecting;
});
let turn = 0;

export type Place = { x: number; y: number; h: number; flip?: number };
export class Actor {
	readonly element = document.createElementNS(SVG, "svg");
	readonly drawing = new Drawing(this.element);
	isSeen = true;
	clip = "idle";
	time = 0;
	private from?: Record<string, number>;
	private pose?: Record<string, number>;
	private stay = false;
	private wait: number;
	private shown = "";
	/** How far a strike carries the body, in the stage's own units. */
	reach = 0;
	/** How far each clip has to step aside to stay on the screen, in the stage's own units. */
	aside?: (clip: string) => number;
	private isAway = false;
	private turned = "";
	/** Makes the contour about 2 px wide on a stage, however small the figure is. */
	line = 1;
	constructor(
		public rig,
		place?: Place,
		private readonly stage?: { scale: number },
	) {
		this.element.setAttribute("viewBox", "0 0 400 400");
		this.element.setAttribute("class", "actor");
		this.element.setAttribute("aria-hidden", "true");
		// Neighbours draw on different frames, so the work is spread out
		this.wait = (turn++ % 2) / 60;
		this.setEdge();
		(this.element as { actor?: Actor }).actor = this;
		seen.observe(this.element);
		if (place) this.put(place);
		this.draw();
	}
	/** Somebody nobody has met has a soft light edge, so that the dark figure shows on any background. */
	private setEdge() {
		this.element.classList.toggle("shadow", Boolean(this.rig.edge));
	}
	/** The same body in other colours, in the middle of whatever it is doing. */
	recast(rig) {
		this.rig = rig;
		this.shown = "";
		this.setEdge();
		this.draw();
	}
	/** Feet at x, y. `h` is how tall a 300-unit body stands. */
	put({ x, y, h, flip = 1 }: Place) {
		const k = h / 300;
		this.turned = flip < 0 ? "scaleX(-1)" : "";
		if (this.stage) {
			const line = Math.round(Math.min(3, Math.max(0.6, 2 / (3.2 * k * this.stage.scale))) * 20) / 20;
			if (line !== this.line) {
				this.line = line;
				this.shown = "";
			}
		}
		this.element.style.cssText = `position:absolute;overflow:visible;pointer-events:none;width:${400 * k}px;height:${400 * k}px;left:${x - 200 * k}px;top:${y - 360 * k}px;transform-origin:50% 90%;${this.turned ? `transform:${this.turned};` : ""}${this.rig.edge ? `--edge:${this.rig.edge}` : ""}`;
		this.step();
	}
	private step() {
		if (this.aside) this.element.style.translate = `${this.aside(this.clip).toFixed(1)}px 0`;
	}
	get rank() {
		return this.isDone ? 0 : (RANK[this.clip] ?? 0);
	}
	private get isDone() {
		const { dur, loop } = this.rig.clips[this.clip];
		return !loop && !this.stay && this.time >= dur;
	}
	/** `force` cuts anything off. `stay` keeps a loop going, or holds the last pose, until the next clip. */
	play(clip: string, { force = false, stay = false } = {}) {
		if (!this.rig.clips[clip]) clip = "hit";
		if (!force && (RANK[clip] ?? 0) < this.rank) return false;
		// An answer to a tap must show at once, so it does not blend in
		this.from = clip === "strike" ? undefined : (this.pose ?? posed(this.rig, this.clip, this.time));
		if (clip === "strike") this.pose = undefined;
		this.clip = clip;
		this.time = 0;
		this.stay = stay || Boolean(this.rig.clips[clip].hold);
		this.wait = 0;
		this.step();
		return true;
	}
	update(seconds: number) {
		this.time += seconds;
		const { dur, loop } = this.rig.clips[this.clip];
		if (this.clip !== "idle" && !this.stay && this.time >= dur) {
			const over = this.time - dur;
			this.play("idle", { force: true });
			this.time = over;
			void loop;
		}
		this.wait -= seconds;
		if (this.wait > 0.004) return;
		this.wait = Math.max(0, this.wait + 1 / FPS);
		if (this.isSeen) this.draw();
	}
	draw() {
		if (this.clip === "strike" && !isStill()) {
			// Wound up he leans out of his spot, so he starts a step further in
			this.element.style.transform = `translateX(${(9 * Math.max(0, 1 - this.time / 0.43) + this.reach * dash(this.time)).toFixed(1)}px) ${this.turned}`;
			this.isAway = true;
		} else if (this.isAway) {
			this.element.style.transform = this.turned;
			this.isAway = false;
		}
		const { rig, clip } = this;
		const { dur, loop } = rig.clips[clip];
		if (isStill()) {
			this.pose = undefined;
			this.from = undefined;
			if (this.shown !== clip)
				this.drawing.show(frame(rig, posed(rig, clip, Math.min(dur, KEY_TIME[clip] ?? dur * 0.6)), this.line));
			this.shown = clip;
			return;
		}
		if (this.from && this.time < BLEND) {
			this.pose = posed(rig, clip, this.time, { from: this.from, blend: BLEND });
			this.drawing.show(frame(rig, this.pose, this.line));
			return;
		}
		this.from = this.pose = undefined;
		const count = Math.round(dur * FPS),
			index = Math.floor(this.time * FPS + 0.01);
		this.drawing.showParts(getParts(rig, clip, loop ? index % count : Math.min(index, count), this.line));
	}
	destroy() {
		seen.unobserve(this.element);
		this.element.remove();
	}
}
/** One still pose, for buttons and labels. */
export const still = (rig, clip: string, time: number, viewBox: string, line = 1) =>
	`<svg viewBox="${viewBox}" aria-hidden="true">${uniq(frame(rig, posed(rig, clip, time), line))}</svg>`;
