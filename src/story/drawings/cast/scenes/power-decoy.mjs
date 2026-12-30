/* New power: Decoys (Snap). Not everything is real: three charms land, two are fakes and pop, a camera flash, then two fake disks join the real one. */
import { fakeDisk } from "../fx/noodle-studio.mjs";
import { prop } from "../maps/backdrops-noodle-studio.mjs";
import { powerScene, charm, T, CHARM, FLOOR, ph } from "./_power-open.mjs";
import { E, TAU, WHITE, INK, GLOW, seg, lerp, fill, cloud, ellipse, starD } from "../fx/_fx.mjs";
const p = (name, opt) => (c, o) => prop(name, 0, 0, 1, { ...opt, k: c.s, tint: o.tint, amt: o.amt });
/* Where the fakes settle: free of the words on the left, the real disk and the button. */
const SEAT = [{ x: 106, y: 516, r: 42, d: 0 }, { x: 338, y: 626, r: 36, d: 0.14 }]; // the button starts at y 674 on the smallest phones
const under = (t, c) => SEAT.map((s, i) => {
	const u = seg(t, T.hit + 0.06 + s.d, T.hit + 0.46 + s.d); if (u <= 0) return "";
	const e = E.out(u), k = E.backOut(u), on = E.inOut(seg(t, T.hit + 0.6, T.hit + 0.9)), a = TAU * (ph(t) * 2 + i * 0.35);
	return fakeDisk(i, lerp(c.DISK.x, s.x, e), lerp(c.DISK.y, s.y, e) - 34 * Math.sin(e * Math.PI), s.r * lerp(0.5, 1, k), { rot: 200 * (1 - e) * (i ? 1 : -1) + on * 9 * Math.sin(a) });
}).join("");
const FALSE = [[84, 0.08], [306, 0.16]];
const scene = powerScene("decoy", {
	side: -1, line: "Two fake disks that match nothing.", h: 196, chx: 142, zipFrom: [78, -100], bx: 322, by: 230, demo: () => ({}), under,
	props: [[p("softbox"), 352, null, 1.3, { flip: true }], [p("umbrella"), 34, null, 1.8], [p("tripod"), 292, null, 1.2]],
	behind: (t, c) => { // the two fake charms: they land a beat later, shiver, and go up in smoke
		if (t >= T.burst) return "";
		return FALSE.map(([x, d], i) => {
			const u = seg(t, d, d + 0.42), sq = Math.sin(seg(t, d + 0.42, d + 0.52) * Math.PI), end = 0.86 + i * 0.16, gone = seg(t, end, end + 0.07), puff = seg(t, end, end + 0.34), y = lerp(-70, CHARM.y, E.in(u)) + sq * 7;
			let s = gone < 1 ? fill(ellipse(x, FLOOR + 24, 26 * Math.max(0.3, u) * (1 - gone), 6), INK, 0.3) + charm(c.w, { x: x + 2 * Math.sin(t * TAU * 10) * seg(t, end - 0.2, end), y, sx: (0.86 + 0.18 * sq) * (1 - gone), sy: (0.86 - 0.2 * sq) * (1 - gone), t }) : "";
			if (puff > 0 && puff < 1) s += cloud(x, CHARM.y - 10 * puff, 34 * Math.sin(puff * Math.PI) ** 0.6, { light: WHITE, shade: c.w.lite });
			return s;
		}).join("");
	},
	front: (t) => { // the flash as he lands
		const f = t - T.landed; if (f < 0 || f > 0.3) return ""; const k = (f < 0.06 ? 0.4 + 0.7 * f / 0.06 : 1) * (1 - E.in(seg(f, 0.1, 0.3)));
		return fill(starD(104, 268, 44 * k, 20 * k, 9, f * 80), GLOW) + fill(starD(104, 268, 24 * k, 11 * k, 9, -20), WHITE);
	},
});
export const loopFrom = scene.loopFrom;
export default scene;
