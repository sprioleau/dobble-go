/* Battle effects for Burger heights (power "crowd", boss Patty) and the Trick theatre (power "shuffle", boss Ace).
   Importing this file also adds both powers to POWER in _fx.mjs, so cutin() and warnFx() know them.
   Same calls as hit.mjs and cutin.mjs, and every other kind is passed on to those, so this file can stand in for both. */
import * as L from "../maps/_lib.mjs";
import * as Hit from "./hit.mjs";
import * as Cut from "./cutin.mjs";
import patty from "../rigs/patty.mjs";
import ace from "../rigs/ace.mjs";
import { SUITS } from "../maps/backdrops-burger-trick.mjs";
import { INK, LW, LI, WHITE, POWER, E, TAU, rad, clamp, lerp, seg, rng, n, sym, circle, ellipse, starD, fill, stroke, inked, group, trailD } from "./_fx.mjs";

export const WORLD = {
	burger: { id: "burger", name: "Burger heights", sym: 37, badge: "crowd", task: "Stack the burger", base: "#f0705a", lite: "#ff9f8b", dark: "#c43f30", pale: "#ffe0d4", deep: "#7d2420" },
	trick: { id: "trick", name: "Trick theatre", sym: 62, badge: "shuffle", task: "Pick a card", base: "#8b62bd", lite: "#b494dc", dark: "#63409a", pale: "#e6d8f7", deep: "#3f2568" },
};
export const PATTY = L.mapRig(patty), ACE = L.mapRig(ace);
POWER.crowd ??= { kind: "crowd", badge: "crowd", name: "Pile on", rig: PATTY, flip: -1, world: WORLD.burger, tint: "#9bd770", lite: "#d3f2b8", deep: "#5a9a35", cut: { dy: -28, dx: -16, h: 232 } };
POWER.shuffle ??= { kind: "shuffle", badge: "shuffle", name: "Shuffle", rig: ACE, flip: -1, world: WORLD.trick, tint: "#4fb8ad", lite: "#b5e6e0", deep: "#23786f", cut: { dy: -36, dx: 4, h: 232 } };

export const HIT_KINDS = ["crowd", "shuffle"];
/** No rig has a clip of its own for these two: ducking under raised hands suits things that fall on you, muddled suits a shuffle. */
export const HIT_CLIP = { ...Hit.HIT_CLIP, crowd: "hitSpotlight", shuffle: "hitSwap" };
export const HIT_DUR = { ...Hit.HIT_DUR, crowd: 1.5, shuffle: 1.4 };
export const WARN_DUR = Hit.WARN_DUR;
export const dur = Cut.dur, CUTIN_KINDS = [...Cut.CUTIN_KINDS, "crowd", "shuffle"];
export const cutin = Cut.cutin;
const geo = ({ x = 195, y = 306, h = 180 } = {}) => ({ x, y, h, cy: y - h * 0.52 });

/** A playing card: w is its width on screen, turn -1 to 1 is how much of its face is seen (below 0: the blue back). */
export function card(x, y, w, r, turn, i = 0, op = 1) {
	if (w < 1.5) return "";
	const k = Math.max(0.14, Math.abs(turn)), a = w / 2 * k, b = w * 0.7, q = Math.min(a, w * 0.13), face = turn >= 0;
	const box = (x0, y0, c) => `M${n(-x0 + c)} ${n(-y0)}H${n(x0 - c)}Q${n(x0)} ${n(-y0)} ${n(x0)} ${n(-y0 + c)}V${n(y0 - c)}Q${n(x0)} ${n(y0)} ${n(x0 - c)} ${n(y0)}H${n(-x0 + c)}Q${n(-x0)} ${n(y0)} ${n(-x0)} ${n(y0 - c)}V${n(-y0 + c)}Q${n(-x0)} ${n(-y0)} ${n(-x0 + c)} ${n(-y0)}z`;
	const mark = `<path transform="scale(${n(w * (face ? 0.27 : 0.2) * k)} ${n(w * (face ? 0.3 : 0.24))})" d="${SUITS[face ? i % 4 : 2]}" fill="${face ? (i % 2 ? "#3d5296" : "#e8483f") : "#b9d2ff"}"/>`;
	return group(inked(box(a, b, q), face ? WHITE : "#2d76ff", { width: w > 15 ? LW : LI }) + mark, { x, y, r, op });
}

