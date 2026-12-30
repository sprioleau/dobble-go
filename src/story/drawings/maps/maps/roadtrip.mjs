/* THE LONG WAY UP: one country, one road, one long day. Seen from slightly above; south (morning, the sea) at the bottom, the castle hill at dawn on top.
   Six composition ideas for the concept:
   1 Postcard strip: six framed views stacked, the road stitched through the frames. (Reads as six cards, not one country: rejected.)
   2 River source: the road follows one river from the sea up to a spring at the castle. (Water everywhere fights the harbour world.)
   3 Fold-out road atlas: flat map with contour lines and icons. (Clear, but dry: no light, no depth.)
   4 ONE ROAD, ONE DAY (chosen): a continuous landscape where every join is a real crossing you would remember from a trip: car park into
     the tree line, a covered bridge over the river, a fence and beach down to a night harbour, the quay road and pylons into the power station,
     terraces climbing to the castle with the sun coming up behind it. The light changes with each crossing, so position on the map = time of day.
   5 Night train: the whole map at night, each lair a lit island. (Loses the colour identity of each world.)
   6 Mountain spiral: all six worlds wrapped round one mountain. (Needs a tall cone: wastes the width on tablet and desktop.)
   Why 4: you notice it in a second (sea at the bottom, sunrise at the top, a road between), it lives in the JOINS as much as the worlds,
   and it widens naturally: more coast, more forest, more harbour on big screens rather than a stretched column. */
import { via, stop, lair, WORLDS, mix, rng, n, INK, OUT, IN, put, props as V2, sizesFor } from "../lib.mjs";
import rink from "../worlds/rink.mjs"; import camp from "../worlds/camp.mjs"; import orchard from "../worlds/orchard.mjs"; import light from "../worlds/light.mjs"; import power from "../worlds/power.mjs"; import castle from "../worlds/castle.mjs";
import * as A from "./roadtrip-art.mjs";

/* ---------- the plan: shared by layout and scenery, pure ---------- */
const GAPS = [500, 460, 490, 530, 470]; // world heights on the phone, uneven on purpose
function plan(pick, x, W) {
	const sk = W >= 1024 ? sizesFor(W).k ?? 1 : 1, v = pick({ phone: 1, tablet: 1.35, desktop: 1.25 * sk }), k = 0.8 * v; // on computers the engine grows stops and lairs by sk: the country grows with them
	// phone: the whole width. tablet: the middle 75%. desktop: a 50% band (nudged left of centre at 1440 so the card never covers the road). wide: the middle 50%.
	const band = pick({ phone: null, tablet: [0.125, 0.75], desktop: [W < 1700 ? 0.19 : 0.25, 0.5], wide: [0.25, 0.5] }), cl = (f) => Math.max(0, Math.min(1, f));
	const F = (p, d, t = p) => (band ? W * band[0] + cl(pick({ tablet: t, desktop: d })) * W * band[1] : x(p));
	// big screens get taller worlds: the extra height E[w] goes into the open country between lair w and lair w + 1, so the road climbs in soft S curves
	const hs = pick({ phone: 1, tablet: 1.12, desktop: 1.25 }), b = pick({ phone: 1, tablet: 1.1, desktop: 1.4 }), E = GAPS.map((g) => g * v * (hs - 1));
	const y = []; y[5] = 400 * v; for (let w = 4; w >= 0; w--) y[w] = y[w + 1] + GAPS[w] * v * hs;
	const lx = [F(0.5, 0.5), F(0.826, 0.86, 0.73), F(0.174, 0.16, 0.27), F(0.58, 0.52, 0.56), F(0.74, 0.86, 0.73), F(0.5, 0.5)];
	const bxr = F(0.14, 0.52), B1 = [bxr, y[1] - 194 * v], B2 = [bxr, y[1] - 268 * v]; // the bridge crosses the river straight up
	const S1 = [F(0.9, 0.9), y[4] - pick({ phone: 240, desktop: 262 }) * v], S2 = [F(0.06, 0.22), y[5] + 172 * v + 0.25 * E[4]], G1 = [lx[5], y[5] + 116 * v];
	const s1y = y[0] + (225 + (b - 1) * 190) * v;
	return { v, k, sk, F, y, lx, E, b, B1, B2, S1, S2, G1, G2: G1, s1y, height: Math.round(s1y + 200) };
}
const shoreOf = (P, W) => (x) => P.y[3] - 216 * P.v + 12 * P.v * Math.sin(x / W * 4 + 2);
const SELF = new Set([rink, camp, orchard]); // these modules' props scale themselves
/** Place a lair module's loose prop. cls: an a-* class for ambient motion. */
const lp = (mod, name, x, y, s = 1, o = {}) => { const body = mod.props[name]({ ...o, s }), inner = o.cls ? `<g class="${o.cls}" style="${o.st ?? ""}">${body}</g>` : body; return `<g transform="translate(${n(x)} ${n(y)})${SELF.has(mod) ? "" : ` scale(${o.flip ? -s : s} ${s})`}">${inner}</g>`; };
/** Place one of my own / v2 props, optionally inside an animated group. */
const pp = (fn, x, y, s = 1, o = {}) => (o.cls ? `<g transform="translate(${n(x)} ${n(y)})"><g class="${o.cls}" style="${o.st ?? ""}">${put(0, 0, s, fn, o)}</g></g>` : put(x, y, s, fn, o));
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Polyline of y = f(x) across the screen. */
const edge = (f, W, x0 = -20, x1 = W + 20, step = 14) => { let d = ""; for (let x = x0; x <= x1 + 1; x += step) d += `${d ? "L" : "M"}${n(x)} ${n(f(x))}`; return d; };
const below = (f, W, H, fill) => `<path d="${edge(f, W)}L${W + 20} ${H + 20}L-20 ${H + 20}z" fill="${fill}"/>`;
const line = (d, w = OUT, col = INK, extra = "") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" ${extra}/>`;

