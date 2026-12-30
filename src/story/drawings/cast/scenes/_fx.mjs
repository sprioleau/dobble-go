/* Helpers for the cutaway scenes. Everything is a pure function of time. Lines: 2.2 contour, 1.5 inside, like the maps. */
import { pose, frame } from "../engine.mjs";
import { gsap } from "gsap"; import { CustomEase } from "gsap/CustomEase"; import { CustomWiggle } from "gsap/CustomWiggle"; import { CustomBounce } from "gsap/CustomBounce";
gsap.registerPlugin(CustomEase); CustomEase.register?.(gsap); CustomWiggle.register?.(gsap); CustomBounce.register?.(gsap); // no window under node, so register by hand
/* Eases are GSAP's. Short names for the common ones; any GSAP ease string works too ("back.out(2.4)", "elastic.out(1,0.5)"). */
const NAMED = { line: "none", in: "power2.in", out: "power2.out", inOut: "power2.inOut", sine: "sine.inOut", sineOut: "sine.out", sineIn: "sine.in", backOut: "back.out(1.70158)", backIn: "back.in(1.70158)", elastic: "elastic.out(1,0.4)", bounce: "bounce.out", hold: "steps(1)", out4: "power4.out", in4: "power3.in" };
CustomWiggle.create("fxWiggle", { wiggles: 5, type: "easeOut" }); // 0 -> shake that dies away -> 0
CustomWiggle.create("fxWobble", { wiggles: 3, type: "easeInOut" });
CustomBounce.create("fxDrop", { strength: 0.42, squash: 0 }); // a card that lands and bounces twice
const eases = new Map();
export const ez = (name = "sine") => { let f = eases.get(name); if (!f) eases.set(name, f = gsap.parseEase(NAMED[name] ?? name)); return f; };
const EASE = new Proxy({}, { get: (_, k) => ez(k) });
const sample = (track, t) => { if (t <= track[0][0]) return track[0][1]; for (let i = 1; i < track.length; i++) { const [t1, v1, e = "sine"] = track[i], [t0, v0] = track[i - 1]; if (t <= t1) return v0 + (v1 - v0) * ez(e)((t - t0) / (t1 - t0 || 1)); } return track[track.length - 1][1]; };
/** A shake that dies away after t0 (GSAP CustomWiggle): -1..1. */
export const wiggle = (t, t0, d = 0.4, name = "fxWiggle") => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : ez(name)(u); };
import { actor } from "../stage.mjs";
import * as L from "../maps/_lib.mjs";
export { L };
export const INK = L.INK, O = L.OUT, I = L.IN, n = L.n;
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before a, 1 after b, eased in between. */
export const seg = (t, a, b, ease = "sine") => EASE[ease](cl((t - a) / (b - a || 1)));
/** A track [[time, value, ease into it], ...] sampled at t. */
export const tr = (t, keys) => sample(keys, t);
/** A bump: 0 -> 1 -> 0 between a and b (peak at mid). */
export const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
/** A pop for graphics: 0 -> overshoot -> 1 from t0 over d. */
export const pop = (t, t0, d = 0.3) => (t < t0 ? 0 : EASE.backOut(cl((t - t0) / d)));
/** Decaying shake after an impact at t0. Returns [dx, dy]. */
export const shake = (t, t0, amp = 5, d = 0.35) => [n(amp * wiggle(t, t0, d)), n(amp * 0.6 * wiggle(t, t0 + 0.02, d))];
export const g = (tf, body, extra = "") => `<g transform="${tf}"${extra}>${body}</g>`;
/** Turn and stretch something around a pivot on screen (keep stretches small: they change line weight). */
export const about = (px, py, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }, body) => `<g transform="translate(${n(px + x)} ${n(py + y)}) rotate(${+r.toFixed(3)}) scale(${+sx.toFixed(4)} ${+sy.toFixed(4)}) translate(${n(-px)} ${n(-py)})">${body}</g>`;

