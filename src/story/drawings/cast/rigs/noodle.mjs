/* Twirl, boss of Noodle bay. The takeaway noodle box (symbol 40): a show-off dancer who never stops grooving. Power: Wiggle.
   One idea: a folded paper box with a face and a big head of noodle curls. Loose parts: two noodle locks, the curls, the chopstick hair pins.
   He faces LEFT. Limbs are noodles; shoulders and hips sit inside the box, so nothing can come loose, and planted shoes stay put. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const BOX = C.cream, BOX_D = "#d9d3c1", BOX_L = "#ffffff", ND = C.orange, ND_D = "#e08f00", ND_L = "#ffd15c", STICK = C.red, STICK_D = "#d2501f", LID = "#dcd5c2";
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, V = (x, y) => `${n(x)} ${n(y)}`;

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0, tw: 1,
	bx: 0, by: 0, br: -5, sx: 1, sy: 1, bend: 8, hip: 0,              // hip: the box swings its bottom out, S curve
	aLx: 58, aLy: 226, aLs: 1, aLf: 0, hL: H.splay, hLr: -8, aRx: 338, aRy: 108, aRs: -1, aRf: 0, hR: H.point, hRr: -8, hAbs: 0,
	fLx: 152, fLy: 360, fLr: 0, fRx: 244, fRy: 360, fRr: 0, kL: 1, kR: -1,
	eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.16, lidR: 0.16, low: 0, px: -0.45, py: 0.05, cross: 0, pr: 0.5,
	bLy: 0, bLr: 8, bRy: -7, bRr: -14, mw: 48, mo: 0.3, mc: 0.95, ms: -0.7, teeth: 1, mx: 0, my: 0, blush: 0.6,
	hair: 0, wave: 0, wob: 0, flop: 0, lock: 1, pin: 0, slurp: 0,     // hair: sway of the locks (deg); wave: phase; wob: how much; flop: curls go flat; pin: chopsticks tilt
	whip: 0, whA: 180, whW: 0, whP: 0, ring: 0, ringT: 0, near: 0, sw: 0, swA: 200, // near: hands come toward us (over his eyes); sw: whirl streaks             // the noodle in his front hand: length, direction, wiggle, phase; ring: the wave he sends
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	outfit: 0,                                                       // 0 classic, 1 surfer, 2 night market chef
};
const FEET = [{ color: C.blue, dark: "#1f5fe0" }, { color: C.yellow, dark: "#e0b400" }, { color: "#3a4795", dark: "#2b3678" }];
const warpOf = (p) => (x, y) => { const t = (292 - y) / 190, u = K.clamp((y - 150) / 142); return [200 + (x + p.bend * t * Math.abs(t) + p.hip * Math.sin(u * Math.PI * 0.5) * u - 200) * p.tw, y]; };
const twOk = (q) => (Math.abs(q.tw) < 0.36 ? { ...q, tw: q.tw < 0 ? -0.36 : 0.36 } : q);
function skeleton(p) {
	const warp = warpOf(p), body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, T = K.through(...PIV, body), hx = (x) => 200 + (x - 200) * p.tw;
	const shL = warp(126, 218), shR = warp(272, 216), ARM = 102 - 14 * p.near, reach = (s, h) => { const dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, 104 / d); return [s[0] + dx * k, s[1] + dy * k]; }; // an arm never stretches
	const hip = warpOf({ ...p, tw: Math.abs(p.tw) }); // the hips stay over their own feet when he turns
	const oL = { r: p.fLr, flip: -1, s: 1.02 }, oR = { r: p.fRr, flip: 1, s: 0.98 };
	return { warp, body, T, ARM, shL, shR, hL: reach(shL, [hx(p.aLx), p.aLy]), hR: reach(shR, [hx(p.aRx), p.aRy]), hipL: T(...hip(172, 284)), hipR: T(...hip(230, 284)), oL, oR, anL: K.shoeAnkle(p.fLx, p.fLy, oL), anR: K.shoeAnkle(p.fRx, p.fRy, oR) };
}
/** Every joint in page coordinates. */
export function joints(q) {
	const p = twOk(q), s = skeleton(p), t1 = K.through(200, 205, { r: p.tumble }), t2 = K.through(...PIV, { x: p.x, y: p.y, r: p.r }), g = (v) => t2(...t1(...v)), b = (v) => g(s.T(...v)), o = { len: s.ARM };
	return { pelvis: b(s.warp(200, 284)), chest: b(s.warp(200, 216)), neck: b(s.warp(200, 160)), head: b(s.warp(200, 190)), shoulderL: b(s.shL), elbowL: b(K.limb(...s.shL, ...s.hL, { ...o, side: p.aLs }).elbow), wristL: b(s.hL), shoulderR: b(s.shR), elbowR: b(K.limb(...s.shR, ...s.hR, { ...o, side: p.aRs }).elbow), wristR: b(s.hR),
		hipL: g(s.hipL), kneeL: g(K.limb(...s.hipL, ...s.anL, { len: 58, side: p.kL }).elbow), ankleL: g(s.anL), hipR: g(s.hipR), kneeR: g(K.limb(...s.hipR, ...s.anR, { len: 58, side: p.kR }).elbow), ankleR: g(s.anR) };
}
/** A noodle: one round-ended strand through points. */
const strand = (pts, w = 12, op = 1) => { const d = K.curve(pts); return `<g opacity="${n(op)}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w + OUT)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${ND}" stroke-width="${n(w - OUT)}" stroke-linecap="round" stroke-linejoin="round"/></g>`; };

