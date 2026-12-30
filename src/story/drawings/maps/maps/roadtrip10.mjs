/* THE LONG WAY UP, ten worlds and sixty stops. The same one country, one road, one long trip as roadtrip.mjs, with four new stretches of land:
     0 seaside town > 1 forest > (beach) > 2 noodle bay: boardwalk over a lagoon, the noodle box on its quay > (canal bridge) > 3 orchard >
     (a strip of film) > 4 copycat studio at sunset > (dusk beach) > 5 night harbour > (quay road) > 6 burger heights, the lit-up diner town >
     (a kerb of light bulbs) > 7 trick theatre > (hazard strip) > 8 power yard before dawn > (conveyor) > 9 castle terraces, sunrise.
   Drawn world by world (see API.md, v2): every world paints its own land from its far edge E[w] down past the edge below, and the world below covers the join.
   Every loose prop goes through placer(): it knows the size of each prop and keeps it off the road, stops, labels, lairs, bosses and other props. */
import { V2 as CFG, via, stop, lair, mix, rng, n, INK, OUT, IN, put, props as V, sizesFor } from "../lib.mjs";
import rink from "../worlds/rink.mjs"; import camp from "../worlds/camp.mjs"; import noodle from "../worlds/noodle.mjs"; import orchard from "../worlds/orchard.mjs"; import studio from "../worlds/studio.mjs";
import light from "../worlds/light.mjs"; import burger from "../worlds/burger.mjs"; import trick from "../worlds/trick.mjs"; import power from "../worlds/power.mjs"; import castle from "../worlds/castle.mjs";
import * as A from "./roadtrip-art.mjs";
const MODS = { rink, camp, noodle, orchard, studio, light, burger, trick, power, castle }; // every module's props scale themselves (s)
/** Measured box of every prop at scale 1: [left, top, right, bottom] round its foot. */
const BOX = {rink:{skate:[-13,-35,16,1],speaker:[-19,-47,16,1],cone:[-13,-30,12,1],boombox:[-19,-25,17,1],donutSign:[-16,-51,15,1],rail:[-25,-24,24,1],bench:[-23,-31,21,1],spotlight:[-34,-62,14,1],vinyl:[-19,-32,18,1],soda:[-9,-32,9,1],discoBall:[-14,-42,12,1]},camp:{tent:[-27,-45,25,2],pine:[-27,-64,24,1],log:[-23,-19,20,1],stump:[-18,-44,25,1],lantern:[-11,-32,10,1],marshmallows:[-15,-45,19,1],backpack:[-15,-33,13,1],signpost:[-19,-40,18,1],woodpile:[-19,-32,18,1],kettle:[-15,-39,16,1],campfire:[-25,-45,25,12],rocks:[-27,-21,18,1]},noodle:{noodleBox:[-20,-52,18,1],lanternPost:[-16,-63,14,1],bowl:[-23,-43,22,1],soupPot:[-21,-63,21,2],stool:[-15,-23,13,1],boat:[-29,-34,28,1],mooringPost:[-9,-29,8,1],crate:[-19,-29,17,1],table:[-23,-42,22,1],reeds:[-15,-41,15,1]},orchard:{tree:[-31,-67,28,1],ladder:[-9,-52,11,1],basket:[-20,-29,19,1],crate:[-19,-28,19,1],cart:[-26,-35,35,1],beehive:[-20,-53,19,1],fence:[-28,-27,27,1],haybale:[-21,-27,19,1],wateringCan:[-25,-27,11,1],sapling:[-17,-54,17,1],cherryPair:[-19,-52,18,-8]},studio:{softbox:[-26,-115,30,5],photo:[-17,-51,15,4],stool:[-14,-25,13,4],backdrop:[-42,-105,42,41],tripod:[-18,-54,17,5],film:[-17,-28,36,5],umbrella:[-27,-98,37,5],cube:[-17,-28,20,5],lens:[-16,-32,16,5]},light:{rock:[-25,-28,23,6],rocks:[-33,-41,31,7],buoy:[-16,-44,16,6],rowboat:[-37,-18,32,7],hut:[-30,-64,29,6],post:[-13,-39,17,4],lantern:[-14,-28,14,4],anchor:[-20,-37,14,4],sailboat:[-23,-48,31,7],crate:[-15,-28,17,5],wave:[-17,-3,17,11]},burger:{burger:[-25,-38,23,1],ketchup:[-14,-47,11,1],mustard:[-14,-47,11,1],friesFence:[-29,-32,27,1],fryBox:[-21,-40,20,1],soda:[-19,-60,17,1],dinerSign:[-19,-70,17,1],stool:[-15,-29,13,1],milkshake:[-15,-47,12,1],tomato:[-17,-28,15,1],pickle:[-13,-24,11,1]},trick:{wandSign:[-28,-86,26,4],rabbit:[-23,-65,21,5],hat:[-26,-35,26,6],card:[-23,-43,14,4],cardhouse:[-26,-51,32,6],footlight:[-22,-18,22,5],dice:[-14,-26,16,5],spotlight:[-21,-58,26,5],trunk:[-25,-31,26,6],wand:[-13,-69,12,4]},power:{pylon:[-25,-98,26,5],tower:[-31,-140,46,13],coil:[-24,-68,25,5],jacob:[-21,-73,21,5],console:[-25,-46,31,6],battery:[-16,-38,17,5],drum:[-23,-33,31,6],transformer:[-22,-46,24,6],lamp:[-13,-57,13,4],cone:[-14,-32,14,4],gauge:[-16,-46,14,4]},castle:{banner:[-9,-88,23,4],torch:[-14,-49,14,4],topiary:[-17,-68,14,4],hedge:[-29,-23,30,6],turret:[-20,-103,23,5],stanchion:[-27,-27,27,5],shield:[-15,-45,17,4],pavilion:[-32,-60,31,6],well:[-24,-54,22,6]},A:{car:[-26,-31,23,8],van:[-31,-37,28,9],hut:[-23,-48,22,7],parasol:[-24,-46,27,5],wheel:[-42,-86,40,10],lamp:[-8,-46,8,3],roadSign:[-18,-53,16,4],reeds:[-11,-29,14,1],duck:[-14,-17,19,5],whale:[-41,-49,57,7],balloon:[-36,-90,31,7],windmill:[-44,-106,44,9],stoneWall:[-25,-15,23,7],dune:[-15,-18,16,2],tuft:[-9,-11,9,1],flowers:[-11,-12,11,2],post:[-6,-24,6,2],gate:[-29,-46,29,3]},V:{pine:[-45,-106,40,1],house:[-21,-43,21,1],bush:[-43,-35,22,1],rock:[-28,-26,17,1],cloud:[-50,-38,32,1]}};

