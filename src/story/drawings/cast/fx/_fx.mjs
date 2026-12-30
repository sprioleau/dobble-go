/* Shared helpers for effects (fx/) and the power-up scenes. Everything is drawn in screen pixels: lines are LW (2.2) or LI (1.5)
   and never sit inside a scaled group for longer than a pop, so effects keep the same line as the maps and the cast. */
import { gsap } from "gsap";
import { ATTACKS } from "../../../kit";
import { INK, WORLDS, HERO, BOSSES, mix, rng, n, bdg, sym } from "../maps/_lib.mjs";
export { INK, WORLDS, mix, rng, n, bdg, sym };
export const LW = 2.2, LI = 1.5, CREAM = "#f4f2eb", YELLOW = "#f9d744", GLOW = "#fff3a6", WHITE = "#ffffff";
export const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 before a, 1 after b. */
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/* Eases are GSAP's own, the same set the rigs use (motion.mjs). */
const gs = (name) => { const f = gsap.parseEase(name); return (t) => f(clamp(t)); };
export const E = { in: gs("power2.in"), out: gs("power2.out"), inOut: gs("power2.inOut"), sine: gs("sine.inOut"), backOut: gs("back.out(1.70158)"), backIn: gs("back.in(1.70158)"), elastic: gs("elastic.out(1,0.3)"), soft: gs("power1.inOut") };
/** A paused GSAP timeline over a plain object of numbers: timeline(start, (tl, o) => tl.to(o, {...}, at)) returns at(time) -> the numbers then.
    Pure: the same time always gives the same numbers (the timeline is only ever seeked, never played). */
export function timeline(start, build) {
	const o = { ...start }, tl = gsap.timeline({ paused: true, defaults: { ease: "none", overwrite: false } });
	build(tl, o); tl.progress(1, true).progress(0, true);
	return (t) => { tl.time(clamp(t, 0, tl.duration()), true); return { ...o }; };
}
/** Piecewise track: [[time, value, ease?], ...], the ease says how to arrive. */
export function track(keys, t) {
	if (t <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) { const [t1, v1, e = "sine"] = keys[i], [t0, v0] = keys[i - 1]; if (t <= t1) return e === "hold" ? v0 : v0 + (v1 - v0) * E[e]((t - t0) / (t1 - t0 || 1)); }
	return keys[keys.length - 1][1];
}

/** Who owns which power. world: colours for bands and stages. tint: the badge colour, used for the effect itself. */
const SKY = { id: "slice", name: "Slice", base: "#6aa9ee", lite: "#a8cdf6", dark: "#3f7fd0", pale: "#dcecfc", deep: "#1f4f9a" };
export const POWER = {
	clear: { kind: "clear", badge: "clear", name: "Clear out", rig: HERO, flip: 1, world: SKY, tint: CREAM, lite: WHITE, deep: "#b9b5a4" },
	match: { kind: "match", badge: "clear", name: "Match", rig: HERO, flip: 1, world: SKY, tint: YELLOW, lite: GLOW, deep: "#e0a800" },
	spin: { kind: "spin", badge: "spin", rig: BOSSES[0], flip: -1, world: WORLDS[0], tint: ATTACKS.spin.tint, lite: "#ffb08a", deep: "#c2461a" },
	blink: { kind: "blink", badge: "blink", rig: BOSSES[1], flip: -1, world: WORLDS[1], tint: ATTACKS.blink.tint, lite: "#e6f2ff", deep: "#5b93dc" },
	swap: { kind: "swap", badge: "swap", rig: BOSSES[2], flip: -1, world: WORLDS[2], tint: ATTACKS.swap.tint, lite: "#eadcff", deep: "#8a5be0" },
	spotlight: { kind: "spotlight", badge: "spotlight", rig: BOSSES[3], flip: -1, world: WORLDS[3], tint: GLOW, lite: WHITE, deep: "#e3c64a" },
	jitter: { kind: "jitter", badge: "jitter", rig: BOSSES[4], flip: -1, world: WORLDS[4], tint: ATTACKS.jitter.tint, lite: GLOW, deep: "#e0a800" },
};
POWER.swap.cut = { dy: -62, dx: 14, h: 250 }; POWER.blink.cut = { dy: -66, h: 236 }; POWER.spin.cut = { t0: 0.58, dx: -8 }; POWER.spotlight.cut = { dy: -34, dx: 6, h: 240, extra: { beamL: 16 } }; POWER.clear.cut = { dx: -44, dy: -22, h: 250, pillAt: 0.36 }; // the name waits until Slice's fist has passed // the twins are two small bodies under tall stems: lift them so that the faces sit in the band
for (const k of ["spin", "blink", "swap", "spotlight", "jitter"]) POWER[k].name = ATTACKS[k].name;

/** The power badge with the cast's line: its own art is drawn at 4.5 of 100 units, which is 4px and more at hero sizes.
    This keeps the contour at 2.4px and the icon at no more than 3px on screen at any size (small badges are left as they are). */
