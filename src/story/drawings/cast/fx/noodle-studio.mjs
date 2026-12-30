/* Wiggle (Twirl) and Decoys (Snap): what cutin.mjs and hit.mjs do for the first powers, with the same signatures.
   Importing this file also adds POWER.wiggle and POWER.decoy to the shared POWER table, so cutin(), wideCut() and warn colours find them.
   cutin(kind, t), hitFx(kind, t, place), behindFx(kind, t, place), warnFx(kind, t, place), warnBehindFx(kind, t, place) take every kind:
   the old ones are passed on to the old files, so one import can replace both. */
import noodle from "../rigs/noodle.mjs"; import snap from "../rigs/snap.mjs";
import { ATTACKS } from "../../../kit";
import { mapRig } from "../maps/_lib.mjs";
import { WORLD } from "../maps/backdrops-noodle-studio.mjs";
import * as Cut from "./cutin.mjs"; import * as Hit from "./hit.mjs";
import { INK, LW, LI, CREAM, YELLOW, GLOW, WHITE, POWER, E, TAU, rad, clamp, lerp, seg, rng, n, sym, badge, P, circle, ellipse, starD, glintD, fill, stroke, inked, piped, group, about, cloud, ellRuns } from "./_fx.mjs";

export const KINDS = ["wiggle", "decoy"];
POWER.wiggle ??= { kind: "wiggle", badge: "wiggle", name: ATTACKS.wiggle.name, rig: mapRig(noodle), flip: -1, world: WORLD.noodle, tint: "#ffc83d", lite: "#ffe594", deep: "#d9860f", cut: { dy: -56, dx: 4, h: 212 } };
POWER.decoy ??= { kind: "decoy", badge: "decoy", name: ATTACKS.decoy.name, rig: mapRig(snap), flip: -1, world: WORLD.studio, tint: "#ffbcdd", lite: "#ffe1ef", deep: "#d15f9c", cut: { dy: -40, dx: 0, h: 250 } };
const live = (kind, t, table) => t >= 0 && t <= (table[kind] ?? 0), mine = (kind) => KINDS.includes(kind);
const geo = ({ x = 195, y = 306, h = 180 } = {}) => ({ x, y, h, cy: y - h * 0.52 });

/* ---------- marks ---------- */
/** A noodle: points joined, with the contour on both sides. */
const strand = (pts, w, op = 1) => piped(P(pts, false), POWER.wiggle.tint, w, op) + stroke(P(pts.map(([x, y]) => [x - w * 0.16, y - w * 0.2]), false), POWER.wiggle.lite, w * 0.28, op);
/** A fake disk: cream, four symbols, the power's mask badge on the rim. r in px. */
const FAKES = [[1, 9, 31, 26], [54, 86, 12, 5]];
export function fakeDisk(i, x, y, r, { rot = 0, sx = 1, sy = 1, op = 1, tag = true } = {}) {
	if (r * Math.min(Math.abs(sx), sy) < 1.5) return "";
	const face = fill(circle(r * 0.05, r * 0.08, r), INK, 0.3) + inked(circle(0, 0, r), CREAM) + stroke(`M${n(-r * 0.86)} ${n(-r * 0.16)}A${n(r * 0.88)} ${n(r * 0.88)} 0 0 1 ${n(-r * 0.34)} ${n(-r * 0.81)}`, WHITE, Math.max(1.6, r * 0.05));
	const syms = FAKES[i % 2].map((id, j) => { const a = rad(-90 + j * 90 + 12); return sym(id, Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.56, [-10, 14, -18, 8][j]); }).join("");
	return group(face + syms + (tag ? badge("decoy", (i % 2 ? 1 : -1) * r * 0.74, -r * 0.7, r * 0.62) : ""), { x, y, r: rot, sx, sy, op });
}
function mark(kind, x, y, s, rot, color) {
	if (s < 0.8) return "";
	const c = Math.cos(rad(rot)), si = Math.sin(rad(rot)), q = (a, b) => [x + (a * c - b * si) * s, y + (a * si + b * c) * s];
	if (kind === "wiggle") return piped(P(Array.from({ length: 11 }, (_, i) => q(-1.3 + i * 0.26, 0.42 * Math.sin(i / 10 * TAU))), false), color, Math.max(1.8, s * 0.4));
	return inked(P([q(-0.8, -0.95), q(0.8, -0.95), q(0.8, 0.95), q(-0.8, 0.95)]), WHITE, { width: LI }) + fill(P([q(-0.52, -0.66), q(0.52, -0.66), q(0.52, 0.36), q(-0.52, 0.36)]), color);
}