/* ---------- characters ---------- */
/** Only pass on the params this rig really has, so a renamed param is ignored instead of breaking. */
export const only = (rig, extra) => { if (!extra) return undefined; const o = {}; for (const k in extra) if (k in rig.rest && Number.isFinite(extra[k])) o[k] = extra[k]; return o; };
/** A cue list like stage.play(), plus guarded extras. cues: [[start, clip, blend?], ...] */
export function act(rig, cues, t, place, extra) {
	if (typeof cues === "string") return actor(rig, cues, t, { ...place, extra: only(rig, extra) });
	let i = 0; while (i + 1 < cues.length && t >= cues[i + 1][0]) i++;
	const [start, clip, blend, t0 = 0, rate = 1] = cues[i], before = cues[i - 1];
	const bt = before && ((before[3] ?? 0) + (start - before[0]) * (before[4] ?? 1));
	return actor(rig, clip, t0 + (t - start) * rate, { ...place, from: before && { clip: before[1], t: Math.max(0, bt) }, blend: blend ?? 0.16, extra: only(rig, extra) });
}
/* ---------- pose pipeline: build the numbers yourself, then draw them ----------
   poseOf() gives the blended clip pose; set() changes it; aim() puts a hand on a screen point; draw() shows it.
   Lean with p.r (around the feet), hop with p.y (the rig's own floor shadow stays down and shrinks), squash with p.sx / p.sy. */
export function poseOf(rig, cues, t) {
	if (typeof cues === "string") return pose(rig, cues, Math.max(0, t));
	let i = 0; while (i + 1 < cues.length && t >= cues[i + 1][0]) i++;
	const [start, clip, blend = 0.16, t0 = 0, rate = 1] = cues[i], before = cues[i - 1];
	const bt = before && ((before[3] ?? 0) + (start - before[0]) * (before[4] ?? 1));
	return pose(rig, clip, Math.max(0, t0 + (t - start) * rate), { from: before && pose(rig, before[1], Math.max(0, bt)), blend });
}
/** Change a pose. k (0..1) blends numbers; whole-step params (hand shapes) switch at k > 0.5. Unknown params are ignored. */
const STEP = /^(hL|hR|hLA|hRA|hLB|hRB|aLf|aRf|hAbs|hLabs)$/;
export function set(p, values, k = 1) { if (k <= 0) return p; for (const key in values) if (key in p && Number.isFinite(values[key])) p[key] = STEP.test(key) ? (k > 0.5 ? values[key] : p[key]) : p[key] + (values[key] - p[key]) * k; return p; }
/** Blend a whole pose toward another (same rig). */
export function blendPose(a, b, k) { const o = { ...a }; for (const key in o) if (key in b) o[key] = STEP.test(key) ? (k > 0.5 ? b[key] : a[key]) : a[key] + (b[key] - a[key]) * k; return o; }
export const draw = (rig, p, place) => actor(rig, Object.keys(rig.clips)[0], 0, { ...place, extra: p });
/* Where a hand really is: draw the rig once with a marker value as the hand target, find the arm that ends on it and read the transforms around it.
   That follows whatever the rig does (lean, bend, tumble), so nothing here copies rig code. */
