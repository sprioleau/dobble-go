/* SKYWAY ISLANDS, TEN WORLDS: the live map (skyway.mjs, six worlds) carried on to ten worlds and sixty stops. Same idea: every world is an island made of what its boss is made of,
   the sky is the journey from pink dawn to starry night, and each world has its own kind of road.
   Order, back to front: sky | decks (planks, film, fries, cards ...), islands and little scenery islets | the road | stop islets | lairs | stops and labels.
   The whole road is marked { under: true } so that every platform, large or small, covers it. Nothing hangs under any island.
   Scenery islets find their own free place (see spots()): never on the road, a stop, a label, a lair or each other. */
import { via, stop, lair, V2, mix, INK, OUT, IN, rng, n, mk, sym, sparkle, props as P } from "../lib.mjs";
import rink from "../worlds/rink.mjs"; import camp from "../worlds/camp.mjs"; import noodle from "../worlds/noodle.mjs"; import orchard from "../worlds/orchard.mjs"; import studio from "../worlds/studio.mjs"; import light from "../worlds/light.mjs"; import burger from "../worlds/burger.mjs"; import trick from "../worlds/trick.mjs"; import power from "../worlds/power.mjs"; import castle from "../worlds/castle.mjs";
const BY = { rink, camp, noodle, orchard, studio, light, burger, trick, power, castle }, MODS = V2.worlds.map((w) => BY[w.key]), LAST = MODS.length - 1;
const SKY = ["#ffd3e3", "#ffe3b3", "#bdeaf2", "#cdf1dc", "#e6d8ff", "#aecaff", "#ffcdb8", "#a48be0", "#74a9c9", "#3d3690"], FLOOR = "#fff1e4";
const C = mk(1), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (x, y, s, cls = "", style = "") => `<g transform="translate(${n(x)} ${n(y)})">${cls ? `<g class="${cls}" style="${style}">` : ""}${s}${cls ? "</g>" : ""}</g>`;
/** A line with an ink edge: rope, cable, plank. */
const rope = (d, w, col, edge = OUT) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w + edge * 2)}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}"/>`;
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${n(p[0])} ${n(p[1])}`).join("");
/** Shift a polyline sideways by d (to the left of travel when d > 0). */
const offset = (pts, d, lift = 0) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [p[0] - dy / L * d, p[1] + dx / L * d - lift]; });
/** Points every `step` px along a polyline: [x, y, nx, ny]. */
const every = (pts, step, start = step / 2) => { const out = []; let acc = -start; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += L; while (acc >= 0 && L) { const t = 1 - acc / L; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / L, (b[0] - a[0]) / L]); acc -= step; } } return out; };

/* ---------- geometry ---------- */
let PU = 138; // island half-width on a phone, a little less on the narrowest ones
let K = 1; // size.k of the last layout: on computers stops, road, lairs and islands all grow by it
const geo = (pick) => ({ u: pick({ phone: PU, tablet: 200, desktop: Math.round(196 * K) }), S: pick({ phone: 0.74, tablet: 1.08, desktop: 1 }), q: pick({ phone: 1, tablet: 1.2, desktop: 0.9 * K }) });
const TIP = [0.3, 0.42, 0, -0.4, 0, 0.4, 0, 0, -0.38, 0], RY = 0.5;
/* One line per world. at: where the lair stands (-1 left .. 1 right). en: side of the island the road arrives on (it leaves round the back on the other side).
   f: the five matches across the road's width, 0 left .. 1 right. tall: height of the world against the usual one. */
const PLAN = [
	{ at: 0.9, en: -1, f: [0.3, 0.8, 1, 0.5, 0.04], tall: 1 },
	{ at: -0.9, en: 1, f: [0.97, 0.5, 0.02, 0.46, 1], tall: 0.96 },
	{ at: 0.12, en: -1, f: [0.03, 0.5, 1, 0.52, 0], tall: 1.05 },
	{ at: 0.95, en: -1, f: [0.98, 0.52, 0.86, 0.4, 0.02], tall: 0.97 },
	{ at: -0.85, en: 1, f: [0.94, 0.42, 0, 0.5, 1], tall: 1.04 },
	{ at: 0.8, en: -1, f: [0.04, 0.56, 1, 0.5, 0], tall: 0.98 },
	{ at: -0.05, en: 1, f: [0.96, 0.48, 0.02, 0.5, 1], tall: 1.06 },
	{ at: -0.95, en: 1, f: [0.02, 0.5, 0.12, 0.6, 1], tall: 0.95 },
	{ at: 0.9, en: -1, f: [0.05, 0.54, 1, 0.48, 0.03], tall: 1.03 },
	{ at: 0, en: 1, f: [0.97, 0.45, 0, 0.5, 1], tall: 1.02 },
];
const ROWS = [0.262, 0.378, 0.496, 0.614, 0.736];

/* ---------- island styles: what each one is made of ---------- */
const ST = [
	{ top: "#ffd9ea", lipD: "#e0609f", rock: "#a8643a", rockD: "#7c4323" }, // donut cake
	{ top: "#fcd58c", lipD: "#d9772a", rock: "#d9774a", rockD: "#a84a22" }, // red mesa
	{ top: "#9fe0ea", lipD: "#e0483c", rock: "#fffaf0", rockD: "#dccfc0" }, // a china noodle bowl
	{ top: "#b4e68f", lipD: "#3fa35a", rock: "#c08a55", rockD: "#8f5c34" }, // orchard clod
	{ top: "#e2d3ff", lipD: "#7a52cf", rock: "#3b2a63", rockD: "#241643" }, // a camera lens, ring on ring
	{ top: "#8fb2fb", lipD: "#2548b8", rock: "#9aa0d6", rockD: "#666cab" }, // sea rock
	{ top: "#ffe0a3", lipD: "#7cc152", rock: "#eda24a", rockD: "#c97a2b" }, // half a burger
	{ top: "#c3a5ea", lipD: "#4a2b78", rock: "#5d3a94", rockD: "#412569" }, // a magician's top hat, upside down
	{ top: "#8fe0d6", lipD: "#149488", rock: "#6a7da6", rockD: "#44557d" }, // machine hull
	{ top: "#fbe68e", lipD: "#e39a12", rock: "#9a7cf0", rockD: "#6747c4" }, // crystal
];
const SPR = ["#fff", "#f6c93a", "#35bfb1", "#3f6fe8", "#ff5d7a"];
const star = (x, y, r, fill) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.48 : r; return `${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; }).join("L")}z" fill="${fill}" stroke="${INK}" stroke-width="${IN}"/>`;
/** Underside built from round tiers, like a cake stand: [radius above, radius below, top, bottom, fill, shade, bulge], all in island radii, lowest tier first. */
const TIERS = {
	2: [[0.4, 0.44, 0.52, 0.72, "#e0483c", "#b02e2a", 0], [1, 0.42, 0, 0.6, "#fffaf0", "#dccfc0", 0.6]],
	4: [[0.6, 0.56, 0.48, 0.66, "#3b2a63", "#241643", 0], [0.78, 0.72, 0.24, 0.5, "#a98af0", "#7a52cf", 0], [0.94, 0.9, 0, 0.26, "#3b2a63", "#241643", 0]],
	6: [[0.93, 0.66, 0.36, 0.62, "#eda24a", "#c97a2b", 0.16], [0.95, 0.94, 0.24, 0.37, "#f0503c", "#c2352a", 0], [0.97, 0.97, 0, 0.25, "#7c4323", "#56290f", 0]],
	7: [[0.76, 0.66, 0.1, 0.7, "#5d3a94", "#412569", 0], [0.77, 0.745, 0, 0.2, "#d3345a", "#a11f42", 0]],
};
function under(w, cx, cy, rx, small, seed) {
	const Z = small ? 0.72 : 0.9, X = (f) => cx + rx * f, Y = (f) => cy + rx * f * Z; let s = "";
	for (const [a, b, y0, y1, fill, shade, bulge] of TIERS[w]) { const m = (y0 + y1) / 2; s += C.S(`M${n(X(-a))} ${n(Y(y0))}Q${n(X(-(a + b) / 2 - bulge * 0.62))} ${n(Y(m + bulge * 0.5))} ${n(X(-b))} ${n(Y(y1))}A${n(rx * b)} ${n(rx * b * RY)} 0 0 0 ${n(X(b))} ${n(Y(y1))}Q${n(X((a + b) / 2 + bulge * 0.62))} ${n(Y(m + bulge * 0.5))} ${n(X(a))} ${n(Y(y0))}z`, fill, shade, { off: small ? 4 : rx * 0.07 }); }
	/** An arc round the front, f0..f1 left to right, at radius r and height y. */
	const arc = (r, y, col, wd, a = 0.06, b = 0.94) => { const p = (f) => [X(-Math.cos(Math.PI * f) * r), Y(y) + Math.sin(Math.PI * f) * rx * r * RY], A = p(a), B = p(b); return `<path d="M${n(A[0])} ${n(A[1])}A${n(rx * r)} ${n(rx * r * RY)} 0 0 0 ${n(B[0])} ${n(B[1])}" fill="none" stroke="${col}" stroke-width="${n(wd)}"/>`; };
	if (w === 2) { s += arc(0.93, 0.17, "#e0483c", small ? 3 : rx * 0.045); if (!small) { s += arc(0.87, 0.27, "#2489b3", rx * 0.02); for (let i = 0; i < 4; i++) { const f = Math.PI * (0.26 + i * 0.16), x = X(-Math.cos(f) * 0.64), y = Y(0.35) + Math.sin(f) * rx * 0.64 * RY, r = rx * 0.045; s += `<path d="M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(r * 2)} 0a${n(r * 0.7)} ${n(r * 0.7)} 0 1 1 ${n(-r * 1.4)} 0a${n(r * 0.4)} ${n(r * 0.4)} 0 1 1 ${n(r * 0.8)} 0" fill="none" stroke="#2489b3" stroke-width="${n(rx * 0.018)}"/>`; } } }
	if (w === 4) { s += arc(0.75, 0.37, "#cbb6fb", small ? 1.6 : 3, 0.12, 0.5); const N = small ? 9 : 22; for (let i = 0; i <= N; i++) { const f = Math.PI * (0.08 + 0.84 * i / N), x = X(-Math.cos(f) * 0.92), y = Y(0.12) + Math.sin(f) * rx * 0.92 * RY, h = rx * 0.055; s += `<path d="M${n(x)} ${n(y - h)}v${n(h * 2)}" stroke="#7d64b8" stroke-width="${small ? 1.5 : 2.6}"/>`; } }
	if (w === 6) { const N = small ? 6 : 12; let d = ""; for (let i = 0; i <= N; i++) { const f = Math.PI * (0.02 + 0.96 * i / N), x = X(-Math.cos(f)), y = Y(0.06) + Math.sin(f) * rx * RY; d += i ? `Q${n(x - rx * 0.07 * Math.sin(f))} ${n(y + rx * (i % 2 ? 0.12 : 0.02))} ${n(x)} ${n(y)}` : `M${n(X(-1))} ${n(cy)}L${n(x)} ${n(y)}`; } for (const f of small ? [0.5] : [0.24, 0.5, 0.75]) { const x = X(-Math.cos(Math.PI * f) * 0.97), y = Y(0.05) + Math.sin(Math.PI * f) * rx * 0.97 * RY; s += `<path d="M${n(x - rx * 0.17)} ${n(y - rx * 0.05)}l${n(rx * 0.17)} ${n(rx * 0.22)}l${n(rx * 0.17)} ${n(-rx * 0.22)}z" fill="#ffd23e" stroke="${INK}" stroke-width="${IN}"/>`; } s += `<path d="${d}L${n(X(1))} ${n(cy)}z" fill="#7cc152" stroke="${INK}" stroke-width="${OUT}"/>`; }
	if (w === 7) { const R = rng(seed + 4); for (const [f, y] of small ? [[0.5, 0.42]] : [[0.2, 0.3], [0.37, 0.5], [0.55, 0.32], [0.7, 0.55], [0.84, 0.34]]) { const r = 0.73; s += star(X(-Math.cos(Math.PI * f) * r), Y(y) + Math.sin(Math.PI * f) * rx * r * RY, rx * (small ? 0.12 : 0.05 + R() * 0.02), "#f6c93a"); } s += arc(0.77, 0.03, "#f6c93a", small ? 2 : 4, 0.05, 0.95); }
	return s;
}
/** One island. Its underside is plain rock, cake or china: nothing hangs from it. */
function island(w, cx, cy, rx, { tip = 0, small = false, seed = 1, depth = 1 } = {}) {
	const st = ST[w], R = rng(seed * 97 + w * 13 + 5), ry = rx * RY, D = rx * (small ? 0.7 : 0.72) * depth, lip = small ? 6 : Math.max(9, rx * 0.075), bx = cx + tip, by = cy + ry * 0.6 + D;
	const ell = (y, r = rx) => `M${n(cx - r)} ${n(y)}a${n(r)} ${n(r * RY)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r * RY)} 0 1 0 ${n(-r * 2)} 0z`;
	let s = "", face = "";
	if (TIERS[w]) s = under(w, cx, cy + lip, rx, small, seed);
	else {
		const d = small
			? `M${n(cx - rx)} ${n(cy)}Q${n(cx - rx * 0.86)} ${n(cy + D * 0.72)} ${n(bx - rx * 0.1)} ${n(by - 3)}Q${n(bx)} ${n(by + 4)} ${n(bx + rx * 0.1)} ${n(by - 3)}Q${n(cx + rx * 0.86)} ${n(cy + D * 0.72)} ${n(cx + rx)} ${n(cy)}z`
			: `M${n(cx - rx)} ${n(cy)}Q${n(cx - rx * 0.98)} ${n(cy + D * 0.5)} ${n(cx - rx * 0.6)} ${n(cy + ry * 0.5 + D * 0.5)}Q${n(cx - rx * 0.5)} ${n(cy + ry * 0.6 + D * 0.74)} ${n(cx - rx * 0.36 + tip * 0.3)} ${n(cy + ry * 0.6 + D * 0.52)}Q${n(bx - rx * 0.2)} ${n(by - D * 0.12)} ${n(bx - rx * 0.03)} ${n(by - 2)}Q${n(bx)} ${n(by + 4)} ${n(bx + rx * 0.04)} ${n(by - 3)}Q${n(bx + rx * 0.16)} ${n(by - D * 0.2)} ${n(cx + rx * 0.34 + tip * 0.3)} ${n(cy + ry * 0.6 + D * 0.5)}Q${n(cx + rx * 0.5)} ${n(cy + ry * 0.6 + D * 0.7)} ${n(cx + rx * 0.64)} ${n(cy + ry * 0.5 + D * 0.42)}Q${n(cx + rx * 0.98)} ${n(cy + D * 0.46)} ${n(cx + rx)} ${n(cy)}z`;
		if (!small) {
			if (w === 1 || w === 3) face += C.L(`M${n(cx - rx * 0.62)} ${n(cy + ry + D * 0.12)}q${n(rx * 0.25)} 12 ${n(rx * 0.5)} 3M${n(cx + rx * 0.05)} ${n(cy + ry + D * 0.26)}q${n(rx * 0.2)} 9 ${n(rx * 0.42)} -2`, IN);
			if (w === 5) face += C.L(`M${n(cx - rx * 0.6)} ${n(cy + ry + D * 0.14)}l${n(rx * 0.16)} 9l${n(rx * 0.14)} -6M${n(cx + rx * 0.1)} ${n(cy + ry + D * 0.24)}l${n(rx * 0.14)} 8l${n(rx * 0.2)} -8`, IN);
			if (w === 8) { for (let i = 0; i < 7; i++) face += `<circle cx="${n(cx - rx * 0.6 + i * rx * 0.2)}" cy="${n(cy + ry * 0.88 + lip + 10 - Math.abs(i - 3) ** 2 * ry * 0.045)}" r="2.4" fill="${INK}"/>`; face += C.L(`M${n(cx - rx * 0.2 + tip * 0.6)} ${n(cy + ry + D * 0.26)}q${n(rx * 0.16)} 9 ${n(rx * 0.36)} -3`, IN); }
			if (w === 9) face += C.L(`M${n(cx - rx * 0.56)} ${n(cy + ry + D * 0.1)}l${n(rx * 0.1)} ${n(D * 0.18)}M${n(cx + rx * 0.12)} ${n(cy + ry + D * 0.08)}l${n(-rx * 0.08)} ${n(D * 0.42)}M${n(cx + rx * 0.5)} ${n(cy + ry * 0.9 + D * 0.08)}l${n(-rx * 0.12)} ${n(D * 0.26)}`, IN);
		}
		s = C.S(d, st.rock, st.rockD, { off: small ? 4 : rx * 0.07 }) + face;
	}
	s += `<path d="${ell(cy + lip)}" fill="${st.lipD}" stroke="${INK}" stroke-width="${OUT}"/><path d="${ell(cy)}" fill="${st.top}" stroke="${INK}" stroke-width="${OUT}"/>`;
	s += `<path d="M${n(cx - rx * 0.82)} ${n(cy - ry * 0.3)}q${n(rx * 0.2)} ${n(-ry * 0.5)} ${n(rx * 0.56)} ${n(-ry * 0.58)}" stroke="#fff" stroke-width="${small ? 2 : 3}" fill="none" opacity=".75"/>`;
	if (small) return s;
	const wave = (x, y, k = 8) => `M${n(cx + rx * x)} ${n(cy + ry * y)}q${k} -5 ${k * 2} 0t${k * 2} 0`, line = (d, col, wd = 2) => `<path d="${d}" stroke="${col}" stroke-width="${wd}" fill="none"/>`;
	if (w === 2) s += `<path d="${ell(cy, rx * 0.93)}" fill="none" stroke="#fffaf0" stroke-width="${n(rx * 0.035)}"/>` + line(wave(-0.74, 0.32) + wave(0.52, 0.42) + wave(0.6, -0.4) + wave(-0.2, 0.84) + wave(-0.7, -0.3), "#fff");
	if (w === 4) s += `<path d="${ell(cy, rx * 0.9)}" fill="none" stroke="#a98af0" stroke-width="2.4" stroke-dasharray="${n(rx * 0.06)} ${n(rx * 0.05)}"/>`;
	if (w === 5) s += line(wave(-0.7, 0.45) + wave(0.42, 0.55) + wave(0.5, -0.55), "#fff");
	if (w === 6) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + R() * 0.1, x = cx + Math.cos(a) * rx * 0.9, y = cy + Math.sin(a) * ry * 0.9; s += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx * 0.022)}" ry="${n(rx * 0.013)}" fill="#fff7e0" stroke="#c97a2b" stroke-width="1.2"/>`; }
	if (w === 7) s += `<path d="${ell(cy, rx * 0.92)}" fill="none" stroke="#f6c93a" stroke-width="3"/>`;
	return s;
}
/** A puffy cloud to stand on (the rainbow's two ends). */
const cloudPad = (x, y, r) => `<path d="M${n(x - r)} ${n(y + r * 0.34)}q${n(-r * 0.42)} ${n(-r * 0.04)} ${n(-r * 0.36)} ${n(-r * 0.36)}q${n(r * 0.04)} ${n(-r * 0.3)} ${n(r * 0.4)} ${n(-r * 0.26)}q${n(r * 0.1)} ${n(-r * 0.42)} ${n(r * 0.56)} ${n(-r * 0.36)}q${n(r * 0.3)} ${n(-r * 0.3)} ${n(r * 0.66)} ${n(0)}q${n(r * 0.5)} ${n(-r * 0.1)} ${n(r * 0.6)} ${n(r * 0.34)}q${n(r * 0.44)} ${n(r * 0.02)} ${n(r * 0.4)} ${n(r * 0.34)}q${n(-r * 0.02)} ${n(r * 0.3)} ${n(-r * 0.4)} ${n(r * 0.3)}q${n(-r * 0.3)} ${n(r * 0.26)} ${n(-r * 0.62)} ${n(r * 0.06)}q${n(-r * 0.36)} ${n(r * 0.24)} ${n(-r * 0.7)} ${n(0)}q${n(-r * 0.3)} ${n(r * 0.14)} ${n(-r * 0.54)} ${n(-r * 0.06)}z" fill="#fff" stroke="${INK}" stroke-width="${OUT}"/><path d="M${n(x - r * 0.9)} ${n(y + r * 0.22)}q${n(r * 0.9)} ${n(r * 0.3)} ${n(r * 1.9)} ${n(-r * 0.02)}" stroke="#cfe0f7" stroke-width="5" fill="none"/>`;
/** Hot air balloon, basket rim at 0,0. */
const balloon = (a, b, s = 1) => `<g transform="scale(${s})"><path d="M0 -112c-30 0 -40 24 -40 40c0 18 14 30 24 38h32c10 -8 24 -20 24 -38c0 -16 -10 -40 -40 -40z" fill="${a}" stroke="${INK}" stroke-width="${n(OUT / s)}"/><path d="M0 -112c-14 10 -18 30 -16 78h32c2 -48 -2 -68 -16 -78z" fill="${b}" stroke="${INK}" stroke-width="${n(IN / s)}"/><path d="M-27 -92q-8 10 -7 22" stroke="#fff" stroke-width="${n(3 / s)}" fill="none" opacity=".8"/><path d="M-16 -34h32l-3 8h-26z" fill="#fff7d6" stroke="${INK}" stroke-width="${n(IN / s)}"/></g>`;
/** Small airship, nose to the right: round hull with ribs, small tail fins, a big cabin with windows, a propeller. */
const airship = (a, b, s = 1) => { const st = (w) => `stroke="${INK}" stroke-width="${n(w / s)}"`; return `<g transform="scale(${s})"><path d="M-38 -12l-15 -10v13l9 6zM-38 8l-15 10v-13l9 -6z" fill="${b}" ${st(OUT)}/><path d="M-26 16h42l-5 22q-1 3 -4 3h-24q-3 0 -4 -3z" fill="#fff7d6" ${st(OUT)}/><path d="M-20 23h8v8h-8zM-8 23h8v8h-8zM4 23h8v8h-8z" fill="#7ad0ff" ${st(IN)}/><path d="M-27 28h-7" ${st(OUT)} fill="none"/><ellipse cx="-36" cy="28" rx="3" ry="9" fill="#f6c93a" ${st(IN)}/><ellipse cx="0" cy="-2" rx="50" ry="22" fill="${a}" ${st(OUT)}/><path d="M-19 -22q-9 20 0 40h38q9 -20 0 -40q-19 -4 -38 0z" fill="${b}" ${st(IN)}/><path d="M-36 -11q9 -8 20 -10" stroke="#fff" stroke-width="${n(3 / s)}" fill="none" opacity=".85"/></g>`; };
const birds = (k = 1, col = INK) => [[0, 0], [16, -9], [30, 3]].map(([x, y]) => `<path d="M${x * k - 7} ${y * k}q3.500 -6 7 0q3.500 -6 7 0" stroke="${col}" stroke-width="${OUT}" fill="none"/>`).join("");
const puff = (x, y, s, col = "#fff", op = 0.85) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" opacity="${op}"><path d="M-34 0q-12 0 -12 -10t13 -10q2 -14 17 -14q10 0 14 8q5 -4 12 -3q11 2 11 12q10 0 10 9t-10 8z" fill="${col}"/></g>`;
const lineCloud = (x, y, s, a = "#fff", b = "#dfe8f5") => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${P.cloud(mk(s), { a, b })}</g>`;
/** A cloud bank edge: bumps rising from y. */
const bank = (W, y, amp, seed, fill, thick = 400) => { const R = rng(seed); let d = `M-30 ${n(y)}`, x = -30; while (x < W + 30) { const st = (46 + R() * 70) * (amp / 26); d += `q${n(st / 2)} ${n(-amp * (0.7 + R() * 0.9))} ${n(st)} 0`; x += st; } return `<path d="${d}V${n(y + thick)}H-30z" fill="${fill}"/>`; };


/* ---------- the road's own deck in each world, seen on both sides of the road ---------- */
const ribs = (pts, step, wd, col = INK, sw = IN, shift = 0) => `<path d="${every(pts, step, step / 2).map(([x, y, nx, ny]) => `M${n(x - nx * wd / 2 - ny * shift)} ${n(y - ny * wd / 2 + nx * shift)}L${n(x + nx * wd / 2 + ny * shift)} ${n(y + ny * wd / 2 - nx * shift)}`).join("")}" stroke="${col}" stroke-width="${sw}" fill="none"/>`;
const heart = "M0 5C-9 -1 -5 -7 0 -3C5 -7 9 -1 0 5z", diamond = "M0 -7L5 0L0 7L-5 0z", spade = "M0 -7C9 0 5 6 1 3L3 7H-3L-1 3C-5 6 -9 0 0 -7z";
function deck(w, pts, pw, q) {
	if (pts.length < 2) return "";
	const d = poly(pts), sides = (off, fn) => [1, -1].map((sd) => fn(offset(pts, sd * off), sd)).join("");
	if (w === 0) return rope(d, pw + 20 * q, "#c98350") + `<path d="${d}" fill="none" stroke="#ffb3d6" stroke-width="${n(pw + 13 * q)}"/>` + sides(pw / 2 + 4.5 * q, (o, sd) => every(o, 15, sd > 0 ? 4 : 11).map(([x, y, nx, ny], i) => { const a = (i * 2.4 + sd) % 3; return `<path d="M${n(x)} ${n(y)}l${n(Math.cos(a) * 4)} ${n(Math.sin(a) * 4)}" stroke="${SPR[(i + 2) % 5]}" stroke-width="2.6"/>`; }).join(""));
	if (w === 1) return sides(pw / 2 + 10 * q, (o) => rope(poly(o), 4, "#8a4a22")) + rope(d, pw + 16 * q, "#c98f4e") + ribs(pts, 11, pw + 16 * q) + sides(pw / 2 + 10 * q, (o) => every(o, 46 * q, 8).map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(4 * q)}" fill="#f5e2b8" stroke="${INK}" stroke-width="${OUT}"/>`).join(""));
	if (w === 2) return rope(d, pw + 8 * q, "#ffe9b8") + ribs(pts, 12, pw + 8 * q) + sides(pw / 2 + 8 * q, (o) => rope(poly(o), 6 * q, "#e0483c") + every(o, 62 * q, 20).map(([x, y, nx, ny]) => `<path d="M${n(x - nx * 3 * q)} ${n(y - ny * 3 * q)}L${n(x + nx * 3 * q)} ${n(y + ny * 3 * q)}" stroke="#ffd23e" stroke-width="${n(7 * q)}"/>`).join("")); // two long chopsticks
	if (w === 3) { const o0 = pw / 2 + 1, bw = 5.6 * q; let s = rope(d, pw + bw * 6 + 2, "#fff"); [["#f0412f", 2.5], ["#f9a93a", 1.5], ["#ffe14a", 0.5], ["#7ad0ff", -0.5], ["#3f6fe8", -1.5], ["#9a7cf0", -2.5]].forEach(([c, k]) => { s += `<path d="${poly(offset(pts, k > 0 ? o0 + bw * k : -o0 + bw * k))}" fill="none" stroke="${c}" stroke-width="${n(bw + 0.8)}"/>`; }); return s; }
	if (w === 4) return rope(d, pw + 24 * q, "#33235a") + sides(pw / 2 + 6.5 * q, (o) => every(o, 13 * q).map(([x, y, nx, ny]) => `<path d="M${n(x - ny * 3 * q)} ${n(y + nx * 3 * q)}L${n(x + ny * 3 * q)} ${n(y - nx * 3 * q)}" stroke="#fff" stroke-width="${n(5.6 * q)}"/>`).join("")); // a film strip
	if (w === 5) return rope(d, pw + 18 * q, "#fff7d6") + sides(pw / 2 + 5 * q, (o) => `<path d="${poly(o)}" fill="none" stroke="#f0412f" stroke-width="${n(6 * q)}" stroke-dasharray="${n(11 * q)} ${n(11 * q)}"/>`); // lighthouse stripes
	if (w === 6) return every(pts, 11 * q, 4).map(([x, y, nx, ny], i) => { const a = pw / 2 + (11 + (i * 5) % 6) * q, b = pw / 2 + (11 + (i * 7 + 4) % 6) * q; const bar = (e) => `M${n(x - nx * (a + e))} ${n(y - ny * (a + e))}L${n(x + nx * (b + e))} ${n(y + ny * (b + e))}`; return `<path d="${bar(OUT)}" stroke="${INK}" stroke-width="${n(9.4 * q + IN * 2)}" stroke-linecap="butt"/><path d="${bar(0)}" stroke="${i % 3 ? "#ffd45a" : "#f8bd3a"}" stroke-width="${n(9.4 * q)}" stroke-linecap="butt"/>`; }).join(""); // chips, side by side
	if (w === 7) return every(pts, 30 * q, 14 * q).map(([x, y, nx, ny], i) => { const a = Math.atan2(ny, nx) * 57.3 + (i % 2 ? 7 : -7), hw = pw / 2 + 15 * q, hh = 17 * q, red = i % 2, pip = [heart, spade, diamond, spade][i % 4]; return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})"><rect x="${n(-hw)}" y="${n(-hh)}" width="${n(hw * 2)}" height="${n(hh * 2)}" rx="${n(4 * q)}" fill="#fffaf0" stroke="${INK}" stroke-width="${OUT}"/>${[-1, 1].map((k) => `<path transform="translate(${n(k * (hw - 7 * q))} 0) scale(${n(0.85 * q)})" d="${pip}" fill="${red ? "#3a2560" : "#e0384f"}"/>`).join("")}</g>`; }).join(""); // playing cards
	if (w === 8) return rope(d, pw + 18 * q, "#ffd83a") + ribs(pts, 15 * q, pw + 18 * q, INK, n(5.5 * q), 5 * q) + sides(pw / 2 + 10 * q, (o) => rope(poly(o), 2.6, "#8fa3c9", IN));
	return rope(d, pw + 20 * q, "#6747c4") + ribs(pts, 13, pw + 20 * q, INK, IN) + sides(pw / 2 + 10 * q, (o) => rope(poly(o), 4 * q, "#f6c93a", IN) + every(o, 58 * q, 24).map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(5 * q)}" fill="#c9b6ff" stroke="${INK}" stroke-width="${OUT}"/>`).join(""));
}

