/* New power: Spin cycle (Dizzy). Everything turns: the charm falls like a flipped coin and spins up faster and faster, Dizzy glides in with a twirl. */
import * as L from "../maps/_lib.mjs";
import { powerScene, dropDefault, T } from "./_power.mjs";
import { E, TAU, seg, lerp, stroke, CREAM, LW, n } from "../fx/_fx.mjs";
const coin = (a) => { const c = Math.cos(a); return (c < 0 ? -1 : 1) * Math.max(0.2, Math.abs(c)); };
const scene = powerScene("spin", {
	side: -1, line: "The disks spin faster and faster.", rayTurn: 3, chx: 158, zipFrom: [21, -221], bx: 322, by: 232, badgeBehind: 0.37,
	props: [[L.donutArch, 330, null, 1.15, { amt: 0.76 }], [L.skate, 36, null, 0.9]],
	drop: (t) => { const d = dropDefault(t); return { ...d, sx: d.sx * coin(TAU * 1.5 * E.out(seg(t, 0, T.land))) }; },
	charge: (u) => ({ sx: coin(TAU * (0.4 * u + 1.3 * u * u)), // at most 4 turns a second, so 30 fps can follow it
	 quiet: 0.5, under: [0, 1].map((i) => stroke(`M${n(195 - 46 - 10 * i)} ${404 + 22 - i * 30}q${46 + 10 * i} ${16} ${92 + 20 * i} 0`, CREAM, LW, seg(u, 0.35 + i * 0.2, 0.6 + i * 0.2))).join("") }),
	enter: (u, c) => { const e = E.out(u); return { x: lerp(-110, c.CH.x, E.backOut(u)), y: c.CH.y, r: -9 * (1 - e), sx: Math.abs(coin(TAU * E.soft(seg(u, 0.06, 0.62)))) }; }, // one turn, over before the crouch; the face is never mirrored
});
export const loopFrom = scene.loopFrom;
export default scene;
