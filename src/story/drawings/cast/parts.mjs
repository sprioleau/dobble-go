/* Shared kit for the whole cast: path helpers, limbs, gloves, shoes, skates, eyes, brows, mouth, small effects.
   Everything is drawn in final coordinates (no svg transforms), so every line is exactly OUT or IN wide whatever the size or turn.
   Every function returns the SAME elements for any input (things are hidden with opacity), so rigs stay exportable.
   Others may ADD to this file; do not change what exists.

   How a rig uses it (see rigs/slice.mjs and rigs/dizzy.mjs, the two model sheets):
     import * as K from "../parts.mjs";
     const arm = K.limb(shoulderX, shoulderY, p.aLx, p.aLy, { len: 80, side: p.aLs, color: BODY });   // draw arm.svg BEHIND the body
     const hand = K.glove(p.aLx, p.aLy, { r: arm.angle + p.hLr, flip: -1, hand: p.hL });              // draw gloves LAST, over the body
     const ankle = K.shoeAnkle(p.fLx, p.fLy, { r: p.fLr, flip: -1 });                                  // end the leg here, then K.shoe(same)
     K.eye(x, y, { lid: p.lidL, low: p.low, px: p.px, py: p.py, skin: LID_COLOUR, bare: 1 }) + K.brow(...) + K.mouth(x, y, { w: p.mw, open: p.mo, curve: p.mc, skew: p.ms })
     K.through(px, py, bodyJoint)(hipX, hipY)   // where a hip is after the body joint moved, so legs stay pinned to planted feet
   Layer order that keeps one clean contour: shadow, loose parts behind, legs, shoes, arms, body, face, gloves, effects. */
import { INK, OUT, IN, C, n, shape, line } from "./ink.mjs";

const rad = (d) => d * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const WHITE = "#ffffff", MOUTH = "#4a1430", TONGUE = "#ff7d6b";

/* ---------- path helpers ---------- */
/** local -> final point. s scale, r turn (deg), fx / fy = -1 mirror the drawing before it is turned. */
export function place({ x = 0, y = 0, r = 0, s = 1, fx = 1, fy = 1 } = {}) {
	const c = Math.cos(rad(r)), si = Math.sin(rad(r));
	return (px, py) => { px *= s * fx; py *= s * fy; return [x + px * c - py * si, y + px * si + py * c]; };
}
/** Move every point of a path (absolute M L C Q Z only, no arcs) through fn(x, y) -> [x, y]. */
export const tp = (fn, d) => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, a, b) => { const [x, y] = fn(+a, +b); return `${n(x)} ${n(y)}`; });
const P = (x, y) => `${n(x)} ${n(y)}`;
/** An oval made of four curves (safe to morph and to pass through tp). */
export function ell(cx, cy, rx, ry = rx, rot = 0) {
	const k = 0.5523, f = place({ x: cx, y: cy, r: rot }), q = (x, y) => P(...f(x, y));
	return `M${q(-rx, 0)}C${q(-rx, -ry * k)} ${q(-rx * k, -ry)} ${q(0, -ry)}C${q(rx * k, -ry)} ${q(rx, -ry * k)} ${q(rx, 0)}C${q(rx, ry * k)} ${q(rx * k, ry)} ${q(0, ry)}C${q(-rx * k, ry)} ${q(-rx, ry * k)} ${q(-rx, 0)}Z`;
}
/** A smooth closed shape through points [[x, y], ...]. */
export function blob(pts, tension = 1) {
	const N = pts.length; let d = `M${P(...pts[0])}`;
	for (let i = 0; i < N; i++) {
		const a = pts[(i - 1 + N) % N], b = pts[i], c = pts[(i + 1) % N], e = pts[(i + 2) % N];
		d += `C${P(b[0] + (c[0] - a[0]) / 6 * tension, b[1] + (c[1] - a[1]) / 6 * tension)} ${P(c[0] - (e[0] - b[0]) / 6 * tension, c[1] - (e[1] - b[1]) / 6 * tension)} ${P(...c)}`;
	}
	return d + "Z";
}
/** A smooth open line through points. */
export function curve(pts) {
	const N = pts.length; let d = `M${P(...pts[0])}`;
	for (let i = 0; i < N - 1; i++) {
		const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(N - 1, i + 2)];
		d += `C${P(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${P(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${P(...c)}`;
	}
	return d;
}
/** Where a point of the body ends up after joint(px, py, {x, y, r, sx, sy}) from ink.mjs: use it to pin legs to a moving body. */
export function through(px, py, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }) {
	const c = Math.cos(rad(r)), s = Math.sin(rad(r));
	return (qx, qy) => { const dx = (qx - px) * sx, dy = (qy - py) * sy; return [px + x + dx * c - dy * s, py + y + dx * s + dy * c]; };
}

