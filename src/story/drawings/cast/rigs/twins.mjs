/* The twins, bosses of Cherry pair. Two cherries on one forked stem (symbol 33). Power: Swap.
   A (left, orange red, blue shoes) is the bossy one: chest out, points, marches at you. B (right, crimson, pink shoes) is the dreamer: looks at the sky and drifts the other way.
   One idea: two people who want to go in opposite directions and are tied together at the head. The stem is a rope of fixed length: it goes taut, tugs, crosses and twangs.
   Every param of a twin has the suffix A or B. Shared: the fork (jx, jy), the leaves, bF (B in front), the swap crescents, sparks.
   x of hands and feet is measured from the twin's own centre line, y is the view's y. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const H = K.HAND, rad = (d) => Math.PI * d / 180, GROUND = 360, CY = 250, STEM_LEN = 146;
const LEAF = C.green, LEAF_D = "#015f58", LEAF_L = "#1c9c8e";
const WHO = {
	A: { cx: 132, col: C.red, dark: "#d4501f", light: "#ff9a6b", lid: "#dc5a26", blush: "#ff3d5a", flip: [-1, -1], shoe: { color: C.blue, dark: "#1f5fe0" }, ex: 15, ey: 20.5 },
	B: { cx: 270, col: "#e8455a", dark: "#c92f4c", light: "#ff8494", lid: "#d23a52", blush: "#ffb0a0", flip: [1, 1], shoe: { color: C.pink, dark: "#ff8fc4" }, ex: 14.5, ey: 20 },
};
const one = {
	x: 0, y: 0, r: 0, bx: 0, by: 0, br: 0, sx: 1, sy: 1, turn: 0, faceY: 0, hab: 0,
	aLx: -60, aLy: 280, aLs: 1, hL: H.open, hLr: 0, aRx: 60, aRy: 280, aRs: -1, hR: H.open, hRr: 0,
	fLx: -22, fLy: 360, fLr: 0, fRx: 22, fRy: 360, fRr: 0, kL: 1, kR: -1,
	lidL: 0, lidR: 0, low: 0, px: 0, py: 0, cross: 0, pr: 0.52, bLy: 0, bLr: 0, bRy: 0, bRr: 0, mw: 28, mo: 0, mc: 0.6, ms: 0, teeth: 0, blush: 0.5,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, q: 0,
};
const restA = { ...one, br: -5, bx: -2, turn: -15, aLx: -52, aLy: 292, aLs: 0.7, hL: H.fist, hLr: -30, aRx: 66, aRy: 252, aRs: 0.6, hR: H.thumb, hRr: 165, fLx: -30, fRx: 20,
	lidL: 0.2, lidR: 0.2, px: 0.75, py: 0.1, bLy: 2, bLr: 16, bRy: 3, bRr: -18, mw: 26, mc: 0.5, ms: -1.2, blush: 0.35 };
const restB = { ...one, by: 10, br: 7, bx: 5, turn: 13, aLx: -56, aLy: 292, aLs: 1, hL: H.open, hLr: 20, aRx: 62, aRy: 224, aRs: -0.6, hR: H.open, hRr: -30, fLx: -16, fRx: 26, fRr: -12,
	lidL: 0.06, lidR: 0.06, px: 0.45, py: -0.75, bLy: -5, bLr: -10, bRy: -7, bRr: 6, mw: 20, mc: 0.9, ms: 0.6, blush: 0.7 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb = (a, b, t) => { const A0 = hex(a), B0 = hex(b); return `rgb(${A0.map((v, i) => Math.round(v + (B0[i] - v) * K.clamp(t))).join(",")})`; };
const suf = (o, S) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k + S, v]));
export const rest = { ...suf(restA, "A"), ...suf(restB, "B"), jx: 0, jy: 0, leaf: 0, leaf2: 0, bF: 0, cs: 0, grip: 0, gx: 0, gy: 0, sw: 0, swA: 0, sparks: 0, sparkP: 0, outfit: 0 };   // outfit: 0 themselves, 1 sailors, 2 wizards (both twins match)
const SHOES = [null, { color: K.WHITE, dark: "#d3daee", sole: C.blue }, { color: "#8a5cf0", dark: "#6d3fd6", sole: C.yellow }];

const PTS = [[0, -46], [24, -53], [46, -38], [56, -8], [50, 26], [28, 50], [0, 56], [-28, 50], [-50, 26], [-56, -8], [-46, -38], [-24, -53]];

/** The opposite of K.through: where a point of the picture is inside a joint. */
const back = (px, py, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }) => { const c = Math.cos(rad(r)), s = Math.sin(rad(r)); return (qx, qy) => { const dx = qx - px - x, dy = qy - py - y; return [px + (dx * c + dy * s) / sx, py + (-dx * s + dy * c) / sy]; }; };
function frameOf(p, S) {
	const o = WHO[S], g = (k) => p[k + S], cx = o.cx;
	const body = { x: g("bx"), y: g("by"), r: g("br"), sx: g("sx"), sy: g("sy") }, root = { x: g("x"), y: g("y"), r: g("r") };
	const toRoot = K.through(cx, GROUND, body), toWorld = K.through(cx, GROUND, root), b1 = back(cx, GROUND, root), b2 = back(cx, GROUND, body);
	return { body, root, toRoot, toWorld, out: (x, y) => toWorld(...toRoot(x, y)), inn: (x, y) => b2(...b1(x, y)) };
}
function twin(p, S, G) {
	const [own, w1, w2] = worn(p.outfit);
	const o0 = WHO[S], o1 = WHO[S === "A" ? "B" : "A"], g = (k) => p[k + S], cx = o0.cx, cy = CY, { body, root, toRoot, toWorld, inn } = frameOf(p, S);
	const mixc = (k) => rgb(o0[k], o1[k], p.cs), o = { ...o0, col: mixc("col"), dark: mixc("dark"), light: mixc("light"), lid: mixc("lid"), shoe: { color: rgb(o0.shoe.color, o1.shoe.color, p.cs), dark: rgb(o0.shoe.dark, o1.shoe.dark, p.cs) } };
	if (!own) o.shoe = SHOES[w1 ? 1 : 2];
	const hand = { L: [cx + g("aLx"), g("aLy")], R: [cx + g("aRx"), g("aRy")] }, inner = S === "A" ? "R" : "L", gq = inn(G[0] + (S === "A" ? -10 : 10), G[1] + (S === "A" ? 2 : -2));
	hand[inner] = [K.clamp(p.grip) * (gq[0] - hand[inner][0]) + hand[inner][0], K.clamp(p.grip) * (gq[1] - hand[inner][1]) + hand[inner][1]];
	const lon = (deg, rr = 50) => { const a = rad(deg + g("turn")), c = Math.cos(a); return { x: cx + rr * Math.sin(a), c, k: Math.max(0.05, c), op: K.clamp(c * 6) }; };
	const feet = [[cx + g("fLx"), g("fLy"), { r: g("fLr"), flip: o.flip[0], s: 0.74, ...o.shoe }, [cx - 13, cy + 42], g("kL")], [cx + g("fRx"), g("fRy"), { r: g("fRr"), flip: o.flip[1], s: 0.76, ...o.shoe }, [cx + 13, cy + 42], g("kR")]];
	let legs = "", shoes = "";
	for (const [fx, fy, so, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, so), h = toRoot(...hip); legs += K.limb(h[0], h[1], a[0], a[1], { len: 44, side, width: 9.5, color: o.col, end: K.intoShoe(so) }).svg; shoes += K.shoe(fx, fy, so); }
	const AB = g("hab") === 1 ? 1 : 0;   // hab 1: hand angles are on screen and the arms come in front; 2: in front only
	const armL = K.limb(cx - 44, cy + 8, ...hand.L, { len: 58, side: g("aLs"), width: 9.5, color: o.col }), armR = K.limb(cx + 44, cy + 8, ...hand.R, { len: 58, side: g("aRs"), width: 9.5, color: o.col });
	if (globalThis.__J) { globalThis.__J["L" + S] = ((d) => Math.abs(((d + 180) % 360 + 360) % 360 - 180))(AB ? g("hLr") - armL.angle : g("hLr")); globalThis.__J["R" + S] = ((d) => Math.abs(((d + 180) % 360 + 360) % 360 - 180))(AB ? g("hRr") - armR.angle : g("hRr")); }
	const gL = K.glove(...hand.L, { r: armL.angle * (1 - AB) + g("hLr"), flip: -1, hand: g("hL"), s: 0.78 }), gR = K.glove(...hand.R, { r: armR.angle * (1 - AB) + g("hRr"), flip: 1, hand: g("hR"), s: 0.78 });
	const d = K.blob(PTS.map(([x, y]) => [cx + x, cy + y]));
	const inside = `<path d="M${cx + 4} ${cy + 70}C${cx + 44} ${cy + 46} ${cx + 52} ${cy + 6} ${cx + 40} ${cy - 44}L${cx + 90} ${cy - 44}L${cx + 90} ${cy + 70}Z" fill="${o.dark}"/>`
		+ `<path d="M${cx - 46} ${cy - 16}C${cx - 43} ${cy - 28} ${cx - 37} ${cy - 37} ${cx - 28} ${cy - 43}" fill="none" stroke="${o.light}" stroke-width="5.5" stroke-linecap="round"/><path d="M${cx - 47} ${cy - 3}L${cx - 46.8} ${cy - 1}" fill="none" stroke="${o.light}" stroke-width="5.5" stroke-linecap="round"/>`;
	const eq = [lon(-17.5), lon(17.5)], ey = cy - 9 + g("faceY"), mq = lon(0, 46), cq = [lon(-38), lon(38)];
	const browY = (y) => (own ? y : Math.max(y, cy - 36));   // brows stay under the hat
	const eyeO = { bare: 0, skin: o.lid, low: g("low"), py: g("py"), pr: g("pr"), dizzy: g("dizzy"), ry: o.ey };
	const face = K.cheek(cq[0].x, cy + 19, { op: g("blush") * cq[0].op, rx: 8 * cq[0].k, ry: 5.5, color: o.blush }) + K.cheek(cq[1].x, cy + 19, { op: g("blush") * cq[1].op, rx: 8 * cq[1].k, ry: 5.5, color: o.blush })
		+ K.eye(eq[0].x, ey, { ...eyeO, rx: o.ex * eq[0].k, lid: g("lidL"), px: g("px") + g("cross"), spin: g("spin"), op: eq[0].op })
		+ K.eye(eq[1].x, ey, { ...eyeO, rx: o.ex * eq[1].k, lid: g("lidR"), px: g("px") - g("cross"), spin: g("spin") + 140, op: eq[1].op })
		+ K.brow(eq[0].x, browY(ey - o.ey - 8 + g("bLy")), { w: 21 * eq[0].k, r: g("bLr"), arch: 3, thick: 4.6, op: eq[0].op }) + K.brow(eq[1].x, browY(ey - o.ey - 8 + g("bRy")), { w: 21 * eq[1].k, r: g("bRr"), arch: 3, thick: 4.6, op: eq[1].op })
		+ K.mouth(mq.x, cy + 29 + g("faceY"), { w: g("mw") * mq.k, open: g("mo"), curve: g("mc"), skew: g("ms"), teeth: g("teeth"), drop: 19, op: mq.op });
	const zap = `<g opacity="${n(g("zap"))}"><path d="${d}" fill="${INK}"/><path d="${K.ell(cx, cy + 4, 21, 25)}" fill="none" stroke="${C.cream}" stroke-width="${OUT}"/><path d="M${cx} ${cy - 21}L${cx} ${cy + 29}" fill="none" stroke="${C.cream}" stroke-width="${IN}" stroke-linecap="round"/></g>`;
	const bk = K.clamp(-Math.cos(rad(g("turn"))) * 6), fr = K.clamp(Math.cos(rad(g("turn"))) * 6 + 2);
	const dimple = `<path d="M${cx - 10} ${cy - 42}Q${cx} ${cy - 33} ${cx + 10} ${cy - 42}" opacity="${n(fr)}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round"/>`;
	const backV = `<g opacity="${n(bk)}"><path d="M${cx} ${cy - 43}C${cx + 3} ${cy - 36} ${cx + 3} ${cy - 28} ${cx} ${cy - 20}" fill="none" stroke="${o.dark}" stroke-width="${OUT}" stroke-linecap="round"/><path d="${K.ell(cx - 24, cy - 14, 9, 14, 24)}" fill="${o.light}" opacity="0.8"/><path d="${K.ell(cx - 30, cy + 10, 3.5, 4.5, 20)}" fill="${o.light}" opacity="0.8"/></g>`;
	const aLsvg = armL.to(armL.angle * (1 - AB) + g("hLr")), aRsvg = armR.to(armR.angle * (1 - AB) + g("hRr")), fL = g("hab") > 0 ? 1 : 0, fR = g("hab") === 1 || g("hab") === 2 ? 1 : 0;   // hab 1, 2: both arms in front of the body; 3: only the left one
	/* hats sit over the dimple, so the stem comes out from behind them */
	const at = (x, y) => [cx + x, cy + y], T = (d) => K.tp(at, d), em = lon(0, 26), ex = em.x - cx, fo = K.clamp(em.c * 6), sg = S === "A" ? -1 : 1, Tm = (d) => K.tp((x, y) => [cx + x * sg, cy + y - (S === "B" ? 9 : 6)], d);
	const Ts = (d) => K.tp((x, y) => [cx + x * 0.9, cy + y - 5], d), Tw = (d) => K.tp((x, y) => [cx + x, cy + y - (S === "B" ? 9 : 6)], d);
	const sailor = shape(Ts("M-31 -52C-40 -84 40 -84 31 -52Z"), K.WHITE, { inside: `<path d="${Ts("M12 -90L50 -90L50 -40L18 -40C26 -56 24 -70 12 -80Z")}" fill="#d3daee"/>` })
		+ shape(Ts("M-42 -43C-44 -52 -43 -60 -39 -66C-14 -57 14 -57 39 -66C43 -60 44 -52 42 -43C16 -37 -16 -37 -42 -43Z"), K.WHITE, { inside: `<path d="${Ts("M24 -80L60 -80L60 -30L26 -30Z")}" fill="#d3daee"/>` + line(Ts("M-50 -54C-16 -44 16 -44 50 -54"), OUT * 1.4, C.blue) });
	const kerchief = shape(d, "none", { inside: `<path d="${T("M-70 -8C-44 28 -20 39 0 39C20 39 44 28 70 -8L70 80L-70 80Z")}" fill="${C.blue}" stroke="${INK}" stroke-width="${IN}"/>` + line(T("M-70 2C-44 37 -20 46 0 46C20 46 44 37 70 2"), IN, K.WHITE) })
		+ `<g opacity="${n(fo)}">` + shape(K.tp((x, y) => [cx + ex + x, cy + y], "M0 47C-8 37 -20 37 -20 47C-20 57 -8 57 0 49C8 57 20 57 20 47C20 37 8 37 0 47Z"), K.WHITE, { line: IN }) + `</g>`;
	const wizard = shape(Tm("M-35 -48C-28 -66 -14 -84 -4 -98C4 -110 22 -116 38 -106C30 -104 26 -100 26 -94C28 -78 32 -62 35 -48Z"), "#8a5cf0", { inside: `<path d="${Tw("M10 -130L60 -130L60 -40L14 -40C22 -60 20 -84 10 -100Z")}" fill="#6d3fd6"/><path d="${Tw("M-50 -62C-16 -52 16 -52 50 -62L50 -40L-50 -40Z")}" fill="${C.yellow}"/>` + line(Tw("M-50 -62C-16 -52 16 -52 50 -62")) })
		+ `<g opacity="${n(fo)}">` + K.star(cx + ex * 0.6 + sg * 5, cy - 80, 9.5) + `</g>`
		+ shape(Tw("M-58 -44C-56 -54 -40 -54 -30 -51C-10 -46 10 -46 30 -51C40 -54 56 -54 58 -44C58 -37 44 -38 32 -39C10 -41 -10 -41 -32 -39C-44 -38 -58 -37 -58 -44Z"), "#8a5cf0", { inside: `<path d="${Tw("M24 -60L70 -60L70 -30L28 -30Z")}" fill="#6d3fd6"/>` });
	const cloakD = K.tp((x, y) => { const q = at(x, y), wy = toWorld(...toRoot(...q))[1]; return y > 0 && wy > 359 ? [q[0], q[1] - (wy - 359) / g("sy")] : q; }, "M0 -34L-40 -22C-62 6 -72 46 -68 80C-54 90 -36 88 -24 80C-10 88 10 88 24 80C36 88 54 90 68 80C72 46 62 6 40 -22Z");
	const cloak = shape(cloakD, "#8a5cf0", { inside: `<path d="${T("M30 -40L90 -40L90 100L44 100C56 50 50 10 30 -40Z")}" fill="#6d3fd6"/>` });
	const cloakB = `<g opacity="${n(bk)}">` + shape(cloakD, "#6d3fd6", { inside: `<path d="${T("M-24 -10C-30 30 -34 60 -34 84M24 -10C30 30 34 60 34 84")}" fill="none" stroke="#5a2fc0" stroke-width="${IN}"/>` }) + `</g>`;
	const bodyG = joint(cx, GROUND, body, `<g opacity="${1 - fL}">${aLsvg}</g><g opacity="${1 - fR}">${aRsvg}</g>` + shape(d, o.col, { inside }) + wear(dimple, own && S === "B" ? 1 : 0) + backV + zap + wear(kerchief + sailor, w1) + wear(cloakB + wizard, w2) + face + `<g opacity="${fL}">${aLsvg}</g><g opacity="${fR}">${aRsvg}</g>` + gL + gR);
	const top = toWorld(...toRoot(cx, cy - 43)), head = toWorld(...toRoot(cx, cy - 56));
	const fx = K.orbit(head[0], head[1] - 6, { op: g("stars"), phase: g("starP"), rx: 48, ry: 11 }) + K.zzz(head[0] + (S === "A" ? -46 : 46), head[1] + 2, { op: g("zzz"), t: g("zt"), dir: S === "A" ? -1 : 1 })
		+ K.qmark(head[0] + (S === "A" ? -50 : 50), head[1] + 4, { op: g("q"), s: 1.5, r: S === "A" ? -14 : 14 });
	return { svg: joint(cx, GROUND, root, wear(joint(cx, GROUND, body, cloak), w2) + legs + shoes + bodyG), top, head, fx, shadow: K.shadow(cx + g("x") + g("bx") * 0.4, 361, { rx: 50, lift: -g("y") }) };
}

