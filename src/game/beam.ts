/** Each side's color, with a darker and a paler tint for its beam. */
export const SIDE_COLORS = [
	{ light: "#4f93ff", dark: "#2467e8", pale: "#cfe6ff", name: "blue" },
	{ light: "#ff7a45", dark: "#e2502a", pale: "#ffe1c4", name: "red" },
	{ light: "#4fcf8b", dark: "#25a565", pale: "#d3f7e2", name: "green" },
	{ light: "#ffc93d", dark: "#d98a0b", pale: "#fff1c2", name: "yellow" },
] as const;

const INK = "#081732";
const OUTLINE = 4;
/** Half the height of a beam, and of the swollen front where it hits another one. */
const RADIUS = 12;
const FRONT = 21;
/** How far back from the front the swelling reaches. */
const NECK = 20;
/** How deep the stronger beam dents the other one. */
const DENT = 13;
/** The bright middle of a beam, as parts of its height. */
const CORES = [0.5, 0.26];
const BALL = 3.4;
const BALL_GAP = 12;
const BALL_SPEED = 80;
/** Balls grow over this distance on their way to the front. */
const BALL_GROWTH = 150;
/** How stiffly the beams chase the score. They overshoot a little, so every push has weight. */
const STIFFNESS = 90;
const DAMPING = 9;
/** The clash stays swollen when a beam is shorter than this part of the bar. */
const LAST_GASP = 0.17;
/** The shortest a beam gets, so its color still shows. */
const SLIVER = 46;

type Clash = { at: number; speed: number; target: number; heat: number };
type Point = [x: number, y: number];
/** Where a beam ends. A front presses on the next beam, and an end is the edge of the bar. */
type Edge = { x: number; heat: number; push: number; isFront: boolean };

export type BeamShare = { color: number; share: number };

const toPath = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
const toCircle = (x: number, y: number, radius: number) => {
	const r = radius.toFixed(1);
	return `M${(x - radius).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${(radius * 2).toFixed(1)} 0a${r} ${r} 0 1 0 ${(-radius * 2).toFixed(1)} 0Z`;
};
/** Evenly spaced numbers from one value to another, both included. */
const range = (from: number, to: number, steps: number) =>
	Array.from({ length: steps + 1 }, (_, index) => from + ((to - from) * index) / steps);

/**
 * The bar across the top of a battle: every side fires a beam full of streaming balls, and where two meet,
 * their fronts push each other back and forth. The stronger one dents the other.
 */
export class Beam {
	private readonly resizer: ResizeObserver;
	private readonly outline: SVGPathElement;
	private paths: SVGPathElement[][] = [];
	private width = 0;
	private shares: BeamShare[] = [];
	private clashes: Clash[] = [];
	private time = 0;
	private readonly isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;