/* ---------- the plan: shared by layout and scenery, pure ---------- */
const LAST = CFG.worlds.length - 1;
const LX = [0.5, 1, 0.08, 0.92, 0.36, 0, 1, 0.1, 0.9, 0.5]; // lairs, 0 = left end of the road's band, 1 = right end
const XS = [[0.12, 0.72, 1, 0.5, 0.08], [0.85, 0.4, 0, 0.3, 0.72], [0.6, 0.08, 0.3, 0.86, 0.75], [0.4, 0.92, 0.75, 0.2, 0.05], [0.55, 0.05, 0.16, 0.7, 1], [0.8, 1, 0.55, 0.06, 0.5], [0.32, 0.86, 1, 0.48, 0.04], [0.62, 0.14, 0, 0.5, 0.95], [0.38, 0.92, 0.98, 0.42, 0.04], [0.5, 0.04, 0.2, 0.82, 0.88]];
const ROWS = [0.28, 0.39, 0.505, 0.625, 0.745], TALL = [1.04, 0.97, 1.05, 0.98, 1.04, 0.95, 1.05, 0.99, 1.06, 1.02];
function plan(pick, x, W) {
	const sk = W >= 1024 ? sizesFor(W).k : 1, u = pick({ phone: 1, tablet: 1.3, desktop: 1.1 * sk }), k = pick({ phone: W < 360 ? 0.72 : 0.82, tablet: 1.05, desktop: 0.92 });
	const U = pick({ phone: 1040, tablet: 1260, desktop: 930 * sk }), half = 150 * k * sk + 3, e = pick({ phone: 218, tablet: 278, desktop: 214 * sk });
	const F = pick({ phone: x, tablet: (f) => W * (0.13 + 0.74 * f), desktop: (f) => W * (0.13 + 0.585 * f), wide: (f) => W * (0.23 + 0.54 * f) });
	const lo = pick({ phone: half, tablet: Math.max(half, F(0)), desktop: Math.max(half, F(0)) }), hi = pick({ phone: W - half, tablet: Math.min(W - half, F(1)), desktop: F(1) });
	const lx = LX.map((f) => Math.round(lo + (hi - lo) * f)), y = []; y[LAST] = pick({ phone: 410, tablet: 520, desktop: 350 * sk });
	for (let w = LAST - 1; w >= 0; w--) y[w] = Math.round(y[w + 1] + U * TALL[w + 1]);
	const from = y.map((v, w) => (w ? y[w - 1] : v + U * TALL[0])), H = Math.round(from[0] - ROWS[0] * U * TALL[0] + pick({ phone: 232, tablet: 330, desktop: 190 * sk }));
	/** Far edge of each world: the crossing into the next one. */
	const E = y.map((v, w) => (w === LAST ? () => v - 112 * u : (q) => v - e + 9 * u * Math.sin(q / (W * 0.21) + w * 1.7) + 4 * u * Math.sin(q / (47 * u) + w)));
	return { W, H, sk, u, k, U, e, F, lx, y, from, E, tall: y.map((v, w) => from[w] - v) };
}

/* ---------- pens ---------- */
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const edge = (f, W, x0 = -20, x1 = W + 20, step = 14) => { let d = ""; for (let x = x0; x <= x1 + step; x += step) d += `${d ? "L" : "M"}${n(x)} ${n(f(x))}`; return d; };
const land = (f, W, bottom, fill) => `<path d="${edge(f, W)}L${W + 40} ${n(bottom)}L-20 ${n(bottom)}z" fill="${fill}"/>`;
const line = (d, w = OUT, col = INK, extra = "") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}" ${extra}/>`;
const lift = (f, dy) => (x) => f(x) + dy;
const oval = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const LAND = ["#ffe1ee", "#fbe2ae", "#9be0ea", "#d6efb4", "#e8dcfd", "#2f4bb5", "#ffd2b8", "#c9aeee", "#4aa39f", "#7cc3a0"], TERRACE = ["#b4d98c", "#ecdf8c"];
function geo(ctx) {
	const P = plan(ctx.pick, ctx.x, ctx.W), { W, H, u, y, from, tall, E } = P, big = ctx.bp !== "phone", v = P.U / 1040;
	const seaY = (x) => H - (ctx.pick({ phone: 24, desktop: 40 * P.sk }) + ctx.pick({ phone: 205, tablet: 250, desktop: 120 * P.sk }) * sm((x / W - 0.3) / 0.7)), sandY = (x) => seaY(x) - (50 + 6 * Math.sin(x / 23)) * u;
	const quay = (x) => y[2] + (74 * P.k * P.sk + 34 * u) + 7 * u * Math.sin(x / (W * 0.24) + 1); // noodle bay: the quay's front, water below it
	const c = P.lx[9], arc = (y0, rise) => (x) => y0 + rise * Math.min(1.4, ((x - c) / (W * 0.55)) ** 2);
	const hillB = arc(from[9] - tall[9] * 0.47, 30 * u), hillC = arc(from[9] - tall[9] * 0.72, 34 * u), crest = arc(y[9] - 70 * u, 60 * u);
	const seg = (w, y0, y1) => { let d = "", on = false; for (const q of ctx.path.pts) { const ok = q[3] === w && q[1] >= y0 && q[1] <= y1; if (ok) d += `${on ? "L" : "M"}${n(q[0])} ${n(q[1])}`; on = ok; } return d; };
	/** The road where it meets the crossing above world w: a deck of planks. */
	const deck = (w, up, down, col, dark) => { const d = seg(w + 1, y[w] - P.e - up, y[w] - P.e + down); return d && A.tube(d, ctx.size.path + 20 * (big ? 1.3 : 1), col, `stroke-linecap="butt"`) + A.planks(d, ctx.size.path + 20 * (big ? 1.3 : 1), dark, 8); };
	return { ...P, big, v, seaY, sandY, quay, hillB, hillC, crest, seg, deck };
}
/** Bottom row world w has to paint down to: past the crossing below. */
const floorOf = (g, w) => (w ? g.y[w - 1] - g.e + 40 * g.u : g.H + 20);

