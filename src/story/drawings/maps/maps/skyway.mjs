/* SKYWAY ISLANDS: six floating islands climbing from warm dawn clouds to a starry night, every join a different crossing.

   Six composition ideas for the concept:
   1. Ladder of saucers: six equal round islands stacked in one column, ropes between. Clear, but it is the old map with holes in it.
   2. Spiral staircase: islands wind round an invisible tower, path always turning the same way. Reads well on desktop, becomes a zigzag on a phone.
   3. One giant broken island: the six worlds are shards of one land drifting apart. Strong story, but the shards need to look alike, which kills the per-world silhouettes.
   4. Balloon convoy: every island hangs under its own balloon. One joke told six times.
   5. Weather climb: the sky itself is the journey. Dawn cloud floor, golden afternoon, mint showers, sea-blue mist, storm deck, then night above the clouds; each island is made of its
      world (donut cake with icing drips, red mesa with roots, orchard clod with cherry vines, a floating bowl of sea spilling waterfalls, a riveted machine hull with cables, a crystal
      crown rock) and each gap is crossed a different way (stepping cakes, rope bridge, rainbow, balloon ferry stops, zip line, lightning walkway).
   6. Archipelago chart: flat top-down islands on a sea of cloud, drawn like a treasure map. Loses the undersides, which are the best part of a floating island.
   Picked 5. It is the only one where the big idea shows three ways at once: in each island's underside, in each crossing, and in the sky colour behind them, so a single phone screen
   always shows "which island, how do I get across, how high am I". It also gives uneven left / centre / right placement for free, because bridges want to run diagonally. */