function draw(q) {
	const p = twOk(q), S = skeleton(p), { warp } = S, [own, w1, w2] = worn(q.outfit), fit = w1 ? 1 : w2 ? 2 : 0;
	const W = (d) => K.tp(warp, d), tk = Math.abs(p.tw), layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`, frontOp = p.tw > 0 ? 1 : 0;
	/* legs and shoes, in the root space */
	const lg = (h, a, side, o) => K.limb(h[0], h[1], a[0], a[1], { len: 58, side, width: 12, color: ND, end: K.intoShoe(o) }).svg;
	const legs = lg(S.hipL, S.anL, p.kL, S.oL) + lg(S.hipR, S.anR, p.kR, S.oR), shoes = K.shoe(p.fLx, p.fLy, { ...S.oL, ...FEET[fit] }) + K.shoe(p.fRx, p.fRy, { ...S.oR, ...FEET[fit] });
	/* arms */
	const armL = K.limb(...S.shL, ...S.hL, { len: S.ARM, side: p.aLs, width: 12, color: ND }), armR = K.limb(...S.shR, ...S.hR, { len: S.ARM, side: p.aRs, width: 12, color: ND });
	const rL = (p.hAbs ? 0 : armL.angle) + p.hLr, rR = (p.hAbs ? 0 : armR.angle) + p.hRr, gL = K.glove(...S.hL, { r: rL, flip: -1, hand: p.hL, s: 1 + 0.25 * p.near }), gR = K.glove(...S.hR, { r: rR, flip: 1, hand: p.hR, s: 1 + 0.25 * p.near });
	const svgL = armL.to(rL), svgR = armR.to(rR);
	/* hair: curls behind the rim, locks over it */
	const sway = p.hair * 0.22, curl = (x, y, r, k) => { const [cx, cy] = warp(x + sway * k, y + p.flop * (118 - y) * 0.55 + Math.sin(p.wave + k * 1.7) * (1.2 + p.wob * 2.6)), rr = r * (1 - p.flop * 0.16), e = (f, dx = 0) => K.ell(cx + dx, cy, Math.max(1, rr * f * (tk * 0.35 + 0.65)), rr * f * (1 - p.flop * 0.16));
		return shape(e(1), ND, { inside: `<path d="M${V(cx + rr * 0.42, cy - 60)}L${V(cx + 70, cy - 60)}L${V(cx + 70, cy + 60)}L${V(cx, cy + 60)}Q${V(cx + rr * 0.8, cy + rr * 0.1)} ${V(cx + rr * 0.42, cy - 60)}Z" fill="${ND_D}"/>` }) + line(K.curve(Array.from({ length: 19 }, (_, i) => { const t = i / 18, a = rad(200 + k * 70 + t * 640), q = rr * (0.97 - 0.85 * t); return [cx + q * Math.cos(a) * (tk * 0.35 + 0.65), cy + q * Math.sin(a) * (1 - p.flop * 0.16)]; })))
			+ `<path d="M${V(cx - rr * 0.8 * (tk * 0.35 + 0.65), cy - rr * 0.14)}Q${V(cx - rr * 0.66, cy - rr * 0.6)} ${V(cx - rr * 0.24, cy - rr * 0.79)}" fill="none" stroke="${ND_L}" stroke-width="4.5" stroke-linecap="round"/>`; };
	const stick = (x0, x1, y1, w0) => { const a = warp(x0 + sway, 132 + p.flop * 6), f = K.place({ x: a[0], y: a[1], r: (Math.atan2(y1 - 132, (x1 - x0) * p.tw) * 180 / Math.PI) + p.pin + p.hair * 0.12 }), L = Math.hypot(x1 - x0, y1 - 132);
		return shape(K.tp(f, `M0 ${-w0 * 0.6}L${n(L - 3)} ${-w0}C${n(L + 2)} ${-w0} ${n(L + 2)} ${w0} ${n(L - 3)} ${w0}L0 ${w0 * 0.6}Z`), STICK, { inside: `<path d="${K.tp(f, `M0 0L${n(L + 4)} 0L${n(L + 4)} ${w0 + 3}L0 ${w0 + 3}Z`)}" fill="${STICK_D}"/><path d="${K.tp(f, `M${n(L - 16)} ${-w0 - 2}L${n(L - 11)} ${-w0 - 2}L${n(L - 11)} ${w0 + 2}L${n(L - 16)} ${w0 + 2}Z`)}" fill="${C.yellow}"/>` }); };
	const sticks = stick(238, 284, 26, 5.4) + stick(246, 318, 46, 5.4);
	/* a loose noodle from a to b in soft even waves, both ends showing */
	const loose = (ax, ay, bx, by, amp, waves, k) => { const N = 14, l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l; return strand(Array.from({ length: N + 1 }, (_, i) => { const t = i / N, o = Math.sin(t * waves * 2 * Math.PI + Math.sin(p.wave + k) * 0.35) * (amp + p.wob * 3), y = ay + (by - ay) * t + ny * o; return warp(ax + (bx - ax) * t + nx * o + sway * k, y + p.flop * (118 - y) * 0.5); }), 11.5); };
	const curls = sticks + layer(loose(176, 70, 178, 20, 6, 1, 1.8) + loose(228, 66, 234, 22, 5.5, 1, 2), w2 ? 0 : 1) + curl(262, 118, 27, 2) + curl(222, 92, 40, 1.4) + curl(160, 98, 45, 1)
		+ loose(112, 108, 204, 74, 8, 1.6, 1.1) + loose(172, 122, 262, 96, 8, 1.6, 1.4);
	const lockP = (x, y, len, k, side) => { const [ax, ay] = warp(x, y), N = 7, L = len * p.lock, hs = side < 0 ? Math.min(p.hair, 6) : Math.max(p.hair, -10), out = []; for (let i = 0; i <= N; i++) { const t = i / N, a = rad(90 - hs * k * t), o = Math.sin(t * 6.2 + p.wave + k * 2) * (4.5 + p.wob * 7) * Math.min(1, t * 2); out.push([ax + (L * t * Math.cos(a) + side * 9 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2) + o) * (0.4 + 0.6 * tk), ay + L * t * Math.sin(a) - Math.sin(Math.min(1, t * 3) * Math.PI) * 5]); } return out; };
	const locks = strand(lockP(268, 124, 58, 0.9, 1)) + strand(lockP(284, 126, 84, 1.1, 1)) + strand(lockP(130, 126, 46, 0.95, -1)) + strand(lockP(116, 126, 90, 1.15, -1));
	/* the box: front, side panel, folded flap */
	const boxD = W("M112 128L200 126L290 128L284 210L276 286C276 291 273 293 269 293L200 294L133 293C129 293 126 291 126 286L118 210Z");
	const inside = `<path d="${W("M256 120L300 120L300 300L246 300L251 210Z")}" fill="${BOX_D}"/>` + line(W("M256 126L251 210L246 294"))
		+ `<path d="${W("M124 160L128 226M130 240L131 250")}" fill="none" stroke="${BOX_L}" stroke-width="6" stroke-linecap="round"/>`
		+ line(W("M127 290L152 270M246 292L224 270"))
		+ `<path d="${W("M104 120L262 120L256 128L236 151L138 151L112 128Z")}" fill="${BOX_L}"/>` + line(W("M112 128L138 151L236 151L256 128")) + line(W("M256 128L268 146L288 146"));
	const back = shape(boxD, BOX_D, { inside: `<path d="${W("M104 120L300 120L288 128L262 151L138 151L112 128Z")}" fill="${BOX}"/>` + line(W("M112 128L138 151L262 151L290 128M127 290L190 236M275 290L190 208")) });
	const box = shape(boxD, BOX, { inside }) + layer(back, 1 - frontOp);
	/* face */
	const fc = (x, y) => warp(x, y), eL = fc(163 + p.eLx, 197 + p.eLy), eR = fc(210 + p.eRx, 195 + p.eRy), mo = fc(184 + p.mx, 246 + p.my), eo = { bare: 1, skin: LID, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const faceB = K.cheek(...fc(140, 238), { op: p.blush, rx: 9 * tk, ry: 6, color: C.red }) + K.cheek(...fc(235, 236), { op: p.blush, rx: 9 * tk, ry: 6, color: C.red });
	const mr = K.place({ x: mo[0], y: mo[1] + 3 }), sl = p.slurp, slN = Array.from({ length: 7 }, (_, i) => mr(Math.sin(i * 1.15 + p.wave * 1.5) * 5 * (i / 6), i / 6 * (6 + 58 * sl)));
	const ring = (e, rx, ry, r) => `<path d="${K.ell(e[0], e[1], rx * tk, ry, r)}" fill="none" stroke="${INK}" stroke-width="${OUT}"/>`;
	const face = layer(K.eye(...eL, { ...eo, rx: 22 * tk, ry: 28, r: -4, lid: p.lidL, px: p.px + p.cross, spin: p.spin }) + ring(eL, 22, 28, -4) + K.eye(...eR, { ...eo, rx: 20.5 * tk, ry: 27, r: 1, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 }) + ring(eR, 20.5, 27, 1)
		+ K.brow(eL[0] - 1, eL[1] - 37 + p.bLy, { w: 29 * tk, r: p.bLr, arch: 4, thick: 6 }) + K.brow(eR[0] + 2, eR[1] - 36 + p.bRy, { w: 27 * tk, r: p.bRr, arch: 4, thick: 6 })
		+ K.mouth(...mo, { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: -4, drop: 26 }) + strand(slN, 9, sl > 0.03 ? 1 : 0), frontOp);
	const zap = layer(`<path d="${boxD}" fill="${INK}"/><path d="${W("M120 136L140 158L234 158L252 136M247 136L242 210L238 284M128 284L150 262M232 284L214 262M262 160L276 160M260 190L274 190M259 220L272 220M258 250L270 250M122 200L132 200M124 224L134 224M126 248L136 248")}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round"/>`, p.zap);
	/* outfit 1: board on his back, sunglasses up in the curls, flowered shorts. outfit 2: paper cap, striped apron, a string of lights on the rim */
	const bf = (d) => K.tp((x, y) => warp(...K.place({ x: p.tw > 0 ? 288 : 206, y: 158, r: 5 })(x, y)), d);
	const boardS = shape(bf("M0 -166C36 -128 48 -76 48 -10C48 60 38 116 20 152C8 160 -8 160 -20 152C-38 116 -48 60 -48 -10C-48 -76 -36 -128 0 -166Z"), C.pink, { inside: `<path d="${bf("M20 -190L70 -190L70 170L8 170C40 90 44 -60 20 -190Z")}" fill="#ff93c4"/><path d="${bf("M-70 -84L70 -108L70 -80L-70 -56ZM-70 88L70 64L70 92L-70 116Z")}" fill="${C.blue}"/><path d="${bf("M-70 -44L70 -68L70 -58L-70 -34ZM-70 128L70 104L70 114L-70 138Z")}" fill="${C.yellow}"/>` + line(bf("M0 -166L0 158")) }), board = wear(layer(boardS, frontOp), w1), boardB = wear(layer(boardS, 1 - frontOp), w1);
	const FL = (x, y, s = 1) => [0, 72, 144, 216, 288].map((a) => W(K.ell(x + 5.4 * s * Math.sin(rad(a)), y - 5.4 * s * Math.cos(rad(a)), 3.7 * s, 3.7 * s))).join("");
	const shorts = wear(shape(boxD, "none", { inside: `<path d="${W("M100 262L250 266L300 262L300 300L100 300Z")}" fill="${C.green}"/><path d="${W("M249 266L300 262L300 300L246 300Z")}" fill="#01605a"/><path d="${FL(150, 281)}${FL(192, 284)}${FL(232, 281)}${FL(266, 282)}" fill="${C.pink}"/>` + line(W("M100 262L250 266L300 262")) }), w1);
	const gx = (d) => K.tp((x, y) => warp(x + sway, y + p.flop * 14), d);
	const bloom = (() => { const [x, y] = gx("M126 118").slice(1).split(" ").map(Number); return wear([0, 72, 144, 216, 288].map((a) => shape(K.ell(x + 10 * Math.sin(rad(a)), y - 10 * Math.cos(rad(a)), 8.5, 8.5), C.pink, { line: IN })).join("") + shape(K.ell(x, y, 5.5, 5.5), C.yellow, { line: IN }), w1); })();
	const stripes = [0, 1, 2, 3].map((i) => W(`M${144 + i * 28} 262L${156 + i * 28} 262L${156 + i * 27} 300L${145 + i * 27} 300Z`)).join("");
	const apron = wear(shape(boxD, "none", { inside: `<path d="${W("M100 262L252 266L300 262L300 300L100 300Z")}" fill="${C.red}"/><path d="${stripes}" fill="${C.cream}"/><path d="${W("M249 266L300 262L300 300L246 300Z")}" fill="${STICK_D}"/>` + line(W("M100 262L252 266L300 262")) }), w2);
	const cap = wear(shape(gx("M116 88L140 34C178 20 222 16 256 24L276 74C224 60 166 66 116 88Z"), K.WHITE, { inside: `<path d="${gx("M236 0L300 0L300 90L244 90Z")}" fill="#dfe3ee"/>` }) + line(gx("M140 34C176 42 220 40 256 24"))
		+ shape(gx("M108 98L114 68C166 44 226 40 278 54L282 82C228 66 166 72 108 98Z"), K.WHITE, { inside: `<path d="${gx("M100 90L104 78C166 52 228 48 290 62L292 74C228 58 166 62 100 90Z")}" fill="${C.red}"/><path d="${gx("M248 40L300 40L300 96L252 96Z")}" fill="${INK}" opacity="0.1"/>` }), w2);
	/* the whip */
	const L = 150 * p.whip, wd = rad(p.whA), hs = K.place({ x: S.hL[0], y: S.hL[1], r: rL })(18, 0), whN = Array.from({ length: 16 }, (_, i) => { const t = i / 15, o = Math.sin(t * 9 - p.whP) * p.whW * Math.min(1, t * 2.2); return [hs[0] + Math.cos(wd) * L * t - Math.sin(wd) * o, hs[1] + Math.sin(wd) * L * t + Math.cos(wd) * o + p.whip * 10 * t * t * (1 - p.whW / 30)]; });
	const whip = strand(whN, 12, p.whip > 0.04 ? 1 : 0);
	const bodyG = joint(...PIV, S.body, board + layer(svgL, 1 - p.aLf) + layer(svgR, 1 - p.aRf) + curls + cap + box + shorts + apron + boardB + layer(faceB, frontOp) + zap + locks + bloom + face + layer(svgL, p.aLf) + layer(svgR, p.aRf) + whip + gL + gR);
	/* the wiggle wave: three big ripples that run ahead of the noodle, toward the hero */
	const cx = 200 + p.x, rp = [0, 1, 2].map((i) => { const x0 = 18 - p.ringT * 92 - (i === 1 ? 16 : 0), y0 = 150 + i * 52, w = 52 + p.ringT * 34; return "M" + Array.from({ length: 19 }, (_, j) => { const t = j / 18; return V(x0 - w * t, y0 + Math.sin(t * 11 - p.ringT * 5 + i) * (7 + p.ringT * 9)); }).join("L"); }).join("");
	const wavefx = `<path d="${rp}" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="${n(p.ring)}"/>` + K.swoosh(cx, 128 + p.y, { r: 128, ry: 34, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 22 }) + K.swoosh(cx, 268 + p.y, { r: 120, ry: 34, a0: p.swA + 180, a1: p.swA + 330, op: p.sw, width: 24 });
	const top = S.T(...warp(194, 52));
	const fx = wavefx + K.orbit(top[0] + p.x, top[1] + p.y - 4, { op: p.stars, phase: p.starP, rx: 74 }) + K.zzz(top[0] + p.x - 76, top[1] + p.y + 6, { op: p.zzz, t: p.zt, dir: -1 }) + K.sparks(cx, 190 + p.y, { op: p.sparks, phase: p.sparkP, r: 148, ry: 145 }) + K.qmark(top[0] + p.x - 96, top[1] + p.y + 4, { op: p.q, s: 1.8, r: -12 });
	return K.shadow(198 + p.x + p.bx * 0.4, 361, { rx: 80, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 205, { r: p.tumble }, legs + shoes + bodyG)) + fx;
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.bend + p.tw * 12;
const spring = {
	hair: { drive: lean, k: 120, c: 6, gain: 1.5, max: 55 },
	wob: { drive: (p) => lean(p) + p.y, k: 200, c: 6, gain: 0.03, max: 0.8 },
	pin: { drive: (p) => lean(p) + 0.5 * p.y, k: 260, c: 8, gain: -0.5, max: 16 },
	flop: { drive: (p) => p.y + p.by - p.sy * 40, k: 210, c: 9, gain: -0.012, max: 0.3 },
};
const step = ["hL", "hR", "aLf", "aRf", "hAbs"], TAU = Math.PI * 2;
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, [[0, { wave: 0 }], [dur - 0.001, { wave: TAU * Math.max(1, Math.round(dur * 1.1)) }, "line"], ...(opt.hold ? [] : [[dur, { wave: 0 }, "hold"]]), ...rows]);
const blink = (t, a = rest.lidL) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: a, lidR: a }, "out"]];
const clips = {}, R = (...k) => Object.fromEntries(k.map((x) => [x, rest[x]]));

/* he grooves: hips left, hips right, arms roll across; then he slurps up a noodle and carries on as if nobody saw */
clips.idle = mk(2.4, { loop: true }, [
	[0, R("bx", "br", "bend", "hip", "sx", "sy", "aLx", "aLy", "aRx", "aRy")],
	[0.15, { sy: 0.95, sx: 1.04 }], [0.3, { bx: -9, br: -8, bend: 14, hip: 14, sy: 1.03, sx: 0.98, aLx: 52, aLy: 206, aRx: 330, aRy: 122 }, "out"], [0.45, { sy: 0.95, sx: 1.04 }],
	[0.6, { bx: 9, br: 3, bend: -10, hip: -14, sy: 1.03, sx: 0.98, aLx: 66, aLy: 238, aRx: 346, aRy: 92 }, "out"], [0.75, { sy: 0.95, sx: 1.04 }],
	[0.9, { bx: -9, br: -8, bend: 14, hip: 14, sy: 1.03, sx: 0.98, aLx: 52, aLy: 206, aRx: 330, aRy: 122 }, "out"], [1.05, { sy: 0.95, sx: 1.04 }], [1.2, { bx: 6, br: -1, bend: -4, hip: -8, sy: 1.02, sx: 0.99, aLx: 64, aLy: 236, aRx: 344, aRy: 98 }, "out"],
	[0.45, { fRr: 0, fLr: 0 }], [0.3, { fRr: -14 }], [0.6, { fRr: 0, fLr: 14 }], [0.75, { fLr: 0 }], [0.9, { fRr: -14 }], [1.05, { fRr: 0 }],
	[1.32, { slurp: 0, mo: 0.3, mw: 48, px: -0.45, py: 0.05, mc: 0.95, teeth: 1 }], [1.4, { slurp: 1, mo: 0.42, mw: 18, mc: 0, teeth: 0, py: 0.7, px: -0.2 }, "out"], [1.6, { slurp: 0.9, bx: 0, br: -2, bend: 2, hip: 0, sy: 0.97, sx: 1.03 }], [1.86, { slurp: 0, mw: 13, sy: 1.05, sx: 0.96, py: 0.4, bLy: -6, bRy: -12 }, "in"], [1.9, { px: -0.2 }], [2.0, { px: 0.6, py: 0, mw: 22 }], [2.18, { px: 0.6, bLy: -6, bRy: -12 }], [2.3, { px: -0.45, py: 0.05, mo: 0.3, mw: 48, mc: 0.95, teeth: 1, bLy: 0, bRy: -7 }],
	...blink(0.72),
]);

/* Wiggle: he pulls a noodle out of his hair and swings it up behind him; hips coil, the noodle ripples faster */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.5, t1: 1, amp: 2, hz: 15, grow: 1 }] }, [
	[0.14, { bx: -6, br: -8, aLx: 76, aLy: 128, sy: 1.04, sx: 0.97, px: -0.9 }], [0.12, { hL: H.fist }], [0.14, { whip: 0, whA: -70, whW: 4, whP: 0 }], [0.22, { hLr: 0, aLs: 1 }],
	[0.5, { bx: 20, br: 10, bend: -16, hip: -16, sy: 0.93, sx: 1.06, aLx: 42, aLy: 152, aLs: -0.6, whip: 0.85, whA: -96, whW: 16, whP: 5, aRx: 336, aRy: 250, hR: H.fist, hRr: 0, lidL: 0.3, lidR: 0.3, low: 0.2, bLr: 20, bRr: -22, bLy: 5, bRy: 2, mo: 0.35, mc: 1, fLr: 14 }, "backOut"],
	[1.0, { bx: 26, br: 13, bend: -22, hip: -20, sy: 0.89, sx: 1.09, aLx: 38, aLy: 150, whip: 1, whA: -102, whW: 24, whP: 13, aRx: 338, aRy: 244, fLr: 18, wob: 0.5 }, "line"],
]);
clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.04, { bx: 12, br: 4, bend: -8, aLx: 44, aLy: 140, whA: -88, sy: 1.03, sx: 0.98, mo: 0.9, lidL: 0, lidR: 0, low: 0, fLr: 0 }, "in"],
	[0.09, { bx: -12, br: -8, bend: 16, hip: 12, aLx: 34, aLy: 156, whA: -130, sy: 1.08, sx: 0.94, aLs: 0.2 }, "line"],
	[0.15, { bx: -24, br: -14, bend: 22, hip: 18, aLx: 24, aLy: 218, whA: -186, whW: 34, sy: 0.95, sx: 1.05, mo: 1.1, mc: 0.6, aRx: 344, aRy: 150, hR: H.splay, aLs: 0.4 }, "line"],
	[0.16, { ring: 0, ringT: 0 }], [0.18, { ring: 0.95 }], [0.42, { ring: 0.8, ringT: 1 }, "out"], [0.48, { ring: 0 }], [0.49, { ringT: 0 }, "hold"],
	[0.4, { whP: 23, whW: 32, bx: -20, br: -12, aLx: 26, aLy: 222, mo: 0.6, whA: -186 }, "line"],
	[0.56, { whip: 0, whW: 4, aLx: 60, aLy: 180, bx: -8, br: -6, bend: 10, aLs: 1 }, "in"], [0.58, { whA: 180, whP: 0, hL: H.splay }, "hold"], [0.68, { aLx: 54, aLy: 236, hip: -6, bx: 3 }], [0.7, { hR: H.point }],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 10, br: 5, bend: -12, sx: 1.13, sy: 0.87, lidL: 1, lidR: 1, mo: 0.5, mc: -0.7, mw: 42, ms: 0, bLr: -16, bRr: 18, bLy: -2, bRy: -4, aLx: 78, aLy: 180, hL: H.splay, hLr: 0, aRx: 334, aRy: 160, hR: H.splay, hRr: 0 }, "out"],
	[0.17, { bx: 22, br: 12, bend: 14, sx: 0.95, sy: 1.06, aLx: 66, aLy: 150, aRx: 344, aRy: 134, fLy: 348, fLx: 160, fLr: 18, lidL: 1, lidR: 1, hip: 10 }],
	[0.32, { bx: -5, br: -8, bend: 2, sx: 1.03, sy: 0.97, fLy: 360, fLx: 156, fLr: 0, lidL: 0.3, lidR: 0.3, mo: 0.15, mc: -0.2, aLx: 60, aLy: 232, aRx: 334, aRy: 120, hip: 0 }], [0.44, { bx: 1, br: -4, sx: 1, sy: 1, hR: H.point }],
]);

/* he turns the hit into a pirouette, noodles flying out, and only then finds out he is dizzy */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { sy: 0.94, sx: 1.05, lidL: 0, lidR: 0, pr: 0.38, mo: 0.4, mw: 28, mc: 0, ms: 0, teeth: 0, bLy: -7, bRy: -10, aLx: 70, aLy: 200, aRx: 334, aRy: 190, hR: H.splay, hLr: 0, hRr: 0, aRs: -0.5 }],
	[0.12, { fLx: 152, fRx: 244 }], [0.12, { sw: 0, swA: 200 }], [0.2, { sw: 0.85 }], [0.72, { sw: 0.8, swA: -460 }, "line"], [0.84, { sw: 0, swA: -580 }, "line"], [0.85, { swA: 200 }, "hold"], [0.1, { tw: 1, y: 0 }], [0.22, { tw: -1 }], [0.34, { tw: 1 }], [0.46, { tw: -1 }], [0.58, { tw: 1 }], [0.72, { tw: -1 }], [0.9, { tw: 1 }, "out"],
	[0.3, { y: -24, aLx: 46, aLy: 166, aRx: 354, aRy: 164, fLx: 184, fRx: 212, br: 0, bend: 0, wob: 0.8, lock: 1.15 }, "out"], [0.7, { y: -24, fLx: 184, fRx: 212, lock: 1.15 }], [0.82, { fLx: 146, fRx: 248 }],
	[0.88, { y: 0, fLx: 146, fRx: 248, sy: 1.04, sx: 0.97, lock: 1, wob: 0, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend") }, "in"], [0.95, { sy: 0.87, sx: 1.13, ...pin("bx") }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.62, { dizzy: 1 }, "hold"], [1.34, { spin: -900, dizzy: 1 }, "line"], [1.26, { lidL: 0, lidR: 0 }], [1.34, { lidL: 1, lidR: 1 }], [1.35, { dizzy: 0, spin: 0 }, "hold"], [1.42, { lidL: 0.16, lidR: 0.16 }],
	[0.9, { stars: 0, starP: 0, mo: 0.25, mc: -0.2, ms: 1, bLr: -14, bRr: 16 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: -420 }, "line"], [1.43, { starP: 0 }, "hold"],
	[1.08, { sy: 1.03, sx: 0.98, bx: -14, br: -12, bend: -8, hip: 14, aLx: 58, aLy: 244, aRx: 334, aRy: 140 }], [1.22, { bx: 14, br: 7, bend: 14, hip: -12, aLx: 82, aLy: 158, aRx: 330, aRy: 236, sy: 1, sx: 1 }], [1.38, { bx: -4, br: -6, hip: 0, mo: 0.1, aRx: 334, aRy: 124 }], [1.4, { hR: H.point, aRs: -1 }],
]);

/* sleepy: he droops over his own hair, blows it up with a snore, drops forward and wakes */
clips.hitBlink = mk(1.5, {}, [
	[0.25, { lidL: 0.55, lidR: 0.64, bLr: -12, bRr: 14, bLy: 2, bRy: 0, py: 0.3, sy: 0.97, sx: 1.03, br: -2, bend: 2, aLx: 90, aLy: 266, hL: H.open, hLr: -10, aRx: 312, aRy: 262, hR: H.open, hRr: -10, mo: 0, mc: 0.1, ms: 0, mw: 44, teeth: 0 }],
	[0.5, { mo: 0.95, mw: 30, mc: 0, lidL: 0.8, lidR: 0.85, bend: -12, br: 4, sy: 1.04, sx: 0.97 }], [0.7, { mo: 0.95, mw: 30 }],
	[0.88, { mo: 0.05, mw: 34, mc: 0.3, lidL: 1, lidR: 1, br: -8, bend: 12, bx: -5, sy: 0.93, sx: 1.06, lock: 1.1, aLx: 96, aLy: 280, aRx: 306, aRy: 278 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.04, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.05, { br: -15, bend: 24, bx: -10, sy: 0.9, sx: 1.08, lock: 1.15, y: 0, lidL: 1, lidR: 1, ...pin("pr", "aLx", "aLy", "aRx", "aRy", "px", "py", "bLy", "bRy") }, "in"],
	[1.15, { br: 3, bend: -10, bx: 5, y: -15, sy: 1.1, sx: 0.92, lock: 0.9, lidL: 0, lidR: 0, pr: 0.34, bLy: -8, bRy: -11, mo: 0.6, mc: -0.1, py: 0 }, "out"], [1.08, pin("hLr", "hRr", "aRs")], [1.1, { hL: H.splay, hR: H.splay }], [1.2, { aLx: 54, aLy: 160, aRx: 348, aRy: 146, hLr: 0, hRr: 0 }],
	[1.25, { y: 0, sy: 0.94, sx: 1.05 }, "in"], [1.35, { sy: 1.01, sx: 1, pr: 0.5, mo: 0.2, mc: 0.6, lock: 1, br: -5, bx: 0 }], [1.42, { hR: H.point }],
]);

const SW = { eLy: 42, eRy: 42, my: -62, bLy: -4, bRy: -8 };
clips.hitSwap = mk(1.4, {}, [
	[0.1, { sy: 0.93, sx: 1.06, lidL: 1, lidR: 1, mw: 28, mc: 0, ms: 0, mo: 0, teeth: 0, eLy: 0, eRy: 0, my: 0 }], [0.133, SW, "hold"], [0.15, { lidL: 1, lidR: 1 }],
	[0.22, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, pr: 0.38, mw: 50, mo: 0.7, teeth: 1, bLr: -12, bRr: 14, px: 0 }, "backOut"], [0.3, { sy: 1, sx: 1, q: 0 }], [0.38, { q: 1, py: -0.9, cross: 0.4 }, "backOut"],
	[0.5, { aLx: 72, aLy: 160, hLr: 20, aRx: 324, aRy: 150, hRr: -20, br: 6, bx: 5, bend: -6, mo: 0.5 }], [0.46, { hR: H.splay }], [0.6, { px: 0.6, cross: 0, mo: 0.7 }], [0.72, { br: -10, bx: -6, bend: 12, aLx: 62, aLy: 176, aRx: 332, aRy: 134, px: -0.6, mo: 0.5 }], [0.86, { br: 0, bx: 0, px: 0, py: -0.8, mo: 0.6 }],
	[0.88, { lidL: 0, lidR: 0, sy: 1, sx: 1, mw: 50, teeth: 1 }], [0.96, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, mo: 0, mw: 28, teeth: 0, ...SW, q: 1 }], [0.99, { eLy: 0, eRy: 0, my: 0, bLy: 0, bRy: -7, q: 0 }, "hold"], [1.01, { lidL: 1, lidR: 1 }],
	[1.1, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, py: 0, pr: 0.5, mw: 44, mc: 0.3, bLy: -5, bRy: -10 }, "backOut"], [1.2, { sy: 1, sx: 1 }], [1.3, { hR: H.point }],
]);

/* a dancer loves a spotlight, but this one is far too bright: hands up, one peek, no, then he shakes it off */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.8, amp: 1.2, hz: 9 }] }, [
	[0.07, { lidL: 1, lidR: 1, bx: 9, br: 3, bend: -10, sy: 0.95, sx: 1.05, mo: 0.5, mc: -0.7, mw: 42, ms: 0, bLr: -14, bRr: 16, aLx: 48, aLy: 158, aRx: 344, aRy: 150, aLs: 0, aRs: 0, near: 0, hAbs: 0, hLr: 0, hRr: 0, hL: H.splay, hR: H.splay }, "out"],
	[0.071, { hAbs: 1, hLr: -122, hRr: -48, aLf: 1, aRf: 1 }, "hold"], [0.12, { hL: H.flat, hR: H.flat }],
	[0.22, { aLx: 108, aLy: 178, hLr: 24, aLs: -1, aRx: 266, aRy: 176, hRr: -204, aRs: 1, near: 1, bx: 14, br: 6, bend: -14, sy: 0.98, sx: 1.02 }], [0.8, { aLx: 108, aLy: 178, hLr: 24, aRx: 266, aRy: 176, hRr: -204, near: 1, aLs: -1, aRs: 1, bx: 16, br: 7, bend: -16, lidL: 1, mo: 0.4 }],
	[0.93, { aLx: 86, aLy: 156, hLr: -34, lidL: 0.3, low: 0, px: -0.8, pr: 0.34, mo: 0.15 }, "backOut"], [0.8, pin("low", "px", "pr")], [1.06, { aLx: 86, aLy: 156, hLr: -34, lidL: 0.3, lidR: 1, ...pin("aRx", "aRy", "hRr", "aLs", "aRs", "bx", "br", "bend", "near") }],
	[1.19, { lidL: 1, aLx: 48, aLy: 158, hLr: -122, aRx: 344, aRy: 150, hRr: -48, aLs: 0, aRs: 0, near: 0 }], [1.191, { aLf: 0, aRf: 0, hAbs: 0, hLr: 0, hRr: 0, hL: H.splay, hR: H.splay }, "hold"],
	[1.3, { bx: -6, br: -9, bend: 12, lidL: 0.4, lidR: 0.4, aLs: 1, aRs: -1, aLx: 52, aLy: 206, aRx: 340, aRy: 140, mc: 0 }], [1.35, { lidL: 1, lidR: 1 }], [1.42, { lidL: 0.16, lidR: 0.16, bx: 3, br: -3, bend: 4, pr: 0.5 }], [1.43, { hR: H.point }],
]);

const jA = { aLx: 52, aLy: 132, aRx: 340, aRy: 236, bend: 16, br: 6, hip: 16, fLx: 140, fRx: 256, fLr: 12, fRr: -12 }, jB = { aLx: 62, aLy: 250, aRx: 344, aRy: 116, bend: -16, br: -7, hip: -16, fLx: 166, fRx: 230, fLr: -8, fRr: 8 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: 1.57 }] }, [
	[0.06, { y: -8, sy: 1.08, sx: 0.95, hR: H.splay, hLr: 0, hRr: 0, lidL: 0, lidR: 0, pr: 0.3, px: 0, mo: 0.6, mc: -0.1, ms: 0, mw: 54, bLy: -8, bRy: -11, bLr: 0, bRr: 0, sparks: 1, sparkP: 0, lock: 0.85, wob: 1.1 }, "out"],
	...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.06 + i * 0.115, a = i % 2 ? jB : jA; return [[+t.toFixed(3), a, "out"], [+(t + 0.07).toFixed(3), a]]; }), ...flashes("zap"),
	[0.84, { sparks: 1, sparkP: 260, y: -8, sy: 1.08, sx: 0.95, lock: 0.85, wob: 1.1, ...pin("lidL", "lidR", "pr", "mo", "mc", "mw", "teeth", "cross", "bLy", "bRy", "bLr", "bRr", "hLr", "hRr", "flop") }, "line"], [0.88, { sparks: 0 }], [0.9, { sparkP: 0 }, "hold"],
	[0.95, { y: 0, sy: 0.88, sx: 1.1, br: -8, bend: 12, hip: 0, aLx: 86, aLy: 278, aRx: 312, aRy: 274, hL: H.open, hR: H.open, hLr: -10, hRr: -10, lidL: 0.55, lidR: 0.64, cross: 0.35, pr: 0.46, mo: 0.2, mw: 30, mc: -0.3, teeth: 0, bLr: -14, bRr: 16, bLy: 0, bRy: -2, flop: 0.7, lock: 1.2, wob: 0, fLx: 152, fRx: 244, fLr: 0, fRr: 0 }, "in"],
	[1.12, { sy: 0.9, sx: 1.08, br: -8, bend: 12, flop: 0.7, lock: 1.2, cross: 0.35, lidL: 0.55, lidR: 0.64, aLx: 86, aLy: 278, aRx: 312, aRy: 274 }], [1.24, { flop: 0, lock: 1 }, "backOut"], [1.2, { hL: H.splay, hR: H.point }],
]);

/* the last dance: up, a full turn, down on his seat with a bump, hair flat over his ears, and one last noodle to slurp */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 11, br: 7, sx: 1.13, sy: 0.87, lidL: 1, lidR: 1, mo: 0.6, mc: -0.7, mw: 44, ms: 0, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aLx: 74, aLy: 190, aRx: 334, aRy: 160, x: 0, y: 0, by: 0 }, "out"],
	[0.1, { tw: 1 }], [0.24, { tw: -1 }], [0.4, { tw: 1 }],
	[0.3, { y: -76, sx: 0.94, sy: 1.08, br: 8, bx: 0, aLx: 50, aLy: 140, aRx: 350, aRy: 130, fLx: 142, fLy: 344, fRx: 256, fRy: 346, fLr: 26, fRr: -26, lidL: 0, lidR: 0, pr: 0.32, mo: 1, mc: 0, teeth: 0, bLy: -8, bRy: -11, lock: 0.85 }, "out"],
	[0.43, { by: 0 }], [0.64, { by: 50 }, "line"], [0.54, { y: 0, x: 16, sy: 1.08, sx: 0.94, fLy: 352, fRy: 352, ...pin("lidL", "lidR"), flop: 0 }, "in"],
	[0.64, { sy: 0.74, sx: 1.2, br: 0, bend: 0, fLx: 124, fRx: 280, fLy: 352, fRy: 352, fLr: 42, fRr: -42, kL: -0.7, kR: 0.7, aLx: 56, aLy: 258, aRx: 346, aRy: 258, hL: H.open, hR: H.open, lidL: 1, lidR: 1, mo: 0.4, mc: -0.6, teeth: 1, flop: 1, lock: 1.3 }, "line"],
	[0.72, { by: 42, sy: 1.0, sx: 1.0, flop: 0.5 }, "out"], [0.86, { by: 50, sy: 0.9, sx: 1.07, flop: 1, lidL: 1, lidR: 1 }, "in"], [0.7, { dizzy: 0, spin: 0, starP: 0, stars: 0 }], [0.72, { dizzy: 1 }, "hold"],
	[0.96, { lidL: 0, lidR: 0, stars: 1, mo: 0.3, mc: 0.2, mw: 36, teeth: 0, ms: 1, bLr: -14, bRr: 16, bLy: -3, bRy: -6, br: 5, bend: -8 }], [1.32, { spin: 800, starP: 380, stars: 1, br: -4, bend: 6, lidL: 0, lidR: 0 }, "line"],
	[1.38, { lidL: 1, lidR: 1, stars: 0 }], [1.39, { dizzy: 0 }, "hold"], [1.46, { lidL: 0.4, lidR: 0.45, pr: 0.5, px: -0.3, py: 0.7 }, "out"], [1.4, { slurp: 0, mo: 0.3, mw: 36, mc: 0.2, ms: 1 }], [1.5, { slurp: 1, mo: 0.42, mw: 18, mc: 0, ms: 0 }, "out"], [1.8, { slurp: 0.75, br: -2, bend: 4, flop: 0.95, lock: 1.3 }],
]);

const cr = { sy: 0.87, sx: 1.12, br: 0, bx: 0, bend: 0, hip: 0, y: 0, aLx: 92, aLy: 270, aRx: 306, aRy: 270, hL: H.fist, hR: H.fist, hLr: 0, hRr: 0, mo: 0.5, mc: 1, mw: 52, ms: 0, lidL: 0, lidR: 0, low: 0, bLy: -5, bRy: -8, fLx: 152, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, aLs: 1, aRs: -1 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, cr], [0.1, { fLx: 152, fRx: 244, sy: 1.12, sx: 0.9, y: -12, aLx: 72, aLy: 170, aRx: 330, aRy: 160, fLy: 360, fRy: 360, low: 0, lidL: 0, lidR: 0 }, "in"], [0.12, { hL: H.splay, hR: H.splay }],
	[0.34, { y: -62, sy: 1.02, sx: 0.98, aLx: 66, aLy: 104, aRx: 338, aRy: 92, fLx: 138, fLy: 346, fRx: 262, fRy: 342, fLr: 26, fRr: -30, br: 6, bend: -10, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 1 }, "out"],
	[0.56, { y: 0, sy: 1.06, sx: 0.94, fLx: 152, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: 0, bend: 0 }, "in"], [0.63, { sy: 0.86, sx: 1.13, aLx: 72, aLy: 150, aRx: 334, aRy: 140, low: 0.52, lidL: 0.5, lidR: 0.5 }, "out"], [0.72, { low: 0, lidL: 0, lidR: 0 }],
	[0.8, { sy: 1.04, sx: 0.97, bx: -8, br: -6, bend: 14, hip: 16, aLx: 60, aLy: 130, aRx: 338, aRy: 190 }], [0.98, { sy: 0.99, sx: 1.01, bx: 8, br: 4, bend: -12, hip: -16, aLx: 64, aLy: 210, aRx: 340, aRy: 112 }], [1.06, { hL: H.fist, hR: H.fist }], [1.2, cr],
]);
clips.talk = mk(1.0, { loop: true }, [
	[0, R("mo", "mw", "bx", "br", "bend", "hip", "aLx", "aLy", "aRx", "aRy", "hL", "hR", "hLr", "bLy", "bRy", "sy", "sx")],
	[0.08, { mo: 0.75, mw: 42 }], [0.18, { mo: 0.12, mw: 48 }], [0.28, { mo: 0.8, mw: 40 }], [0.4, { mo: 0.15, mw: 48 }], [0.52, { mo: 0.7, mw: 44 }], [0.64, { mo: 0.2 }], [0.76, { mo: 0.6, mw: 42 }], [0.9, { mo: 0.3, mw: 48 }],
	[0.2, { bx: -7, br: -9, bend: 14, hip: 10 }, "out"], [0.28, { aLx: 50, aLy: 180, hLr: 6, bRy: -13, aRx: 332, aRy: 126 }, "backOut"], [0.5, { bx: 7, br: 1, bend: -8, hip: -10 }], [0.58, { aLx: 72, aLy: 236, aRx: 344, aRy: 92, bLy: -6, bRy: -7 }, "backOut"], [0.78, { bx: 2, br: -4 }], ...blink(0.46),
]);

export default { id: "noodle", name: "Twirl", color: "#6fd0c4", view: [400, 400], rest, draw, joints, clips };
