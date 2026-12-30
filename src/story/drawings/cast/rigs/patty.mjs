/* Patty, boss of Burger heights. A tall stacked burger (symbol 37): a cheerful bragger who always piles on one more layer. Power: Crowd.
   One idea: a stack of loose layers on one toothpick. They slide (bend, wob, mess), stretch like rubber (gap: always touching), spring apart only in defeat (split) and the bun wobbles like jelly (dome).
   The burger is round: turn moves the face, seeds, frill, cheese corners and clothes round it, the outline stays.
   The arms always come out from under the lettuce, so they never have to change from behind to in front. Hand angles are absolute (in the body's space).
   Loose parts: flag, lettuce frill, the bun's jelly, the layers themselves, the cape. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const BUN = C.orange, BUN_D = "#e39200", BUN_L = "#ffd05c", LID = "#e89800", LEAF = C.green, LEAF_D = "#005f58", LEAF_L = "#1fa597", TOM = C.red, TOM_D = "#d2501f", TOM_L = "#ff9a70";
const MEAT = C.brown, MEAT_D = "#8a4300", MEAT_L = "#cf7a1c", CHE = C.yellow, CHE_D = "#e9bb14", CHE_L = "#fff3a8", WOOD = "#f0cf98";
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;

export const rest = {
	x: 0, y: 0, r: 0,
	bx: 0, by: 0, br: -2, sx: 1, sy: 1, bend: -4, wob: 0, gap: 0, gapS: 0, split: 0, mess: 0, tilt: -2, dome: 0, turn: -13, trade: 0,
	aLx: 58, aLy: 200, aLs: -1, hL: H.thumb, hLr: -84,        // near hand: a thumb at himself
	aRx: 322, aRy: 258, aRs: -1, hR: H.fist, hRr: 165,        // far hand: on the hip
	fLx: 156, fLy: 360, fLr: 0, fRx: 244, fRy: 360, fRr: 0, kL: 1, kR: -1,
	eLy: 0, eRy: 0, lidL: 0.16, lidR: 0.16, low: 0, px: -0.5, py: 0, cross: 0, pr: 0.5,
	bLy: 0, bLr: 6, bRy: -7, bRr: -4, mw: 54, mo: 0.42, mc: 1, ms: -0.6, teeth: 1, my: 0, blush: 0.55,
	flag: 0, flagW: 0, flagY: 0, flagR: 0, frill: 0, cape: 0, capeUp: 0,
	hold: 0, exs: 0, exx: 20, exy: 90, exr: 0, exf: 0.4, exd: 0,   // the extra slice: hold 1 = on the hand; exs size, exr turn, exf how flat it is seen, exd droop of its corners
	tox: 100, toy: 236, tos: 0, mex: 100, mey: 256, mes: 0, pile: 0,   // the tomato and patty he piles on it; pile squashes the heap
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0, sw: 0, swA: 200,
	outfit: 0,                                                // 0 himself, 1 diner waiter, 2 superhero
};

/* the stack, bottom to top: centre height, sideways and turn offsets of a messy pile */
const LAY = { base: [288, 0, 0, 0], meat: [256, 1, 13, 3], cheese: [242, 2, -11, -3], tom: [234, 3, 12, -4], leaf: [217, 4, -10, 3], bun: [210, 5, 9, 5] };
export function stack(p) {
	/* e: the filling stretches as one piece of rubber, so no background ever shows between two layers. Only split opens them. */
	const split = Math.max(0, p.split), e = Math.max(-6, p.gap + p.gapS) * 0.024, loose = 0.22 + 0.78 * Math.min(1, split / 8), f = {};
	const TILT = { base: 0, meat: 0.2, cheese: 0.36, tom: 0.52, leaf: 0.76, bun: 1 };
	for (const k in LAY) {
		const [yc, i, mx, mr] = LAY[k], h = (300 - yc) / 90, tr = k === "meat" ? -17 * p.trade : k === "tom" ? 25 * p.trade : 0;
		const slip = (k === "meat" ? -1 : k === "tom" ? 1 : 0) * 62 * Math.sin(Math.PI * K.clamp(p.trade));
		const dx = p.bend * h * h * 0.8 + p.wob * Math.sin(h * Math.PI * 1.7) + p.mess * mx + slip, dy = -split * i + tr - (300 - yc) * e;
		const deg = (p.bend * h * 1.6 + p.wob * 5.3 * Math.cos(h * Math.PI * 1.7) * loose) * (i ? 1 : 0) / 90 * 57 * 0.42 + p.mess * mr * loose + p.tilt * TILT[k], c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
		const up = k === "bun" ? 1 + p.dome : 1 + e, wide = (k === "bun" ? 1 - p.dome * 0.35 : 1) * (1 - e * 0.22);
		const g = (x, y) => { const X = (x - 200) * wide, Y = (y - yc) * up; return [200 + dx + X * c - Y * s, yc + dy + X * s + Y * c]; };
		g.r = deg; f[k] = g;
	}
	return f;
}
const RB = (y) => 98 * Math.sqrt(1 - Math.pow(K.clamp((196 - y) / 119, 0, 1), 2.3));
const SH = [[120, 217], [280, 217]], HIP = [[166, 300], [234, 300]], ARM = 84, LEG = 40;

/** Everything that hangs together: used by draw and by joints. */
function frame(p) {
	const f = stack(p), body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body), root = K.through(...PIV, { x: p.x, y: p.y, r: p.r });
	const wo = worn(p.outfit), arm = (i, x, y, side, r) => {
		const s = f.leaf(...SH[i]), l = K.limb(s[0], s[1], x, y, { len: ARM, side, width: 14.5, color: BUN }), d = ((r - l.angle + 180) % 360 + 360) % 360 - 180, a = l.angle + K.clamp(d, -74, 74);
		return { s, r: a, svg: l.to(a), elbow: l.elbow, w: [x, y] };
	};
	const foot = (x, y, r, flip, s, i, side) => {   // a turned shoe rocks on its heel or toe: the sole never sinks into the floor
		const q = r * flip, yy = y - (q < 0 ? 21 : 51) * s * Math.sin(rad(Math.abs(q))), o = { r, flip, s }, a = K.shoeAnkle(x, yy, o), h = toRoot(...f.base(...HIP[i]));
		return { x, y: yy, o, a, h, leg: K.limb(h[0], h[1], a[0], a[1], { len: LEG, side, width: 17, color: BUN, end: K.intoShoe(o) }) };
	};
	return { f, body, toRoot, root, wo, armL: arm(0, p.aLx, p.aLy, p.aLs, p.hLr), armR: arm(1, p.aRx, p.aRy, p.aRs, p.hRr), footL: foot(p.fLx, p.fLy, p.fLr, -1, 1.04, 0, p.kL), footR: foot(p.fRx, p.fRy, p.fRr, 1, 1.04, 1, p.kR) };
}
/** Every joint in page coordinates. */
export function joints(p) {
	const k = frame(p), B = (q) => k.root(...k.toRoot(...q)), R = (q) => k.root(...q);
	return { base: B(k.f.base(200, 288)), neck: B(k.f.leaf(200, 217)), head: B(k.f.bun(200, 145)), shoulderL: B(k.armL.s), elbowL: B(k.armL.elbow), wristL: B(k.armL.w), shoulderR: B(k.armR.s), elbowR: B(k.armR.elbow), wristR: B(k.armR.w),
		hipL: R(k.footL.h), hipR: R(k.footR.h), kneeL: R(k.footL.leg.elbow), kneeR: R(k.footR.leg.elbow), ankleL: R(k.footL.a), ankleR: R(k.footR.a), soleL: R([k.footL.x, k.footL.y]), soleR: R([k.footR.x, k.footR.y]) };
}

const FEET = [{ color: LEAF, dark: LEAF_D }, { color: C.red, dark: TOM_D }, { color: C.blue, dark: "#1f5fe0", sole: C.yellow }];
const BLU = C.blue, BLU_D = "#1f5fe0", BLU_DD = "#164bb8";