function leafShape(J, ang, len, wid, flop) {
	const f0 = K.place({ x: J[0], y: J[1], r: ang }), f = (x, y) => f0(x, y + flop * (x / len) ** 2 * 0.3 * len * (ang < -90 ? -1 : 1));
	const d = K.tp(f, `M0 0C${len * 0.2} ${-wid} ${len * 0.72} ${-wid * 0.9} ${len} 0C${len * 0.72} ${wid * 0.75} ${len * 0.2} ${wid * 0.9} 0 0Z`);
	const under = ang < -90 ? -1 : 1;
	return shape(d, LEAF, { inside: `<path d="${K.tp(f, `M0 0Q${len * 0.5} ${-3} ${len} 0L${len} ${wid * under * 2}L0 ${wid * under * 2}Z`)}" fill="${LEAF_D}"/>` + line(K.tp(f, `M${len * 0.12} 0Q${len * 0.5} -3 ${len * 0.82} 0`), IN, LEAF_L) });
}

function draw(p) {
	const ca = frameOf(p, "A").out(WHO.A.cx, CY + 12), cb = frameOf(p, "B").out(WHO.B.cx, CY + 12), G = [(ca[0] + cb[0]) / 2 + p.gx, (ca[1] + cb[1]) / 2 + p.gy];
	const a = twin(p, "A", G), b = twin(p, "B", G);
	const mx = (a.top[0] + b.top[0]) / 2, my = (a.top[1] + b.top[1]) / 2, dist = Math.hypot(a.top[0] - b.top[0], a.top[1] - b.top[1]);
	const J = [mx + p.jx, my - Math.max(34, Math.sqrt(Math.max(0, STEM_LEN ** 2 - dist * dist / 4))) + p.jy];
	const slack = K.clamp((my - J[1] + p.jy) / 90);
	const stem = (t, side) => { const T = t.top, ux = (t.head[0] - T[0]) / 13, uy = (t.head[1] - T[1]) / 13, reach = 30 + 26 * slack;   // leaves the dimple along the twin's own axis
		const d = `M${n(T[0] - ux * 4)} ${n(T[1] - uy * 4)}C${n(T[0] + ux * reach)} ${n(T[1] + uy * reach)} ${n(J[0] + side * (8 + 30 * slack))} ${n(J[1] + 56 * slack)} ${n(J[0])} ${n(J[1])}`; return [`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(4.6 + OUT * 2)}" stroke-linecap="round"/>`, `<path d="${d}" fill="none" stroke="${LEAF}" stroke-width="4.6" stroke-linecap="round"/>`]; };
	const sA = stem(a, -1), sB = stem(b, 1);
	const stems = sA[0] + sB[0] + sA[1] + sB[1];
	const leaves = leafShape([J[0] - 2, J[1] + 1], -158 - p.leaf2, 40, 14, p.leaf2 * 0.02) + leafShape([J[0] + 2, J[1]], -24 + p.leaf, 62, 19, p.leaf * 0.02) + shape(K.ell(J[0], J[1] - 1, 6, 5.2), LEAF_D, { line: IN });
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	const fx = K.swoosh(201, 258, { r: 128, ry: 44, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 22 }) + K.swoosh(201, 258, { r: 128, ry: 44, a0: p.swA + 180, a1: p.swA + 330, op: p.sw, width: 22 })
		+ K.sparks(201, 215, { op: p.sparks, phase: p.sparkP, r: 170, ry: 140, count: 6 });
	return a.shadow + b.shadow + stems + leaves + layer(b.svg, 1 - p.bF) + a.svg + layer(b.svg, p.bF) + a.fx + b.fx + fx;
}

