/** The short films after a boss, and the power-up screens. */
// @ts-nocheck the drawings are plain JavaScript

import { Drawing, isStill } from "./anim";
import { POWER } from "./drawings/cast/fx/_fx.mjs";
import * as Cutin from "./drawings/cast/fx/cutin.mjs";
import { resetIds, WORLDS } from "./drawings/cast/maps/_lib.mjs";
import { startFrame } from "./drawings/cast/stage.mjs";
import { wideCut, wideFilm } from "./wide";

type Scene = { id: string; name: string; dur: number; loopFrom?: number; draw: (time: number) => string };
const LOADERS: Record<string, () => Promise<{ default: Scene }>> = {
	"dizzy-joins": () => import("./drawings/cast/scenes/dizzy-joins.mjs"),
	"king-looms": () => import("./drawings/cast/scenes/king-looms.mjs"),
	"king-plays": () => import("./drawings/cast/scenes/king-plays.mjs"),
	"power-spin": () => import("./drawings/cast/scenes/power-spin.mjs"),
	"power-blink": () => import("./drawings/cast/scenes/power-blink.mjs"),
	"power-swap": () => import("./drawings/cast/scenes/power-swap.mjs"),
	"power-spotlight": () => import("./drawings/cast/scenes/power-spotlight.mjs"),
	"power-jitter": () => import("./drawings/cast/scenes/power-jitter.mjs"),
};
export const FILM_IDS = Object.keys(LOADERS);
/** The films that are here. Each one is downloaded by itself. */
export const SCENES: Record<string, Scene> = {};
/** Nothing to wait for when they are all here. */
export function loadFilms(ids: string[]) {
	const missing = ids.filter((id) => LOADERS[id] && !SCENES[id]);
	if (!missing.length) return undefined;
	return Promise.all(
		missing.map(async (id) => {
			SCENES[id] = (await LOADERS[id]!()).default;
		}),
	);
}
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
/** Heroes who have a power that no boss has. */
const OWN = {
	clue: { ...POWER.clear, kind: "clue", badge: "clue", name: "Clue", world: WORLDS[2] },
	night: { ...POWER.clear, kind: "night", badge: "night", name: "Night watch", world: WORLDS[3] },
	decree: {
		...POWER.clear,
		kind: "decree",
		badge: "decree",
		name: "Royal decree",
		world: WORLDS[5],
		cut: { dy: -20, h: 240 },
	},
};
/** A teammate's power crossing the screen. */
export function cutIn(kind: string, rig, flip: number) {
	// Whoever's power it is, dressed as they are in the battle
	POWER[kind] = { ...(POWER[kind] ?? OWN[kind]), rig, flip };
	return new Film(
		{
			id: "cutin",
			name: "",
			dur: (typeof Cutin.dur === "function" ? Cutin.dur(kind) : (Cutin.dur?.[kind] ?? Cutin.dur)) ?? 1.1,
			draw: (time) => Cutin.cutin(kind, time) ?? "",
		},
		kind,
	);
}
