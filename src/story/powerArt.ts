/**
 * What each power needs to be seen: the stage of its world, its hit, its place in the cut-in and its power-up screen.
 *
 * To add new art, copy the drawing with scripts/copy-story-art.mjs (one line in START) and give it one line in ART.
 * Whatever is missing falls back to a plain picture in the colours of that world, so nothing here has to be complete.
 */
// @ts-nocheck the drawings are plain JavaScript
import { ATTACKS, type AttackKind } from "@/game/attacks";
import { LANDS, RIGS } from "./cast";
import { about, badge, E, INK, inked, LW, n, POWER, seg, starD, title, words } from "./drawings/cast/fx/_fx.mjs";
import * as BurgerTrick from "./drawings/cast/fx/burger-trick.mjs";
import * as Hit from "./drawings/cast/fx/hit.mjs";
import * as NoodleStudio from "./drawings/cast/fx/noodle-studio.mjs";
import * as L from "./drawings/cast/maps/_lib.mjs";
import { backdrop, KEYS } from "./drawings/cast/maps/backdrops.mjs";
import * as burgerTrick from "./drawings/cast/maps/backdrops-burger-trick.mjs";
import * as noodleStudio from "./drawings/cast/maps/backdrops-noodle-studio.mjs";
import { actor } from "./drawings/cast/stage.mjs";
import { type Power, WORLDS } from "./rules";

type Place = { x: number; y: number; h: number };
export type Scene = { id: string; name: string; dur: number; loopFrom?: number; draw: (time: number) => string };
/** What hit.mjs has, for the powers a file knows. Such a file adds its powers to POWER by itself. */
type Effects = {
	HIT_DUR: Record<string, number>;
	hitFx: (kind: string, time: number, place: Place) => string;
	behindFx: (kind: string, time: number, place: Place) => string;
	warnFx: (kind: string, time: number, place: Place & { split: boolean }) => string;
	warnBehindFx: (kind: string, time: number, place: Place) => string;
};
type Art = {
	/** The stage a fight happens on: an svg of 390 x 844 with the ledge at 306. A wide one draws on far past both sides. */
	stage?: (isWide: boolean) => string;
	/** The build-up before an attack, and what it does to whoever is hit. */
	effects?: Effects;
	film?: () => Promise<{ default: Scene }>;
};

/** One line for each power. */
const ART: Partial<Record<Power, Art>> = {
	spin: { film: () => import("./drawings/cast/scenes/power-spin.mjs") },
	blink: { film: () => import("./drawings/cast/scenes/power-blink.mjs") },
	wiggle: {
		stage: (wide) => noodleStudio.backdrop("noodle", { wide }),
		effects: NoodleStudio,
		film: () => import("./drawings/cast/scenes/power-wiggle.mjs"),
	},
	swap: { film: () => import("./drawings/cast/scenes/power-swap.mjs") },
	decoy: {
		stage: (wide) => noodleStudio.backdrop("studio", { wide }),
		effects: NoodleStudio,
		film: () => import("./drawings/cast/scenes/power-decoy.mjs"),
	},
	spotlight: { film: () => import("./drawings/cast/scenes/power-spotlight.mjs") },
	crowd: {
		stage: (wide) => (wide ? burgerTrick.wideBackdrop("burger") : burgerTrick.backdrop("burger")),
		effects: BurgerTrick,
		film: () => import("./drawings/cast/scenes/power-crowd.mjs"),
	},
	shuffle: {
		stage: (wide) => (wide ? burgerTrick.wideBackdrop("trick") : burgerTrick.backdrop("trick")),
		effects: BurgerTrick,
		film: () => import("./drawings/cast/scenes/power-shuffle.mjs"),
	},
	jitter: { film: () => import("./drawings/cast/scenes/power-jitter.mjs") },
};

/* The cut-in and the warning before an attack look every power up in POWER */
for (const [world, { power, hero }] of WORLDS.entries()) {
	if (POWER[power] || power === "decree") continue;
	const { tint } = ATTACKS[power];
	POWER[power] = {
		kind: power,
		badge: power,
		name: ATTACKS[power].name,
		rig: RIGS[hero],
		flip: -1,
		world: LANDS[world],
		tint,
		lite: L.mix(tint, "#ffffff", 0.5),
		deep: L.mix(tint, INK, 0.35),
	};
}

/* The stage */
/** The picture behind a world's battles, and which of the older six it is, or -1. Only those need wide.ts. */
export function getStage(world: number, isWide: boolean): { art: string; old: number } {
	const { key, power } = WORLDS[world];
	const own = ART[power]?.stage,
		old = KEYS.indexOf(key);
	if (own) return { art: own(isWide), old: -1 };
	return { art: old < 0 ? plainStage(LANDS[world]) : backdrop(key), old };
}
/** Sky, hills and a ledge in the world's colours, with its symbol on the ledge. */
function plainStage({ base, lite, dark, pale, deep, sym }) {
	L.resetIds();
	const hills = (y: number, wide: number, tall: number, fill: string, shift: number) =>
		Array.from({ length: Math.ceil(3400 / wide) }, (_, i) => {
			const x = -1500 + i * wide + shift;
			return `<ellipse cx="${x}" cy="${y}" rx="${wide * 0.72}" ry="${tall}" fill="${fill}"/>`;
		}).join("");
	const marks = Array.from({ length: 34 }, (_, i) => {
		const x = -1492 + i * 100;
		return `<circle cx="${x}" cy="317" r="4" fill="${pale}" stroke="${INK}" stroke-width="1.5"/>`;
	}).join("");
	return `${L.svgOpen(390, 844).replace("<svg ", '<svg style="overflow:visible" ')}<rect x="-1500" y="-300" width="3390" height="1500" fill="${pale}"/><circle cx="195" cy="150" r="118" fill="#fff" opacity=".7"/>${hills(300, 190, 92, L.mix(lite, "#ffffff", 0.35), 0)}${hills(306, 150, 48, lite, 60)}<rect x="-1500" y="310" width="3390" height="900" fill="${L.mix(pale, "#ffffff", 0.35)}"/><rect x="-1500" y="294" width="3390" height="34" fill="${base}"/><rect x="-1500" y="312" width="3390" height="16" fill="${dark}"/>${marks}<path d="M-1500 294h3390M-1500 310h3390M-1500 328h3390" fill="none" stroke="${INK}" stroke-width="${L.OUT}"/>${L.sym(sym, 48, 262, 44, -8)}${L.sym(sym, 344, 266, 36, 10)}<path d="M-1500 332h3390" stroke="${deep}" stroke-width="5" opacity=".18"/></svg>`;
}