/* ---------- ground ---------- */
/** Plain land colours behind everything, so that a fast jump never shows a hole while a neighbour is being drawn. */
function under(ctx, w) {
	const g = geo(ctx), [a, b] = ctx.band(w); if (w === LAST) return `<rect y="0" x="0" width="${g.W}" height="${n(b)}" fill="${LAND[9]}"/>`;
	return `<rect x="0" y="${n(a - 2)}" width="${g.W}" height="${n(b - a + 4)}" fill="${LAND[w + 1]}"/>` + land(g.E[w], g.W, b + 2, LAND[w]);
}
function ground(ctx, w) {
	const g = geo(ctx), { W, H, u, y, lx, E, k, sk, big } = g, R = rng(w * 97 + 7), f = E[w], bot = floorOf(g, w), size = ctx.size, K = k * sk; let s = "";
	/** Soft patches of a second colour. */
	const patches = (col, count, y0, y1, rx = 44, ry = 9, extra = "") => { for (let i = 0; i < count; i++) s += oval(R() * W, y0 + R() * (y1 - y0), (rx * 0.6 + R() * rx) * u, (ry * 0.7 + R() * ry * 0.7) * u, col, extra); };
	const many = Math.round(W / (30 * u)), top = y[w] - g.e;
	const glade = (rx, ry, col, extra = "") => oval(lx[w], y[w] + 8 * u, rx * K, ry * K, col, extra);
	if (w === 0) {
		s += land(f, W, bot, "#bfe3a0") + line(edge(f, W)); const pv = lift(f, 18 * u); s += land(pv, W, bot, LAND[0]) + line(edge(lift(pv, 3), W), 7 * u + OUT * 2) + line(edge(lift(pv, 3), W), 7 * u, "#fff7e6");
		for (let i = 0; i < many * 3; i++) { const x = R() * W, yy = top + 40 * u + R() * (H - top - 150 * u); if (yy < g.sandY(x) - 20) s += `<path d="M${n(x)} ${n(yy)}l${n(7 * u)} ${n(4.5 * u)}l${n(-7 * u)} ${n(4.5 * u)}l${n(-7 * u)} ${n(-4.5 * u)}z" fill="#ffd0e4"/>`; }
		s += land(g.sandY, W, bot, "#ffedc2") + line(edge(g.sandY, W), 8 * u + OUT * 2) + line(edge(g.sandY, W), 8 * u, "#fff7e6") + A.planks(edge(g.sandY, W), 8 * u, "#e0609f", 16);
		s += land(g.seaY, W, bot, "#8fe0e6") + line(edge(g.seaY, W), 6 * u, "#fff") + line(edge(lift(g.seaY, 16 * u), W), 3, "#c2f1f1", `stroke-dasharray="22 16"`) + line(edge(lift(g.seaY, 34 * u), W), 3, "#c2f1f1", `stroke-dasharray="12 30"`);
		const bw = g.seg(0, y[0] + 40, H); s += A.tube(bw, size.path + 22, "#f2d2a2") + A.planks(bw, size.path + 22, "#c98032", 9);
	}
	if (w === 1) { // forest floor, then a beach on the bay
		s += land(f, W, bot, "#fff1cc") + land(lift(f, 26 * u), W, bot, LAND[1]); patches("#f3cf8f", many * 2, top + 60 * u, bot - 60 * u); s += glade(176, 74, "#fff0cf");
	}
	if (w === 2) { // the canal, the quay with the noodle box, the lagoon
		s += land(f, W, bot, "#f7e6b9"); patches("#ecd596", many, top + 60 * u, y[2] + 60 * u, 34, 7);
		const cd = lift(f, 17 * u), ce = edge(cd, W, -40); s += line(ce, 34 * u + 12, "#c3e59e") + line(ce, 30 * u + OUT * 2) + line(ce, 30 * u, "#6cc9e0") + line(edge(lift(cd, -6 * u), W), 3, "#d3f4fb", `stroke-dasharray="${26 * u} ${34 * u}"`) + line(edge(lift(cd, 7 * u), W), 3, "#d3f4fb", `stroke-dasharray="${16 * u} ${48 * u}"`);
		s += g.deck(2, 14 * u, 44 * u, "#e0453a", "#8f2410"); s += glade(172, 62, "#fff4d4");
		const q = g.quay; s += land(q, W, bot, LAND[2]) + line(edge(lift(q, 9 * u), W), 18 * u + OUT * 2) + line(edge(lift(q, 9 * u), W), 18 * u, "#c98032") + A.planks(edge(lift(q, 9 * u), W), 18 * u, "#8a4f14", 13) + line(edge(lift(q, 26 * u), W), 3, "#fff", `stroke-dasharray="18 14" opacity=".9"`);
		const yq = y[2] + 150 * u; patches("#7fd3e2", many * 2, yq, bot - 90 * u, 40, 8); patches("#c4f1f5", many, yq, bot - 90 * u, 24, 3);
		s += land((x) => E[1](x) - 40 * u + 5 * u * Math.sin(x / 31), W, bot, "#c4f1f5") + land((x) => E[1](x) - 22 * u + 5 * u * Math.sin(x / 27 + 1), W, bot, "#e2f9f7") + line(edge((x) => E[1](x) - 5 * u, W), 8 * u, "#fff");
		const bw = g.seg(2, q(lx[2]) - 4 * u, y[1] - g.e + 34 * u); s += A.tube(bw, size.path + 22, "#eec27e") + A.planks(bw, size.path + 22, "#a8642a", 9);
	}
	if (w === 3) { // orchard rows
		s += land(f, W, bot, LAND[3]) + line(edge(f, W)); let rows = ""; const h = bot - top; for (let x = -h * 0.3; x < W + 60; x += 66 * u) rows += `M${n(x)} ${n(top - 20)}l${n(h * 0.28)} ${n(h + 20)}`;
		s += `<clipPath id="r10-or"><path d="${edge(lift(f, 34 * u), W)}L${W + 40} ${n(bot)}L-20 ${n(bot)}z"/></clipPath><g clip-path="url(#r10-or)">${line(rows, 17 * u, "#c3e59e")}</g>`; s += glade(170, 62, "#eaf7cf");
		const fd = edge(lift(f, 13 * u), W); s += line(fd, 24 * u + OUT * 2) + line(fd, 24 * u, "#3f2a6b") + line(edge(lift(f, 5 * u), W), 5 * u, "#fff", `stroke-dasharray="${n(6 * u)} ${n(7 * u)}" stroke-linecap="butt"`) + line(edge(lift(f, 21 * u), W), 5 * u, "#fff", `stroke-dasharray="${n(6 * u)} ${n(7 * u)}" stroke-linecap="butt"`) + line(edge(lift(f, 13 * u), W), 5 * u, "#cbb6fb", `stroke-dasharray="${n(30 * u)} ${n(8 * u)}" stroke-linecap="butt"`);
	}
	if (w === 4) { // studio floor: rolls of coloured paper, pools of lamp light, tape crosses
		s += land(f, W, bot, "#f6cfdc") + line(edge(f, W)) + land(lift(f, 30 * u), W, bot, LAND[4]);
		const cols = ["#d9c8fb", "#ffd9ea", "#d3e3ff"]; for (let i = 0; i < 3; i++) { const yy = g.from[4] - g.tall[4] * (0.33 + i * 0.17), l = i % 2; s += line(edge((x) => yy + (l ? -1 : 1) * 26 * u * Math.sin(x / (W * 0.33)), W), 58 * u, cols[i]); }
		patches("#f5effe", many, top + 70 * u, bot - 90 * u, 46, 17); s += glade(178, 78, "#f7f1ff");
		for (let i = 0; i < many; i++) { const x = R() * W, yy = top + 60 * u + R() * (bot - top - 130 * u), q = 5 * u; s += line(`M${n(x - q)} ${n(yy - q * 0.6)}l${n(2 * q)} ${n(q * 1.2)}M${n(x + q)} ${n(yy - q * 0.6)}l${n(-2 * q)} ${n(q * 1.2)}`, 2.6, "#b494f2"); }
	}
	if (w === 5) { // night sea between the dusk beach and the quay
		s += land(f, W, bot, LAND[5]) + line(edge(lift(f, 8 * u), W), 16 * u + OUT * 2) + line(edge(lift(f, 8 * u), W), 16 * u, "#8d96e3") + A.planks(edge(lift(f, 8 * u), W), 16 * u, "#4b52a0", 17) + line(edge(lift(f, 24 * u), W), 3, "#dbe6ff", `stroke-dasharray="14 22" opacity=".7"`);
		patches("#3d5bc6", many * 2, top + 50 * u, bot - 130 * u, 50, 7);
		s += land((x) => E[4](x) - 104 * u + 14 * Math.sin(x / 53), W, bot, "#4a66cc") + land((x) => E[4](x) - 62 * u + 6 * Math.sin(x / 37), W, bot, "#7a5fd0") + land((x) => E[4](x) - 40 * u + 5 * Math.sin(x / 29 + 1), W, bot, "#d27ab8") + land((x) => E[4](x) - 18 * u + 4 * Math.sin(x / 23 + 2), W, bot, "#ffb08a") + line(edge((x) => E[4](x) - 4 * u, W), 6 * u, "#ffe9dc");
		for (let i = 0; i < many * 2; i++) { const yy = top + 50 * u + R() * (bot - top - 190 * u); s += `<g class="a-twinkle" style="--d:${n(2 + R() * 3)}s;--o:${n(-R() * 4)}s">${V.sparkle(R() * W, yy, (2.5 + R() * 3) * u, "#dbe6ff", 0.9)}</g>`; }
		for (const d of [g.seg(5, y[5] + 40 * K, y[4] - g.e + 30 * u), g.seg(6, top + 4 * u, y[5])]) if (d) s += A.tube(d, size.path + 22, "#aab6f4") + A.planks(d, size.path + 22, "#6f7fd9", 12);
	}
	if (w === 6) { // diner town: warm light on the hill, sesame seeds underfoot, chequered floor round the burger
		s += land(f, W, bot, LAND[6]); const hh = g.tall[6]; for (let i = 0; i < 3; i++) { const yy = g.from[6] - hh * (0.42 + i * 0.2), ph = i * 2.1; s += land((x) => yy + 18 * u * Math.sin(x / (W * 0.27) + ph), W, bot, ["#ffc7a8", "#ffbb9b", "#ffd2b8"][2 - i]); }
		for (let i = 0; i < many * 4; i++) { const x = R() * W, yy = top + 40 * u + R() * (bot - top - 130 * u); s += `<ellipse transform="translate(${n(x)} ${n(yy)}) rotate(${n(R() * 80 - 40)})" rx="${n(3 * u)}" ry="${n(5 * u)}" fill="#fff0cf"/>`; }
		const rx = 176 * K, ry = 74 * K, t = 17 * K; let sq = ""; for (let j = -5; j < 5; j++) for (let i = -11; i < 11; i++) if ((i + j) & 1) sq += `M${n(lx[6] + i * t)} ${n(y[6] + 8 * u + j * t)}h${n(t)}v${n(t)}h${n(-t)}z`;
		s += `<clipPath id="r10-di"><ellipse cx="${lx[6]}" cy="${n(y[6] + 8 * u)}" rx="${n(rx)}" ry="${n(ry)}"/></clipPath>` + glade(182, 80, "#c43f30") + glade(176, 74, "#fff4e4") + `<path clip-path="url(#r10-di)" d="${sq}" fill="#ff9f8b"/>`;
		const kd = edge(lift(f, 8 * u), W); s += line(kd, 15 * u + OUT * 2) + line(kd, 15 * u, "#d8892a") + line(kd, 7.5 * u, "#fff6b8", `stroke-dasharray="0.1 ${n(19 * u)}"`);
		const qr = lift(E[5], -25 * u); s += land(lift(qr, -15 * u), W, bot, "#e8a08c") + line(edge(qr, W), 19 * u + 5) + line(edge(qr, W), 19 * u, "#7a84d6") + line(edge(qr, W), 2.4, "#dfe4ff", `stroke-dasharray="10 12" stroke-linecap="butt"`);
	}
	if (w === 7) { // theatre: harlequin floor and pools of stage light
		s += land(f, W, bot, LAND[7]); let di = ""; const a = 46 * u, b = 30 * u; for (let j = 0; j * b < bot - top - 20 * u; j++) for (let i = -1; i * a * 2 < W + a; i++) { const x = i * a * 2 + (j % 2 ? a : 0), yy = top + 74 * u + j * b; if (j % 4 < 2) di += `M${n(x)} ${n(yy - b)}l${n(a)} ${n(b)}l${n(-a)} ${n(b)}l${n(-a)} ${n(-b)}z`; }
		s += `<path d="${di}" fill="#bd9fe6"/>`; patches("#fff3c4", Math.round(many * 0.7), top + 70 * u, bot - 100 * u, 42, 15, `opacity=".5"`); s += glade(180, 80, "#e6d8f7");
		const hd = edge(lift(f, 7 * u), W); s += line(hd, 13 * u + OUT * 2) + line(hd, 13 * u, "#f9d744") + line(hd, 13 * u, "#2a3358", `stroke-dasharray="${n(11 * u)} ${n(15 * u)}" stroke-linecap="butt"`);
	}
	if (w === 8) { // power yard
		s += land(f, W, bot, LAND[8]); const cd = edge(lift(f, 13 * u), W); s += line(cd, 24 * u + OUT * 2) + line(cd, 24 * u, "#b9a9d6") + A.planks(cd, 24 * u, "#8d7cb8", 21) + line(edge(lift(f, 20 * u), W), 5, "#8d7cb8", `stroke-dasharray="30 44" opacity=".7"`);
		patches("#3f9490", many, top + 60 * u, bot - 90 * u, 54, 12); for (let i = 0; i < many * 2; i++) s += `<path d="M${n(R() * W)} ${n(top + 60 * u + R() * (bot - top - 150 * u))}h${n((18 + R() * 22) * u)}" stroke="#74bcb8" stroke-width="3" fill="none"/>`;
		for (const [q, dash] of [[0.36, 0], [0.56, 1]]) { const yy = g.from[8] - g.tall[8] * q, pd = edge((x) => yy + 12 * u * Math.sin(x / (W * 0.3) + dash * 2), W); s += line(pd, 9 * u + OUT * 2) + line(pd, 9 * u, dash ? "#7fcfc4" : "#f2b04a") + line(edge((x) => yy - 2 * u + 12 * u * Math.sin(x / (W * 0.3) + dash * 2), W), 2.4, "#fff", `opacity=".6" stroke-dasharray="${40 * u} ${18 * u}"`); }
		s += glade(186, 82, "#7fcfc4") + glade(176, 75, "none", `stroke="#f9d744" stroke-width="3" stroke-dasharray="10 9"`);
	}
	if (w === 9) { // terraces up into the sunrise
		s += sky(g); const lip = (h, col) => line(edge(lift(h, 4), W), 6, mix(col, INK, 0.2)) + line(edge(h, W));
		s += land(g.crest, W, bot, TERRACE[1]) + line(edge(g.crest, W)) + land(g.hillC, W, bot, TERRACE[0]) + lip(g.hillC, TERRACE[0]) + land(g.hillB, W, bot, LAND[9]) + lip(g.hillB, LAND[9]);
		for (let i = 0; i < many * 2; i++) { const x = R() * W, yy = g.hillB(x) + 30 * u + R() * (bot - g.hillB(x) - 100 * u); s += oval(x, yy, (20 + R() * 26) * u, 6 * u, "#6db592"); }
	}
	const verge = g.seg(w, top, H) + g.seg(w + 1, top, y[w]); // a soft verge the whole way: it is one road
	return s + (w === 0 || w === 5 || w === 2 ? "" : line(verge, size.path + 11, "#ffffff", `opacity=".32"`));
}
/** The dawn sky behind the castle hill. */
function sky(g) {
	const { W, u, sk } = g, cy = g.y[9] - 130 * u, cx = g.lx[9], low = g.y[9] + 260 * u; let s = `<rect x="-20" y="-20" width="${W + 40}" height="${n(low + 20)}" fill="#cdbcf2"/>`;
	const band = (y0, col, ph) => `<path d="${edge((x) => y0 + 12 * Math.sin(x / 61 + ph) + 7 * Math.sin(x / 23 + ph * 2), W)}L${W + 40} ${n(low)}L-20 ${n(low)}z" fill="${col}"/>`;
	s += band(cy - 190 * u, "#e9c2ea", 0) + band(cy - 130 * u, "#ffc9b8", 2) + band(cy - 75 * u, "#ffdf9e", 4) + band(cy - 20 * u, "#fff0b8", 1);
	const r = 92 * u, far = Math.max(3.4, W * 0.75 / r); let rays = ""; for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2, b = a + Math.PI / 30; rays += `M0 0L${n(Math.cos(a) * r * far)} ${n(Math.sin(a) * r * far)}L${n(Math.cos(b) * r * far)} ${n(Math.sin(b) * r * far)}z`; }
	s += `<g transform="translate(${n(cx)} ${n(cy)})"><g class="r10-rays"><path d="${rays}" fill="#fff8d6" opacity=".55"/><circle r="${n(r * far)}" fill="none"/></g><circle r="${n(r * 1.28)}" fill="#fff3b0" opacity=".8"/><circle r="${n(r)}" fill="#ffd95a" stroke="${INK}" stroke-width="${OUT}"/></g>`;
	for (const [f, w, h, a, b] of [[0.04, 230, 120, "#c9a5e0", "#f3d9f2"], [0.22, 170, 84, "#d8b4e6", "#f8e4f4"], [0.8, 210, 110, "#c9a5e0", "#f3d9f2"], [0.97, 180, 136, "#b996dc", "#ecd2f0"]]) s += `<g transform="translate(${n(W * f)} ${n(g.crest(W * f) + 20 * u)})">${A.peak(a, b, w * u, h * u * 1.5)}</g>`;
	s += [[0.14, -120, 0.8], [0.86, -150, 0.7]].map(([f, dy, sc], i) => `<g transform="translate(${n(W * f)} ${n(cy + dy * u)})"><g class="a-drift" style="--d:${9 + i * 3}s">${put(0, 0, sc * u, V.cloud, { a: "#fff7e6", b: "#ffd9c2", far: true })}</g></g>`).join("");
	return s + A.bird(W * 0.25, cy - 60 * u, 1.1 * u) + A.bird(W * 0.25 + 22 * u, cy - 72 * u, 0.9 * u) + A.bird(W * 0.74, cy - 90 * u, u);
}

