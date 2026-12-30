/* New power: Blink (Flick). Soft and slow: the charm floats down like an ember and glows in slow breaths, Flick flares up out of the burst, stars fade in and out. */
import * as L from "../maps/_lib.mjs";
import { powerScene, T, CHARM, ph } from "./_power.mjs";
import { E, TAU, seg, lerp, fill, glintD, WHITE, GLOW, clamp, timeline } from "../fx/_fx.mjs";
const STARS = [[40, 196, 7], [92, 250, 5], [150, 190, 4], [318, 196, 6], [356, 268, 4], [250, 214, 5], [22, 312, 4], [366, 350, 5]];
/* Entrance as one GSAP timeline over u 0..1: he grows out of the burst, drifts across, and the cheer clip's own jump is retimed (ct) so that
   its take-off is the start and its touch-down is the last frame: one jump, one landing, one squash, on the floor. */
let path; const enter = (c) => (path ??= timeline({ x: CHARM.x, lift: 0, k: 0.45, ct: 0.1 }, (tl, o) => {
	tl.to(o, { x: c.CH.x, duration: 1, ease: "power2.inOut" }, 0)
		.to(o, { lift: 12, duration: 0.45, ease: "power2.out" }, 0).to(o, { lift: 0, duration: 0.55, ease: "power2.in" }, 0.45)
		.to(o, { k: 1, duration: 0.45, ease: "power2.out" }, 0)
		.to(o, { ct: 0.34, duration: 0.45 }, 0).to(o, { ct: 0.56, duration: 0.55 }, 0.45);
}));
const scene = powerScene("blink", {
	side: 1, line: "Symbols fade out and come back.", chx: 166, zipFrom: [125, -165], bx: 324,
	props: [[L.pine, 30, null, 1.7], [L.pine, 84, null, 1.1], [L.tent, 46, null, 0.9, { flip: true }], [L.pine, 372, null, 1.4]],
	sky: (t) => STARS.map(([x, y, r], i) => { const k = 0.5 + 0.5 * Math.sin(TAU * (ph(t) + i * 0.29)); return fill(glintD(x, y, r * (0.35 + 0.65 * k)), i % 3 ? WHITE : GLOW, 0.25 + 0.6 * k); }).join(""),
	drop: (t) => { const u = seg(t, 0, 0.64), sq = Math.sin(seg(t, 0.64, 0.74) * Math.PI); return { x: CHARM.x + 44 * Math.sin(u * TAU * 1.25) * (1 - u), y: lerp(-70, CHARM.y, E.sine(u)) + sq * 4, r: 16 * Math.cos(u * TAU * 1.25) * (1 - u), sx: 1 + 0.1 * sq, sy: 1 - 0.12 * sq }; },
	charge: (u, t) => ({ quiet: 0.35 + 0.65 * seg(u, 0.75, 1), dy: -10 * Math.sin(u * Math.PI) , glow: 0.45 + 0.55 * Math.sin(clamp(u * 2.5) * Math.PI / 2) * (0.55 + 0.45 * Math.cos(u * TAU * 2)) }),
	enter: (u, c) => { const p = enter(c)(u); return { x: p.x, y: c.CH.y - p.lift, k: p.k }; },
	enterClip: (u) => (path ? path(clamp(u)).ct : 0.1),
	/* on top of his clips: the stick hand comes in and the stick stands up at the end of the windup, so the marshmallow stays in the picture;
	   an open hand instead of one raised finger while he idles; a glance down at the disk while it fades */
	tweak: (p, t) => {
		const o = {}, on = E.inOut(seg(t, T.wind + 0.2, T.wind + 0.45)), tuck = on * (1 - E.out(seg(t, T.attack, T.attack + 0.1))), inX = on * (1 - E.inOut(seg(t, T.attack + 0.05, T.attack + 0.24)));
		if (on > 0) { o.aRx = p.aRx - 52 * inX; o.aRy = p.aRy - 10 * tuck; o.stA = lerp(p.stA, -90, Math.max(tuck, inX * 0.6)); }
		if ((t < T.wind || t > T.attack + 0.5) && Math.round(p.hL) === 2) o.hL = 4;
		const look = E.inOut(seg(t, 4.0, 4.2)) * (1 - E.inOut(seg(t, 4.5, 4.68)));
		if (look > 0) { o.px = lerp(p.px, -0.75, look); o.py = lerp(p.py, 0.85, look); o.lidL = lerp(p.lidL, 0.15, look); o.lidR = lerp(p.lidR, 0.15, look); }
		return o;
	},
});
export const loopFrom = scene.loopFrom;
export default scene;
