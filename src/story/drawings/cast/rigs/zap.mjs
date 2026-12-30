/* Zap, boss of the Power plant. A lightning bolt (symbol 46): hyper, cannot stand still, talks with his elbows. Power: Jitter.
   One idea: a zigzag that folds and springs like a jack-in-the-box (zig), sharp elbows and knees, and a charger cable for a tail.
   Loose part: the cable and its plug (cord sways, up lifts it: perky when charged, limp when flat). */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const Y = C.yellow, Y_D = "#eebb12", Y_L = "#fff3a8", LID = "#f0c21c", SHOE = C.red, SHOE_D = "#d2501f", FLAT = "#efe8c4", PRONG = C.sky;
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0, tw: 1,
	bx: 0, by: 0, br: -4, sx: 1, sy: 1, bend: 6, zig: 0,
	aLx: 62, aLy: 112, aLs: 1, aLf: 0, hL: H.point, hLr: 0,
	aRx: 330, aRy: 200, aRs: -1, aRf: 0, hR: H.splay, hRr: 0,
	fLx: 146, fLy: 360, fLr: 0, fRx: 238, fRy: 360, fRr: 0, kL: 1, kR: -1,
	faceX: 0, faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.08, lidR: 0.08, low: 0, px: -0.45, py: 0.05, cross: 0, pr: 0.46,
	bLy: 0, bLr: 14, bRy: -4, bRr: -18, mw: 50, mo: 0.35, mc: 0.9, ms: -0.6, teeth: 1, mx: 0, my: 0, blush: 0.5,
	cord: 0, up: 0.35, grab: 0,
	flat: 0, glow: 0, batt: 0, battL: 1, shot: 0, shotL: 10,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, sparkR: 150, q: 0,
	outfit: 0,                              // 0 himself, 1 builder, 2 rock star
};

/** A limb with a sharp elbow: two straight bones of len / 2. side picks the elbow side. Same look as K.limb otherwise. */
function zlimb(ax, ay, fx, fy, { len = 80, side = 1, width = 11, color = Y, min = 0.16, end } = {}) {
	/* end (deg): the way the leg travels into the shoe. A short straight ankle goes in through the top; the zigzag ends at the ankle instead of the shoe. */
	const an = end === undefined ? 0 : 17, er = (end ?? 0) * Math.PI / 180, bx = fx - an * Math.cos(er), by = fy - an * Math.sin(er); len -= an * 0.8;
	const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, hgt = side * Math.max(min * len * Math.min(1, Math.abs(side) * 4), Math.sqrt(Math.max(0, len * len - l * l)) / 2);
	const ex = (ax + bx) / 2 - dy / l * hgt, ey = (ay + by) / 2 + dx / l * hgt, d = `M${P(ax, ay)}L${P(ex, ey)}L${P(bx, by)}L${P(fx, fy)}`, at = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
	return { svg: `<g><path d="${d}" stroke="${INK}" stroke-width="${n(width + OUT)}" ${at}/><path d="${d}" stroke="${color}" stroke-width="${n(width - OUT)}" ${at}/></g>`, angle: Math.atan2(by - ey, bx - ex) * 180 / Math.PI, elbow: [ex, ey] };
}

const JKT = "#6a45c9", JKT_D = "#5333a8", BOLT = "M146 66Q204 57 262 54Q254 108 238 160Q265 153 292 152Q238 228 170 292Q181 247 200 206Q156 214 112 216Q124 140 146 66Z";

const FEET = [{}, { color: C.brown, dark: "#8c4500", sole: C.cream }, { color: C.pink, dark: "#ff8fc4" }];