function draw(p) {
	const k = frame(p), { f, body, toRoot, wo } = k, [own, w1, w2] = wo, fit = w1 ? 1 : w2 ? 2 : 0;
	const T = (l, d) => K.tp(f[l], d), layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`, front = Math.cos(rad(p.turn)) > 0 ? 1 : 0;
	const lon = (deg, R) => { const a = rad(deg + p.turn), c = Math.cos(a); return { x: 200 + R * Math.sin(a), c, k: Math.max(0.05, c), op: K.clamp(c * 7) }; };
	/** a wavy edge round the burger, left to right: y(longitude) */
	const edge = (R, y, N = 56) => Array.from({ length: N + 1 }, (_, i) => { const a = -90 + 180 * i / N; return [200 + R * Math.sin(rad(a)), y(a - p.turn, i / N)]; });
	const pts = (l, a) => a.map(([x, y]) => P(...f[l](x, y))).join("L");
	const xr = (d) => `<path d="${d}" fill="${INK}" stroke="${C.cream}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(p.zap)}"/>`;

	/* bottom bun, with the hero's trunks and belt */
	const baseD = T("base", "M114 256L286 256C296 256 296 268 295 282C293 300 282 309 264 309L136 309C118 309 107 300 105 282C104 268 104 256 114 256Z");
	const bk = lon(0, 95), star5 = (x, y, R, kx) => { let d = ""; for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), q = i % 2 ? R * 0.48 : R; d += (i ? "L" : "M") + P(...f.base(x + q * Math.cos(a) * kx, y + q * Math.sin(a))); } return d + "Z"; };
	const base = shape(baseD, BUN, { inside: `<path d="${T("base", "M262 250C272 275 266 295 250 320L320 320L320 250Z")}" fill="${BUN_D}"/><path d="${T("base", "M116 280C117 288 120 293 126 297")}" fill="none" stroke="${BUN_L}" stroke-width="6" stroke-linecap="round"/>`
		+ wear(`<path d="${T("base", "M90 283L310 283L310 320L90 320Z")}" fill="${BLU}"/><path d="${T("base", "M264 283L310 283L310 320L248 320C258 308 264 296 264 283Z")}" fill="${BLU_D}"/><path d="${T("base", "M90 276L310 276L310 289L90 289Z")}" fill="${C.yellow}" stroke="${INK}" stroke-width="${IN}"/>`, w2) }) + xr(baseD);
	const buckle = `<g opacity="${n(bk.op)}">` + shape(star5(bk.x, 283, 15, bk.k), C.yellow, { line: IN }) + `</g>`;
	/* patty */
	const meatD = T("meat", "M113 238L287 238C305 238 305 272 287 272L113 272C95 272 95 238 113 238Z");
	let crumbs = ""; for (const [a, y] of [[-70, 262], [-38, 266], [-14, 262], [22, 265], [48, 261], [76, 266], [110, 262], [140, 266], [170, 261], [200, 265], [232, 262], [262, 266]]) { const q = lon(a, 98); crumbs += `<path d="${T("meat", K.ell(q.x, y, 3.4 * q.k, 2.3))}" fill="${MEAT_D}" opacity="${n(q.op)}"/>`; }
	const meat = shape(meatD, MEAT, { inside: `<path d="${T("meat", "M264 230C272 250 270 262 258 280L320 280L320 230Z")}" fill="${MEAT_D}"/>` + crumbs + `<path d="${T("meat", "M108 254C107 258 108 261 110 264")}" fill="none" stroke="${MEAT_L}" stroke-width="5" stroke-linecap="round"/>` }) + xr(meatD);
	/* cheese: a square slice, so four corners hang down round the burger */
	const drip = (a) => { const d = Math.abs((((a + 22) % 90) + 135) % 90 - 45); return 245 + 21 * Math.pow(K.clamp(1 - Math.sqrt(d * d + 5) / 40), 1.15) * (1 + p.frill * 0.25); };
	const cheD = `M${pts("cheese", [[101, 236], [299, 236]])}L${pts("cheese", edge(100, drip, 90).reverse())}Z`;
	const cheese = shape(cheD, CHE, { inside: `<path d="${T("cheese", "M262 230L320 230L320 280L262 280Z")}" fill="${CHE_D}"/>` }) + xr(cheD);
	/* tomato */
	const tomD = ((y) => T("tom", `M114 ${n(y)}L286 ${n(y)}C302 ${n(y)} 302 246 286 246L114 246C98 246 98 ${n(y)} 114 ${n(y)}Z`))(209 + 14 * K.clamp(p.trade));
	const tom = shape(tomD, TOM, { inside: `<path d="${T("tom", "M266 215L320 215L320 260L258 260C268 246 270 230 266 215Z")}" fill="${TOM_D}"/><path d="${T("tom", "M109 236L122 236M132 236L133 236")}" fill="none" stroke="${TOM_L}" stroke-width="4.500" stroke-linecap="round"/>` }) + xr(tomD);
	/* lettuce: a frill all the way round */
	const wv = (a) => 226 + (5.5 + p.frill * 2.5) * Math.sin(rad(a * 9)) + 1.6 * Math.sin(rad(a * 4 + 40)), wt = (a) => 206 + 2 * Math.sin(rad(a * 6 + 60));
	const leafD = `M${pts("leaf", edge(110, wt, 50))}C${P(...f.leaf(317, 208))} ${P(...f.leaf(317, 224))} ${P(...f.leaf(310, wv(90 - p.turn)))}L${pts("leaf", edge(110, wv, 90).reverse())}C${P(...f.leaf(83, 224))} ${P(...f.leaf(83, 208))} ${P(...f.leaf(90, wt(-90 - p.turn)))}Z`;
	let veins = ""; for (let i = 0; i < 9; i++) { const q = lon(i * 40 + 9, 109); veins += `<path d="${T("leaf", `M${P(q.x, 212)}L${P(q.x + 1.5 * q.k, 221)}`)}" fill="none" stroke="${LEAF_L}" stroke-width="${n(3.2 * Math.max(0.3, q.k))}" stroke-linecap="round" opacity="${n(q.op)}"/>`; }
	const leaf = shape(leafD, LEAF, { inside: `<path d="${T("leaf", "M268 195L330 195L330 240L264 240Z")}" fill="${LEAF_D}"/>` + veins }) + xr(leafD);
	/* top bun with seeds */
	const bunD = T("bun", "M114 218C102 218 102 204 102 194C102 128 140 77 200 77C260 77 298 128 298 194C298 204 298 218 286 218Z");
	let seeds = ""; for (const [a, y, t] of [[-62, 104, 20], [-20, 90, -10], [28, 91, 25], [66, 106, -20], [62, 134, 15], [-60, 134, -20], [84, 164, 30], [-84, 164, 5], [104, 122, -15], [-104, 122, 20], [116, 98, 10], [-116, 97, -20], [132, 142, 20], [-134, 142, -10], [158, 114, 15], [-160, 112, -25], [180, 146, 0], [160, 172, 25], [-158, 174, -15], [112, 176, 5], [-114, 178, 20], [180, 90, 10]]) { const q = lon(a, RB(y)); seeds += `<path d="${T("bun", K.ell(q.x, y, 5 * q.k, 3.3, t * q.k))}" fill="${C.cream}" opacity="${n(q.op)}"/>`; }
	const zapE = p.zap * front;
	const bun = shape(bunD, BUN, { inside: `<path d="${T("bun", "M232 70C266 100 278 160 262 220L330 220L330 70Z")}" fill="${BUN_D}"/><path d="${T("bun", "M113 186C113 160 121 136 134 118M142 108L145 105")}" fill="none" stroke="${BUN_L}" stroke-width="7" stroke-linecap="round"/>` + seeds }) + xr(bunD);
	/* the toothpick goes through all of it: seen when the stack opens, and as the spine in the X-ray */
	const pk = [f.bun(200, 100), f.leaf(200, 217), f.tom(200, 234), f.meat(200, 256), f.base(200, 296)], pkD = `M${pk.map((q) => P(...q)).join("L")}`;
	const pick = `<path d="${pkD}" fill="none" stroke="${INK}" stroke-width="${n(5 + OUT)}" stroke-linejoin="round" stroke-linecap="round"/><path d="${pkD}" fill="none" stroke="${WOOD}" stroke-width="${n(5 - OUT + 1)}" stroke-linejoin="round" stroke-linecap="round"/>`;
	const spine = `<path d="${pkD}M${P(...f.base(140, 288))}L${P(...f.base(260, 288))}M${P(...f.meat(130, 257))}L${P(...f.meat(270, 257))}M${P(...f.tom(140, 234))}L${P(...f.tom(260, 234))}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round" opacity="${n(p.zap)}"/>`;
	/* flag: number one, of course */
	const ff = K.place({ x: 0, y: 0, r: p.flagR + p.flag * 0.45 }), ft = (x, y) => { const q = ff(x, y); return f.bun(200 + q[0], 84 + p.flagY + q[1]); }, w = p.flagW;
	const FT = (d) => K.tp(ft, d), fw = (x, y) => { const t = x / 46; return P(...ft(x, y + 4 * Math.sin(t * 5 - w) * t - p.flag * 0.25 * t)); };
	const flagD = `M${fw(0, -58)}C${fw(12, -63)} ${fw(24, -54)} ${fw(46, -58)}L${fw(37, -43)}L${fw(46, -28)}C${fw(26, -24)} ${fw(12, -33)} ${fw(0, -28)}Z`;
	const flag = `<path d="${FT("M0 10L0 -60")}" fill="none" stroke="${INK}" stroke-width="${n(5.5 + OUT)}" stroke-linecap="round"/><path d="${FT("M0 10L0 -60")}" fill="none" stroke="${WOOD}" stroke-width="${n(5.5 - OUT + 0.6)}" stroke-linecap="round"/>`
		+ shape(flagD, C.red) + `<path d="M${fw(14, -47)}L${fw(20, -52)}L${fw(20, -35)}M${fw(14, -35)}L${fw(26, -35)}" fill="none" stroke="${K.WHITE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
	/* ---- face ---- */
	const at = (deg, y) => { const q = lon(deg, RB(y)), v = f.bun(q.x, y); return { x: v[0], y: v[1], k: q.k, op: q.op }; }, tl = f.bun.r;
	const eL = at(-14, 143 + p.eLy), eR = at(14.5, 143 + p.eRy), m = at(1, 184 + p.my), cL = at(-37, 172), cR = at(38, 172), bL = at(-15, 106 + p.bLy), bR = at(16, 105 + p.bRy);
	const eyeO = { bare: 1, skin: w2 ? BLU_D : LID, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const face = K.cheek(cL.x, cL.y, { op: p.blush * cL.op, rx: 10 * cL.k, ry: 6.5, color: C.red }) + K.cheek(cR.x, cR.y, { op: p.blush * cR.op, rx: 10 * cR.k, ry: 6.5, color: C.red })
		+ K.eye(eL.x, eL.y, { ...eyeO, rx: 21 * eL.k, ry: 27, r: tl - 2, lid: p.lidL, px: p.px + p.cross, spin: p.spin, op: eL.op }) + K.eye(eR.x, eR.y, { ...eyeO, rx: 21.5 * eR.k, ry: 27.5, r: tl + 2, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140, op: eR.op })
		+ K.brow(bL.x, bL.y, { w: 30 * bL.k, r: p.bLr + tl, arch: 3.5, thick: 6.8, op: bL.op }) + K.brow(bR.x, bR.y, { w: 30 * bR.k, r: p.bRr + tl, arch: 3.5, thick: 6.8, op: bR.op })
		+ K.mouth(m.x, m.y, { w: p.mw * m.k, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: tl, drop: 25, op: m.op });
	/* ---- waiter: paper hat, bow tie, apron ---- */
	const hy = p.flagY * 0.8, hatf = (x, y) => { const q = K.place({ x: 200, y: 89 + hy, r: p.flagR + p.flag * 0.15 + 5 })(x, y); return f.bun(...q); }, HT = (d) => K.tp(hatf, d);
	const hat = shape(HT("M-58 -4C-54 -22 -50 -38 -44 -52C-16 -62 18 -62 46 -52C52 -38 56 -22 60 -4C22 -16 -20 -16 -58 -4Z"), K.WHITE, { inside: `<path d="${HT("M24 -70L70 -70L70 10L30 10C36 -20 34 -46 24 -70Z")}" fill="#d9dfec"/>` })
		+ shape(HT("M-64 8C-64 -8 -62 -20 -58 -26C-20 -40 22 -40 60 -26C64 -20 66 -8 66 8C24 -7 -22 -7 -64 8Z"), K.WHITE, { inside: `<path d="${HT("M34 -50L80 -50L80 20L38 20C42 -10 42 -30 34 -50Z")}" fill="#d9dfec"/><path d="${HT("M-66 -9C-22 -25 24 -25 68 -9")}" fill="none" stroke="${C.red}" stroke-width="8"/>` });
	const bowAt = (l, a, R, y, s, col, colD) => { const q = lon(a, R), g = (x, yy) => f[l](q.x + x * q.k * s, y + yy * s), G = (d) => K.tp(g, d); return `<g opacity="${n(q.op)}">` + shape(G("M0 -3C-9 -14 -20 -16 -26 -12C-29 -4 -29 5 -26 13C-20 17 -9 14 0 4Z"), col, { line: IN }) + shape(G("M0 -3C9 -14 20 -16 26 -12C29 -4 29 5 26 13C20 17 9 14 0 4Z"), colD, { line: IN }) + shape(G("M-6 -7L6 -7L7 7L-7 7Z"), col, { line: IN }) + `</g>`; };
	const tie = bowAt("leaf", 0, 109, 218, 1, C.red, TOM_D);
	/* one cloth: hangs from under the lettuce to below the bottom bun, bib narrow, skirt wide with round corners; the tie runs all the way round to a bow at the back */
	const fold = (a) => ((a + p.turn + 180) % 360 + 360) % 360 - 180, cl = (a) => K.clamp(a, -90, 90), on = (a0, a1) => (cl(fold(0) + a1) - cl(fold(0) + a0) > 2 ? 1 : 0);
	const ap = (l, a, R, y) => P(...f[l](200 + R * Math.sin(rad(cl(fold(0) + a))), y)), skirt = 52, hemA = Array.from({ length: 25 }, (_, i) => { const t = 1 - i / 12; return ap("base", skirt * t, 100, 313 - 24 * Math.pow(Math.abs(t), 7)); }).join("L");
	const hang = (a, R, y) => { const X = 200 + R * Math.sin(rad(cl(fold(0) + a))), v = (y - 220) / 54, u = f.leaf(X, 220), w = f.base(X, 274); return P(u[0] + (w[0] - u[0]) * v, u[1] + (w[1] - u[1]) * v); };
	const clothD = `M${hang(-30, 104, 220)}L${hang(30, 104, 220)}L${hang(31, 103, 236)}C${hang(34, 102, 254)} ${hang(44, 102, 262)} ${hang(skirt, 101, 274)}L${hemA}C${hang(-44, 102, 262)} ${hang(-34, 102, 254)} ${hang(-31, 103, 236)}Z`;
	const pkt = (y0, y1, a0, a1) => `M${ap("base", a0, 100, y0)}L${ap("base", a1, 100, y0)}L${ap("base", a1, 100, y1 - 5)}Q${ap("base", a1, 100, y1)} ${ap("base", a1 - 4, 100, y1)}L${ap("base", a0 + 4, 100, y1)}Q${ap("base", a0, 100, y1)} ${ap("base", a0, 100, y1 - 5)}Z`;
	const tieD = T("base", "M103 266L297 266L296 275L104 275Z");
	const apron = `<g opacity="${on(-skirt, skirt)}">` + shape(clothD, K.WHITE, { inside: `<path d="M${ap("leaf", 16, 104, 215)}L${ap("leaf", 60, 104, 215)}L${ap("base", 75, 104, 318)}L${ap("base", 32, 104, 318)}Z" fill="#d9dfec"/>` }) + `</g>`
		+ shape(tieD, C.red, { line: IN, inside: `<path d="${T("base", "M264 260L310 260L310 280L264 280Z")}" fill="${TOM_D}"/>` })
		+ `<g opacity="${on(4, 34)}">` + shape(pkt(279, 296, 10, 27), C.cream, { line: IN }) + line(`M${ap("base", 14, 100, 283)}L${ap("base", 23, 100, 283)}`) + shape(pkt(287, 303, 4, 33), C.red, { line: IN }) + `</g>`
		+ bowAt("base", 180, 99, 271, 0.95, C.red, TOM_D);
	/* ---- hero: mask and cape ---- */
	const mk1 = (a) => { const d = ((a + 180) % 360 + 360) % 360 - 180, z = K.clamp(1 - Math.abs(d) / 50), s = z * z * (3 - 2 * z); return s; };
	const mT = edge(1, (a) => 134 - 25 * mk1(a) + 7 * K.clamp(1 - Math.abs(((a + 180) % 360 + 360) % 360 - 180) / 9), 72), mB = edge(1, (a) => 153 + 20 * mk1(a) - 6 * K.clamp(1 - Math.abs(((a + 180) % 360 + 360) % 360 - 180) / 11), 72), mP = (a) => a.map(([x, y]) => P(...f.bun(200 + (x - 200) * RB(y) * 1.005, y))).join("L");
	const kn = lon(180, 90), KN = (d) => K.tp((x, y) => f.bun(kn.x + x * kn.k + p.cape * 0.3 * K.clamp((y - 144) / 30), y), d);
	const mask = `<path d="M${mP(mT)}L${mP(mB.slice().reverse())}Z" fill="${BLU}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/><g opacity="${n(kn.op)}">` + shape(KN("M-2 146C-14 158 -22 172 -30 190L-18 186L-12 194C-6 178 0 164 4 148Z"), BLU, { line: IN }) + shape(KN("M2 146C10 158 18 170 28 184L17 184L12 192C6 178 0 164 -4 148Z"), BLU_D, { line: IN }) + shape(KN("M-9 135L9 135L10 152L-10 152Z"), BLU, { line: IN }) + `</g>`;
	const cs = p.cape, cu = p.capeUp, cT = [toRoot(...f.leaf(112, 214)), toRoot(...f.leaf(288, 214))], fl = (x, y) => [x, Math.min(y, 355 - p.y)], hemY = 338 + p.by - cu, cxr = 200 + p.bx + cs, hem = [0, 1, 2, 3, 4].map((i) => fl(cxr + (i - 2) * (66 + cu * 0.18) + (i === 2 ? 0 : 4), hemY + (i % 2 ? 5 : 0) - Math.abs(i - 2) * 5 - cu * 0.1 * Math.abs(i - 2)));
	let hemD = ""; for (let i = 4; i > 0; i--) { const a = hem[i], b = hem[i - 1], c = fl((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 13); hemD += `Q${P(...c)} ${P(...b)}`; }
	const capeD = `M${P(...cT[0])}L${P(...cT[1])}C${P(cT[1][0] + 30, cT[1][1] + 30)} ${P(hem[4][0] - 6, hem[4][1] - 45)} ${P(...hem[4])}${hemD}C${P(hem[0][0] + 6, hem[0][1] - 45)} ${P(cT[0][0] - 30, cT[0][1] + 30)} ${P(...cT[0])}Z`;
	const capeIn = `<path d="M${P(cT[1][0] - 50, cT[1][1] - 10)}L${P(hem[3][0] - 10, 380)}L520 380L520 100Z" fill="${BLU_D}"/><path d="M${P(cT[0][0] + 40, cT[0][1] + 34)}Q${P((cT[0][0] + 40 + hem[1][0]) / 2 - 4, hem[1][1] - 50)} ${P(hem[1][0], hem[1][1] - 16)}M${P(cT[1][0] - 40, cT[1][1] + 34)}Q${P((cT[1][0] - 40 + hem[3][0]) / 2 + 4, hem[3][1] - 50)} ${P(hem[3][0], hem[3][1] - 16)}" fill="none" stroke="${BLU_DD}" stroke-width="${IN}" stroke-linecap="round"/>`;
	const cape = shape(capeD, BLU, { inside: capeIn });
	/* ---- legs, hands, the extra slice ---- */
	let legs = "", shoes = ""; for (const q of [k.footL, k.footR]) { legs += q.leg.svg; shoes += K.shoe(q.x, q.y, { ...q.o, ...FEET[fit] }); }
	const gL = K.glove(p.aLx, p.aLy, { r: k.armL.r, flip: -1, hand: p.hL, s: 1.06 }), gR = K.glove(p.aRx, p.aRy, { r: k.armR.r, flip: 1, hand: p.hR, s: 1.06 });
	const tip = toRoot(...K.place({ x: p.aLx, y: p.aLy, r: k.armL.r })(50, 0)), ex = [K.clamp(p.hold) * (tip[0] - p.exx) + p.exx, K.clamp(p.hold) * (tip[1] - 3 - p.exy) + p.exy + K.clamp(p.pile) * 2];
	const S = 41 * p.exs, ec = rad(p.exr), ep = (a, R, z = 0) => { const X = R * S * Math.cos(ec + rad(a)), Y = R * S * Math.sin(ec + rad(a)) * p.exf; return P(ex[0] + X, ex[1] + Y + z + p.exd * R * R * 11 * p.exs); };
	const quad = (z) => { let d = ""; for (let i = 0; i < 4; i++) { const a = i * 90; d += `${i ? "L" : "M"}${ep(a - 7, 1.2, z)}Q${ep(a, 1.36, z)} ${ep(a + 7, 1.2, z)}Q${ep(a + 45, 0.84, z)} ${ep(a + 83, 1.2, z)}`; } return d + "Z"; };
	const slice = `<g opacity="${p.exs > 0.03 ? 1 : 0}">` + shape(quad(5 * p.exs), CHE_D) + shape(quad(0), CHE, { inside: `<path d="M${ep(200, 0.62)}Q${ep(225, 0.62)} ${ep(250, 0.66)}" fill="none" stroke="${CHE_L}" stroke-width="5" stroke-linecap="round"/>` }) + `</g>`;
	const PY = (y) => 352 - (352 - y) * (1 - 0.3 * p.pile), disc = (x, y, sc, R, th, top, side, spots, sp) => { const a = R * sc * (1 + 0.12 * p.pile), b = a * 0.27, t = th * sc, k4 = 0.5523, half = (y0, d) => `C${P(x + a, y0 + d * b * k4)} ${P(x + a * k4, y0 + d * b)} ${P(x, y0 + d * b)}C${P(x - a * k4, y0 + d * b)} ${P(x - a, y0 + d * b * k4)} ${P(x - a, y0)}`;
		let dots = ""; for (const [u, v] of spots) dots += K.ell(x + u * a, y + v * b, 4 * sc, 2 * sc);
		return `<g opacity="${sc > 0.03 ? 1 : 0}">` + shape(`M${P(x - a, y)}L${P(x + a, y)}L${P(x + a, y + t)}${half(y + t, 1)}Z`, side) + shape(K.ell(x, y, a, b), top, { inside: `<path d="${dots}" fill="${sp}"/>` }) + `</g>`; };
	const extra = disc(p.tox, PY(p.toy), p.tos, 47, 8, TOM, TOM_D, [[-0.5, 0], [0, -0.45], [0.5, 0], [0, 0.45]], TOM_L) + disc(p.mex, PY(p.mey), p.mes, 51, 12, MEAT, MEAT_D, [[-0.55, 0.1], [-0.1, -0.4], [0.45, 0.2], [0.1, 0.4], [0.55, -0.3]], MEAT_D);
	const handOver = K.clamp(p.hold) > 0.5 ? 0 : 1;
	/* order: cape, legs, stack, arms from under the lettuce, lettuce, clothes, face, gloves */
	const bodyG = joint(...PIV, body, pick + layer(flag, own || w2 ? 1 : 0) + base + wear(buckle, w2) + meat + cheese + tom + wear(apron, w1) + bun + spine + wear(mask, w2) + face + k.armL.svg + k.armR.svg + leaf + wear(tie, w1) + wear(hat, w1) + gL + gR);
	const pr = (q) => k.root(...toRoot(...q)), top = pr(f.bun(200, 84)), cx = 200 + p.x + p.bx, spinY = pr(f.leaf(200, 200));
	const fx = K.swoosh(cx, spinY[1] - 60, { r: 128, ry: 24, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 20 }) + K.swoosh(cx, spinY[1] + 66, { r: 122, ry: 22, a0: p.swA + 170, a1: p.swA + 330, op: p.sw, width: 17 })
		+ K.orbit(top[0], top[1] + 4, { op: p.stars, phase: p.starP, rx: 80 }) + K.zzz(top[0] + 74, top[1] - 6, { op: p.zzz, t: p.zt }) + K.sparks(cx, 200 + p.y + p.by * 0.6, { op: p.sparks, phase: p.sparkP, r: 150, ry: 140 }) + K.qmark(top[0] + 88, top[1] - 6, { op: p.q, s: 1.8, r: 14 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 84, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, wear(layer(cape, front), w2) + legs + shoes + layer(slice, 1 - handOver) + bodyG + wear(layer(cape + "", 1 - front), w2)) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, layer(slice, handOver) + extra) + fx;
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 2.4, high = (p) => p.y + p.by;
const spring = {
	bend: { drive: lean, k: 150, c: 8, gain: 0.55, max: 15 },
	wob: { drive: lean, k: 260, c: 9, gain: 0.22, max: 6 },
	gapS: { drive: high, k: 210, c: 11, gain: -0.16, max: 6 },
	dome: { drive: (p) => high(p) + (p.sy - 1) * 140, k: 230, c: 9, gain: -0.0034, max: 0.09 },
	flag: { drive: (p) => lean(p) + p.tilt, k: 120, c: 6, gain: 1.4, max: 34 },
	frill: { drive: (p) => high(p) + p.bx, k: 220, c: 6, gain: 0.05, max: 1.4 },
	cape: { drive: lean, k: 80, c: 6, gain: 1.1, max: 34 },
	capeUp: { drive: high, k: 80, c: 7, gain: 0.5, max: 44 },
};
const step = ["hL", "hR"], T0 = rest.turn;
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL) => [[t - 0.07, pin("lidL", "lidR")], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: a, lidR: a }, "out"]];
const clips = {}, HL = (aLx, aLy, hLr) => ({ aLx, aLy, hLr }), HR = (aRx, aRy, hRr) => ({ aRx, aRy, hRr }), L0 = HL(rest.aLx, rest.aLy, rest.hLr), R0 = HR(rest.aRx, rest.aRy, rest.hRr);

