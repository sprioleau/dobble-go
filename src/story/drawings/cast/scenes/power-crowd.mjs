/* New power: Pile on (Patty). More and more symbols: the charm gets heavier and squatter while it charges, Patty drops in from above and lands hard, extra symbols hop onto the disk. */
import { WORLD } from "../fx/burger-trick.mjs"; // adds the power
import { prop, wash } from "../maps/backdrops-burger-trick.mjs";
import { powerScene, T, LOOP, SLOT } from "./_power-demo.mjs";
import { E, seg, lerp, rad, sym, mix, INK } from "../fx/_fx.mjs";
const WALL = mix(WORLD.burger.deep, INK, 0.3);
const EXTRA = [26, 31, 37, 62], AFTER = [0, 3, 1, 4]; // each newcomer squeezes in behind one of the six
/** 0 away, 1 in its place. First they come one by one after the hit; in the loop they hop off together and pile on again. */
const there = (j, t) => {
	if (t < T.loop) return seg(t, T.hit + 0.05 + j * 0.24, T.hit + 0.4 + j * 0.24);
	const s = (t - T.loop) % LOOP; return s < 0.9 ? 1 - seg(s, 0.25 + j * 0.07, 0.55 + j * 0.07) : seg(s, 1.0 + j * 0.26, 1.35 + j * 0.26);
};
function demo(t) {
	const e = EXTRA.map((_, j) => there(j, t)), room = e.map((v) => E.inOut(Math.min(1, v * 1.4))), total = 6 + room.reduce((a, b) => a + b, 0), full = (total - 6) / 4;
	const ring = lerp(57, 65, full), size = lerp(1, 0.74, full), step = 360 / total, pos = [], extra = [];
	let a = -90; const start = E.inOut(full);
	SLOT.forEach((q, i) => {
		pos[i] = a + (q.a + 90 - i * 60) * (1 - start); a += step;
		const j = AFTER.indexOf(i); if (j >= 0) { extra[j] = a - step + step * (0.5 + 0.5 * room[j]); a += step * room[j]; }
	});
	const at = (deg, r) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r]; let over = "";
	EXTRA.forEach((id, j) => { const v = e[j]; if (v <= 0.01) return; const [x, y] = at(extra[j], lerp(128, ring, E.inOut(v))), hop = Math.sin(v * Math.PI); over += sym(id, x, y - 26 * hop, 35 * Math.min(1, v * 3) * (1 + 0.15 * hop), Math.round((1 - v) * 120) + [8, -10, 6, -6][j]); });
	return { over, each: (i) => { const [x, y] = at(pos[i], ring); return { x, y, sc: size }; } };
}
const scene = powerScene("crowd", {
	side: -1, line: "Extra symbols pile onto each disk.", h: 182, chx: 138, bx: 326, by: 226, zipFrom: [40, -40], demo,
	props: [["soda", 356, 1.7], ["fryBox", 20, 1.4]].map(([name, x, s]) => [() => wash(prop("burger", name, { s }), WALL, 0.62), x, null, 1]),
	charge: (u) => ({ sx: 1 + 0.26 * E.inOut(u), dy: 5 * u, quiet: 0.7 }),
	enter: (u, c) => ({ x: c.CH.x, y: lerp(-150, c.CH.y, E.in(seg(u, 0, 0.62))) - 26 * Math.sin(seg(u, 0.66, 1) * Math.PI), sx: 1 + 0.16 * Math.sin(seg(u, 0.6, 0.74) * Math.PI), r: 0 }),
});
export const loopFrom = scene.loopFrom;
export default scene;