/* ---------- cut-ins: the shared band, with one thing of their own running through it behind the teammate ---------- */
export const dur = Cut.dur, CUTIN_KINDS = [...Cut.CUTIN_KINDS, ...KINDS];
const SL = -0.098;
function runner(kind, t) {
	const k = E.out(seg(t, 0.04, 0.22)) * (1 - E.in(seg(t, 0.74, 0.88))); if (k < 0.02) return "";
	if (kind === "wiggle") return [[-58, 6, 0, 484], [48, 7, 2.2, 416]].map(([d, w, f, end]) => strand(Array.from({ length: 60 }, (_, i) => { const x = lerp(-64, end, i / 59); /* round ends just off the phone, whole on a wide window */ return [x, 425 + (x - 195) * SL + d + 11 * k * Math.sin(x / 26 - t * 13 + f)]; }), w)).join("");
	// prints of the same star whirl past
	const r = rng(9); let s = "";
	for (let i = 0; i < 7; i++) { const x = 440 - ((t * (420 + r() * 160) + i * 78) % 520), y = 425 + (x - 195) * SL + (i % 2 ? -54 : 40) + r() * 10; s += about(inked(P([[x - 13, y - 15], [x + 13, y - 15], [x + 13, y + 15], [x - 13, y + 15]]), WHITE, { width: LI }) + fill(P([[x - 9, y - 11], [x + 9, y - 11], [x + 9, y + 6], [x - 9, y + 6]]), "#6ba0ff") + fill(starD(x, y - 2, 6.5, 3, 5), YELLOW), x, y, { r: -14 + r() * 28 + t * 40 * (i % 2 ? 1 : -1), sx: k * clamp(Math.min(440 - x, x + 80) / 26) }); }
	return s;
}
/** Same contract as cutin.mjs: svg over the 390 x 844 screen, t 0 to dur (0.9s). */
export function cutin(kind, t) {
	const s = Cut.cutin(kind, t); if (!s || !mine(kind)) return s;
	const at = s.indexOf('<g transform="translate('); // the first group in the band is the teammate
	return at < 0 ? s : s.slice(0, at) + runner(kind, t) + s.slice(at);
}

/* ---------- hits ---------- */
export const HIT_KINDS = [...Hit.HIT_KINDS, ...KINDS];
/** Clips every rig already has: wiggle leaves them woozy, decoys leave them muddled. */
export const HIT_CLIP = { ...Hit.HIT_CLIP, wiggle: "hitSpin", decoy: "hitSwap" };
export const HIT_DUR = { ...Hit.HIT_DUR, wiggle: 1.5, decoy: 1.4 };
export const WARN_DUR = Hit.WARN_DUR;