import { via, stop, lair, WORLDS, mix, INK, OUT, IN, rng, n, mk, sparkle, props as P } from "../lib.mjs";
import rink from "../worlds/rink.mjs"; import camp from "../worlds/camp.mjs"; import orchard from "../worlds/orchard.mjs"; import light from "../worlds/light.mjs"; import power from "../worlds/power.mjs"; import castle from "../worlds/castle.mjs";
const MODS = [rink, camp, orchard, light, power, castle];
const SKY = ["#ffd3e3", "#ffe3b3", "#cdf1dc", "#aecaff", "#74a9c9", "#3d3690"], FLOOR = "#fff1e4";
const C = mk(1), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (x, y, s, cls = "", style = "") => `<g transform="translate(${n(x)} ${n(y)})">${cls ? `<g class="${cls}" style="${style}">` : ""}${s}${cls ? "</g>" : ""}</g>`;
/** A line with an ink edge: rope, cable, plank. */
const rope = (d, w, col, edge = OUT) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w + edge * 2)}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}"/>`;
const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${n(p[0])} ${n(p[1])}`).join("");
/** Shift a polyline sideways by d (to the left of travel when d > 0). */
const offset = (pts, d, lift = 0) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [p[0] - dy / L * d, p[1] + dx / L * d - lift]; });
/** Points every `step` px along a polyline: [x, y, nx, ny]. */
const every = (pts, step, start = step / 2) => { const out = []; let acc = -start; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += L; while (acc >= 0 && L) { const t = 1 - acc / L; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / L, (b[0] - a[0]) / L]); acc -= step; } } return out; };

/* ---------- geometry shared by layout and scenery ---------- */
let K = 1; // size.k of the last layout: on computers the engine grows stops, path and lairs by it, so islands and crossings grow too
const geo = (pick) => ({ u: pick({ phone: 138, tablet: 200, desktop: Math.round(184 * K) }), v: pick({ phone: 146, tablet: 190, desktop: 232 }), S: pick({ phone: 0.74, tablet: 1.08, desktop: 1 }), q: pick({ phone: 1, tablet: 1.2, desktop: 0.9 * K }) });
const TIP = [0.3, 0.42, -0.4, 0.4, -0.38, 0]; // where each island's root hangs, so the stop below has air
const RY = 0.5;
/** Island centre: the lair, nudged in so the rim stays on screen. */
const isx = (x, u, W) => clamp(x, Math.min(u + 6, W / 2), Math.max(W - u - 6, W / 2));

/* ---------- island styles: what each one is made of ---------- */
const ST = [
	{ top: "#ffd9ea", lip: "#ff9ccb", lipD: "#e0609f", rock: "#a8643a", rockD: "#7c4323" }, // donut cake
	{ top: "#fcd58c", lip: "#f0a04a", lipD: "#d9772a", rock: "#d9774a", rockD: "#a84a22" }, // red mesa
	{ top: "#b4e68f", lip: "#62bd5f", lipD: "#3fa35a", rock: "#c08a55", rockD: "#8f5c34" }, // orchard clod
	{ top: "#8fb2fb", lip: "#4f7ff0", lipD: "#2548b8", rock: "#9aa0d6", rockD: "#666cab" }, // bowl of sea
	{ top: "#8fe0d6", lip: "#35bfb1", lipD: "#149488", rock: "#6a7da6", rockD: "#44557d" }, // machine hull
	{ top: "#fbe68e", lip: "#f6c93a", lipD: "#e39a12", rock: "#9a7cf0", rockD: "#6747c4" }, // crystal
];
const SPR = ["#fff", "#f6c93a", "#35bfb1", "#3f6fe8", "#ff5d7a"];
function island(w, cx, cy, rx, { tip = 0, small = false, seed = 1, depth = 1 } = {}) {
	const st = ST[w], R = rng(seed * 97 + w * 13 + 5), ry = rx * RY, D = rx * (small ? 0.95 : 0.72) * depth, lip = small ? 6 : Math.max(9, rx * 0.075), bx = cx + tip, by = cy + ry * 0.6 + D;
	const d = small
		? `M${n(cx - rx)} ${n(cy)}Q${n(cx - rx * 0.86)} ${n(cy + D * 0.72)} ${n(bx - rx * 0.1)} ${n(by - 3)}Q${n(bx)} ${n(by + 4)} ${n(bx + rx * 0.1)} ${n(by - 3)}Q${n(cx + rx * 0.86)} ${n(cy + D * 0.72)} ${n(cx + rx)} ${n(cy)}z`
		: `M${n(cx - rx)} ${n(cy)}Q${n(cx - rx * 0.98)} ${n(cy + D * 0.5)} ${n(cx - rx * 0.6)} ${n(cy + ry * 0.5 + D * 0.5)}Q${n(cx - rx * 0.5)} ${n(cy + ry * 0.6 + D * 0.74)} ${n(cx - rx * 0.36 + tip * 0.3)} ${n(cy + ry * 0.6 + D * 0.52)}Q${n(bx - rx * 0.2)} ${n(by - D * 0.12)} ${n(bx - rx * 0.03)} ${n(by - 2)}Q${n(bx)} ${n(by + 4)} ${n(bx + rx * 0.04)} ${n(by - 3)}Q${n(bx + rx * 0.16)} ${n(by - D * 0.2)} ${n(cx + rx * 0.34 + tip * 0.3)} ${n(cy + ry * 0.6 + D * 0.5)}Q${n(cx + rx * 0.5)} ${n(cy + ry * 0.6 + D * 0.7)} ${n(cx + rx * 0.64)} ${n(cy + ry * 0.5 + D * 0.42)}Q${n(cx + rx * 0.98)} ${n(cy + D * 0.46)} ${n(cx + rx)} ${n(cy)}z`;
	const ell = (y, r = rx) => `M${n(cx - r)} ${n(y)}a${n(r)} ${n(r * RY)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r * RY)} 0 1 0 ${n(-r * 2)} 0z`;
	const front = (f) => { const a = Math.PI * f; return [cx - Math.cos(a) * rx, cy + lip + Math.sin(a) * ry]; }; // f 0..1 along the front rim, left to right
	let under = "", face = "", mid = "";
	const hang = (f, len) => { const [x, y] = front(f); return [x, y + D * (small ? 0.25 : 0.3), len]; };
	if (w === 0) { // icing drips and sprinkles
		for (const f of small ? [0.3, 0.62] : [0.1, 0.24, 0.4, 0.57, 0.72, 0.9]) { const [x, y] = front(f), wd = small ? 5 : 6 + R() * 5, len = (small ? 9 : 16) + R() * (small ? 8 : 26); mid += `<path d="M${n(x - wd)} ${n(y - 8)}v${n(len)}a${n(wd)} ${n(wd)} 0 0 0 ${n(wd * 2)} 0v${n(-len)}z" fill="${st.lip}" stroke="${INK}" stroke-width="${OUT}"/>`; }
		if (!small) for (let i = 0; i < 9; i++) { const x = cx - rx * 0.5 + R() * rx + tip * 0.3, y = cy + ry + D * (0.16 + R() * 0.3), a = R() * 3; face += `<path d="M${n(x)} ${n(y)}l${n(Math.cos(a) * 7)} ${n(Math.sin(a) * 7)}" stroke="${SPR[i % 5]}" stroke-width="3.4" fill="none"/>`; }
	}
	if (w === 1 || w === 2) { // roots; the orchard's carry cherries
		for (const f of small ? [0.4] : [0.2, 0.36, 0.63, 0.8]) { const [x, y, len] = hang(f, (small ? 16 : 30) + R() * (small ? 10 : 34)), k = R() > 0.5 ? 1 : -1, dd = `M${n(x)} ${n(y - 14)}q${n(7 * k)} ${n(len * 0.5)} 0 ${n(len * 0.7)}t${n(-4 * k)} ${n(len * 0.5)}`; under += rope(dd, 2.6, w === 1 ? "#8a4a22" : "#3fa35a"); if (w === 2) under += `<circle cx="${n(x - 4 * k)}" cy="${n(y - 14 + len * 1.2 + 4)}" r="${small ? 4 : 5.5}" fill="#f0412f" stroke="${INK}" stroke-width="${IN}"/>`; }
		if (!small) face += C.L(`M${n(cx - rx * 0.62)} ${n(cy + ry + D * 0.12)}q${n(rx * 0.25)} 12 ${n(rx * 0.5)} 3M${n(cx + rx * 0.05)} ${n(cy + ry + D * 0.26)}q${n(rx * 0.2)} 9 ${n(rx * 0.42)} -2`, IN);
	}
	if (w === 3) { // the sea spills over the rim
		for (const [f, wd] of small ? [[0.35, 7]] : [[0.16, 13], [0.46, 9], [0.8, 16]]) { const [x, y] = front(f), len = D * (small ? 0.9 : 0.75 + R() * 0.5); mid += `<path d="M${n(x - wd)} ${n(y - 8)}v${n(len)}h${n(wd * 2)}v${n(-len)}z" fill="#d9e8ff" stroke="${INK}" stroke-width="${OUT}"/><g class="a-bob" style="--d:${n(0.9 + R() * 0.5)}s"><path d="M${n(x - wd * 0.35)} ${n(y + 4)}v${n(len * 0.3)}M${n(x + wd * 0.4)} ${n(y + len * 0.4)}v${n(len * 0.25)}" stroke="#8fb2fb" stroke-width="2.4" fill="none"/></g><g class="a-pulse" style="--d:${n(2 + R())}s"><path d="M${n(x - wd - 9)} ${n(y + len - 6)}q${n(4)} -9 ${n(11)} -3q${n(wd)} -9 ${n(wd + 7)} 2q9 -3 10 6q-${n(wd + 12)} 8 ${n(-wd * 2 - 26)} 0z" fill="#fff" stroke="${INK}" stroke-width="${IN}"/></g>`; }
		if (!small) face += C.L(`M${n(cx - rx * 0.6)} ${n(cy + ry + D * 0.14)}l${n(rx * 0.16)} 9l${n(rx * 0.14)} -6M${n(cx + rx * 0.1)} ${n(cy + ry + D * 0.24)}l${n(rx * 0.14)} 8l${n(rx * 0.2)} -8`, IN);
	}
	if (w === 4) { // rivets, a hatch, cables with lamps
		for (const f of small ? [0.5] : [0.22, 0.42, 0.74]) { const [x, y, len] = hang(f, (small ? 14 : 26) + R() * (small ? 8 : 30)), k = R() > 0.5 ? 1 : -1; under += rope(`M${n(x)} ${n(y - 14)}q${n(9 * k)} ${n(len * 0.6)} 0 ${n(len)}`, 2.4, "#2b3654") + `<g class="a-flicker" style="--d:${n(1.3 + R())}s"><circle cx="${n(x)}" cy="${n(y - 14 + len + 5)}" r="${small ? 4.5 : 6}" fill="#ffe14a" stroke="${INK}" stroke-width="${IN}"/></g>`; }
		if (!small) { for (let i = 0; i < 7; i++) face += `<circle cx="${n(cx - rx * 0.66 + i * rx * 0.2)}" cy="${n(cy + ry * 0.8 + lip + 10 - Math.abs(i - 3) * ry * 0.13)}" r="2.2" fill="${INK}"/>`; face += C.L(`M${n(cx - rx * 0.5 + tip * 0.3)} ${n(cy + ry + D * 0.3)}q${n(rx * 0.3)} 12 ${n(rx * 0.7)} -4`, IN) + `<g class="a-pulse" style="--d:2.2s"><path d="M${n(bx - 9)} ${n(by - 2)}l9 20l9 -20z" fill="#ffe14a" stroke="${INK}" stroke-width="${OUT}"/></g>`; }
	}
	if (w === 5 && !small) for (const [f, len, wd] of [[0.14, 30, 9], [0.3, 46, 12], [0.7, 52, 13], [0.87, 28, 8]]) { const [x, y] = hang(f, 0); under += `<path d="M${n(x - wd)} ${n(y - 16)}l${n(wd)} ${n(len)}l${n(wd)} ${n(-len)}z" fill="#c9b6ff" stroke="${INK}" stroke-width="${OUT}"/><path d="M${n(x)} ${n(y - 16)}v${n(len * 0.7)}" stroke="#fff" stroke-width="2" opacity=".7"/>`; }
	if (w === 5 && !small) face += C.L(`M${n(cx - rx * 0.56)} ${n(cy + ry + D * 0.1)}l${n(rx * 0.2)} ${n(D * 0.3)}M${n(cx + rx * 0.12)} ${n(cy + ry + D * 0.08)}l${n(-rx * 0.08)} ${n(D * 0.42)}M${n(cx + rx * 0.5)} ${n(cy + ry * 0.9 + D * 0.08)}l${n(-rx * 0.12)} ${n(D * 0.26)}`, IN);
	under = ""; mid = ""; face = face.replace(/<g class="a-pulse" style="--d:2.2s">.*?<\/g>/, ""); // nothing hangs under an island: no icing drips, waterfalls, roots, vines, cables, bulbs or crystals
	if (small) { under = under.replace(/ class="a-[a-z]+"/g, ""); mid = mid.replace(/ class="a-[a-z]+"/g, ""); } else { let k2 = 0; const once = (t) => t.replace(/ class="a-(flicker|pulse|bob)"/g, (m) => (k2++ < 2 ? m : "")); under = once(under); mid = once(mid); }
	let s = under + C.S(d, st.rock, st.rockD, { off: small ? 4 : rx * 0.07 }) + face + mid;
	s += `<path d="${ell(cy + lip)}" fill="${st.lipD}" stroke="${INK}" stroke-width="${OUT}"/><path d="${ell(cy)}" fill="${st.top}" stroke="${INK}" stroke-width="${OUT}"/>`;
	s += `<path d="M${n(cx - rx * 0.82)} ${n(cy - ry * 0.3)}q${n(rx * 0.2)} ${n(-ry * 0.5)} ${n(rx * 0.56)} ${n(-ry * 0.58)}" stroke="#fff" stroke-width="${small ? 2 : 3}" fill="none" opacity=".75"/>`;
	if (w === 3 && !small) s += `<path d="M${n(cx - rx * 0.7)} ${n(cy + ry * 0.45)}q8 -5 16 0t16 0M${n(cx + rx * 0.42)} ${n(cy + ry * 0.55)}q8 -5 16 0t16 0M${n(cx + rx * 0.5)} ${n(cy - ry * 0.55)}q7 -4 14 0t14 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`;
	return s;
}
/** A puffy cloud to stand on (the rainbow's two ends). */
const cloudPad = (x, y, r) => `<path d="M${n(x - r)} ${n(y + r * 0.34)}q${n(-r * 0.42)} ${n(-r * 0.04)} ${n(-r * 0.36)} ${n(-r * 0.36)}q${n(r * 0.04)} ${n(-r * 0.3)} ${n(r * 0.4)} ${n(-r * 0.26)}q${n(r * 0.1)} ${n(-r * 0.42)} ${n(r * 0.56)} ${n(-r * 0.36)}q${n(r * 0.3)} ${n(-r * 0.3)} ${n(r * 0.66)} ${n(0)}q${n(r * 0.5)} ${n(-r * 0.1)} ${n(r * 0.6)} ${n(r * 0.34)}q${n(r * 0.44)} ${n(r * 0.02)} ${n(r * 0.4)} ${n(r * 0.34)}q${n(-r * 0.02)} ${n(r * 0.3)} ${n(-r * 0.4)} ${n(r * 0.3)}q${n(-r * 0.3)} ${n(r * 0.26)} ${n(-r * 0.62)} ${n(r * 0.06)}q${n(-r * 0.36)} ${n(r * 0.24)} ${n(-r * 0.7)} ${n(0)}q${n(-r * 0.3)} ${n(r * 0.14)} ${n(-r * 0.54)} ${n(-r * 0.06)}z" fill="#fff" stroke="${INK}" stroke-width="${OUT}"/><path d="M${n(x - r * 0.9)} ${n(y + r * 0.22)}q${n(r * 0.9)} ${n(r * 0.3)} ${n(r * 1.9)} ${n(-r * 0.02)}" stroke="#cfe0f7" stroke-width="5" fill="none"/>`;
/** Hot air balloon, basket rim at 0,0. */
const balloon = (a, b, s = 1) => `<g transform="scale(${s})"><path d="M0 -112c-30 0 -40 24 -40 40c0 18 14 30 24 38h32c10 -8 24 -20 24 -38c0 -16 -10 -40 -40 -40z" fill="${a}" stroke="${INK}" stroke-width="${n(OUT / s)}"/><path d="M0 -112c-14 10 -18 30 -16 78h32c2 -48 -2 -68 -16 -78z" fill="${b}" stroke="${INK}" stroke-width="${n(IN / s)}"/><path d="M-27 -92q-8 10 -7 22" stroke="#fff" stroke-width="${n(3 / s)}" fill="none" opacity=".8"/><path d="M-16 -34h32l-3 8h-26z" fill="#fff7d6" stroke="${INK}" stroke-width="${n(IN / s)}"/></g>`;
/** Small airship, nose to the right, centred. */
const airship = (a, b, s = 1) => `<g transform="scale(${s})"><path d="M-40 -3l-16 -12v30z" fill="${b}" stroke="${INK}" stroke-width="${n(OUT / s)}"/><path d="M-46 0c8 -20 60 -24 88 0c-28 24 -80 20 -88 0z" fill="${a}" stroke="${INK}" stroke-width="${n(OUT / s)}"/><path d="M-40 4c20 10 56 10 78 -2" stroke="${b}" stroke-width="${n(5 / s)}" fill="none"/><path d="M-22 -12q16 -6 34 -2" stroke="#fff" stroke-width="${n(2.6 / s)}" fill="none" opacity=".8"/><path d="M-14 15h26l-4 10h-18z" fill="#fff7d6" stroke="${INK}" stroke-width="${n(IN / s)}"/><circle cx="-4" cy="20" r="2" fill="${INK}"/><circle cx="4" cy="20" r="2" fill="${INK}"/></g>`;
const birds = (k = 1, col = INK) => [[0, 0], [16, -9], [30, 3]].map(([x, y]) => `<path d="M${x * k - 7} ${y * k}q3.500 -6 7 0q3.500 -6 7 0" stroke="${col}" stroke-width="${OUT}" fill="none"/>`).join("");
const puff = (x, y, s, col = "#fff", op = 0.85) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" opacity="${op}"><path d="M-34 0q-12 0 -12 -10t13 -10q2 -14 17 -14q10 0 14 8q5 -4 12 -3q11 2 11 12q10 0 10 9t-10 8z" fill="${col}"/></g>`;
const lineCloud = (x, y, s, a = "#fff", b = "#dfe8f5") => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${P.cloud(mk(s), { a, b })}</g>`;
/** A cloud bank edge: bumps rising from y. */
const bank = (W, y, amp, seed, fill, thick = 400) => { const R = rng(seed); let d = `M-30 ${n(y)}`, x = -30; while (x < W + 30) { const st = (46 + R() * 70) * (amp / 26); d += `q${n(st / 2)} ${n(-amp * (0.7 + R() * 0.9))} ${n(st)} 0`; x += st; } return `<path d="${d}V${n(y + thick)}H-30z" fill="${fill}"/>`; };

export default {
	id: "skyway", title: "Skyway Islands", sky: SKY[2],
	lairs: MODS,
	layout(W, H, { bp, x, pick, size, col }) {
		K = size.k ?? 1;
		const { u, v, S } = geo(pick), SS = S * K, G = K / 1.5, phone = bp === "phone";
		const side = bp === "desktop" || bp === "wide", bc = Math.min(0.5, (W - 470) / W - 0.175), bx = (f0) => Math.round(W * (bc - 0.25 + 0.5 * f0)); // nudged left on small windows so the PLAY card never covers the path // desktop: everything you walk on sits in the middle half
		const fx = pick({ phone: [0.52, 0.711, 0.289, 0.63, 0.3, 0.5], tablet: [0.25, 0.82, 0.45, 0.18, 0.8, 0.5], desktop: [0.3, 0.86, 0.5, 0.14, 0.72, 0.46] });
		const gaps = pick({ phone: [556, 522, 556, 548, 500], tablet: [622, 560, 640, 660, 600], desktop: [1040, 1000, 1120, 1160, 1060].map((g0) => Math.round(g0 * G)) }), DF = [0.42, 0.7, 0.28, 0.705, 0.24, 0.5];
		const ax = side ? DF.map(bx) : fx.map(x), lx = ax.map((v0) => isx(v0, u, W)), edge = phone ? 62 : size.margin + size.stop[0] + 30, cl = (X) => clamp(Math.round(X), col[0] + edge, col[1] - edge);
		const topRoom = Math.round(246 * SS + pick({ phone: 190, tablet: 220, desktop: 230 })), below = side ? Math.round(1120 * G) : Math.round(phone ? 2.2 * v + 190 : 2.72 * v + 130);
		const height = topRoom + gaps.reduce((a, b) => a + b, 0) + below, ly = [height - below]; gaps.forEach((g, i) => ly.push(ly[i] - g));
		const ry = u * RY, rim = (w, sg, dy = 5) => [lx[w] + sg * u * 0.95, ly[w] + dy], top = (w) => MODS[w].anchor[1] * SS, bk = side ? [0.45, 0.85, 0.4] : [0.74, 0.6, 0.6];
		// start: three stepping cakes up to the donut island's left rim
		const route = side ? [via(bx(0.78), ly[0] + 930 * G), stop(bx(0.54), ly[0] + 700 * G), stop(bx(0.04), ly[0] + 370 * G), via(lx[0] - u * 0.95, ly[0] + 14), lair(ax[0], ly[0], { under: true })] : [via(cl(lx[0] + 1.05 * u), ly[0] + 2.72 * v), stop(cl(lx[0] + 0.12 * u), ly[0] + 2.18 * v), stop(cl(lx[0] - (phone ? 0.84 : 1.1) * u), ly[0] + 1.3 * v), via(lx[0] - u * (phone ? 0.86 : 0.95), ly[0] + 14), lair(ax[0], ly[0], { under: true })];
		// crossings: ex = side the path leaves the island (B = round the back), A beside the island it leaves, B beside or under the island it reaches, en = side it lands on
		const X = pick({
			phone: [{ ex: "B", sg: -1, A: [-0.78, 1.42], B: [-0.2, 1.86], en: -1 }, { ex: "B", sg: -1, A: [-0.86, 1.5], B: [1.1, 0.92], en: 1 }, { ex: "B", sg: -1, A: [-0.5, 1.52], B: [-0.12, 1.56], en: -1 }, { ex: "B", sg: 1, A: [-0.78, 1.86], B: [1.16, 0.98], en: 1 }, { ex: "B", sg: -1, V: [0.1, 1.74], en: 1 }],
			desktop: [{ ex: 1, A: [0.85, 0.3], B: [0.48, 0.64], en: -1 }, { ex: "B", sg: 1, A: [0.85, 0.42], B: [0.62, 0.68], en: 1 }, { ex: -1, A: [-0.17, 0.3], B: [0.34, 0.66], en: -1 }, { ex: "B", sg: 1, A: [0.85, 0.45], B: [0.62, 0.7], en: 1 }, { ex: "B", sg: -1, V: [-0.04, 0.5], V2: [0.16, 0.76], en: -1 }],
			tablet: [{ ex: 1, A: [1.36, 0.42], B: [-1.1, 1.02], en: -1 }, { ex: "B", sg: 1, A: [0.7, 1.45], B: [1.42, 0.62], en: 1 }, { ex: -1, A: [-1.42, 0.5], B: [1.45, 0.76], en: 1 }, { ex: "B", sg: 1, A: [0.5, 1.76], B: [-1.02, 1.06], en: -1 }, { ex: "B", sg: -1, V: [-0.9, 1.78], en: 1 }],
		});
		for (let w = 1; w < 6; w++) {
			const c = X[w - 1], p = w - 1;
			if (c.ex === "B") route.push(via(lx[p] + c.sg * u * bk[0], ly[p] - ry * bk[1], { under: true }), via(lx[p] + c.sg * u * bk[2], ly[p] - top(p) + 4, { under: true }));
			else route.push(via(...rim(p, c.ex, 0), { under: true }));
			const g = gaps[p]; if (side) { if (c.A) route.push(stop(bx(c.A[0]), ly[p] - c.A[1] * g), stop(bx(c.B[0]), ly[p] - c.B[1] * g)); else route.push(via(bx(c.V[0]), ly[p] - c.V[1] * g), via(bx(c.V2[0]), ly[p] - c.V2[1] * g)); }
			else if (c.A) route.push(stop(cl(lx[p] + c.A[0] * u), ly[p] - c.A[1] * v), stop(cl(lx[w] + c.B[0] * u), ly[w] + c.B[1] * v));
			else route.push(via(cl(lx[p] + c.V[0] * u), ly[p] - c.V[1] * v));
			route.push(via(...rim(w, c.en, 12)), lair(ax[w], ly[w], { under: true }));
		}
		return { height, route, lairScale: S };
	},
	scenery: {
		/* far: the sky itself, six colours joined by cloud decks; sun low, moon and stars high; distant islands */
		back: { parallax: 0.6, draw(C2) { const { W, H, ly, band, lairs, pick } = C2;
			const { q } = geo(pick), R = rng(11); let s = "";
			const edges = [0, 1, 2, 3, 4].map((w) => ly(band(w)[0]));
			for (let w = 0; w < 6; w++) { const t = w === 5 ? -20 : edges[w], b = w === 0 ? H + 20 : edges[w - 1]; s += `<rect x="0" y="${n(t)}" width="${W}" height="${n(b - t + 1)}" fill="${SKY[w]}"/>`; }
			// the sun sits behind the camp, low and big
			const sy = ly(lairs[1].y) + 40, sx = W * 0.2; s += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(96 * q)}" fill="#fff0c9"/><circle cx="${n(sx)}" cy="${n(sy)}" r="${n(66 * q)}" fill="#fff9e6"/>`;
			// distant islands
			for (let i = 0; i < 9; i++) { const w = i % 5, x = (0.1 + R() * 0.8) * W, y = ly(lairs[w].y) - 150 + R() * 260, r = (16 + R() * 22) * q, c = mix(SKY[w], w > 3 ? "#1d2a66" : "#5a6fb8", 0.2); s += at(x, y, `<path d="M${n(-r)} 0q${n(r * 0.2)} ${n(r * 1.3)} ${n(r)} ${n(r * 1.5)}q${n(r * 0.8)} ${n(-r * 0.3)} ${n(r)} ${n(-r * 1.5)}z" fill="${c}"/><ellipse cx="0" cy="0" rx="${n(r)}" ry="${n(r * 0.3)}" fill="${mix(c, "#fff", 0.35)}"/><path d="M${n(-r * 0.3)} ${n(-r * 0.1)}l${n(r * 0.2)} ${n(-r * 0.7)}l${n(r * 0.2)} ${n(r * 0.7)}z" fill="${c}"/>`, "a-bob", `--d:${n(4 + R() * 3)}s;--o:${n(-R() * 4)}s`); }
			// cloud decks: each sky boils up into the next one
			const amp = [30, 18, 26, 34, 40].map((a) => a * q);
			edges.forEach((y, w) => { const lo = SKY[w], hi = SKY[w + 1]; s += bank(W, y - amp[w] * 0.9, amp[w], 31 + w, mix(lo, w === 4 ? "#dfe6ff" : "#fff", w === 4 ? 0.75 : 0.6), amp[w] * 2) + bank(W, y + 2, amp[w] * 0.8, 51 + w, lo, amp[w] * 1.4); });
			s += bank(W, H - 150 * q, 44 * q, 77, mix(SKY[0], "#fff", 0.6), 600) + bank(W, H - 96 * q, 36 * q, 78, FLOOR, 600);
			{ const P2 = rng(5), nc = C2.bp === "phone" ? 3 : 4; for (let w = 0; w < 6; w++) for (let i = 0; i < nc; i++) s += puff(((i * 0.37 + w * 0.21 + P2() * 0.2) % 1) * W, ly(lairs[w].y - 260 + i * 150 + P2() * 60), (0.9 + P2() * 1.1) * q * (C2.bp === "phone" ? 1 : 1.4), mix(SKY[w], "#fff", w === 5 ? 0.22 : 0.6), 1); }
			// far islands with one landmark each: hazy, small, clearly out of reach. Every world has its own kind.
			const hazy = (w, f, dy, r, depth, items, seed) => at(W / 2 + (W / 2) * f, ly(lairs[w].y + dy), `<path d="M${n(-r * 1.02)} 0a${n(r * 1.02)} ${n(r * 0.5)} 0 0 1 ${n(r * 2.04)} 0q${n(-r * 0.3)} ${n(r * depth * 0.95)} ${n(-r * 1.02 + r * (seed % 2 ? 0.3 : -0.3))} ${n(r * depth * 0.85 + r * 0.3)}q${n(-r * 0.8)} ${n(-r * depth * 0.3)} ${n(-r * 1.02 - r * (seed % 2 ? 0.3 : -0.3))} ${n(-r * depth * 0.85 - r * 0.3)}z" fill="${SKY[w]}"/>`) + `<g opacity="${w === 5 ? 0.72 : 0.62}">` + at(W / 2 + (W / 2) * f, ly(lairs[w].y + dy), island(w, 0, 0, r, { seed, tip: r * (seed % 2 ? 0.3 : -0.3), depth }) + items.map(([fn, dx, dy2, sc, flip]) => C2.prop(fn, dx, dy2, sc, { flip })).join("")) + "</g>";
			const k = q / 1.35, ph = C2.bp === "phone", tb = C2.bp === "tablet";
			if (!ph) {
				if (tb) s += hazy(0, 0.7, 30 * k, 62 * k, 1.5, [[rink.props.donutSign, 0, 8 * k, k * 2]], 3);
				s += hazy(1, tb ? -0.72 : -0.7, -150 * k, 96 * k, 1.9, [[camp.props.pine, -44 * k, 2, k * 1.7], [camp.props.pine, 34 * k, 16 * k, k * 2.1], [camp.props.pine, -4 * k, 26 * k, k * 1.3]], 4);
				s += hazy(2, tb ? -0.9 : -0.8, 150 * k, 150 * k, 0.55, [[orchard.props.tree, -30 * k, 8 * k, k * 2.1], [orchard.props.fence, 64 * k, 30 * k, k * 1.2], [orchard.props.haybale, 84 * k, 6 * k, k * 1.2]], 5);
				s += hazy(3, tb ? 0.78 : -0.72, 60 * k, 56 * k, 2.3, [[light.props.hut, 0, 10 * k, k * 1.5]], 7);
				s += hazy(4, tb ? -0.74 : 0.7, -60 * k, 104 * k, 1, [[power.props.tower, -34 * k, 6 * k, k * 1.8], [power.props.transformer, 50 * k, 22 * k, k * 1.2]], 8);
				s += hazy(5, tb ? -0.8 : -0.74, 30 * k, 50 * k, 2.4, [[castle.props.turret, 0, 12 * k, k * 1.7]], 9) + hazy(5, tb ? 0.84 : 0.72, -110 * k, 116 * k, 0.8, [[castle.props.pavilion, -16 * k, 20 * k, k * 1.6], [castle.props.banner, 70 * k, 20 * k, k * 1.3]], 10);
			}
			if (C2.bp === "desktop" || C2.bp === "wide") {
				s += hazy(1, 0.76, -300 * k, 110 * k, 1, [[camp.props.tent, -20 * k, 18 * k, k * 1.8], [camp.props.pine, 60 * k, 20 * k, k * 1.6]], 31) + hazy(2, -0.86, -520 * k, 90 * k, 1.3, [[orchard.props.tree, 0, 16 * k, k * 2]], 32) + hazy(3, 0.74, -470 * k, 120 * k, 0.9, [[light.props.sailboat, -20 * k, 22 * k, k * 1.8], [light.props.buoy, 60 * k, 26 * k, k * 1.4]], 33) + hazy(4, -0.72, -480 * k, 100 * k, 1.2, [[power.props.coil, -30 * k, 16 * k, k * 1.7], [power.props.battery, 40 * k, 24 * k, k * 1.6]], 34) + hazy(3, 0.6, 330 * k, 70 * k, 1.6, [[light.props.rock, 0, 14 * k, k * 2]], 35) + hazy(2, 0.72, 280 * k, 80 * k, 1.3, [[orchard.props.cart, 0, 22 * k, k * 1.8]], 36) + hazy(0, -0.66, -520 * k, 80 * k, 1.2, [[rink.props.skate, 0, 20 * k, k * 2]], 37);
				s += hazy(0, -0.84, -330 * k, 40 * k, 1.6, [[rink.props.speaker, 0, 8 * k, k * 1.3]], 12) + hazy(1, 0.64, 330 * k, 60 * k, 1.4, [[camp.props.tent, 0, 14 * k, k * 1.4]], 13) + hazy(2, 0.84, -190 * k, 72 * k, 1.2, [[orchard.props.beehive, 0, 16 * k, k * 1.8]], 14);
				s += hazy(3, 0.88, -260 * k, 90 * k, 0.9, [[light.props.rocks, -20 * k, 14 * k, k * 1.6], [light.props.buoy, 50 * k, 22 * k, k * 1.4]], 15) + hazy(4, 0.72, -420 * k, 44 * k, 1.8, [[power.props.pylon, 0, 10 * k, k * 1.5]], 16) + hazy(0, 0.9, -300 * k, 54 * k, 1.5, [[rink.props.cone, 0, 12 * k, k * 2]], 17); s += hazy(0, 0.7, 520 * k, 84 * k, 1.1, [[rink.props.boombox, -14 * k, 18 * k, k * 2], [rink.props.vinyl, 46 * k, 30 * k, k * 1.3]], 18) + hazy(0, -0.86, 330 * k, 46 * k, 1.7, [[rink.props.soda, 0, 12 * k, k * 2]], 19);
			}
			// night: stars and a moon
			const nt = edges[4] - 50; for (let i = 0; i < Math.round(W / 26) + 10; i++) { const x = R() * W, y = R() * Math.max(120, nt), r = 2.5 + R() * 4.5; s += at(x, y, R() > 0.55 ? sparkle(0, 0, r, R() > 0.5 ? "#fff" : "#ffe9a6") : `<circle r="${n(r * 0.35)}" fill="#fff"/>`, i % 9 === 0 ? "a-twinkle" : "", `--d:${n(1.6 + R() * 2.4)}s;--o:${n(-R() * 3)}s`); }
			for (let i = 0; i < 7; i++) s += at(R() * W, edges[4] + 30 + R() * (edges[3] - edges[4]) * 0.5, sparkle(0, 0, 3 + R() * 2, "#e6f6ff"));
			const mx = W * pick({ phone: 0.82, tablet: 0.84, desktop: 0.8 }), my = Math.max(90 * q, ly(lairs[5].y) - 300 * q), mr = 34 * q; s += at(mx, my, `<circle r="${n(mr * 1.5)}" fill="#5a52b8" opacity=".6"/><circle r="${n(mr)}" fill="#fff6c9" stroke="${INK}" stroke-width="${OUT}"/><circle cx="${n(mr * 0.38)}" cy="${n(-mr * 0.22)}" r="${n(mr * 0.86)}" fill="${SKY[5]}"/>`);
			s += `<g class="sk-shoot" opacity="0"><path d="M${n(W * 0.2)} ${n(my + 20)}l-46 -22" stroke="#fff" stroke-width="3" fill="none"/>${sparkle(W * 0.2, my + 20, 7, "#ffe9a6")}</g>`;
			return s;
		} },
		/* the islands, and whatever the path walks on between them */
		ground(ctx) {
			const { W, H, lairs, stops, path, pick, size } = ctx, { u, q } = geo(pick), R = rng(5), pw = size.path, phone = ctx.bp === "phone"; let s = "";
			const seg = (a, b, f = () => true) => path.pts.filter((p) => p[2] >= a && p[2] <= b && !p[4] && f(p));
			const inIsl = (w, p, k = 1) => ((p[0] - isx(lairs[w].x, u, W)) / (u * k)) ** 2 + ((p[1] - lairs[w].y - 2) / (u * RY * k)) ** 2 < 1, air = (p) => !lairs.some((l, w) => inIsl(w, p, 0.97));
			const L = lairs;
			// the cloud sea the castle rises out of
			s += at(L[5].x, L[5].y + u * 1.02, `<g class="a-drift" style="--d:11s">${lineCloud(-u * 0.9, 10, 1.5 * q, "#f4f1ff", "#cfc8f5")}${lineCloud(u * 0.95, 26, 1.8 * q, "#f4f1ff", "#cfc8f5")}</g>`);
			// under the path, crossing by crossing
			const len = (i) => stops[i].len;
			// 0: stepping cakes from the start flag
			for (const [x, y] of every(seg(0, len(2), air), 58 * q, 30 * q)) if (!stops.some((t) => Math.hypot(t.x - x, t.y - y) < 62 * q) && Math.hypot(ctx.path.pts[0][0] - x, ctx.path.pts[0][1] - y) > 40) s += island(0, x, y + 2, 15 * q, { small: true, seed: Math.round(x) });
			s += island(0, path.pts[0][0], path.pts[0][1] + 3, 30 * q, { small: true, seed: 2 });
			// short hops on and off islets: a gangway of planks
			const planks = (pts, wood, wd = pw + 14) => (pts.length < 2 ? "" : rope(poly(pts), wd, wood) + every(pts, 11, 6).map(([x, y, nx, ny]) => `<path d="M${n(x - nx * wd / 2)} ${n(y - ny * wd / 2)}L${n(x + nx * wd / 2)} ${n(y + ny * wd / 2)}" stroke="${INK}" stroke-width="${IN}"/>`).join(""));
			for (let w = 1; w < 5; w++) { const wood = w === 4 ? "#8fa3c9" : w === 3 ? "#d9b27a" : "#c98f4e"; if (w !== 1) s += planks(seg(len(3 * w - 1), len(3 * w), air), wood, pw + 10); s += planks(seg(len(3 * w + 1), len(3 * w + 2), air), wood, pw + 10); }
			// 1: rope bridge
			const b1 = seg(len(2), len(4), air); s += planks(b1, "#c98f4e", pw + 20);
			// 2: rainbow, the path is its green band
			const rb = seg(len(6), len(7)).filter((p) => Math.hypot(p[0] - stops[6].x, p[1] - stops[6].y) > 12 && Math.hypot(p[0] - stops[7].x, p[1] - stops[7].y) > 12), o0 = pw / 2 + 3.5, bw = 7 * q; if (rb.length > 1) { s += `<path d="${poly(offset(rb, (o0 + bw * 3 - (o0 + bw * 2)) / 2))}" fill="none" stroke="${INK}" stroke-width="${n(o0 * 2 + bw * 5 + OUT * 2)}" stroke-linecap="butt"/>`; [["#f0412f", 2.5], ["#f9a93a", 1.5], ["#ffe14a", 0.5]].forEach(([c, k]) => { s += `<path d="${poly(offset(rb, o0 + bw * k))}" fill="none" stroke="${c}" stroke-width="${n(bw + 0.6)}" stroke-linecap="butt"/>`; }); [["#3f6fe8", 0.5], ["#9a7cf0", 1.5]].forEach(([c, k]) => { s += `<path d="${poly(offset(rb, -(o0 + bw * k)))}" fill="none" stroke="${c}" stroke-width="${n(bw + 0.6)}" stroke-linecap="butt"/>`; }); s += `<path d="${poly(rb)}" fill="none" stroke="#7fcf62" stroke-width="${n(o0 * 2 + 1)}" stroke-linecap="butt"/>`; for (const o of [o0, o0 + bw, o0 + bw * 2, -o0, -o0 - bw]) s += `<path d="${poly(offset(rb, o))}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="butt"/>`; }
			// 3: balloon ferry: a line of bunting between the two balloon stops
			const bl = seg(len(9), len(10)); s += rope(poly(bl), pw + 6, "#fff7d6");
			// 4: zip line deck, hung from the cable
			const zp = seg(len(12), len(13)); s += rope(poly(zp), pw + 8, "#8fa3c9");
			// 5: lightning walkway
			const lw = path.pts.filter((p) => p[2] >= len(14) && p[2] <= len(15) && air(p) && p[1] < L[4].y - u * RY); s += rope(poly(lw), pw + 18, "#44557d") + every(lw, 13, 6).map(([x, y, nx, ny]) => `<path d="M${n(x - nx * (pw / 2 + 9))} ${n(y - ny * (pw / 2 + 9))}L${n(x + nx * (pw / 2 + 9))} ${n(y + ny * (pw / 2 + 9))}" stroke="${INK}" stroke-width="${IN}" opacity=".7"/>`).join("");
			// stop islets (the rainbow lands on clouds)
			const ir = size.stop[0] * 1.72;
			stops.forEach((t, i) => { if (t.boss) return; s += t.world === 2 ? cloudPad(t.x, t.y + 4, ir * 1.5) : island(t.world, t.x, t.y + 3, ir * (!phone && t.world === 0 ? 1.25 : 1), { small: true, seed: i + 3, tip: (i % 2 ? 1 : -1) * ir * 0.2 }); });
			if (ctx.bp === "desktop" || ctx.bp === "wide") { const k = q / 1.35, sx = W * 0.87, sy = L[0].y + 150 * k; s += at(sx, sy, island(0, 0, 0, 150 * k, { seed: 21, tip: -40 * k, depth: 0.9 }) + ctx.prop(rink.props.donutSign, -62 * k, 0, k * 2.2) + ctx.prop(rink.props.bench, 40 * k, 22 * k, k * 1.5) + ctx.prop(rink.props.soda, 104 * k, 30 * k, k * 1.3) + ctx.prop(rink.props.spotlight, -118 * k, 34 * k, k * 1.3), "a-bob", "--d:5s"); }
			// the six islands
			L.forEach((l, w) => { s += island(w, isx(l.x, u, W), l.y + 2, u, { tip: TIP[w] * u, seed: w + 1 }); });
			return s;
		},
		/* rails, posts, balloons, the zip cable, traffic and weather */
		props(ctx) {
			const { W, lairs: L, stops, path, pick, size } = ctx, { u, v, q } = geo(pick), R = rng(9), pw = size.path, phone = ctx.bp === "phone", side = ctx.bp === "desktop" || ctx.bp === "wide"; let s = "";
			const seg = (a, b, f = () => true) => path.pts.filter((p) => p[2] >= a && p[2] <= b && !p[4] && f(p)), len = (i) => stops[i].len;
			const air = (p) => !L.some((l) => ((p[0] - isx(l.x, u, W)) / (u * 0.97)) ** 2 + ((p[1] - l.y - 2) / (u * RY * 0.97)) ** 2 < 1);
			const rails = (pts, hw) => { let o = ""; for (const sd of [1, -1]) { o += rope(poly(offset(pts, sd * hw, 13 * q)), 2.2, "#f5e2b8", IN); for (const [x, y] of every(offset(pts, sd * hw), 40 * q, 8)) o += `<path d="M${n(x)} ${n(y + 2)}v${n(-17 * q)}" stroke="${INK}" stroke-width="${n(5 + OUT * 2)}"/><path d="M${n(x)} ${n(y + 2)}v${n(-17 * q)}" stroke="#a8643a" stroke-width="5"/>`; } return o; };
			for (let w = 1; w < 5; w++) s += rails(seg(len(3 * w + 1) + 30, len(3 * w + 2), air), pw / 2 + 8);
			// 1: rope bridge rails with posts
			const b1 = seg(len(2), len(4), air), hw = pw / 2 + 10;
			for (const sd of [1, -1]) { const base = offset(b1, sd * hw), railPts = every(base, 46 * q, 8); s += rope(poly(offset(b1, sd * hw, 13 * q)), 2.2, "#f5e2b8", IN); for (const [x, y] of railPts) s += `<path d="M${n(x)} ${n(y + 2)}v${n(-17 * q)}" stroke="${INK}" stroke-width="${n(5 + OUT * 2)}"/><path d="M${n(x)} ${n(y + 2)}v${n(-17 * q)}" stroke="#a8643a" stroke-width="5"/>`; }
			// 2: a small rain cloud that made the rainbow
			const A2 = stops[6], B2 = stops[7], rcx = Math.min(W - 66 * q, (A2.x + B2.x) / 2 + 84 * q), rcy = (A2.y + B2.y) / 2 + (phone ? 30 : -10);
			s += at(rcx, rcy, `<g class="a-bob" style="--d:1.1s">${[-22, -6, 10, 26].map((x, i) => `<path d="M${x * q} ${8 + (i % 2) * 7}l-3 9" stroke="#3f6fe8" stroke-width="2.4" fill="none"/>`).join("")}</g>` + lineCloud(0, 4, 1.05 * q, "#e8eefc", "#b9c7ea"), "a-drift", "--d:7s");
			s += sparkle(A2.x - 40 * q, A2.y - 30 * q, 6 * q, "#fff") + sparkle(B2.x + 44 * q, B2.y - 34 * q, 7 * q, "#ffe14a") + at((A2.x + B2.x) / 2, (A2.y + B2.y) / 2 - 46 * q, sparkle(0, 0, 8 * q, "#fff"), "a-twinkle", "--d:1.8s");
			// 3: balloons hold up the two ferry stops; bunting between them
			const bun = every(seg(len(9), len(10)), 24, 12); bun.forEach(([x, y, nx, ny], i) => { const k = ny > 0 ? 1 : -1, ox = nx * k * (pw / 2 + 4), oy = ny * k * (pw / 2 + 4); s += `<path d="M${n(x + ox - 5)} ${n(y + oy)}h10l-5 10z" fill="${["#f0412f", "#ffe14a", "#3f6fe8"][i % 3]}" stroke="${INK}" stroke-width="${IN}"/>`; });
			[[stops[9], "#f0412f", "#fff7d6"], [stops[10], "#3f6fe8", "#ffe14a"]].forEach(([t, a, b], i) => { const sd = phone ? 1 : side ? -1 : i ? 1 : -1; const bx = t.x + sd * 50 * q, by = t.y - 64 * q, r = size.stop[0] * 1.5; const bs = 0.78 * q; s += `<path d="M${n(bx - 9 * bs)} ${n(by - 30 * bs)}L${n(t.x - r)} ${n(t.y + 3)}M${n(bx + 9 * bs)} ${n(by - 30 * bs)}L${n(t.x + r)} ${n(t.y + 3)}" stroke="${INK}" stroke-width="${OUT}" fill="none"/>` + at(bx, by, balloon(a, b, 0.78 * q), "a-sway", `--d:${3.6 + i * 0.5}s;--o:${-i}s`); });
			// 4: the zip line, with hangers down to the deck and a trolley
			const A4 = stops[12], B4 = stops[13], ph = 62 * q, sdA = A4.x < B4.x ? -1 : 1, pa = [A4.x + sdA * 30 * q, A4.y - ph], pb = [B4.x - sdA * 30 * q, B4.y - ph];
			const post = ([x, y]) => `<path d="M${n(x)} ${n(y + ph + 2)}V${n(y - 4)}" stroke="${INK}" stroke-width="${n(6 + OUT * 2)}"/><path d="M${n(x)} ${n(y + ph + 2)}V${n(y - 4)}" stroke="#8fa3c9" stroke-width="6"/><circle cx="${n(x)}" cy="${n(y - 4)}" r="5.500" fill="#ffe14a" stroke="${INK}" stroke-width="${OUT}"/>`;
			const cab = (t) => [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t + Math.sin(t * Math.PI) * 14 * q];
			let hang = ""; for (const [x, y] of every(seg(len(12), len(13)), 34 * q, 30 * q)) { const t = (x - pa[0]) / (pb[0] - pa[0] || 1); if (t > 0.08 && t < 0.92) { const c = cab(t); if (c[1] < y - pw) hang += `M${n(x)} ${n(c[1])}V${n(y)}`; } }
			s += `<path d="${hang}" stroke="${INK}" stroke-width="${IN}" fill="none"/>` + rope(poly(Array.from({ length: 13 }, (_, i) => cab(i / 12))), 1.6, "#cfd8ee", IN) + post(pa) + post(pb);
			const c0 = cab(0.22), c1 = cab(0.8); s += at(c0[0], c0[1], `<g class="sk-zip" data-dx="${n(c1[0] - c0[0])}" data-dy="${n(c1[1] - c0[1])}"><circle r="5" fill="#fff7d6" stroke="${INK}" stroke-width="${OUT}"/><path d="M0 5v10" stroke="${INK}" stroke-width="${OUT}"/><path d="M-9 15h18l-2 13h-14z" fill="#ffe14a" stroke="${INK}" stroke-width="${OUT}"/><path d="M1 17l-4 5h4l-2 5" stroke="${INK}" stroke-width="${IN}" fill="none"/></g>`);
			// 5: lightning walkway: two live cables and insulator posts
			const lw = path.pts.filter((p) => p[2] >= len(14) && p[2] <= len(15) && air(p) && p[1] < L[4].y - MODS[4].anchor[1] * geo(pick).S * K), zz = (pts, d) => every(pts, 9, 4).map(([x, y, nx, ny], i) => [x + nx * (d + (i % 2 ? 3.2 : -3.2) * Math.sign(d)), y + ny * (d + (i % 2 ? 3.2 : -3.2) * Math.sign(d))]);
			for (const sd of [1, -1]) if (lw.length > 1) s += rope(poly(offset(lw, sd * (pw / 2 + 15))), 2.4, "#ffe14a", IN);
			every(lw, 92 * q, 40 * q).forEach(([x, y, nx, ny], i) => { const sd = i % 2 ? 1 : -1, px = x + nx * sd * (pw / 2 + 16), py = y + ny * sd * (pw / 2 + 16); const bx2 = x + nx * sd * (pw / 2 + 34 * q), by2 = y + ny * sd * (pw / 2 + 34 * q); s += `<path d="M${n(px)} ${n(py + 12)}v-12" stroke="${INK}" stroke-width="${OUT}"/><ellipse cx="${n(px)}" cy="${n(py)}" rx="6" ry="3.500" fill="#fff7d6" stroke="${INK}" stroke-width="${IN}"/>` + at(bx2, by2 - 22 * q, `<g transform="scale(${n(0.8 * q)})"><path d="M-2 0l-12 22h10l-7 20l22 -27h-10l9 -15z" fill="#ffe14a" stroke="${INK}" stroke-width="${n(OUT / (0.8 * q))}"/></g>`, i % 2 ? "" : "a-flicker", `--d:${n(1.1 + i * 0.4)}s;--o:${-i * 0.3}s`); });
			// storm over the power island
			const stx = phone ? 70 : L[4].x < W / 2 ? W - 86 * q : 86 * q, sty = L[4].y - (phone ? 316 : 350 * q / 1.35);
			s += at(stx, sty, `<g class="a-flicker" style="--d:2.3s"><path d="M-6 6l-10 20h9l-6 18l20 -24h-9l8 -14z" fill="#ffe14a" stroke="${INK}" stroke-width="${OUT}"/></g>` + lineCloud(0, 8, 1.3 * q, "#56688f", "#3c4a6b") + lineCloud(34 * q, 20, 0.9 * q, "#6d7fa8", "#4b5a82"));
			// embers rise from the camp, confetti over the rink, mist on the lighthouse sea
			{ let e = ""; for (let i = 0; i < 6; i++) e += `<circle cx="${n(-u * 0.2 + R() * u * 0.5)}" cy="${n(-150 - R() * 70)}" r="${n(2 + R() * 1.6)}" fill="${i % 2 ? "#ffe14a" : "#f16932"}"/>`; s += at(L[1].x, L[1].y, e, "a-bob", "--d:1.7s"); }
			{ let e = ""; for (let i = 0; i < 10; i++) { const a = R() * 3; e += `<path d="M${n(-u + R() * u * 2)} ${n(-200 * q - R() * 60 + (i % 3) * 14)}l${n(Math.cos(a) * 6)} ${n(Math.sin(a) * 6)}" stroke="${SPR[i % 5]}" stroke-width="3" fill="none"/>`; } s += at(L[0].x, L[0].y, e, "a-bob", "--d:2.2s"); }
			// traffic: airships and birds
			if (side) [[0.1, (L[1].y + L[2].y) / 2, "#f9a93a", "#fff7d6", 1.1], [0.1, (L[2].y + L[3].y) / 2 - 330, "#7fcf62", "#fff7d6", 1.25], [0.13, (L[3].y + L[4].y) / 2 + 60, "#9a7cf0", "#ffe14a", 1], [0.88, L[5].y + 330, "#ff9ccb", "#fff7d6", 0.9], [0.14, L[0].y + 650, "#35bfb1", "#ffe14a", 1.15]].forEach(([f0, y, a, b, sc], i) => { s += at(W * f0, y, balloon(a, b, sc * q * 0.8) + `<path d="M-6 0h12l-2 9h-8z" fill="#c98f4e" stroke="${INK}" stroke-width="${OUT}" transform="translate(0 ${n(-26 * sc * q * 0.8)}) scale(${n(sc * q * 0.8 * 1.6)})"/>`, i % 2 ? "a-bob" : "", `--d:${4 + i * 0.6}s`); });
			const ship = (x, y, a, b, sc, dir) => `<g transform="translate(${n(x)} ${n(y)})"><g class="sk-ship" data-dir="${dir}"><g transform="scale(${dir} 1)">${airship(a, b, sc)}</g></g></g>`;
			s += ship(phone ? 322 : side ? W * 0.88 : W * 0.46, phone ? L[2].y - 262 : (L[2].y + L[3].y) / 2 + 30, "#ff9ccb", "#e0609f", 0.72 * q, 1) + ship(phone ? 318 : side ? W * 0.84 : W * 0.3, (L[4].y + L[5].y) / 2 + (phone ? 14 : 40), "#fbe07a", "#e39a12", 0.66 * q, -1) + (phone ? "" : ship(W * 0.82, (L[0].y + L[1].y) / 2 + 120, "#7adbd0", "#149488", 0.9 * q, -1));
			[[0.16, L[3].y - 190 * q, 1], [phone ? 0.3 : 0.5, L[1].y - (phone ? 300 : 40), 1.1], [0.72, L[0].y + 190 * q, 0.9]].forEach(([f, y, k], i) => { s += at(W * f, y, birds(k * q), "a-drift", `--d:${6 + i * 2}s;--o:${-i * 2}s`); });
			return s;
		},
		/* near: clouds you fly past */
		front: { parallax: 1.18, draw({ W, H, ly, lairs, pick }) {
			const { q } = geo(pick); let s = "";
			[[0, -1, 250], [1, 1, 262], [2, -1, -250], [3, 1, 276], [4, -1, 272], [5, 1, 250]].forEach(([w, sd, dy], i) => { s += at(sd < 0 ? -6 * q : W + 6 * q, ly(lairs[w].y + dy * (q > 1 ? 1.15 : 1)), lineCloud(0, 0, (1.5 + (i % 3) * 0.25) * q, w === 5 ? "#e9e4ff" : "#fff", w === 5 ? "#b9aef0" : mix(SKY[w], "#8fa3c9", 0.35)), "a-drift", `--d:${8 + i}s;--o:${-i * 1.3}s`); });
			s += bank(W, H - 30 * q, 34 * q, 99, "#fff", 200);
			return s;
		} },
	},
	animate(root, gsap, { zone, lairs, W, stops }) {
		root.querySelectorAll(".sk-ship").forEach((el, i) => { const dir = +el.dataset.dir, y = el.getBoundingClientRect ? (i === 0 ? (lairs[2].y + lairs[3].y) / 2 : i === 1 ? (lairs[4].y + lairs[5].y) / 2 : (lairs[0].y + lairs[1].y) / 2) : 0; zone(y - 260, y + 320, () => gsap.to(el, { x: dir * Math.min(W * 0.22, W > 1023 ? 90 : 999), duration: 16 + i * 4, yoyo: true, repeat: -1, ease: "sine.inOut" })); });
		root.querySelectorAll(".sk-zip").forEach((el) => zone(stops[13].y - 200, stops[12].y + 200, () => gsap.to(el, { x: +el.dataset.dx, y: +el.dataset.dy, duration: 3.6, yoyo: true, repeat: -1, repeatDelay: 0.8, ease: "sine.inOut" })));
		const sh = root.querySelector(".sk-shoot"); if (sh) zone(0, lairs[5].y + 300, () => gsap.timeline({ repeat: -1, repeatDelay: 5 }).fromTo(sh, { x: -80, y: -40, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.5, ease: "power1.in" }).to(sh, { x: 70, y: 34, opacity: 0, duration: 0.5, ease: "power1.out" }));
	},
};
