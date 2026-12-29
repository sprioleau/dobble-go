import styles from "./effects.module.scss";
import { between, pick } from "./random";
import { createSymbolImage } from "./symbols";

const CONFETTI_COLORS = ["#f16932", "#f9d744", "#ffbcdd", "#2d76ff", "#f8ae05", "#017a71"];
const PIECES_PER_BLAST = 18;
const LONGEST_FALL_MS = 3_200;
const LATEST_FALL_MS = 700;

const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let layer: HTMLDivElement | undefined;
/** One fixed layer over the page for everything that flies. It never takes taps. */
export function getEffectsLayer() {
	if (!layer?.isConnected) {
		layer = document.createElement("div");
		layer.className = styles.layer ?? "";
		layer.setAttribute("aria-hidden", "true");
		document.body.append(layer);
	}
	return layer;
}
export function clearEffects() {
	layer?.replaceChildren();
	pieces.length = 0;
}

/* Confetti is drawn on one canvas, so a blast costs the same however many pieces it has */
type Piece = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	angle: number;
	spin: number;
	width: number;
	height: number;
	color: string;
	age: number;
	life: number;
};
const pieces: Piece[] = [];
let canvas: HTMLCanvasElement | undefined;
let isDrawing = false;

function drawConfetti() {
	const surface = canvas ?? document.createElement("canvas");
	canvas = surface;
	if (!surface.isConnected) {
		surface.className = styles.confetti ?? "";
		getEffectsLayer().append(surface);
	}
	const ratio = Math.min(devicePixelRatio, 2);
	surface.width = innerWidth * ratio;
	surface.height = innerHeight * ratio;
	const context = surface.getContext("2d");
	if (!context) return;

	isDrawing = true;
	let last = performance.now();
	requestAnimationFrame(function frame(now) {
		const seconds = Math.min(0.05, (now - last) / 1000);
		last = now;
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		context.clearRect(0, 0, innerWidth, innerHeight);
		for (let i = pieces.length - 1; i >= 0; i--) {
			const piece = pieces[i] as Piece;
			piece.age += seconds;
			if (piece.age >= piece.life) {
				pieces.splice(i, 1);
				continue;
			}
			piece.vx *= 1 - 2.6 * seconds;
			piece.vy = piece.vy * (1 - 2.6 * seconds) + 900 * seconds;
			piece.x += piece.vx * seconds;
			piece.y += piece.vy * seconds;
			piece.angle += piece.spin * seconds;
			context.save();
			context.globalAlpha = Math.min(1, (piece.life - piece.age) / 0.2);
			context.translate(piece.x, piece.y);
			context.rotate(piece.angle);
			context.fillStyle = piece.color;
			context.strokeStyle = "#081732";
			context.lineWidth = 1.5;
			context.beginPath();
			context.roundRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height, 3);
			context.fill();
			context.stroke();
			context.restore();
		}
		if (pieces.length > 0 && surface.isConnected) {
			requestAnimationFrame(frame);
			return;
		}
		isDrawing = false;
		context.clearRect(0, 0, innerWidth, innerHeight);
	});
}

/** A small burst of rounded rectangles from one point. */
export function blastConfetti(x: number, y: number) {
	if (prefersReducedMotion()) return;
	for (let i = 0; i < PIECES_PER_BLAST; i++) {
		const angle = (i / PIECES_PER_BLAST) * Math.PI * 2 + between(-0.2, 0.2);
		const speed = between(260, 620);
		pieces.push({
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - 160,
			angle: between(0, 6),
			spin: between(-12, 12),
			width: between(9, 16),
			height: between(6, 9),
			color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] as string,
			age: 0,
			life: between(0.45, 0.8),
		});
	}
	if (!isDrawing) drawConfetti();
}

function removeWhenDone(element: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
	const animation = element.animate(keyframes, options);
	animation.onfinish = () => element.remove();
	animation.oncancel = () => element.remove();
}

export type PointsStyle = "good" | "bonus" | "bad";
/** "+1" and friends, floating up from the tap. `turn` is how many degrees the player reading it is turned. */
export function showPoints(x: number, y: number, text: string, style: PointsStyle = "good", turn = 0) {
	const label = document.createElement("span");
	label.className = styles.points ?? "";
	label.dataset.style = style;
	label.textContent = text;
	label.style.left = `${x}px`;
	label.style.top = `${y}px`;
	label.style.rotate = `${turn}deg`;
	getEffectsLayer().append(label);
	removeWhenDone(
		label,
		[
			{ transform: "translate(-50%, -50%) scale(0.6)" },
			{ transform: "translate(-50%, -140%) scale(1.1)", offset: 0.4 },
			{ transform: "translate(-50%, -190%)", opacity: 0 },
		],
		{ duration: 800 },
	);
}

