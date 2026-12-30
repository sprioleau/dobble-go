/* New power: Wiggle (Twirl). Nothing goes straight: the charm sways down like a boat, wobbles while it charges, Twirl snakes in, the symbols ride a wave. */
import "../fx/noodle-studio.mjs";
import { prop } from "../maps/backdrops-noodle-studio.mjs";
import { powerScene, SLOT, T, CHARM, FLOOR, ph } from "./_power-open.mjs";
import { E, TAU, CREAM, LW, seg, lerp, mix, P, fill, stroke } from "../fx/_fx.mjs";
const p = (name, opt) => (c, o) => prop(name, 0, 0, 1, { ...opt, k: c.s, tint: o.tint, amt: o.amt });
/** The wave: two crests per loop, each symbol a sixth of the ring behind the one before. */
const demo = (t) => {
	const env = E.inOut(seg(t, T.hit, T.hit + 0.35)), more = 1 + 0.7 * (1 - seg(t, 4.2, T.loop)), a = (i) => TAU * (ph(t) * 3 - i / 6); let deco = "";
	for (const sd of [-1, 1]) for (const [k, op] of [[0, 1], [1, 0.55]]) deco += stroke(P(Array.from({ length: 17 }, (_, j) => { const y = -34 + 68 * j / 16; return [sd * (92 + 11 + k * 9) + 4 * Math.sin(y / 9 - TAU * ph(t) * 3), y]; }), false), CREAM, LW, env * op);
	return { deco, each: (i) => ({ x: SLOT[i].x + env * more * 2.6 * Math.cos(a(i)), y: SLOT[i].y + env * more * 5 * Math.sin(a(i)), rot: env * more * 13 * Math.sin(a(i) + 0.9), sc: 1 + env * 0.06 * Math.sin(a(i) * 2) }) };
};
const water = (y, amp, k, turn) => (t, c) => { const s = TAU * ph(t) * turn; return fill(P([[-1500, FLOOR], ...Array.from({ length: 213 }, (_, i) => { const x = -1500 + i * 16; return [x, y + amp * Math.sin(x / 24 + s)]; }), [1892, FLOOR]]), mix(c.w.dark, c.wall, k)); };
const W1 = water(384, 4, 0.5, 1), W2 = water(399, 4, 0.32, -1);
const scene = powerScene("wiggle", {
	side: -1, line: "Every symbol wiggles like a wave.", h: 190, chx: 138, zipFrom: [70, -84], bx: 322, by: 228, demo,
	sky: (t, c) => W1(t, c) + W2(t, c),
	props: [[p("noodleBox"), 344, null, 2.1], [p("lanternPost", { two: true, h: 56 }), 30, null, 1.7], [p("bowl", { hot: false }), 282, null, 1.1]],
	drop: (t) => { const u = seg(t, 0, 0.6), sq = Math.sin(seg(t, 0.6, 0.7) * Math.PI); return { x: CHARM.x + 40 * Math.sin(u * TAU * 1.5) * (1 - u), y: lerp(-70, CHARM.y, E.sine(u)) + sq * 6, r: 18 * Math.cos(u * TAU * 1.5) * (1 - u), sx: 1 + 0.16 * sq, sy: 1 - 0.18 * sq }; },
	charge: (u) => { const w = Math.sin(u * TAU * 2.5) * u; return { quiet: 0.4, r: 14 * w, sx: 1 + 0.13 * w, sy: 1 - 0.13 * w }; },
	enter: (u, c) => ({ x: lerp(-80, c.CH.x, u) + 12 * Math.sin(u * TAU * 1.5) * (1 - u), y: c.CH.y - 120 * Math.sin(u * Math.PI) - 12 * Math.sin(u * TAU * 1.5) * (1 - u), r: 9 * Math.sin(u * TAU * 1.5) * (1 - u) }),
});
export const loopFrom = scene.loopFrom;
export default scene;