/* puffs himself up, jabs the thumb at himself twice, bun bounces like jelly, a proud look up at his own flag */
clips.idle = mk(2.4, { loop: true }, [
	[0, { sy: 1, sx: 1, bx: 0, br: -2, tilt: -2, turn: T0, wob: 0, gap: 0, flagW: 0, px: -0.5, py: 0, bRy: -7, bLy: 0, mo: 0.42, mw: 54, fRr: 0, ...L0, ...R0 }],
	[0.36, { sy: 0.965, sx: 1.03, bx: -4, br: -3, wob: -3, ...HL(60, 208, -84), ...HR(326, 262, 165) }],
	[0.8, { sy: 1.045, sx: 0.98, bx: 5, br: 1.5, gap: 2.5, wob: 3, tilt: 3, ...HL(52, 190, -80), ...HR(322, 252, 165) }],
	[0.92, { aLx: 52, aLy: 190 }], [1.02, { aLx: 64, aLy: 192, tilt: 0 }, "out"], [1.12, { aLx: 52, aLy: 190, tilt: 3 }], [1.22, { aLx: 64, aLy: 192, tilt: 0 }, "out"], [1.34, { aLx: 54, aLy: 192, tilt: 3 }],
	[0.9, pin("px", "py", "bLy", "bRy", "mo", "mw")], [1.0, { mo: 0.62, mw: 58, bLy: -5, bRy: -11 }, "backOut"],
	[1.36, pin("px", "py", "turn", "sy", "sx", "gap")], [1.46, { px: 0.15, py: -0.95, turn: T0 + 6 }, "out"], [1.86, { px: 0.15, py: -0.95, turn: T0 + 6, bLy: -5, bRy: -11, mo: 0.55, mw: 58 }], [2.0, { px: -0.5, py: 0, turn: T0, bLy: 0, bRy: -7, mo: 0.42, mw: 54 }, "out"],
	[1.76, { sy: 0.97, sx: 1.025, bx: -3, br: -4, wob: -2.5, gap: 0, tilt: -4, ...HL(58, 206, -84), ...HR(324, 262, 165) }],
	...blink(0.5), ...blink(1.93), [1.5, { fRr: 0 }], [1.58, { fRr: -14 }, "out"], [1.66, { fRr: 0 }, "in"], [1.74, { fRr: -14 }, "out"], [1.82, { fRr: 0 }, "in"],
	[2.392, { flagW: Math.PI * 4 }, "line"], [2.4, { flagW: 0 }, "hold"],
]);