/* ---------- clips ---------- */
const A = (o) => suf(o, "A"), B = (o) => suf(o, "B"), AB = (o) => ({ ...suf(o, "A"), ...suf(o, "B") });
const spring = {
	jx: { drive: (p) => (p.xA + p.bxA + p.xB + p.bxB) / 2 + (p.brA + p.brB) * 1.2, k: 150, c: 6, gain: -0.9, max: 34 },
	jy: { drive: (p) => (p.yA + p.byA + p.yB + p.byB) / 2, k: 190, c: 7, gain: -0.35, max: 22 },
	leaf: { drive: (p) => (p.xA + p.bxA + p.xB + p.bxB) / 2 - (p.yA + p.yB) * 0.5, k: 110, c: 5.5, gain: 1.4, max: 60 },
	leaf2: { drive: (p) => (p.xA + p.bxA + p.xB + p.bxB) / 2 + (p.yA + p.yB) * 0.5, k: 170, c: 5, gain: -1.2, max: 50 },
};
const step = ["hLA", "hRA", "hLB", "hRB", "bF", "habA", "habB"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
/** One row for both: T(time, { A's params }, { B's params }, { shared }, ease). */
const T = (t, a, b, s, ease) => [t, { ...(a ? A(a) : {}), ...(b ? B(b) : {}), ...(s ?? {}) }, ease];
/** Move between t0 and t1: everything named holds still until t0. */
const M = (t0, t1, a, b, s, ease) => { const row = T(t1, a, b, s, ease); return [[t0, pin(...Object.keys(row[1]))], row]; };
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
const D = 138;                                                       // from A's spot to B's
const armsA = { aLx: -52, aLy: 292, aLs: 0.7, hLr: -30, aRx: 66, aRy: 252, aRs: 0.6, hRr: 165 }, armsB = { aLx: -56, aLy: 292, aLs: 1, hLr: 20, aRx: 62, aRy: 224, aRs: -0.6, hRr: -30 };
const faceA = { lidL: 0.2, lidR: 0.2, low: 0, px: 0.75, py: 0.1, pr: 0.52, cross: 0, bLy: 2, bLr: 16, bRy: 3, bRr: -18, mw: 26, mo: 0, mc: 0.5, ms: -1.2, teeth: 0 };
const faceB = { lidL: 0.06, lidR: 0.06, low: 0, px: 0.45, py: -0.75, pr: 0.52, cross: 0, bLy: -5, bLr: -10, bRy: -7, bRr: 6, mw: 20, mo: 0, mc: 0.9, ms: 0.6, teeth: 0 };
const shock = { lidL: 0, lidR: 0, low: 0, pr: 0.36, px: 0, py: 0, bLy: -8, bRy: -9, bLr: -4, bRr: 4, mo: 0.6, mw: 16, mc: 0, ms: 0, teeth: 0 };
const wince = { lidL: 1, lidR: 1, low: 0.35, bLr: -14, bRr: 14, bLy: -2, bRy: -2, mo: 0.4, mw: 26, mc: -0.6, teeth: 1, ms: 0 };
const out = { aLx: -86, aLy: 226, aLs: 0.4, hLr: 0, aRx: 86, aRy: 226, aRs: -0.4, hRr: 0 }, up = { aLx: -58, aLy: 180, aLs: 0.3, hLr: 0, aRx: 58, aRy: 180, aRs: -0.3, hRr: 0 }, down = { aLx: -60, aLy: 298, aLs: 1, hLr: 20, aRx: 60, aRy: 298, aRs: -1, hRr: -20 };
const zStar = { y: -12, sy: 1.15, sx: 0.9, br: 0, bx: 0, by: 0, turn: 0, aLx: -80, aLy: 204, aRx: 80, aRy: 204, aLs: 0.2, aRs: -0.2, hLr: 0, hRr: 0, fLr: 14, fRr: -14, lidL: 0, lidR: 0, low: 0, pr: 0.3, px: 0, py: 0, cross: 0, mo: 0.6, teeth: 1, mw: 28, mc: 0, ms: 0, bLy: -9, bRy: -9, bLr: 0, bRr: 0 };
const zDuck = { y: 0, sy: 0.82, sx: 1.17, br: 0, bx: 0, turn: 0, aLx: -62, aLy: 236, aRx: 62, aRy: 236, aLs: 1, aRs: -1, hLr: 60, hRr: -60, fLr: 0, fRr: 0, lidL: 1, lidR: 1, low: 0.35, pr: 0.5, px: 0, py: 0, cross: 0, mo: 0.4, teeth: 1, mw: 24, mc: -0.6, ms: 0, bLy: -2, bRy: -2, bLr: -14, bRr: 14 };
const clips = {};

clips.idle = mk(2.8, { loop: true }, [
	T(0, { sy: 1, sx: 1, aLy: 292, hRr: 165, fLr: 0 }, { sy: 1, sx: 1, aRy: 224, hRr: -30 }),
	T(0.7, { sy: 1.03, sx: 0.975, aLy: 289 }), T(1.4, { sy: 1, sx: 1 }), T(2.1, { sy: 1.03, sx: 0.975 }),
	T(0.35, null, { sy: 1.03, sx: 0.975, aRy: 218, hRr: -42 }), T(1.05, null, { sy: 1, sx: 1, aRy: 228, hRr: -26 }), T(1.75, null, { sy: 1.03, sx: 0.975 }), T(2.45, null, { sy: 1, sx: 1 }),
	/* A taps a foot and wags the finger; B blinks slowly */
	T(0.1, { fLr: 0 }), T(0.18, { fLr: 17 }, null, null, "out"), T(0.26, { fLr: 0 }, null, null, "in"), T(0.38, { fLr: 17 }, null, null, "out"), T(0.46, { fLr: 0 }, null, null, "in"),
	T(0.2, { hRr: 165, aRx: 66 }), T(0.3, { hRr: 180, aRx: 74 }), T(0.4, { hRr: 160, aRx: 64 }), T(0.5, { hRr: 180, aRx: 74 }), T(0.6, { hRr: 165, aRx: 66 }),
	T(0.68, { lidL: 0.2, lidR: 0.2 }), T(0.75, { lidL: 1, lidR: 1 }, null, null, "in"), T(0.85, { lidL: 0.2, lidR: 0.2 }, null, null, "out"),
	T(0.2, null, { lidL: 0.06, lidR: 0.06 }), T(0.36, null, { lidL: 1, lidR: 1 }), T(0.6, null, { lidL: 0.06, lidR: 0.06 }),
	/* the quirk: B wanders off, the stem tugs A's head, A looks round and yanks B back */
	...M(0.95, 1.25, null, { x: 20, br: 14, bx: 9, turn: 22, aRx: 70, aRy: 206 }, null, "inOut"),
	T(0.98, null, { fLy: 360, fRy: 360 }), T(1.05, null, { fRy: 352 }), T(1.12, null, { fRy: 360, fLy: 360 }), T(1.18, null, { fLy: 352 }), T(1.25, null, { fLy: 360 }),
	...M(1.2, 1.32, { br: 6, bx: 7, lidL: 0, lidR: 0, bLy: -5, bRy: -4, mo: 0.3, mw: 14, mc: 0, aLy: 280, aLx: -62 }, null, null, "out"),
	...M(1.36, 1.5, { turn: 26, px: 0.7, py: -0.1, bLr: 24, bRr: -24, bLy: 5, bRy: 5, lidL: 0.22, lidR: 0.22, mo: 0, mw: 20, mc: -0.7, ms: 0 }, null, null, "out"),
	T(1.5, { br: 6, bx: 7 }), T(1.64, { br: 10, bx: 10, by: 3 }), T(1.72, { br: -15, bx: -11, by: 0, aLx: -58, aLy: 286 }, null, null, "in"),
	T(1.7, null, { x: 20, br: 14, bx: 9, y: 0, lidL: 0.06, lidR: 0.06, px: 0.45, py: -0.75, bLy: -5, bRy: -7, mo: 0, mw: 20, mc: 0.9, turn: 22, aRx: 70, aRy: 206, aLx: -56, aLy: 292 }),
	T(1.76, null, { y: -12, br: -10, bx: -8, lidL: 0, lidR: 0, px: 0, py: 0, bLy: -10, bRy: -12, mo: 0.5, mw: 13, mc: 0, aRx: 92, aRy: 236, aLx: -74, aLy: 268 }, null, "out"), T(1.84, null, { x: 0, y: 0, sy: 0.94, sx: 1.06 }, null, "in"),
	T(1.9, { br: -3, bx: -1, turn: 26 }), T(2.06, { br: -5, bx: -2, turn: -15, px: 0.75, py: 0.1, lidL: 1, lidR: 1, bLr: 16, bRr: -18, bLy: 0, bRy: 1, mc: 0.7, mw: 26, ms: -1.2, aLx: -52, aLy: 292 }, null, null, "inOut"), T(2.3, { lidL: 1, lidR: 1 }), T(2.4, { lidL: 0.2, lidR: 0.2, bLy: 2, bRy: 3, mc: 0.5 }),
	T(1.98, null, { br: 10, bx: 7, turn: 4, sy: 1.02, sx: 0.98 }), T(2.3, null, { br: 7, bx: 5, turn: 13, lidL: 0.06, lidR: 0.06, px: 0.45, py: -0.75, bLy: -5, bRy: -7, mo: 0, mw: 20, mc: 0.9, aRx: 62, aRy: 224, aLx: -56, aLy: 292 }),
]);

/* Swap: they look at each other, lock inner hands and lean out against each other like a wound spring. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "brA", t0: 0.5, t1: 1, amp: 1.2, hz: 15, grow: 0.5 }, { p: "brB", t0: 0.5, t1: 1, amp: 1.2, hz: 15, grow: 0.5, phase: 3.14 }, { p: "jy", t0: 0.5, t1: 1, amp: 2.5, hz: 15, grow: 0.5 }, { p: "brA", t0: 0.7, t1: 1, amp: 3.4, hz: 17, grow: 1 }, { p: "brB", t0: 0.7, t1: 1, amp: 3.4, hz: 17, grow: 1, phase: 3.14 }, { p: "jy", t0: 0.7, t1: 1, amp: 6, hz: 17, grow: 1 }, { p: "aLyA", t0: 0.7, t1: 1, amp: 5, hz: 17 }, { p: "aRyB", t0: 0.7, t1: 1, amp: 5, hz: 17, phase: 2 }] }, [
	T(0.1, { turn: 24, px: 0.7, sy: 1.04, sx: 0.97, by: -2, bLy: -3, bRy: -2 }, { turn: -24, px: -0.6, py: 0, lidL: 0.08, lidR: 0.08, sy: 1.03, sx: 0.975, br: 3, bLy: -9, bRy: -10 }),
	T(0.17, { by: 4, sy: 0.95, sx: 1.05 }), T(0.2, null, { by: 13, sy: 0.96, sx: 1.04 }), T(0.24, { hR: H.fist }, { hL: H.fist }),
	...M(0.12, 0.3, null, null, { grip: 1, gy: 12 }, "backOut"),
	T(0.24, null, null, pin("brA", "bxA", "turnA", "pxA", "lidLA", "lidRA", "lowA", "bLrA", "bRrA", "bLyA", "bRyA", "moA", "mwA", "mcA", "msA", "aLxA", "aLyA", "aLsA", "hLrA", "bxB", "aRxB", "aRyB", "aRsB", "hRrB", "bLrB", "bRrB", "moB", "mwB", "mcB", "msB", "lowB", "pyB")), T(0.3, { hL: H.fist }, { hR: H.fist }),
	T(0.46, { br: -11, bx: -8, by: 5, sy: 0.94, sx: 1.06, turn: -19, px: -0.9, lidL: 0.14, lidR: 0.14, low: 0.25, bLr: 26, bRr: -24, bLy: 6, bRy: 6, mo: 0.45, mw: 30, mc: 1, ms: -0.5, teeth: 1, aLx: -62, aLy: 204, aLs: 1, hLr: 0 },
		{ br: 11, bx: 8, by: 12, sy: 0.94, sx: 1.06, turn: -8, px: -0.8, py: 0, lidL: 0.14, lidR: 0.14, low: 0.2, bLr: 14, bRr: -14, bLy: 0, bRy: 0, mo: 0.3, mw: 20, mc: 1, ms: 0, aRx: 62, aRy: 200, aRs: -1, hRr: 0 }, null, "backOut"),
	T(1.0, { br: -19, bx: -13, by: 10, sy: 0.9, sx: 1.1, aLy: 196, bLy: 8, bRy: 8, mo: 0.6 }, { br: 19, bx: 13, by: 17, sy: 0.9, sx: 1.1, aRy: 192, mo: 0.45 }, { grip: 1, gy: 20 }, "line"),
]);

clips.attack = mk(0.85, { from: endPose({ rest, clips }, "windup") }, [
	T(0, null, null, { sw: 0, swA: 150, bF: 0 }),
	T(0.033, { x: 22, y: -12, br: 8, bx: 0, by: 0, sy: 1.02, sx: 0.98, fLr: 20, fRr: 20 }, { x: -22, y: -24, br: -8, bx: 0, by: 0, sy: 1.02, sx: 0.98, fLr: -20, fRr: -20 }, { grip: 1, sw: 0.9 }, "in"),
	T(0.067, { x: 72, y: -18, br: 16 }, { x: -72, y: -46, br: -16 }, { grip: 0.5, gy: 0 }, "line"),
	T(0.1, { x: 124, y: -10, br: 12, ...out, aLy: 200, aRy: 200 }, { x: -124, y: -26, br: -12, ...out, aLy: 200, aRy: 200 }, { grip: 0, swA: 330 }, "line"),
	T(0.14, { x: D + 9, y: 0, br: -7, sy: 0.85, sx: 1.15, fLr: 0, fRr: 0 }, { x: -D - 9, y: 0, br: 7, sy: 0.85, sx: 1.15, fLr: 0, fRr: 0 }, { sw: 0.9 }, "out"), T(0.1, { hL: H.splay, hR: H.splay }, { hL: H.splay, hR: H.splay }), T(0.2, { hL: H.fist }, { hR: H.fist }),
	T(0.22, { x: D, br: 4, sy: 1.06, sx: 0.95, aLx: -52, aLy: 288, aLs: 1, aRx: 74, aRy: 186, aRs: -0.3, hRr: 0, hLr: 20, turn: -22, px: -0.7, py: 0, lidL: 0.1, lidR: 0.1, low: 0.4, bLr: 10, bRr: -10, bLy: -4, bRy: -4, mo: 0.75, mw: 30, mc: 1, ms: 0, teeth: 0 },
		{ x: -D, br: -4, sy: 1.06, sx: 0.95, aLx: -76, aLy: 190, aLs: 0.3, hLr: 0, aRx: 54, aRy: 286, aRs: -1, hRr: -20, turn: -12, px: -0.5, py: 0, lidL: 0.2, lidR: 0.2, low: 0.3, bLr: -8, bRr: 6, bLy: -8, bRy: -10, mo: 0.5, mw: 22, mc: 1 }, { sw: 0, swA: 420 }),
	T(0.3, { sy: 1, sx: 1, br: 2 }, { sy: 1, sx: 1, br: -2 }), T(0.38, { sy: 1.04, sx: 0.97, aRy: 172, br: 5 }, { sy: 0.97, sx: 1.03, aLy: 200 }), T(0.46, { sy: 0.98, sx: 1.02, aRy: 190 }, { sy: 1.04, sx: 0.97, aLy: 176, br: -5 }), T(0.5, { x: D, y: 0, sy: 1, sx: 1, aLx: -52, aLy: 288, aRx: 76, aRy: 182, fLr: 0, fRr: 0 }, { x: -D, y: 0, sy: 1, sx: 1, aLx: -78, aLy: 186, aRx: 54, aRy: 286, fLr: 0, fRr: 0 }, { bF: 1 }),
	/* and round the other way home, B in front this time */
	T(0.54, { sy: 0.9, sx: 1.1 }, { sy: 0.9, sx: 1.1 }), T(0.56, null, null, { swA: 420, sw: 0 }),
	T(0.58, { x: 110, y: -32, sy: 1.06, sx: 0.95, br: -12, fLr: 20, fRr: 20 }, { x: -110, y: -14, sy: 1.06, sx: 0.95, br: 12, fLr: -20, fRr: -20 }, { sw: 0.8 }, "in"),
	T(0.62, { x: 64, y: -46 }, { x: -64, y: -22 }, null, "line"), T(0.66, { x: 14, y: -24, ...out, aRx: 54, aRy: 282 }, { x: -14, y: -10, ...out, aLx: -54, aLy: 286 }, { swA: 600 }, "line"),
	T(0.7, { x: -5, y: 0, br: 5, sy: 0.88, sx: 1.12, fLr: 0, fRr: 0 }, { x: 5, y: 0, br: -4, sy: 0.88, sx: 1.12, fLr: 0, fRr: 0 }, { bF: 0, sw: 0 }, "out"),
	T(0.76, { x: 0, sy: 1.03, sx: 0.97, hL: H.fist, hR: H.thumb, ...faceA, turn: -15 }, { x: 0, sy: 1.03, sx: 0.97, hL: H.open, hR: H.open, ...faceB, turn: 13 }),
]);

