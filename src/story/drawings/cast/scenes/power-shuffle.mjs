/* New power: Shuffle (Ace). All symbols are gathered at the foot of the disk and dealt out to new places, round the edge, never through the middle. The charm flips over like a card, Ace turns once as he steps in. */
import { card, WORLD } from "../fx/burger-trick.mjs"; // adds the power
import { prop, wash } from "../maps/backdrops-burger-trick.mjs";
import { powerScene, dropDefault, T, LOOP, SLOT } from "./_power-demo.mjs";
import { E, TAU, seg, lerp, rad, mix, INK } from "../fx/_fx.mjs";
const WALL = mix(WORLD.trick.deep, INK, 0.3);
const DEALT = [2, 4, 0, 5, 1, 3]; // where symbol i lies after the first deal; the second deal puts it back
const DECK = 90; // degrees: the foot of the disk
/** The short way from a slot to the deck and back, as an angle. */
const near = (a) => { let d = a - DECK; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
function demo(t) {
	if (t < T.hit) return {};
	const s = (((t - 3.25) % LOOP) + LOOP) % LOOP; let deck = 0;
	const pos = SLOT.map((q, i) => {
		const b = SLOT[DEALT[i]]; let from = q, to = b, t0 = 0.15; if (s >= 1.3) { from = b; to = q; t0 = 1.3; }
		const g = E.inOut(seg(s, t0, t0 + 0.32)), d = E.out(seg(s, t0 + 0.4 + i * 0.07, t0 + 0.66 + i * 0.07));
		if (g > 0.75 && d < 0.3) deck = Math.max(deck, seg(g, 0.75, 1) * (1 - seg(d, 0, 0.3)));
		const a = DECK + (d > 0 ? near(to.a) * d : near(from.a) * (1 - g)), small = d > 0 ? d : 1 - g;
		return { x: Math.cos(rad(a)) * 57, y: Math.sin(rad(a)) * 57, sc: lerp(0.5, 1, small) };
	});
	// while they are gathered they are one little deck of cards
	const over = deck > 0.05 ? [2, 1, 0].map((k) => card(k * 2 - 2, 64 - k * 1.5, 23 * deck, -8 + k * 7, -1, 0)).join("") : "";
	return { each: (i) => pos[i], over };
}
const coin = (a) => Math.max(0.34, Math.abs(Math.cos(a)));
const scene = powerScene("shuffle", {
	side: -1, line: "All the symbols are dealt again.", h: 182, chx: 140, zipFrom: [70, -120], bx: 326, by: 226, demo,
	props: [["cardhouse", 338, 1.9], ["hat", 34, 1.4]].map(([name, x, s]) => [() => wash(prop("trick", name, { s }), WALL, 0.62), x, null, 1]),
	drop: (t) => { const d = dropDefault(t); return { ...d, sx: d.sx * coin(TAU * E.out(seg(t, 0, T.land))) }; },
	charge: (u) => ({ sx: coin(Math.PI * 3 * E.inOut(u)), quiet: 0.6 }),
	enter: (u, c) => ({ x: lerp(-110, c.CH.x, E.backOut(u)), y: c.CH.y, r: -8 * (1 - E.out(u)), sx: coin(TAU * E.soft(seg(u, 0.05, 0.65))) }),
});
export const loopFrom = scene.loopFrom;
export default scene;