/* ---------- props ---------- */
const MOVES = { "noodle.boat": "bob", "light.sailboat": "bob", "light.rowboat": "bob", "light.buoy": "bob", "A.duck": "bob", "A.balloon": "bob", "A.whale": "bob", "light.wave": "drift", "noodle.reeds": "sway", "A.dune": "sway", "V.pine": "sway", "orchard.tree": "sway", "burger.dinerSign": "bob", "castle.torch": "", "camp.campfire": "flicker" };
function drawProp(key, x, y, s, o = {}) {
	const [m, name] = key.split("."), { flip, seed = 0, ...opt } = o, move = seed % 3 && !/boat|buoy|duck|wave/.test(key) ? "" : MOVES[key];
	const own = m === "A" || m === "V", body = own ? put(0, 0, s, (m === "A" ? A : V)[name], { ...opt, flip }) : flip ? `<g transform="scale(-1 1)">${MODS[m].props[name]({ ...opt, s })}</g>` : MODS[m].props[name]({ ...opt, s });
	return `<g transform="translate(${n(x)} ${n(y)})">${move ? `<g class="a-${move}" style="--d:${n(2.6 + seed % 5 * 0.5)}s;--o:${-(seed % 4)}s">${body}</g>` : body}</g>`;
}
/** Puts props of one world on the map, each only where its whole picture is clear of everything else. */
function placer(ctx, g, w) {
	const { W, u, E } = g, block = [], items = [], top = g.y[w] - g.e - 420 * u, bot = floorOf(g, w) + 100 * u, near = (b) => b[3] > top && b[1] < bot, hw = ctx.size.path / 2 + (w === 0 || w === 2 || w === 5 ? 18 : 9);
	for (const q of ctx.path.pts) block.push([q[0] - hw, q[1] - hw, q[0] + hw, q[1] + hw]);
	for (const p of ctx.stops) { const [rx, ry] = p.r, hh = ctx.size.hero; block.push([p.x - rx - 7, p.y - ry - 7, p.x + rx + 7, p.y + ry + 13], [p.x - hh * 0.36, p.y - hh, p.x + hh * 0.36, p.y]); }
	for (const l of ctx.lairs) { const b = l.box, hh = ctx.size.boss, c = l.bossAt, t = l.labelBox; block.push([b[0] - 4, b[1] + (l.world === 5 || l.world === 9 ? 0 : 6) * l.s, b[0] + b[2] + 4, b[1] + b[3] + 6], [c.x - hh * 0.45, c.y - hh, c.x + hh * 0.45, c.y + 8], [t[0] - 9, t[1] - 9, t[2] + 9, t[3] + 9]); }
	const solid = block.filter(near), R = rng(w * 31 + 5); let count = 0;
	const boxOf = (key, x, y, s, flip) => { const [m, name] = key.split("."), b = BOX[m][name]; return flip ? [x - b[2] * s, y + b[1] * s, x - b[0] * s, y + b[3] * s] : [x + b[0] * s, y + b[1] * s, x + b[2] * s, y + b[3] * s]; };
	/** free: not touching anything. inside: also clear of both crossings of this world (skip for things that stand on a crossing). */
	const free = (b, { pad = 4, inside = true, zone } = {}) => {
		if (b[0] < 3 || b[2] > W - 3 || b[1] < 4 || b[3] > g.H - 4) return false;
		if (inside && (b[1] < Math.max(E[w](b[0]), E[w](b[2])) + (w === LAST ? -600 : 30) * u || (w && b[3] > Math.min(E[w - 1](b[0]), E[w - 1](b[2])) - 44 * u))) return false;
		if (zone && !(zone(b[0], b[3], b) && zone(b[2], b[3], b))) return false;
		return !solid.some((o) => b[0] < o[2] + pad && b[2] > o[0] - pad && b[1] < o[3] + pad && b[3] > o[1] - pad);
	};
	const lay = (key, x, y, s, o) => { solid.push(boxOf(key, x, y, s, o?.flip)); items.push([y, drawProp(key, x, y, s, { seed: count++, ...o }), x]); };
	const add = (key, x, y, s = 1, o = {}, rule) => { s *= u; if (!free(boxOf(key, x, y, s, o.flip), rule)) return false; lay(key, x, y, s, o); return true; };
	/** A little scene of several props, as near to (fx, fy) of this world as it fits. Shrinks to its first pieces when there is no room. list: [key, dx, dy, s, opts] */
	const group = (list, fx, fy, rule) => {
		const X = fx * W, Y = g.from[w] - fy * g.tall[w], step = 16 * u, spots = [];
		for (let y = g.y[w] - g.e; y < bot; y += step) for (let x = step; x < W; x += step) spots.push([x, y, Math.hypot(x - X, y - Y)]);
		spots.sort((a, b) => a[2] - b[2]);
		for (let c = list.length; c > 0; c = c > 2 ? c - 1 : c - 1) { const some = list.slice(0, c), at = spots.find(([x, y]) => some.every(([key, dx, dy, s = 1, o]) => free(boxOf(key, x + dx * u, y + dy * u, s * u, o?.flip), rule))); if (at) { for (const [key, dx, dy, s = 1, o] of some) lay(key, at[0] + dx * u, at[1] + dy * u, s * u, o); return at; } }
		return null;
	};
	/** Fill what is left evenly: every prop goes to the emptiest of a few free places. */
	const fill = (list, per, rule) => {
		const want = Math.round(W * g.tall[w] / (u * u) / per);
		for (let i = 0; i < want; i++) { const [key, s = 1, o = {}] = list[i % list.length]; let best = null, far = -1; for (let t = 0; t < 46; t++) { const x = R() * W, y = g.y[w] - g.e + R() * (bot - g.y[w] + g.e), flip = R() < 0.5 && !/Sign|sign|photo|film/.test(key), b = boxOf(key, x, y, s * u, flip); if (!free(b, rule)) continue; const d = Math.min(...items.map((q) => Math.hypot(q[2] - x, q[0] - y)), 400 * u); if (d > far) { far = d; best = [x, y, flip]; } } if (best) lay(key, best[0], best[1], s * u, { ...o, flip: best[2] }); }
	};
	/** Things in a row along a line: a hedge, a fence. */
	const along = (f, key, gap, dy, s = 1, opts = () => ({}), skip = 0, x0 = 0) => { for (let x = x0 * u + gap * u * 0.5, i = 0; x < W; x += gap * u, i++) if (R() >= skip) add(key, x, Math.max(f(x - gap * u * 0.4), f(x + gap * u * 0.4)) + dy * u, s, opts(i), { inside: false, pad: 1 }); };
	return { add, group, fill, along, items, free, boxOf, solid, R };
}
const GREENS = [{ a: "#1f8f6a", b: "#0f6a55" }, { a: "#2a9d64", b: "#157a52" }, { a: "#177a63", b: "#0b5a4c" }], HUTS = [["#ff9ccb", "#35bfb1"], ["#f9d744", "#f16932"], ["#6f97f5", "#ff9ccb"], ["#35bfb1", "#f9d744"]];
function props(ctx, w) {
	const g = geo(ctx), { W, H, u, y, E, big } = g, p = placer(ctx, g, w), { add, group, fill, along } = p; let extra = "";
	// the road sign by the first match says what is coming
	{ const st = ctx.stops[CFG.first[w]], o = { id: CFG.worlds[w].sym, a: CFG.worlds[w].dark, seed: 1 }; for (const [dx, dy] of [[52, 16], [-52, 16], [56, -6], [-56, -6], [62, 34], [-62, 34], [70, 6], [-70, 6]]) if (add("A.roadSign", st.x + dx * u, st.y + dy * u, 0.9, o)) break; }
	if (w === 0) {
		const dry = (x, yy) => yy < g.sandY(x) - 8 * u;
		group([["A.wheel", 0, 0, big ? 1.5 : 1.15]], 0.14, 0.62, { zone: dry }); group([["rink.donutSign", 0, -6, 1.3], ["A.van", 44, 6, 0.9], ["A.car", -48, 6, 0.95, { a: "#6f97f5" }]], 0.8, 0.8, { zone: dry });
		for (let i = 0, x = W * 0.34; x < W - 14 * u; x += 47 * u, i++) add(i % 3 === 2 ? "A.parasol" : "A.hut", x, (g.sandY(x) + g.seaY(x)) / 2 + 13 * u, 0.8, i % 3 === 2 ? { a: ["#f16932", "#6f97f5"][i % 2] } : { a: HUTS[i % 4][0], roof: HUTS[i % 4][1] }, { inside: false, pad: 2 });
		along(g.sandY, "A.dune", 46, -7, 1, undefined, 0.35); add("light.sailboat", W * 0.87, H - (big ? 26 : 128) * u, 0.85, {}, { inside: false }); add("light.wave", W * 0.62, H - 22 * u, 1, {}, { inside: false }); add("light.wave", W * 0.86, H - 92 * u, 1, {}, { inside: false });
		if (big) { for (const [fx, fy] of [[0.88, 0.62], [0.06, 0.94], [0.84, 0.95]]) group([["V.house", 0, 0, 1.2, { a: "#ffc4e0", roof: "#e0609f", lit: "#cfe6ff" }], ["V.house", 58, -14, 1.2, { a: "#fff1a8", roof: "#f16932", lit: "#cfe6ff" }], ["V.house", 116, 0, 1.2, { a: "#c9d9ff", roof: "#3f6fe8", lit: "#cfe6ff" }]], fx, fy, { zone: dry }); }
		fill([["rink.speaker"], ["rink.bench"], ["rink.discoBall", 1.1], ["A.lamp", 1.1], ["rink.skate", 1.1], ["rink.boombox", 1.1], ["rink.vinyl"], ["rink.soda"], ["rink.cone", 0.9]], big ? 21000 : 21000, { zone: dry });
		along(E[0], "V.bush", 52, 8, 0.62, () => ({ a: "#58b56b", b: "#2f8a55" }), 0.25);
	}
	if (w === 1) {
		const dry = (x, yy) => yy > E[1](x) + 34 * u;
		group([["camp.tent", 0, 0, 1.4, { a: "#35bfb1" }], ["camp.campfire", 58, 16, 0.9], ["camp.log", 16, 28, 0.9], ["camp.lantern", -44, 14]], 0.84, 0.52, { zone: dry }); group([["camp.kettle", 0, 0, 1.15], ["camp.stump", 40, 8, 1], ["camp.backpack", -34, 8, 1]], 0.2, 0.7);
		if (big) group([["camp.tent", 0, 0, 1.5], ["camp.woodpile", 60, 8, 1.1], ["camp.signpost", -50, 12, 1.1]], 0.9, 0.86);
		for (const [fx, fy] of [[0.95, 0.4], [0.05, 0.36], [0.92, 0.75], [0.06, 0.95], [0.5, 0.85], [0.95, 1.05], [0.3, 0.5]]) group([0, 1, 2, 3, 4].map((i) => ["V.pine", [0, 44, -42, 22, -20][i], [0, 6, 10, 74, 78][i], [0.62, 0.54, 0.56, 0.5, 0.52][i], GREENS[i % 3]]), fx, fy, { zone: dry, pad: -2 });
		fill([["V.pine", 0.6, GREENS[0]], ["camp.rocks", 1], ["V.pine", 0.52, GREENS[1]], ["V.pine", 0.56, GREENS[2]], ["camp.signpost"], ["V.pine", 0.6, GREENS[1]], ["camp.woodpile", 0.9]], big ? 19000 : 17000, { zone: dry });
		along(E[1], "A.dune", 40, 24, 1, undefined, 0.45); along(E[1], "light.rock", 170, 26, 0.7, undefined, 0.2, 60);
	}
	if (w === 2) {
		const wet = (x, yy, b) => b[1] > g.quay(x) + 24 * u && yy < E[1](x) - 46 * u, dry = (x, yy) => yy < g.quay(x) - 6 * u;
		group([["noodle.boat", 0, 0, 1.9]], 0.8, 0.5, { zone: wet }); group([["noodle.boat", 0, 0, 1.3], ["noodle.mooringPost", 48, 4, 1]], 0.1, 0.62, { zone: wet }); if (big) { group([["noodle.boat", 0, 0, 2]], 0.88, 0.72, { zone: wet }); group([["A.whale", 0, 0, 1.3]], 0.9, 0.36, { zone: wet }); }
		group([["noodle.lanternPost", 0, -4, 1.2], ["noodle.table", 42, 8, 1.1], ["noodle.stool", 78, 10, 1], ["noodle.soupPot", 112, 4, 1.1], ["noodle.crate", -36, 8, 1]], 0.76, 0.98, { zone: dry }); group([["noodle.noodleBox", 0, 0, 1.3], ["noodle.bowl", 46, 4, 1]], 0.9, 1.1, { zone: dry });
		if (big) group([["noodle.lanternPost", 0, 0, 1.3], ["noodle.soupPot", 44, 4, 1.2], ["noodle.noodleBox", 92, 4, 1.2]], 0.55, 1.02, { zone: dry });
		along((x) => g.quay(x), "noodle.lanternPost", 150, -5, 0.95, undefined, 0, 20); along((x) => g.quay(x), "noodle.mooringPost", 62, 2, 0.8, undefined, 0.3, 12);
		fill([["noodle.reeds", 1.1], ["A.duck", 1], ["light.wave", 1.1], ["noodle.reeds", 0.95], ["noodle.boat", 1.1], ["light.wave", 1.2]], big ? 21000 : 19000, { zone: wet }); fill([["noodle.crate"], ["noodle.table"], ["A.tuft", 1.2, { a: "#b8c96a" }], ["noodle.stool"]], 90000, { zone: dry });
		along((x) => E[2](x), "noodle.reeds", 84, 52, 0.8, undefined, 0.2);
	}
	if (w === 3) {
		group([["A.windmill", 0, 0, big ? 1.6 : 1.3]], 0.16, 0.52); group([["orchard.haybale", 0, 0, 1.1], ["orchard.haybale", 38, 6, 1.1], ["orchard.basket", -36, 8]], 0.85, 0.66); group([["orchard.beehive", 0, 0, 1.1], ["orchard.beehive", 38, 8, 1], ["orchard.wateringCan", -36, 10]], 0.1, 0.92); if (big) group([["A.balloon", 0, 0, 1.4]], 0.9, 0.44);
		const rows = big ? 1.05 : 0.95, wx = 64 * u, hy = 78 * u; for (let r = 0; r < 30; r++) for (let c = -1; c * wx < W + wx; c++) { const x = c * wx + (r % 2) * wx * 0.5 + 20 * u, yy = y[3] - g.e + 100 * u + r * hy; if ((r * 7 + c * 3) % 5 === 0 || (big && Math.sin(x / (150 * u) + 1.3) + Math.sin(yy / (170 * u)) < -0.9)) continue; add("orchard.tree", x, yy, rows, {}, { pad: 1 }); }
		fill([["orchard.basket"], ["A.flowers", 1.2, { a: "#ffc4e0" }], ["orchard.crate"], ["A.flowers", 1.2, { a: "#fff" }], ["orchard.sapling", 0.9], ["A.tuft", 1.2, { a: "#8fcf6a" }]], big ? 20000 : 17000);
		along(E[3], "orchard.fence", 57, 52, 1);
	}
	if (w === 4) {
		group([["studio.backdrop", 0, 0, big ? 1.15 : 1], ["studio.softbox", 78, 14, 0.8, { flip: true }], ["studio.stool", -58, 24, 0.95]], 0.8, 0.44); group([["studio.umbrella", 0, 0, 0.95], ["studio.tripod", 48, 10, 1.1], ["studio.cube", -48, 10, 1]], 0.12, 0.78);
		group([["studio.photo", 0, 0, 1.1], ["studio.photo", 40, 0, 1.1], ["studio.photo", 80, 0, 1.1]], 0.5, 0.5); if (big) { group([["studio.softbox", 0, 0, 1], ["studio.backdrop", 78, -12, 1.2], ["studio.umbrella", 162, 0, 1]], 0.88, 0.8); group([["studio.photo", 0, 0, 1.3], ["studio.photo", 48, 0, 1.3], ["studio.photo", 96, 0, 1.3], ["studio.tripod", 150, 8, 1.2]], 0.86, 1.06); group([["studio.softbox", 0, 0, 1], ["studio.cube", 50, 8, 1.2], ["studio.cube", 92, 4, 1]], 0.05, 0.36); }
		fill([["studio.lens", 1.1], ["studio.film", 1], ["studio.tripod", 1.1], ["studio.cube", 1], ["studio.photo", 1.05], ["studio.stool", 1], ["studio.softbox", 0.8], ["studio.umbrella", 0.8]], big ? 21000 : 19000);
		along(E[4], "A.parasol", 118, 56, 0.85, (i) => ({ a: ["#d27ab8", "#7a52cf", "#f16932"][i % 3] }), 0.1, 10); along(E[4], "studio.lens", 118, 52, 0.8, undefined, 0.2, 66);
	}
	if (w === 5) {
		const wet = (x, yy) => yy < E[4](x) - 72 * u;
		group([["A.whale", 0, 0, big ? 2 : 1.45]], 0.2, 0.42, { zone: wet }); group([["light.sailboat", 0, 0, big ? 1.7 : 1.35]], 0.85, 0.72, { zone: wet }); group([["light.rocks", 0, 0, 1.2], ["light.post", 48, 4, 1.1]], 0.9, 0.95, { zone: wet }); if (big) { group([["light.sailboat", 0, 0, 1.9]], 0.08, 0.5, { zone: wet }); group([["light.rocks", 0, 0, 1.6], ["light.hut", 72, -2, 1.3], ["light.post", -52, 6, 1.2]], 0.62, 1.02, { zone: wet }); }
		fill([["light.buoy", 1.1], ["light.wave", 1.2], ["light.rowboat", 1], ["light.wave", 1.1], ["light.rock", 1], ["light.wave", 1.3], ["light.sailboat", 0.9]], big ? 19000 : 16000, { zone: wet });
	}
	if (w === 6) {
		const up = (x, yy) => yy < E[5](x) - 52 * u, rule = { zone: up };
		group([["burger.dinerSign", 0, 0, 1.35], ["burger.stool", 40, 10], ["burger.milkshake", 72, 8, 1.1], ["burger.stool", 104, 10]], 0.12, 0.52, rule); group([["burger.soda", 0, 0, 1.4], ["burger.fryBox", 48, 6, 1.35], ["burger.burger", 104, 8, 1.35]], 0.14, 0.88, rule); group([["burger.burger", 0, 0, 1.9]], 0.6, 0.62, rule);
		const home = (x, yy, i) => ["V.house", x, yy, 1.25, { a: ["#fff1a8", "#fff4e4", "#ffb7a6"][i % 3], roof: ["#c43f30", "#7d2420", "#d8892a"][i % 3], lit: "#fff6b8" }]; // the town: homes with the lights on
		group([home(0, 0, 0), home(52, -8, 1), home(104, 0, 2)], 0.85, 0.36, rule); group([home(0, 0, 1), home(52, 8, 2)], 0.88, 0.7, rule); if (big) { group([home(0, 0, 2), home(56, -10, 0), home(112, 0, 1), home(168, -10, 2)], 0.8, 0.95, rule); group([home(0, 0, 0), home(56, -10, 1), home(112, 0, 2)], 0.3, 0.42, rule); group([home(0, 0, 1), home(56, -10, 0), home(112, 0, 2)], 0.9, 1.1, rule); }
		if (big) { group([["burger.friesFence", -60, 14, 1.1], ["burger.dinerSign", 0, 0, 1.6], ["burger.friesFence", 60, 14, 1.1]], 0.08, 0.7, rule); group([["burger.burger", 0, 0, 2.3], ["burger.ketchup", 82, 6, 1.4], ["burger.mustard", 114, 6, 1.4]], 0.9, 0.55, rule); group([["burger.milkshake", 0, 0, 1.6], ["burger.soda", 50, 0, 1.5], ["burger.fryBox", 104, 4, 1.5]], 0.45, 1.02, rule); }
		fill([["burger.tomato", 1.1], ["burger.fryBox", 1.05], ["burger.pickle", 1.1], ["burger.mustard", 1.05], ["burger.milkshake", 1.05], ["burger.ketchup", 1.05], ["burger.friesFence", 1], ["burger.soda", 1]], big ? 20000 : 17000, rule);
		along(E[6], "burger.friesFence", 74, 50, 0.9, undefined, 0.12);
		// the camper van drives the quay road on the long side of the crossing
		const qr = (x) => E[5](x) - 25 * u, c = ctx.path.pts.filter((q) => q[3] === 6).reduce((b, q) => (Math.abs(q[1] - qr(q[0])) < Math.abs(b[1] - qr(b[0])) ? q : b)), left = c[0] > W / 2, x0 = left ? -40 * u : c[0] + 52 * u, x1 = left ? c[0] - 52 * u : W + 40 * u, vx = left ? c[0] * 0.45 : (c[0] + W) / 2 + 20;
		extra = `<g class="r10-van" data-x0="${n(x0)}" data-x1="${n(x1)}" transform="translate(${n(vx)} ${n(qr(vx) + 5 * u)})"><g>${put(0, 0, 0.72 * u, A.van)}</g></g>`;
	}
	if (w === 7) {
		group([["trick.cardhouse", 0, 0, big ? 1.7 : 1.5]], 0.8, 0.52); group([["trick.wandSign", 0, 0, 1.1], ["trick.footlight", -50, 12, 0.95], ["trick.footlight", 50, 12, 0.95]], 0.86, 0.86); group([["trick.rabbit", 0, 0, 1.4], ["trick.wand", 42, 6, 1]], 0.12, 0.62);
		if (big) { group([["trick.card", 0, 0, 1.7, { k: "spade" }], ["trick.card", 50, 0, 1.7, { k: "heart" }], ["trick.card", 100, 0, 1.7, { k: "club" }], ["trick.card", 150, 0, 1.7, { k: "diamond" }]], 0.88, 0.7); group([["trick.spotlight", 0, 0, 1.4], ["trick.trunk", 66, 6, 1.4], ["trick.rabbit", 126, 4, 1.3]], 0.62, 1.04); group([["trick.wandSign", 0, 0, 1.3], ["trick.dice", 52, 8, 1.4], ["trick.dice", 92, 4, 1.2]], 0.9, 0.4); }
		fill([["trick.hat", 1.05], ["trick.card", 1.15, { k: "diamond" }], ["trick.dice", 1.15], ["trick.spotlight", 1], ["trick.trunk", 1], ["trick.card", 1.15, { k: "club" }], ["trick.rabbit", 0.95], ["trick.wand", 0.95], ["trick.card", 1.15, { k: "heart" }]], big ? 20000 : 17000);
		along(E[7], "trick.footlight", 60, 42, 0.85, undefined, 0.1);
	}
	if (w === 8) {
		group([["power.tower", 0, 0, big ? 1.1 : 0.8], ["power.transformer", -58, 10, 1]], 0.12, 0.62); if (big) { group([["power.tower", 0, 0, 1.2], ["power.tower", 96, 14, 0.95], ["power.battery", -56, 12, 1.2]], 0.9, 0.6); group([["power.pylon", 0, 0, 1.2], ["power.transformer", 64, 4, 1.2], ["power.drum", 126, 6, 1.1]], 0.5, 1.02); }
		group([["power.pylon", 0, 0, 1.05], ["power.lamp", 44, 6, 0.9]], 0.88, 0.42); group([["power.coil", 0, 0, 1.15], ["power.console", 58, 6, 1.05]], 0.16, 0.95); group([["power.jacob", 0, 0, 1.15], ["power.gauge", 44, 6, 1]], 0.7, 0.85);
		fill([["power.battery", 1.1], ["power.drum", 1], ["power.cone", 0.9], ["power.transformer", 1], ["power.gauge", 1], ["power.coil", 0.95], ["power.lamp", 0.9]], big ? 21000 : 18000);
		along(E[8], "power.lamp", 132, 84, 0.8, undefined, 0, 14); along(E[8], "A.post", 33, 54, 0.9, undefined, 0.05);
	}
	if (w === 9) {
		const hill = (x, yy) => yy > g.crest(x) + 10 * u, off = (x, yy) => hill(x, yy) && Math.abs(yy - g.hillB(x)) > 6 * u && Math.abs(yy - g.hillC(x)) > 6 * u, rule = { zone: off };
		group([["castle.pavilion", 0, 0, big ? 1.6 : 1.25], ["castle.banner", 48, 8, 0.8]], 0.16, 0.46, rule); group([["castle.turret", 0, 0, 1.05], ["castle.hedge", 48, 6, 0.95]], 0.9, 0.56, rule); group([["castle.well", 0, 0, 1.3], ["castle.topiary", 44, 4, 0.9]], 0.6, 0.72, rule);
		if (big) { group([["castle.pavilion", 0, 0, 1.6], ["castle.banner", 58, 8, 1], ["castle.shield", -56, 10, 1.1]], 0.88, 0.9, rule); group([["castle.turret", 0, 0, 1.4], ["castle.hedge", 56, 6, 1.1]], 0.06, 1, rule); group([["castle.turret", 0, 0, 1.3]], 0.95, 1.03, rule); group([["castle.pavilion", 0, 0, 1.5], ["castle.torch", 52, 6, 1.2]], 0.1, 0.72, rule); }
		else for (const f of [0.06, 0.95]) add("castle.turret", W * f, g.crest(W * f) + 40 * u, 0.72, {}, { inside: false, pad: 0 });
		along(g.hillC, "A.stoneWall", 64, 24, 1, undefined, 0.5); along(g.hillB, "castle.hedge", 88, 34, 0.95, undefined, 0.35, 20);
		fill([["castle.topiary", 1], ["A.flowers", 1.3, { a: "#fff" }], ["castle.hedge", 0.95], ["castle.torch", 1], ["A.tuft", 1.2, { a: "#5aa884" }], ["castle.banner", 0.85], ["castle.shield", 0.9], ["A.flowers", 1.3, { a: "#ffc4e0" }]], big ? 20000 : 17000, rule);
	}
	return extra + p.items.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join("");
}