/* Hits */
/** A star smack and the badge of the power, for one that has no hit of its own. */
const plainHit = (kind: AttackKind) => ({
	seconds: 1.2,
	over: (time: number, place: Place) => {
		const k = E.backOut(seg(time, 0.1, 0.3)) * (1 - E.in(seg(time, 0.95, 1.15))),
			y = place.y - place.h * 1.02 - 10 * seg(time, 0.1, 1);
		return (
			(Hit.hitFx("match", time, place) ?? "") +
			(k > 0.04 ? about(badge(kind, place.x, y, place.h * 0.34 * k), place.x, y, { r: 5 * Math.sin(time * 9) }) : "")
		);
	},
	behind: (time: number, place: Place) => Hit.behindFx("match", time, place) ?? "",
});
export const getEffects = (kind: string): Effects => ART[kind]?.effects ?? Hit;
export function getHit(kind: AttackKind | "match") {
	const { HIT_DUR, hitFx, behindFx } = getEffects(kind),
		seconds = HIT_DUR[kind];
	return seconds
		? {
				seconds,
				over: (time: number, place: Place) => hitFx(kind, time, place) ?? "",
				behind: (time: number, place: Place) => behindFx(kind, time, place) ?? "",
			}
		: plainHit(kind);
}

/* Power-up screens */
const POWERS = WORLDS.map(({ power }) => power).filter((power) => power !== "decree") as AttackKind[];
export const POWER_FILMS = POWERS.map((power) => `power-${power}`);
/** Undefined for a film that does not belong to a power. */
export function loadPowerFilm(id: string) {
	const power = POWERS.find((each) => id === `power-${each}`);
	if (!power) return undefined;
	return ART[power]?.film?.() ?? Promise.resolve({ default: plainFilm(power) });
}
/** The new teammate jumps in under the badge and the name of the power. */
function plainFilm(power: AttackKind): Scene {
	const world = WORLDS.findIndex((each) => each.power === power),
		{ hero, teaches } = WORLDS[world],
		{ base, lite, pale, dark } = LANDS[world],
		rig = RIGS[hero],
		{ dur: long } = rig.clips.idle,
		LOOP = 2.2;
	const lines = teaches.match(/.{1,30}(?:\s|$)/g) ?? [teaches];
	return {
		id: `power-${power}`,
		name: ATTACKS[power].name,
		dur: LOOP + long,
		loopFrom: LOOP,
		draw(time) {
			const pop = E.backOut(seg(time, 0.25, 0.6)),
				name = E.backOut(seg(time, 0.5, 0.8)),
				jump = seg(time, 0.7, 1.2),
				y = 560 - 130 * Math.sin(jump * Math.PI) + 500 * (1 - Math.min(1, jump * 2.5)),
				text = seg(time, 1.3, 1.6);
			let rays = "";
			for (let i = 0; i < 14; i++) {
				const a = (i / 14) * Math.PI * 2;
				rays += `M195 330L${n(195 + Math.cos(a - 0.1) * 1900)} ${n(330 + Math.sin(a - 0.1) * 1900)}L${n(195 + Math.cos(a + 0.1) * 1900)} ${n(330 + Math.sin(a + 0.1) * 1900)}Z`;
			}
			const cheer = rig.clips.cheer.dur;
			const body =
				time < 1.2 + cheer && time < LOOP
					? ["cheer", Math.min(cheer - 0.001, Math.max(0, time - 0.8))]
					: ["idle", (time - LOOP + long) % long];
			return `<rect x="-1500" y="-600" width="3390" height="2100" fill="${pale}"/><path d="${rays}" fill="${lite}" opacity=".55"/><rect x="-1500" y="560" width="3390" height="1100" fill="${base}"/><path d="M-1500 560h3390" stroke="${INK}" stroke-width="${LW}"/><ellipse cx="195" cy="562" rx="118" ry="20" fill="${dark}" opacity=".5"/>${
				pop > 0.03 ? inked(starD(195, 126, 74 * pop, 58 * pop, 12), "#fff") + badge(power, 195, 126, 104 * pop) : ""
			}${name > 0.03 ? about(title(ATTACKS[power].name, 195, 246, 44, INK, { drop: 0 }), 195, 232, { sx: name }) : ""}${
				jump > 0 ? actor(rig, body[0], body[1], { x: 195, y, h: 240 }) : ""
			}${lines.map((line, i) => words(line.trim(), 195, 632 + i * 26, 20, INK, { bold: true, op: text })).join("")}`;
		},
	};
}
