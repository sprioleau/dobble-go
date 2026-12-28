import { between, pick } from "./random";

/** Each side's color, and a darker tint of it for the stripes. */
export const SIDE_COLORS = [
	{ light: "#4f93ff", dark: "#2467e8", name: "blue" },
	{ light: "#ff7a45", dark: "#e2502a", name: "red" },
	{ light: "#4fcf8b", dark: "#25a565", name: "green" },
	{ light: "#ffc93d", dark: "#eba11a", name: "yellow" },
] as const;

const INK = "#081732";
const STRIPE = 13;
const STRIPE_SPEED = 46;
const OUTLINE = 4;
/** The rest of the canvas is room for the clash. */
const BAR_HEIGHT = 0.38;
/** How stiffly the beams chase the score. They overshoot a little, so every push has weight. */
const STIFFNESS = 90;
const DAMPING = 9;
/** The clash stays swollen when a beam is shorter than this part of the bar. */
const LAST_GASP = 0.17;
/** The shortest a beam gets, next to the height of the bar. Wider than the clash, so its color still shows. */
const SLIVER = 1.7;

type Clash = { at: number; speed: number; target: number; heat: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string };

export type BeamShare = { color: number; share: number };

/**
 * The bar across the top of a battle: every side fires a striped beam, and they push each other
 * back and forth. Drawn on a canvas, because the place where they meet never stands still.
 */
export class Beam {
	private readonly context: CanvasRenderingContext2D | null;
	private readonly resizer: ResizeObserver;
	private width = 0;
	private height = 0;
	private shares: BeamShare[] = [];
	private clashes: Clash[] = [];
	private sparks: Spark[] = [];
	private time = 0;
	private readonly isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;