function draw(q) {
	const [own, w1, w2] = worn(q.outfit), fit = w1 ? 1 : w2 ? 2 : 0;
	const p = Math.abs(q.tw) < 0.08 ? { ...q, tw: q.tw < 0 ? -0.08 : 0.08 } : q;
	const warp = (x, y) => { const t = (270 - y) / 210; return [200 + (x + p.bend * t * Math.abs(t) + p.zig * Math.sin((y - 60) / 232 * 2 * Math.PI) - 200) * p.tw, y]; };
	const W = (d) => K.tp(warp, d), tk = Math.max(0.05, Math.abs(p.tw)), frontOp = K.clamp(p.tw * 7), hx = (x) => 200 + (x - 200) * p.tw;
	const mixc = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`, drain = K.clamp(p.flat), limbC = mixc([249, 215, 68], [226, 217, 172], drain * 0.9);
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body), layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* cable tail, in the root space so that it lags */
	const vD = warp(292, 152), vE = warp(170, 292), vF = warp(200, 206), mixv = (a, b, t, dx = 0) => [a[0] + (b[0] - a[0]) * t + dx * p.tw, a[1] + (b[1] - a[1]) * t];
	const c0 = toRoot(...mixv(vD, vE, 0.6, -7)), ca = rad(p.cord), cq = (dx, dy) => [c0[0] + (dx * Math.cos(ca) - dy * Math.sin(ca)) * (p.tw < 0 ? -1 : 1) * Math.max(0.3, tk), c0[1] + dx * Math.sin(ca) + dy * Math.cos(ca)];
	const u = p.up, c1 = cq(30, 40 - u * 12), c2 = cq(64, 62 - u * 30), hand = toRoot(hx(p.aRx), p.aRy), g = K.clamp(p.grab), lp = (a, b) => [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g],
		c3 = lp(cq(104, 60 - u * 56), [hand[0] + 4, hand[1] + 26]), c4 = lp(cq(126 + u * 2, 52 - u * 84), [hand[0] + 2, hand[1] - 16]);
	for (const c of [c1, c2, c3, c4]) c[1] = Math.min(c[1], 352 - p.y);
	const cordD = K.curve([c0, c1, c2, c3, c4]), pa = Math.atan2(c4[1] - c3[1], c4[0] - c3[0]) * 180 / Math.PI, pf = K.place({ x: c4[0], y: c4[1], r: pa }), PT = (d) => K.tp(pf, d);
	const cord = `<path d="${cordD}" fill="none" stroke="${INK}" stroke-width="${n(6 + OUT)}" stroke-linecap="round"/><path d="${cordD}" fill="none" stroke="${C.cream}" stroke-width="${n(6 - OUT)}" stroke-linecap="round"/>`
		+ `<path d="${PT("M16 -6L29 -6M16 6L29 6")}" fill="none" stroke="${INK}" stroke-width="${n(5 + OUT)}" stroke-linecap="round"/><path d="${PT("M16 -6L29 -6M16 6L29 6")}" fill="none" stroke="${PRONG}" stroke-width="${n(5 - OUT)}" stroke-linecap="round"/>`
		+ shape(PT("M-4 -7L4 -12L14 -12C19 -12 19 -8 19 -6L19 6C19 8 19 12 14 12L4 12L-4 7Z"), K.WHITE, { inside: `<path d="${PT("M-6 2L22 2L22 14L-6 14Z")}" fill="#dfe3ee"/>` });
	/* legs and shoes */
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 1.03, color: SHOE, dark: SHOE_D, ...FEET[fit] }, mixv(vE, vF, 0.42, 6), p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 0.97, color: SHOE, dark: SHOE_D, ...FEET[fit] }, mixv(vE, vD, 0.31, -6), p.kR]];
	let legs = "", shoes = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), hp = toRoot(...hip); legs += zlimb(hp[0], hp[1], a[0], a[1], { len: 92, side, color: limbC, end: K.intoShoe(o) }).svg; shoes += K.shoe(fx, fy, o); }
	/* arms: from the two outer corners of the zigzag */
	const aLx = hx(p.aLx), aRx = hx(p.aRx), shL = warp(124, 208), shR = warp(270, 162);
	const armL = zlimb(shL[0], shL[1], aLx, p.aLy, { len: 96, side: p.aLs, color: w2 ? JKT : limbC }), armR = zlimb(shR[0], shR[1], aRx, p.aRy, { len: 96, side: p.aRs, color: w2 ? JKT : limbC });
	const gL = K.glove(aLx, p.aLy, { r: armL.angle + p.hLr, flip: -1, hand: p.hL }), gR = K.glove(aRx, p.aRy, { r: armR.angle + p.hRr, flip: 1, hand: p.hR });
	/* body */
	const boltD = W(BOLT);
	const inside = `<path d="${W("M248 50L300 50L300 140L232 160Q243 110 248 50Z")}" fill="${Y_D}"/><path d="${W("M300 140L300 300L170 296Q232 232 268 150Z")}" fill="${Y_D}"/>`
		+ `<path d="${W("M150 82Q138 130 130 176")}" fill="none" stroke="${Y_L}" stroke-width="7" stroke-linecap="round"/><path d="${W("M128 190L127 197")}" fill="none" stroke="${Y_L}" stroke-width="7" stroke-linecap="round"/>`;
	const over = `<path d="${boltD}" fill="${FLAT}" opacity="${n(p.flat * 0.88)}"/><path d="${boltD}" fill="${K.WHITE}" opacity="${n(p.glow * 0.7)}"/>`;
	const bolt = shape(boltD, Y, { inside: inside + over });
	const lidC = mixc([240, 194, 28], p.glow > 0 ? [255, 240, 170] : [222, 212, 160], Math.max(p.flat * 0.88, p.glow * 0.7));
	const fc = (x, y) => { const v = warp(x + p.faceX, y); return [v[0], v[1] + p.faceY]; };
	const eL = fc(165 + p.eLx, 124 + p.eLy), eR = fc(208 + p.eRx, 120 + p.eRy), mo = fc(184 + p.mx, 176 + p.my);
	const browY = (y) => (own ? y : Math.max(y, 87));   // brows stay under the hat
	const blush = (y) => (own ? p.blush : p.blush * K.clamp((204 - y) / 6)), ck = own ? 0 : 5;   // cheeks never tint the clothes
	const eyeO = { bare: 1, skin: lidC, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const face = `<g opacity="${n(frontOp)}">` + K.cheek(eL[0] - (22 - ck) * p.tw, eL[1] + 36, { op: blush(eL[1] + 36), rx: 8 * tk, ry: 5.5, color: C.red }) + K.cheek(eR[0] + (20 - ck * 1.6) * p.tw, eR[1] + 36, { op: blush(eR[1] + 36), rx: 9 * tk, ry: 6, color: C.red })
		+ K.eye(eL[0], eL[1], { ...eyeO, rx: 20.5 * tk, ry: 27.5, r: -5, lid: p.lidL, px: p.px + p.cross, spin: p.spin })
		+ K.eye(eR[0], eR[1], { ...eyeO, rx: 19 * tk, ry: 26, r: -1, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 })
		+ K.brow(eL[0] - 1, browY(eL[1] - 35 + p.bLy), { w: 28 * tk, r: p.bLr, arch: 1.5, thick: 6.5 }) + K.brow(eR[0] + 2, browY(eR[1] - 34 + p.bRy), { w: 27 * tk, r: p.bRr, arch: 1.5, thick: 6.5 })
		+ K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: -5, drop: 26 }) + `</g>`;
	const back = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(boltD, Y_D, { inside: `<path d="${W("M150 82Q138 130 130 176")}" fill="none" stroke="${Y}" stroke-width="7" stroke-linecap="round"/>` }) + `</g>`;
	const zap = `<g opacity="${n(p.zap)}"><path d="${boltD}" fill="${INK}"/><path d="${W("M204 76L186 150L226 176L184 272M160 96L246 84M152 124L240 112M148 152L228 140M206 206L236 190M196 232L222 218")}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
	const sa = rad(armL.angle + p.hLr), sf = K.place({ x: aLx + 52 * Math.cos(sa), y: p.aLy + 52 * Math.sin(sa), r: armL.angle + p.hLr }), SL = Math.max(1, p.shotL), sx_ = (k) => n(k * SL);
	const shot = `<path d="${K.tp(sf, `M0 -7L${sx_(0.42)} -22L${sx_(0.36)} -6L${sx_(0.76)} -18L${sx_(0.7)} -3L${sx_(1)} 4L${sx_(0.58)} 15L${sx_(0.64)} 3L${sx_(0.26)} 18L${sx_(0.32)} 4L0 8Z`)}" fill="${Y_L}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(p.shot)}"/>`;
	/* builder: hard hat, vest, tool belt. Rock star: hair with a streak, jacket (the sleeves are his arms), wristbands */
	const hatD = "M140 72C136 36 160 8 198 6C240 2 266 26 266 60Z";
	const hat = shape(W(hatD), C.red, { inside: `<path d="${W("M226 0L290 0L290 80L236 80C250 50 246 22 226 6Z")}" fill="${SHOE_D}"/><path d="${W("M156 48C160 36 167 28 177 23")}" fill="none" stroke="#ffb08a" stroke-width="7" stroke-linecap="round"/>` })
		+ shape(W("M184 66C182 40 184 18 188 2C196 -3 210 -4 218 0C222 18 224 40 222 62Z"), C.red, { inside: `<path d="${W("M207 -10L240 -10L240 70L210 70Z")}" fill="${SHOE_D}"/>` })
		+ shape(W("M122 76C120 67 128 64 138 64C176 56 228 50 268 51C280 50 286 54 285 61C284 67 278 68 268 67C228 66 178 71 138 80C130 82 124 82 122 76Z"), C.red, { inside: `<path d="${W("M232 40L300 40L300 90L238 90Z")}" fill="${SHOE_D}"/>` });
	const torso = "M90 130L134 136C136 182 160 206 190 209C218 206 238 188 244 140L310 130L310 232L90 232Z", edge = "M134 136C136 182 160 206 190 209C218 206 238 188 244 140";
	const vest = shape(boltD, "none", { inside: `<path d="${W(torso)}" fill="${C.red}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M121 128C122 190 150 222 190 223C230 220 254 196 260 130")}" fill="none" stroke="${C.cream}" stroke-width="7"/><path d="${W("M160 230C190 238 214 238 250 230L250 246C214 254 190 254 160 246Z")}" fill="${C.brown}" stroke="${INK}" stroke-width="${IN}"/>` });
	const tools = `<g opacity="${n(frontOp)}">` + shape(W("M213 226L219 225L222 248L216 249Z"), C.cream, { line: IN }) + shape(W("M205 218L226 214L228 223L207 227Z"), C.sky, { line: IN }) + shape(W("M203 238L230 236L228 258C222 264 210 264 205 260Z"), "#cf7a1c") + `</g>`;
	const HW = (d) => K.tp((x, y) => warp(x + Math.max(0, 66 - y) * 0.42 - 6, y), d);   // swept back
	const hair = shape(HW("M138 82C134 60 124 46 108 38C126 34 140 38 148 44C146 26 142 10 132 -4C152 0 168 14 176 28C182 10 190 -6 204 -18C208 -2 212 12 212 26C222 12 238 0 258 -4C250 10 246 24 248 38C260 32 274 32 288 38C274 46 268 56 266 72C252 62 240 62 232 70C222 60 210 62 202 72C190 64 178 66 170 76C158 70 146 72 138 82Z"), "#ff5fa8", { inside: `<path d="${HW("M246 -20L300 -20L300 90L238 90C248 60 240 30 246 -20Z")}" fill="#e23f8c"/><path d="${HW("M176 28C182 10 190 -6 204 -18C208 -2 212 12 212 26C208 44 206 58 202 72C192 64 184 66 178 70C180 56 180 42 176 28Z")}" fill="${C.cream}" stroke="${INK}" stroke-width="${IN}"/>` });
	const jacket = shape(boltD, "none", { inside: `<path d="${W(torso)}" fill="${JKT}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M226 190C240 176 246 160 248 140L310 130L310 232L212 232Z")}" fill="${JKT_D}"/>` + line(W(edge)) + line(W("M192 210L188 232"), IN * 1.6, C.yellow) + `<path d="${W(K.ell(124, 172, 4, 4) + K.ell(132, 190, 4, 4) + K.ell(146, 205, 4, 4) + K.ell(259, 166, 4, 4) + K.ell(251, 184, 4, 4) + K.ell(236, 200, 4, 4))}" fill="${C.yellow}"/>` });
	const wrist = (arm, x, y) => shape(K.tp(K.place({ x, y, r: arm.angle }), "M-24 -9C-20 -10.5 -14 -10.5 -10 -9L-10 9C-14 10.5 -20 10.5 -24 9Z"), "#ff5fa8");
	const wrists = wrist(armL, aLx, p.aLy) + wrist(armR, aRx, p.aRy);
	const bodyG = joint(...PIV, body, layer(armL.svg, 1 - p.aLf) + layer(armR.svg, 1 - p.aRf) + bolt + back + zap + wear(vest + tools + hat, w1) + wear(jacket + hair, w2) + face + layer(armL.svg, p.aLf) + layer(armR.svg, p.aRf) + shot + wear(wrists, w2) + gL + gR);
	const top = toRoot(...warp(204, 58)), cx = 200 + p.x, cy = 360 + p.y;
	const bf = K.place({ x: top[0] + p.x + 66, y: top[1] + p.y - 37, s: 1.35, r: 8 }), BT = (d) => K.tp(bf, d), bw = Math.max(0.5, 26 * K.clamp(p.battL));
	const batt = `<g opacity="${n(p.batt)}">` + shape(BT("M36 -5L41 -5L41 5L36 5Z"), K.WHITE) + shape(BT("M-2 -11L34 -11C37 -11 37 -11 37 -8L37 8C37 11 37 11 34 11L-2 11C-5 11 -5 11 -5 8L-5 -8C-5 -11 -5 -11 -2 -11Z"), K.WHITE)
		+ `<path d="${BT(`M0 -6L${n(bw)} -6L${n(bw)} 6L0 6Z`)}" fill="${p.battL < 0.4 ? C.red : C.green}"/></g>`;
	const fx = K.orbit(top[0] + p.x - 6, top[1] + p.y - 8, { op: p.stars, phase: p.starP, rx: 72 }) + K.zzz(top[0] + p.x + 70, top[1] + p.y - 2, { op: p.zzz, t: p.zt, color: "#fff3d6" })
		+ K.sparks(cx + p.bx, cy - 185, { op: p.sparks, phase: p.sparkP, r: p.sparkR, ry: p.sparkR }) + K.qmark(top[0] + p.x + 4, top[1] + p.y - 34, { op: p.q, s: 1.7, r: 8, color: C.cream }) + batt;
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 76, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 190, { r: p.tumble }, cord + legs + shoes + bodyG)) + fx;
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.bend;
const spring = {
	cord: { drive: (p) => lean(p) - 0.6 * (p.y + p.by), k: 130, c: 6, gain: 1.2, max: 60 },
};
const step = ["hL", "hR", "aLf", "aRf"], HP = Math.PI / 2;
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
const clips = {}, SPL = 0, SPR = 0;