clips.hit = mk(0.6, {}, [
	T(0.05, { bx: 8, br: 6, sx: 0.9, sy: 1.1, ...wince, ...out, aRx: 66, aRy: 262, hL: H.splay, hR: H.splay }, null, null, "out"),
	T(0.16, { bx: 17, br: 14, sx: 1.04, sy: 0.96, fLy: 351, fLr: 18, aLy: 200, aRx: 54, aRy: 286 }),
	T(0.09, null, null, pin("bxB", "brB", "byB", "sxB", "syB", "lidLB", "lidRB", "pxB", "pyB", "bLyB", "bRyB", "moB", "mwB", "mcB", "aRxB", "aRyB", "aLxB", "aLyB", "fRyB", "fRrB")),
	T(0.14, null, { bx: 7, sx: 0.92, sy: 1.08, lidL: 0, lidR: 0, px: -0.5, py: 0, bLy: -10, bRy: -12, mo: 0.5, mw: 13, mc: 0 }, null, "out"),
	T(0.25, null, { bx: 18, br: 20, by: 6, sx: 1.03, sy: 0.97, fLy: 349, aRx: 92, aRy: 196, aLx: -74, aLy: 256, hL: H.splay, hR: H.splay }),
	T(0.33, { bx: -8, br: -10, sx: 1, sy: 1, fLy: 360, fLr: 0, lidL: 0.3, lidR: 0.3, low: 0, mo: 0.1, mw: 22, mc: -0.5, teeth: 0, bLr: 22, bRr: -22, bLy: 4, bRy: 4, aLx: -84, aLy: 244, aRx: 52, aRy: 280 }),
	T(0.42, null, { bx: 1, br: 2, by: 10, sx: 1, sy: 1, fLy: 360, lidL: 0.2, lidR: 0.2, mo: 0.2, mw: 16, mc: 0.5, aRx: 84, aRy: 230, aLx: -60, aLy: 284 }),
	T(0.46, { bx: -2, br: -5, hL: H.fist, hR: H.thumb, ...armsA }), T(0.5, null, { hL: H.open, hR: H.open }),
]);