/* wiggle: noodles shoot up from the floor on both sides and ripple, then drop. The face stays clear. */
function strands(t, g, front) {
	const { x, y, h } = g; let s = "";
	(front ? [[-0.56, 0.62, 0.05, 0.058], [0.56, 0.72, 0, 0.058]] : [[-0.4, 1.12, 0.03, 0.05], [0.42, 1.04, 0.08, 0.05]]).forEach(([dx, up, d, w], i) => {
		const k = E.backOut(seg(t, d, d + 0.26)) * (1 - E.in(seg(t, 1.12 + d, 1.4 + d * 0.5))); if (k < 0.03) return;
		const top = up * h * k, amp = h * 0.075 * (0.5 + 0.5 * (1 - seg(t, 0.8, 1.2)));
		s += strand(Array.from({ length: 25 }, (_, j) => { const u = j / 24; return [x + dx * h + amp * Math.min(1, u * 3) * Math.sin(u * 8.5 * up - t * 15 + i * 2 + (front ? 0 : 1.4)), y + (front ? h * 0.03 : -h * 0.02) - top * u]; }), h * w);
	});
	return s;
}
function wiggleBehind(t, g) { // a wobbling pale splash, then the far noodles
	const k = E.backOut(seg(t, 0, 0.18)) * (1 - E.in(seg(t, 1.0, 1.25))); let s = "";
	if (k > 0.03) s += fill(P(Array.from({ length: 72 }, (_, i) => { const a = rad(i * 5), r = (1 + 0.085 * Math.sin(a * 9 + t * 9)) * k; return [g.x + Math.cos(a) * g.h * 0.64 * r, g.cy + Math.sin(a) * g.h * 0.68 * r]; })), GLOW, 0.75);
	return s + strands(t, g, false);
}
function wiggleOver(t, g) {
	const { x, y, h } = g; let s = strands(t, g, true);
	// ripples on the floor, two rings, one after the other
	[0.02, 0.4].forEach((d) => { const u = seg(t, d, d + 0.6); if (u > 0 && u < 1) for (const run of ellRuns(x, y + h * 0.03, h * lerp(0.3, 0.74, E.out(u)), h * lerp(0.08, 0.2, E.out(u)), 0, 180, "front", { step: 4, map: ([px, py, , a]) => [px, py + Math.sin(rad(a * 10) + t * 12) * h * 0.012] })) s += stroke(P(run, false), CREAM, 3.2, (1 - u) * Math.min(1, u * 8)); });
	return s;
}
/* decoy: a flash, then two fake disks slide out from behind, shake as if to say no, and duck back in */
const fakeAt = (t, g, i) => {
	const sd = i ? 1 : -1, d = 0.08 + i * 0.07, o = E.backOut(seg(t, d, d + 0.24)) * (1 - E.backIn(seg(t, 1.06 + i * 0.05, 1.3 + i * 0.05)));
	return { o, x: g.x + sd * g.h * 0.64 * o, y: g.y - g.h * (i ? 0.62 : 0.8), r: g.h * 0.205 * clamp(0.4 + 0.6 * o, 0, 1.1), rot: 13 * Math.sin((t - d) * TAU * 2.1) * seg(t, 0.32, 0.42) * (1 - seg(t, 0.92, 1.06)) };
};
function decoyBehind(t, g) {
	let s = ""; const k = E.out(seg(t, 0, 0.1)) * (1 - E.in(seg(t, 0.16, 0.46)));
	if (k > 0.03) s += fill(starD(g.x, g.cy, g.h * 0.8 * k, g.h * 0.55 * k, 14, -90 + t * 30), WHITE, 0.9);
	for (const i of [0, 1]) { const f = fakeAt(t, g, i); if (f.o > 0.03) s += fakeDisk(i, f.x, f.y, f.r, { rot: f.rot }); }
	return s;
}
function decoyOver(t, g) {
	const { x, y, h } = g; let s = "";
	// the camera's flash, up at one corner, one pop
	const k = (t < 0.07 ? lerp(0.3, 1.15, t / 0.07) : 1) * (1 - E.in(seg(t, 0.14, 0.3))); if (k > 0.03) { const fx = x - h * 0.4, fy = y - h * 0.86, R = h * 0.2 * k; s += inked(starD(fx, fy, R, R * 0.5, 9, -90 + t * 60), YELLOW) + fill(starD(fx, fy, R * 0.55, R * 0.27, 9, -80), WHITE); }
	// two puffs where the fakes go
	[0, 1].forEach((i) => { const u = seg(t, 1.12 + i * 0.05, 1.38); if (u > 0 && u < 1) s += cloud(x + (i ? 1 : -1) * h * 0.46, y - h * (i ? 0.62 : 0.8) - h * 0.06 * u, h * 0.1 * Math.sin(u * Math.PI) ** 0.7, { light: WHITE, shade: POWER.decoy.lite }); });
	return s;
}
const OVER = { wiggle: wiggleOver, decoy: decoyOver }, BEHIND = { wiggle: wiggleBehind, decoy: decoyBehind };
/** Over whoever is hit. t: seconds since the hit clip started, o: { x, y, h } feet and height. */
export const hitFx = (kind, t, o) => (!mine(kind) ? Hit.hitFx(kind, t, o) : live(kind, t, HIT_DUR) ? OVER[kind](t, geo(o)) : "");
export const behindFx = (kind, t, o) => (!mine(kind) ? Hit.behindFx(kind, t, o) : live(kind, t, HIT_DUR) ? BEHIND[kind](t, geo(o)) : "");

