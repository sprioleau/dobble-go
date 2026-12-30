/** The stage a fight happens on. */
// @ts-nocheck the drawings are plain JavaScript

import { Actor, Drawing, isStill, type Place, uniq } from "./anim";
import * as Hit from "./drawings/cast/fx/hit.mjs";
import * as StageFx from "./drawings/cast/fx/stagefx.mjs";
import { beam } from "./drawings/cast/maps/_lib.mjs";
import { backdrop, KEYS, STAGE } from "./drawings/cast/maps/backdrops.mjs";
import { WARN_SECONDS } from "./rules";
import { wideBackdrop } from "./wide";

const SVG = "http://www.w3.org/2000/svg";
type Effect = { drawing: Drawing; time: number; dur: number; draw: (time: number) => string; done?: () => void };
export const FX_SECONDS = { match: 0.6, hit: 0.6, spin: 1.5, blink: 1.5, swap: 1.4, spotlight: 1.5, jitter: 1.3 };
const backs = new Map<string, string>();
function back(world: number, isWide: boolean) {
	const key = `${world}${isWide}`;
	if (!backs.has(key)) {
		const art = world ? backdrop(KEYS[world]) : noBall(backdrop(KEYS[world]));
		backs.set(key, isWide ? wideBackdrop(art, world) : art);
	}
	return uniq(backs.get(key));
}

/** Draws a world's picture before it is needed. */
export const warmWorld = (world: number) => void back(world, false);

/** The first world without its mirror ball, which hung behind Slice's head. */
function noBall(art: string) {
	for (const args of [
		[66, 178, 128, 190, 34, "#fff", 0.22],
		[66, 178, 164, 150, 26, "#fff", 0.2],
		[66, 178, 96, 240, 30, "#fff", 0.16],
	])
		art = art.replace(beam(...args), "");
	const from = art.indexOf('<path d="M66 22V'),
		to = art.indexOf('<rect x="-4" y="294"');
	return from < 0 || to < from ? art : art.slice(0, from) + art.slice(to);
}
/** A world's backdrop with actors and effects on it, all in the backdrop's own 390 x 844 units. */
export class Stage {
	readonly element = document.createElement("div");
	readonly actors: Actor[] = [];
	private readonly camera = document.createElement("div");
	private readonly behind = document.createElementNS(SVG, "svg");
	private readonly front = document.createElementNS(SVG, "svg");
	private readonly effects = new Set<Effect>();
	private shake = 9;
	private wait = 0;
	scale = 1;
	floor = STAGE.y;
	private isWide = false;
	constructor(private readonly world: number) {
		this.element.className = "backdrop";
		this.camera.className = "camera";
		this.camera.innerHTML = `<div class="art">${back(world, false)}</div>`;
		for (const layer of [this.behind, this.front]) {
			layer.setAttribute("viewBox", "0 0 390 844");
			layer.setAttribute("class", "fx");
			layer.setAttribute("aria-hidden", "true");
		}
		this.camera.append(this.behind, this.front);
		this.element.append(this.camera);
	}
	add(rig, place: Place) {
		const actor = new Actor(rig, place, this);
		this.front.before(actor.element);
		this.actors.push(actor);
		return actor;
	}
	/** Puts the ledge at `floor` and covers the whole screen, whatever its shape. `column` is as wide as a phone would be. Returns the bottom of the ledge. */
	fit(width: number, height: number, floor: number, column = width) {
		if (width > column + 1 !== this.isWide) {
			this.isWide = !this.isWide;
			this.camera.firstElementChild.innerHTML = back(this.world, this.isWide);
		}
		const scale = Math.max(column / 390, floor / STAGE.y, (height - floor) / (844 - STAGE.y));
		this.scale = scale;
		this.floor = floor;
		this.element.style.transform = `translate(${(width / 2 - 195 * scale).toFixed(2)}px, ${(floor - STAGE.y * scale).toFixed(2)}px) scale(${scale.toFixed(4)})`;
		return floor + 18 * scale;
	}
	effect(draw: (time: number) => string, dur: number, { behind = false, done = undefined, lead = 0 } = {}) {
		const group = document.createElementNS(SVG, "g");
		(behind ? this.behind : this.front).append(group);
		const effect: Effect = { drawing: new Drawing(group), time: lead, dur, draw, done };
		this.effects.add(effect);
		effect.drawing.show(draw(isStill() ? (dur > 9 ? 1 : dur * 0.35) : lead));
		return () => this.remove(effect);
	}
	private remove(effect: Effect) {
		effect.drawing.element.remove();
		if (this.effects.delete(effect)) effect.done?.();
	}
	/** A hit on somebody who stands at `place`, in front of and behind them. */
	hit(kind: string, place: Place, lead = 0) {
		// Not on the same frame as the fighter who was hit
		this.wait = 1 / 60;
		const dur = Hit.HIT_DUR?.[kind] ?? FX_SECONDS[kind] ?? 1.3;
		if (Hit.behindFx) this.effect((time) => Hit.behindFx(kind, time, place) ?? "", dur, { behind: true, lead });
		this.effect((time) => Hit.hitFx(kind, time, place) ?? "", dur, { lead });
	}
	warn(kinds: string[], place: Place) {
		// The ring round the feet is full at the moment the attack lands. Two powers have a ring each
		const stops = kinds.flatMap((kind, index) => {
			const at = (time: number) =>
					Math.min(Hit.WARN_DUR, Math.max(0.001, (time / WARN_SECONDS) * Hit.WARN_DUR)) - 0.001,
				spot = index ? { ...place, h: place.h * 0.8 } : place;
			return [
				this.effect((time) => Hit.warnBehindFx?.(kind, at(time), spot) ?? "", 99, { behind: true }),
				this.effect((time) => Hit.warnFx(kind, at(time), { ...spot, split: Boolean(Hit.warnBehindFx) }) ?? "", 99),
			];
		});
		return () => {
			for (const stop of stops) stop();
		};
	}
	bump() {
		if (!isStill()) this.shake = 0;
	}
	update(seconds: number) {
		for (const actor of this.actors) actor.update(seconds);
		this.wait -= seconds;
		const isDue = this.wait <= 0.004;
		if (isDue) this.wait = Math.max(0, this.wait + 1 / 30);
		for (const effect of [...this.effects]) {
			effect.time += seconds;
			if (effect.time >= effect.dur) this.remove(effect);
			else if (isDue && !isStill()) effect.drawing.show(effect.draw(effect.time));
		}
		if (this.shake < 0.5) {
			this.shake += seconds;
			const move = StageFx.impact(this.shake);
			this.camera.style.transform =
				this.shake >= 0.5
					? ""
					: typeof move === "string"
						? move
						: `translate(${move.x ?? 0}px, ${move.y ?? 0}px) rotate(${move.r ?? 0}deg) scale(${move.scale ?? move.s ?? 1})`;
		}
	}
	destroy() {
		for (const actor of this.actors) actor.destroy();
		this.effects.clear();
		this.element.remove();
	}
}