/* Spin: the pair whirls round its own stem like a swing ride: twice round, taking turns in front, faces going round with them. */
clips.hitSpin = mk(1.5, { shake: [{ p: "bxA", t0: 1.38, t1: 1.48, amp: 2.5, hz: 12, decay: 0.6 }] }, [
	T(0.08, { ...shock, ...out, hL: H.splay, hR: H.splay, sy: 0.93, sx: 1.07, br: 0, bx: 0 }), T(0.11, null, { ...shock, ...out, hL: H.splay, hR: H.splay, sy: 0.93, sx: 1.07, br: 0, bx: 0, by: 4 }),
	T(0.12, { x: 0, y: 0, turn: -15, fLr: 0, fRr: 0 }, { x: 0, y: 0, turn: 13, fLr: 0, fRr: 0 }, { bF: 0, sw: 0, swA: 0 }),
	T(0.38, { x: D }, { x: -D }, { bF: 1 }), T(0.56, { x: 0 }, { x: 0 }, { bF: 0 }), T(0.74, { x: D }, { x: -D }, { bF: 1 }), T(0.94, { x: 0 }, { x: 0 }, { bF: 0 }),
	T(0.94, { turn: 705 }, { turn: 733 }, null, "inOut"), T(0.96, { turn: -15 }, { turn: 13 }, null, "hold"),
	T(0.25, { y: -26, sy: 1.05, sx: 0.96, fLr: 24, fRr: 24, aLx: -90, aLy: 210, aRx: 90, aRy: 214 }, { y: -44, sy: 1.05, sx: 0.96, by: 0, fLr: -24, fRr: -24, aLx: -90, aLy: 214, aRx: 90, aRy: 210 }, { sw: 0.85 }, "out"),
	T(0.47, { y: -46 }, { y: -26 }), T(0.65, { y: -28 }, { y: -44 }), T(0.82, { y: -40, fLr: 24, fRr: 24 }, { y: -24, fLr: -24, fRr: -24 }, { sw: 0.85, swA: 800 }, "line"),
	T(0.94, { y: 0, sy: 1.05, sx: 0.96, fLr: 0, fRr: 0 }, { y: 0, sy: 1.05, sx: 0.96, fLr: 0, fRr: 0 }, { sw: 0, swA: 1000 }, "in"), T(0.97, null, null, { swA: 0 }, "hold"),
	T(1.0, { sy: 0.86, sx: 1.14 }, { sy: 0.86, sx: 1.14, by: 6 }, null, "out"),
	T(0.66, { dizzy: 0, spin: 0 }, { dizzy: 0, spin: 0 }), T(0.76, { dizzy: 1 }, { dizzy: 1 }), T(1.34, { dizzy: 1 }, { dizzy: 1 }), T(1.42, { dizzy: 0, spin: -800 }, { dizzy: 0, spin: 800 }, null, "line"), T(1.44, { spin: 0 }, { spin: 0 }, null, "hold"),
	T(0.94, { stars: 0, starP: 0, mo: 0.25, mw: 22, mc: -0.2, ms: 1, bLr: -14, bRr: 14 }, { stars: 0, starP: 0, mo: 0.3, mw: 16, mc: 0.6, bLr: -12, bRr: 12 }), T(1.04, { stars: 1 }, { stars: 1 }), T(1.3, { stars: 1 }, { stars: 1 }), T(1.42, { stars: 0, starP: 400 }, { stars: 0, starP: -400 }, null, "line"), T(1.44, { starP: 0 }, { starP: 0 }, null, "hold"),
	T(1.1, { sy: 1.02, sx: 0.98, bx: -13, br: -10, aLx: -84, aLy: 262, aRx: 70, aRy: 204 }, { sy: 1.02, sx: 0.98, bx: 13, br: 11, by: 6, aLx: -70, aLy: 204, aRx: 84, aRy: 262 }),
	T(1.23, { bx: 15, br: 11, sy: 1, sx: 1, aLx: -70, aLy: 206, aRx: 62, aRy: 268 }, { bx: -13, br: -9, sy: 1, sx: 1, aLx: -62, aLy: 268, aRx: 72, aRy: 206 }), T(1.27, { sx: 0.93 }, { sx: 0.93 }),
	T(1.37, { bx: -4, br: -7, sx: 1, mo: 0, ...armsA, hL: H.fist, hR: H.thumb }, { bx: 6, br: 8, by: 10, sx: 1, mo: 0, ...armsB, hL: H.open, hR: H.open }),
]);

/* Blink: the dreamer drops off first and leans on A, who fights it, then nods too. A starts awake and the stem yanks B up after. */
clips.hitBlink = mk(1.5, {}, [
	T(0.25, null, { lidL: 0.75, lidR: 0.78, br: 9, by: 11, bLr: -16, bRr: 14, px: 0.2, py: 0.2, aRx: 76, aRy: 250 }), T(0.45, null, { mo: 0.9, mw: 15, mc: 0, lidL: 0.95, lidR: 0.95, sy: 1.04, sx: 0.97, aRx: 70, aRy: 232, by: 8 }), T(0.62, null, { mo: 0.9, sy: 1.04, br: 9 }),
	T(0.86, null, { mo: 0, mw: 16, mc: 0.6, lidL: 1, lidR: 1, br: -14, bx: -9, by: 14, sy: 0.95, sx: 1.05, ...down, turn: 0 }, null, "inOut"),
	T(0.3, { lidL: 0.55, lidR: 0.55, bLr: -6, bRr: 6, bLy: 0, bRy: 1, aLx: -84, aLy: 262, hLr: 24, mc: 0.1, ms: 0, br: -3 }), T(0.42, { lidL: 0.2, lidR: 0.2, turn: -32, bLy: -4, bRy: -3 }), T(0.5, { turn: 2 }), T(0.58, { turn: -22 }), T(0.64, { turn: -15, lidL: 0.6, lidR: 0.6 }),
	T(0.82, { mo: 0.85, mw: 20, mc: 0, lidL: 0.95, lidR: 0.95, sy: 1.04, sx: 0.97, by: -2, aLx: -80, aLy: 250, bLy: -5, bRy: -4 }), T(0.92, { mo: 0.85, hL: H.open }),
	T(1.02, { mo: 0, mw: 22, mc: 0.3, lidL: 1, lidR: 1, br: -11, bx: -5, by: 8, sy: 0.94, sx: 1.05, ...down, bLr: -10, bRr: 10 }, null, null, "inOut"),
	T(0.76, null, { zzz: 0, zt: 0 }), T(0.88, null, { zzz: 1 }), T(1.1, null, { zzz: 1, zt: 1 }, null, "line"), T(1.13, null, { zzz: 0 }), T(1.2, null, { zt: 0 }, null, "hold"),
	T(0.94, { zzz: 0, zt: 0 }), T(1.02, { zzz: 1 }), T(1.1, { zzz: 1, zt: 0.6 }, null, null, "line"), T(1.13, { zzz: 0 }), T(1.2, { zt: 0 }, null, null, "hold"),
	T(1.08, { br: -13, by: 10, y: 0, ...pin("pr", "px", "py", "low", "fLr", "fRr") }, { br: -16, by: 16, y: 0, ...pin("pr", "px", "py", "bLy", "bRy", "bLr", "bRr", "mw", "mc", "fLr", "fRr", "aLx", "aLy", "aRx", "aRy", "aLs", "aRs", "hLr", "hRr", "lidL", "lidR", "bx", "sy", "sx", "turn") }, null, "in"),
	T(1.14, { y: -15, br: -1, bx: 0, by: 0, sy: 1.1, sx: 0.92, ...shock, ...out, aLy: 204, aRy: 204, hL: H.splay, hR: H.splay, fLr: 18, fRr: 18 }, null, null, "out"),
	T(1.2, null, { y: -19, br: 6, bx: 4, by: 0, sy: 1.1, sx: 0.92, ...shock, ...out, aLy: 204, aRy: 204, hL: H.splay, hR: H.splay, fLr: -18, fRr: -18, turn: 6 }, null, "out"),
	T(1.23, { y: 0, sy: 0.93, sx: 1.07, fLr: 0, fRr: 0 }, null, null, "in"), T(1.29, null, { y: 0, sy: 0.93, sx: 1.07, by: 8, fLr: 0, fRr: 0 }, null, "in"),
	T(1.34, { sy: 1, sx: 1, br: -5, bx: -2, ...faceA, lidL: 0, lidR: 0, mc: 0, ...armsA }), T(1.4, { hL: H.fist, hR: H.thumb }, { sy: 1, sx: 1, br: 7, bx: 5, by: 10, ...faceB, lidL: 0.1, lidR: 0.1, ...armsB, turn: 13 }), T(1.44, null, { hL: H.open, hR: H.open }),
]);