const MX = 311.11, MY = 222.22;
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const inv = (m) => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const parseT = (s) => { let m = [1, 0, 0, 1, 0, 0]; for (const [, f, a] of s.matchAll(/(\w+)\(([^)]*)\)/g)) { const v = a.split(/[ ,]+/).map(Number); if (f === "translate") m = mul(m, [1, 0, 0, 1, v[0], v[1] || 0]); else if (f === "scale") m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]); else if (f === "rotate") { const c = Math.cos(v[0] * Math.PI / 180), sn = Math.sin(v[0] * Math.PI / 180); m = mul(m, [c, sn, -sn, c, 0, 0]); } } return m; };
/** { M: matrix from hand-target units to the rig's 400 view, sh: the shoulder in hand-target units }. side "R" or "L". */
export function arm(rig, p, side = "R") {
	const q = { ...p, [`a${side}x`]: MX, [`a${side}y`]: MY }; if ("tw" in q) q.tw = 1;
	const s = frame(rig, q), end = s.indexOf(`${MX} ${MY}"`);
	if (end < 0) { const a = ((p.br ?? 0) + (p.r ?? 0)) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a); return { M: mul([1, 0, 0, 1, 200 + (p.bx ?? 0) + (p.x ?? 0), 360 + (p.by ?? 0) + (p.y ?? 0)], mul([c, sn, -sn, c, 0, 0], [1, 0, 0, 1, -200, -360])), sh: [200, 200] }; }
	const d0 = s.lastIndexOf('d="M', end), sh = s.slice(d0 + 4, end).match(/^(-?[\d.]+) (-?[\d.]+)/).slice(1, 3).map(Number);
	const stack = [[1, 0, 0, 1, 0, 0]]; const re = /<g\b([^>]*)>|<\/g>/g; let m;
	while ((m = re.exec(s)) && m.index < end) { if (m[0] === "</g>") stack.pop(); else { const tf = /transform="([^"]*)"/.exec(m[1]); stack.push(tf ? mul(stack[stack.length - 1], parseT(tf[1])) : stack[stack.length - 1]); } }
	return { M: stack[stack.length - 1], sh };
}
/** Screen position of a hand (the wrist). */
export function handOn(rig, p, place, side = "R") { const { M } = arm(rig, p, side); return toScreen(place, ...ap(M, p[`a${side}x`], p[`a${side}y`])); }
/** Put a hand's wrist on a screen point. reach (rig units) keeps the arm from stretching: the hand then stops short. Returns the point it really reached. */
export function aim(rig, p, place, side, pt, { reach = 1e9, k = 1 } = {}) {
	const { M, sh } = arm(rig, p, side); let [x, y] = ap(inv(M), ...toRig(place, pt[0], pt[1]));
	const dx = x - sh[0], dy = y - sh[1], l = Math.hypot(dx, dy); if (l > reach) { x = sh[0] + dx / l * reach; y = sh[1] + dy / l * reach; }
	p[`a${side}x`] += (x - p[`a${side}x`]) * k; p[`a${side}y`] += (y - p[`a${side}y`]) * k;
	return toScreen(place, ...ap(M, p[`a${side}x`], p[`a${side}y`]));
}
/** The pose numbers at a time (to hang a prop on a hand). */
export const at = (rig, clip, t) => pose(rig, clip, Math.max(0, t));
/** Where a hand target really lands in rig units: the body lean (br, r) turns it around the feet and bx, by, x, y shift it. side "R" or "L". */
export const handAt = (p, side = "R") => { const a = ((p.br ?? 0) + (p.r ?? 0)) * Math.PI / 180, dx = (p[`a${side}x`] ?? 200) - 200, dy = (p[`a${side}y`] ?? 200) - 360; return [200 + dx * Math.cos(a) - dy * Math.sin(a) + (p.bx ?? 0) + (p.x ?? 0), 360 + dx * Math.sin(a) + dy * Math.cos(a) + (p.by ?? 0) + (p.y ?? 0)]; };
/** Rig units -> screen for an actor placed with { x, y, h, flip }. */
export const toScreen = (place, lx, ly) => { const k = (place.h ?? 200) / 300; return [place.x + (lx - 200) * k * (place.flip ?? 1), place.y + (ly - 360) * k]; };
export const toRig = (place, sx, sy) => { const k = (place.h ?? 200) / 300; return [200 + (sx - place.x) / k / (place.flip ?? 1), 360 + (sy - place.y) / k]; };
/** Walk without sliding: the body travels from x0 to x1 between t0 and t1 in `steps` steps; each foot stays planted on the floor while the other swings.
    Returns { x, extra } : x for the actor, extra foot params (rig units). Uses fLx fLy fLr fRx fRy fRr and a small body bob (y). */