/* ---------- limbs ---------- */
/** An arm or leg of a fixed length from a to b: it bends by itself when the ends come closer (side = which way the elbow goes, -1..1),
    and stretches straight if pulled further. Returns { svg, angle } where angle is the direction at b (deg), for the hand.
    Draw it BEHIND the body or under a glove / shoe so that its round ends are covered. */
export function limb(ax, ay, bx, by, { len = 70, side = 1, width = 11, color = C.orange, min = 0.08, op = 1, end } = {}) {
	const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
	const h = side * Math.max(min * len, Math.sqrt(3 * Math.max(0, len * len - l * l)) / 4);
	const cx = (ax + bx) / 2 - dy / l * h * 2, cy = (ay + by) / 2 + dx / l * h * 2;
	/* end (deg): the direction the limb must travel as it enters the glove or shoe, so that it goes in through the opening, never through the side */
	const e = rad(end ?? 0), eh = clamp(Math.hypot(cx - bx, cy - by) * 0.67, len * 0.24, len * 0.46);
	const d = end === undefined ? `M${P(ax, ay)}Q${P(cx, cy)} ${P(bx, by)}` : `M${P(ax, ay)}C${P(ax + (cx - ax) * 0.62, ay + (cy - ay) * 0.62)} ${P(bx - eh * Math.cos(e), by - eh * Math.sin(e))} ${P(bx, by)}`;
	const out = (d) => `<g opacity="${n(op)}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(width + OUT)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width - OUT)}" stroke-linecap="round"/></g>`;
	const ang0 = Math.atan2(by - cy, bx - cx) * 180 / Math.PI, to = (r) => limb(ax, ay, bx, by, { len, side, width, color, min, op, end: ang0 + clamp(((r - ang0 + 180) % 360 + 360) % 360 - 180, -78, 78) }).svg; // the same limb, but running straight into a glove or shoe turned to r
	return { svg: out(d), to, angle: Math.atan2(by - cy, bx - cx) * 180 / Math.PI, elbow: [(ax + 2 * cx + bx) / 4, (ay + 2 * cy + by) / 4] };
}

/* ---------- gloves ---------- */
/** Hand shapes. A rig keeps the shape as a number; change it with the "hold" ease so that it pops (a blend between neighbours also works). */
export const HAND = { open: 0, fist: 1, point: 2, flat: 3, splay: 4, thumb: 5 };
const HANDS = [ // three fingers and a thumb as [angle, length], k = knuckle lines
	{ f: [[-22, 13], [1, 15.5], [24, 12.5]], t: [-76, 11.5], k: 0 },
	{ f: [[150, 6], [180, 4], [-150, 6]], t: [24, 7], k: 1 },
	{ f: [[-9, 22], [180, 4], [-150, 6]], t: [-40, 8], k: 0.6 },
	{ f: [[-9, 16.5], [0, 18.5], [9, 16]], t: [-34, 10.5], k: 0 },
	{ f: [[-42, 17], [-3, 19.5], [36, 16]], t: [-100, 14], k: 0 },
	{ f: [[150, 6], [180, 4], [-150, 6]], t: [-94, 17.5], k: 1 },
];
/** A cartoon glove. (x, y) is the wrist, r the direction the fingers point (deg), flip = -1 puts the thumb on the other side.
    As a rule the thumb points up or towards the body: on screen, a hand on the left uses flip -1, on the right flip 1. */