/* never still: bounces on his toes, darts a look, drums his fingers, taps a foot, and a shiver of static runs through him */
const hop = (t, bx, br) => [[t + 0.1, { sy: 0.92, sx: 1.08, zig: 6, by: 0 }], [t + 0.2, { sy: 1.07, sx: 0.95, by: -9, zig: -5, bx, br }, "out"], [t + 0.32, { sy: 0.96, sx: 1.04, by: 0, zig: 3 }, "in"], [t + 0.42, { sy: 1, sx: 1, by: 0, zig: 0 }]];
clips.idle = mk(2.0, { loop: true, shake: [{ p: "x", t0: 1.62, t1: 1.82, amp: 2.4, hz: 15, decay: 0.4 }] }, [
	[0, { sy: 1, sx: 1, by: 0, bx: 0, br: -4, zig: 0, aRx: 330, aRy: 200, aLx: 62, aLy: 112, hLr: 0, px: -0.45, py: 0.05, mo: 0.35, mw: 50, up: 0.35, sparks: 0, sparkP: 0, sparkR: 150, pr: 0.46, fRr: 0, lidL: 0.08, lidR: 0.08, bLy: 0, bRy: -4 }],
	...hop(0, -8, -9), ...hop(0.5, 8, 1), ...hop(1.0, -6, -8), ...hop(1.5, 0, -4),
	[0.22, { aLy: 98, aRx: 322, aRy: 194 }, "out"], [0.5, { aLy: 112, aRx: 330, aRy: 200 }], [0.72, { aLy: 100, aRx: 338, aRy: 206 }, "out"], [1.0, { aLy: 112, aRx: 330, aRy: 200 }], [1.22, { aLy: 100, aRx: 322, aRy: 194 }, "out"], [1.5, { aLy: 112, aRx: 330, aRy: 200 }],
	[0.3, { px: -0.45, py: 0.05 }], [0.36, { px: 0.75, py: -0.1 }, "out"], [0.82, { px: 0.75, py: -0.1 }], [0.88, { px: -0.45, py: 0.05 }, "out"],
	[0.34, { mo: 0.35, mw: 50, bRy: -4 }], [0.42, { mo: 0.5, mw: 38, bRy: -11 }, "backOut"], [0.82, { mo: 0.5, mw: 38, bRy: -11 }], [0.92, { mo: 0.35, mw: 50, bRy: -4 }, "backOut"],
	[0.46, { hLr: 0 }], [0.54, { hLr: -26 }], [0.62, { hLr: 14 }], [0.7, { hLr: -22 }], [0.8, { hLr: 0 }],
	[1.0, { fRr: 0 }], [1.06, { fRr: -18 }, "out"], [1.12, { fRr: 0 }, "in"], [1.2, { fRr: -18 }, "out"], [1.26, { fRr: 0 }, "in"], [1.34, { fRr: -18 }, "out"], [1.4, { fRr: 0 }, "in"],
	...blink(1.16),
	[1.58, { sparks: 0, up: 0.35, pr: 0.46, lidL: 0.08, lidR: 0.08, bLy: 0 }], [1.64, { sparks: 0.9, up: 1.1, pr: 0.34, lidL: 0, lidR: 0, bLy: -7, bRy: -11 }, "out"], [1.8, { sparks: 0, sparkP: 60, pr: 0.46, bLy: 0, bRy: -4 }], [1.84, { sparkP: 0 }, "hold"], [1.96, { up: 0.35 }],
]);

