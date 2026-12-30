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
	/** The two pipes across the power yard. */
	const pipes = [[0.36, 0], [0.56, 1]].map(([q, i]) => (x) => from[8] - tall[8] * q + 12 * u * Math.sin(x / (W * 0.3) + i * 2));
	const seg = (w, y0, y1) => { let d = "", on = false; for (const q of ctx.path.pts) { const ok = q[3] === w && q[1] >= y0 && q[1] <= y1; if (ok) d += `${on ? "L" : "M"}${n(q[0])} ${n(q[1])}`; on = ok; } return d; };
	/** The road where it meets the crossing above world w: a deck of planks. */
	const deck = (w, up, down, col, dark) => { const d = seg(w + 1, y[w] - P.e - up, y[w] - P.e + down); return d && A.tube(d, ctx.size.path + 20 * (big ? 1.3 : 1), col, `stroke-linecap="butt"`) + A.planks(d, ctx.size.path + 20 * (big ? 1.3 : 1), dark, 8); };
	return { ...P, big, v, seaY, sandY, quay, hillB, hillC, crest, pipes, seg, deck };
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
		s += `<path d="${di}" fill="#bd9fe6"/>`; patches("#e9dcfb", Math.round(many * 0.5), top + 80 * u, bot - 110 * u, 46, 17, `opacity=".75"`); s += glade(180, 80, "#e6d8f7");
		const hd = edge(lift(f, 7 * u), W); s += line(hd, 13 * u + OUT * 2) + line(hd, 13 * u, "#f9d744") + line(hd, 13 * u, "#2a3358", `stroke-dasharray="${n(11 * u)} ${n(15 * u)}" stroke-linecap="butt"`);
	}
	if (w === 8) { // power yard
		s += land(f, W, bot, LAND[8]); const cd = edge(lift(f, 13 * u), W); s += line(cd, 24 * u + OUT * 2) + line(cd, 24 * u, "#b9a9d6") + A.planks(cd, 24 * u, "#8d7cb8", 21) + line(edge(lift(f, 20 * u), W), 5, "#8d7cb8", `stroke-dasharray="30 44" opacity=".7"`);
		patches("#3f9490", many, top + 60 * u, bot - 90 * u, 54, 12); for (let i = 0; i < many * 2; i++) s += `<path d="M${n(R() * W)} ${n(top + 60 * u + R() * (bot - top - 150 * u))}h${n((18 + R() * 22) * u)}" stroke="#74bcb8" stroke-width="3" fill="none"/>`;
		for (const [dash, pipe] of g.pipes.entries()) { const pd = edge(pipe, W); s += line(pd, 9 * u + OUT * 2) + line(pd, 9 * u, dash ? "#7fcfc4" : "#f2b04a") + line(edge(lift(pipe, -2 * u), W), 2.4, "#fff", `opacity=".6" stroke-dasharray="${40 * u} ${18 * u}"`); }
		s += glade(186, 82, "#7fcfc4") + glade(176, 75, "none", `stroke="#f9d744" stroke-width="3" stroke-dasharray="10 9"`);
	}
	if (w === 9) { // terraces up into the sunrise
		s += sky(g); const lip = (h, col) => line(edge(lift(h, 4), W), 6, mix(col, INK, 0.2)) + line(edge(h, W));
		s += land(g.crest, W, bot, TERRACE[1]) + line(edge(g.crest, W)) + land(g.hillC, W, bot, TERRACE[0]) + lip(g.hillC, TERRACE[0]) + land(g.hillB, W, bot, LAND[9]) + lip(g.hillB, LAND[9]);
		for (let i = 0; i < many * 2; i++) { const x = R() * W, yy = g.hillB(x) + 30 * u + R() * (bot - g.hillB(x) - 100 * u); s += oval(x, yy, (20 + R() * 26) * u, 6 * u, "#6db592"); }
	}
	const verge = g.seg(w, top, H) + g.seg(w + 1, top, y[w]); // a soft verge the whole way: it is one road
	if (w === 6) s += line(g.seg(6, top, H), size.path + 13, "#b5543f"); // a darker edge, so the road ahead stands out on peach
	return s + (w === 0 || w === 5 || w === 2 || w === 6 ? "" : line(verge, size.path + 11, "#ffffff", `opacity=".32"`));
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