/* one more layer: he reaches into his own stack, whips out a slice of cheese and spins it over his head on a finger, leaning far back */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.6, t1: 1, amp: 1.8, hz: 14, grow: 0.7 }, { p: "aLy", t0: 0.6, t1: 1, amp: 2, hz: 14, grow: 0.7, phase: 1 }, { p: "wob", t0: 0.6, t1: 1, amp: 2, hz: 7, grow: 0.7 }] }, [
	[0.05, { hL: H.flat }], [0.14, { ...HL(72, 238, 0), sy: 0.94, sx: 1.05, bx: -5, br: -5, px: -0.2, py: 0.9, tilt: -2, gap: 0, mo: 0.42 }, "out"],
	[0.23, { gap: 9, tilt: 7, exs: 0, hold: 1, exf: 0.3, exr: 0 }, "backOut"], [0.25, { ...HL(70, 236, 0), exs: 0.3, turn: T0, exd: 0.8 }],
	[0.34, { ...HL(32, 170, -70), exs: 0.8, sy: 1.02, sx: 0.99, exd: 1.4 }], [0.36, { hL: H.point }],
	[0.48, { ...HL(72, 126, -84), exs: 1, exf: 0.4, exd: 0.2, bx: 16, br: 10, sy: 0.92, sx: 1.07, gap: 0, tilt: 5, turn: T0 + 2, ...HR(346, 206, 30), px: -0.8, py: 0.05, lidL: 0.3, lidR: 0.3, low: 0.22, bLr: 20, bRr: -20, bLy: 6, bRy: 3, mo: 0.55, mw: 58, ms: -0.3, fLr: 13 }, "backOut"], [0.42, { hR: H.splay }],
	[0.3, { exr: 40 }], [1.0, { exr: 760, ...HL(78, 122, -82), bx: 21, br: 13, sy: 0.88, sx: 1.1, tilt: 8, bLr: 24, bRr: -24, low: 0.3, exs: 1.08, fLr: 16 }, "line"],
]);