/** The matched pair flies together and pops. */
export function joinSymbols(symbol: number, rects: DOMRect[]) {
	if (prefersReducedMotion() || rects.length === 0) return;
	const middleX = rects.reduce((total, { x, width }) => total + x + width / 2, 0) / rects.length;
	const middleY = rects.reduce((total, { y, height }) => total + y + height / 2, 0) / rects.length;
	for (const { x, y, width, height } of rects) {
		const image = createSymbolImage(symbol);
		image.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
		getEffectsLayer().append(image);
		const move = `translate(${middleX - x - width / 2}px, ${middleY - y - height / 2}px)`;
		removeWhenDone(
			image,
			[
				{ transform: "scale(1.1)" },
				{ transform: `${move} scale(1.35)`, opacity: 1, offset: 0.6 },
				{ transform: `${move} scale(1.8)`, opacity: 0 },
			],
			{ duration: 420, easing: "ease-in" },
		);
	}
}

/** The word "Shuffle!", at a slightly different place, size and tilt every time. */
export function shoutShuffle(parent: HTMLElement) {
	const word = document.createElement("div");
	word.className = styles.shout ?? "";
	word.textContent = "Shuffle!";
	word.style.left = `${50 + between(-9, 9)}%`;
	word.style.top = `${50 + pick([-24, -12, 0, 12, 24]) + between(-4, 4)}%`;
	parent.append(word);
	const tilt = between(5, 14) * pick([-1, 1]);
	const size = between(0.92, 1.12);
	const at = (scale: number, angle: number) => `translate(-50%, -50%) scale(${scale}) rotate(${angle}deg)`;
	removeWhenDone(
		word,
		[
			{ transform: at(0.2, 0), opacity: 0 },
			{ transform: at(size * 1.12, tilt * 1.2), opacity: 1, offset: 0.25, easing: "ease-out" },
			{ transform: at(size, tilt), opacity: 1, offset: 0.65 },
			{ transform: at(size * 1.35, tilt), opacity: 0 },
		],
		{ duration: 850 },
	);
}

/** Symbols rain down after a win, behind the results in `frame`. */
export function celebrate(frame: Element | null = document.querySelector("main")) {
	if (prefersReducedMotion() || !frame) return;
	// Behind the results, so they can be read right away
	const rain = document.createElement("div");
	rain.className = styles.rain ?? "";
	rain.setAttribute("aria-hidden", "true");
	frame.append(rain);
	setTimeout(() => rain.remove(), LONGEST_FALL_MS + LATEST_FALL_MS);
	for (let i = 0; i < 28; i++) {
		const image = createSymbolImage(Math.floor(between(0, 100)));
		const width = between(26, 62);
		image.style.cssText = `width:${width}px;left:${between(0, innerWidth - width)}px;top:-70px`;
		rain.append(image);
		removeWhenDone(
			image,
			[
				{ transform: "none" },
				{ transform: `translate(${between(-80, 80)}px, ${innerHeight + 140}px) rotate(${between(-500, 500)}deg)` },
			],
			{
				duration: between(1500, LONGEST_FALL_MS),
				delay: between(0, LATEST_FALL_MS),
				easing: "ease-in",
				fill: "backwards",
			},
		);
	}
}

type Flight = { level: number; size: number; from: DOMRect; to: DOMRect; duration: number; elapsed: number };
/** An attack's badge, spinning through the air from one player's disks to another's. */
export function flyBadge(svg: string, { level, size, from, to, duration, elapsed }: Flight) {
	const badge = document.createElement("div");
	badge.className = styles.shot ?? "";
	badge.dataset.level = String(level);
	badge.innerHTML = svg;
	getEffectsLayer().append(badge);
	const middle = ({ x, y, width, height }: DOMRect) => ({ x: x + width / 2, y: y + height / 2 });
	const [start, end] = [middle(from), middle(to)];
	const frames = Array.from({ length: 13 }, (_, index) => {
		const progress = index / 12;
		const arc = Math.sin(progress * Math.PI);
		const x = start.x + (end.x - start.x) * progress;
		const y = start.y + (end.y - start.y) * progress - arc * 90 * size;
		return {
			transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${progress * 360}deg) scale(${(0.8 + arc * 0.8) * size})`,
		};
	});
	const animation = badge.animate(frames, { duration });
	animation.currentTime = elapsed;
	animation.onfinish = () => badge.remove();
}
