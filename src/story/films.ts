/** The short films after a boss, and the power-up screens. */
// @ts-nocheck the drawings are plain JavaScript

import { Drawing, isStill } from "./anim";
import * as Cutin from "./drawings/cast/fx/cutin.mjs";
import { resetIds } from "./drawings/cast/maps/_lib.mjs";
import dizzyJoins from "./drawings/cast/scenes/dizzy-joins.mjs";
import kingLooms from "./drawings/cast/scenes/king-looms.mjs";
import kingPlays from "./drawings/cast/scenes/king-plays.mjs";
import blink from "./drawings/cast/scenes/power-blink.mjs";
import jitter from "./drawings/cast/scenes/power-jitter.mjs";
import spin from "./drawings/cast/scenes/power-spin.mjs";
import spotlight from "./drawings/cast/scenes/power-spotlight.mjs";
import swap from "./drawings/cast/scenes/power-swap.mjs";
import { startFrame } from "./drawings/cast/stage.mjs";
import { wideCut, wideFilm } from "./wide";

type Scene = { id: string; name: string; dur: number; loopFrom?: number; draw: (time: number) => string };
export const SCENES: Record<string, Scene> = {
	"dizzy-joins": dizzyJoins,
	"king-looms": kingLooms,
	"king-plays": kingPlays,
	"power-spin": spin,
	"power-blink": blink,
	"power-swap": swap,
	"power-spotlight": spotlight,
	"power-jitter": jitter,
};
/** With less motion asked for, a film becomes a few held pictures. */
const STEP = 1.6;

export class Film {
	readonly element = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	private readonly drawing = new Drawing(this.element);
	time = 0;
	private wait = 0;
	isLooping = false;
	/** Half the window in the film's own units, or 0 on a phone. */
	half = 0;
	constructor(
		readonly scene: Scene,
		readonly kind = "",
	) {
		this.element.setAttribute("viewBox", "0 0 390 844");
		this.element.setAttribute("aria-hidden", "true");
		this.element.setAttribute("class", "film");
		this.show();
	}
	get isOver() {
		return this.time >= this.scene.dur;
	}
	show(time = this.time) {
		const { dur, loopFrom } = this.scene;
		let at = Math.min(time, dur - 0.001);
		if (loopFrom !== undefined && time >= dur) at = loopFrom + ((time - loopFrom) % (dur - loopFrom));
		if (isStill())
			at =
				loopFrom !== undefined && at > loopFrom
					? loopFrom
					: Math.min(dur - 0.001, (Math.floor(at / STEP) + 0.75) * STEP);
		startFrame();
		resetIds();
		const art = this.scene.draw(at);
		this.drawing.show(
			!this.half ? art : this.kind ? wideCut(this.kind, at, art, this.half) : wideFilm(this.scene.id, art, at),
		);
	}
	update(seconds: number) {
		this.time += seconds;
		this.wait -= seconds;
		if (this.wait > 0.004) return;
		this.wait = Math.max(0, this.wait + 1 / 30);
		if (this.isOver && this.scene.loopFrom === undefined) {
			if (!this.isLooping) {
				this.isLooping = true;
				this.show();
			}
			return;
		}
		this.show();
	}
}
/** A teammate's power crossing the screen. */
export const cutIn = (kind: string) =>
	new Film(
		{
			id: "cutin",
			name: "",
			dur: (typeof Cutin.dur === "function" ? Cutin.dur(kind) : (Cutin.dur?.[kind] ?? Cutin.dur)) ?? 1.1,
			draw: (time) => Cutin.cutin(kind, time) ?? "",
		},
		kind,
	);