	constructor(private readonly canvas: HTMLCanvasElement) {
		this.context = canvas.getContext("2d");
		this.resizer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			this.width = entry.contentRect.width;
			this.height = entry.contentRect.height;
			const ratio = Math.min(devicePixelRatio, 2);
			canvas.width = this.width * ratio;
			canvas.height = this.height * ratio;
			this.context?.setTransform(ratio, 0, 0, ratio, 0, 0);
			this.draw();
		});
		this.resizer.observe(canvas);
	}

	destroy() {
		this.resizer.disconnect();
	}

	/** Shares run from left to right and add up to 1. */
	setShares(shares: BeamShare[]) {
		this.shares = shares;
		let edge = 0;
		const targets = shares.slice(0, -1).map(({ share }) => {
			edge += share;
			return edge;
		});
		if (targets.length !== this.clashes.length) {
			this.clashes = targets.map((target) => ({ at: target, speed: 0, target, heat: 0 }));
			return;
		}
		for (const [index, clash] of this.clashes.entries()) {
			const target = targets[index] as number;
			const moved = Math.abs(target - clash.target);
			if (moved < 0.001) continue;
			clash.target = target;
			this.flare(clash, Math.min(1, 0.45 + moved * 6));
		}
	}

	private flare(clash: Clash, heat: number) {
		clash.heat = Math.max(clash.heat, heat);
		if (this.isCalm) return;
		const colors = ["#fff", "#f9d744", ...this.shares.map(({ color }) => SIDE_COLORS[color]?.light ?? "#fff")];
		for (let i = 0; i < 4 + heat * 8; i++) {
			const angle = between(0, Math.PI * 2);
			const speed = between(60, 190) * (0.6 + heat);
			this.sparks.push({
				x: clash.at * this.width,
				y: this.height / 2,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed * 0.7,
				age: 0,
				life: between(0.25, 0.55),
				size: between(2.5, 5.5),
				color: pick(colors),
			});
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
		for (const spark of this.sparks) {
			spark.age += seconds;
			spark.x += spark.vx * seconds;
			spark.y += spark.vy * seconds;
			spark.vy += 160 * seconds;
		}
		this.sparks = this.sparks.filter(({ age, life }) => age < life);
		this.draw();
	}

	private draw() {
		const { context, width, height } = this;
		if (!context || !width) return;
		context.clearRect(0, 0, width, height);
		const bar = Math.round(height * BAR_HEIGHT);
		const top = (height - bar) / 2;
		// Even a beaten side keeps a sliver of its beam, so clashes never slide off the end or over each other
		const sliver = bar * SLIVER;
		const edges = [0, ...this.clashes.map(({ at }) => at * width), width];
		const last = edges.length - 1;
		for (let i = 1; i < last; i++) edges[i] = Math.max(edges[i] as number, (edges[i - 1] as number) + sliver);
		for (let i = last - 1; i > 0; i--) edges[i] = Math.min(edges[i] as number, (edges[i + 1] as number) - sliver);

		context.save();
		context.beginPath();
		context.roundRect(OUTLINE / 2, top, width - OUTLINE, bar, bar / 2);
		context.fillStyle = INK;
		context.fill();
		context.clip();
		for (const [index, { color }] of this.shares.entries()) {
			this.drawBeam(edges[index] as number, edges[index + 1] as number, top, bar, color, index);
		}
		context.restore();

		context.beginPath();
		context.roundRect(OUTLINE / 2, top, width - OUTLINE, bar, bar / 2);
		context.lineWidth = OUTLINE;
		context.strokeStyle = INK;
		context.stroke();

		for (const [index, clash] of this.clashes.entries()) this.drawClash(clash, edges[index + 1] as number, bar);
		for (const spark of this.sparks) this.drawSpark(spark);
	}

	private drawBeam(from: number, to: number, top: number, bar: number, color: number, index: number) {
		const { context } = this;
		const tint = SIDE_COLORS[color];
		if (!context || !tint || to <= from) return;
		const isFirst = index === 0;
		const isLast = index === this.shares.length - 1;
		context.save();
		context.beginPath();
		context.rect(from, top, to - from, bar);
		context.clip();
		context.fillStyle = tint.light;
		context.fillRect(from, top, to - from, bar);

		// Stripes stream towards the clash. A beam in the middle fires both ways
		const parts: [number, number, 1 | -1][] =
			isFirst || isLast
				? [[from, to, isFirst ? 1 : -1]]
				: [
						[from, (from + to) / 2, -1],
						[(from + to) / 2, to, 1],
					];
		const flow = this.isCalm ? 0 : (this.time * STRIPE_SPEED) % (STRIPE * 2);
		for (const [start, end, direction] of parts) {
			context.save();
			context.beginPath();
			context.rect(start, top, end - start, bar);
			context.clip();
			context.fillStyle = tint.dark;
			for (let x = start - bar - STRIPE * 2; x < end + bar + STRIPE * 2; x += STRIPE * 2) {
				const left = x + flow * direction;
				context.beginPath();
				context.moveTo(left, top + bar);
				context.lineTo(left + bar * direction * 0.8, top);
				context.lineTo(left + bar * direction * 0.8 + STRIPE, top);
				context.lineTo(left + STRIPE, top + bar);
				context.fill();
			}
			context.restore();
		}

		// A highlight along the top, and a hot core that brightens towards the clash
		context.fillStyle = "rgb(255 255 255 / 0.35)";
		context.fillRect(from, top + bar * 0.16, to - from, bar * 0.14);
		const reach = Math.min(110, to - from);
		for (const [edge, direction] of [
			[to, -1],
			[from, 1],
		] as const) {
			if ((edge === to && isLast) || (edge === from && isFirst)) continue;
			const glow = context.createLinearGradient(edge, 0, edge + direction * reach, 0);
			glow.addColorStop(0, "rgb(255 255 255 / 0.95)");
			glow.addColorStop(1, "rgb(255 255 255 / 0)");
			context.fillStyle = glow;
			context.beginPath();
			context.moveTo(edge, top);
			context.lineTo(edge + direction * reach, top + bar * 0.5);
			context.lineTo(edge, top + bar);
			context.fill();
		}
		context.restore();
	}

	/** A jagged burst that boils while the beams hold, and flares when one of them pushes. */
	private drawClash({ heat }: Clash, x: number, bar: number) {
		const { context, height } = this;
		if (!context) return;
		const y = height / 2;
		const step = this.isCalm ? 0 : Math.floor(this.time * 14);
		const base = bar * (0.62 + heat * 0.42);
		const wobble = (seed: number) => {
			const value = Math.sin(seed * 12.9898 + step * 78.233) * 43758.5453;
			return value - Math.floor(value);
		};
		const drawBurst = (radius: number, points: number, fill: string, seed: number, outline: number) => {
			context.beginPath();
			for (let i = 0; i < points * 2; i++) {
				const angle = (i / (points * 2)) * Math.PI * 2 + step * 0.21;
				const length = i % 2 ? radius * 0.62 : radius * (0.85 + wobble(seed + i) * 0.4);
				const px = x + Math.cos(angle) * length * 0.82;
				const py = y + Math.sin(angle) * length;
				if (i) context.lineTo(px, py);
				else context.moveTo(px, py);
			}
			context.closePath();
			if (outline) {
				context.lineWidth = outline * 2;
				context.lineJoin = "round";
				context.strokeStyle = INK;
				context.stroke();
			}
			context.fillStyle = fill;
			context.fill();
		};
		drawBurst(base * 1.12, 9, "#f9d744", 1, 3.5);
		drawBurst(base * 0.72, 8, "#fff", 40, 0);
	}

	private drawSpark({ x, y, size, color, age, life }: Spark) {
		const { context } = this;
		if (!context) return;
		const radius = size * (1 - age / life);
		context.beginPath();
		context.arc(x, y, radius + 1.5, 0, Math.PI * 2);
		context.fillStyle = INK;
		context.fill();
		context.beginPath();
		context.arc(x, y, radius, 0, Math.PI * 2);
		context.fillStyle = color;
		context.fill();
	}
}