/* ---------- crowd, 1.5s: symbols rain down, bonk off the head and heap up round the feet ---------- */
// where each one ends in the heap: dx, dy (in h from the feet), size, turn, when it bonks
const HEAP = [[30, -0.52, -0.07, 0.22, -14, 0.12], [47, 0.5, -0.08, 0.22, 10, 0.2], [33, -0.31, -0.02, 0.2, 14, 0.28], [46, 0.3, -0.02, 0.2, -10, 0.36], [7, -0.63, -0.2, 0.19, 8, 0.44], [42, 0.63, -0.2, 0.19, -8, 0.52], [26, -0.42, -0.24, 0.18, -8, 0.6], [31, 0.42, -0.24, 0.18, 14, 0.68]];
function crowdOver(t, g) {
	const { x, y, h } = g; let s = "";
	HEAP.forEach(([id, dx, dy, size, rot, at], i) => {
		const side = Math.sign(dx), hx = x + side * h * 0.1, hy = y - h * 1.06, ex = x + dx * h, ey = y + dy * h, land = at + 0.24, gone = 1.16 + (i % 4) * 0.05;
		if (t < at - 0.14) return;
		let px, py, r = rot, sx = 1, sy = 1, k = 1;
		if (t < at) { const u = E.in(seg(t, at - 0.14, at)); px = hx - side * h * 0.05 * (1 - u); py = lerp(hy - h * 0.8, hy, u); r = rot - side * 90 * (1 - u); sy = 1.1; sx = 0.92; }
		else if (t < land) { const u = seg(t, at, land); px = lerp(hx, ex, u); py = lerp(hy, ey, u * u) - h * 0.16 * Math.sin(u * Math.PI); r = rot + side * 360 * (E.out(u) - 1); }
		else { px = ex; py = ey; const q = Math.exp(-(t - land) / 0.07) * Math.cos((t - land) * 32); sx = 1 + 0.26 * q; sy = 1 - 0.26 * q; }
		if (t > gone) { const u = seg(t, gone, gone + 0.16); px += side * h * 0.3 * u; py -= h * 0.2 * Math.sin(u * Math.PI * 0.8); k = 1 - E.in(u); r += side * 120 * u; }
		if (k > 0.04) s += group(sym(id, 0, 0, h * size), { x: px, y: py, r, sx: sx * k, sy: sy * k });
		// a little knock where it hits the head
		const p = seg(t, at, at + 0.14); if (p > 0 && p < 1 && i % 2 === 0) for (const a of [-150, -90, -30]) { const r0 = h * lerp(0.07, 0.15, E.out(p)), l = h * 0.1 * (1 - p), c = Math.cos(rad(a)), q = Math.sin(rad(a)); s += stroke(`M${n(hx + c * r0)} ${n(hy + q * r0)}l${n(c * l)} ${n(q * l)}`, INK, LW); }
	});
	return s;
}
function crowdBehind(t, g) {
	const k = E.backOut(seg(t, 0.06, 0.2)) * (1 - E.in(seg(t, 1.1, 1.3))); if (k < 0.03) return "";
	return fill(starD(g.x, g.y - g.h * 0.64, g.h * 0.6 * k, g.h * 0.49 * k, 14, t * 14), POWER.crowd.lite, 0.8) + fill(ellipse(g.x, g.y + 3, g.h * 0.76 * k, g.h * 0.09 * k), INK, 0.16);
}