clips.attack = mk(0.95, { from: endPose({ rest, clips }, "windup") }, [
	[0.04, { bx: 22, br: 14, sy: 0.86, sx: 1.12, ...pin("exr", "turn") }],
	[0.15, { ...HL(8, 176, -184), bx: -17, br: -11, sy: 1.08, sx: 0.94, tilt: -7, turn: T0 - 8, gap: 5, ...HR(340, 180, -20), mo: 1, mw: 50, lidL: 0, lidR: 0, low: 0, bLy: -5, bRy: -10, bLr: 6, bRr: -6, fLr: 0 }],
	[0.09, { hL: H.splay, ...pin("hold", "exx", "exy") }], [0.1, { exx: -2, exy: 118 }], [0.14, { hold: 0, exx: -30, exy: 120 }, "line"],
	[0.23, { exx: -48, exy: 150 }, "line"], [0.14, { exf: 0.4 }], [0.36, { exx: -52, exy: 344, exr: 1125, exf: 0.32, exd: 0.2, exs: 1.05 }, "in"],
	/* one more, and one more: tomato and patty shoot out from under his lettuce and land on the cheese. He bounces and beats time with each */
	[0.24, { tos: 0, tox: 64, toy: 240 }], [0.27, { tos: 0.7 }, "line"], [0.34, { tos: 1, tox: -10, toy: 172 }, "out"], [0.46, { tox: -52, toy: 331 }, "in"],
	[0.34, { mes: 0, mex: 62, mey: 250 }], [0.37, { mes: 0.7 }, "line"], [0.44, { mes: 1, mex: -14, mey: 168 }, "out"], [0.56, { mex: -52, mey: 315 }, "in"],
	[0.36, { pile: 0 }], [0.39, { pile: 0.7 }, "out"], [0.45, { pile: 0 }], [0.49, { pile: 0.8 }, "out"], [0.55, { pile: 0 }], [0.59, { pile: 1 }, "out"], [0.65, { pile: -0.35 }], [0.71, { pile: 0 }],
	[0.27, { ...HL(16, 208, -200), bx: -20, br: -11, sy: 0.95, sx: 1.05, gap: 0, wob: 4, mo: 0.8 }], [0.33, { sy: 1.05, sx: 0.97, ...HL(18, 186, -184), bx: -16, br: -9, wob: 0 }],
	[0.39, { sy: 0.93, sx: 1.06, ...HL(20, 214, -202), mo: 0.5, bx: -15, br: -8, tilt: -4 }], [0.435, { sy: 1.05, sx: 0.97, ...HL(18, 186, -184), mo: 0.9 }],
	[0.49, { sy: 0.93, sx: 1.06, ...HL(20, 214, -202), mo: 0.5, bx: -12, br: -6, tilt: 0 }], [0.535, { sy: 1.06, sx: 0.97, ...HL(20, 184, -180), mo: 1, bx: -10, br: -5 }],
	[0.6, { sy: 0.9, sx: 1.09, ...HL(24, 214, -190), mo: 0.6, tilt: 3, turn: T0 - 8, px: -0.8, py: 0.35, bLr: 6, bRr: -6, bLy: -5, bRy: -10, low: 0, ...HR(340, 196, -5) }],
	[0.68, { sy: 1.05, sx: 0.98, bx: 4, br: 1, tilt: 4, turn: T0, px: -0.8, py: 0.35, ...HL(40, 196, -120) }], [0.7, { hL: H.thumb }], [0.76, { hR: H.fist }],
	[0.8, { ...L0, aLy: 192, ...R0, mo: 0.55, mw: 58, sy: 0.985, sx: 1.01, bx: 0, br: -2, tilt: -2, px: -0.7, py: 0.2 }],
	[0.82, { exs: 1.05, exx: -52, exy: 344, exf: 0.32, exd: 0.2, tos: 1, tox: -52, toy: 331, mes: 1, mex: -52, mey: 315 }], [0.91, { exs: 0, tos: 0, toy: 347, mes: 0, mey: 345 }, "in"],
	[0.92, { exr: 0, exx: 20, exy: 90, exf: 0.4, exd: 0, tox: rest.tox, toy: rest.toy, mex: rest.mex, mey: rest.mey }, "hold"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 8, br: 5, sx: 1.13, sy: 0.86, wob: 9, mess: 0.5, lidL: 1, lidR: 1, mo: 0.6, mc: -0.7, mw: 46, ms: 0, bLr: -18, bRr: 18, bLy: -2, bRy: -4, ...HL(48, 188, -120), ...HR(344, 232, 40), hL: H.splay, hR: H.splay, flagY: 0 }, "out"],
	[0.17, { bx: 20, br: 12, sx: 0.95, sy: 1.05, wob: -8, mess: -0.4, gap: 7, tilt: 9, flagY: -14, flagR: 14, ...HL(36, 168, -120), ...HR(350, 186, -10), fLr: 12, fRr: 0 }],
	[0.32, { bx: -5, br: -5, sx: 1.04, sy: 0.96, wob: 4, mess: 0.15, gap: 0, tilt: -5, flagY: 0, flagR: -4, fLr: 0, lidL: 0.3, lidR: 0.3, mo: 0.2, mc: -0.2, ...HL(52, 206, -90), ...HR(330, 250, 110), bLr: 6, bRr: -4 }],
	[0.36, { hL: H.thumb, hR: H.fist }], [0.46, { bx: 0, br: -2, sx: 1, sy: 1, wob: 0, mess: 0, tilt: -2, flagR: 0, ...L0, ...R0 }],
]);