export function walk(rig, t, { t0, t1, x0, x1, h = 200, steps = 4, flip = 1, lift = 26, bob = 7 }) {
	const k = h / 300, R = rig.rest, u = cl((t - t0) / (t1 - t0)), dir = Math.sign(x1 - x0) || 1;
	// ease only the first and last half step, so that the middle has an even pace
	const e = u < 0.12 ? u * u / 0.24 : u > 0.88 ? 0.88 - (1 - u) ** 2 / 0.24 : u - 0.06; const p = e / 0.88; // ends at exactly 1
	const x = lerp(x0, x1, p), S = (x1 - x0) / steps, ph = p * steps; // ph: 0..steps
	const foot = (lead, restX) => {
		// the leading foot swings in even steps, the other in odd steps; first and last swings are half length
		const i = Math.floor(Math.min(ph, steps - 1e-6)), f = ph - i, mine = (i % 2 === 0) === lead;
		// where this foot is planted before and after step i
		const planted = (j) => { let c = 0; for (let s = 0; s < j; s++) if ((s % 2 === 0) === lead) c = s + 1; return x0 + S * Math.min(steps, c + (c > 0 && c < steps ? 0.5 : 0)) ; };
		const a = planted(i), b = planted(i + 1);
		const sw = mine ? EASE.sine(f) : 0, wx = lerp(a, b, sw), up = mine ? Math.sin(Math.PI * f) : 0;
		return { lx: restX + (wx - x) / k * flip, ly: -up * lift, lr: mine ? -dir * flip * 16 * Math.sin(Math.PI * f) * (f < 0.5 ? 1 : -0.6) : 0 };
	};
	const A = foot(true, R.fLx ?? 160), B = foot(false, R.fRx ?? 250), moving = u > 0 && u < 1;
	return { x, extra: { fLx: A.lx, fLy: (R.fLy ?? 360) + A.ly, fLr: (R.fLr ?? 0) + A.lr, fRx: B.lx, fRy: (R.fRy ?? 360) + B.ly, fRr: (R.fRr ?? 0) + B.lr, y: moving ? -bob * Math.abs(Math.sin(Math.PI * ph)) : 0 } };
}
export const shadow = (x, y, rx, op = 0.18) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(rx * 0.16)}" fill="${INK}" opacity="${op}"/>`;