export function badge(kind, x, y, size) {
	const out = Math.min(4.5, 240 / size), icon = Math.min(4.6, 300 / (size * 1.125));
	return bdg(kind, x, y, size).replace('stroke-width="4.5"', `stroke-width="${n(out)}"`).replace('stroke-width="4.6"', `stroke-width="${n(icon)}"`);
}
/* ---------- shapes ---------- */
export const P = (pts, close = true) => pts.map((p, i) => `${i ? "L" : "M"}${n(p[0])} ${n(p[1])}`).join("") + (close ? "z" : "");
export const circle = (cx, cy, r) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`;
export const ellipse = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;
/** Star or burst: `points` tips at R, valleys at r. */
export function starD(cx, cy, R, r, points = 5, rot = -90, wob) {
	const pts = []; for (let i = 0; i < points * 2; i++) { const a = rad(rot + i * 180 / points), k = (i % 2 ? r : R) * (wob ? wob(i) : 1); pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); }
	return P(pts);
}
/** Four-point glint. */
export const glintD = (x, y, r) => `M${n(x)} ${n(y - r)}Q${n(x + r * 0.16)} ${n(y - r * 0.16)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.16)} ${n(y + r * 0.16)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.16)} ${n(y + r * 0.16)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.16)} ${n(y - r * 0.16)} ${n(x)} ${n(y - r)}z`;
export const fill = (d, color, op = 1, extra = "") => (op <= 0.004 ? "" : `<path d="${d}" fill="${color}"${op < 1 ? ` opacity="${n(op)}"` : ""} ${extra}/>`);
export const stroke = (d, color = INK, width = LW, op = 1, extra = "") => (op <= 0.004 ? "" : `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${n(op)}"` : ""} ${extra}/>`);
/** Filled shape with the ink contour. */
export const inked = (d, color, { width = LW, op = 1, ink = INK } = {}) => (op <= 0.004 ? "" : `<path d="${d}" fill="${color}" stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${op < 1 ? ` opacity="${n(op)}"` : ""}/>`);
/** A coloured line with an ink contour on both sides (bolts, ring fills). */
export const piped = (d, color, width = 3.4, op = 1) => (op <= 0.004 ? "" : `<g${op < 1 ? ` opacity="${n(op)}"` : ""}>${stroke(d, INK, width + LW * 2)}${stroke(d, color, width)}</g>`);
export const group = (body, { x = 0, y = 0, r = 0, sx = 1, sy = sx, op = 1 } = {}) => (op <= 0.004 || !body ? "" : `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${+sx.toFixed(4)} ${+sy.toFixed(4)})"${op < 1 ? ` opacity="${n(op)}"` : ""}>${body}</g>`);
/** Scale and turn something around a point on screen. */
export const about = (body, cx, cy, { r = 0, sx = 1, sy = sx, dx = 0, dy = 0, op = 1 } = {}) => (op <= 0.004 || !body ? "" : `<g transform="translate(${n(cx + dx)} ${n(cy + dy)}) rotate(${n(r)}) scale(${+sx.toFixed(4)} ${+sy.toFixed(4)}) translate(${n(-cx)} ${n(-cy)})"${op < 1 ? ` opacity="${n(op)}"` : ""}>${body}</g>`);

