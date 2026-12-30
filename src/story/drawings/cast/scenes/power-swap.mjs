/* New power: Swap (the twins). Things trade places: the charm lands on one side and hops across, flips top for bottom while it charges, the twins leap in from the other side. */
import * as L from "../maps/_lib.mjs";
import { powerScene, T, CHARM } from "./_power.mjs";
import { E, seg, lerp } from "../fx/_fx.mjs";
const scene = powerScene("swap", {
	side: -1, line: "Symbols keep swapping places.", h: 200, chx: 158, zipFrom: [105, -127],
	props: [[L.cherryTree, 344, null, 1.9], [L.cherryTree, 22, null, 1.2], [L.fence, 300, null, 0.9], [L.bush, 96, null, 0.9]],
	drop: (t) => {
		const a = seg(t, 0, 0.3), b = seg(t, 0.36, T.charge), sq = Math.sin(seg(t, 0.3, 0.38) * Math.PI) + Math.sin(seg(t, T.charge, T.charge + 0.08) * Math.PI) * 0.5;
		return { x: lerp(96, CHARM.x, E.sine(b)), y: lerp(-70, CHARM.y, E.in(a)) - 96 * Math.sin(b * Math.PI) + sq * 7, r: 360 * E.inOut(b), sx: 1 + 0.22 * sq, sy: 1 - 0.24 * sq };
	},
	charge: (u) => ({ r: 180 * E.backOut(seg(u, 0.12, 0.42)) + 180 * E.backOut(seg(u, 0.5, 0.8)), dy: -16 * (Math.sin(seg(u, 0.12, 0.42) * Math.PI) + Math.sin(seg(u, 0.5, 0.8) * Math.PI)), quiet: 0.6 }),
});
export const loopFrom = scene.loopFrom;
export default scene;