/* ---------- graphics ---------- */
const FONT = { KG: `font-family="var(--font-kid-games)" letter-spacing="-.02em"`, PP: `font-family="var(--font-poppins)"` };
export const text = (s, x, y, { size = 18, font = "PP", fill = INK, bold = false, anchor = "middle", op = 1, extra = "" } = {}) => `<text x="${n(x)}" y="${n(y)}" ${FONT[font]} font-size="${size}" ${bold ? 'font-weight="700" ' : ""}text-anchor="${anchor}" fill="${fill}"${op < 1 ? ` opacity="${n(op)}"` : ""} ${extra}>${font === "KG" ? s.toUpperCase() : s}</text>`;
export const rays = (cx, cy, col, cnt = 12, op = 1, R = 760, rot = 0.12) => Array.from({ length: cnt }, (_, i) => { const a = (i / cnt) * 6.2832 + rot, b = a + 3.1416 / cnt; return `<path d="M${cx} ${cy}L${n(cx + Math.cos(a) * R)} ${n(cy + Math.sin(a) * R)}L${n(cx + Math.cos(b) * R)} ${n(cy + Math.sin(b) * R)}z" fill="${col}" opacity="${op}"/>`; }).join("");
export const checks = (id, y, h, col, op = 0.07, size = 50) => `<defs><pattern id="${id}" width="${size * 2}" height="${size * 2}" patternUnits="userSpaceOnUse" patternTransform="translate(-5 ${y % (size * 2)})"><path d="M0 0h${size}v${size}H0zM${size} ${size}h${size}v${size}H${size}z" fill="${INK}" opacity="${op}"/></pattern></defs><rect y="${y}" width="390" height="${h}" fill="${col}"/><rect y="${y}" width="390" height="${h}" fill="url(#${id})"/>`;
/** A game disk: cream, fine contour, symbols laid out like the real cards. syms: ids. show(i) -> 0..1 scale of each symbol. */
const SPOTS = [[0, 0, 0.5, 8], [0.02, -0.63, 0.4, -14], [0.58, -0.3, 0.44, 22], [0.56, 0.36, 0.38, -30], [0.02, 0.64, 0.42, 12], [-0.56, 0.34, 0.42, 34], [-0.6, -0.3, 0.36, -20], [0.3, 0.02, 0.01, 0]];
export function disk(x, y, r, syms, { rot = 0, show = () => 1, face = "#fffdf6", shade = "#e9e4d6", sx = 1, ghost = false } = {}) {
	let s = `<circle r="${n(r)}" fill="${shade}"/><circle cx="${n(-r * 0.035)}" cy="${n(-r * 0.035)}" r="${n(r * 0.965)}" fill="${face}"/>`;
	syms.slice(0, 7).forEach((id, i) => { const [px, py, sz, a] = SPOTS[i], k = show(i); if (ghost) s += `<circle cx="${n(px * r)}" cy="${n(py * r)}" r="${n(sz * r * 0.36)}" fill="none" stroke="#d9d2bf" stroke-width="${I}" stroke-dasharray="3 4"/>`; if (k > 0.02) s += L.sym(id, px * r, py * r, n(sz * r * k), a); });
	s += `<circle r="${n(r)}" fill="none" stroke="${INK}" stroke-width="${n(O / Math.min(1, Math.abs(sx) || 1))}"/>`;
	return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${+sx.toFixed(3)} 1)">${s}</g>`;
}
export const diskSpot = (x, y, r, i, rot = 0) => { const [px, py] = SPOTS[i], a = rot * Math.PI / 180; return [x + (px * Math.cos(a) - py * Math.sin(a)) * r, y + (px * Math.sin(a) + py * Math.cos(a)) * r, SPOTS[i][2] * r]; };
/** A symbol thrown along an arc from a to b between t0 and t0 + d. Anticipation (a small dip back), then fast, shrinking or growing to size1. */
export function fly(id, t, { t0, d = 0.6, a, b, arc = 80, size = 30, size1 = size, spin = 200, trail = true, hide = true, stay = false, col = "#fff" }) {
	const u = (t - t0) / d; if (u < 0) return ""; if (u >= 1) return stay ? L.sym(id, b[0], b[1], size1, spin) : "";
	const e = u < 0.18 ? -0.06 * Math.sin(Math.PI * u / 0.18) : EASE.inOut((u - 0.18) / 0.82);
	const at2 = (k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - arc * 4 * k * (1 - k)];
	const [x, y] = at2(e), sz = lerp(size, size1, cl(e)) * (hide && u > 0.9 ? 1 - (u - 0.9) / 0.1 * 0.5 : 1);
	let s = "";
	if (trail && e > 0.05) for (let j = 1; j <= 3; j++) { const [tx, ty] = at2(Math.max(0, e - j * 0.07)); s += `<circle cx="${n(tx)}" cy="${n(ty)}" r="${n(sz * (0.2 - j * 0.045))}" fill="${col}" opacity="${n(0.7 - j * 0.18)}"/>`; }
	return s + L.sym(id, x, y, n(sz), n(spin * cl(e)));
}
/** A small burst of lines and a sparkle at an impact. */
export function burst(x, y, t, t0, { r = 26, d = 0.36, col = "#fff", count = 7, rot = 0 } = {}) {
	const u = (t - t0) / d; if (u < 0 || u > 1) return ""; const e = EASE.out(u), r0 = r * (0.35 + 0.65 * e), r1 = r * (0.6 + 0.75 * e), w = I * 1.3 * (1 - u * 0.6); let s = "";
	for (let i = 0; i < count; i++) { const a = rot + i / count * 6.2832; s += `<path d="M${n(x + Math.cos(a) * r0)} ${n(y + Math.sin(a) * r0)}L${n(x + Math.cos(a) * r1)} ${n(y + Math.sin(a) * r1)}" stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round" opacity="${n(1 - u * u)}"/>`; }
	return s;
}
export const sparkle = (x, y, r, t, t0, d = 0.5, col = "#fff") => { const u = (t - t0) / d; if (u < 0 || u > 1) return ""; const k = Math.sin(Math.PI * u); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(u * 50)})">${L.sparkle(0, 0, n(r * k), col)}</g>`; };
/** A puff of floor dust: three soft blobs that spread and fade. */
export function puff(x, y, t, t0, { d = 0.5, dir = -1, col = "#fff", size = 9 } = {}) {
	const u = (t - t0) / d; if (u < 0 || u > 1) return ""; const e = EASE.out(u); let s = "";
	[[0, 0, 1], [14, -6, 0.75], [26, 1, 0.55]].forEach(([dx, dy, k]) => { s += `<circle cx="${n(x + dir * (dx + 22 * e * k))}" cy="${n(y + dy - 8 * e)}" r="${n(size * k * (0.5 + 0.7 * e))}" fill="${col}" opacity="${n(0.85 * (1 - u))}"/>`; });
	return s;
}
/** Speed lines trailing something moving. */
export const streaks = (x, y, len, t, seed = 1, col = "#fff", op = 0.8) => { const r = L.rng(seed); let s = ""; for (let i = 0; i < 4; i++) { const yy = y - r() * 110, l = len * (0.5 + r() * 0.6), dx = r() * 20; s += `<path d="M${n(x - dx)} ${n(yy)}h${n(-l)}" stroke="${col}" stroke-width="${I * 1.4}" stroke-linecap="round" opacity="${op}"/>`; } return s; };
/** Iris wipe: a navy screen with a round hole of radius r. */
export const iris = (cx, cy, r, col = INK) => (r > 620 ? "" : `<path d="M-10 -10h410v864h-410zM${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z" fill="${col}" fill-rule="evenodd"/>${r > 1 ? `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="#fff" stroke-width="${O}" opacity=".5"/>` : ""}`);
export const dim = (op, col = INK) => (op <= 0.003 ? "" : `<rect x="-20" y="-20" width="430" height="884" fill="${col}" opacity="${n(op)}"/>`);
/** Vertical whip between two shots: `a` leaves, `b` arrives, with streaks. dir 1: camera tilts up (pictures slide down). */
export function whip(t, t0, d, a, b, dir = 1, col = "#fff") {
	if (t < t0) return a(); if (t >= t0 + d) return b();
	const u = (t - t0) / d, e = EASE.inOut(u), H = 844 * dir; let s = g(`translate(0 ${n(H * e)})`, a()) + g(`translate(0 ${n(H * (e - 1))})`, b());
	const k = Math.sin(Math.PI * u), r = L.rng(7); for (let i = 0; i < 9; i++) { const x = r() * 390, y = r() * 844, l = 240 * k * (0.4 + r()); s += `<path d="M${n(x)} ${n(y)}v${n(l)}" stroke="${col}" stroke-width="${n(2 + r() * 3)}" stroke-linecap="round" opacity="${n(0.5 * k)}"/>`; }
	return s;
}
/** Sideways whip. dir 1: camera pans right (pictures slide left). */
export function whipX(t, t0, d, a, b, dir = 1, col = "#fff") {
	if (t < t0) return a(); if (t >= t0 + d) return b();
	const u = (t - t0) / d, e = EASE.inOut(u), W = -390 * dir; let s = g(`translate(${n(W * e)} 0)`, a()) + g(`translate(${n(W * (e - 1))} 0)`, b());
	const k = Math.sin(Math.PI * u), r = L.rng(9); for (let i = 0; i < 9; i++) { const x = r() * 390, y = r() * 844, l = 200 * k * (0.4 + r()); s += `<path d="M${n(x)} ${n(y)}h${n(l)}" stroke="${col}" stroke-width="${n(2 + r() * 3)}" stroke-linecap="round" opacity="${n(0.5 * k)}"/>`; }
	return s;
}
/** Confetti that falls and settles: seeded, pure in t. */
export function confetti(t, t0, { seed = 3, count = 26, cols = ["#f9d744", "#2d76ff", "#ffbcdd", "#fff", "#017a71", "#f16932"], y0 = -30, y1 = 720, x0 = 0, x1 = 390, d = 2.2 } = {}) {
	const r = L.rng(seed); let s = "";
	for (let i = 0; i < count; i++) { const x = lerp(x0, x1, r()), del = r() * 0.9, sp = 0.7 + r() * 0.6, ph = r() * 6.28, w = 5 + r() * 4, col = cols[i % cols.length], u = (t - t0 - del) / (d * sp); if (u < 0 || u > 1) continue; const y = lerp(y0, y1, u), xx = x + 16 * Math.sin(ph + u * 9); s += `<rect x="${n(-w / 2)}" y="${n(-w / 4)}" width="${n(w)}" height="${n(w / 2)}" rx="1" fill="${col}" opacity="${n(u > 0.85 ? (1 - u) / 0.15 : 1)}" transform="translate(${n(xx)} ${n(y)}) rotate(${n(ph * 57 + u * 500)})"/>`; }
	return s;
}
/** A flat dark copy of a drawing, to lay over it as shade: the whole figure darkens as one shape. */
export const shade = (svg, op, col = "#10204a") => (op <= 0.01 ? "" : `<g opacity="${n(op)}">${svg.replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${col}"`)}</g>`);