export function glove(x, y, { r = 0, s = 1, flip = 1, hand = 0, color = WHITE, op = 1 } = {}) {
	const h = clamp(hand, 0, HANDS.length - 1), i = Math.min(HANDS.length - 2, Math.floor(h)), t = h - i, A = HANDS[i], B = HANDS[i + 1];
	const f = place({ x, y, r, s, fy: flip }), fw = 10.5 * s;
	const bases = [[25, -8.5], [28.5, 0], [25, 8.5], [14, -8.5]];
	const fingers = [...A.f.map((v, k) => [lerp(v[0], B.f[k][0], t), lerp(v[1], B.f[k][1], t)]), [lerp(A.t[0], B.t[0], t), lerp(A.t[1], B.t[1], t)]];
	const d = fingers.map(([a, l], k) => { const [bx, by] = bases[k]; return `M${P(...f(bx, by))}L${P(...f(bx + l * Math.cos(rad(a)), by + l * Math.sin(rad(a))))}`; }).join("");
	const palm = tp(f, ell(17, 0, 14.5, 13.5)), palmIn = tp(f, ell(17, 0, 14.5 - OUT / 2 / s, 13.5 - OUT / 2 / s));
	const knuckles = `M${P(...f(22.5, -5))}Q${P(...f(24.5, -4.2))} ${P(...f(26.5, -4.6))}M${P(...f(22.5, 5))}Q${P(...f(24.5, 4.2))} ${P(...f(26.5, 4.6))}`; // well inside the palm: nothing may poke through the contour
	const cuff = tp(f, "M-3 -13.5L1 -13.5C6 -13.5 6.5 -9 6.5 -6L6.5 6C6.5 9 6 13.5 1 13.5L-3 13.5C-8 13.5 -8.5 9 -8.5 6L-8.5 -6C-8.5 -9 -8 -13.5 -3 -13.5Z");
	return `<g opacity="${n(op)}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(fw + OUT)}" stroke-linecap="round"/><path d="${palm}" fill="${INK}" stroke="${INK}" stroke-width="${OUT}"/>`
		+ `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(fw - OUT)}" stroke-linecap="round"/><path d="${palmIn}" fill="${color}"/>`
		+ `<path d="${knuckles}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round" opacity="${n(lerp(A.k, B.k, t))}"/>`
		+ shape(cuff, color) + `</g>`;
}

/* ---------- feet ---------- */
/** A chunky sneaker. (x, y) is the ground under the ankle, the toe points right (flip = -1: left), r turns it around that point.
    shoeAnkle(same options) is where the leg must end. */