/* ---------- warning, 1.0s: the same ring and badge as hit.mjs, with this power's own marks gathering ---------- */
function warnFront(kind, t, g, part) {
	const W = POWER[kind], { x, h, cy } = g, p = clamp(t / WARN_DUR), full = seg(t, 0.94, 1), a = E.backOut(seg(t, 0, 0.12)), grow = a * (1 + 0.07 * Math.sin(full * Math.PI)); let s = "";
	if (a <= 0.02) return "";
	const cx = x, ry0 = h * 0.2, yy = g.y + h * 0.03, rx = h * 0.66 * grow, ry = ry0 * grow, runs = (a0, a1) => ellRuns(cx, yy, rx, ry, a0, a1, part, { step: 5 });
	for (const run of runs(90, 450)) s += stroke(P(run, false), INK, 9, 0.3);
	if (p > 0.004) for (const run of runs(90, 90 + 360 * p)) s += piped(P(run, false), full > 0 ? WHITE : W.tint, 4.6);
	const th = 90 + 360 * p, isFront = Math.sin(rad(th)) >= 0; if (p < 0.985 && (part === "all" || isFront)) s += inked(circle(cx + Math.cos(rad(th)) * rx, yy + Math.sin(rad(th)) * ry, 5.4), WHITE, { width: LI });
	const r = rng(kind.length * 13 + 5), N = 16;
	for (let i = 0; i < N; i++) { const b = r() * 360, far = 0.95 + r() * 0.3, st = (i / N) ** 0.8 * 0.74, u = seg(t, st, st + lerp(0.36, 0.24, i / N)); if (u <= 0 || u >= 1) continue; const rr = lerp(far, 0.4, E.in(u)) * h, q = rad(b + 110 * u); s += mark(kind, x + Math.cos(q) * rr * 0.95, cy + Math.sin(q) * rr * 0.82, h * 0.062 * Math.min(1, u * 5) * (1 - E.in(u) * 0.7), kind === "wiggle" ? b + u * 200 : -20 + 40 * u, i % 3 === 2 ? W.lite : W.tint); }
	const pop = E.backOut(seg(t, 0.04, 0.2)), size = h * 0.27 * pop * (1 + 0.04 * p + 0.16 * Math.sin(full * Math.PI)), tr = Math.sin(t * TAU * 9) * (0.3 + 2.2 * p * p) * (1 - full);
	if (pop > 0.05) s += about(badge(W.badge, cx, yy + ry0 + 2, size), cx, yy + ry0 + 2, { r: tr * 2.2, dx: tr * 0.5 });
	return s;
}
export const warnFx = (kind, t, o = {}) => (!mine(kind) ? Hit.warnFx(kind, t, o) : t >= 0 && t <= WARN_DUR ? warnFront(kind, t, geo(o), o.split ? "front" : "all") : "");
/** The far half of the ring; the old file draws it, in this power's colour. */
export const warnBehindFx = (kind, t, o = {}) => Hit.warnBehindFx(kind, t, o);
export default { cutin, dur, CUTIN_KINDS, hitFx, behindFx, warnFx, warnBehindFx, HIT_KINDS, HIT_CLIP, HIT_DUR, WARN_DUR, KINDS, fakeDisk };