/* he is round, so he spins like a top: the face goes past three times */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { sy: 0.9, sx: 1.08, lidL: 0, lidR: 0, pr: 0.36, mo: 0.5, mw: 30, mc: 0, ms: 0, teeth: 0, bLy: -6, bRy: -8, hL: H.splay, hR: H.splay, ...HL(48, 214, -170), ...HR(344, 226, 10), y: 0, turn: T0, ...pin("fLx", "fRx", "fLr", "fRr", "fLy", "fRy") }],
	[0.22, { y: -26, sy: 1.06, sx: 0.96, br: 0, bx: 0, gap: 6, fLx: 168, fRx: 232, fLr: 10, fRr: -10, fLy: 356, fRy: 356, ...HL(28, 184, -170), ...HR(366, 184, -10) }, "out"], [0.1, { sw: 0, swA: 200 }], [0.2, { sw: 0.9 }], [0.7, { sw: 0.9 }], [0.84, { sw: 0, swA: -500 }], [0.86, { swA: 200 }, "hold"],
	[0.72, { y: -26, gap: 7, fLx: 168, fRx: 232, fLr: 10, fRr: -10, fLy: 356, fRy: 356, ...HL(26, 180, -170), ...HR(368, 188, -10), br: 0, bx: 0, sy: 1.06, sx: 0.96, tilt: 0 }],
	[0.85, { y: 0, fLx: 156, fRx: 244, fLr: 0, fRr: 0, fLy: 360, fRy: 360 }, "in"], [0.92, { sy: 0.86, sx: 1.13, gap: 0, mess: 0.6, flagY: 0 }, "out"],
	[0.94, { turn: T0 + 1080 }, "sine"], [0.95, { turn: T0 }, "hold"],
	[0.6, { dizzy: 0, spin: 0 }], [0.62, { dizzy: 1 }, "hold"], [1.36, { dizzy: 0, spin: -900 }, "hold"], [1.38, { spin: 0 }, "hold"],
	[0.88, { stars: 0, starP: 0 }], [0.98, { stars: 1, mo: 0.3, mw: 36, mc: -0.2, ms: 1, bLr: -16, bRr: 18 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.06, { bx: -16, br: -10, sy: 1.03, sx: 0.98, mess: -0.6, wob: 6, tilt: -9, flagR: -14, ...HL(34, 236, -210), ...HR(352, 176, -30), lidL: 0.1, lidR: 0.3 }],
	[1.23, { bx: 15, br: 9, mess: 0.6, wob: -6, tilt: 9, flagR: 14, ...HL(34, 176, -150), ...HR(350, 236, 40), ms: -1, mc: 0.1 }],
	[1.3, { lidL: 0.1, lidR: 0.3 }], [1.36, { lidL: 1, lidR: 1 }], [1.42, { lidL: 0.16, lidR: 0.16 }], [1.38, { bx: -4, br: -4, mess: -0.1, wob: 0, tilt: -3, flagR: 0, sy: 1, sx: 1, ...HL(56, 204, -90), ...HR(328, 252, 110) }], [1.4, { hL: H.thumb, hR: H.fist, teeth: 1 }],
]);

/* the bun nods lower and lower like a heavy head; a snore blows it up; then the flag jabs him awake */
clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.16, t1: 1.38, amp: 2.4, hz: 14, decay: 0.7 }] }, [
	[0.25, { lidL: 0.58, lidR: 0.66, bLr: -12, bRr: 12, bLy: 5, bRy: 3, px: -0.1, py: 0.4, sy: 0.96, sx: 1.03, tilt: -5, ...HL(74, 272, -250), ...HR(326, 272, 70), mc: 0.1, ms: 0, mo: 0.05, mw: 40, bx: -2 }], [0.16, { hL: H.open, hR: H.open }],
	[0.48, { mo: 1, mw: 34, mc: 0, teeth: 0, lidL: 0.94, lidR: 0.94, tilt: 7, br: 3, bx: 4, sy: 1.05, sx: 0.98, gap: 5, flagR: 8, ...HL(66, 262, -240), ...HR(334, 262, 60) }], [0.66, { mo: 1, mw: 34, gap: 5, tilt: 7, teeth: 0 }],
	[0.9, { mo: 0.05, mw: 34, mc: 0.2, lidL: 1, lidR: 1, br: -6, bx: -8, sy: 0.92, sx: 1.06, gap: -2, tilt: -12, flagR: -12, ...HL(76, 282, -260), ...HR(320, 282, 80) }],
	[0.6, { zzz: 0, zt: 0 }], [0.76, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.07, { br: -11, bx: -13, tilt: -17, gap: -3, wob: -5, flagR: -20, y: 0, ...pin("pr", "lidL", "lidR", "bLy", "bRy", "mo", "mw", "mc", "teeth", "aLx", "aLy", "hLr", "aRx", "aRy", "hRr", "sy", "sx", "px", "py", "low", "fLy", "fRy") }, "in"],
	[1.18, { br: 1, bx: 4, y: -14, tilt: 6, gap: 14, wob: 0, sy: 1.06, sx: 0.94, lidL: 0, lidR: 0, pr: 0.32, bLy: -7, bRy: -10, mo: 0.6, mw: 40, mc: -0.2, teeth: 1, ...HL(32, 178, -140), ...HR(356, 176, -30), hL: H.splay, hR: H.splay, px: -0.1, py: 0, flagR: 12, flagY: -8 }],
	[1.28, { y: 0, sy: 0.93, sx: 1.06, gap: 0, flagY: 0, flagR: 0 }, "in"], [1.36, { sy: 1.01, sx: 1, br: -2, bx: 0, tilt: -2, lidL: 0.16, lidR: 0.16, pr: 0.5, mo: 0.42, mc: 0.6, mw: 48, ...HL(54, 200, -90), ...HR(332, 250, 90) }], [1.4, { hL: H.thumb, hR: H.fist }],
]);

