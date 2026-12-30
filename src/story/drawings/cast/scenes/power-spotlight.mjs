/* New power: Spotlight (Iris). The stage is dark: the charm drops into a single beam, and when it bursts the beam swings over and finds Iris,
   who was standing there in the dark, a dim solid shape. In the loop her torch is the one light: it turns to follow the circle that roams the disk. */
import * as L from "../maps/_lib.mjs";
import { powerScene, T, FLOOR, spotLight } from "./_power.mjs";
import { frame } from "../engine.mjs";
import { E, INK, GLOW, seg, lerp, n, fill, ellipse, TAU } from "../fx/_fx.mjs";
const beam = (t, c) => {
	const k = E.inOut(seg(t, T.burst + 0.24, T.enter + 0.1)), x = lerp(c.charmX, c.CH.x, k) + 5 * Math.sin(t * TAU * 0.4) * (1 - seg(t, T.burst, T.enter)), wide = lerp(42, 98, E.backOut(seg(t, T.enter + 0.08, T.enter + 0.33))) * E.out(seg(t, 0, 0.12));
	const y = FLOOR + 24, ax = 150, ay = -30;
	return { x, y, wide, d: `M${n(ax - 9)} ${ay}L${n(x - wide)} ${y}A${n(wide)} ${n(wide * 0.2)} 0 0 0 ${n(x + wide)} ${y}L${n(ax + 9)} ${ay}z` };
};
const HAND = [76, 236], AIM0 = T.attack + 0.45, aimAt = (t) => E.inOut(seg(t, AIM0, AIM0 + 0.4));
/* The torch is read from the rig's own drawing of the pose, not from constants, so it follows every sway of her body:
   the lens is the path the rig fills with its lens colour; the <g> transforms around it give the matrix from the torch's space to the 400 view.
   From that: where the torch's pivot is, which way to turn it (tor) so its axis passes through a screen point, and how long and wide the rig's
   own beam (beamL, beamW) must be to end on that point. The rig draws the beam from the lens itself, so it cannot slip off it. */