/* Jitter: he folds up like a spring and shuffles on the spot, charging; the shake grows and the sparks close in */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "x", t0: 0.42, t1: 1, amp: 3.4, hz: 15, grow: 0.8 }, { p: "aLy", t0: 0.42, t1: 1, amp: 3.4, hz: 15, grow: 0.8, phase: 1 }, { p: "aRy", t0: 0.42, t1: 1, amp: 3.4, hz: 15, grow: 0.8, phase: 2.4 }, { p: "zig", t0: 0.42, t1: 1, amp: 2.6, hz: 7.5, grow: 0.8 }, { p: "fRr", t0: 0.46, t1: 1, amp: 8, hz: 7.5, phase: -HP }] }, [
	[0.1, { bx: -8, br: -8, sy: 1.04, sx: 0.97, zig: -4, px: -1, aLx: 50, aLy: 158 }],
	[0.2, { hL: H.fist, hR: H.fist, mo: 0.35, mc: 0.9, lidL: 0.08, lidR: 0.08, bLr: 14, bRr: -18, bLy: 0, bRy: -4, low: 0, up: 0.35, sparks: 0, sparkR: 170, sparkP: 0, ms: -0.6, mw: 50, bend: 6, fRr: -8 }],
	[0.42, { bx: 20, br: 6, bend: 8, sy: 0.85, sx: 1.13, zig: 10, aLx: 104, aLy: 238, aLs: 1, aRx: 294, aRy: 198, aRs: -1,
		bLr: 26, bRr: -28, bLy: 6, bRy: 5, lidL: 0.3, lidR: 0.3, low: 0.3, mo: 0.5, mc: 1, mw: 50, ms: 0, up: 1.5 }, "backOut"],
	[0.5, { sparks: 0 }], [0.7, { sparks: 1 }],
	[1.0, { bx: 24, br: 8, bend: 10, sy: 0.8, sx: 1.17, zig: 13, sparkR: 148, sparkP: 200, sparks: 1 }],
]);

