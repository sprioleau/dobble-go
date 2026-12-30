/* Small helpers for the bosses' extra outfits (rest.outfit: 0 = their own look, 1 and 2 = playable-hero outfits).
   Every outfit part is always in the svg; the ones not worn sit in a layer at opacity 0. */
import { n } from "../ink.mjs";
/** `on` is 0 or 1 and never changes inside a clip. display goes with it, so that unworn parts cost nothing to paint. */
export const wear = (svg, on) => `<g opacity="${n(on)}" display="${on ? "inline" : "none"}">${svg}</g>`;
/** The outfit number as three 0/1 flags: [own look, first outfit, second outfit]. */
export const worn = (v = 0) => { const k = Math.round(v); return [k <= 0 ? 1 : 0, k === 1 ? 1 : 0, k >= 2 ? 1 : 0]; };
/** Point and direction (deg) at t along a limb drawn by K.limb with an `end` (M..C..). */
export function onLimb(svg, t) {
	const q = svg.match(/ d="([^"]*)"/)[1].match(/-?\d*\.?\d+/g).map(Number), u = 1 - t, b = (i) => u * u * u * q[i] + 3 * u * u * t * q[2 + i] + 3 * u * t * t * q[4 + i] + t * t * t * q[6 + i];
	const d = (i) => u * u * (q[2 + i] - q[i]) + 2 * u * t * (q[4 + i] - q[2 + i]) + t * t * (q[6 + i] - q[4 + i]);
	return { x: b(0), y: b(1), a: Math.atan2(d(1), d(0)) * 180 / Math.PI };
}