/** Everything the scenery needs to know about where things are, from ctx. */
function geo(ctx) {
	const P = plan(ctx.pick, ctx.x, ctx.W), { v, y, lx } = P, W = ctx.W, H = P.height, u = ctx.pick({ phone: 1, tablet: 1.18, desktop: 1.08 * P.sk }), big = ctx.bp !== "phone";
	const seaY = (x) => H - (30 + 240 * sm((x / W - 0.22) / 0.78));
	const forestY = (x) => y[0] - 292 * v + 9 * Math.sin(x / 37) + 6 * Math.sin(x / 13 + 1);
	const bx = (P.B1[0] + P.B2[0]) / 2, by = (P.B1[1] + P.B2[1]) / 2, lam = 70 * v + W * 0.08;
	const riverY = (x) => by + 16 * v * (Math.cos((x - bx) / lam) - 1) + 5 * v * (Math.cos((x - bx) / (lam * 0.37)) - 1) + 8 * v;
	const coastY = (x) => y[2] - 242 * v + 12 * v * Math.sin(x / W * 5 + 1);
	const shoreY = shoreOf(P, W), quayY = (x) => shoreY(x) - 30 * v;
	const fenceY = (x) => y[3] - 330 * v + 8 * v * Math.sin(x / W * 3);
	const cx = lx[5], arc = (y0, rise) => (x) => y0 + rise * Math.min(1.4, ((x - cx) / (W * 0.55)) ** 2);
	const hillA = arc(y[4] - 214 * v, 30 * v), hillB = arc((y[4] - 214 * v + y[5] + 66 * v) / 2 + 6 * v, 44 * v), hillC = arc(y[5] + 66 * v, 50 * v), crest = arc(y[5] - 112 * v, 74 * v);
	// where scenery may stand: clear of the road, stops, lair scenes, labels and bosses
	const block = [], pts = ctx.path.pts, clear = (x, yy, r = 18, h = 40, { under = false, pad = 10 } = {}) => {
		if (x < r * 0.2 || x > W - r * 0.2) return false;
		for (const [bx2, by2, br, bh] of block) if (Math.abs(x - bx2) < r + br && yy > by2 - bh - 6 && yy < by2 + h + 6) return false;
		for (const l of ctx.lairs) { const b = l.box; if (b && x > b[0] - r && x < b[0] + b[2] + r && yy > b[1] + 34 && yy < b[1] + b[3] + h) return false;
			if (Math.abs(x - l.labelAt.x) < r + 74 && yy > l.labelAt.y - 14 && yy < l.labelAt.y + h + 14) return false;
			if (Math.abs(x - l.bossAt.x) < r + 24 && yy > l.bossAt.y - 64 && yy < l.bossAt.y + h + 4) return false; }
		for (const s of ctx.stops) if (Math.abs(x - s.x) < r + (s.boss ? 58 : 32) * P.sk && yy > s.y - 24 * P.sk && yy < s.y + h + 26 * P.sk) return false;
		for (const s of ctx.stops) if (Math.abs(x - s.x) < r + 30 * P.sk && yy > s.y - 72 * P.sk && yy <= s.y - 24 * P.sk) return false; // nothing right behind Slice's head
		for (const q of pts) if ((under || !q[4]) && Math.abs(x - q[0]) < r + pad + 8 && yy > q[1] - 12 && yy < q[1] + h + 10) return false;
		return true;
	};
	/** The road between two rows of one world, as a path string. */
	const seg = (w, y0, y1, any = false) => { let d = ""; for (const q of pts) if ((any || q[3] === w) && q[1] >= y0 && q[1] <= y1) d += `${d ? "L" : "M"}${n(q[0])} ${n(q[1])}`; return d; };
	const S = (p, d) => (big ? W * (0.04 + 0.92 * d) : P.F(p, p)); // scenery x: the whole screen on big sizes, outer quarters included
	return { ...P, S, W, H, u, big, quayY, seaY, forestY, riverY, coastY, shoreY, fenceY, hillA, hillB, hillC, crest, bx, by, clear, seg, pts, block };
}
const COL = { sea: "#8fe0e6", seaL: "#c2f1f1", sand: "#ffedc2", prom: "#ffe1ee", tarmac: "#cfc8ee", camp: "#fbe2ae", campD: "#f3cf8f", glade: "#fff0cf", river: "#7fc9f0", orch: "#d6efb4", orchD: "#c3e59e", dusk: "#eceaa6", duskSand: "#f2c5c0",
	shallow: "#4a66cc", deep: "#2f4bb5", quay: "#8d96e3", night: "#5d68c6", nightD: "#4f59b6", power: "#4aa39f", apron: "#7fcfc4", hA: "#7cc3a0", hB: "#b4d98c", hC: "#ecdf8c" };

/* ---------- ground: one landscape, six lights, five crossings ---------- */
function ground(ctx) {
	const g = geo(ctx), { W, H, v, u, y, lx } = g, R = rng(7); let s = "";
	const lip = (f, col, d = 6) => line(edge((x) => f(x) + d / 2 + 1, W), d, mix(col, INK, 0.2)) + line(edge(f, W));
	// 5 castle hill: three terraces, each lighter as the sun reaches it
	s += below(g.crest, W, H, COL.hC) + line(edge(g.crest, W));
	s += below(g.hillC, W, H, COL.hB) + lip(g.hillC, COL.hB) + below(g.hillB, W, H, COL.hA) + lip(g.hillB, COL.hA);
	// 4 power station yard, before dawn
	s += below(g.hillA, W, H, COL.power); { const cd = edge((x) => g.hillA(x) + 12 * v, W); s += line(cd, 24 * v + OUT * 2) + line(cd, 24 * v, "#b9a9d6", `stroke-linecap="butt"`) + A.planks(cd, 24 * v, "#8d7cb8", 21) + line(edge((x) => g.hillA(x) + 20 * v, W), 5, "#8d7cb8", `stroke-dasharray="30 44" opacity=".7"`); }
	s += `<ellipse cx="${lx[4]}" cy="${y[4] + 6 * v}" rx="${190 * v}" ry="${84 * v}" fill="${COL.apron}"/><ellipse cx="${lx[4]}" cy="${y[4] + 6 * v}" rx="${178 * v}" ry="${76 * v}" fill="none" stroke="#f9d744" stroke-width="3" stroke-dasharray="10 9" stroke-linecap="butt" opacity=".8"/>`;
	for (let i = 0; i < 16; i++) { const x = R() * W, yy = y[4] - 190 * v + R() * 370 * v; s += `<path d="M${n(x)} ${n(yy)}h${n(18 + R() * 22)}" stroke="${mix(COL.power, "#ffffff", 0.22)}" stroke-width="3" fill="none"/>`; }
	// 3 night land north of the harbour, then the water
	s += below(g.fenceY, W, H, COL.night);
	for (let i = 0; i < 9; i++) { const x = R() * W, yy = g.fenceY(x) + 24 * v + R() * 120 * v; if (yy < g.shoreY(x) - 20) s += `<ellipse cx="${n(x)}" cy="${n(yy)}" rx="${n(26 + R() * 30)}" ry="9" fill="${COL.nightD}"/>`; }
	{ const qd = edge(g.quayY, W); s += line(qd, 15 * v + 5, COL.nightD) + line(qd, 15 * v, "#7a84d6") + line(qd, 2, "#c9d0ff", `stroke-dasharray="10 12" stroke-linecap="butt"`); }
	s += below(g.shoreY, W, H, COL.deep) + line(edge((x) => g.shoreY(x) + 7, W), 14 + OUT * 2) + line(edge((x) => g.shoreY(x) + 7, W), 14, COL.quay) + A.planks(edge((x) => g.shoreY(x) + 7, W), 14, mix(COL.quay, INK, 0.3), 17);
	s += line(edge((x) => g.shoreY(x) + 20, W), 3, "#dbe6ff", `stroke-dasharray="14 22" opacity=".7"`);
	const shal = (x) => g.coastY(x) - 96 * v + 14 * Math.sin(x / 53) + 7 * Math.sin(x / 21 + 1);
	s += below(shal, W, H, COL.shallow);
	// moon and stars lying on the water: it is night here
	const mx = lx[3] < W / 2 ? W - 70 * u : 62 * u, my = y[3] - 150 * v;
	s += `<g class="a-twinkle" style="--d:4s"><ellipse cx="${mx}" cy="${my}" rx="${24 * u}" ry="${10 * u}" fill="#fff3a6" opacity=".85"/></g>` + line(`M${mx - 30 * u} ${my + 17 * u}h${60 * u}M${mx - 18 * u} ${my + 29 * u}h${36 * u}`, 3, "#fff3a6", `opacity=".6"`);
	for (let i = 0; i < Math.round(W / 26); i++) { const x = R() * W, yy = g.shoreY(x) + 34 + R() * (g.coastY(x) - 60 * v - g.shoreY(x) - 40); s += `<g class="a-twinkle" style="--d:${n(2 + R() * 3)}s;--o:${n(-R() * 4)}s">${V2.sparkle(x, yy, 2.5 + R() * 3, "#dbe6ff", 0.9)}</g>`; }
	// pier (wood) from the orchard coast to the island, causeway (stone) from the island to the quay
	const pier = g.seg(3, y[3] + 22 * v, g.coastY(lx[2]) + 30 * v), cause = g.seg(4, y[3] - 236 * v, y[3] - 30 * v);
	if (cause) s += A.tube(cause, ctx.size.path + 28, "#aab6f4") + A.planks(cause, ctx.size.path + 28, "#6f7fd9", 13);
	if (pier) s += A.tube(pier, ctx.size.path + 26, "#c98032") + A.planks(pier, ctx.size.path + 26, "#8a4f14", 8);
	// 2 orchard: dusk beach on its far side, then the rows
	const beach = (x) => g.coastY(x) - 24 * v;
	s += below((x) => beach(x) - 44 * v + 5 * Math.sin(x / 37), W, H, "#7a5fd0") + below((x) => beach(x) - 26 * v + 5 * Math.sin(x / 29 + 1), W, H, "#d27ab8") + below((x) => beach(x) - 11 * v + 4 * Math.sin(x / 23 + 2), W, H, "#ffb08a");
	s += below(beach, W, H, COL.duskSand) + line(edge((x) => beach(x) - 3, W), 5, "#dbe6ff") + below(g.coastY, W, H, COL.dusk) + line(edge(g.coastY, W));
	const fade = (x) => g.coastY(x) + 58 * v + 10 * Math.sin(x / 31) + 7 * Math.sin(x / 12 + 2);
	s += below(fade, W, H, COL.orch);
	s += `<clipPath id="rt-or"><path d="${edge(fade, W)}L${W + 20} ${H + 20}L-20 ${H + 20}z"/></clipPath><clipPath id="rt-or2"><path d="${edge((x) => g.riverY(x), W)}L${W + 20} -20L-20 -20z"/></clipPath>`;
	let rows = ""; for (let x = -H * 0.02 - 400; x < W + 400; x += 62 * u) rows += `M${n(x)} ${n(y[2] - 300 * v)}l${n(160 * v + g.E[1] * 0.286)} ${n(560 * v + g.E[1])}`;
	s += `<g clip-path="url(#rt-or)"><g clip-path="url(#rt-or2)">${line(rows, 16 * u, COL.orchD)}</g></g>`;
	// 1 camp: forest floor, glade round the fire, the river on its far side
	s += below(g.riverY, W, H, COL.camp);
	for (let i = 0; i < Math.round(W / 40); i++) { const x = R() * W, yy = g.riverY(x) + 40 * v + R() * 400 * v; if (yy < g.forestY(x) - 20) s += `<ellipse cx="${n(x)}" cy="${n(yy)}" rx="${n(30 + R() * 44)}" ry="${n(9 + R() * 6)}" fill="${COL.campD}"/>`; }
	s += `<ellipse cx="${lx[1]}" cy="${y[1] + 8 * v}" rx="${176 * v}" ry="${72 * v}" fill="${COL.glade}"/>`;
	const rv = edge(g.riverY, W, -40, W + 40);
	s += line(rv, 46 * v + 16, "#e8c98a") + line(rv, 46 * v + OUT * 2) + line(rv, 46 * v, COL.river) + line(edge((x) => g.riverY(x) - 9 * v, W), 3, "#d8f0fd", `stroke-dasharray="${26 * v} ${34 * v}"`) + line(edge((x) => g.riverY(x) + 10 * v, W), 3, "#d8f0fd", `stroke-dasharray="${16 * v} ${48 * v}" stroke-dashoffset="30"`);
	// bridge deck
	const [b1, b2] = [g.B1, g.B2], ux = b2[0] - b1[0], uy = b2[1] - b1[1], ul = Math.hypot(ux, uy), ex = ux / ul * 14, ey = uy / ul * 14, deck = `M${n(b1[0] - ex)} ${n(b1[1] - ey)}L${n(b2[0] + ex)} ${n(b2[1] + ey)}`;
	s += A.tube(deck, ctx.size.path + 24, "#c98032", `stroke-linecap="butt"`) + A.planks(deck, ctx.size.path + 24, "#8a4f14", 7);
	// 0 seaside town: promenade, car park behind the rink, sand, the sea
	s += below(g.forestY, W, H, "#bfe3a0") + line(edge(g.forestY, W), IN); { const pv = (x) => g.forestY(x) + 20 * v + 5 * Math.sin(x / 19); s += below(pv, W, H, COL.prom) + line(edge((x) => pv(x) + 3, W), 7 + OUT * 2) + line(edge((x) => pv(x) + 3, W), 7, "#fff7e6"); }
	{ const px = lx[0] + 104 * v, py = y[0] - 214 * v; s += `<ellipse cx="${n(px)}" cy="${n(py + 4)}" rx="${78 * v}" ry="${40 * v}" fill="#e9b0cd"/><ellipse cx="${n(px)}" cy="${n(py)}" rx="${78 * v}" ry="${40 * v}" fill="#fff7e6" stroke="${INK}" stroke-width="${OUT}"/><ellipse cx="${n(px)}" cy="${n(py)}" rx="${64 * v}" ry="${31 * v}" fill="${COL.tarmac}" stroke="${INK}" stroke-width="${IN}"/>`; }
	for (let i = 0; i < Math.round(W / 30); i++) { const x = R() * W, yy = y[0] - 120 * v + R() * 330 * v; if (yy < g.seaY(x) - 70) s += `<path d="M${n(x)} ${n(yy)}l7 4.500l-7 4.500l-7 -4.500z" fill="#ffd0e4"/>`; }
	const sandY = (x) => g.seaY(x) - 54 * u + 7 * Math.sin(x / 23) - 34 * (1 - sm(x / W / 0.3)) * v;
	s += below(sandY, W, H, COL.sand) + line(edge(sandY, W), 8 + OUT * 2) + line(edge(sandY, W), 8, "#fff7e6") + A.planks(edge(sandY, W), 8, "#e0609f", 16);
	s += below(g.seaY, W, H, COL.sea) + line(edge((x) => g.seaY(x) + 1, W), 6, "#fff") + line(edge((x) => g.seaY(x) + 16, W), 3, COL.seaL, `stroke-dasharray="22 16"`) + line(edge((x) => g.seaY(x) + 34, W), 3, COL.seaL, `stroke-dasharray="12 30"`);
	// boardwalk under the first stretch of road
	const bw = g.seg(0, y[0] + 56 * v, H);
	if (bw) s += A.tube(bw, ctx.size.path + 26, "#f2d2a2") + A.planks(bw, ctx.size.path + 26, "#c98032", 9);
	// a soft verge the whole way: it is one road
	s += line(g.seg(0, 0, H, true), ctx.size.path + 11, "#ffffff", `opacity=".28"`);
	return s;
}