/** A soft cloud: circles [[x, y, r], ...] joined under one contour, shade on the lower right. */
export function cloud(cx, cy, s, { light = WHITE, shade = "#cfe2fb", op = 1, lumps } = {}) {
	if (s <= 0.02 || op <= 0.004) return "";
	const L = (lumps ?? [[-0.95, 0.12, 0.5], [-0.38, -0.26, 0.66], [0.34, -0.2, 0.6], [0.95, 0.14, 0.46], [0, 0.22, 0.56]]).map(([x, y, r]) => [cx + x * s, cy + y * s, r * s]);
	const k = Math.max(1.2, s * 0.09);
	return `<g${op < 1 ? ` opacity="${n(op)}"` : ""}>${L.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + LW)}" fill="${INK}"/>`).join("")}${L.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${shade}"/>`).join("")}${L.map(([x, y, r]) => `<circle cx="${n(x - k)}" cy="${n(y - k * 1.3)}" r="${n(Math.max(0.1, r - k))}" fill="${light}"/>`).join("")}</g>`;
}
/** Point and tangent on a quadratic curve. */
export function quad(p0, p1, p2, u) {
	const a = 1 - u; return { x: a * a * p0[0] + 2 * a * u * p1[0] + u * u * p2[0], y: a * a * p0[1] + 2 * a * u * p1[1] + u * u * p2[1], tx: 2 * a * (p1[0] - p0[0]) + 2 * u * (p2[0] - p1[0]), ty: 2 * a * (p1[1] - p0[1]) + 2 * u * (p2[1] - p1[1]) };
}
/** A trail along a curve from u0 (thin tail) to u1 (head), optional arrow head. at(u) -> { x, y, tx, ty }. */
export function trailD(at, u0, u1, width, { head = 0, headLen = 0, steps = 14, blunt = 0.15 } = {}) {
	if (u1 - u0 < 0.004 && !head) return "";
	const L = [], R = [];
	for (let i = 0; i <= steps; i++) { const k = i / steps, u = lerp(u0, u1, k), p = at(u), l = Math.hypot(p.tx, p.ty) || 1, w = width / 2 * Math.min(1, lerp(blunt, 1, k ** 0.8)) * (k === 0 ? 0.02 : 1); L.push([p.x - p.ty / l * w, p.y + p.tx / l * w]); R.push([p.x + p.ty / l * w, p.y - p.tx / l * w]); }
	const e = at(u1), l = Math.hypot(e.tx, e.ty) || 1, ux = e.tx / l, uy = e.ty / l;
	const tip = head ? [[e.x - uy * head / 2, e.y + ux * head / 2], [e.x + ux * headLen, e.y + uy * headLen], [e.x + uy * head / 2, e.y - ux * head / 2]] : [[e.x + ux * width * 0.5, e.y + uy * width * 0.5]];
	return P([...L, ...tip, ...R.reverse()]);
}
/** Little mark in the shape of each power, for particles. */
export function glyph(kind, x, y, s, rot = 0, color = YELLOW, op = 1) {
	if (s < 0.6 || op <= 0.004) return "";
	const c = Math.cos(rad(rot)), si = Math.sin(rad(rot)), q = (a, b) => [x + (a * c - b * si) * s, y + (a * si + b * c) * s];
	if (kind === "spin") { const pts = []; for (let i = 0; i <= 8; i++) { const a = rad(rot + i * 26); pts.push([x + Math.cos(a) * s, y + Math.sin(a) * s]); } return piped(P(pts, false), color, Math.max(1.6, s * 0.42), op); }
	if (kind === "blink") return inked(circle(x, y, s * 0.72), color, { width: LI, op });
	if (kind === "swap") return inked(P([q(-1, -0.75), q(1, 0), q(-1, 0.75), q(-0.45, 0)]), color, { width: LI, op });
	if (kind === "jitter") return inked(P([q(0.3, -1.2), q(-0.7, 0.15), q(-0.05, 0.15), q(-0.3, 1.2), q(0.7, -0.2), q(0.05, -0.2)]), color, { width: LI, op });
	if (kind === "match" || kind === "clear") return inked(starD(x, y, s, s * 0.46, 5, rot - 90), color, { width: LI, op });
	return inked(glintD(x, y, s * 1.15), color, { width: LI, op });
}
/** Points on a tilted ellipse, split into the runs that are in front (lower half) or behind. a in degrees, clockwise on screen from the right. */
export function ellRuns(cx, cy, rx, ry, a0, a1, part = "all", { tilt = 0, step = 6, map } = {}) {
	const runs = []; let cur = null; const ct = Math.cos(rad(tilt)), st = Math.sin(rad(tilt)), count = Math.max(1, Math.ceil((a1 - a0) / step));
	for (let i = 0; i <= count; i++) {
		const a = lerp(a0, a1, i / count), ex = Math.cos(rad(a)) * rx, ey = Math.sin(rad(a)) * ry, front = Math.sin(rad(a)) >= 0, ok = part === "all" || (part === "front") === front;
		if (!ok) { cur = null; continue; }
		if (!cur) runs.push(cur = []);
		const p = [cx + ex * ct - ey * st, cy + ex * st + ey * ct, (a - a0) / (a1 - a0 || 1), a]; cur.push(map ? map(p) : p);
	}
	return runs.filter((r) => r.length > 1);
}
/* ---------- text: Kid Games for titles (capitals), Poppins for the rest ---------- */
export const title = (s, x, y, size, color = CREAM, { anchor = "middle", drop = 3, op = 1 } = {}) => (op <= 0.004 ? "" : `<g${op < 1 ? ` opacity="${n(op)}"` : ""} font-family="var(--font-kid-games)" font-size="${size}" text-anchor="${anchor}" letter-spacing="-0.02em">${drop ? `<text x="${n(x)}" y="${n(y + drop)}" fill="${INK}">${s.toUpperCase()}</text>` : ""}<text x="${n(x)}" y="${n(y)}" fill="${color}">${s.toUpperCase()}</text></g>`);
export const words = (s, x, y, size = 15, color = CREAM, { anchor = "middle", bold = false, op = 1 } = {}) => (op <= 0.004 ? "" : `<text x="${n(x)}" y="${n(y)}" font-family="var(--font-poppins)" font-weight="${bold ? 700 : 400}" font-size="${size}" text-anchor="${anchor}" fill="${color}"${op < 1 ? ` opacity="${n(op)}"` : ""}>${s}</text>`);