export default {
	id: "roadtrip10", title: "The Long Way Up", config: "v2", sky: "#cdbcf2", lairs: MODS,
	layout(W, H, { x, pick, size }) {
		const P = plan(pick, x, W), { lx, y, F, tall, from, k, sk, e, u } = P, route = [via(F(0.02), P.H - pick({ phone: 150, tablet: 200, desktop: 74 * sk }))];
		for (let w = 0; w <= LAST; w++) {
			ROWS.forEach((r, j) => route.push(stop(Math.round(F(XS[w][j])), Math.round(from[w] - tall[w] * r), j || !w ? {} : { under: true })));
			route.push(lair(lx[w], y[w]));
			if (w < LAST) { const to = F(XS[w + 1][0]); route.push(via(lx[w], y[w] - 0.5 * e, { under: true }), via(lx[w] + Math.sign(to - lx[w]) * Math.min(26 * u, Math.abs(to - lx[w]) * 0.2), y[w] - e - 6 * u, { under: true })); }
		}
		// a wide road and large stops: a step up from the engine's own on phones and tablets
		return { height: P.H, route, lairScale: k, size: pick({ phone: { path: 18, stop: [27, 17] }, tablet: { path: 22, stop: [32, 20.5] }, desktop: { path: size.path * 1.06, stop: size.stop } }) };
	},
	scenery: { back: { world: under }, ground: { world: ground }, props: { world: props } },
	animateWorld(w, q, gsap, { zone, lairs, W, pick, x }) {
		const turn = (sel, duration) => { const el = q(sel); if (el.length) zone(lairs[w].y - 420, lairs[w].y + 1500, () => gsap.to(el, { rotation: 360, svgOrigin: "0 0", duration, repeat: -1, ease: "none" })); };
		turn("[data-wheel]", 40); turn("[data-mill]", 14); turn(".r10-rays", 90);
		const van = q(".r10-van")[0]; if (!van) return;
		const P = plan(pick, x, W), x0 = +van.dataset.x0, x1 = +van.dataset.x1, o = { x: x0 }, move = () => van.setAttribute("transform", `translate(${o.x.toFixed(1)} ${(P.E[5](o.x) - 20 * P.u).toFixed(1)})`), face = (d) => () => van.firstChild.setAttribute("transform", `scale(${d} 1)`), duration = Math.abs(x1 - x0) / 26;
		zone(P.y[5] - P.e - 80, P.y[5] - P.e + 40, () => gsap.timeline({ repeat: -1 }).call(face(1)).fromTo(o, { x: x0 }, { x: x1, duration, ease: "sine.inOut", onUpdate: move }).call(face(-1)).to(o, { x: x0, duration, ease: "sine.inOut", onUpdate: move }));
	},
};