/* ---------- shuffle, 1.4s: a deck whirls round the body, turning over, then flies apart ---------- */
function shuffleRing(t, g, front) {
	const { x, y, h } = g, N = 10, whirl = 420 * E.out(seg(t, 0, 1.2)), inn = E.out(seg(t, 0, 0.22)), out = E.in(seg(t, 0.98, 1.3)), list = [];
	for (let i = 0; i < N; i++) {
		const a = i * 360 / N + whirl, z = Math.sin(rad(a)); if ((z >= 0) !== front) continue;
		const row = i % 2 ? 0.2 : 1.08, R = h * lerp(0.95, i % 2 ? 0.62 : 0.56, inn) // one ring round the legs, one above the head: the face stays free
		 * (1 + 0.7 * out), px = x + Math.cos(rad(a)) * R, py = y - h * (row + 0.05 * Math.sin(t * 6 + i)) + z * h * 0.13 - h * 0.12 * out;
		list.push([z, card(px, py, h * 0.17 * (1 + 0.14 * z) * inn * (1 - out), Math.cos(rad(a)) * 16 + 200 * out * (i % 2 ? 1 : -1), Math.cos(t * TAU * 1.3 + i * 1.9), i)]);
	}
	return list.sort((p, q) => p[0] - q[0]).map((p) => p[1]).join("");
}
function shuffleBehind(t, g) {
	const k = E.backOut(seg(t, 0.03, 0.18)) * (1 - E.in(seg(t, 1.0, 1.2)));
	return (k > 0.03 ? fill(circle(g.x, g.y - g.h * 0.62, g.h * 0.58 * k), POWER.shuffle.lite, 0.75) : "") + shuffleRing(t, g, false);
}
/** wind marks under the front cards */
function shuffleOver(t, g) {
	let s = ""; const on = seg(t, 0.05, 0.2) * (1 - seg(t, 0.7, 1.0));
	if (on > 0.03) for (const [up, ph] of [[1.0, 0], [0.12, 180]]) { const a1 = ph + 420 * E.out(seg(t, 0, 1.2)); for (let q = 0; q < 2; q++) { const a = a1 + q * 180, at = (u) => { const w = rad(a - 70 * (1 - u) * on); return { x: g.x + Math.cos(w) * g.h * 0.7, y: g.y - g.h * up + Math.sin(w) * g.h * 0.15, tx: -Math.sin(w), ty: Math.cos(w) * 0.2 }; }; if (Math.sin(rad(a - 35)) > 0.1) s += fill(trailD(at, 0, 1, g.h * 0.035), POWER.shuffle.tint, 0.8); } }
	return s + shuffleRing(t, g, true);
}
const OVER = { crowd: crowdOver, shuffle: shuffleOver }, BEHIND = { crowd: crowdBehind, shuffle: shuffleBehind };
const live = (kind, t) => t >= 0 && t <= HIT_DUR[kind];
export const hitFx = (kind, t, o) => (OVER[kind] ? (live(kind, t) ? OVER[kind](t, geo(o)) : "") : Hit.hitFx(kind, t, o));
export const behindFx = (kind, t, o) => (BEHIND[kind] ? (live(kind, t) ? BEHIND[kind](t, geo(o)) : "") : Hit.behindFx(kind, t, o));

/* ---------- warning: the shared ring and badge, with symbols or cards pulled in ---------- */
export function warnFx(kind, t, o = {}) {
	let s = Hit.warnFx(kind, t, o); if (!OVER[kind] || !s) return s;
	const { x, h, cy } = geo(o), r = rng(kind.length * 5 + 2);
	for (let i = 0; i < 9; i++) {
		const th = r() * 360, far = 0.95 + r() * 0.2, st = i / 9 * 0.62, u = seg(t, st, st + 0.34); if (u <= 0 || u >= 1) continue;
		const rr = lerp(far, 0.44, E.in(u)) * h, a = rad(th + 90 * u), px = x + Math.cos(a) * rr * 0.95, py = cy + Math.sin(a) * rr * 0.8, k = Math.min(1, u * 5) * (1 - 0.65 * E.in(u));
		s += kind === "crowd" ? sym(HEAP[i % 8][0], px, py, Math.max(1, h * 0.19 * k), n(u * 160)) : card(px, py, h * 0.11 * k, u * 260, Math.cos(u * 9 + i), i);
	}
	return s;
}
export const warnBehindFx = Hit.warnBehindFx;
export default { hitFx, behindFx, warnFx, warnBehindFx, cutin, dur, HIT_KINDS, HIT_CLIP, HIT_DUR, WARN_DUR, CUTIN_KINDS };
