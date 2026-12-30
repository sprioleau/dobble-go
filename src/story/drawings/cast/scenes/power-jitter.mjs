/* New power: Jitter (Zap). Nothing moves smoothly: the charm comes down in jumps and stalls, shakes in jolts, and Zap zigzags in the same way. */
import * as L from "../maps/_lib.mjs";
import { powerScene, T, CHARM } from "./_power.mjs";
import { E, YELLOW, seg, lerp, track, piped, P, clamp, timeline } from "../fx/_fx.mjs";
const hops = (pts, t0, step, move = 0.07) => { const kx = [[t0, pts[0][0]]], ky = [[t0, pts[0][1]]]; pts.forEach(([x, y], i) => { if (!i) return; const a = t0 + step * i; kx.push([a - move, pts[i - 1][0], "hold"], [a, x, "out"]); ky.push([a - move, pts[i - 1][1], "hold"], [a, y, "out"]); }); return (t) => [track(kx, t), track(ky, t)]; };
const bolt = (pts, t, t0, step, fade) => { const i = Math.min(pts.length - 1, Math.floor((t - t0) / step + 0.001)); if (i < 1 || t > fade) return ""; const zig = []; pts.slice(0, i + 1).forEach((p, j) => { if (j) { const q = pts[j - 1]; zig.push([lerp(q[0], p[0], 0.45) + 9, lerp(q[1], p[1], 0.45) - 7], [lerp(q[0], p[0], 0.55) - 9, lerp(q[1], p[1], 0.55) + 7]); } zig.push(p); }); return piped(P(zig.slice(-7), false), YELLOW, 3, 1 - seg(t, fade - 0.18, fade)); };
const FALL = [[120, -60], [262, 96], [128, 214], [246, 318], [CHARM.x, CHARM.y]], fall = hops(FALL, 0, 0.115);
/* Entrance as one GSAP timeline over u 0..1: three jumps with stalls between. While he stalls in the air he holds the cheer clip's airborne pose
   (ct near 0.34, creeping so the hold stays alive); only the last hop lets the clip come down (ct 0.56 = touch-down), so the one landing is on the floor. */
const HOP = 0.12; let pts, path;
const enter = (c) => (path ??= timeline({ x: -110, y: c.CH.y - 22, ct: 0.27 }, (tl, o) => {
	pts = [[-110, c.CH.y - 22], [c.CH.x + 46, c.CH.y - 16], [c.CH.x - 25, c.CH.y - 50], [c.CH.x, c.CH.y]];
	pts.slice(1).forEach(([x, y], i) => tl.to(o, { x, y, duration: HOP, ease: "power2.out" }, (i + 1) / 3 - HOP));
	tl.to(o, { ct: 0.34, duration: 1 - HOP, ease: "sine.out" }, 0).to(o, { ct: 0.56, duration: HOP, ease: "power1.in" }, 1 - HOP);
}));
const scene = powerScene("jitter", {
	side: -1, line: "Disks jump, stop and turn back.", chx: 160, zipFrom: [97, -152], bx: 320,
	props: [[L.plant, 322, null, 1.5], [L.pylon, 40, null, 1.7], [L.pylon, 236, null, 0.9]],
	drop: (t) => { const [x, y] = fall(t), sq = Math.sin(seg(t, 0.46, 0.56) * Math.PI); return { x, y: y + sq * 7, sx: 1 + 0.22 * sq, sy: 1 - 0.24 * sq }; },
	behind: (t) => bolt(FALL, t, 0, 0.115, 0.72),
	charge: (u, t) => { const k = Math.floor(t * 9), j = (i) => ((Math.sin((k + i) * 12.9898) * 43758.5453) % 1); return { dx: 9 * u * j(0), dy: -5 * u * Math.abs(j(3)), r: 10 * u * j(7), quiet: 0.25 }; },
	enter: (u, c) => { const p = enter(c)(u); return { x: p.x, y: p.y, under: bolt(pts, u, 0, 1 / 3, 1.2) }; },
	enterClip: (u) => (path ? path(clamp(u)).ct : 0.27),
	/* once the badge has landed he points down at the disk, so the finger has a target */
	tweak: (p, t) => { const k = E.inOut(seg(t, T.on - 0.1, T.on + 0.3)); return k > 0 ? { aLx: lerp(p.aLx, 70, k), aLy: lerp(p.aLy, 286, k), aLs: lerp(p.aLs, 0.5, k) } : {}; },
});
export const loopFrom = scene.loopFrom;
export default scene;