/* Swap: they trade places with a pop, stems crossed, and cannot work out what is wrong. */
clips.hitSwap = mk(1.4, {}, [
	/* a pop, and they are in each other's colours and shoes: A is appalled, B is thrilled */
	T(0.08, { sy: 0.88, sx: 1.12, ...wince, br: 0, bx: 0, turn: -6 }), T(0.1, null, { sy: 0.88, sx: 1.12, ...wince, br: 0, bx: 0, by: 12, turn: 6 }),
	T(0.12, { hL: H.splay, hR: H.splay }, { hL: H.splay, hR: H.splay }),
	T(0.17, { y: -30, sy: 1.1, sx: 0.92, fLr: 20, fRr: -20, ...out, aRx: 52, aRy: 236 }, null, null, "out"), T(0.19, null, { y: -36, sy: 1.1, sx: 0.92, by: 0, fLr: 20, fRr: -20, ...out, aLx: -52, aLy: 236 }, null, "out"),
	...M(0.13, 0.2, null, null, { cs: 1, sparks: 1 }, "line"), T(0.3, null, null, { sparks: 0 }),
	T(0.25, { y: 0, sy: 0.86, sx: 1.14, fLr: 0, fRr: 0 }, null, null, "in"), T(0.27, null, { y: 0, sy: 0.86, sx: 1.14, by: 12, fLr: 0, fRr: -12 }, null, "in"),
	T(0.34, { sy: 1.05, sx: 0.96, ...shock, turn: -4, py: 0.9 }, { sy: 1.05, sx: 0.96, by: 8, ...shock, bLy: -10, bRy: -12, turn: 4, py: 0.9 }), T(0.4, { sy: 1, sx: 1 }, { sy: 1, sx: 1 }),
	...M(0.36, 0.46, { q: 1 }, null, null, "backOut"),
	...M(0.4, 0.52, { fLy: 332, fLx: -42, fLr: -28, br: 6, bx: 4, aLx: -64, aLy: 214, aLs: 0.4, hLr: 0, aRx: 48, aRy: 216, aRs: -0.4, hRr: 0, px: -0.5, py: 0.95, mo: 0.75, mw: 22, mc: -0.7, teeth: 1, bLr: -16, bRr: 16, bLy: -9, bRy: -10 }, null, null, "backOut"),
	...M(0.48, 0.6, null, { fRy: 334, fRx: 40, fRr: 24, br: -6, bx: -4, aLx: -50, aLy: 236, aLs: 0.4, hLr: 0, aRx: 78, aRy: 206, aRs: -0.4, hRr: 0, lidL: 0, lidR: 0, px: 0.5, py: 0.9, pr: 0.56, mo: 0.45, mw: 24, mc: 1, bLy: -11, bRy: -13 }, null, "backOut"),
	T(0.6, { fLr: -28 }), T(0.66, { fLr: 6, fLy: 326 }), T(0.72, { fLr: -28, fLy: 334 }), T(0.78, { fLr: 6, fLy: 326 }), T(0.84, { fLr: -20, fLy: 334 }),
	T(0.64, null, { fRr: 24 }), T(0.72, null, { fRr: -8 }), T(0.8, null, { fRr: 24 }), T(0.86, null, { fRr: 0 }),
	T(0.92, { y: 0, sy: 1, sx: 1, q: 1, fLy: 360, fLx: -30, fLr: 0, br: 0, bx: 0, ...pin(...Object.keys(wince)) }, { y: 0, sy: 1, sx: 1, fRy: 360, fRx: 26, fRr: -12, br: 0, bx: 0, ...pin(...Object.keys(wince)) }),
	T(0.98, { sy: 0.88, sx: 1.12, ...wince, q: 0, ...down }, { sy: 0.88, sx: 1.12, by: 12, ...wince, ...down }),
	T(1.03, { y: -28, sy: 1.1, sx: 0.92, fLr: 20, fRr: -20, ...out, aRx: 52, aRy: 236 }, { y: -24, sy: 1.1, sx: 0.92, by: 0, fLr: 20, fRr: -20, ...out, aLx: -52, aLy: 236 }, null, "out"),
	...M(0.98, 1.05, null, null, { cs: 0, sparks: 1 }, "line"), T(1.14, null, null, { sparks: 0 }),
	T(1.1, { y: 0, sy: 0.86, sx: 1.14, fLr: 0, fRr: 0 }, { y: 0, sy: 0.86, sx: 1.14, by: 12, fLr: 0, fRr: -12 }, null, "in"),
	T(1.18, { sy: 1.04, sx: 0.97, ...faceA, px: -0.4, py: 0.9, lidL: 0, lidR: 0, bLy: -3, bRy: -2, mc: 0, turn: -15, br: -5, bx: -2 }, { sy: 1.04, sx: 0.97, by: 10, ...faceB, px: 0.3, py: 0.9, mc: -0.3, turn: 13, br: 7, bx: 5 }),
	T(1.24, { sy: 1, sx: 1, ...armsA }, { sy: 1, sx: 1, ...armsB }), T(1.26, { hL: H.fist, hR: H.thumb }, { hL: H.open, hR: H.open }),
	T(1.3, { lidL: 1, lidR: 1 }), T(1.36, { ...faceA }, { ...faceB }),
]);

/* Spotlight: A squints into it under a hand. B turns right round and ducks, then peeks over a shoulder. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bxA", t0: 0.2, t1: 0.7, amp: 1.1, hz: 9 }, { p: "byB", t0: 0.2, t1: 0.9, amp: 1.2, hz: 10 }] }, [
	/* A slaps one hand over the eyes and gropes with the other; B hides behind both hands, then peeks through the fingers */
	T(0.04, { hL: H.flat, hR: H.splay, hab: 3 }), T(0.06, null, { hL: H.flat, hR: H.flat, hab: 2 }),
	T(0.1, { ...wince, lidL: 0.8, lidR: 0.8, br: -4, bx: -4, sy: 0.94, sx: 1.06, turn: -4, aLx: -25, aLy: 240, aLs: -0.8, hLr: 0, aRx: 78, aRy: 246, aRs: -0.4, hRr: 0 }, null, null, "out"),
	T(0.13, null, { ...wince, lidL: 0.8, lidR: 0.8, turn: 0, by: 18, br: 5, bx: 5, sy: 0.92, sx: 1.08, aLx: -48, aLy: 250, aLs: -0.8, hLr: 0, aRx: 48, aRy: 246, aRs: 0.8, hRr: 0 }, null, "out"),
	T(0.2, { sy: 1, sx: 1 }, { sy: 0.95, sx: 1.05 }),
	/* second beat */
	T(0.34, { aRx: 84, aRy: 236 }), T(0.46, { aRx: 68, aRy: 262, hRr: 12 }), T(0.58, { aRx: 88, aRy: 226, hRr: -14 }), T(0.7, { aRx: 70, aRy: 256, hRr: 0, aRs: -0.4 }),
	T(0.6, null, { hL: H.flat, hR: H.flat, aLx: -48, aLy: 250, aLs: -0.8, hLr: 0, aRx: 48, aRy: 246, aRs: 0.8, hRr: 0 }), T(0.66, null, { hL: H.splay, hR: H.splay }),
	T(0.74, null, { aLy: 228, aRy: 222, hLr: -8, hRr: 8, lidL: 0.25, lidR: 0.25, low: 0.2, pr: 0.36, px: 0, py: -0.3, mo: 0.2, mw: 13, mc: 0, teeth: 0, bLy: -8, bRy: -9, bLr: -8, bRr: 8 }, null, "out"), T(0.96, null, { aLx: -50, aRx: 50, aLy: 228, lidL: 0.25, lidR: 0.25 }),
	T(0.74, { aLx: -25, aLy: 240, hLr: 0, aLs: -0.8 }), T(0.84, { aLx: -50, aLy: 212, hLr: 62, lidL: 0.8, lidR: 0.35, low: 0.3, px: -0.6, py: -0.3, pr: 0.36 }, null, null, "out"), T(0.98, { aLx: -50, aLy: 212, lidR: 0.35 }), T(1.04, { aLx: -25, aLy: 240, hLr: 0, lidR: 1 }, null, null, "in"),
	T(1.02, null, { hL: H.flat, hR: H.flat }), T(1.06, null, { aLy: 250, aRy: 246, hLr: 0, hRr: 0, lidL: 0.8, lidR: 0.8 }, null, "in"),
	T(1.16, { aLx: -25, aLy: 240, hLr: 0, aLs: -0.8, aRs: -0.4, hRr: 0 }, { aLx: -48, aLy: 250, aLs: -0.8, aRx: 48, aRy: 246, aRs: 0.8 }),
	T(1.22, { hL: H.fist, hR: H.thumb, hab: 0 }), T(1.26, null, { hL: H.open, hR: H.open, hab: 0 }),
	T(1.28, { ...armsA, br: -5, bx: -2, turn: -15, lidL: 0.5, lidR: 0.5, low: 0.2, mo: 0, mc: -0.2, teeth: 0, pr: 0.52 }),
	T(1.32, null, { turn: 13, by: 10, br: 7, bx: 5, sy: 1, sx: 1, ...armsB, lidL: 0.5, lidR: 0.5, low: 0, pr: 0.52 }, null, "inOut"),
	T(1.34, { lidL: 1, lidR: 1 }), T(1.4, { lidL: 0.3, lidR: 0.3 }), T(1.44, { lidL: 1, lidR: 1 }), T(1.48, { ...faceA }), T(1.47, null, faceB),
]);

