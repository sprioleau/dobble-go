/** Bosses nobody has met yet: the same rig and moves, flattened to one dark tint of their world, with only the eyes showing. */
// @ts-nocheck the drawings are plain JavaScript
import { BOSSES, FACE, LANDS, RIGS } from "./cast";

const INK = "#081732",
	WHITE = "#ffffff";
const P = '<path d="[^"]*"';
/* parts.mjs eye(): the white, a pupil with a glint, then the dizzy swirl */
const EYE = new RegExp(
	`(${P} fill=)"${WHITE}"(/><g clip-path="[^"]*"><g opacity="[^"]*">${P} fill=)"${INK}"(/>${P} fill=)"${WHITE}"(/></g>${P} fill="none" stroke=)"${INK}"`,
	"g",
);
/* Iris is one big eye: white, its shade, the iris, then the pupil and its two glints */
const BIG = new RegExp(
	`(${P} fill=)"${WHITE}"(/><g clip-path="[^"]*">${P} fill=)"[^"]*"(/><g opacity="[^"]*">${P} fill=)"[^"]*" stroke="[^"]*"([^>]*>${P} fill=)"[^"]*"(/>${P} fill="none" stroke=)"[^"]*"([^>]*>${P} fill=)"${INK}"(/>${P} fill=)"${WHITE}"(/>${P} fill=)"${WHITE}"([^>]*></g>${P} fill="none" stroke=)"${INK}"`,
	"g",
);
const mix = (a: string, b: string, part: number) =>
	`#${[1, 3, 5]
		.map((at) =>
			Math.round(
				Number.parseInt(a.slice(at, at + 2), 16) * (1 - part) + Number.parseInt(b.slice(at, at + 2), 16) * part,
			)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
const TINTS = LANDS.map(({ deep }) => mix(deep, INK, 0.62));
const shade = (art: string, tint: string) =>
	art
		.replace(BIG, '$1"@w"$2"@w"$3"@w" stroke="@w"$4"@w"$5"@w"$6"@k"$7"@w"$8"@w"$9"@k"')
		.replace(EYE, '$1"@w"$2"@k"$3"@w"$4"@k"')
		.replace(/(fill|stroke|stop-color)="(?!none|url|@)[^"]*"/g, `$1="${tint}"`)
		.replaceAll('"@w"', `"${WHITE}"`)
		.replaceAll('"@k"', `"${INK}"`);
/** `key` keeps their drawings apart from the ones in full colour. */
export const SHADOWS = BOSSES.map((rig, world) => ({
	...rig,
	key: `${rig.id}-shadow`,
	edge: LANDS[world].lite,
	draw: (pose) => shade(rig.draw(pose), TINTS[world]),
}));

const n = (value: number) => value.toFixed(1);
const ease = (part: number) => 1 - (1 - Math.min(1, Math.max(0, part))) ** 3;
/** Seconds of a reveal, and when the colour comes. */
export const REVEAL = 1.2,
	TURN = 0.45;
/** Behind the boss: a lamp finds the shadow, then one soft burst of rays opens. */
export function revealFx(time: number, world: number, { x, y, h }: { x: number; y: number; h: number }) {
	const { pale, lite } = LANDS[world],
		lamp = ease(time / 0.3) * (1 - ease((time - 0.95) / 0.25)),
		out = ease((time - TURN) / 0.4),
		gone = 1 - ease((time - 0.8) / 0.4);
	const cy = y - h * 0.5,
		r = h * (0.35 + 0.5 * out);
	const at = (angle: number, far: number) => `${n(x + Math.cos(angle) * far)} ${n(cy + Math.sin(angle) * far)}`;
	let rays = "";
	for (let i = 0; i < 14; i++) {
		const a = (i / 14) * Math.PI * 2 + time * 0.25;
		rays += `M${n(x)} ${n(cy)}L${at(a - 0.1, r * 1.35)}L${at(a + 0.1, r * 1.35)}Z`;
	}
	return `<path d="M${n(x - 16)} -80L${n(x + 16)} -80L${n(x + h * 0.52)} ${n(y)}L${n(x - h * 0.52)} ${n(y)}Z" fill="${pale}" opacity="${(lamp * 0.45).toFixed(2)}"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(h * 0.52)}" ry="${n(h * 0.09)}" fill="${pale}" opacity="${(lamp * 0.7).toFixed(2)}"/><path d="${rays}" fill="${lite}" opacity="${(out * gone * 0.9).toFixed(2)}"/><circle cx="${n(x)}" cy="${n(cy)}" r="${n(r * 0.72)}" fill="${pale}" opacity="${(out * gone * 0.85).toFixed(2)}"/>`;
}
SHADOWS.forEach((rig, world) => {
	RIGS[`${BOSSES[world].id}-shadow`] = rig;
	FACE[`${BOSSES[world].id}-shadow`] = FACE[BOSSES[world].id];
});