/* springs open and fires: a bolt cracks out of his finger, the kick throws him back, he blows the finger */
clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup"), shake: [{ p: "x", t0: 0.12, t1: 0.34, amp: 2.4, hz: 15, decay: 0.6 }] }, [
	[0.033, { bx: 10, br: 2, bend: 6, sy: 0.94, sx: 1.06, zig: 6, aLx: 96, aLy: 204, aRx: 310, aRy: 170, mo: 0.9, mw: 46, mc: 0.6, lidL: 0, lidR: 0, low: 0.1, fRr: 0 }, "in"],
	[0.05, { hL: H.point, hR: H.splay }],
	[0.1, { bx: -14, br: -6, bend: -8, sy: 1.15, sx: 0.88, zig: -12, aLx: 72, aLy: 158, hLr: 0, aLs: 0.3, aRx: 346, aRy: 98, aRs: -0.3, mo: 1, mw: 48, mc: 0.4, bLy: -6, bRy: -9, bLr: 8, bRr: -10, sparkR: 110, sparks: 1, shot: 0, shotL: 10 }, "line"],
	[0.12, { shot: 1 }, "hold"], [0.2, { shotL: 84 }, "out"],
	[0.15, pin("bx", "br", "bend", "sy", "sx", "zig", "aLx", "aLy", "aRx", "aRy")],
	[0.24, { bx: 16, br: 8, bend: 14, sy: 0.95, sx: 1.05, zig: 8, aLx: 40, aLy: 166, aRx: 344, aRy: 160, sparkR: 205, sparkP: 280, mo: 0.6, mw: 30, mc: 0 }, "out"],
	[0.26, { shot: 1 }], [0.32, { shot: 0, sparks: 0 }], [0.34, { shotL: 10, sparkP: 330 }, "hold"],
	[0.4, { bx: 6, br: 1, bend: 8, sy: 1, sx: 1, zig: 0, aLs: 1 }], [0.3, { hL: H.splay }], [0.32, { aLf: 1 }], [0.68, { aLf: 0 }], [0.72, { hL: H.point }], // an open hand shaken cool, not a raised finger
	[0.5, { aLx: 128, aLy: 196, hLr: 30, aLs: 1, mo: 0.3, mw: 14, mc: 0, bx: 2, br: -2, lidL: 0.3, lidR: 0.3, low: 0.2, bLr: 20, bRr: -22, bLy: 4, bRy: 3, px: -0.2, py: 0.6, aRx: 330, aRy: 220, aRs: -1, up: 1.1 }, "backOut"],
	[0.64, { aLx: 128, aLy: 196, mo: 0.3, mw: 14, px: -0.2, py: 0.6, lidL: 0.3, lidR: 0.3, low: 0.2 }],
	[0.76, { aLx: 62, aLy: 112, hLr: 0, aRx: 330, aRy: 200, bx: 0, br: -4, bend: 6, up: 0.35, low: 0, sparkR: 150, mo: 0.35, mw: 50, mc: 0.9, lidL: 0.08, lidR: 0.08, px: -0.45, py: 0.05 }, "backOut"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 10, br: 6, bend: -10, sx: 1.14, sy: 0.87, zig: 12, lidL: 1, lidR: 1, mo: 0.5, mc: -0.7, mw: 44, teeth: 1, ms: 0, bLr: -18, bRr: 20, bLy: -4, bRy: -6, aLx: 84, aLy: 122, hLr: 0, aRx: 332, aRy: 150, hL: H.splay, hR: H.splay, hRr: 0, aRs: -0.6, up: 0.9 }, "out"],
	[0.17, { bx: 22, br: 13, bend: 12, sx: 0.94, sy: 1.06, zig: -7, aLx: 72, aLy: 104, aRx: 346, aRy: 124, fLy: 347, fLx: 152, fLr: 22 }],
	[0.32, { bx: -5, br: -7, bend: 2, sx: 1.03, sy: 0.97, zig: 3, fLy: 360, fLx: 146, fLr: 0, lidL: 0.3, lidR: 0.3, mo: 0.15, mc: -0.3, teeth: 0, aLx: 62, aLy: 112, aRx: 330, aRy: 200, bLr: 14, bRr: -18 }],
	[0.44, { bx: 0, br: -4, bend: 6, sx: 1, sy: 1, zig: 0, hL: H.point, hR: H.splay, aLx: 62, aLy: 112, aRx: 330, aRy: 200, aRs: -1 }],
]);