/* Jitter: it runs up A, along the stem and down B, so they flash in turn. */
clips.hitJitter = mk(1.3, { shake: [{ p: "xA", t0: 0.06, t1: 0.8, amp: 5, hz: 15, phase: 1.57 }, { p: "xB", t0: 0.12, t1: 0.8, amp: 5, hz: 15, phase: 4.7 }, { p: "aLyA", t0: 0.06, t1: 0.8, amp: 5, hz: 15 }, { p: "aRyA", t0: 0.06, t1: 0.8, amp: 5, hz: 15, phase: 3 }, { p: "aLyB", t0: 0.12, t1: 0.8, amp: 5, hz: 15, phase: 1 }, { p: "aRyB", t0: 0.12, t1: 0.8, amp: 5, hz: 15, phase: 4 },
	{ p: "jx", t0: 0.06, t1: 0.8, amp: 7, hz: 15 }, { p: "jy", t0: 0.06, t1: 0.8, amp: 4, hz: 11 }, { p: "xA", t0: 0.98, t1: 1.12, amp: 2, hz: 15, decay: 0.5 }, { p: "xB", t0: 1.02, t1: 1.16, amp: 2, hz: 15, decay: 0.5 }] }, [
	/* see-saw on the stem: A is fried tall while B ducks, then the current runs along the stem and it is B's turn */
	T(0.07, { ...zStar }, { ...zDuck, by: 16 }, { sparks: 1, sparkP: 0 }, "out"), T(0.07, { hL: H.splay, hR: H.splay }, { hL: H.fist, hR: H.fist }),
	T(0.36, { ...zStar }, { ...zDuck, by: 16 }),
	T(0.44, { ...zDuck, by: 6, cross: 0.5, lidL: 0.3, lidR: 0.3, mo: 0.3, mw: 16, teeth: 0 }, null, null, "in"), T(0.42, { hL: H.fist, hR: H.fist }),
	T(0.5, null, { ...zStar, fLr: 12, fRr: -24 }, null, "out"), T(0.47, null, { hL: H.splay, hR: H.splay }),
	T(0.78, { ...zDuck, by: 6, cross: 0.5, lidL: 0.3, lidR: 0.3, mo: 0.3, mw: 16, teeth: 0 }, { ...zStar, fLr: 12, fRr: -24 }, { sparks: 1, sparkP: 260 }, "line"),
	...flashes("zapA", [[0.08, 0.38]]), ...flashes("zapB", [[0.5, 0.76]]),
	T(0.86, null, null, { sparks: 0 }), T(0.9, null, null, { sparkP: 0 }, "hold"),
	T(0.96, { y: 0, sy: 0.92, sx: 1.08, br: 8, bx: 6, by: 4, ...down, hL: H.open, hR: H.open, fLr: 0, fRr: 0, lidL: 0.62, lidR: 0.62, pr: 0.5, cross: 0.35, mo: 0.18, mw: 18, mc: -0.4, teeth: 0, bLr: -14, bRr: 14, bLy: 1, bRy: 1 }, null, null, "in"),
	T(1.0, null, { y: 0, sy: 0.92, sx: 1.08, br: -8, bx: -6, by: 12, ...down, hL: H.open, hR: H.open, fLr: 0, fRr: 0, lidL: 0.7, lidR: 0.7, pr: 0.5, cross: 0.35, mo: 0.18, mw: 14, mc: 0.3, teeth: 0, bLr: -14, bRr: 14, bLy: -2, bRy: -2 }, null, "in"),
	T(1.14, { sy: 0.92, sx: 1.08, br: 8, bx: 6, by: 4, ...down, cross: 0.35, lidL: 0.62, lidR: 0.62, turn: 0 }, { sy: 0.92, sx: 1.08, br: -8, bx: -6, by: 12, ...down, cross: 0.35, lidL: 0.7, lidR: 0.7, turn: 0 }), T(1.22, { hL: H.fist, hR: H.thumb }),
]);

/* The last hit: both bolt, in opposite directions. The stem runs out, holds, and twangs them back into each other. They end sat in a heap: A sulking, B delighted. */
const scramble = (S, t0, t1, lift = 12) => { const rows = []; let i = 0; for (let t = t0; t < t1 - 1e-6; t += 0.05, i++) rows.push([+t.toFixed(3), suf({ fLy: i % 2 ? 360 : 360 - lift, fRy: i % 2 ? 360 - lift : 360, fLr: (i % 2 ? 0 : 22) * (S === "A" ? 1 : -1), fRr: (i % 2 ? 22 : 0) * (S === "A" ? 1 : -1) }, S)]); rows.push([t1, suf({ fLy: 360, fRy: 360, fLr: 0, fRr: 0 }, S)]); return rows; };
clips.defeat = mk(1.8, { hold: true, shake: [{ p: "jy", t0: 0.44, t1: 0.64, amp: 3, hz: 15 }, { p: "brA", t0: 0.46, t1: 0.64, amp: 1.5, hz: 15 }, { p: "brB", t0: 0.46, t1: 0.64, amp: 1.5, hz: 15, phase: 3 }, { p: "aLyA", t0: 0.16, t1: 0.46, amp: 14, hz: 6 }, { p: "aRyB", t0: 0.2, t1: 0.5, amp: 14, hz: 6 }] }, [
	T(0.06, { ...shock, sy: 1.1, sx: 0.92, br: 4, bx: 3, ...out, hL: H.splay, hR: H.splay }, null, null, "out"), T(0.06, null, pin("sy", "sx", "by", "br", "bx", "lidL", "lidR", "pr", "px", "py", "bLy", "bRy", "bLr", "bRr", "mo", "mw", "mc", "ms", "aLx", "aLy", "aRx", "aRy", "aLs", "aRs", "hLr", "hRr", "turn")),
	T(0.12, null, { ...shock, sy: 1.1, sx: 0.92, by: 2, br: -2, bx: -2, ...out, hL: H.splay, hR: H.splay }, null, "out"),
	T(0.14, { x: 0, turn: -15, sy: 1.1, br: 4 }), T(0.2, { turn: -44, sy: 1, sx: 1, br: -7, bx: -3, px: -0.8, mo: 0.8, mw: 22, aLx: -80, aLy: 230, aRx: 74, aRy: 246, aRs: -0.3 }), T(0.46, { x: -20, br: -8, bx: -4 }, null, null, "out"),
	T(0.18, null, { x: 0, turn: 6, sy: 1.1, br: -2 }), T(0.24, null, { turn: 46, sy: 1, sx: 1, br: 7, bx: 3, by: 4, px: 0.8, mo: 0.8, mw: 18, aRx: 80, aRy: 230, aLx: -74, aLy: 246, aLs: 0.3 }), T(0.5, null, { x: 20, br: 8, bx: 4 }, null, "out"),
	...scramble("A", 0.16, 0.62), ...scramble("B", 0.2, 0.62),
	/* held by the head: feet still running, going nowhere */
	T(0.54, { x: -21, br: -10, bx: -5, ...wince, lidL: 0.9, lidR: 0.9, mo: 0.5, mw: 26, mc: -0.3 }, { x: 21, br: 10, bx: 5, ...wince, lidL: 0.9, lidR: 0.9, mo: 0.5, mw: 20, mc: -0.3 }), T(0.64, { x: -16, br: -12, bx: -6, y: 0, by: 0, sy: 1, sx: 1 }, { x: 16, br: 12, bx: 6, y: 0, by: 4, sy: 1, sx: 1 }),
	/* twang */
	T(0.67, { x: -8, y: -16, br: 18, bx: 6, sx: 1.12, sy: 0.9, ...shock, ...out, turn: -15 }, { x: 8, y: -16, br: -18, bx: -6, sx: 1.12, sy: 0.9, ...shock, ...out, turn: 13 }, null, "in"),
	T(0.71, { x: 24, y: -20, br: 10, sx: 0.8, sy: 1.2, ...wince }, { x: -24, y: -20, br: -10, sx: 0.8, sy: 1.2, ...wince }, null, "line"), T(0.76, { x: 28, y: -22, br: 6, sx: 0.74, sy: 1.26 }, { x: -28, y: -22, br: -6, sx: 0.74, sy: 1.26 }, null, "out"),
	T(0.83, { x: -8, y: -30, br: -8, bx: 0, sx: 1.04, sy: 0.97, fLx: -30, fRx: 20, fLr: 0, fRr: 0, kL: 1, kR: -1 }, { x: 8, y: -34, br: 8, bx: 0, sx: 1.04, sy: 0.97, fLx: -16, fRx: 26, fLr: 0, fRr: -12, kL: 1, kR: -1 }, null, "out"),
	T(0.93, { x: -12, y: 0, by: 36, sy: 0.76, sx: 1.22, br: 0, fLx: -78, fRx: -50, fLy: 352, fRy: 354, fLr: 52, fRr: 44, kL: -0.6, kR: -0.6, ...down, aLx: -66, aRx: 56, hL: H.open, hR: H.open, dizzy: 0, stars: 0, starP: 0, spin: 0 },
		{ x: 12, y: 0, by: 36, sy: 0.76, sx: 1.22, br: 0, fLx: 50, fRx: 78, fLy: 354, fRy: 352, fLr: -44, fRr: -52, kL: 0.6, kR: 0.6, ...down, aLx: -56, aRx: 66, hL: H.open, hR: H.open, dizzy: 0, stars: 0, starP: 0, spin: 0 }, null, "in"),
	T(1.02, { by: 28, sy: 1.04, sx: 0.97, y: -6 }, { by: 28, sy: 1.04, sx: 0.97, y: -8 }, null, "out"), T(1.1, { by: 36, sy: 0.9, sx: 1.08, y: 0 }, { by: 36, sy: 0.9, sx: 1.08, y: 0 }, null, "in"),
	T(1.2, { sy: 0.96, sx: 1.03, br: 7, bx: 4, dizzy: 1, stars: 1, lidL: 0, lidR: 0, low: 0, mo: 0.25, mw: 22, mc: -0.3, ms: 1, bLr: -14, bRr: 14, bLy: -3, bRy: -3 }, { sy: 0.96, sx: 1.03, br: -7, bx: -4, dizzy: 1, stars: 1, lidL: 0, lidR: 0, low: 0, mo: 0.3, mw: 16, mc: 0.7, bLr: -12, bRr: 12, bLy: -6, bRy: -7 }),
	T(1.5, { dizzy: 1, stars: 1 }, { dizzy: 1, stars: 1 }), T(1.58, { dizzy: 0, stars: 0, spin: -500, starP: 300 }, { dizzy: 0, stars: 0, spin: 500, starP: -300 }, null, "line"),
	T(1.5, null, null, pin("turnA", "pxA", "pyA", "bLrA", "bRrA", "bLyA", "bRyA", "moA", "mwA", "mcA", "msA", "aLxA", "aLyA", "aRxA", "aRyA", "aRsA", "hLrA", "hRrA", "lidLA", "lidRA", "turnB", "pxB", "pyB", "bLrB", "bRrB", "bLyB", "bRyB", "moB", "mwB", "mcB", "lowB", "lidLB", "lidRB", "aRxB", "aRyB", "aRsB", "hRrB", "aLxB", "aLyB")),
	T(1.56, { hL: H.fist, hR: H.fist }, { hR: H.thumb }),
	T(1.66, { turn: 22, px: 0.8, py: 0, lidL: 0.3, lidR: 0.3, bLr: 26, bRr: -24, bLy: 6, bRy: 6, mo: 0, mw: 17, mc: -1, ms: 0, aLx: -58, aLy: 290, aRx: 44, aRy: 286, aRs: -1, hLr: 30, hRr: -30 },
		{ turn: -8, px: -0.3, py: 0, lidL: 0.55, lidR: 0.55, low: 0.55, bLr: -10, bRr: 8, bLy: -8, bRy: -9, mo: 0.35, mw: 24, mc: 1, aRx: 82, aRy: 222, aRs: -0.5, hRr: -70, aLx: -52, aLy: 296 }, null, "backOut"),
	T(1.8, { br: 8, bx: 5 }, { br: -8, bx: -5, aRy: 218 }),
]);

