/* Pure helpers for map modules (no DOM). Maps import from here; engine.mjs re-exports everything. See API.md. */
import { WORLDS as LANDS, mk, put, sym, mix, rng, circ, ell, through, shadow, sparkle, blob, n, INK, OUT, IN } from "../cast/maps/_lib.mjs";
export { mk, put, sym, mix, rng, circ, ell, through, shadow, sparkle, blob, n, INK, OUT, IN };
export * as props from "../cast/maps/_lib.mjs";
/** The six worlds, bottom to top. colour set: base, lite, dark, pale, deep. sym = index of the game symbol. */
const KEYS = ["rink", "camp", "orchard", "light", "power", "castle"], BOSS = ["Dizzy", "Flick", "The twins", "Iris", "Zap", "The King"];
export const WORLDS = LANDS.map((w, i) => ({ ...w, index: i, key: KEYS[i], boss: BOSS[i], name: w.name.replace(/\b\w/g, (c) => c.toUpperCase()) }));
/** Stops per world: 2 matches then the lair; the castle is the lair alone. */
export const COUNTS = [3, 3, 3, 3, 3, 1], TOTAL = 16;
/** Stop index -> { world, j, boss }. */
export const STOPS = COUNTS.flatMap((c, world) => Array.from({ length: c }, (_, j) => ({ world, j, boss: j === c - 1 })));
/** Breakpoint of a viewport width. */
export const bp = (W) => (W < 600 ? "phone" : W < 1024 ? "tablet" : W <= 1920 ? "desktop" : "wide");
/** pick(W, { phone, tablet, desktop, wide }): a missing key falls back to the next smaller one. */
export const pick = (W, o) => { const order = ["phone", "tablet", "desktop", "wide"]; for (let i = order.indexOf(bp(W)); i >= 0; i--) if (o[order[i]] !== undefined) return o[order[i]]; return o.phone; };
/* Route points. The path runs smoothly through every one of them, in order. */
/** A bend in the path. { under: true } draws the stretch that ARRIVES here below the props and lairs (behind a tree, under a bridge). */
export const via = (x, y, o = {}) => ({ kind: "via", x, y, ...o });
/** A match stop (10 in all). */
export const stop = (x, y, o = {}) => ({ kind: "stop", x, y, ...o });
/** A boss lair platform (6 in all). Options: s (art scale), label: [dx, dy], boss: [dx, dy, flip], under. */
export const lair = (x, y, o = {}) => ({ kind: "lair", x, y, ...o });
/** Sizes the engine draws at, per breakpoint. Stops are ellipses on the ground; the tap target is the full rx*2 square. */
export const SIZES = {
	phone: { stop: [24, 15], lair: [50, 30], path: 15, hero: 62, boss: 56, label: 11, head: 62, card: 132, margin: 24 },
	tablet: { stop: [27, 17], lair: [58, 35], path: 18, hero: 72, boss: 64, label: 12.5, head: 70, card: 140, margin: 32 },
	desktop: { stop: [28, 17.5], lair: [62, 37], path: 19, hero: 76, boss: 68, label: 13, head: 72, card: 0, margin: 40 },
	wide: { stop: [30, 19], lair: [66, 40], path: 20, hero: 82, boss: 72, label: 14, head: 72, card: 0, margin: 48 },
};
/** On computers everything on the map grows with the window: 1.25 times at 1024 px, 1.5 at 1440 px, never more than 1.9. size.k is that factor; the engine scales the lairs by it too. */
export function sizesFor(W) {
	const b = bp(W), base = SIZES.desktop;
	if (b === "phone" || b === "tablet") return { ...SIZES[b], k: 1 };
	const k = Math.min(1.9, Math.max(1.25, W / 960)), by = (v, f = k) => Math.round(v * f * 10) / 10;
	return { ...base, k, stop: base.stop.map((v) => by(v)), lair: base.lair.map((v) => by(v)), path: by(base.path), hero: by(base.hero), boss: by(base.boss), label: by(base.label, 1 + (k - 1) * 0.7), margin: by(base.margin, 1) };
}
/** What layout(W, H, info) gets as info. x(f) / y(f): fractions of the content column and of a height you choose. */
export function info(W, H) {
	const b = bp(W), size = sizesFor(W), colW = Math.min(W, 1920), left = (W - colW) / 2, pad = size.margin + size.lair[0];
	const side = b === "desktop" || b === "wide";
	return { bp: b, W, H, size, cx: W / 2, col: [left, left + colW], x: (f) => Math.round(left + pad + f * (colW - pad * 2)), pick: (o) => pick(W, o),
		/** Parts of the screen the UI covers when the map is at rest. */
		safe: { top: size.head, bottom: side ? 24 : size.card, card: side ? { w: 380, h: 108, side: "right" } : null } };
}
/** Sample the route: Catmull-Rom through the points. Returns { pts: [x, y, len, world, under], total, at(len), marks: [len of each route point], stops: [16 x { x, y, len, world, boss }] }. */
export function trace(route, per = 18, tension = 0.5) {
	const P = route, pts = [], marks = [0];
	let world = 0;
	for (let i = 0; i < P.length - 1; i++) {
		const p0 = P[i - 1] ?? P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] ?? p2, t = tension / 3;
		const c1 = [p1.x + (p2.x - p0.x) * t, p1.y + (p2.y - p0.y) * t], c2 = [p2.x - (p3.x - p1.x) * t, p2.y - (p3.y - p1.y) * t];
		for (let j = i ? 1 : 0; j <= per; j++) { const u = j / per, v = 1 - u; pts.push([v * v * v * p1.x + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p2.x, v * v * v * p1.y + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p2.y, 0, Math.min(5, world), Boolean(p2.under)]); }
		marks.push(pts.length - 1);
		if (p2.kind === "lair") world++;
	}
	let L = 0; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i][2] = L; }
	const stops = []; P.forEach((p, i) => { if (p.kind !== "via") stops.push({ ...p, len: pts[marks[i]][2], at: marks[i], boss: p.kind === "lair", ...STOPS[stops.length] }); });
	const at = (len) => { len = Math.max(0, Math.min(L, len)); let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][2] <= len) a = m; else b = m; } const A = pts[a], B = pts[b], u = (len - A[2]) / (B[2] - A[2] || 1); return { x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u, dx: B[0] - A[0], under: B[4] }; };
	return { pts, total: L, at, marks, stops };
}
/** Faults in a route's shape, as strings. Empty when it is well formed. */
export function routeFaults(route) {
	const kinds = route.filter((p) => p.kind !== "via").map((p) => p.kind[0]).join(""), want = "ssl".repeat(5) + "l", out = [];
	if (route[0]?.kind !== "via") out.push("route must begin with via() (the start flag)");
	if (kinds !== want) out.push(`route needs stop,stop,lair x5 then lair; got ${kinds}`);
	if (route[route.length - 1]?.kind !== "lair") out.push("route must end at the castle lair");
	return out;
}
/** State of stop i when `won` levels are won: done | current | open (same world, not yet reached) | locked. */
export const stateOf = (i, won) => (i < won ? "done" : i === won ? "current" : STOPS[i].world === STOPS[Math.min(won, 15)].world ? "open" : "locked");
/** First stop index of each world. */
export const FIRST = [0, 3, 6, 9, 12, 15, 16];
/** Worlds beaten when `won` levels are won. */
export const beaten = (won) => FIRST.slice(1).filter((f) => won >= f).length;