/* tomato and patty trade places, and so do his eyes and mouth */
clips.hitSwap = mk(1.4, {}, [
	[0.1, { sy: 0.92, sx: 1.06, lidL: 0.9, lidR: 0.9, low: 0.3, mw: 30, mc: 0, ms: 0, mo: 0.05, trade: 0, eLy: 0, eRy: 0, my: 0, gap: 0 }],
	[0.24, { eLy: 40, eRy: 40, my: -60, trade: 1, gap: 8, sy: 1.05, sx: 0.97, lidL: 0, lidR: 0, low: 0, mw: 40, mc: 0.6, blush: 0 }, "inOut"], [0.32, { gap: 0, sy: 0.97, sx: 1.03, wob: 5 }], [0.42, { sy: 1, sx: 1, wob: 0 }],
	[0.24, { q: 0, ...pin("pr", "py", "px", "cross", "bLy", "bRy", "bLr", "bRr", "aLx", "aLy", "hLr", "aRx", "aRy", "hRr", "tilt") }], [0.36, { q: 1, pr: 0.38, py: 0.8, px: 0, cross: 0.45, bLy: 34, bRy: 36, bLr: -14, bRr: 16, mo: 0.7, mw: 46, mc: -0.1 }, "backOut"],
	[0.34, { hL: H.splay, hR: H.splay }], [0.5, { ...HL(36, 170, -110), ...HR(362, 170, -65), tilt: 7, bx: -3 }, "backOut"], [0.7, { tilt: -8, bx: 4, px: -0.7, cross: 0.1, ...HL(32, 178, -120), ...HR(358, 164, -65) }], [0.86, { tilt: 6, bx: 0, px: 0.7 }],
	[0.88, pin("lidL", "lidR", "low", "sy", "sx", "mw", "mo", "eLy", "eRy", "my", "trade", "q", "gap", "bLy", "bRy", "blush")],
	[0.96, { sy: 0.92, sx: 1.07, lidL: 1, lidR: 1, low: 0.4, mo: 0.05, mw: 30 }],
	[1.1, { eLy: 0, eRy: 0, my: 0, trade: 0, sy: 1.05, sx: 0.97, gap: 7, q: 0, bLy: -5, bRy: -9, px: -0.3, py: 0, cross: 0 }, "inOut"],
	[1.18, { lidL: 0, lidR: 0, low: 0, pr: 0.5, sy: 0.98, sx: 1.02, gap: 0, mo: 0.1, mw: 46, mc: 0.3, tilt: 0, blush: 0.55, ...HL(44, 196, -100), ...HR(346, 216, 20) }], ...blink(1.28),
	[1.28, { hL: H.thumb, hR: H.fist }], [1.34, { mc: 1, ms: -0.6, mw: 54, mo: 0.42, ...L0, ...R0 }],
]);

/* dazzled: one hand shades his eyes, the other feels about in the dark; a peek under the hand, too bright, shut again */
const SHADE = HL(100, 150, -26), PEEK = HL(80, 116, -30);
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.2, t1: 1.0, amp: 1, hz: 12 }] }, [
	[0.05, { hL: H.flat, hR: H.splay }],
	[0.18, { lidL: 1, lidR: 1, low: 0.4, br: 6, bx: 9, tilt: 5, sy: 0.94, sx: 1.05, mo: 0.5, mc: -0.6, mw: 44, ms: 0, bLr: -14, bRr: 16, bLy: 6, bRy: 3, ...SHADE, ...HR(352, 206, 0), turn: T0 - 5 }],
	/* the far hand feels about for the wall */
	[0.32, HR(362, 172, -38)], [0.46, HR(352, 224, 24)], [0.6, HR(362, 176, -34)], [0.76, HR(354, 222, 22)], [0.9, HR(362, 178, -32)], [1.06, HR(356, 206, 0)],
	[0.44, { ...SHADE, br: 9, bx: 12, tilt: 6, lidL: 1, lidR: 1, pr: 0.5, bLy: 6, turn: T0 - 5, px: -0.5 }],
	[0.57, { ...PEEK, lidL: 0.1, pr: 0.26, px: -0.9, py: 0, bLy: -6, tilt: 2, turn: T0 }], [0.72, { ...PEEK, lidL: 0.1, px: 0.5, bLy: -6 }], [0.8, { ...PEEK, px: -0.9, lidL: 0.1, bLy: -6, tilt: 2, turn: T0 }],
	[0.92, { ...SHADE, lidL: 1, bLy: 6, tilt: 7, turn: T0 - 5, sy: 0.91, sx: 1.07 }], [1.0, { sy: 0.94, sx: 1.05 }],
	[1.06, { ...SHADE, lidL: 1, lidR: 1, low: 0.4, br: 9, bx: 12, tilt: 6, mo: 0.5, mc: -0.6, mw: 44, bLy: 6, bRy: 3, bLr: -14, bRr: 16, turn: T0 - 5 }],
	[1.22, { ...HL(38, 196, -110), ...HR(350, 216, 20), lidL: 0.5, lidR: 0.5, low: 0.2, pr: 0.3, br: -2, bx: 1, tilt: -2, sy: 1.02, sx: 0.99, mo: 0.1, mc: 0, turn: T0 }], [1.16, { hL: H.splay }],
	[1.28, { lidL: 1, lidR: 1 }], [1.33, { lidL: 0.3, lidR: 0.3 }], [1.39, { lidL: 1, lidR: 1 }], [1.46, { lidL: 0.16, lidR: 0.16, low: 0, pr: 0.5, mc: 0.8, mo: 0.35 }], [1.36, { hL: H.thumb, hR: H.fist }], [1.44, { ...L0, ...R0 }],
]);

/* fried: the layers rattle apart on the toothpick, X-ray, then he settles, crisp, with a wilted frill */
clips.hitJitter = mk(1.3, { shake: [{ p: "bx", t0: 0.06, t1: 0.76, amp: 5, hz: 14, phase: 1.5 }, { p: "wob", t0: 0.06, t1: 0.76, amp: 9, hz: 7.5 }, { p: "mess", t0: 0.06, t1: 0.76, amp: 0.5, hz: 14 }, { p: "aLy", t0: 0.06, t1: 0.76, amp: 5, hz: 14 }, { p: "aRy", t0: 0.06, t1: 0.76, amp: 5, hz: 14, phase: 3 }] }, [
	[0.07, { sy: 1.05, sx: 0.98, gap: 8, br: 0, tilt: 0, ...HL(28, 178, -160), ...HR(364, 176, -20), hL: H.splay, hR: H.splay, lidL: 0, lidR: 0, pr: 0.28, px: 0, mo: 0.8, mw: 60, mc: -0.2, ms: 0, bLy: -7, bRy: -8, bLr: -12, bRr: 12, sparks: 1, sparkP: 0, flagR: 0, flagY: -6 }, "out"],
	...flashes("zap", [[0.1, 0.32], [0.5, 0.7]]),
	[0.42, { ...HL(34, 226, -210), ...HR(362, 150, -50), gap: 12, flagR: 10 }], [0.74, { sy: 1.06, sx: 0.97, gap: 14, sparks: 1, sparkP: 260, ...HL(28, 164, -140), ...HR(364, 220, 20), lidL: 0, lidR: 0, mo: 0.8, mw: 60, mc: -0.2, flagR: -8, flagY: -10, bLy: -7, bRy: -8, br: 0, tilt: 0 }],
	[0.88, { sy: 0.84, sx: 1.13, gap: -3, sparks: 0, flagY: 0, bx: 0, ...HL(70, 274, -250), ...HR(332, 274, 70), lidL: 0.6, lidR: 0.45, mo: 0.35, mw: 30, mc: -0.4, teeth: 0, frill: 1, tilt: -8, wob: 0, mess: 0.3, bLy: 2, bRy: 0, flagR: -24 }], [0.8, { hL: H.open, hR: H.open }], [0.9, { sparkP: 0 }, "hold"],
	[1.0, { sy: 0.93, sx: 1.05, cross: 0.4, pr: 0.4, tilt: -7, mess: 0.3, ...HL(72, 270, -250), ...HR(330, 270, 70) }], [1.12, { lidL: 0.6, lidR: 0.45, mo: 0.2, cross: 0.4, frill: 0.8, mw: 32, mc: -0.3, flagR: -20, bLr: -12, bRr: 12 }],
	[1.18, { lidL: 1, lidR: 1 }], [1.2, { hL: H.thumb, hR: H.fist }], [1.26, { cross: 0, frill: 0, tilt: -1, mess: 0, ...HL(58, 206, -84), ...HR(324, 256, 150), lidL: 0.16, lidR: 0.16, sy: 1.02, sx: 0.99, gap: 0, teeth: 1, mo: 0.4, mc: 0.9 }, "out"],
]);