	constructor(private readonly svg: SVGSVGElement) {
		this.outline = this.addPath(INK);
		this.outline.setAttribute("stroke", INK);
		this.outline.setAttribute("stroke-width", String(OUTLINE * 2));
		this.outline.setAttribute("stroke-linejoin", "round");
		this.resizer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			const { width, height } = entry.contentRect;
			this.width = width;
			svg.setAttribute("viewBox", `0 ${-height / 2} ${width} ${height}`);
			this.draw();
		});
		this.resizer.observe(svg);
	}

	destroy() {
		this.resizer.disconnect();
		this.svg.replaceChildren();
	}

	private addPath(fill: string) {
		const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
		path.setAttribute("fill", fill);
		this.svg.append(path);
		return path;
	}

	/** Shares run from left to right and add up to 1. */
	setShares(shares: BeamShare[]) {
		if (shares.map(({ color }) => color).join() !== this.shares.map(({ color }) => color).join()) {
			for (const path of this.paths.flat()) path.remove();
			this.paths = shares.map(({ color }) => {
				const { light, dark, pale } = SIDE_COLORS[color] ?? SIDE_COLORS[0];
				return [light, pale, "#fff", dark].map((fill) => this.addPath(fill));
			});
		}
		this.shares = shares;
		let edge = 0;
		const targets = shares.slice(0, -1).map(({ share }) => {
			edge += share;
			return edge;
		});
		if (targets.length !== this.clashes.length) {
			this.clashes = targets.map((target) => ({ at: target, speed: 0, target, heat: 0 }));
			this.draw();
			return;
		}
		for (const [index, clash] of this.clashes.entries()) {
			const target = targets[index] as number;
			const moved = Math.abs(target - clash.target);
			if (moved < 0.001) continue;
			clash.target = target;
			clash.heat = Math.max(clash.heat, Math.min(1, 0.45 + moved * 6));
		}
	}

	tick(seconds: number) {
		this.time += seconds;
		for (const clash of this.clashes) {
			if (this.isCalm) clash.at = clash.target;
			clash.speed += ((clash.target - clash.at) * STIFFNESS - clash.speed * DAMPING) * seconds;
			clash.at += clash.speed * seconds;
			const isNearEnd = clash.target < LAST_GASP || clash.target > 1 - LAST_GASP;
			clash.heat = Math.max(isNearEnd ? 0.6 : 0, clash.heat - seconds * 1.6);
		}
		this.draw();
	}

	/** Even a beaten side keeps a sliver of its beam, so clashes never slide off the end or over each other. */
	private getEdges(): Edge[] {
		const start = OUTLINE;
		const end = this.width - OUTLINE;
		const sliver = Math.min(SLIVER, (end - start) / this.shares.length);
		const xs = [start, ...this.clashes.map(({ at }) => start + at * (end - start)), end];
		const last = xs.length - 1;
		for (let i = 1; i < last; i++) xs[i] = Math.max(xs[i] as number, (xs[i - 1] as number) + sliver);
		for (let i = last - 1; i > 0; i--) xs[i] = Math.min(xs[i] as number, (xs[i + 1] as number) - sliver);
		return xs.map((x, index) => {
			const clash = this.clashes[index - 1];
			if (!clash || index === last) return { x, heat: 0, push: 0, isFront: false };
			// While nobody scores, the fronts still wrestle a little
			const wrestle = this.isCalm
				? 0
				: Math.sin(this.time * 2.1 + index) * 0.5 + Math.sin(this.time * 5.3 + index) * 0.25;
			const push = Math.max(-1.2, Math.min(1.2, wrestle + clash.speed * 2.5));
			return { x, heat: clash.heat, push, isFront: true };
		});
	}

	private draw() {
		if (!this.width || !this.shares.length) return;
		const edges = this.getEdges();
		const bodies = this.shares.map((_, index) => this.drawBeam(index, edges[index] as Edge, edges[index + 1] as Edge));
		this.outline.setAttribute("d", bodies.join(""));
	}

	private drawBeam(index: number, from: Edge, to: Edge) {
		const length = to.x - from.x;
		const neck = Math.min(NECK, length / 3);
		const swell = ({ x: edge, heat, isFront }: Edge, x: number) =>
			isFront ? (FRONT - RADIUS + heat * 3) * Math.exp(-(((x - edge) / neck) ** 2)) : 0;
		const pulse = (x: number) => (this.isCalm ? 0 : Math.sin(x * 0.09 + this.time * 20) * 0.9);
		const getHalf = (x: number) => RADIUS + pulse(x) + Math.max(swell(from, x), swell(to, x));

		const inset = Math.min(RADIUS, length / 3);
		/** The right or left end of the beam from top to bottom. `scale` shrinks it, for the core. */
		const getEnd = (edge: Edge, inward: 1 | -1, scale: number): Point[] => {
			// A rounded end continues the sides from where they stop
			const half = getHalf(edge.isFront ? edge.x : edge.x + inward * inset) * scale;
			return range(-1, 1, 12).map((part) => {
				const dent = edge.push * DENT * (0.72 - part ** 2 * scale ** 2);
				const round = edge.isFront ? 0 : (1 - Math.sqrt(1 - part ** 2)) * inset * scale;
				return [edge.x + (edge.isFront ? dent : 0) + inward * (round + (1 - scale) * 9), part * half];
			});
		};
		const getShape = (scale: number) => {
			const xs = range(
				from.x + (from.isFront ? 1 : inset),
				to.x - (to.isFront ? 1 : inset),
				Math.max(4, Math.round(length / 7)),
			);
			return toPath([
				...xs.map((x): Point => [x, -getHalf(x) * scale]),
				...getEnd(to, -1, scale),
				...xs.toReversed().map((x): Point => [x, getHalf(x) * scale]),
				...getEnd(from, 1, scale).toReversed(),
			]);
		};

		const [body, pale, white, balls] = this.paths[index] ?? [];
		const shape = getShape(1);
		body?.setAttribute("d", shape);
		pale?.setAttribute("d", getShape(CORES[0] as number));
		white?.setAttribute("d", getShape(CORES[1] as number));
		balls?.setAttribute("d", this.getBalls(from, to, getHalf));
		return shape;
	}

	/** Balls stream towards every front and grow on the way. A beam between two others fires both ways. */
	private getBalls(from: Edge, to: Edge, getHalf: (x: number) => number) {
		const flow = this.isCalm ? 0 : this.time * BALL_SPEED;
		const reach = from.isFront && to.isFront ? (to.x - from.x) / 2 : to.x - from.x - RADIUS;
		let path = "";
		for (const [edge, inward] of [
			[from, 1],
			[to, -1],
		] as const) {
			if (!edge.isFront) continue;
			for (const row of [-1, 1]) {
				const offset = row > 0 ? BALL_GAP / 2 : 0;
				for (let back = BALL_GAP - ((flow + offset) % BALL_GAP) + 5; back < reach; back += BALL_GAP) {
					const x = edge.x + inward * back;
					const size = BALL * (0.35 + 0.65 * Math.max(0, 1 - back / BALL_GROWTH));
					path += toCircle(x, row * getHalf(x) * 0.74, size);
				}
			}
		}
		return path;
	}
}