/* Joy on a see-saw: when one is up the other is down, with a slap of the inner hands as they pass. */
const cA = { y: 0, sy: 0.86, sx: 1.14, br: 0, bx: 0, by: 0, turn: -10, aLx: -66, aLy: 290, aRx: 60, aRy: 290, aLs: 1, aRs: -1, hLr: 0, hRr: 0, hL: H.fist, hR: H.fist, fLr: 0, fRr: 0, lidL: 0.05, lidR: 0.05, low: 0.15, px: -0.3, py: 0, bLr: 8, bRr: -8, bLy: -4, bRy: -4, mo: 0.45, mw: 30, mc: 1, ms: 0, teeth: 1 };
const sB = { y: 0, sy: 1, sx: 1, br: 3, bx: 2, by: 4, turn: 4, aLx: -70, aLy: 244, aRx: 78, aRy: 214, aLs: 0.6, aRs: -0.6, hLr: 0, hRr: -20, hL: H.open, hR: H.open, fLr: 0, fRr: 0, lidL: 0.1, lidR: 0.1, low: 0.3, px: 0, py: -0.3, bLr: -8, bRr: 6, bLy: -8, bRy: -9, mo: 0.4, mw: 22, mc: 1, ms: 0, teeth: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	T(0, cA, sB, { grip: 0, gy: -40, gx: 0 }),
	T(0.1, { sy: 1.15, sx: 0.89, y: -10, aLy: 230, aRy: 230 }, null, null, "in"),
	T(0.32, { y: -58, sy: 1.02, sx: 0.98, ...up, aLy: 172, aRy: 168, hL: H.splay, hR: H.splay, fLr: 26, fRr: 20, low: 0.5, lidL: 0.5, lidR: 0.5, mo: 0.9, teeth: 0, br: -4 }, null, null, "out"),
	T(0.54, { y: 0, sy: 1.08, sx: 0.93, fLr: 0, fRr: 0, br: 0 }, null, null, "in"), T(0.61, { sy: 0.84, sx: 1.17, aLy: 230, aRy: 236 }, null, null, "out"),
	T(0.76, { sy: 1.04, sx: 0.97, aLx: -60, aLy: 184, hL: H.fist, aRx: 56, aRy: 286, hR: H.fist, low: 0.25, lidL: 0.05, lidR: 0.05, mo: 0.6, teeth: 1, br: -5 }), T(0.9, { aLy: 220, sy: 0.98, sx: 1.02 }), T(1.02, { aLy: 180, sy: 1.02, sx: 0.98 }, null, null, "out"),
	T(1.2, cA),
	T(0.3, null, { sy: 0.97, sx: 1.03, by: 8, aLy: 262, aRy: 240 }), T(0.42, null, { sy: 0.85, sx: 1.15, by: 12, aLx: -64, aLy: 290, aRx: 64, aRy: 290, hL: H.fist, hR: H.fist, mo: 0.45, teeth: 1 }),
	T(0.5, null, { sy: 1.15, sx: 0.89, y: -10, by: 0, aLy: 230, aRy: 230 }, null, "in"),
	T(0.72, null, { y: -64, sy: 1.02, sx: 0.98, ...up, aLy: 168, aRy: 172, hL: H.splay, hR: H.splay, fLr: -20, fRr: -28, low: 0.5, lidL: 0.5, lidR: 0.5, mo: 0.9, mw: 24, teeth: 0, br: 6, turn: 10 }, null, "out"),
	T(0.94, null, { y: 0, sy: 1.08, sx: 0.93, by: 4, fLr: 0, fRr: 0, br: 3 }, null, "in"), T(1.01, null, { sy: 0.85, sx: 1.16, by: 8, aLy: 236, aRy: 230 }, null, "out"),
	T(1.12, null, { sy: 1.03, sx: 0.98 }), T(1.2, null, sB),
	T(0.44, null, null, { grip: 0, gy: -40 }), T(0.52, null, null, { grip: 1, gy: -34 }, "in"), T(0.56, null, null, { grip: 1 }), T(0.66, null, null, { grip: 0 }, "out"),
]);

/* A lays down the law, pointing. B joins in late with the last word, nodding. A rolls an eye at it. */
clips.talk = mk(1.0, { loop: true }, [
	T(0, { mo: 0, mw: 26, mc: 0.5, br: -5, bx: -2, aLx: -70, aLy: 236, hLr: -6, bLy: 2, bRy: 3, px: -0.5, py: 0.05, turn: -15 }, { mo: 0, mw: 20, mc: 0.9, by: 10, br: 7, turn: 13, py: -0.75, px: 0.45, lidL: 0.06, lidR: 0.06, aRx: 62, aRy: 224 }),
	T(0.07, { mo: 0.6, mw: 22 }), T(0.17, { mo: 0.12, mw: 26 }), T(0.26, { mo: 0.7, mw: 20 }), T(0.36, { mo: 0.1, mw: 26 }), T(0.46, { mo: 0.55, mw: 22 }), T(0.56, { mo: 0, mw: 26 }),
	T(0.24, { aLx: -76, aLy: 214, hLr: -22, br: -9, bx: -5, bLy: -2, bRy: 6 }, null, null, "backOut"), T(0.36, { aLx: -84, aLy: 240, hLr: 6, br: -3 }, null, null, "in"), T(0.48, { aLx: -76, aLy: 218, hLr: -18, br: -8 }, null, null, "backOut"), T(0.62, { aLx: -70, aLy: 236, hLr: -6, br: -5, bx: -2, bLy: 2, bRy: 3 }),
	T(0.5, null, { mo: 0, turn: 13, by: 10, py: -0.75, px: 0.45, lidL: 0.06, lidR: 0.06 }), T(0.6, null, { turn: -4, px: -0.2, py: 0, lidL: 0.15, lidR: 0.15, mo: 0.5, mw: 15, by: 6 }, null, "out"), T(0.68, null, { mo: 0.1, by: 14 }), T(0.76, null, { mo: 0.55, mw: 15, by: 7 }), T(0.84, null, { mo: 0, mw: 20, by: 13 }), T(0.94, null, { turn: 13, by: 10, py: -0.75, px: 0.45, lidL: 0.06, lidR: 0.06 }),
	T(0.62, { px: -0.5, py: 0.05, lidL: 0.2, lidR: 0.2 }), T(0.7, { px: 0.8, py: -0.5, lidL: 0.3, lidR: 0.3, mc: -0.3 }, null, null, "out"), T(0.86, { px: 0.8, py: -0.5 }), T(0.94, { px: -0.5, py: 0.05, lidL: 0.2, lidR: 0.2, mc: 0.5 }),
]);

export default { id: "twins", name: "The twins", color: C.yellow, view: [400, 400], rest, draw, clips };