/* the stack teeters left, right, far left; jumps apart; and the layers drop, plop plop plop, into a neat pile on the floor. The flag lands last. A thumb comes up: still number one */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { sy: 0.88, sx: 1.1, lidL: 1, lidR: 1, low: 0.3, mo: 0.6, mc: -0.7, mw: 48, ms: 0, bx: 8, br: 5, hL: H.splay, hR: H.splay, ...HL(40, 190, -140), ...HR(352, 206, -5) }, "out"],
	[0.2, { sy: 1.05, sx: 0.98, bx: -14, br: -8, wob: -13, mess: -0.7, tilt: -9, lidL: 0, lidR: 0, low: 0, pr: 0.32, mo: 0.5, mw: 34, mc: 0, teeth: 0, bLy: -7, bRy: -9, bLr: -12, bRr: 14, px: 0.5, ...HL(30, 226, -200), ...HR(356, 160, -40) }],
	[0.38, { bx: 17, br: 10, wob: 15, mess: 0.9, tilt: 11, px: -0.6, gap: 3, ...HL(34, 160, -135), ...HR(356, 232, 30) }],
	[0.5, { bx: -8, br: -5, wob: -12, mess: -1, tilt: -10, y: 0, sy: 0.88, sx: 1.08, by: 0, fLy: 360, fRy: 360, fLx: 156, fRx: 244, fLr: 0, fRr: 0, flagY: 0, flagR: 0, gap: 0, split: 0 }],
	[0.67, { y: -46, by: 0, bx: 0, br: 0, sy: 1.03, sx: 1, wob: 0, mess: 0.8, split: 19, tilt: 8, flagY: -40, flagR: 22, mo: 1, mw: 40, ...HL(30, 158, -130), ...HR(364, 158, -50), fLx: 146, fRx: 254, fLr: 22, fRr: -22, fLy: 350, fRy: 350 }],
	[0.82, { y: 0, by: 40, split: 15, ...pin("mess", "tilt", "bx", "br") , fLx: 78, fRx: 322, fLr: 58, fRr: -58, fLy: 360, fRy: 360, ...HL(28, 190, -150), ...HR(372, 190, -30), flagY: -84, flagR: 70 }, "in"],
	[0.9, { by: 51, sy: 0.9, sx: 1.08, lidL: 1, lidR: 1, low: 0.3, mo: 0.4, mc: -0.5 }, "out"], [0.99, { split: 0, gap: -3, sy: 0.84, sx: 1.12, by: 50, mess: 0.4, tilt: 3, mw: 46, ...HL(52, 276, -230), ...HR(348, 276, 50) }, "in"],
	[1.1, { gap: 2, sy: 0.95, sx: 1.04, by: 51 }, "out"], [1.02, { flagY: -128, flagR: 200 }, "out"], [1.27, { flagY: 0, flagR: 362 }, "in"], [1.32, { sy: 0.88, sx: 1.08, flagY: 7, flagR: 368, gap: -2, by: 50 }, "out"], [1.43, { flagR: -2 }, "hold"], [1.42, { flagY: 0, flagR: 358, sy: 0.94, sx: 1.04, gap: 0, by: 51 }], [1.52, { flagR: 9, mess: 0.25 }],
	[1.0, { hL: H.open, hR: H.open, dizzy: 0, spin: 0, stars: 0, starP: 0 }], [1.05, { dizzy: 1, lidL: 0, lidR: 0, low: 0, stars: 1, mo: 0.3, mc: 0.3, mw: 38 }], [1.3, { lidL: 0, lidR: 0, low: 0, ...pin("px", "py", "pr", "bLy", "bRy", "bLr", "bRr", "ms") }],
	[1.35, { lidL: 1, lidR: 1, stars: 1 }, "in"], [1.36, { dizzy: 0 }, "hold"], [1.44, { lidL: 0.2, lidR: 0.3, stars: 0, starP: 260, spin: -420, px: -0.5, py: 0, pr: 0.5 }],
	[1.4, pin("aLx", "aLy", "hLr", "mo", "mc", "mw", "tilt")], [1.46, { hL: H.thumb }], [1.62, { ...HL(38, 212, -84), tilt: -5, mo: 0.4, mc: 1, mw: 54, ms: -0.6, teeth: 1, bLr: -12, bRr: 14, bLy: -4, bRy: -9, aRx: 348, aRy: 276 }, "backOut"], [1.4, { teeth: 0 }], [1.8, { mess: 0.25 }],
]);

const crouch = { y: 0, sy: 0.85, sx: 1.12, gap: -2, br: -1, bx: 0, tilt: -3, ...HL(70, 262, -250), ...HR(330, 262, 70), hL: H.fist, hR: H.fist, mo: 0.6, mc: 1, mw: 58, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -4, bRy: -9, fLx: 156, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, flagY: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.11, { y: -14, sy: 1.12, sx: 0.92, ...HL(28, 180, -140), ...HR(364, 180, -40) }, "in"], [0.12, { hL: H.splay, hR: H.splay }],
	[0.34, { y: -66, sy: 1.03, sx: 0.99, gap: 11, tilt: 5, br: 3, ...HL(38, 158, -112), ...HR(360, 154, -66), fLx: 144, fRx: 258, fLy: 352, fRy: 348, fLr: 20, fRr: -24, flagY: -12, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 0.95, bLy: -6, bRy: -10 }, "out"],
	[0.56, { y: 0, sy: 1.05, sx: 0.96, gap: 8, br: -2, fLx: 156, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0 }, "in"], [0.68, { sy: 0.84, sx: 1.14, gap: -3, flagY: 0, tilt: -4, ...HL(32, 190, -130), ...HR(362, 190, -45) }],
	[0.82, { sy: 1.05, sx: 0.98, gap: 3, low: 0.2, lidL: 0, lidR: 0, mo: 0.6, tilt: 3, bx: -6, br: -4, ...HL(38, 162, -110), ...HR(360, 162, -62) }], [0.97, { sy: 0.98, sx: 1.02, gap: 0, bx: 6, br: 3, tilt: -3, ...HL(32, 178, -120), ...HR(362, 178, -58) }], [1.1, { hL: H.fist, hR: H.fist }],
	[1.2, crouch],
]);

/* talks big: the whole stack leans in, shows how high he is stacked, thumb back at himself */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.15, mw: 54, bx: 0, br: -2, tilt: -2, sy: 1, sx: 1, gap: 0, wob: 0, turn: T0, ...L0, ...R0, bLy: 0, bRy: -7 }],
	[0.07, { mo: 0.75, mw: 46 }], [0.15, { mo: 0.2, mw: 54 }], [0.24, { mo: 0.85, mw: 44 }], [0.33, { mo: 0.15, mw: 54 }], [0.43, { mo: 0.65, mw: 48 }], [0.52, { mo: 0.2 }], [0.62, { mo: 0.8, mw: 44 }], [0.72, { mo: 0.15, mw: 54 }], [0.82, { mo: 0.6, mw: 46 }], [0.93, { mo: 0.15, mw: 54 }],
	[0.1, { hL: H.flat }], [0.04, pin("aLx", "aLy", "hLr")], [0.24, { bx: -11, br: -6, tilt: -6, turn: T0 - 4, sy: 0.96, sx: 1.03, wob: -4, ...HL(22, 200, -165), ...HR(328, 262, 160), bRy: -12, bLy: -5 }], [0.36, { ...HL(25, 206, -160), tilt: -3, bx: -9 }],
	[0.58, { bx: 6, br: 3, tilt: 5, turn: T0 + 3, sy: 1.05, sx: 0.98, gap: 4, wob: 4, ...HL(48, 186, -84), ...HR(326, 250, 165), bLy: 0, bRy: -7 }], [0.46, { hL: H.thumb }],
	[0.69, { ...HL(60, 190, -84), tilt: 1 }], [0.8, { ...HL(51, 191, -84), tilt: 3, bx: 5, br: 2 }], ...blink(0.44),
]);

export default { id: "patty", name: "Patty", color: "#ffbcdd", view: [400, 400], rest, draw, joints, clips };