/* ---------- props: places along the road ---------- */
function scenery(ctx) {
	const g = geo(ctx), { W, H, v, u, y, lx, big, clear } = g, R = rng(21), items = [], add = (yy, svg) => items.push([yy, svg]);
	const C = (m) => V2[m];
	const sideOf = (x) => (x < W / 2 ? 1 : -1);
	/** Try a list of [x, y] spots; use the first that is clear. */
	const first = (spots, r, h) => spots.find(([x, yy]) => clear(x, yy, r, h));
	const tryAdd = (x, yy, r, h, svg, o) => { if (clear(x, yy, r, h, o)) { add(yy, typeof svg === "function" ? svg() : svg); return true; } return false; };

	/* road signs: at the start of every world the road tells you what is coming */
	ctx.stops.forEach((st, i) => { if (st.j !== 0) return; const w = st.world, id = WORLDS[w].sym; const spots = [[46, 14], [-46, 14], [52, -22], [-52, -22], [60, 34], [-60, 34]].map(([dx, dy]) => [st.x + dx * sideOf(st.x) * u, st.y + dy * u]); const ok = first(spots, 13, 44 * u); if (ok) { g.block.push([ok[0], ok[1], 16 * u, 46 * u]); add(ok[1], pp(A.roadSign, ok[0], ok[1], 0.9 * u, { id, a: WORLDS[w].dark })); } });

	if (big) g.block.push([g.S(0.8, 0.86), y[2] - 20 * v, 80 * u, 50 * u]);
	// the royal approach: an upright gate across the last straight piece of road, clipped topiary and hedges in a level row either side
	{ const gx = g.G1[0], gy = (g.G1[1] + g.G2[1]) / 2 + 12 * v, gw = (ctx.size.path + 34) / u; /* gate arch left out: the straight piece under the castle is too short for it at 390 */
		for (const [dx, nm, sc] of [[gw / 2 + 40, "topiary", 0.9], [-(gw / 2 + 86), "hedge", 0.9], [gw / 2 + 86, "hedge", 0.9]]) { const x = gx + dx * u, yy = gy + (nm === "hedge" ? 2 : 0); if (tryAdd(x, yy, 14, 30, () => lp(castle, nm, x, yy, sc * u), { pad: 0 })) g.block.push([x, yy, 22 * u, 50 * u]); } }
	// SET PIECE: the giant windmill above the orchard, sails turning
	{ const ws = big ? 1.75 * u : 1.25, spots = big ? [[g.S(0.5, 0.58), y[2] - 120 * v], [g.S(0.5, 0.7), y[2] - 60 * v], [g.S(0.5, 0.62), y[2] + 40 * v], [g.S(0.5, 0.86), y[2] - 150 * v], [g.S(0.5, 0.3), y[2] + 170 * v], [g.S(0.5, 0.9), y[2] + 60 * v]] : [[58, y[2] - 162 * v], [330, y[2] - 20 * v], [60, y[2] + 190 * v]];
		const ok = spots.find(([a, b]) => clear(a, b, 30 * ws, 74 * ws, { under: true })); if (ok) { add(ok[1], pp(A.windmill, ok[0], ok[1], ws)); g.block.push([ok[0], ok[1], 40 * ws, 112 * ws]); } }
	// JOINS as places: dune grass where the boardwalk meets the sand; young pines thinning into the town verge; hedgerows on the river's orchard bank
	for (let x = 20; x < W; x += 44 * u) { const yy = g.seaY(x) - 54 * u + 7 * Math.sin(x / 23) - 34 * (1 - sm(x / W / 0.3)) * v - 5; if (R() < 0.7) tryAdd(x, yy, 10, 14, () => pp(A.dune, x, yy, u, { cls: "a-sway", st: `--d:${n(2.5 + R() * 2)}s` }), { pad: 2 }); }
	for (let x = 34; x < W - 30; x += 38 * u) { if (R() < 0.45) continue; const yy = g.forestY(x) + (4 + R() * 22) * v, sc = (0.3 + R() * 0.16) * u; tryAdd(x, yy, 12, 40 * sc, () => pp(C("pine"), x, yy, sc, { a: "#2a9d64", b: "#157a52" }), { pad: 4 }); }
	for (let x = 20; x < W; x += 54 * u) { const yy = g.riverY(x) - 36 * v; if (Math.abs(x - g.bx) > 60 * v && R() < 0.8) tryAdd(x, yy, 24, 20, () => pp(C("bush"), x, yy, 0.8 * u, { a: "#58b56b", b: "#2f8a55" }) + (R() < 0.5 ? pp(A.flowers, x + 4, yy - 12 * u, u, { a: "#ffc4e0" }) : ""), { pad: 2 }); }
	// sparks round the plant: the yard is live in every state
	for (const [dx, dy, i] of [[-150, -20, 0], [160, -64, 1], [-96, 66, 2], [120, 74, 3], [-176, 40, 4], [40, -150, 5]]) { const x = lx[4] + dx * g.k / 0.8 * 0.8, yy = y[4] + dy * g.k / 0.8 * 0.8; if (x > 14 && x < W - 14) add(yy, `<g transform="translate(${n(x)} ${n(yy)})"><g class="${i % 2 ? "a-flicker" : "a-twinkle"}" style="--d:${n(0.5 + i * 0.17)}s;--o:${n(-i * 0.3)}s">${put(0, 0, 1.1 * u, A.zap)}</g></g>`); }
	/* 0 seaside town */
	const carCols = ["#f16932", "#6f97f5", "#f9d744", "#35bfb1", "#c6a5ff", "#ff9ccb"]; let ci = 0;
	{ const px = lx[0] + 104 * v, py = y[0] - 214 * v; g.block.push([px, py + 40 * v, 84 * v, 130 * v]);
		add(py - 8 * v, lp(rink, "donutSign", px - 4 * v, py - 12 * v, 1.5 * u, { cls: "a-bob", st: "--d:3s" }));
		add(py + 6 * v, pp(A.van, px + 34 * v, py + 8 * v, 0.9 * u, { flip: true }) + pp(A.parasol, px + 62 * v, py + 4 * v, 0.7 * u, { a: "#ff9ccb" }));
		add(py + 16 * v, pp(A.car, px - 40 * v, py + 16 * v, 0.95 * u, { a: carCols[1] }) + lp(rink, "soda", px + 6 * v, py + 22 * v, 0.9 * u)); }
	// ferris wheel on the promenade: the town's landmark
	{ const fx = big ? g.S(0, 0.1) - 20 : 58, fy = y[0] + (big ? 96 : 142) * v, ws = big ? 1.5 * u : 1; add(fy, pp(A.wheel, fx, fy, ws)); g.wheelAt = [fx, fy]; }
	// beach huts and parasols follow the sand
	const hutCols = [["#ff9ccb", "#35bfb1"], ["#f9d744", "#f16932"], ["#6f97f5", "#ff9ccb"], ["#35bfb1", "#f9d744"]];
	for (let i = 0, x = W * 0.46; x < W - 20; x += 46 * u, i++) { const yy = g.seaY(x) - 40 * u; if (i % 3 === 2) tryAdd(x, yy + 14, 14, 40, () => pp(A.parasol, x, yy + 16, 0.8 * u, { a: ["#f16932", "#6f97f5", "#ff9ccb"][i % 3], cls: "a-sway", st: `--d:${3 + i % 3}s` })); else tryAdd(x, yy, 14, 40, () => pp(A.hut, x, yy, 0.82 * u, { a: hutCols[i % 4][0], roof: hutCols[i % 4][1] })); }
	for (let i = 0; i < 3; i++) { const x = W * (0.5 + 0.2 * i) + 14, yy = g.seaY(x) + 44 + 20 * (i % 2); if (yy < H - 20) add(yy, lp(light, "wave", x, yy, u, { cls: "a-drift", st: `--d:${4 + i}s;--o:${-i}s` })); }
	{ const x = W * 0.9, yy = g.seaY(x) + 70; add(yy, lp(light, "sailboat", x, yy, 0.8 * u, { cls: "a-bob", st: "--d:2.6s" })); }
	// promenade furniture
	for (const [dx, dy, nm, s] of [[-178, 30, "bench", 0.9], [176, -18, "soda", 0.9], [-196, -70, "cone", 0.8], [200, 36, "skate", 0.9]]) { const x = lx[0] + dx * v, yy = y[0] + dy * v; if (big) tryAdd(x, yy, 14, 26, () => lp(rink, nm, x, yy, s * u)); }
	for (const f of big ? [0.06, 0.3, 0.72, 0.96] : [0.99]) { const x = g.S(f, f), yy = y[0] + (big ? 150 : 16) * v; tryAdd(x, yy, 8, 36, () => pp(A.lamp, x, yy, u)); }
	if (big) for (const [f, dy, nm, sc] of [[0.04, -150, "discoBall", 1.5], [0.96, -150, "spotlight", 1.4], [0.3, 60, "speaker", 1.1], [0.9, 40, "bench", 1.1], [0.62, 210, "vinyl", 1.1], [0.42, 150, "soda", 1.1]]) { const x = g.S(f, f), yy = y[0] + dy * v; tryAdd(x, yy, 18, 40, () => lp(rink, nm, x, yy, sc * u)); }
	if (big) { // the town: a street of houses each side of the rink
		const hc = [["#ffc4e0", "#e0609f"], ["#fff1a8", "#f16932"], ["#c9d9ff", "#3f6fe8"], ["#c8f1eb", "#149488"], ["#ffc4e0", "#a8336f"]];
		for (const side of [-1, 1]) for (let i = 0; i < (W > 1100 ? 5 : 2); i++) { const x = lx[0] + side * (236 * v + i * 66 * u), yy = y[0] - 70 * v - (i % 2) * 46 * u; tryAdd(x, yy, 22, 44, () => pp(C("house"), x, yy, 1.25 * u, { a: hc[(i + (side > 0 ? 2 : 0)) % 5][0], roof: hc[(i + (side > 0 ? 2 : 0)) % 5][1], lit: "#cfe6ff" })); }
	}
	// the hedge where the town stops and the forest starts
	for (let x = 16; x < W; x += 50 * u) { const yy = g.forestY(x) + 8; if (R() < 0.75) tryAdd(x, yy, 22, 20, () => pp(C("bush"), x, yy, 0.72 * u, { a: "#58b56b", b: "#2f8a55" })); }

	/* 1 forest campground: pines thick at the edges, thin round the glade */
	g.block.push([g.bx, g.by + 50 * v, 46 * v, 100 * v]);
	if (!big) g.block.push([W * 0.82, y[1] - 236 * v, 34, 110]);
	let pitch = null;
	if (big) { // a second pitch across the clearing
		const sx = g.S(0.2, 0.24), sy = y[1] + 30 * v; const ok = pitch = first([[sx, sy], [sx - 60, sy + 40], [sx + 40, sy - 60]], 60, 60);
		if (ok) { add(ok[1] - 14, lp(camp, "tent", ok[0] - 30 * u, ok[1] - 14, 1.7 * u, { a: "#35bfb1" })); add(ok[1] + 4, lp(camp, "kettle", ok[0] + 96 * u, ok[1] + 4, 1.1 * u)); add(ok[1] + 30, lp(camp, "signpost", ok[0] - 100 * u, ok[1] + 30, 1.1 * u)); add(ok[1] + 34, lp(camp, "woodpile", ok[0] + 70 * u, ok[1] + 40, u)); add(ok[1] + 12, lp(camp, "campfire", ok[0] + 34 * u, ok[1] + 12, 0.9 * u)); add(ok[1] + 20, lp(camp, "log", ok[0] - 8 * u, ok[1] + 26, 0.9 * u)); add(ok[1] - 6, lp(camp, "lantern", ok[0] + 70 * u, ok[1] - 6, u)); }
	}
	const GROVES = [[0.05, 0.3, 0.085], [0.3, 0.78, 0.1], [0.47, 0.2, 0.08], [0.66, 0.8, 0.085], [0.97, 0.45, 0.07]];
	const pineC = [["#1f8f6a", "#0f6a55"], ["#2a9d64", "#157a52"], ["#177a63", "#0b5a4c"]];
	const top1 = (x) => g.riverY(x) + 46 * v, bot1 = (x) => g.forestY(x) - 6;
	for (let i = 0, made = 0; i < (big ? 1500 : 400) && made < Math.round(W * v / (big ? 30 : 15)); i++) {
		const x = big ? R() * W : 44 + R() * (W - 88), t = R(), yy = top1(x) + t * (bot1(x) - top1(x)), edgeBias = Math.abs(x / W - 0.5) * 2, s = (0.5 + R() * 0.28) * u;
		if (big) { if (!GROVES.some(([gx, gt, gr]) => Math.hypot((x / W - gx) / gr, (t - gt) / (gr * 2.1)) < 1 - R() * 0.25)) continue; } else
		if (R() > 0.3 + edgeBias * 0.7 && t > 0.12 && t < 0.9) continue;
		if (Math.hypot((x - lx[1]) / 1.6, yy - y[1] - 30 * v) < 92 * v && yy > y[1] - 60 * v) continue;
		if (pitch && Math.hypot((x - pitch[0]) / 1.5, yy - pitch[1] - 10) < 104 * u) continue;
		if (items.some(([iy, , ix]) => ix !== undefined && Math.abs(ix - x) < 26 * u && Math.abs(iy - yy) < 18 * u)) continue;
		if (clear(x, yy, 16 * u, 62 * s, { pad: 4 })) { const pc = pineC[made % 3]; items.push([yy, pp(C("pine"), x, yy, s, { a: pc[0], b: pc[1], cls: made % 4 === 0 ? "a-sway" : "", st: `--d:${n(3.5 + R() * 2)}s;--o:${n(-R() * 3)}s` }), x]); made++; }
	}
	for (const [dx, dy, nm, s] of [[-150, 70, "woodpile", 0.9], [-118, -150, "tent", 0.8], [150, 80, "stump", 0.9], [-70, 96, "log", 0.9], [20, 110, "backpack", 0.8]]) { const x = lx[1] + dx * v * (big ? 1.25 : 1), yy = y[1] + dy * v; tryAdd(x, yy, 16, 30, () => lp(camp, nm, x, yy, s * u)); }
	// river life
	for (let i = 0; i < Math.round(W / 130) + 1; i++) { const x = (i + 0.3 + R() * 0.4) * W / (Math.round(W / 130) + 1), yy = g.riverY(x) + 27 * v; if (Math.abs(x - g.bx) > 46) { add(yy, pp(A.reeds, x, yy, u, { cls: "a-sway", st: `--d:${3 + i % 3}s` })); if (i % 2) add(yy - 50 * v, pp(C("rock"), x + 30, yy - 49 * v, 0.5 * u, { a: "#d9cfe6", b: "#a99fc4" })); } }
	for (const f of big ? [0.18, 0.74, 0.9] : [0.72]) { const x = W * f, yy = g.riverY(x) + 3; if (Math.abs(x - g.bx) > 50) add(yy, pp(A.duck, x, yy, 0.8 * u, { cls: "a-bob", st: `--d:${2.2 + f}s`, flip: f > 0.5 })); }
	// the covered bridge: the road goes in one end and out the other
	{ const [b1, b2] = [g.B1, g.B2], ang = Math.atan2(b2[1] - b1[1], b2[0] - b1[0]) * 180 / Math.PI, len = Math.hypot(b2[0] - b1[0], b2[1] - b1[1]) * 0.9;
		add(g.by + 40, `<g transform="translate(${n(g.bx)} ${n(g.by)}) rotate(${n(ang)})">${A.bridgeRoof(V2.mk(1), { len, w: ctx.size.path + 40 })}</g>`); }

	/* 2 orchard rows */
	const top2 = (x) => g.coastY(x) + 30 * v, bot2 = (x) => g.riverY(x) - 44 * v;
	for (let r = 0; r < 34; r++) for (let cI = -14; cI < 44; cI++) {
		const yy = y[2] - 196 * v + r * 50 * u, x = cI * 62 * u + (yy - (y[2] - 300 * v)) * (160 / 560) - 400 + 31 * u + ((-H * 0.02) % (62 * u));
		if (x < -10 || x > W + 10 || yy < top2(x) + 30 || yy > bot2(x)) continue;
		if (Math.hypot((x - lx[2]) / 1.5, yy - y[2] - 20 * v) < 100 * v) continue;
		if ((r * 7 + cI * 3) % 5 === 0) continue;
		if (big && Math.sin(x / (150 * u) + 1.3) + Math.sin(yy / (120 * u) + x / (400 * u)) < 0.35) continue; // groves with clearings
		if (clear(x, yy, 20 * u, 46 * u, { pad: 14 })) add(yy, lp(orchard, "tree", x, yy, 0.86 * u, { cls: (r + cI) % 3 === 0 ? "a-sway" : "", st: `--d:${3.2 + (r % 3) * 0.7}s;--o:${-cI % 4}s`, fruit: (r + cI) % 4 !== 1 }));
	}
	for (const [dx, dy, nm, s] of [[150, 64, "haybale", 0.9], [-128, 96, "basket", 0.9], [176, -40, "crate", 0.9], [120, 110, "wateringCan", 0.8], [-150, -168, "beehive", 0.9]]) { const x = lx[2] + dx * v * (big ? 1.2 : 1), yy = y[2] + dy * v; tryAdd(x, yy, 14, 26, () => lp(orchard, nm, x, yy, s * u)); }
	if (big) { const x = g.S(0.8, 0.86), yy = y[2] - 20 * v; if (tryAdd(x, yy, 30, 40, () => lp(orchard, "cart", x, yy, 1.15 * u))) { add(yy + 14, lp(orchard, "haybale", x - 70 * u, yy + 14, u)); add(yy + 22, lp(orchard, "basket", x + 54 * u, yy + 22, u)); } }
	for (let x = 24; x < W; x += 58 * u) { const yy = g.coastY(x) + 13; tryAdd(x, yy, 26, 14, () => lp(orchard, "fence", x, yy, 0.9 * u), { pad: 0 }); }

	// pylons march from the quay to the station, cables sagging between
	const py = [[g.S(0.98, 0.97), y[3] - 250 * v], [g.S(0.34, 0.6), y[3] - 330 * v], [lx[4] - 196 * v, y[4] + 96 * v]].slice(0, big ? 3 : 2).map(([x, yy], i) => first([...(i === (big ? 2 : 1) ? [[lx[4] - 196 * v, y[4] + 96 * v], [lx[4] - 96 * v, y[4] + 160 * v], [lx[4] - 140 * v, y[4] + 170 * v], [lx[4] - 60 * v, y[4] + 170 * v]].slice(big ? 0 : 1) : []), [x, yy], [x - 30, yy], [x + 30, yy], [x, yy - 30], [x, yy + 30], [x - 50, yy - 20], [x + 50, yy + 20]], 12, 70 * u) ?? null).filter(Boolean);
	const ps = 0.95 * u; let cables = "";
	py.forEach(([x, yy], i) => { add(yy, lp(power, "pylon", x, yy, ps)); if (i) { const [px, pyy] = py[i - 1]; for (const [ax, ay] of [[-22, -62], [22, -62]]) { const x0 = px + ax * ps, y0 = pyy + ay * ps, x1 = x + ax * ps, y1 = yy + ay * ps; cables += `M${n(x0)} ${n(y0)}Q${n((x0 + x1) / 2)} ${n((y0 + y1) / 2 + 26 * u)} ${n(x1)} ${n(y1)}`; } } });
	{ const [x, yy] = py[0] ?? [W, 0]; if (py.length) for (const ax of [-22, 22]) cables += `M${W + 30} ${n(yy - 30 * ps)}Q${n((W + 30 + x) / 2)} ${n(yy - 30 * ps)} ${n(x + ax * ps)} ${n(yy - 62 * ps)}`; const l = py[py.length - 1]; if (l && l[0] < lx[4] - 40 * g.k) for (const ax of [-22, 22]) cables += `M${n(l[0] + ax * ps)} ${n(l[1] - 62 * ps)}Q${n((l[0] + lx[4]) / 2)} ${n(l[1] - 70 * ps)} ${n(lx[4] - 111 * g.k + ax * 0.5)} ${n(y[4] - 104 * g.k)}`; }
	py.forEach(([x, yy]) => g.block.push([x, yy, 22 * u, 90 * u]));
	g.cables = cables; g.py = py;
	/* 3 night harbour */
	const wTop = (x) => g.shoreY(x) + 44, wBot = (x) => g.coastY(x) - 44 * v;
	const boats = big ? [["sailboat", 0.1, 0.62, 1.1], ["rowboat", 0.86, 0.72, 1], ["buoy", 0.3, 0.36, 1], ["buoy", 0.74, 0.3, 1], ["sailboat", 0.92, 0.34, 0.9], ["rowboat", 0.2, 0.2, 0.9], ["rocks", 0.04, 0.4, 1], ["rock", 0.97, 0.55, 1]] : [["sailboat", 0.14, 0.34, 0.85], ["buoy", 0.9, 0.42, 0.9], ["rowboat", 0.84, 0.8, 0.85], ["rock", 0.05, 0.62, 0.9]];
	for (const [nm, fx, fy, s] of boats) { const x = W * fx, yy = wTop(x) + fy * (wBot(x) - wTop(x)); tryAdd(x, yy, 24, 40, () => lp(light, nm, x, yy, s * u, { cls: nm.startsWith("rock") ? "" : "a-bob", st: `--d:${n(2.4 + fx)}s;--o:${n(-fy * 2)}s`, flip: fx > 0.5 }), { under: true }); }
	for (let i = 0; i < Math.round(W / 60); i++) { const x = R() * W, yy = wTop(x) + R() * (wBot(x) - wTop(x)); tryAdd(x, yy, 18, 12, () => lp(light, "wave", x, yy, u, { cls: "a-drift", st: `--d:${n(4 + R() * 3)}s;--o:${n(-R() * 4)}s` }), { under: true }); }
	{ const x = W * (big ? 0.24 : 0.78), yy = wTop(x) + (big ? 0.5 : 0.22) * (wBot(x) - wTop(x)); const ok = first([[x, yy], [x + 40, yy + 30], [x - 40, yy - 20], [W * 0.5, yy], [W * 0.16, yy + 40]], 58 * u, 70 * u); if (ok) { add(ok[1], pp(A.whale, ok[0], ok[1], (big ? 1.9 : 1.35) * u, { cls: "a-bob", st: "--d:3.2s" })); g.block.push([ok[0], ok[1], 46 * u, 70 * u]); } }
	// quay side: lit houses, crates, the gull
	const hN = big ? [0.06, 0.16, 0.34, 0.46, 0.9] : [0.1, 0.3];
	hN.forEach((f, i) => { const x = W * f, yy = g.shoreY(x) - 66 * v - (i % 2) * 14; tryAdd(x, yy, 22, 44, () => pp(C("house"), x, yy, 1.15 * u, { a: ["#8d96e3", "#aab6f4", "#7a84d6"][i % 3], roof: ["#16277a", "#33318f"][i % 2] })); });
	for (const [f, nm, dy] of [[0.56, "crate", -6], [0.44, "anchor", -6], [0.95, "lantern", -6], [0.22, "post", -4], [0.66, "lantern", -5]]) { const x = W * f, yy = g.shoreY(x) + dy; tryAdd(x, yy, 12, 22, () => lp(light, nm, x, yy, u)); }
	// the quay road, where the camper van runs
	// (drawn in props so it lies over the night ground)

	/* 4 power station */
	for (let x = 14; x < W; x += 44 * u) { const yy = g.fenceY(x); tryAdd(x, yy, 4, 20, () => pp(A.post, x, yy, u), { pad: 2 }); }
	{ // gate where the road crosses the fence
		const q = g.pts.filter((p) => p[3] === 4).reduce((b, p) => (Math.abs(p[1] - g.fenceY(p[0])) < Math.abs(b[1] - g.fenceY(b[0])) ? p : b)); add(q[1] + 4, pp(A.gate, q[0], q[1] + 4, u, { w: (ctx.size.path + 30) / u })); g.gate = q; }
	for (const [dx, dy, nm, s] of [[-170, 60, "drum", 0.9], [168, 70, "transformer", 0.9], [-190, -30, "lamp", 1], [150, -150, "battery", 0.9], [-120, 100, "cone", 0.8], [196, 16, "gauge", 0.9], [-330, 150, "battery", 1], [-365, 158, "drum", 1]]) { const x = lx[4] + dx * v * (big ? 1.2 : 1), yy = y[4] + dy * v; tryAdd(x, yy, 14, 30, () => lp(power, nm, x, yy, s * u, { cls: "" })); }
	if (big) { const x = g.S(0.12, 0.2), yy = y[4] + 50 * v; const ok = [[x, yy], [x + 60, yy - 40], [x - 30, yy + 60], [g.S(0.4, 0.46), y[4] + 20 * v], [g.S(0.3, 0.3), y[4] + 150 * v], [g.S(0.5, 0.5), y[4] - 60 * v]].find(([a, b]) => clear(a, b, 96 * u, 340 * u, { under: true, pad: 20 }));
		if (ok) { add(ok[1], lp(power, "tower", ok[0], ok[1], 0.78 * u)); add(ok[1] + 10, lp(power, "tower", ok[0] + 40 * u, ok[1] + 10, 0.62 * u));
			{ const tx = ok[0] + 96 * u, ty = ok[1] + 30, m = first([[(tx + lx[4]) / 2, y[4] + 40 * v], [(tx + lx[4]) / 2 - 60, y[4] + 70 * v], [(tx + lx[4]) / 2 + 60, y[4] - 20 * v], [(tx + lx[4]) / 2, y[4] + 120 * v]], 14, 80 * u); const pA = [tx, ty]; add(ty, lp(power, "pylon", tx, ty, 0.95 * u)); if (m) add(m[1], lp(power, "pylon", m[0], m[1], 0.95 * u)); const chain = [pA, ...(m ? [m] : []), [lx[4] - 111 * g.k, y[4] - 104 * g.k + 62 * 0.95 * u]]; for (let i = 1; i < chain.length; i++) for (const ax of [-22, 22]) { const e = i === chain.length - 1 ? 0 : ax * 0.95 * u; g.cables += `M${n(chain[i - 1][0] + ax * 0.95 * u)} ${n(chain[i - 1][1] - 59 * u)}Q${n((chain[i - 1][0] + chain[i][0]) / 2)} ${n((chain[i - 1][1] + chain[i][1]) / 2 - 36 * u)} ${n(chain[i][0] + e)} ${n(chain[i][1] - 59 * u)}`; } } add(ok[1] + 20, lp(power, "transformer", ok[0] - 44 * u, ok[1] + 20, 0.9 * u));
			add(ok[1] - 140 * u, pp(C("cloud"), ok[0] + 60 * u, ok[1] - 120 * u, 0.5 * u, { cls: "a-drift", st: "--d:6s", a: "#e6fbf7", b: "#aee6dd" })); } }
	for (const f of big ? [0.04, 0.3, 0.55, 0.97] : [0.04]) { const x = W * f, yy = g.fenceY(x) - 36 * v; tryAdd(x, yy, 8, 34, () => lp(power, "lamp", x, yy, u)); }

	/* 5 castle hill: terraces, hedges, banners up the last climb */
	for (const [f, hf, nm, s] of [[0.06, g.hillB, "hedge", 1], [0.9, g.hillB, "topiary", 1], [0.3, g.hillC, "hedge", 0.9], [0.95, g.hillC, "hedge", 0.9], [0.62, g.hillB, "hedge", 0.9], [0.2, g.hillA, "topiary", 0.9], [0.48, g.hillA, "hedge", 0.9], [0.05, g.hillC, "topiary", 0.9], [0.78, g.hillA, "hedge", 1]]) { const x = W * f, yy = hf(x) + 26 * u; tryAdd(x, yy, 22, 34, () => lp(castle, nm, x, yy, s * u)); }
	for (const [dx, dy, nm, s, fl] of [[-150, 96, "banner", 0.9, false], [150, 96, "banner", 0.9, true], [-168, 30, "torch", 1, false], [170, 30, "torch", 1, false], [-176, -60, "turret", 0.8, false], [182, -70, "turret", 0.7, false]]) { const x = lx[5] + dx * v, yy = y[5] + dy * v; if (x > 12 && x < W - 12) tryAdd(x, yy, 10, 40, () => lp(castle, nm, x, yy, s * u, { flip: fl })); }
	if (big) for (const [f, dy, nm, s] of [[0.1, 20, "pavilion", 1.2], [0.86, 60, "pavilion", 1.1], [0.72, -40, "well", 1.1], [0.2, 130, "shield", 1], [0.93, -80, "turret", 1.1], [0.03, -90, "turret", 1]]) { const x = g.S(f, f), yy = y[5] + dy * v; tryAdd(x, yy, 26, 44, () => lp(castle, nm, x, yy, s * u)); }
	for (const f of [0.14, 0.4, 0.68, 0.9]) { const x = W * f, yy = g.hillC(x) + 40 * v; tryAdd(x, yy, 22, 12, () => pp(A.stoneWall, x, yy, u), { pad: 0 }); }

	// ground cover: tufts and flowers, sparse
	for (let i = 0; i < Math.round(W * v / 9); i++) { const x = R() * W, yy = y[5] + 80 * v + R() * (H - y[5] - 200 * v); let col = null, fl = false;
		if (yy > g.hillC(x) + 16 && yy < g.hillB(x) - 6) col = "#8fbf6a"; else if (yy > g.hillB(x) + 16 && yy < g.hillA(x) - 6) col = "#5aa884";
		else if (yy > g.coastY(x) + 70 * v && yy < g.riverY(x) - 40 * v) { col = "#8fcf6a"; fl = R() < 0.5; } else if (yy > g.riverY(x) + 40 * v && yy < g.forestY(x) - 14) col = "#d9a85a";
		if (col && clear(x, yy, 8, 10, { pad: 2 })) add(yy, fl ? pp(A.flowers, x, yy, u, { a: R() < 0.5 ? "#fff" : "#ffc4e0" }) : pp(A.tuft, x, yy, u, { a: col })); }

	items.sort((a, b) => a[0] - b[0]);
	let s = "";
	// quay road + van lane (under the props)
	const qr = g.quayY, gx = g.pts.filter((p) => p[3] === 4 && !p[4]).reduce((b, p) => (Math.abs(p[1] - qr(p[0])) < Math.abs(b[1] - qr(b[0])) ? p : b));
	g.cross = gx;
	s += items.map((i) => i[1]).join("");
	// cables over everything they pass
	if (g.cables) s += line(g.cables, IN + 2.6) + line(g.cables, 1.6, "#aeb9d6") + g.py.slice(1).map(([x, yy], i) => `<g class="a-twinkle" style="--d:${1.6 + i * 0.5}s;--o:${-i}s">${V2.sparkle((x + g.py[i][0]) / 2 + 10, (yy + g.py[i][1]) / 2 - 62 * 0.95 * u + 13 * u, 5, "#fff6b8")}</g>`).join("");
	// the camper van: drives the quay road on the long side of the crossing
	const left = gx[0] > W / 2, x0 = left ? -40 : gx[0] + 60, x1 = left ? gx[0] - 60 : W + 40;
	const vx = left ? gx[0] - 110 : gx[0] + 110;
	s += `<g class="rt-van" data-x0="${n(x0)}" data-x1="${n(x1)}" transform="translate(${n(vx)} ${n(qr(vx) + 5)})"><g>${put(0, 0, 0.72 * u, A.van)}</g></g>`;
	return s;
}