clips.hitSpin = mk(1.5, { shake: [{ p: "bx", t0: 1.36, t1: 1.48, amp: 3, hz: 12, decay: 0.6 }] }, [
	[0.08, { sy: 1.08, sx: 0.93, lidL: 0, lidR: 0, pr: 0.34, mo: 0.4, mw: 26, mc: 0, ms: 0, teeth: 0, bLy: -8, bRy: -10, aLx: 70, aLy: 196, aRx: 330, aRy: 190, hL: H.splay, hR: H.splay, hRr: 0, aRs: -0.5 }],
	[0.1, { tw: 1, y: 0 }], [0.24, { tw: -1 }], [0.36, { tw: 1 }], [0.48, { tw: -1 }], [0.6, { tw: 1 }], [0.74, { tw: -1 }], [0.92, { tw: 1 }, "out"],
	[0.3, { y: -22, aLx: 44, aLy: 172, aRx: 356, aRy: 160, fLx: 176, fRx: 208, br: 0, bend: 0, zig: -8, up: 1 }, "out"], [0.72, { y: -22, fLx: 176, fRx: 208 }],
	[0.9, { y: 0, fLx: 140, fRx: 246, sy: 1.04, sx: 0.96, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend", "zig") }, "in"], [0.96, { sy: 0.86, sx: 1.15, zig: 12, ...pin("bx", "fLy") }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.25, mw: 34, mc: -0.2, ms: 1, bLr: -16, bRr: 18 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.02, { fLy: 353 }], [1.08, { sy: 1.03, sx: 0.97, bx: -14, br: -12, bend: -8, zig: 2, fLx: 120, fLy: 360, aLx: 62, aLy: 236, aRx: 334, aRy: 128 }],
	[1.22, { bx: 13, br: 7, bend: 14, aLx: 84, aLy: 128, aRx: 326, aRy: 238, ms: -1.2, mc: 0.1, sy: 1, sx: 1, zig: -4, up: 0 }],
	[1.36, { bx: -5, br: -6, bend: 4, zig: 0, aLx: 62, aLy: 112, aRx: 330, aRy: 200, mo: 0.35, fLx: 120, fLy: 360, hL: H.point, hR: H.splay }], [1.43, { fLx: 136, fLy: 354 }],
]);

clips.hitBlink = mk(1.5, { shake: [{ p: "x", t0: 1.14, t1: 1.4, amp: 3, hz: 15, decay: 0.7 }] }, [
	[0.25, { lidL: 0.55, lidR: 0.62, bLr: -12, bRr: 14, bLy: 2, bRy: 0, px: -0.1, py: 0.3, sy: 0.96, sx: 1.04, zig: 6, bend: 2, br: -2, aLx: 92, aLy: 262, hL: H.open, hLr: -30, aRx: 300, aRy: 262, hR: H.open, mc: 0.1, ms: 0, mo: 0, mw: 44, teeth: 0, up: 0 }],
	[0.5, { mo: 0.9, mw: 30, mc: 0, lidL: 0.92, lidR: 0.92, bend: 12, br: 3, sy: 1.04, sx: 0.97, zig: -4, aLx: 78, aLy: 232, aRx: 318, aRy: 236 }], [0.72, { mo: 0.9, bend: 12 }],
	[0.9, { mo: 0, mw: 36, mc: 0.2, lidL: 1, lidR: 1, br: -9, bend: -10, bx: -6, sy: 0.9, sx: 1.1, zig: 12, aLx: 98, aLy: 284, aRx: 296, aRy: 284, by: 0, up: -0.5 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.06, { br: -15, bend: -20, bx: -11, by: 4, zig: 17, y: 0, ...pin("pr", "hRr", "hLr", "lidL", "lidR", "bLy", "bRy", "mo", "mw", "mc", "teeth", "aLx", "aLy", "aRx", "aRy", "sy", "sx", "px", "py", "up", "sparks", "sparkR", "aRs") }, "in"],
	[1.13, { br: 3, bend: 10, bx: 4, by: 0, y: -16, sy: 1.12, sx: 0.9, zig: -10, lidL: 0, lidR: 0, pr: 0.3, bLy: -10, bRy: -12, mo: 0.5, mw: 34, mc: -0.2, teeth: 1, aLx: 50, aLy: 112, aRx: 350, aRy: 100, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aRs: -0.4, px: -0.1, py: 0, up: 1.1, sparks: 1, sparkR: 120 }, "out"],
	[1.22, { y: 0, sy: 0.94, sx: 1.06, zig: 6 }, "in"], [1.3, { sparks: 0, sparkP: 120 }], [1.32, { sy: 1, sx: 1, zig: 0, lidL: 0.08, lidR: 0.08, pr: 0.46, mo: 0.35, mc: 0.6, mw: 46, aLx: 62, aLy: 112, aRx: 330, aRy: 200 }], [1.38, { hL: H.point, hR: H.splay, aRs: -1 }],
]);

clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.86, t1: 0.98, amp: 4, hz: 12 }] }, [
	[0.1, { sy: 0.94, sx: 1.06, zig: 6, lidL: 0.9, lidR: 0.9, low: 0.3, mw: 30, mc: 0, ms: 0, mo: 0, teeth: 0, eLy: 8, eRy: 8, my: -8 }],
	[0.2, { eLy: 50, eRy: 50, my: -58, sy: 1.05, sx: 0.96, zig: -3, lidL: 0, lidR: 0, low: 0, mw: 40, mc: 0.6 }, "backOut"],
	[0.26, { q: 0, sy: 1, sx: 1, zig: 0, ...pin("pr", "py", "px", "cross", "bLy", "bRy", "bLr", "bRr", "mo") }], [0.36, { q: 1, pr: 0.36, py: -0.9, px: 0, cross: 0.5, bLy: -4, bRy: -8, bLr: -14, bRr: 16, mo: 0.7, mw: 52, mc: -0.1, teeth: 1 }, "backOut"],
	[0.44, pin("aLx", "aLy", "aRx", "aRy", "hLr", "hRr", "aRs")], [0.45, { hL: H.splay }], [0.54, { aLx: 92, aLy: 104, hLr: 30, aRx: 304, aRy: 82, hR: H.splay, hRr: -30, aRs: -0.5 }, "backOut"], [0.86, { aLx: 90, aLy: 100, aRx: 306, aRy: 78 }],
	[0.56, { px: 0.7, cross: 0 }], [0.74, { px: -0.7 }], [0.86, { px: 0, py: -0.5 }],
	[0.88, pin("lidL", "lidR", "low", "sy", "sx", "mw", "mo", "zig")],
	[0.96, { sy: 0.93, sx: 1.07, zig: 6, lidL: 1, lidR: 1, low: 0.4, eLy: 50, eRy: 50, my: -58, q: 1, mo: 0.2, mw: 30, teeth: 0 }],
	[1.06, { eLy: 0, eRy: 0, my: 0, sy: 1.06, sx: 0.95, zig: -3, q: 0 }, "backOut"],
	[1.14, { lidL: 0, lidR: 0, low: 0, py: 0, pr: 0.46, sy: 1, sx: 1, zig: 0, mo: 0, mw: 44, mc: 0.2, bLy: -6, bRy: -9 }],
	...blink(1.24, 0, 0.08), [1.2, { aLx: 80, aLy: 130, aRx: 312, aRy: 150 }], [1.3, { hL: H.point, hR: H.splay }], [1.34, { mc: 0.9, ms: -0.6, mw: 50, hRr: 0, hLr: 0, aRs: -1 }],
]);

/* caught in the beam: both hands slap over his eyes, elbows out. But he cannot keep still: one hand flips up for a peek, slaps back, then the other */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.2, t1: 1.0, amp: 1.4, hz: 12 }] }, [
	[0.04, { aLf: 1, aRf: 1, hL: H.flat, hR: H.flat }],
	[0.1, { lidL: 1, lidR: 1, low: 0.4, br: 6, bx: 10, bend: 12, sy: 0.93, sx: 1.07, zig: 8, mo: 0.5, mc: -0.7, teeth: 1, mw: 46, ms: 0, bLr: -16, bRr: 18, bLy: -4, bRy: -7,
		aLx: 150, aLy: 146, hLr: SPL, aLs: 1, aRx: 222, aRy: 140, hRr: SPR, aRs: -1, up: 1, fRr: -14 }, "backOut"],
	[0.4, { aLx: 150, aLy: 146, hLr: SPL, aRx: 222, aRy: 140, hRr: SPR, br: 8, bx: 12, lidR: 1, pr: 0.46, px: -0.45, py: 0.05, bRy: -7 }],
	[0.48, { aRx: 262, aRy: 84, hRr: SPR - 30, lidR: 0, pr: 0.26, px: -0.9, py: 0, bRy: -13 }, "backOut"], [0.6, { aRx: 262, aRy: 84, lidR: 0, hRr: SPR - 30 }],
	[0.66, { aRx: 222, aRy: 140, hRr: SPR, lidR: 1, bRy: -7, sy: 0.9, sx: 1.1, zig: 11 }, "in"], [0.72, { sy: 0.93, sx: 1.07, zig: 8, aLx: 150, aLy: 146, hLr: SPL, lidL: 1 }],
	[0.8, { aLx: 104, aLy: 86, hLr: SPL + 30, lidL: 0, bLy: -11 }, "backOut"], [0.92, { aLx: 104, aLy: 86, lidL: 0, hLr: SPL + 30, pr: 0.26, px: -0.9 }],
	[0.98, { aLx: 150, aLy: 146, hLr: SPL, lidL: 1, bLy: -4, sy: 0.9, sx: 1.1, zig: 11 }, "in"],
	[1.06, { aLx: 150, aLy: 146, aRx: 222, aRy: 140, hLr: SPL, hRr: SPR, sy: 0.93, sx: 1.07, zig: 8, br: 8, bx: 12, bend: 12, mo: 0.5, mc: -0.7, teeth: 1, mw: 46, up: 1, fRr: -14, low: 0.4, bLr: -16, bRr: 18 }],
	[1.2, { aLx: 80, aLy: 150, aRx: 310, aRy: 190, hLr: 0, hRr: 0, br: -2, bx: 2, bend: 7, sy: 1, sx: 1, zig: 0, lidL: 0.5, lidR: 0.5, low: 0.2, mo: 0, mc: -0.2, teeth: 0, fRr: 0, up: 0.35, pr: 0.3, px: -0.45 }, "out"],
	[1.14, { aLf: 0, aRf: 0, hL: H.splay, hR: H.splay }], [1.44, { hL: H.point }],
	[1.28, { lidL: 1, lidR: 1 }], [1.34, { lidL: 0.3, lidR: 0.3 }], [1.4, { lidL: 1, lidR: 1 }], [1.46, { lidL: 0.08, lidR: 0.08, low: 0, pr: 0.46, mc: 0.6, mo: 0.2 }],
]);