const footPlace = (x, y, { r = 0, s = 1, flip = 1 } = {}) => place({ x, y, r, s, fx: flip });
export const shoeAnkle = (x, y, o = {}) => footPlace(x, y, o)(-2, -27);
export function shoe(x, y, o = {}) {
	const { color = C.blue, dark = "#1f5fe0", sole = WHITE } = o, f = footPlace(x, y, o);
	const upper = tp(f, "M-16 -5C-18 -17 -18 -33 -9 -35L4 -35C8 -35 9 -30 13 -27C19 -22 27 -27 36 -25C47 -22 51 -13 50 -5Z");
	const inside = `<path d="${tp(f, "M-22 -14C0 -9 24 -9 34 -14L34 2L-22 2Z")}" fill="${dark}"/><path d="${tp(f, "M30 -32C26 -22 27 -12 31 -2L60 -2L60 -32Z")}" fill="${sole}" stroke="${INK}" stroke-width="${IN}"/>`
		+ `<path d="${tp(f, "M7 -29L14 -23M13 -25L20 -19")}" fill="none" stroke="${sole}" stroke-width="${IN}" stroke-linecap="round"/>`;
	const bar = tp(f, "M-16 -10.5L47 -10.5C54 -10.5 54 0 47 0L-16 0C-23 0 -23 -10.5 -16 -10.5Z");
	return shape(upper, color, { inside }) + shape(bar, sole);
}
/** A roller skate with a leg warmer. Same origin rules as shoe(). roll turns the wheels (deg). */
/** Direction (deg) in which a leg enters a shoe or skate turned by r: down through the opening. Pass it to limb as end. */
export const intoShoe = (o = {}) => 90 + (o.r ?? 0);
export const skateAnkle = (x, y, o = {}) => footPlace(x, y, o)(0, -66);
export function skate(x, y, o = {}) {
	const { boot = WHITE, trim = C.pink, wheel = C.yellow, wheelDark = "#e0b400", warmer = C.lilac, warmerDark = "#a986f0", stop = C.red, roll = 0 } = o, f = footPlace(x, y, o);
	const wheelAt = (wx) => { const [cx, cy] = f(wx, -8.5), a = rad(roll + wx * 9); return shape(tp(f, ell(wx, -8.5, 8.5, 8.5)), wheel) + `<path d="${ell(cx, cy, 2.6, 2.6)}" fill="${INK}"/>` + line(`M${P(cx + 3 * Math.cos(a), cy + 3 * Math.sin(a))}L${P(cx + 5.6 * Math.cos(a), cy + 5.6 * Math.sin(a))}`, IN, wheelDark); };
	const bootD = tp(f, "M-15 -19L-15 -50C-15 -56 -11 -58 -6 -58L8 -58C9 -48 14 -41 23 -38C34 -35 40 -29 40 -19Z");
	const inside = `<path d="${tp(f, "M-20 -27C0 -23 25 -23 45 -27L45 -15L-20 -15Z")}" fill="${trim}"/>` + `<path d="${tp(f, "M9 -50L16 -46M12 -44L20 -40")}" fill="none" stroke="${trim}" stroke-width="${IN}" stroke-linecap="round"/>`;
	const warm = tp(f, "M-17 -51C-22 -56 -20 -62 -15 -63.5C-20 -68 -16 -75 -9 -74.5L9 -74.5C16 -75 20 -68 15 -63.5C20 -62 22 -56 17 -51C10 -48 -10 -48 -17 -51Z");
	const warmIn = `<path d="${tp(f, "M0 -80L30 -80L30 -40L8 -40Z")}" fill="${warmerDark}"/>`;
	return shape(tp(f, ell(39, -15, 5.5, 4.8)), stop) + shape(tp(f, "M-15 -20L37 -20L33 -13.5L-11 -13.5Z"), C.sky) + wheelAt(-8) + wheelAt(26)
		+ shape(bootD, boot, { inside }) + shape(warm, warmer, { inside: warmIn }) + line(tp(f, "M-14.5 -63.5C-6 -61 6 -61 14.5 -63.5"));
}

/* ---------- face ---------- */
/** One eye. rx, ry size; lid 0 open .. 1 shut (top lid); low 0 .. 1 (bottom lid pushed up by a cheek, for smiles and squints);
    px, py -1..1 where the pupil looks; pr pupil size; skin = lid colour; lash 0..1 (side: -1 left corner, 1 right corner);
    dizzy swaps the pupil for a swirl (pops at 0.5, no fade), spin turns the swirl (deg); op hides the whole eye.
    To change what an eye shows, shut the lid, change it, open: nothing here fades the white.
    bare = 1: when the lids meet, the white and its outline go and only the lash line stays (a clean closed eye: use it when the lid has the skin colour;
    leave 0 when the lid is make-up that should show). */