/* ---------- far: the dawn sky behind the castle hill ---------- */
function back(ctx) {
	const g = geo(ctx), { W, v, u } = g, ly = ctx.ly, cy = ly(g.y[5] - 150 * v), cx = g.lx[5]; let s = "";
	s += `<rect x="-20" y="-20" width="${W + 40}" height="${n(cy + 400 * v)}" fill="#cdbcf2"/>`;
	const band = (y0, col, ph) => `<path d="${edge((x) => y0 + 12 * Math.sin(x / 61 + ph) + 7 * Math.sin(x / 23 + ph * 2), W)}L${W + 20} ${n(cy + 400 * v)}L-20 ${n(cy + 400 * v)}z" fill="${col}"/>`;
	s += band(cy - 250 * v, "#e9c2ea", 0) + band(cy - 170 * v, "#ffc9b8", 2) + band(cy - 95 * v, "#ffdf9e", 4) + band(cy - 30 * v, "#fff0b8", 1);
	// the sun coming up behind the castle, rays turning slowly
	const r = 86 * v; let rays = ""; for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2, b = a + Math.PI / 30; rays += `M0 0L${n(Math.cos(a) * r * 3)} ${n(Math.sin(a) * r * 3)}L${n(Math.cos(b) * r * 3)} ${n(Math.sin(b) * r * 3)}z`; }
	s += `<g transform="translate(${n(cx)} ${n(cy + 40 * v)})"><g class="rt-rays"><path d="${rays}" fill="#fff8d6" opacity=".55"/><circle r="${n(r * 3)}" fill="none"/></g><circle r="${n(r * 1.28)}" fill="#fff3b0" opacity=".8"/><circle r="${n(r)}" fill="#ffd95a" stroke="${INK}" stroke-width="${OUT}"/><path d="M${n(-r * 0.62)} ${n(-r * 0.5)}a${n(r * 0.8)} ${n(r * 0.8)} 0 0 1 ${n(r * 0.5)} ${n(-r * 0.3)}" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/></g>`;
	// far mountains, no line: they are a long way off
	for (const [f, w, h, a, b] of [[0.04, 230, 120, "#c9a5e0", "#f3d9f2"], [0.24, 170, 84, "#d8b4e6", "#f8e4f4"], [0.8, 210, 110, "#c9a5e0", "#f3d9f2"], [0.97, 180, 136, "#b996dc", "#ecd2f0"], [0.62, 150, 70, "#dcbce8", "#f8e4f4"]]) if (Math.abs(W * f - cx) > 110 * v || h < 80) s += `<g transform="translate(${n(W * f)} ${n(cy + 110 * v)})">${A.peak(a, b, w * u, h * v * 1.5)}</g>`;
	s += [[0.14, -150, 0.9], [0.8, -210, 0.7], [0.36, -250, 0.6]].map(([f, dy, sc], i) => `<g transform="translate(${n(W * f)} ${n(cy + dy * v)})"><g class="a-drift" style="--d:${9 + i * 3}s">${put(0, 0, sc * u, V2.cloud, { a: "#fff7e6", b: "#ffd9c2", far: true })}</g></g>`).join("");
	s += `<g class="a-bob" style="--d:3s">${A.bird(W * 0.24, cy - 70 * v, 1.1)}${A.bird(W * 0.24 + 22, cy - 82 * v, 0.9)}${A.bird(W * 0.7, cy - 120 * v, 1)}</g>`;
	return s;
}