/* his own power: he LOVES it. Grins through the flash, overcharges (grows, glows), then pop: flat battery */
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.76, amp: 6, hz: 15, phase: HP }, { p: "aLy", t0: 0.06, t1: 0.76, amp: 6, hz: 15 }, { p: "aRy", t0: 0.06, t1: 0.76, amp: 6, hz: 15, phase: 3 }, { p: "zig", t0: 0.06, t1: 0.76, amp: 6, hz: 7.5 }, { p: "x", t0: 0.95, t1: 1.1, amp: 2, hz: 15, decay: 0.5 }] }, [
	[0.06, { y: -8, sy: 1.08, sx: 0.95, aLx: 92, aLy: 142, aRx: 304, aRy: 100, hL: H.fist, hR: H.fist, hLr: 0, hRr: 0, aRs: -1, aLs: 1, fLx: 130, fRx: 256, fLr: 12, fRr: -12, lidL: 0, lidR: 0, low: 0.2, pr: 0.34, px: 0, mo: 0.9, teeth: 1, mw: 60, mc: 1, ms: 0, bLy: -10, bRy: -12, bLr: 0, bRr: 0, bend: 0, br: 0, sparks: 1, sparkP: 0, sparkR: 150, up: 1.1 }, "out"],
	[0.2, { aLx: 92, aLy: 142, aRx: 304, aRy: 100, br: 0, bend: 0, fLx: 130, fRx: 256 }],
	[0.24, { hL: H.splay, hR: H.splay }], [0.27, { aLx: 40, aLy: 258, aLs: 0.3, aRx: 344, aRy: 62, aRs: -0.3, br: 9, bend: 12, bx: 8, fLx: 150, fRx: 268, fRr: -24 }, "out"],
	[0.4, { aLx: 40, aLy: 258, aRx: 344, aRy: 62, br: 9, bend: 12, bx: 8, fLx: 150, fRx: 268, fRr: -24 }],
	[0.47, { aLx: 52, aLy: 112, aLs: 0.2, aRx: 350, aRy: 98, aRs: -0.2, br: 0, bend: 0, bx: 0, fLx: 130, fRx: 256, fRr: -12 }, "out"],
	...flashes("zap", [[0.08, 0.34]]),
	[0.48, pin("glow", "sy", "sx", "y", "sparkR", "pr", "mo")], [0.74, { glow: 1, sy: 1.26, sx: 1.12, y: -14, sparkR: 190, sparkP: 300, mo: 1.15, pr: 0.2 }, "in"],
	[0.76, { glow: 1, flat: 0, batt: 0, battL: 1, ...pin("aLx", "aLy", "aRx", "aRy", "fLx", "fRx", "fLr", "fRr", "lidL", "lidR", "low", "mw", "mc", "teeth", "cross", "bLy", "bRy", "bLr", "bRr", "bend", "br", "up", "zig", "aRs", "aLs", "hLr", "sy", "sx", "y", "pr", "mo", "sparkR") }], [0.78, { sparkP: 300 }],
	[0.83, { glow: 1, flat: 0, batt: 0, ...pin("aLx", "aLy", "aRx", "aRy", "fLx", "fRx", "fLr", "fRr", "lidL", "lidR", "low", "mw", "mc", "teeth", "cross", "bLy", "bRy", "bLr", "bRr", "bend", "br", "up", "zig", "aRs", "aLs", "hLr", "sy", "sx", "y", "pr", "mo", "sparkR", "sparks", "battL") }],
	[0.89, { glow: 0, flat: 1, batt: 1, battL: 0.12, sparks: 0, y: 0, sy: 0.84, sx: 1.12, zig: 16, bend: -10, br: -8, aLx: 86, aLy: 272, aRx: 296, aRy: 270, aRs: -1, aLs: 1, hL: H.open, hR: H.open, hLr: -30, lidL: 0.6, lidR: 0.66, low: 0, pr: 0.46, cross: 0.3, mo: 0.2, mw: 22, mc: -0.3, teeth: 0, fLx: 146, fRx: 238, fLr: 0, fRr: 0, bLr: -16, bRr: 18, bLy: 0, bRy: -3, up: -0.6 }, "in"],
	[0.92, { sparkP: 0 }, "hold"], [0.95, { sy: 0.9, sx: 1.07 }, "out"], [1.0, { sy: 0.86, sx: 1.1, batt: 1 }], [1.02, { batt: 0.15 }], [1.08, { batt: 1 }],
	[1.14, { sy: 0.86, sx: 1.1, zig: 16, bend: -10, br: -8, flat: 1, batt: 1, battL: 0.12, cross: 0.3, lidL: 0.6, lidR: 0.66, aLx: 86, aLy: 272, aRx: 296, aRy: 270, up: -0.6, mo: 0.2, mw: 22, mc: -0.3 }], [1.2, { hL: H.point, hR: H.splay }], [1.24, { battL: 1 }],
]);

clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 12, br: 8, sx: 1.15, sy: 0.86, zig: 10, lidL: 1, lidR: 1, low: 0.3, mo: 0.6, mc: -0.7, teeth: 1, mw: 46, ms: 0, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aLx: 80, aLy: 130, aRx: 336, aRy: 150, aRs: -0.4, x: 0, y: 0, sparks: 1, sparkR: 150, sparkP: 0 }, "out"],
	...flashes("zap", [[0.08, 0.34]]),
	[0.14, { sx: 0.9, sy: 1.14, zig: -10 }],
	[0.3, { y: -84, aLx: 44, aLy: 100, aRx: 354, aRy: 84, fLx: 130, fLy: 342, fRx: 258, fRy: 346, fLr: 30, fRr: -30, br: 12, bx: 0, mo: 1, mw: 40, mc: 0, teeth: 0, lidL: 0, lidR: 0, low: 0, pr: 0.3, bLy: -10, bRy: -12, up: 1.1 }, "out"],
	[0.46, { sparks: 1, sparkP: 200 }, "line"], [0.52, { sparks: 0 }],
	[0.54, { y: 0, x: 26, by: 0, sy: 1.1, sx: 0.92, fLy: 352, fRy: 352, ...pin("zig", "flat", "batt") }, "in"],
	[0.6, { by: 40, sy: 0.62, sx: 1.3, zig: 24, br: 4, bend: 0, fLx: 120, fRx: 296, fLy: 349, fRy: 349, fLr: 48, fRr: -48, kL: 1, kR: -1, aLx: 62, aLy: 296, aRx: 322, aRy: 296, aRs: -1, hL: H.open, hR: H.open, lidL: 1, lidR: 1, low: 0.3, mo: 0.4, mc: -0.6, teeth: 1, dizzy: 0, stars: 0, flat: 1, batt: 1, battL: 0.1 }, "out"],
	[0.72, { by: 30, sy: 0.94, sx: 1.04, y: -9, zig: 8 }, "out"], [0.84, { by: 40, sy: 0.74, sx: 1.16, y: 0, zig: 20 }, "in"],
	[0.96, { sy: 0.82, sx: 1.1, zig: 14, dizzy: 1, stars: 1, lidL: 0, lidR: 0, low: 0, mo: 0.3, mc: 0.4, mw: 38, teeth: 0, ms: 1, bLr: -16, bRr: 18, bLy: -4, bRy: -8, br: 7, bend: 8, up: -0.6 }],
	[0.6, { spin: 0, starP: 0 }], [1.34, { spin: -900, starP: 400 }, "out"],
	[1.26, { dizzy: 1, stars: 1, ...pin("px", "py", "pr") }], [1.36, { dizzy: 0, stars: 0, lidL: 0.45, lidR: 0.5, px: 0.9, py: -0.7, pr: 0.46 }],
	[1.3, pin("aRx", "aRy", "grab")], [1.44, { aRx: 330, aRy: 250, grab: 1 }], [1.46, { hR: H.fist }],
	[1.36, pin("up", "br", "bend", "mo", "mc", "mw", "teeth", "ms", "bLr", "bRr", "bLy", "bRy")], [1.58, { aRx: 334, aRy: 176, up: 1.3, br: 2, bend: 12, mo: 0.3, mc: 1, mw: 44, teeth: 1, ms: 0, bLr: -22, bRr: 20, bLy: -6, bRy: -8 }, "backOut"],
	[1.0, { batt: 1 }], [1.06, { batt: 0.15 }], [1.12, { batt: 1 }], [1.4, { batt: 1 }], [1.46, { batt: 0.15 }], [1.52, { batt: 1 }], [1.7, { batt: 1 }], [1.75, { batt: 0.15 }], [1.8, { batt: 1 }],
]);

const crouch = { sy: 0.84, sx: 1.14, zig: 14, bend: 2, br: 0, bx: 0, y: 0, aLx: 100, aLy: 250, aRx: 296, aRy: 226, hL: H.fist, hR: H.fist, hLr: 0, hRr: 0, aLs: 1, aRs: -1, mo: 0.5, mc: 1, teeth: 1, mw: 56, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -6, bRy: -8, px: -0.2, fLx: 146, fRx: 238, fLy: 360, fRy: 360, fLr: 0, fRr: 0, up: 0.35 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.1, { sy: 1.18, sx: 0.87, zig: -12, y: -16, aLx: 62, aLy: 112, aRx: 326, aRy: 110 }, "in"],
	[0.34, { y: -74, sy: 1.03, sx: 0.98, zig: -6, aLx: 62, aLy: 128, aRx: 334, aRy: 84, hL: H.splay, hR: H.splay, aLs: 0.3, aRs: -0.3, fLx: 128, fLy: 346, fRx: 262, fRy: 340, fLr: 26, fRr: -30, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 0.9, mw: 52, teeth: 0, br: 6, bend: 10, up: 1.1 }, "out"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, zig: -4, fLx: 146, fRx: 238, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: -2, bend: 0 }, "in"],
	[0.63, { sy: 0.8, sx: 1.2, zig: 16, aLx: 60, aLy: 160, aRx: 338, aRy: 130, bend: -4 }, "out"],
	[0.78, { sy: 1.05, sx: 0.96, zig: -4, low: 0.25, lidL: 0, lidR: 0, aLx: 60, aLy: 130, hL: H.fist, aRx: 300, aRy: 214, hR: H.fist, aRs: -1, aLs: 1, bend: 8, br: -5, mo: 0.6, teeth: 1 }],
	[0.9, { aLy: 176, aLx: 76, sy: 0.97, sx: 1.03, zig: 4 }], [1.0, { aLy: 128, aLx: 58, sy: 1.03, sx: 0.97, zig: -3 }, "out"],
	[1.2, crouch],
]);

/* talks with his elbows: the akimbo elbow flaps, the other hand jabs */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.1, mw: 50, mc: 0.9, bx: 0, br: -4, bend: 6, zig: 0, aLx: 62, aLy: 112, hLr: 0, aRx: 330, aRy: 200, bRy: -4, bLy: 0 }],
	[0.06, { mo: 0.7, mw: 42 }], [0.14, { mo: 0.15, mw: 50 }], [0.22, { mo: 0.8, mw: 40 }], [0.32, { mo: 0.1, mw: 50 }], [0.42, { mo: 0.6, mw: 44 }], [0.5, { mo: 0.2 }], [0.6, { mo: 0.75, mw: 40 }], [0.7, { mo: 0.15, mw: 50 }], [0.8, { mo: 0.6, mw: 42 }], [0.92, { mo: 0.1, mw: 50 }],
	[0.2, { aRx: 314, aRy: 186, zig: 5, br: -8, bx: -4, aLx: 42, aLy: 92, hLr: -24, bLy: -6 }, "backOut"], [0.4, { aRx: 344, aRy: 212, aLx: 84, aLy: 150, hLr: 24, zig: -4, br: -1, bx: 4, bLy: 0 }, "backOut"],
	[0.6, { aRx: 314, aRy: 184, aLx: 42, aLy: 98, hLr: -14, zig: 5, bRy: -10, br: -7, bx: -3 }, "backOut"], [0.8, { aRx: 342, aRy: 210, aLx: 80, aLy: 142, bRy: -4, zig: -3, br: -2, bx: 2 }, "backOut"],
	...blink(0.66),
]);

export default { id: "zap", name: "Zap", color: C.green, view: [400, 400], rest, draw, clips };
