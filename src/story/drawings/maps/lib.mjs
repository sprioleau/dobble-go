/* Pure helpers for map modules (no DOM). Maps import from here; engine.mjs re-exports everything. See API.md. */
import { WORLDS as LANDS, mk, put, sym, mix, rng, circ, ell, through, shadow, sparkle, blob, n, INK, OUT, IN } from "../cast/maps/_lib.mjs";
export { mk, put, sym, mix, rng, circ, ell, through, shadow, sparkle, blob, n, INK, OUT, IN };
export * as props from "../cast/maps/_lib.mjs";
/** Every world the game has, by key. colour set: base, lite, dark, pale, deep. sym = index of the game symbol. The old six take name, colours and symbol from v2/maps/_lib.mjs. */
const known = (id) => { const { ...w } = LANDS.find((l) => l.id === id); return w; };
/** A symbol the game does not have yet shows as the donut until it does. */
const drawable = (id) => { try { sym(id, 0, 0, 10); return id; } catch { return 30; } };
const ROSTER = {
	rink: { ...known("donut"), boss: "Dizzy" }, camp: { ...known("flame"), boss: "Flick" }, orchard: { ...known("cherry"), boss: "The twins" },
	light: { ...known("eye"), boss: "Iris" }, power: { ...known("power"), boss: "Zap" }, castle: { ...known("crown"), boss: "The King" },
	noodle: { id: "noodle", name: "Noodle bay", sym: 40, badge: "wiggle", base: "#ff7a5c", lite: "#ffab93", dark: "#d94a35", pale: "#ffe0d4", deep: "#97291f", boss: "Noodle" },
	studio: { id: "studio", name: "Copycat studio", sym: 43, badge: "decoy", base: "#c79bf2", lite: "#dfc4fa", dark: "#9660d1", pale: "#f0e4fd", deep: "#5f3199", boss: "Snap" },
	burger: { id: "burger", name: "Burger heights", sym: 37, badge: "crowd", base: "#d99a5b", lite: "#efc08c", dark: "#a8642c", pale: "#f8e5cd", deep: "#6e3a14", boss: "Patty" },
	trick: { id: "trick", name: "Trick theatre", sym: 62, badge: "shuffle", base: "#d9486e", lite: "#f08ba4", dark: "#a82a50", pale: "#fbdbe3", deep: "#6d1233", boss: "Ace" },
};
/** A map configuration from ONE list: [world key, number of matches before the boss], bottom to top. Everything else is counted from it. */
export function makeConfig(id, list) {
	const worlds = list.map(([key], i) => ({ ...ROSTER[key], index: i, key, sym: drawable(ROSTER[key].sym), name: ROSTER[key].name.replace(/\b\w/g, (c) => c.toUpperCase()) }));
	const counts = list.map(([, matches]) => matches + 1), first = counts.reduce((a, c) => [...a, a[a.length - 1] + c], [0]), total = first[first.length - 1];
	const stops = counts.flatMap((c, world) => Array.from({ length: c }, (_, j) => ({ world, j, boss: j === c - 1 })));
	return { id, worlds, counts, first, total, stops,
		/** State of stop i when `won` levels are won: done | current | open (same world, not yet reached) | locked. */
		stateOf: (i, won) => (i < won ? "done" : i === won ? "current" : stops[i].world === stops[Math.min(won, total - 1)].world ? "open" : "locked"),
		/** Worlds beaten when `won` levels are won. */
		beaten: (won) => first.slice(1).filter((f) => won >= f).length,
		/** Index of a world given its index, key or id. -1 when there is none. */
		find: (w) => (typeof w === "number" ? (worlds[w] ? w : -1) : worlds.findIndex((o) => o.key === w || o.id === w)) };
}
/** v1: six worlds, two matches each, the castle a boss alone (16 stops). The live game: the default. */
export const V1 = makeConfig("v1", [["rink", 2], ["camp", 2], ["orchard", 2], ["light", 2], ["power", 2], ["castle", 0]]);
/** v2: ten worlds, five matches and a boss each (60 stops). */
export const V2 = makeConfig("v2", ["rink", "camp", "noodle", "orchard", "studio", "light", "burger", "trick", "power", "castle"].map((key) => [key, 5]));
export const CONFIGS = { v1: V1, v2: V2 };
/** The configuration a map runs with: what the page asked for, else what the map names, else v1. */
export const configFor = (map, asked) => { const c = asked ?? map?.config ?? "v1", found = typeof c === "string" ? CONFIGS[c] : c; if (!found) throw new Error(`no map configuration "${c}"`); return found; };
/* The v1 names, for the maps written before there were two configurations. A v2 map uses V2.worlds, or ctx.worlds. */
export const WORLDS = V1.worlds, COUNTS = V1.counts, TOTAL = V1.total, STOPS = V1.stops, FIRST = V1.first, stateOf = V1.stateOf, beaten = V1.beaten;
/** A stand-in lair for a world that is not drawn yet: worlds/<key>.mjs contract, engine platform and "?" bubble. */
export const placeholderLair = (w) => ({
	key: w.key, placeholder: true, size: [220, 200], anchor: [110, 160], platform: "engine", tease: true,
	draw: ({ state }) => { const wash = (c) => (state === "locked" ? mix(c, "#ffffff", 0.5) : c); return `<path d="M34 140V52l76 -40l76 40v88z" fill="${wash(w.base)}" stroke="${INK}" stroke-width="${OUT}"/><path d="M90 140v-40q0 -20 20 -20t20 20v40z" fill="${wash(w.deep)}" stroke="${INK}" stroke-width="${OUT}"/><g class="a-bob" style="--d:2s">${sym(w.sym, 110, 52, 40, 0, state === "locked" ? 0.5 : 1)}</g><g class="ph-flag"><path d="M110 12v-12l22 6l-22 6" fill="${wash(w.lite)}" stroke="${INK}" stroke-width="${IN}"/></g>`; },
	props: { crate: ({ s = 1 } = {}) => `<g transform="scale(${s})"><rect x="-12" y="-24" width="24" height="24" rx="3" fill="${w.lite}" stroke="${INK}" stroke-width="${n(OUT / s)}"/></g>` },
	animate: (root, gsap) => { gsap.to(root.querySelector(".ph-flag"), { rotation: 6, transformOrigin: "0% 100%", duration: 1.2, yoyo: true, repeat: -1, ease: "sine.inOut" }); },
});
/** The lair modules in world order. lairs: an array in world order, or (best for v2) an array or object of modules found by key. v2 worlds without one get the stand-in. */
export function lairsOf(map, cfg) {
	const given = map.lairs ?? {};
	if (cfg === V1) return Array.isArray(given) ? given : cfg.worlds.map((w) => given[w.key]);
	const byKey = Array.isArray(given) ? Object.fromEntries(given.filter(Boolean).map((m) => [m.key, m])) : given;
	return cfg.worlds.map((w) => byKey[w.key] ?? placeholderLair(w));
}
/** Breakpoint of a viewport width. */
export const bp = (W) => (W < 600 ? "phone" : W < 1024 ? "tablet" : W <= 1920 ? "desktop" : "wide");
/** pick(W, { phone, tablet, desktop, wide }): a missing key falls back to the next smaller one. */
export const pick = (W, o) => { const order = ["phone", "tablet", "desktop", "wide"]; for (let i = order.indexOf(bp(W)); i >= 0; i--) if (o[order[i]] !== undefined) return o[order[i]]; return o.phone; };
/* Route points. The path runs smoothly through every one of them, in order. */
/** A bend in the path. { under: true } draws the stretch that ARRIVES here below the props and lairs (behind a tree, under a bridge). */
export const via = (x, y, o = {}) => ({ kind: "via", x, y, ...o });
/** A match stop. */
export const stop = (x, y, o = {}) => ({ kind: "stop", x, y, ...o });
/** A boss lair platform (one per world). Options: s (art scale), label: [dx, dy], boss: [dx, dy, flip], under. */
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
/** Sample the route: Catmull-Rom through the points. Returns { pts: [x, y, len, world, under], total, at(len), marks: [len of each route point], stops: [{ x, y, len, world, boss }] }. */
export function trace(route, per = 18, tension = 0.5, cfg = V1) {
	const P = route, pts = [], marks = [0];
	let world = 0;
	for (let i = 0; i < P.length - 1; i++) {
		const p0 = P[i - 1] ?? P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] ?? p2, t = tension / 3;
		const c1 = [p1.x + (p2.x - p0.x) * t, p1.y + (p2.y - p0.y) * t], c2 = [p2.x - (p3.x - p1.x) * t, p2.y - (p3.y - p1.y) * t];
		for (let j = i ? 1 : 0; j <= per; j++) { const u = j / per, v = 1 - u; pts.push([v * v * v * p1.x + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p2.x, v * v * v * p1.y + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p2.y, 0, Math.min(cfg.worlds.length - 1, world), Boolean(p2.under)]); }
		marks.push(pts.length - 1);
		if (p2.kind === "lair") world++;
	}
	let L = 0; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i][2] = L; }
	const stops = []; P.forEach((p, i) => { if (p.kind !== "via") stops.push({ ...p, len: pts[marks[i]][2], at: marks[i], boss: p.kind === "lair", ...cfg.stops[stops.length] }); });
	const at = (len) => { len = Math.max(0, Math.min(L, len)); let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][2] <= len) a = m; else b = m; } const A = pts[a], B = pts[b], u = (len - A[2]) / (B[2] - A[2] || 1); return { x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u, dx: B[0] - A[0], under: B[4] }; };
	return { pts, total: L, at, marks, stops };
}
/** Faults in a route's shape, as strings. Empty when it is well formed. */
export function routeFaults(route, cfg = V1) {
	const kinds = route.filter((p) => p.kind !== "via").map((p) => p.kind[0]).join(""), want = cfg.counts.map((c) => "s".repeat(c - 1) + "l").join(""), out = [];
	if (route[0]?.kind !== "via") out.push("route must begin with via() (the start flag)");
	if (kinds !== want) out.push(`route needs ${want} (s = stop, l = lair); got ${kinds}`);
	if (route[route.length - 1]?.kind !== "lair") out.push("route must end at the castle lair");
	return out;
}