/* ---------- buildings and floors of the little scenes (drawn round their foot, like every other prop) ---------- */
const rr = A.rr, CREAM = "#fff6e2", CREAM_D = "#e6d3b4", RED = "#e8432f", RED_D = "#b02a1d", GLOW = "#ffe98a", GOLD = "#ffc531", GOLD_D = "#d8892a", STEEL = "#d5dcee", STEEL_D = "#9aa5c4";
const foot = (w) => `<ellipse cx="2" cy="1" rx="${w}" ry="5" fill="${INK}" opacity=".16"/>`;
/** Striped awning with a scalloped hem, from x over w, hanging at y. */
const awning = (c, x, y, w, a, b = CREAM, h = 11, m = 6) => { const q = w / m; let st = "", d = `M${x + 3} ${y}h${w - 6}l3 ${h}`; for (let i = 0; i < m; i++) { d += `q${-q / 2} 6 ${-q} 0`; if (i % 2) st += `M${n(x + i * q)} ${y - 1}h${n(q)}v${h + 5}h${n(-q)}z`; } return c.S(d + "z", a, mix(a, INK, 0.25), { off: 2, lite: c.F(st, b) }); };
const win = (c, x, y, w, h) => c.S(rr(x, y, w, h, 2.5), GLOW, "#ffcf5c", { off: 2 }) + c.L(`M${x + 3} ${y + h - 4}l${n(h * 0.5)} ${n(-h * 0.5)}`, 2, "#fff");
const door = (c, x, w, h, a) => c.S(`M${x} 0v${-h}h${w}v${h}z`, a, mix(a, INK, 0.25), { off: 2 }) + c.S(rr(x + 2.5, -h + 3, w - 5, h * 0.5, 1.5), GLOW, null, { lw: c.i }) + c.F(A.circ(x + w - 3.5, -h * 0.36, 1.2), GOLD);
const starD = (x, y, q) => { let d = ""; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, k = j % 2 ? q * 0.46 : q; d += `${j ? "L" : "M"}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; } return d + "z"; };
const B = {
	/** The silver dining car. */
	diner: (c) => foot(52) + c.S(`M-50 0v-30q0 -14 14 -14h72q14 0 14 14v30z`, STEEL, STEEL_D, { off: 4 }) + c.S(rr(-50, -14, 100, 8, 1), RED, RED_D, { off: 2 }) + c.L(`M-49 -3.500h98`, c.i, STEEL_D) + win(c, -44, -34, 16, 15) + win(c, -25, -34, 14, 15) + win(c, 13, -34, 14, 15) + win(c, 30, -34, 14, 15) + door(c, -8, 18, 33, RED)
		+ c.S(rr(-54, -49, 108, 9, 4), RED, RED_D, { off: 2.5 }) + [-44, -30, -16, 16, 30, 44].map((x) => c.F(A.circ(x, -44.5, 1.7), GLOW)).join("") + c.S(rr(-24, -68, 48, 20, 6), "#7d2420", null) + c.L(rr(-20.5, -64.500, 41, 13, 4), c.i, GOLD) + c.F(`M-14 -57q0 -4 5 -4h7q5 0 5 4zM-15 -55.500h19v2h-19z`, GOLD) + c.F(starD(12, -58, 5), "#fff") + c.S(starD(0, -76, 9), GOLD, GOLD_D, { off: 1.500 }),
	/** The milkshake bar: a tall front with a giant shake on the roof. */
	shake: (c) => foot(34) + c.S(`M-30 0v-44h60v44z`, "#ffb7c4", "#e88ba0", { off: 4 }) + c.L(`M-30 -5h60`, c.i) + win(c, -25, -27, 24, 18) + door(c, 6, 17, 28, "#c43f30") + awning(c, -34, -40, 68, RED) + c.S(rr(-34, -51, 68, 10, 3), CREAM, CREAM_D, { off: 2 }) + [-24, -12, 12, 24].map((x) => c.F(A.circ(x, -46, 1.7), GOLD)).join("")
		+ c.L(`M6 -84l6 -17`, c.o * 2 + 3.5) + c.L(`M6 -84l6 -17`, 3.5, RED) + c.S(`M-14 -77q-2 -13 14 -15q16 2 14 15z`, "#fff", CREAM_D, { off: 2.5 }) + c.S(A.circ(-3, -94, 4.5), RED, RED_D, { off: 1.2 }) + c.S(`M-15 -78h30l-6 27h-18z`, "#ff8fa3", "#dd6680", { off: 3 }) + c.L(`M-12 -69h24`, 2, "#fff"),
	/** The fry stand: a paper box of chips you can order from. */
	fries: (c) => { let f = ""; [[-23, 26], [-14, 36], [-5, 29], [4, 39], [13, 30], [22, 24]].forEach(([x, h], i) => { f += `<g transform="rotate(${[-7, -4, -1, 1, 4, 7][i]} ${x} -40)">${c.S(rr(x - 4.5, -44 - h, 9, h + 12, 1.5), GOLD, GOLD_D, { off: 2.5 })}</g>`; }); return foot(32) + f + c.S(`M-33 -52q33 18 66 0l-6 52h-54z`, RED, RED_D, { off: 5 }) + c.S(rr(-20, -31, 40, 17, 3), GLOW, "#ffcf5c", { off: 2 }) + awning(c, -24, -35, 48, CREAM, GOLD, 8, 6) + c.S(rr(-24, -15, 48, 5, 2), CREAM, null) + c.F(starD(0, -5.5, 4), GOLD); },
	/** Seaside: a doughnut stall and a skate hire hut. */
	donuts: (c) => foot(32) + c.S(`M-28 0v-38h56v38z`, CREAM, CREAM_D, { off: 3.5 }) + c.S(rr(-23, -28, 46, 15, 2), "#7a5bd6", "#5b3fb0", { off: 2 }) + c.F(A.circ(-14, -17, 4) + A.circ(-3, -17, 4) + A.circ(8, -17, 4), "#ffc4e0") + c.S(rr(-30, -14, 60, 5, 2), "#c6a5ff", "#a584ee", { off: 1.5 }) + awning(c, -32, -38, 64, "#ff7fb8") + c.S(A.circ(0, -55, 16), "#e9a14a", "#c87d29", { off: 3 }) + c.S(A.circ(0, -56, 13), "#ff9ccb", null, { lw: c.i }) + c.S(A.circ(0, -55, 5), "#ffe1ee", null) + c.L(`M-8 -61l3 -1M6 -64l2 2M9 -52l-1 3M-9 -51l2 2M-1 -66l-2 1`, 2, "#fff"),
	skates: (c) => foot(34) + c.S(`M-30 0v-34q30 -26 60 0v34z`, "#8fd9d2", "#5fb3ab", { off: 4 }) + win(c, -24, -26, 22, 17) + door(c, 5, 18, 28, "#7a5bd6") + c.S(`M-35 -33q35 -32 70 0l-4 6q-31 -27 -62 0z`, "#7a5bd6", "#5b3fb0", { off: 2.5 }) + c.L(`M-24 -5h22`, c.i) + c.S(A.circ(0, -52, 9), "#fff", null) + c.F(starD(0, -52, 6), "#ff7fb8"),
	/* floors: flat ground under a scene, drawn before everything that stands on it */
	lot: (c) => c.S(rr(-92, -52, 184, 90, 14), "#8b8fb5", null) + c.L(rr(-87, -47, 174, 80, 11), c.i, "#b9bcdb") + c.L(`M-80 -4v32M-27 -4v32M27 -4v32M80 -4v32`, 3, CREAM),
	lotS: (c) => c.S(rr(-62, -40, 124, 72, 12), "#8b8fb5", null) + c.L(rr(-57, -35, 114, 62, 9), c.i, "#b9bcdb") + c.L(`M-50 -2v24M0 -2v24M50 -2v24`, 3, CREAM),
	tiles: (c) => { let q = ""; for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) if ((i + j) & 1) q += `M${-78 + i * 13} ${-26 + j * 13}h13v13h-13z`; return c.S(rr(-84, -32, 168, 77, 12), RED, RED_D) + c.F(rr(-78, -26, 156, 65, 3), CREAM) + c.F(q, "#ff9f8b") + c.L(rr(-78, -26, 156, 65, 3), c.i); },
	plate: (c) => `<ellipse cx="0" cy="5" rx="84" ry="32" fill="#e08d72"/>` + c.S(A.ell(0, 0, 84, 32), "#fff", "#e3d9e6", { off: 3 }) + c.L(A.ell(0, -1, 64, 22), c.i, "#f0705a"),
	set: (c) => c.S(rr(-88, -44, 176, 80, 16), "#f8f3ff", "#d3bff8", { off: 5 }) + c.L(rr(-80, -37, 160, 65, 12), 2.4, "#b494f2") + c.L(`M-6 14h12M0 9v10M-56 20h10M46 20h10`, 2.6, "#d06be0"),
	rug: (c) => c.S(rr(-88, -20, 176, 42, 6), "#7a52cf", "#5b36ad", { off: 4 }) + c.L(rr(-81, -14, 162, 29, 4), 2, "#cbb6fb"),
	turn: (c) => `<ellipse cx="0" cy="9" rx="74" ry="30" fill="#7a52cf" stroke="${INK}" stroke-width="${c.o}"/>` + c.S(A.ell(0, 0, 74, 30), "#d9c8fb", "#b99bf3", { off: 4 }) + c.L(A.ell(0, 0, 58, 21), 2.4, "#fff"),
	stage: (c) => { let q = ""; for (let y = -34; y < 20; y += 11) q += `M-88 ${y}h176`; return c.S(`M-92 22v14h184v-14z`, "#9c2447", "#74183a", { off: 3 }) + c.S(`M-80 -44h160l12 66h-184z`, "#d99a5b", "#b8773b", { off: 4, lite: c.L(q, c.i, "#a9682f") }) + [-75, -45, -15, 15, 45, 75].map((x) => c.S(A.circ(x, 29, 4), "#fff6b8", null, { lw: c.i })).join(""); },
	velvet: (c) => c.S(A.ell(0, 0, 90, 30), "#9c2447", "#74183a", { off: 4 }) + c.L(A.ell(0, 0, 80, 24), 2.6, GOLD),
	disc: (c) => `<ellipse cx="0" cy="8" rx="70" ry="28" fill="#3f2568" stroke="${INK}" stroke-width="${c.o}"/>` + c.S(A.ell(0, 0, 70, 28), "#6f48ad", "#573391", { off: 4 }) + c.L(A.ell(0, 0, 58, 21), 2.4, GOLD),
	skateFloor: (c) => c.S(rr(-90, -36, 180, 68, 32), "#c6a5ff", "#a584ee", { off: 4 }) + c.S(rr(-82, -30, 164, 53, 26), "#e9dcff", null, { lw: c.i }) + c.L(`M-60 -4h22M-20 -4h22M20 -4h22`, 3, "#ff9ccb"),
};
const FLOORS = new Set(["lot", "lotS", "tiles", "plate", "set", "rug", "turn", "stage", "velvet", "disc", "skateFloor"]);
BOX.B = { diner: [-56, -87, 56, 6], shake: [-36, -104, 38, 6], fries: [-37, -88, 37, 6], donuts: [-36, -73, 36, 6], skates: [-38, -63, 38, 6], lot: [-94, -54, 94, 40], lotS: [-64, -42, 64, 34], tiles: [-86, -34, 86, 47], plate: [-86, -34, 86, 39], set: [-90, -46, 90, 38], rug: [-90, -22, 90, 24], turn: [-76, -32, 76, 41], stage: [-94, -46, 94, 38], velvet: [-92, -32, 92, 32], disc: [-72, -30, 72, 38], skateFloor: [-92, -38, 92, 34] };

/* ---------- props ---------- */
const MOVES = { "noodle.boat": "bob", "light.sailboat": "bob", "light.rowboat": "bob", "light.buoy": "bob", "A.duck": "bob", "A.balloon": "bob", "A.whale": "bob", "light.wave": "drift", "noodle.reeds": "sway", "A.dune": "sway", "V.pine": "sway", "orchard.tree": "sway", "burger.dinerSign": "bob", "castle.torch": "", "camp.campfire": "flicker" };
function drawProp(key, x, y, s, o = {}) {
	const [m, name] = key.split("."), { flip, seed = 0, ...opt } = o, move = seed % 3 && !/boat|buoy|duck|wave/.test(key) ? "" : MOVES[key];
	const own = m === "A" || m === "V" || m === "B", body = own ? put(0, 0, s, { A, V, B }[m][name], { ...opt, flip }) : flip ? `<g transform="scale(-1 1)">${MODS[m].props[name]({ ...opt, s })}</g>` : MODS[m].props[name]({ ...opt, s });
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
	const lay = (key, x, y, s, o) => { solid.push(boxOf(key, x, y, s, o?.flip)); items.push([FLOORS.has(key.split(".")[1]) ? y - 1e6 : y, drawProp(key, x, y, s, { seed: count++, ...o }), x, y]); };
	const add = (key, x, y, s = 1, o = {}, rule) => { s *= u; if (!free(boxOf(key, x, y, s, o.flip), rule)) return false; lay(key, x, y, s, o); return true; };
	/** A little scene of several props, as near to (fx, fy) of this world as it fits. Shrinks to its first pieces when there is no room. list: [key, dx, dy, s, opts] */
	const group = (list, fx, fy, rule) => {
		const X = fx * W, Y = g.from[w] - fy * g.tall[w], step = 16 * u, spots = [];
		for (let y = g.y[w] - g.e; y < bot; y += step) for (let x = step; x < W; x += step) spots.push([x, y, Math.hypot(x - X, y - Y)]);
		spots.sort((a, b) => a[2] - b[2]);
		for (let c = list.length; c > 0; c = c > 2 ? c - 1 : c - 1) { if (c === 1 && FLOORS.has(list[0][0].split(".")[1])) return group(list.slice(1), fx, fy, rule); /* never an empty floor */ const some = list.slice(0, c), at = spots.find(([x, y]) => some.every(([key, dx, dy, s = 1, o]) => free(boxOf(key, x + dx * u, y + dy * u, s * u, o?.flip), rule))); if (at) { for (const [key, dx, dy, s = 1, o] of some) lay(key, at[0] + dx * u, at[1] + dy * u, s * u, o); return at; } }
		return null;
	};
	/** Fill what is left evenly: every prop goes to the emptiest of a few free places. */
	const fill = (list, per, rule) => {
		const want = Math.round(W * g.tall[w] / (u * u) / per);
		for (let i = 0; i < want; i++) { const [key, s = 1, o = {}] = list[i % list.length]; let best = null, far = -1; for (let t = 0; t < 46; t++) { const x = R() * W, y = g.y[w] - g.e + R() * (bot - g.y[w] + g.e), flip = R() < 0.5 && !/Sign|sign|photo|film/.test(key), b = boxOf(key, x, y, s * u, flip); if (!free(b, rule)) continue; const d = Math.min(...items.map((q) => Math.hypot(q[2] - x, q[3] - y)), 400 * u); if (d > far) { far = d; best = [x, y, flip]; } } if (best) lay(key, best[0], best[1], s * u, { ...o, flip: best[2] }); }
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
		if (big) { const q = { zone: dry }; group([["B.skateFloor", 0, 0], ["rink.speaker", -66, -14, 1.2], ["rink.discoBall", 0, -16, 1.4], ["rink.speaker", 66, -14, 1.2], ["rink.skate", -26, 12, 1.1], ["rink.boombox", 26, 12, 1.1]], 0.45, 0.6, q); group([["B.donuts", 0, 0, 1.25], ["rink.bench", 64, 8, 1.1], ["rink.soda", 98, 10, 1.1]], 0.88, 0.6, q); group([["B.skates", 0, 0, 1.3], ["rink.skate", 62, 6, 1.2], ["A.lamp", -58, 4, 1.2]], 0.06, 0.95, q); group([["B.donuts", 0, 0, 1.1], ["B.skates", 82, -4, 1.2], ["A.lamp", 134, 4, 1.2]], 0.86, 1.02, q); }
		fill([["rink.speaker"], ["rink.bench"], ["rink.discoBall", 1.1], ["A.lamp", 1.1], ["rink.skate", 1.1], ["rink.boombox", 1.1], ["rink.vinyl"], ["rink.soda"], ["rink.cone", 0.9]], big ? 48000 : 23000, { zone: dry });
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
		if (big) { // five sets, each on its own floor
			group([["B.set", 0, 0, 1.25], ["studio.backdrop", 0, -22, 1.2], ["studio.softbox", -78, 8, 1], ["studio.softbox", 78, 8, 1, { flip: true }], ["studio.tripod", 0, 42, 1.1]], 0.86, 0.42);
			group([["B.rug", 0, 0, 1.1], ["studio.photo", -72, 10, 1.3], ["studio.photo", -24, 10, 1.3], ["studio.photo", 24, 10, 1.3], ["studio.photo", 72, 10, 1.3]], 0.88, 1.04);
			group([["B.turn", 0, 0, 1.2], ["studio.cube", -36, 2, 1.35], ["studio.lens", 12, -4, 1.6], ["studio.cube", 52, 8, 1], ["studio.umbrella", -84, 4, 1.1], ["studio.tripod", 104, 16, 1.2]], 0.5, 0.56);
			group([["studio.film", -30, 0, 1.5], ["studio.film", 36, 12, 1.3], ["studio.lens", 84, 12, 1.2], ["studio.softbox", -78, 6, 1]], 0.1, 0.8);
			group([["B.set", 0, 0, 1.1], ["studio.backdrop", -26, -20, 1.05], ["studio.umbrella", 50, 0, 1], ["studio.stool", 46, 22, 1.1]], 0.88, 0.78);
		} else { group([["studio.backdrop", 0, 0, 1], ["studio.softbox", 78, 14, 0.8, { flip: true }], ["studio.stool", -58, 24, 0.95]], 0.8, 0.44); group([["studio.umbrella", 0, 0, 0.95], ["studio.tripod", 48, 10, 1.1], ["studio.cube", -48, 10, 1]], 0.12, 0.78); group([["studio.photo", 0, 0, 1.1], ["studio.photo", 40, 0, 1.1], ["studio.photo", 80, 0, 1.1]], 0.5, 0.5); }
		fill([["studio.lens", 1.1], ["studio.film", 1], ["studio.tripod", 1.1], ["studio.cube", 1], ["studio.photo", 1.05], ["studio.stool", 1], ["studio.softbox", 0.8], ["studio.umbrella", 0.8]], big ? 62000 : 22000);
		along(E[4], "A.parasol", 118, 56, 0.85, (i) => ({ a: ["#d27ab8", "#7a52cf", "#f16932"][i % 3] }), 0.1, 10); along(E[4], "studio.lens", 118, 52, 0.8, undefined, 0.2, 66);
	}
	if (w === 5) {
		const wet = (x, yy) => yy < E[4](x) - 72 * u;
		group([["A.whale", 0, 0, big ? 2 : 1.45]], 0.2, 0.42, { zone: wet }); group([["light.sailboat", 0, 0, big ? 1.7 : 1.35]], 0.85, 0.72, { zone: wet }); group([["light.rocks", 0, 0, 1.2], ["light.post", 48, 4, 1.1]], 0.9, 0.95, { zone: wet }); if (big) { group([["light.sailboat", 0, 0, 1.9]], 0.08, 0.5, { zone: wet }); group([["light.rocks", 0, 0, 1.6], ["light.hut", 72, -2, 1.3], ["light.post", -52, 6, 1.2]], 0.62, 1.02, { zone: wet }); }
		fill([["light.buoy", 1.1], ["light.wave", 1.2], ["light.rowboat", 1], ["light.wave", 1.1], ["light.rock", 1], ["light.wave", 1.3], ["light.sailboat", 0.9]], big ? 19000 : 16000, { zone: wet });
	}
	if (w === 6) {
		const up = (x, yy) => yy < E[5](x) - 52 * u, rule = { zone: up };
		if (big) { // the diner and its car park, the shake bar, the fry stand, a giant burger on its plate, the drive-in
			group([["B.lot", 0, 0, 1.15], ["B.diner", 0, -16, 1.35], ["A.car", -61, 26, 1, { a: "#6f97f5" }], ["A.car", 1, 26, 1, { a: "#f9d744" }], ["burger.dinerSign", 128, 10, 1.4]], 0.84, 0.46, rule);
			group([["B.tiles", 0, 0, 1.1], ["B.shake", -44, 0, 1.25], ["burger.stool", 14, 22, 1.1], ["burger.milkshake", 40, 20, 1.2], ["burger.stool", 68, 22, 1.1]], 0.1, 0.72, rule);
			group([["B.fries", 0, 0, 1.35], ["burger.ketchup", -64, 4, 1.4], ["burger.mustard", 64, 4, 1.4], ["burger.friesFence", -112, 4, 1.1], ["burger.friesFence", 112, 4, 1.1]], 0.4, 1.06, rule);
			group([["B.plate", 0, 0, 1.15], ["burger.burger", 0, 8, 1.9], ["burger.tomato", -64, 6, 1.1], ["burger.pickle", 64, 6, 1.1]], 0.9, 0.86, rule);
			group([["burger.soda", 0, 0, 1.7], ["burger.fryBox", 54, 6, 1.6], ["burger.burger", 116, 8, 1.4]], 0.12, 0.36, rule);
		} else { group([["B.lotS", 0, 0, 1], ["B.diner", 0, -12, 1], ["A.car", -25, 18, 0.8, { a: "#6f97f5" }]], 0.8, 0.86, rule); group([["B.shake", 0, 0, 1.05], ["burger.stool", 50, 6], ["burger.milkshake", 76, 5, 1]], 0.12, 0.5, rule); group([["B.fries", 0, 0, 1.05], ["burger.ketchup", 50, 4, 1.05], ["burger.mustard", -50, 4, 1.05]], 0.2, 1.06, rule); group([["B.plate", 0, 0, 0.72], ["burger.burger", 0, 6, 1.3]], 0.62, 0.62, rule); }
		fill([["burger.tomato", 1.1], ["burger.fryBox", 1.05], ["burger.pickle", 1.1], ["burger.soda", 1], ["burger.friesFence", 1], ["burger.ketchup", 1.05]], big ? 60000 : 36000, rule);
		along(E[6], "burger.friesFence", 74, 50, 0.9, undefined, 0.12);
		// the camper van drives the quay road on the long side of the crossing
		const qr = (x) => E[5](x) - 25 * u, c = ctx.path.pts.filter((q) => q[3] === 6).reduce((b, q) => (Math.abs(q[1] - qr(q[0])) < Math.abs(b[1] - qr(b[0])) ? q : b)), left = c[0] > W / 2, x0 = left ? -40 * u : c[0] + 52 * u, x1 = left ? c[0] - 52 * u : W + 40 * u, vx = left ? c[0] * 0.45 : (c[0] + W) / 2 + 20;
		extra = `<g class="r10-van" data-x0="${n(x0)}" data-x1="${n(x1)}" transform="translate(${n(vx)} ${n(qr(vx) + 5 * u)})"><g>${put(0, 0, 0.72 * u, A.van)}</g></g>`;
	}
	if (w === 7) {
		if (big) { // the open-air stage, the four suits on velvet, the card house, the prop corner, the rabbit's hat
			group([["B.stage", 0, 0, 1.25], ["trick.wandSign", -66, -4, 1.1], ["trick.rabbit", 0, 2, 1.5], ["trick.trunk", 62, 2, 1.4]], 0.86, 0.42);
			group([["B.velvet", 0, 0, 1.15], ["trick.card", -66, 8, 1.5, { k: "spade" }], ["trick.card", -20, 12, 1.5, { k: "heart" }], ["trick.card", 26, 12, 1.5, { k: "club" }], ["trick.card", 72, 8, 1.5, { k: "diamond" }]], 0.88, 0.72);
			group([["B.disc", 0, 0, 1.2], ["trick.cardhouse", 0, 4, 1.6], ["trick.dice", -58, 6, 1.2], ["trick.dice", 58, 6, 1.2]], 0.55, 0.62);
			group([["trick.spotlight", -52, 0, 1.4, { flip: true }], ["trick.hat", 0, 6, 1.5], ["trick.spotlight", 54, 0, 1.4], ["trick.wand", 100, 6, 1.1]], 0.6, 1.06);
			group([["B.disc", 0, 0, 0.9], ["trick.rabbit", 0, 4, 1.5], ["trick.wand", -52, 2, 1]], 0.08, 0.86);
		} else { group([["trick.cardhouse", 0, 0, 1.5]], 0.8, 0.52); group([["trick.wandSign", 0, 0, 1.1], ["trick.footlight", -50, 12, 0.95], ["trick.footlight", 50, 12, 0.95]], 0.86, 0.86); group([["trick.rabbit", 0, 0, 1.4], ["trick.wand", 42, 6, 1]], 0.12, 0.62); }
		fill([["trick.hat", 1.05], ["trick.card", 1.15, { k: "diamond" }], ["trick.dice", 1.15], ["trick.spotlight", 1], ["trick.trunk", 1], ["trick.card", 1.15, { k: "club" }], ["trick.rabbit", 0.95], ["trick.wand", 0.95], ["trick.card", 1.15, { k: "heart" }]], big ? 60000 : 20000);
		along(E[7], "trick.footlight", 60, 42, 0.85, undefined, 0.1);
	}
	if (w === 8) {
		const rule = { zone: (x, yy, b) => g.pipes.every((f) => b[3] < f(x) - 27 * u || b[1] > f(x) + 27 * u) }; // nothing stands on the pipes
		group([["power.tower", 0, 0, big ? 1.1 : 0.8], ["power.transformer", -58, 10, 1]], 0.12, 0.62, rule); if (big) { group([["power.tower", 0, 0, 1.2], ["power.tower", 96, 14, 0.95], ["power.battery", -56, 12, 1.2]], 0.9, 0.6, rule); group([["power.pylon", 0, 0, 1.2], ["power.transformer", 64, 4, 1.2], ["power.drum", 126, 6, 1.1]], 0.5, 1.02, rule); }
		group([["power.pylon", 0, 0, 1.05], ["power.lamp", 44, 6, 0.9]], 0.88, 0.42, rule); group([["power.coil", 0, 0, 1.15], ["power.console", 58, 6, 1.05]], 0.16, 0.95, rule); group([["power.jacob", 0, 0, 1.15], ["power.gauge", 44, 6, 1]], 0.7, 0.85, rule);
		fill([["power.battery", 1.1], ["power.drum", 1], ["power.cone", 0.9], ["power.transformer", 1], ["power.gauge", 1], ["power.coil", 0.95], ["power.lamp", 0.9]], big ? 21000 : 18000, rule);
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

/** The ten worlds with one change: burger heights lies on peach, so its road ahead is cream. (Wins over the plain "v2" only if the page does not ask for that by name.) */
const ROADS = { ...CFG, worlds: CFG.worlds.map((w) => (w.key === "burger" ? { ...w, pale: "#fffaf0" } : w)) };

export default {
	id: "roadtrip10", title: "The Long Way Up", config: ROADS, sky: "#cdbcf2", lairs: MODS,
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