const LENS_FILL = 'fill="#fff6b8"', LENS_X = 43.5, BEAM_X = 44, TS = 1.25; // lens centre and beam start along the torch, torch scale (rigs/iris.mjs)
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const inv = (m) => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const parseT = (str) => { let m = [1, 0, 0, 1, 0, 0]; for (const [, f, a] of str.matchAll(/(\w+)\(([^)]*)\)/g)) { const v = a.split(/[ ,]+/).map(Number); if (f === "translate") m = mul(m, [1, 0, 0, 1, v[0], v[1] || 0]); else if (f === "scale") m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]); else if (f === "rotate") { const c = Math.cos(rad(v[0])), sn = Math.sin(rad(v[0])); m = mul(m, [c, sn, -sn, c, 0, 0]); } } return m; };
const rad = (d) => d * Math.PI / 180;
function aimTorch(rig, p, place, pt, radius) {
	const svg = frame(rig, p), at = svg.indexOf(LENS_FILL); if (at < 0) return null;
	const d0 = svg.lastIndexOf('d="', at);
	// the lens is an ellipse drawn as four curves: its centre is halfway between the start point and the end of the second curve
	const v = svg.slice(d0 + 3, at).match(/-?\d*\.?\d+/g).map(Number); if (v.length < 14) return null;
	const lens = [(v[0] + v[12]) / 2, (v[1] + v[13]) / 2];
	const stack = [[1, 0, 0, 1, 0, 0]], re = /<g\b([^>]*)>|<\/g>/g; let m;
	while ((m = re.exec(svg)) && m.index < at) { if (m[0] === "</g>") stack.pop(); else { const tf = /transform="([^"]*)"/.exec(m[1]); stack.push(tf ? mul(stack[stack.length - 1], parseT(tf[1])) : stack[stack.length - 1]); } }
	const M = stack[stack.length - 1], k = place.h / 300, I = inv(M), rx = 200 + (pt[0] - place.x) / k, ry = 360 + (pt[1] - place.y) / k; // flip is 1 on this screen
	const target = [I[0] * rx + I[2] * ry + I[4], I[1] * rx + I[3] * ry + I[5]], scale = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1;
	const pivot = [lens[0] - LENS_X * TS * Math.cos(rad(p.tor)), lens[1] - LENS_X * TS * Math.sin(rad(p.tor))];
	const dist = Math.hypot(target[0] - pivot[0], target[1] - pivot[1]) / TS, beamL = Math.max(1, dist - BEAM_X), far = radius / k / scale / TS;
	return { tor: Math.atan2(target[1] - pivot[1], target[0] - pivot[0]) * 180 / Math.PI, beamL, beamW: (far - 13) / beamL };
}
const scene = powerScene("spotlight", {
	side: 1, line: "It gets dark. Follow the small light.", dark: true, badgeFront: true, lurk: true, noSquash: true, cheerDelay: 0.1, charmX: 92, chx: 164, bx: 322, zipFrom: [136, -127], zipMid: [56, 22],
	props: [[L.eyeTower, 350, null, 1.3], [L.house, 372, null, 0.7], [L.house, 22, null, 0.6]],
	enter: (u, c) => ({ x: c.CH.x, y: c.CH.y }),
	/* small changes on top of her clips: no torch light before the windup, a smile for a new friend, and from the attack on the lens stays lit
	   and the torch turns to face the roaming light. Her own short cone is hidden then: the one long beam is the rig's own, set by aimTorch. */
	tweak: (p, t, c) => {
		const smile = E.inOut(seg(t, T.landed, T.landed + 0.3)) * (1 - seg(t, T.wind, T.wind + 0.15)) + E.inOut(seg(t, T.attack + 0.5, T.attack + 0.8)), aim = aimAt(t);
		const o = { mc: lerp(p.mc, 0.85, smile), ms: lerp(p.ms, 0, smile), mw: lerp(p.mw, 30, smile) };
		if (t < T.wind) { o.beam = 0; o.lit = 0; }
		const hide = 1 - E.inOut(seg(t, T.enter, T.enter + 0.25)); if (hide > 0) { o.aLx = p.aLx + 72 * hide; o.tor = lerp(p.tor, -96, hide); } // torch held close and upright in the dark, out of the charm's beam
		if (t >= T.attack + 0.3) o.lit = 1;
		if (aim > 0) {
			o.aLx = lerp(p.aLx, HAND[0], aim); o.aLy = lerp(p.aLy, HAND[1], aim);
			const [lx, ly, lr] = spotLight(t), q = aimTorch(c.rig, { ...p, ...o }, c.CH, [c.DISK.x + lx, c.DISK.y + ly], lr), shine = E.inOut(seg(t, AIM0 + 0.32, AIM0 + 0.5));
			if (q) {
				const from = p.tor > -40 ? p.tor - 360 : p.tor; let want = q.tor; while (want - from > 180) want -= 360; while (want - from < -180) want += 360;
				o.tor = lerp(from, want, aim);
				// her short cone fades out as she turns; then the one long beam comes on, drawn by the rig from the lens to the light on the disk
				if (shine > 0) { o.beam = 0.25 * shine; o.beamL = q.beamL; o.beamW = q.beamW; o.beamF = 0; } else o.beam = p.beam * (1 - seg(aim, 0, 0.3));
			}
		}
		return o;
	},
	behind: (t, c) => { const b = beam(t, c), on = 1 - seg(t, T.disk + 0.1, T.disk + 0.5); return on > 0.01 ? fill(b.d, GLOW, 0.22 * on) + fill(ellipse(b.x, b.y, b.wide, b.wide * 0.2), GLOW, 0.5 * on) : ""; },
	front: (t, c) => {
		// the dark: nearly black until the beam leaves the charm, so Iris is a dim solid shape, never see-through
		const b = beam(t, c), on = 1 - E.inOut(seg(t, T.disk + 0.1, T.disk + 0.5)), deep = lerp(0.92, 0.66, E.inOut(seg(t, T.burst + 0.24, T.enter + 0.1)));
		let s = on > 0.01 ? `<path d="M-20 -20h430v884h-430z${b.d}" fill="${INK}" fill-rule="evenodd" opacity="${n(deep * on)}"/>` : "";
		return s;
	},
});
export const loopFrom = scene.loopFrom;
export default scene;