export function eye(cx, cy, { rx = 20, ry = 26, r = 0, lid = 0, low = 0, px = 0, py = 0, pr = 0.5, skin = C.orange, lash = 0, side = 1, dizzy = 0, spin = 0, op = 1, bare = 0 } = {}) {
	const f = place({ x: cx, y: cy, r }), d = ell(cx, cy, rx, ry, r);
	const prx = pr * rx, pry = pr * Math.min(ry, rx * 1.35) * 0.98, ux = clamp(px, -1, 1) * Math.max(0, rx - prx - 2.5), uy = clamp(py, -1, 1) * Math.max(0, ry - pry - 2.5);
	const dz = dizzy >= 0.5 ? 1 : 0; // states pop, they never cross-fade: a half-faded eye is a ghost
	const pupil = `<g opacity="${1 - dz}"><path d="${tp(f, ell(ux, uy, prx, pry))}" fill="${INK}"/><path d="${tp(f, ell(ux - prx * 0.32, uy - pry * 0.38, prx * 0.3, prx * 0.3))}" fill="${WHITE}"/></g>`;
	let sw = ""; const N = 40, m = Math.min(rx, ry) * 0.8;
	for (let i = 0; i <= N; i++) { const a = rad(spin + i / N * 900), q = i / N * m; sw += (i ? "L" : "M") + P(...f(q * Math.cos(a) * rx / Math.min(rx, ry), q * Math.sin(a) * ry / Math.min(rx, ry) * 0.92)); }
	const swirl = `<path d="${sw}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round" stroke-linejoin="round" opacity="${dz}"/>`;
	const u = clamp(lid), lw = Math.max(clamp(low), clamp((u - 0.7) / 0.3) * 0.36), lineW = n(IN + (OUT - IN) * clamp((Math.max(u, low * 1.4) - 0.55) / 0.3));
	const yl = -ry - 1 + (2 * ry + 1) * u * (1 - 0.36 * u * u), sag = ry * (0.3 * Math.sin(Math.PI * u) + 0.2 * u * u);
	const lidEdge = `M${P(...f(-rx - 3, yl))}Q${P(...f(0, yl + sag * 2))} ${P(...f(rx + 3, yl))}`;
	const yb = ry + 1 - (2 * ry + 1) * lw, bulge = ry * 0.5 * clamp(lw * 3);
	const lowEdge = `M${P(...f(-rx - 3, yb + bulge * 0.4))}Q${P(...f(0, yb - bulge * 1.2))} ${P(...f(rx + 3, yb + bulge * 0.4))}`;
	const top = `<path d="${lidEdge}L${P(...f(rx + 3, -ry - 6))}L${P(...f(-rx - 3, -ry - 6))}Z" fill="${skin}"/>`;
	const bottom = `<path d="${lowEdge}L${P(...f(rx + 3, ry + 6))}L${P(...f(-rx - 3, ry + 6))}Z" fill="${skin}"/>`;
	const edges = `<path d="${lidEdge}" fill="none" stroke="${INK}" stroke-width="${lineW}" opacity="${n(clamp(u * 12) * (1 - clamp((low - 0.3) * 8)))}"/><path d="${lowEdge}" fill="none" stroke="${INK}" stroke-width="${lineW}" opacity="${n(clamp(low * 12))}"/>`;
	let la = "";
	for (const [a, l] of [[-22, 9], [-44, 10.5], [-66, 8.5]]) { const an = rad(side > 0 ? a : 180 - a), ex = rx * Math.cos(an), ey = ry * Math.sin(an), k = l / Math.hypot(ex, ey), bendx = side * 2.5; la += `M${P(...f(ex * 0.97, ey * 0.97))}Q${P(...f(ex * (1 + k * 0.5) , ey * (1 + k * 0.5) + 2))} ${P(...f(ex * (1 + k) + bendx, ey * (1 + k) - 1.5))}`; }
	const shut = bare && (yb - yl) / ry < 0.42 ? 1 : 0; // the white goes in ONE frame, once the lids have met
	return `<g opacity="${n(op)}"><g opacity="${n(1 - shut)}">` + shape(d, WHITE, { inside: pupil + swirl + bottom + top }) + `</g>` + shape(d, "none", { inside: edges, line: 0 }) + `<path d="${la}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round" opacity="${n(lash)}"/></g>`;
}
/** A brow: a tapered ink stroke. w length, r tilt (deg), arch height, thick. */
export function brow(cx, cy, { w = 26, r = 0, arch = 4, thick = 5.5, color = INK, op = 1 } = {}) {
	const f = place({ x: cx, y: cy, r });
	const d = `M${P(...f(-w / 2, 0))}Q${P(...f(0, -2 * arch - thick))} ${P(...f(w / 2, 0))}Q${P(...f(0, -2 * arch + thick))} ${P(...f(-w / 2, 0))}Z`;
	return `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(op)}"/>`;
}
/** One mouth that morphs. w width; open 0..1 (how far the jaw drops); curve -1 frown .. 1 smile; skew lifts the right corner (smirk; negative: left);
    teeth 0..1 shows a top row; r tilt. Closed it is a single line. */