/* ---------- scenery islets ---------- */
/* Per world: what stands on each floating islet: [prop, x, y, scale] in units of the islet's radius (x, y) and of a 46 px islet (scale). The first ones get the best places. */
const SETS = [
	[[["boombox", 0, 0.12, 1.1]], [["donutSign", 0, 0.12, 0.8]], [["speaker", -0.4, 0.05, 0.85], ["cone", 0.42, 0.2, 0.9]], [["skate", 0, 0.15, 1.2]], [["bench", 0, 0.12, 1]]],
	[[["tent", -0.12, 0.15, 1], ["lantern", 0.66, 0.2, 0.8]], [["pine", -0.35, 0.05, 1], ["pine", 0.35, 0.16, 0.75]], [["campfire", 0, 0.18, 1]], [["woodpile", 0, 0.14, 1.1]], [["signpost", -0.3, 0.1, 0.9], ["backpack", 0.4, 0.2, 0.9]]],
	[[["boat", 0, 0.14, 1.25]], [["lanternPost", -0.45, 0.05, 0.95], ["noodleBox", 0.3, 0.2, 1]], [["soupPot", 0, 0.16, 1.05]], [["reeds", -0.5, 0.1, 0.9], ["bowl", 0.25, 0.2, 1]], [["table", 0.1, 0.05, 1], ["stool", -0.55, 0.28, 0.7]], [["mooringPost", 0.45, 0.08, 1], ["crate", -0.25, 0.18, 1]]],
	[[["tree", 0, 0.14, 1]], [["beehive", 0, 0.14, 1]], [["cart", 0, 0.15, 1]], [["haybale", -0.3, 0.05, 0.9], ["basket", 0.45, 0.22, 0.8]], [["sapling", -0.35, 0.05, 1], ["fence", 0.35, 0.22, 0.8]]],
	[[["backdrop", 0, -0.08, 0.62], ["stool", 0, 0.24, 0.7]], [["softbox", -0.42, 0.05, 0.72], ["cube", 0.38, 0.2, 0.9]], [["tripod", -0.32, 0.1, 1], ["photo", 0.44, 0.18, 0.85]], [["umbrella", 0.1, 0.12, 0.85]], [["film", 0, 0.16, 1.15]], [["lens", 0, 0.14, 1.25]]],
	[[["sailboat", 0, 0.16, 1.1]], [["hut", 0, 0.14, 0.95]], [["buoy", 0.35, 0.14, 0.95], ["rock", -0.4, 0.14, 0.8]], [["rowboat", 0, 0.18, 1.1]], [["anchor", -0.35, 0.1, 0.9], ["lantern", 0.4, 0.18, 1]]],
	[[["burger", 0, 0.16, 1.2]], [["dinerSign", -0.42, 0.05, 0.85], ["ketchup", 0.28, 0.12, 0.8], ["mustard", 0.62, 0.2, 0.8]], [["fryBox", 0, 0.14, 1.15]], [["milkshake", 0.35, 0.1, 0.95], ["stool", -0.35, 0.18, 0.95]], [["soda", -0.32, 0.08, 0.85], ["tomato", 0.4, 0.18, 0.95]], [["friesFence", 0, -0.02, 0.95], ["pickle", 0.1, 0.32, 0.9]]],
	[[["cardhouse", 0, 0.18, 1.1]], [["rabbit", 0, 0.16, 1.05]], [["wandSign", -0.42, 0.05, 0.75], ["dice", 0.38, 0.18, 1]], [["trunk", 0, 0.12, 1.05]], [["spotlight", -0.38, 0.1, 0.85], ["card", 0.42, 0.18, 0.85]], [["hat", -0.1, 0.14, 1], ["wand", 0.68, 0.1, 0.7]]],
	[[["tower", 0, 0.1, 0.95]], [["transformer", 0, 0.14, 1]], [["coil", -0.38, 0.08, 0.9], ["battery", 0.42, 0.18, 0.85]], [["pylon", 0, 0.12, 0.85]], [["drum", -0.3, 0.08, 1], ["cone", 0.45, 0.2, 0.9]]],
	[[["pavilion", 0, 0.14, 0.95]], [["turret", 0, 0.12, 0.9]], [["well", 0, 0.16, 1]], [["topiary", -0.42, 0.08, 0.9], ["topiary", 0.42, 0.08, 0.9]], [["banner", -0.4, 0.08, 0.85], ["shield", 0.36, 0.18, 0.9]]],
];
const BALLOONS = [["#35bfb1", "#ffe14a"], ["#f0412f", "#fff7d6"], ["#e0483c", "#ffd23e"], ["#7fcf62", "#fff7d6"], ["#ff9ccb", "#7a52cf"], ["#3f6fe8", "#fff7d6"], ["#f9a93a", "#7cc152"], ["#d3345a", "#fffaf0"], ["#9a7cf0", "#ffe14a"], ["#ff9ccb", "#fff7d6"]];
const hits = (a, b, d = 0) => a[0] - d < b[2] && b[0] - d < a[2] && a[1] - d < b[3] && b[1] - d < a[3];
/** Free places for the scenery of world w: boxes that keep clear of the road, stops (and Slice on them), islands, lairs, labels, bosses and each other. */
function spots(ctx, w, wants) {
	const { W, stops, lairs, path, pick, size, bp } = ctx, { u, q } = geo(pick), [top, low] = ctx.band(w), bottom = w ? low : path.pts[0][1] + 30, R = rng(w * 7 + 3), ir = size.stop[0] * 1.72, pw = size.path;
	const near = (y) => y > top - 500 && y < bottom + 500, solid = [];
	for (const l of lairs) if (near(l.y)) { solid.push([l.x - u - 4, l.y - u * RY, l.x + u + 4, l.y + u * 0.62], [l.x - u * 0.8, l.y, l.x + u * 0.8, l.y + u * 1.12]); if (l.box) solid.push([l.box[0], l.box[1], l.box[0] + l.box[2], l.box[1] + l.box[3]]); if (l.labelAt) solid.push([l.labelAt.x - 90, l.labelAt.y - 24, l.labelAt.x + 90, l.labelAt.y + 24]); }
	for (const t of stops) if (!t.boss && near(t.y)) solid.push([t.x - ir * 1.5, t.y - ir * 0.8, t.x + ir * 1.5, t.y + ir * 1.15], [t.x - size.hero * 0.5, t.y - size.hero * 1.05, t.x + size.hero * 0.5, t.y]);
	if (w === LAST) { const mx = W * pick({ phone: 0.82, tablet: 0.84, desktop: 0.82 }), my = Math.max(90 * q, lairs[w].y - 250 * q); solid.push([mx - 60 * q, my - 60 * q, mx + 60 * q, my + 60 * q]); } // the moon
	const s0 = path.pts[0]; solid.push([s0[0] - 60, s0[1] - 60, s0[0] + 60, s0[1] + 60]);
	const road = path.pts.filter((p, i) => i % 3 === 0 && p[1] > top - 120 && p[1] < bottom + 120), mid = bp === "desktop" || bp === "wide", x0 = mid ? W * 0.13 : 4, x1 = W - x0, out = [], half = pw / 2 + 12 * q;
	for (const [rw, up, dn, fill] of wants) {
		let best = null, score = 0;
		for (let i = 0; i < (fill ? 480 : 420); i++) {
			const x = x0 + rw + R() * (x1 - x0 - rw * 2), y = top + up + 4 + R() * (bottom - top - up - dn - 8), b = [x - rw, y - up, x + rw, y + dn];
			if (solid.some((o) => hits(b, o, 5 * q))) continue;
			if (out.some((o) => o && hits(b, o[2], 12 * q))) continue;
			let near2 = 1e9; for (const p of road) { const dx = Math.max(b[0] - p[0], 0, p[0] - b[2]), dy = Math.max(b[1] - p[1], 0, p[1] - b[3]); near2 = Math.min(near2, Math.hypot(dx, dy)); if (near2 < half + 4) break; }
			if (near2 < half + 4) continue;
			let apart = 260 * q; for (const o of out) if (o) apart = Math.min(apart, Math.hypot(o[0] - x, o[1] - y));
			let room = fill ? Math.min(near2, apart - rw * 2) : 0; if (fill) for (const o of solid) room = Math.min(room, Math.hypot(Math.max(b[0] - o[2], 0, o[0] - b[2]), Math.max(b[1] - o[3], 0, o[1] - b[3])));
			const v = fill ? room : apart + Math.min(60, near2 - half) * 0.4 - (mid ? Math.max(0, Math.abs(x - W / 2) - W * 0.25) * 0.5 : 0); if (v > score) { score = v; best = [x, y, b]; }
		}
		out.push(best);
	}
	return out;
}
/** More to stand on the smaller islets of tablets and computers, where one world shows many at once. */
const EXTRA = [
	[[["vinyl", 0, 0.12, 1.1]], [["soda", 0, 0.14, 1.1]], [["spotlight", 0, 0.14, 1]], [["cone", 0, 0.14, 1.1]], [["speaker", 0, 0.12, 0.85]]],
	[[["log", 0, 0.12, 1]], [["stump", 0, 0.14, 1.1]], [["kettle", 0, 0.16, 1]], [["lantern", 0, 0.12, 1.1]], [["rocks", 0, 0.14, 1]], [["backpack", 0, 0.14, 1.1]]],
	[[["crate", -0.1, 0.14, 1.2]], [["mooringPost", -0.32, 0.1, 1.1], ["mooringPost", 0.32, 0.16, 1.1]], [["bowl", 0, 0.16, 1.15]], [["noodleBox", 0, 0.16, 1.15]], [["lanternPost", 0, 0.12, 1]], [["reeds", -0.25, 0.08, 1], ["reeds", 0.25, 0.18, 0.85]], [["stool", 0, 0.14, 1.2]]],
	[[["wateringCan", 0, 0.14, 1.1]], [["crate", 0, 0.14, 1.1]], [["basket", 0, 0.14, 1.1]], [["haybale", 0, 0.14, 1.1]], [["sapling", 0, 0.12, 1.1]], [["fence", 0, 0.14, 1]]],
	[[["cube", -0.28, 0.06, 1.1], ["cube", 0.28, 0.2, 0.85]], [["lens", 0, 0.14, 1.2]], [["photo", 0, 0.14, 1.05]], [["tripod", 0, 0.14, 1.05]], [["softbox", 0, 0.12, 0.74]], [["stool", 0, 0.14, 1.2]]],
	[[["rocks", 0, 0.14, 1]], [["crate", 0, 0.14, 1.1]], [["post", 0, 0.14, 1.1]], [["buoy", 0, 0.14, 1]], [["anchor", 0, 0.12, 1.1]], [["lantern", 0, 0.14, 1.2]]],
	[[["tomato", -0.3, 0.08, 1.1], ["tomato", 0.3, 0.18, 0.95]], [["ketchup", -0.25, 0.1, 0.95], ["mustard", 0.25, 0.16, 0.95]], [["milkshake", 0, 0.14, 1.1]], [["soda", 0, 0.14, 0.95]], [["dinerSign", 0, 0.12, 0.9]], [["stool", 0, 0.14, 1.2]]],
	[[["footlight", 0, 0.12, 1.2]], [["dice", -0.28, 0.08, 1.1], ["dice", 0.28, 0.18, 0.9]], [["card", -0.25, 0.1, 0.95], ["card", 0.28, 0.18, 0.85]], [["wand", 0, 0.12, 0.9]], [["hat", 0, 0.16, 1.2]], [["wandSign", 0, 0.12, 0.8]], [["spotlight", 0, 0.14, 1]]],
	[[["gauge", 0, 0.12, 1]], [["lamp", 0, 0.12, 1]], [["console", 0, 0.14, 1]], [["battery", 0, 0.14, 1.1]], [["cone", 0, 0.14, 1.1]], [["drum", 0, 0.12, 1.1]], [["coil", 0, 0.12, 1]]],
	[[["torch", -0.36, 0.1, 0.9], ["torch", 0.36, 0.1, 0.9]], [["stanchion", 0, 0.14, 1]], [["hedge", 0, 0.14, 1]], [["shield", 0, 0.14, 1.2]], [["banner", 0, 0.12, 1]]],
];
/** All of a world's little islets, near ones and hazy ones: where they float and what stands on them. No prop is ever used twice close by. Worked out once per layout. */
const plans = new WeakMap();
function plan(ctx, w) {
	if (!plans.has(ctx.path)) plans.set(ctx.path, []); const kept = plans.get(ctx.path); if (kept[w]) return kept[w];
	const { W, pick, bp } = ctx, { q } = geo(pick), phone = bp === "phone", side = bp === "desktop" || bp === "wide", r0 = phone ? 33 : side ? 50 * q : 46 * q, sets = SETS[w], [top, bottom] = ctx.band(w);
	const list = sets.map((set, i) => ({ r: r0 * (i === 0 ? 1.18 : i % 2 ? 1 : 0.9), set })), more = phone ? [] : Array.from({ length: side ? 7 : 6 }, (_, i) => ({ r: r0 * [1, 0.86, 0.78, 0.9][i % 4], more: true }));
	const flyers = [{ fly: "balloon", s: 0.6 * q }, { fly: "ship", s: 0.6 * q }, { fly: "balloon2", s: 0.46 * q }], all = [...list.slice(0, 3), flyers[0], ...list.slice(3), flyers[1], ...more, flyers[2]];
	const at2 = spots(ctx, w, all.map((o) => (o.fly === "ship" ? [64 * o.s, 28 * o.s, 42 * o.s] : o.fly ? [44 * o.s, 116 * o.s, 4] : [o.r * 1.04, o.r * (w === 4 && o.set?.[0][0] === "backdrop" ? 1.85 : w === 8 && o.set?.[0][0] === "tower" ? 2.5 : 1.72), o.r * 1.05, o.more])));
	const near = all.map((o, i) => ({ ...o, i, x: at2[i]?.[0], y: at2[i]?.[1] })).filter((o) => o.x !== undefined), far = [];
	if (side) for (let i = 0; i < 4; i++) { const sd = (i + w) % 2 ? 1 : -1; far.push({ r: (58 + (i * 37 + w * 23) % 30) * q / 1.35, sd, i, far: true, x: W / 2 + sd * W * (0.43 + 0.01 * (i % 2)), y: top + (bottom - top) * (0.14 + i * 0.24) }); }
	const isl = [...near.filter((o) => !o.fly), ...far], choice = [...EXTRA[w], ...sets.filter((t) => t[0][0] !== "backdrop")], used = new Map();
	for (const o of isl) if (!o.set) { // the set whose props are furthest away from here, and least used so far; hazy islands slide a little against the near ones, so height counts less
		let best = -1; for (const c of choice) { let d = 1400; for (const e of isl) if (e.set && e !== o && e.set.some((a) => c.some((b) => a[0] === b[0]))) d = Math.min(d, Math.hypot(e.x - o.x, Math.max(0, Math.abs(e.y - o.y) - (o.far || e.far ? 160 : 0)))); d -= (used.get(c) ?? 0) * 200; if (d > best) { best = d; o.set = c; } }
		o.set ??= choice[0]; used.set(o.set, (used.get(o.set) ?? 0) + 1);
	}
	return (kept[w] = { near, far });
}
const dress = (ctx, w, o) => o.set.map(([name, dx, dy, sc]) => ctx.prop(MODS[w].props[name], dx * o.r, dy * o.r, sc * o.r / 46)).join("");
/** Far things take on the colour of the sky. Every colour is mixed, nothing is see-through. */
const hazed = (svg, col, k, night) => svg.replace(/"#([0-9a-f]{6}|[0-9a-f]{3})"/gi, (_, h) => {
	const full = h.length === 3 ? `#${[...h].map((c) => c + c).join("")}` : `#${h}`; if (!night) return `"${mix(full, col, k)}"`;
	const v = parseInt(full.slice(1), 16), lum = ((v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; // gold and violet mix to grey, so at night far things turn moonlit violet instead
	return `"${mix(full, mix("#2a2470", "#b3a6f2", lum), 0.82)}"`;
});
function scenery(ctx, w) {
	let s = "";
	for (const o of [...plan(ctx, w).near].sort((a, b) => a.y - b.y)) { const { x, y, i } = o;
		if (o.fly === "ship") { s += `<g transform="translate(${n(x)} ${n(y)})"><g class="sk-ship">${airship(BALLOONS[(w + 3) % 10][0], BALLOONS[(w + 3) % 10][1], o.s)}</g></g>`; continue; }
		if (o.fly) { const [a, b] = BALLOONS[(w + (o.fly === "balloon" ? 0 : 5)) % 10]; s += at(x, y, balloon(a, b, o.s), "a-bob", `--d:${n(4 + i * 0.3)}s`); continue; }
		s += `<g class="sk-islet" data-set="${w} ${o.set.map((e) => e[0]).join(" ")}">` + at(x, y, island(w, 0, 0, o.r, { small: true, seed: i + 2, tip: (i % 2 ? 1 : -1) * o.r * 0.2 }) + dress(ctx, w, o), i < 3 ? "a-bob" : "", `--d:${n(4.4 + i * 0.7)}s;--o:${-i}s`) + "</g>";
	}
	return s;
}

export default {
	id: "skyway10", title: "Skyway Islands", config: "v2", sky: SKY[2],
	lairs: BY,
	layout(W, H, { bp, pick, size, col }) {
		K = size.k ?? 1; PU = Math.min(138, Math.round(W * 0.395));
		const { u, S } = geo(pick), SS = S * K, phone = bp === "phone", side = bp === "desktop" || bp === "wide", U = pick({ phone: 1050, tablet: 1260, desktop: Math.round(940 * K) }), ry = u * RY;
		// computers: everything you walk on fills the middle half, a little left on small windows so that the PLAY card never covers the road
		const mid = side ? W * Math.min(0.5, (W - 470) / W - 0.175) : W / 2, reach = side ? W * 0.25 : W / 2 - (phone ? 62 : size.margin + size.stop[0] + 30), fx = (f) => Math.round(mid + (f * 2 - 1) * reach);
		const swing = side ? Math.max(0, W * 0.27 - u * 0.62) : Math.max(0, W / 2 - u - 6), lx = PLAN.map((p) => Math.round(mid + p.at * swing)), up = (w) => MODS[w].anchor[1] * SS;
		const y = []; y[LAST] = Math.round(up(LAST) + pick({ phone: 190, tablet: 220, desktop: 230 })); for (let w = LAST - 1; w >= 0; w--) y[w] = Math.round(y[w + 1] + U * PLAN[w + 1].tall);
		const base = y[0] + U * 1.0, height = Math.round(y[0] + U * (1 - ROWS[0]) + pick({ phone: 250, tablet: 370, desktop: 200 * K })), o = { under: true };
		const route = [via(fx(phone ? 0.86 : 0.8), y[0] + U * (1 - ROWS[0]) + pick({ phone: 78, tablet: 96, desktop: 70 * K }))];
		for (let w = 0; w <= LAST; w++) {
			const c = PLAN[w], from = w ? y[w - 1] : base, h = from - y[w];
			if (w === 7) route.push(via(lx[6] - u * 0.7, y[6] - 2, o), via(lx[6] - u * 1.01, y[6] - ry * 0.5, o), via(lx[6] - u * 1.03, y[6] - up(6) * 0.95, o)); // out over the left rim, well clear of the burger sign
			else if (w) { const p = w - 1, sg = -PLAN[p].en; route.push(via(lx[p] + sg * u * 0.74, y[p] - ry * 0.55, o), via(lx[p] + sg * u * (side ? 0.62 : 0.64), y[p] - up(p) + 4, o)); }
			const sg = w ? -PLAN[w - 1].en : 0, out = w ? (lx[w - 1] + sg * u * (w === 7 ? 0.98 : 0.62)) * sg : 0; // the first match is never inside the road's way out, or the road would curl
			ROWS.forEach((r, j) => { const x = fx(c.f[j]); route.push(stop(Math.round(side && w && j === 0 ? Math.max(x * sg, out + 16 * K) * sg : x), from - h * r, o)); });
			route.push(via(lx[w] + c.en * u * 0.96, y[w] + 10, o), lair(lx[w], y[w], o));
		}
		return { height, route, lairScale: S };
	},
	scenery: {
		/* far: the sky, one colour a world, joined by cloud decks; each with its own weather; hazy islands far out at the sides */
		back: { parallax: 0.6, world(ctx, w) {
			const { W, H, ly, band, lairs, pick, bp } = ctx, { q } = geo(pick), R = rng(w * 31 + 11), [t0, b0] = band(w), t = w === LAST ? -20 : ly(t0), b = w === 0 ? H + 20 : ly(b0) + 60 * q, h = b - t, col = SKY[w], phone = bp === "phone", side = bp === "desktop" || bp === "wide"; let s = "";
			if (w < LAST) s += bank(W, t - 24 * q, 30 * q, 31 + w, mix(col, "#fff", w > 6 ? 0.4 : 0.6), 60 * q) + bank(W, t, 24 * q, 51 + w, col, 60 * q);
			s += `<rect x="0" y="${n(t)}" width="${W}" height="${n(h)}" fill="${col}"/>`;
			const pale = mix(col, "#fff", w > 7 ? 0.22 : 0.5), sx = W * (PLAN[w].at > 0 ? 0.2 : 0.8), sy = ly(lairs[w].y) + 30;
			const spread = (N, fn) => { for (let i = 0; i < N; i++) s += fn(((i * 0.618 + R() * 0.15) % 1) * W, t + h * (i + 0.2 + R() * 0.6) / N, i); }, N = phone ? 12 : 26;
			if (w === 0) spread(N * 2, (x, y, i) => { const a = R() * 3; if (y > ly(lairs[0].y) - 40) return i % 2 && Math.abs(x - lairs[0].x) > geo(pick).u * 1.1 ? sparkle(x, y, 5 * q, "#fff") : ""; return `<path d="M${n(x)} ${n(y)}l${n(Math.cos(a) * 7 * q)} ${n(Math.sin(a) * 7 * q)}" stroke="${["#fff", "#ff9ccb", "#ffe9a6", "#c9b6ff"][i % 4]}" stroke-width="${n(3.4 * q)}" stroke-linecap="round"/>`; });
			if (w === 1) s += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(96 * q)}" fill="#fff0c9"/><circle cx="${n(sx)}" cy="${n(sy)}" r="${n(66 * q)}" fill="#fff9e6"/>`;
			if (w === 2) spread(phone ? 6 : 12, (x, y) => { const r = (13 + R() * 9) * q; return `<path d="M${n(x - r * 3)} ${n(y + r)}h${n(r * 3)}a${n(r)} ${n(r)} 0 1 0 ${n(-r)} ${n(-r)}a${n(r * 0.5)} ${n(r * 0.5)} 0 0 0 ${n(r)} 0M${n(x - r * 2)} ${n(y + r * 1.6)}h${n(r * 4)}" fill="none" stroke="${mix(col, "#fff", 0.62)}" stroke-width="${n(5 * q)}" stroke-linecap="round"/>`; }); // curly noodle wind
			if (w === 3) spread(N, (x, y, i) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${Math.round(R() * 180)}) scale(${n(q)})" d="M-8 0q8 -8 16 0q-8 8 -16 0z" fill="${i % 3 ? "#a5dfb4" : "#ffc2cf"}"/>`);
			if (w === 4) spread(phone ? 10 : 20, (x, y, i) => { const r = (10 + R() * 26) * q; return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${i % 3 === 0 ? "#ffd3f3" : "#f6efff"}" opacity=".75"/>`; }); // soft studio lights
			if (w === 5) spread(N, (x, y) => `<path d="M${n(x)} ${n(y)}q${n(8 * q)} ${n(-6 * q)} ${n(16 * q)} 0t${n(16 * q)} 0" fill="none" stroke="#cfe0ff" stroke-width="${n(3 * q)}" stroke-linecap="round"/>`);
			if (w === 6) { const r = 104 * q; let ray = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.1; ray += `M${n(sx + Math.cos(a - 0.09) * r * 1.25)} ${n(sy + Math.sin(a - 0.09) * r * 1.25)}L${n(sx + Math.cos(a) * r * 1.75)} ${n(sy + Math.sin(a) * r * 1.75)}L${n(sx + Math.cos(a + 0.09) * r * 1.25)} ${n(sy + Math.sin(a + 0.09) * r * 1.25)}z`; } s += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(r)}" fill="#ffb28f"/><circle cx="${n(sx)}" cy="${n(sy)}" r="${n(r * 0.72)}" fill="#ffdf9e"/><path d="${ray}" fill="#ffb28f"/>`; } // sunset
			if (w === 7) { spread(N, (x, y, i) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${Math.round(R() * 40 - 20)}) scale(${n((1.3 + R()) * q)})" d="${[heart, spade, diamond][i % 3]}" fill="${i % 2 ? "#b9a3ec" : "#937ad2"}"/>`); spread(phone ? 8 : 16, (x, y) => sparkle(x, y, (3 + R() * 3) * q, "#ffe9a6")); }
			if (w === 8) { spread(phone ? 5 : 9, (x, y) => puff(x, y, 1.5 * q, "#5f90b2", 1)); spread(N, (x, y) => `<path d="M${n(x)} ${n(y)}l${n(-5 * q)} ${n(16 * q)}" stroke="#9cc6df" stroke-width="${n(3 * q)}" stroke-linecap="round"/>`); }
			if (w === 9) {
				spread(phone ? 4 : 7, (x, y) => puff(x, y, (0.9 + R() * 1.1) * q * (phone ? 1 : 1.3), pale, 1));
				spread(phone ? 46 : 100, (x, y, i) => { const r = (2.5 + R() * 4.5) * q; return at(x, y, i % 3 === 0 ? sparkle(0, 0, r, i % 2 ? "#fff" : "#ffe9a6") : `<circle r="${n(r * 0.35)}" fill="#fff"/>`, i % 12 === 0 ? "a-twinkle" : "", `--d:${n(1.6 + R() * 2.4)}s`); });
				const mx = W * pick({ phone: 0.82, tablet: 0.84, desktop: 0.82 }), my = Math.max(90 * q, ly(lairs[9].y) - 250 * q), mr = 34 * q; s += at(mx, my, `<circle r="${n(mr * 1.5)}" fill="#5a52b8" opacity=".6"/><circle r="${n(mr)}" fill="#fff6c9" stroke="${INK}" stroke-width="${OUT}"/><circle cx="${n(mr * 0.38)}" cy="${n(-mr * 0.22)}" r="${n(mr * 0.86)}" fill="${SKY[9]}"/>`);
				s += `<g class="sk-shoot" opacity="0"><path d="M${n(W * 0.2)} ${n(my + 20)}l-46 -22" stroke="#fff" stroke-width="3" fill="none"/>${sparkle(W * 0.2, my + 20, 7, "#ffe9a6")}</g>`;
			}
			if (w < 8) spread(phone ? 4 : 7, (x, y) => puff(x, y, (0.9 + R() * 1.1) * q * (phone ? 1 : 1.3), pale, 1));
			if (w === 0) s += bank(W, H - 150 * q, 44 * q, 77, mix(SKY[0], "#fff", 0.6), 600) + bank(W, H - 96 * q, 36 * q, 78, FLOOR, 600);
			// hazy islands far out at the sides (computers only: on a phone and a tablet the road needs the room)
			if (side) for (const o of plan(ctx, w).far) s += `<g class="sk-far" data-set="${w} ${o.set.map((e) => e[0]).join(" ")}">` + hazed(at(o.x, ly(o.y), island(w, 0, 0, o.r, { seed: o.i + 4, small: true, tip: o.sd * o.r * 0.2 }) + dress(ctx, w, o)), mix(col, "#ffffff", w > 7 ? 0.12 : 0.25), 0.4, w === LAST) + "</g>";
			return s;
		} },
		/* the decks of the road, the island, and the scenery islets */
		ground: { world(ctx, w) {
			const { W, lairs, stops, path, pick, size } = ctx, { u, q } = geo(pick), l = lairs[w], from = w ? stops.find((t) => t.world === w - 1 && t.boss).len : 0, to = stops.find((t) => t.world === w && t.boss).len;
			let s = scenery(ctx, w);
			s += deck(w, path.pts.filter((p) => p[2] >= from && p[2] <= to), size.path, q) + island(w, l.x, l.y + 2, u, { tip: TIP[w] * u, seed: w + 1 });
			const extra = { 2: ["stool", "crate"], 4: ["cube", "film"], 6: ["tomato", "pickle"], 7: ["dice", "dice"] }[w]; if (extra && ctx.bp !== "phone") extra.forEach((name, i) => { s += ctx.prop(MODS[w].props[name], l.x + (i ? 0.52 : -0.52) * u, l.y + u * 0.41, u / 260); }); // small things on the front of the four new islands
			return s;
		} },
		/* over the road: the stop islets, so the road always runs behind them */
		props: { world(ctx, w) {
			const { stops, path, pick, size } = ctx, { q } = geo(pick), ir = size.stop[0] * 1.72; let s = "";
			if (w === 0) s += island(0, path.pts[0][0], path.pts[0][1] + 3, 30 * q, { small: true, seed: 2 }) + `<path d="M${n(path.pts[0][0])} ${n(path.pts[0][1])}v${n(-34 * q)}l${n(20 * q)} ${n(8 * q)}l${n(-20 * q)} ${n(8 * q)}" fill="#ff5a36" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/>`;
			stops.forEach((t, i) => { if (t.boss || t.world !== w) return; s += w === 3 ? cloudPad(t.x, t.y + 4, ir * 1.1) : island(w, t.x, t.y + 3, ir, { small: true, seed: i + 3, tip: (i % 2 ? 1 : -1) * ir * 0.2 }); });
			return s;
		} },
		/* near: only the cloud floor under the start; flying clouds would pass over the road and the scenery */
		front: { parallax: 1.18, world(ctx, w) {
			const { W, H, pick } = ctx, { q } = geo(pick); let s = "";
			if (w === 0) s += bank(W, H - 30 * q, 34 * q, 99, "#fff", 200);
			return s;
		} },
	},
	animateWorld(w, q, gsap, { zone, band, lairs }) {
		const [a, b] = band(w), ships = q(".sk-ship"), sh = q(".sk-shoot");
		if (ships.length) zone(a, b, () => gsap.to(ships, { x: 5, y: -4, duration: 4, yoyo: true, repeat: -1, ease: "sine.inOut" }));
		if (sh.length) zone(0, lairs[w].y + 300, () => gsap.timeline({ repeat: -1, repeatDelay: 5 }).fromTo(sh, { x: -80, y: -40, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.5, ease: "power1.in" }).to(sh, { x: 70, y: 34, opacity: 0, duration: 0.5, ease: "power1.out" }));
	},
};