/* ---------- near: things you look past ---------- */
function front(ctx) {
	const g = geo(ctx), { W, v, u, y } = g, ly = ctx.ly, k = 1.25 * u; let s = "";
	const bough = (x, yy, flip, a, b) => `<g transform="translate(${n(x)} ${n(yy)}) scale(${flip ? -k : k} ${k})"><g class="a-sway" style="--d:5s">${V2.mk(k).S(`M-30 0q26 -8 40 -30q-2 16 8 22q-12 0 -14 10q10 -2 20 6q-14 2 -18 12q8 0 14 8q-20 4 -50 -4z`, a, b, { off: 4 })}</g></g>`;
	// forest: pine boughs lean in from both edges
	if (ctx.bp !== "phone") s += bough(8, ly(y[1] - 40 * v), false, "#177a63", "#0b5a4c") + bough(W - 8, ly(y[0] - 330 * v), true, "#1f8f6a", "#0f6a55");
	// set piece: a hot-air balloon drifting over the river
	{ const bx = W * (ctx.bp === "phone" ? 0.82 : 0.3), byy = ly(ctx.bp === "phone" ? y[1] - 236 * v : y[1] - 300 * v), bs = (ctx.bp === "phone" ? 0.8 : 1.3) * u; s += `<g transform="translate(${n(bx)} ${n(byy)})"><g class="a-drift" style="--d:9s"><g class="a-bob" style="--d:3.4s">${put(0, 0, bs, A.balloon)}</g></g></g>`; }
	// harbour: mooring post and gull by your elbow
	s += `<g transform="translate(${n(20 * u)} ${n(ly(y[3] + 150 * v))}) scale(${k})">${light.props.post({ s: k })}</g>`;
	// power: a warning lamp
	s += `<g transform="translate(${n(W - 18 * u)} ${n(ly(y[4] + 150 * v))}) scale(${k})">${power.props.lamp({ s: k })}</g>`;
	// town: bunting across the top corner of the promenade
	const by = ly(y[0] + 60 * v), bx0 = W - 150 * u, bd = `M${bx0} ${n(by - 30)}Q${n(W - 60 * u)} ${n(by + 22)} ${W + 10} ${n(by - 6)}`;
	let flags = ""; for (let j = 0; j < 5; j++) { const t = (j + 0.6) / 5.4, x = (1 - t) * (1 - t) * bx0 + 2 * t * (1 - t) * (W - 60 * u) + t * t * (W + 10), yy = (1 - t) * (1 - t) * (by - 30) + 2 * t * (1 - t) * (by + 22) + t * t * (by - 6); flags += `<g transform="translate(${n(x)} ${n(yy)})"><g class="a-sway" style="--d:${2 + j * 0.3}s"><path d="M-7 0h14l-7 15z" fill="${["#ff9ccb", "#f9d744", "#35bfb1", "#6f97f5", "#f16932"][j]}" stroke="${INK}" stroke-width="${IN}"/></g></g>`; }
	s += ctx.bp === "phone" ? "" : A.tube(`M${bx0} ${n(by + 40)}V${n(by - 34)}`, 3, "#c6a5ff") + line(bd, IN) + flags;
	return s;
}