export function mouth(cx, cy, { w = 40, open = 0, curve = 0.6, r = 0, skew = 0, teeth = 0, tongue = 1, drop = 30, op = 1 } = {}) {
	const f = place({ x: cx, y: cy, r }), o = clamp(open, 0, 1.4) * drop, s = curve * w * 0.3;
	const L = [-w / 2, skew * 3.5 - s * 0.5], R = [w / 2, -skew * 6 - s * 0.5];
	const top = (s * 0.5 - o * 0.12 - s * 0.5 * clamp(open * 2.5)) / 0.75, bot = (s * 0.5 + o) / 0.75, k = 0.26 + 0.22 * clamp(o / w * 1.6);
	const d = `M${P(...f(...L))}C${P(...f(-w * 0.2, top))} ${P(...f(w * 0.2, top))} ${P(...f(...R))}C${P(...f(w * k, bot))} ${P(...f(-w * k, bot))} ${P(...f(...L))}Z`;
	const inside = `<path d="${tp(f, ell(w * 0.04, s * 0.5 + o * 1.02, w * 0.34, o * 0.42))}" fill="${TONGUE}" opacity="${n(tongue)}"/>`
		+ `<path d="M${P(...f(-w, -20))}L${P(...f(w, -20))}L${P(...f(w, top * 0.75 + o * 0.24))}Q${P(...f(0, top * 0.75 + o * 0.3 + s * 0.25))} ${P(...f(-w, top * 0.75 + o * 0.24))}Z" fill="${WHITE}" opacity="${n(teeth)}"/>`;
	return `<g opacity="${n(op)}">` + shape(d, MOUTH, { inside, extra: `stroke-linecap="round"` }) + `</g>`;
}
/** A soft cheek. No line. */
export const cheek = (cx, cy, { rx = 11, ry = 7, color = "#ff8f6b", op = 0.55, r = 0 } = {}) => `<path d="${ell(cx, cy, rx, ry, r)}" fill="${color}" opacity="${n(op)}"/>`;