export default {
	id: "roadtrip", title: "The Long Way Up", sky: "#cdbcf2",
	lairs: [rink, camp, orchard, light, power, castle],
	layout(W, H, { x, pick }) {
		const P = plan(pick, x, W), { v, k, F, y, lx, B1, B2, E } = P;
		const route = [
			via(F(0.1, 0.16), P.s1y + 140),
			stop(F(0.2, 0.2), P.s1y), stop(F(0.86, 0.8), y[0] + (118 + (P.b - 1) * 60) * v),
			lair(lx[0], y[0]),
			via(lx[0], y[0] - 170 * v, { under: true }), // through the donut gate
			stop(F(0.36, 0.3), y[0] - 268 * v - 0.3 * E[0]), stop(F(0.02, 0.5), y[0] - 332 * v - 0.65 * E[0]),
			via(F(0.3, 0.68), y[1] + 62 * v + 0.1 * E[0]),
			lair(lx[1], y[1], { s: pick({ phone: 0.78, tablet: k, desktop: k / P.sk }) }),
			via(F(-0.04, 0.62), y[1] - 110 * v, { under: true }), // behind the tents
			via(B1[0], B1[1]), via(B2[0], B2[1], { under: true }), // straight up through the covered bridge
			stop(F(0.62, 1), y[1] - 318 * v - 0.5 * E[1]), stop(F(0.98, 0.55), y[2] + 78 * v + 0.15 * E[1]),
			lair(lx[2], y[2], { s: pick({ phone: 0.78, tablet: k, desktop: k / P.sk }), label: pick({ phone: undefined, desktop: [-24 * v, 66 * v] }) }),
			via(F(0.9, 0.36), y[2] - 110 * v, { under: true }), // behind the barn
			stop(F(0.95, 0.6), y[2] - 200 * v - 0.2 * E[2]), stop(F(0.36, 0.34), y[3] + 122 * v + 0.3 * E[2]), // down to the coast, out along the pier
			lair(lx[3], y[3], { label: [66 * v, 68 * v] }),
			via(lx[3] + 118 * k, y[3] - 64 * v, { under: true }), // round the foot of the tower to the island's east rim, then the causeway
			stop(F(0.8, 0.7), y[3] - 262 * v), stop(F(0.06, 0), y[4] + 135 * v + 0.4 * E[3]),
			via(F(0.3, 0.4), y[4] + 60 * v + 0.22 * E[3]),
			lair(lx[4], y[4]),
			via(F(-0.04, 1), y[4] - pick({ phone: 115, desktop: 150 }) * v, { under: true }), // behind the cooling tower
			via(P.S1[0], P.S1[1], pick({ phone: {}, desktop: { under: true } })), via(P.S2[0], P.S2[1]), via(P.G1[0], P.G1[1]), // open switchback, then straight up the royal approach
			lair(lx[5], y[5]),
		];
		return { height: P.height, route, lairScale: k / P.sk };
	},
	scenery: { back: { parallax: 0.8, draw: back }, ground, props: scenery, front: { parallax: 1.1, draw: front } },
	animate(root, gsap, { zone, lairs, W, viewH, pick, x }) {
		const P = plan(pick, x, W), v = P.v;
		// the sun's rays turn behind the castle
		zone(0, lairs[5].y + 200, () => gsap.to(root.querySelectorAll(".rt-rays"), { rotation: 360, svgOrigin: "0 0", duration: 90, repeat: -1, ease: "none" }));
		zone(lairs[2].y - 400 * v, lairs[2].y + 300 * v, () => gsap.to(root.querySelectorAll("[data-mill]"), { rotation: 360, svgOrigin: "0 0", duration: 14, repeat: -1, ease: "none" }));
		// the ferris wheel turns
		zone(lairs[0].y - 100, P.height, () => gsap.to(root.querySelectorAll("[data-wheel]"), { rotation: 360, svgOrigin: "0 0", duration: 40, repeat: -1, ease: "none" }));
		// the camper van on the quay road: out, turn, back
		const van = root.querySelector(".rt-van");
		if (van) { const x0 = +van.dataset.x0, x1 = +van.dataset.x1, sh = shoreOf(P, W), o = { x: x0 }, put = () => van.setAttribute("transform", `translate(${o.x.toFixed(1)} ${(sh(o.x) - 30 * v + 5).toFixed(1)})`), face = (d) => () => van.firstChild.setAttribute("transform", `scale(${d} 1)`);
			zone(lairs[3].y - 330 * v, lairs[3].y - 150 * v, () => { const dur = Math.abs(x1 - x0) / 26; gsap.timeline({ repeat: -1 }).call(face(1)).fromTo(o, { x: x0 }, { x: x1, duration: dur, ease: "sine.inOut", onUpdate: put }).call(face(-1)).to(o, { x: x0, duration: dur, ease: "sine.inOut", onUpdate: put }); }); }
	},
};