/* ---------- effects (all hidden at op 0) ---------- */
const starD = (cx, cy, R, rot = 0, inner = 0.48) => { let d = ""; for (let i = 0; i < 10; i++) { const a = rad(rot - 90 + i * 36), q = i % 2 ? R * inner : R; d += (i ? "L" : "M") + P(cx + q * Math.cos(a), cy + q * Math.sin(a)); } return d + "Z"; };
export const star = (cx, cy, R = 8, { rot = 0, color = C.yellow, op = 1 } = {}) => `<path d="${starD(cx, cy, R, rot)}" fill="${color}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(op)}"/>`;
/** Stars circling a head. phase in degrees moves them round. */
export function orbit(cx, cy, { op = 0, phase = 0, rx = 62, ry = 15, count = 3, color = C.yellow } = {}) {
	let s = ""; for (let i = 0; i < count; i++) { const a = rad(phase + i * 360 / count); s += star(cx + rx * Math.sin(a), cy + ry * Math.cos(a), 10.5 + 3 * Math.cos(a), { rot: phase * 0.7 + i * 30, color }); }
	return `<g opacity="${n(op)}">${s}</g>`;
}
/** Sleepy Zs drifting up from (x, y). t 0..1 is the drift. */
export function zzz(x, y, { op = 0, t = 0, dir = 1, color = INK } = {}) {
	let s = ""; for (let i = 0; i < 3; i++) { const k = 5 + i * 3, zx = x + dir * (i * 15 + 4 * Math.sin((t * 2 + i) * 2)) , zy = y - i * 19 - t * 14; s += `M${P(zx - k, zy - k)}L${P(zx + k, zy - k)}L${P(zx - k, zy + k)}L${P(zx + k, zy + k)}`; }
	return `<path d="${s}" fill="none" stroke="${color}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round" opacity="${n(op)}"/>`;
}
/** Little lightning bolts around a centre. phase (deg) moves them. */
export function sparks(cx, cy, { op = 0, phase = 0, r = 130, ry = r, count = 5, color = C.yellow } = {}) {
	let s = ""; for (let i = 0; i < count; i++) { const a = phase + i * 360 / count + (i % 2) * 14, f = place({ x: cx + r * Math.cos(rad(a)), y: cy + ry * Math.sin(rad(a)), r: a + 90 + (i % 2 ? 25 : -20), s: 1 + (i % 3) * 0.18 }); s += tp(f, "M3 -13L-6 1L-0.5 1L-3 13L6 -2L0.5 -2Z"); }
	return `<path d="${s}" fill="${color}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(op)}"/>`;
}
/** A speed crescent around (cx, cy) from angle a0 (thin tail) to a1 (fat head), in degrees. No line: it is air, not a thing. */
export function swoosh(cx, cy, { r = 120, ry = r, a0 = 180, a1 = 320, width = 22, op = 0, color = WHITE } = {}) {
	const N = 16, out = [], inn = [];
	for (let i = 0; i <= N; i++) { const t = i / N, a = rad(lerp(a0, a1, t)), wd = width * Math.sin(Math.PI * Math.pow(t, 1.8) * 0.5 + 0.0001) * (1 - Math.pow(t, 9)); out.push(P(cx + r * Math.cos(a), cy + ry * Math.sin(a))); inn.push(P(cx + (r - wd) * Math.cos(a), cy + (ry - wd) * Math.sin(a))); }
	return `<path d="M${out.join("L")}L${inn.reverse().join("L")}Z" fill="${color}" opacity="${n(op)}"/>`;
}
/** A question mark. */
export function qmark(x, y, { op = 0, s = 1, r = 0, color = INK } = {}) {
	const f = place({ x, y, r, s });
	return `<path d="${tp(f, "M-7 -9C-7 -19 7 -19 7 -9C7 -2 0 -3 0 4")}M${P(...f(0, 11))}L${P(...f(0.01, 11.01))}" fill="none" stroke="${color}" stroke-width="${OUT * 1.0}" stroke-linecap="round" opacity="${n(op)}"/>`;
}
/** A soft ground shadow. Keep it outside the body joint so it stays on the floor. lift = how high the character is. */
export const shadow = (cx, cy, { rx = 70, lift = 0, op = 0.16 } = {}) => { const k = clamp(1 - lift / 260, 0.45, 1.15); return `<path d="${ell(cx, cy, rx * k, 7 * k)}" fill="${INK}" opacity="${n(op * k)}"/>`; };

/** A four-point glint: the "something is charging" tell on a hand or a prop. t 0..1 grows it, rot turns it. No line: it is light. */
export function glint(x, y, { t = 0, R = 22, rot = 0, color = WHITE, op = 1 } = {}) {
	const q = R * clamp(t, 0, 1.3), f = place({ x, y, r: rot });
	let d = ""; for (let i = 0; i < 8; i++) { const a = rad(i * 45), r = i % 2 ? q * 0.2 : (i % 4 ? q * 0.62 : q); d += (i ? "L" : "M") + P(...f(r * Math.cos(a), r * Math.sin(a))); }
	return `<path d="${d}Z" fill="${color}" opacity="${n(t > 0.02 ? op : 0)}"/>`;
}
