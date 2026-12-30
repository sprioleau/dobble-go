/* Slice, the hero. A pizza slice (symbol 38): brave, a bit cocky, kind. Power: Clear out (one big sweep).
   One idea: a wedge with a quiff of crust, a blue headband and blue sneakers. Loose parts: headband tails, a cheese string, the soft tip. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";
import { pose as poseAt } from "../engine.mjs";

const CH = C.orange, CH_L = "#ffc83d", CH_D = "#e79500", CR = C.brown, CR_L = "#cf7a1c", CR_D = "#8c4500", PEP = C.red, PEP_D = "#d2501f", BAND = C.blue, BAND_D = "#1f5fe0", LID = "#e89200";
const H = K.HAND, PIV = [200, 360];

const SL_HL = 30, SL_HR = -55;
export const rest = {
	x: 0, y: 0, r: 0, tumble: 0, tw: 1,                     // whole figure: move, lean from the feet, tumble around the middle
	bx: -5, by: 0, br: 5, sx: 1, sy: 1, bend: -10, tip: 0, // body over planted feet: shift, lean, squash, spine curve, soft tip
	aLx: 86, aLy: 240, aLs: 1, aLf: 0, hL: H.fist, hLr: SL_HL,   // hands: wrist target, elbow side, in front of body 0/1, shape, extra turn
	aRx: 336, aRy: 124, aRs: -1, aRf: 0, hR: H.fist, hRr: SL_HR,
	fLx: 160, fLy: 360, fLr: 0, fRx: 250, fRy: 360, fRr: 0, kL: 1, kR: -1,
	faceX: 0, faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.03, lidR: 0.03, low: 0, px: 0.3, py: 0, cross: 0, pr: 0.56,
	bLy: -4, bLr: -8, bRy: -8, bRr: 10, mw: 50, mo: 0.24, mc: 0.95, ms: 0.5, teeth: 1, mx: 0, my: 0, blush: 0.5,
	drip: 0, dripL: 0, tail: 0, tailW: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	sw: 0, swA: 205, swB: 204, swR: 150, gl: 0, glR: 0, outfit: 0, hAbs: 0, // hAbs 1: hLr / hRr are the hands' angles on screen, not relative to the forearm
};

/* outfits: 0 his own look, 1 chef, 2 astronaut. Headband and sneakers change colour with them. */
const BANDS = [[BAND, BAND_D], [C.red, PEP_D], [C.red, PEP_D]], SHOES = [{}, { color: C.red, dark: PEP_D }, { color: "#eef1fa", dark: "#c9d0e6", sole: C.red }];
const SUIT = "#eef1fa", SUIT_D = "#c9d0e6";

function draw(q) {
	const [own, w1, w2] = worn(q.outfit), fit = w1 ? 1 : w2 ? 2 : 0, [BAND, BAND_D] = BANDS[fit];
	const p = Math.abs(q.tw) < 0.08 ? { ...q, tw: q.tw < 0 ? -0.08 : 0.08 } : q; // never quite edge-on: keep a sliver
	const warp = (x, y) => { const t = (306 - y) / 236, u = K.clamp((y - 236) / 70); return [200 + (x + p.bend * t * Math.abs(t) + p.tip * u * u - 200) * p.tw, y + Math.abs(p.tip) * u * u * 0.12]; };
	const tk = Math.max(0.04, Math.abs(p.tw)), frontOp = K.clamp(p.tw * 7), hx = (x) => 200 + (x - 200) * p.tw, aLx = hx(p.aLx), aRx = hx(p.aRx);
	const W = (d) => K.tp(warp, d);
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body);
	/* legs and shoes: in the root space, so feet stay put while the body moves over them */
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 0.98 }, [189, 291], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 1.04 }, [213, 291], p.kR]];
	let legs = "", shoes = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), h = toRoot(...warp(...hip)); legs += K.limb(h[0], h[1], a[0], a[1], { len: 50, side, width: 11, color: w2 ? SUIT : CH, end: K.intoShoe(o) }).svg; shoes += K.shoe(fx, fy, { ...o, ...SHOES[fit] }); }
	/* arms */
	const shL = warp(133, 192), shR = warp(275, 190);
	const armL = K.limb(shL[0], shL[1], aLx, p.aLy, { len: 80, side: p.aLs, color: CH }), armR = K.limb(shR[0], shR[1], aRx, p.aRy, { len: 80, side: p.aRs, color: CH });
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	const gL = K.glove(aLx, p.aLy, { r: (p.hAbs ? 0 : armL.angle) + p.hLr, flip: -1, hand: p.hL }), gR = K.glove(aRx, p.aRy, { r: (p.hAbs ? 0 : armR.angle) + p.hRr, flip: 1, hand: p.hR });
	/* headband tails, behind the body */
	const knot = warp(110, 119);
	const tailD = (len, a, wave, wd) => {
		const r = (a + p.tail) * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r), nx = -dy, ny = dx, q = (t, o) => [knot[0] + dx * len * t + nx * (o + Math.sin(t * 3.4 + wave) * (7 + p.tailW * 9) * t), knot[1] + dy * len * t + ny * (o + Math.sin(t * 3.4 + wave) * (7 + p.tailW * 9) * t)];
		const a1 = q(0.5, -wd * 0.4), a2 = q(1, -wd / 2), m = q(0.84, 0), b2 = q(1, wd / 2), b1 = q(0.5, wd * 0.4), s = (v) => `${n(v[0])} ${n(v[1])}`;
		return `M${s(knot)}Q${s(a1)} ${s(a2)}L${s(m)}L${s(b2)}Q${s(b1)} ${s(knot)}Z`;
	};
	const tails = shape(tailD(60, 160, 0.6 + p.tailW, 14), BAND) + shape(tailD(46, 128, 2.2 + p.tailW, 13), BAND, { inside: `<path d="${tailD(46, 128, 2.2 + p.tailW, 13)}" fill="${BAND_D}" opacity="0.55"/>` });
	/* cheese body */
	const cheese = W("M118 95L286 95C297 96 302 108 299 120C290 184 256 258 220 298C212 309 194 310 186 299C150 258 117 184 107 120C104 108 109 96 118 95Z");
	const pep = (x, y, r, rot) => `<path d="${W(K.ell(x, y, r, r * 0.94, rot))}" fill="${PEP}" stroke="${INK}" stroke-width="${IN}"/><path d="${W(K.ell(x - r * 0.3, y - r * 0.25, r * 0.2, r * 0.17))}${W(K.ell(x + r * 0.34, y + r * 0.3, r * 0.17, r * 0.15))}${W(K.ell(x + r * 0.2, y - r * 0.42, r * 0.11, r * 0.1))}" fill="${PEP_D}"/>`;
	const inside = `<path d="${W("M330 60L330 330L180 330C236 276 276 196 286 90Z")}" fill="${CH_D}"/>`
		+ `<path d="${W("M124 150C128 182 138 212 152 238")}" fill="none" stroke="${CH_L}" stroke-width="7" stroke-linecap="round"/><path d="${W("M160 252L164 259")}" fill="none" stroke="${CH_L}" stroke-width="7" stroke-linecap="round"/>`
		+ pep(137, 158, 13.5, -10) + pep(262, 212, 11.5, 15) + pep(201, 266, 12.5, 0)
		+ `<path d="${W("M92 119C150 96 254 96 312 119L312 132C254 110 150 110 92 132Z")}" fill="${BAND}"/><path d="${W("M250 100L320 110L320 140L262 118Z")}" fill="${BAND_D}"/>` + line(W("M92 132C150 110 254 110 312 132"));
	const crustD = W("M99 119C84 114 84 94 98 86C150 53 250 50 300 82C318 92 320 112 306 119C297 123 290 119 284 115C250 97 154 97 120 115C114 119 107 122 99 119Z");
	const crust = shape(crustD, CR, { inside: `<path d="${W("M262 40L340 40L340 140L290 140C298 110 290 86 262 66Z")}" fill="${CR_D}"/><path d="${W("M112 96C140 78 170 71 198 70")}" fill="none" stroke="${CR_L}" stroke-width="7" stroke-linecap="round"/><path d="${W("M214 70L224 70.5")}" fill="none" stroke="${CR_L}" stroke-width="7" stroke-linecap="round"/>` })
		+ line(W("M236 84C242 82 247 83 251 86M150 91C154 88 159 87 163 88"), IN, CR_D);
	/* the cheese string under the far end of the crust: filled as one with the body, lined only where it shows */
	const dl = 40 + p.dripL, d0 = warp(289, 128), sway = Math.sin(K.clamp(p.drip, -60, 60) * Math.PI / 180) * dl * 0.9;
	const dq = (along, across) => { const t = along / dl, k = t > 0 ? t * t : 0; return `${n(d0[0] + across - sway * k)} ${n(d0[1] + along - Math.abs(sway) * k * 0.28)}`; };
	const dripD = `M${dq(-24, -12)}C${dq(dl * 0.3, -9)} ${dq(dl * 0.5, -3.6)} ${dq(dl * 0.66, -5)}C${dq(dl * 0.8, -8.5)} ${dq(dl, -8)} ${dq(dl, 0)}C${dq(dl, 8)} ${dq(dl * 0.8, 8.5)} ${dq(dl * 0.66, 5)}C${dq(dl * 0.5, 3.6)} ${dq(dl * 0.3, 8)} ${dq(-24, 10)}`;
	const drip = `<path d="${dripD}Z" fill="${CH_D}"/><path d="${dripD}" fill="none" stroke="${INK}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const knotS = shape(K.ell(knot[0] - 1, knot[1] + 1, 8, 9.5, -18), BAND);
	/* face */
	const fc = (x, y) => { const q = warp(x + p.faceX, y); return [q[0], q[1] + p.faceY]; };
	const eL = fc(184 + p.eLx, 168 + p.eLy), eR = fc(230 + p.eRx, 166 + p.eRy), mo = fc(211 + p.mx, 222 + p.my), tw = p.bend * 0.12;
	const blush = (y) => (own ? p.blush : p.blush * K.clamp((238 - y) / 6)), browY = (y) => (w2 ? Math.max(y, 121) : y);   // cheeks never tint the apron or the belt; brows stay under the helmet
	const eyeO = { bare: 1, skin: LID, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy, spin: p.spin };
	const face = `<g opacity="${n(frontOp)}">` + K.cheek(eL[0] - 20 * p.tw, eL[1] + 37, { op: blush(eL[1] + 37), rx: 10 * tk, ry: 6.5, color: C.red }) + K.cheek(eR[0] + 12 * p.tw, eR[1] + 37, { op: blush(eR[1] + 37), rx: 7.5 * tk, ry: 6, color: C.red })
		+ K.eye(eL[0], eL[1], { ...eyeO, rx: 21.5 * tk, ry: 28, r: -3 + tw, lid: p.lidL, px: p.px + p.cross })
		+ K.eye(eR[0], eR[1], { ...eyeO, rx: 19.5 * tk, ry: 26.5, r: 3 + tw, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 })
		+ K.brow(eL[0] - 1, browY(eL[1] - 37 + p.bLy), { w: 30 * tk, r: p.bLr + tw, arch: 4 }) + K.brow(eR[0] + 1, browY(eR[1] - 36 + p.bRy), { w: 27 * tk, r: p.bRr + tw, arch: 4 })
		+ K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: tw - 2 }) + `</g>`;
	const back = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(cheese, "#f3c36b", { inside: `<path d="${W("M330 60L330 330L180 330C236 276 276 196 286 90Z")}" fill="#e0a94e"/><path d="${W("M92 119C150 96 254 96 312 119L312 132C254 110 150 110 92 132Z")}" fill="${BAND}"/>${line(W("M92 132C150 110 254 110 312 132"))}<path d="${W(K.ell(170, 170, 9, 7))}${W(K.ell(214, 214, 7, 5.5))}${W(K.ell(226, 150, 6, 5))}${W(K.ell(196, 256, 5, 4))}" fill="#d09a45"/>` }) + `</g>`;
	/* chef: tall hat and a waist apron. Astronaut: helmet with the visor up, belt with buttons, backpack */
	const toque = shape(W("M157 50C116 50 112 4 150 4C158 -20 206 -26 224 -6C254 -20 290 14 258 46Z"), K.WHITE, { inside: `<path d="${W("M232 -30L300 -30L300 60L226 60C250 40 250 10 232 -8Z")}" fill="#dcdff0"/>` + line(W("M184 40C182 30 180 24 176 18M222 38C223 28 226 22 230 16")) })
		+ shape(W("M153 80C151 66 152 54 156 42C190 30 224 28 258 38C262 50 263 62 262 76C228 64 188 66 153 80Z"), K.WHITE, { inside: `<path d="${W("M238 20L280 20L280 90L240 90C244 70 243 50 238 20Z")}" fill="#dcdff0"/>` });
	const apron = `<g opacity="${n(frontOp)}">` + shape(W("M152 244C184 253 224 252 254 241C260 264 264 284 266 303C228 317 180 318 142 306C144 286 147 266 152 247Z"), K.WHITE, { inside: `<path d="${W("M242 230L280 230L280 330L240 330C246 300 246 262 242 230Z")}" fill="#dcdff0"/><path d="${W("M130 297C180 311 228 310 280 294L280 330L130 330Z")}" fill="${C.red}"/>` })
		+ shape(W("M190 272C200 274 212 274 222 272L220 290C212 295 200 295 192 291Z"), C.red, { line: IN }) + `</g>`;
	const apronB = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(cheese, "none", { inside: `<path d="${W("M100 236C170 256 236 256 310 234L310 250C236 270 170 270 100 252Z")}" fill="${K.WHITE}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M100 252C140 262 170 264 184 264C188 280 192 296 192 330L100 330ZM310 250C270 260 244 263 226 264C221 280 218 296 218 330L310 330Z")}" fill="${K.WHITE}" stroke="${INK}" stroke-width="${IN}"/>` }) + `</g>`;
	const bowB = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(W("M203 256C196 268 188 282 178 292L192 296C200 284 204 272 205 262C208 274 214 284 222 294L234 288C222 278 212 266 207 256Z"), K.WHITE, { line: IN }) + shape(W("M205 257C186 236 164 238 166 254C166 272 188 272 205 257C222 272 246 272 246 254C246 238 224 236 205 257Z"), K.WHITE) + shape(W(K.ell(205, 257, 7, 7)), C.red, { line: IN }) + `</g>`;
	const packD = W("M124 150L284 150C296 150 300 158 300 168L292 244C290 256 284 262 274 262L136 262C126 262 120 256 118 244L108 168C108 158 112 150 124 150Z");
	const pack = shape(packD, SUIT, { inside: `<path d="${W("M100 226L310 226L310 280L100 280Z")}" fill="${SUIT_D}"/>` + line(W("M100 226L310 226")) });
	const packB = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(packD, SUIT, { inside: `<path d="${W("M100 226L310 226L310 280L100 280Z")}" fill="${SUIT_D}"/>` + line(W("M100 226L310 226M160 176L248 176")) }) + `</g>`;
	const dome = shape(W("M84 126C58 44 128 20 203 20C280 20 344 46 318 124C314 134 304 132 296 126C250 104 154 104 106 128C98 134 88 134 84 126Z"), SUIT, { inside: `<path d="${W("M262 10L350 10L350 150L292 150C306 100 300 50 262 30Z")}" fill="${SUIT_D}"/>` })
		+ `<g opacity="${n(frontOp)}">` + shape(W("M112 88C106 60 150 42 203 42C256 42 300 58 294 86C292 98 284 98 274 94C230 80 176 80 132 95C122 99 114 98 112 88Z"), C.blue, { inside: `<path d="${W("M250 30L310 30L310 110L262 110C274 84 270 58 250 40Z")}" fill="#1f5fe0"/><path d="${W("M134 76C142 66 154 60 168 57")}" fill="none" stroke="${K.WHITE}" stroke-width="7" stroke-linecap="round"/>` }) + `</g>`
		+ shape(W(K.ell(94, 116, 14, 17)) + W(K.ell(309, 114, 14, 17)), C.red);
	const suit = shape(cheese, "none", { inside: `<path d="${W("M100 232C170 256 236 256 310 230L310 330L100 330Z")}" fill="${SUIT}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M242 250Q276 243 310 230L310 330L196 330C224 300 238 276 242 250Z")}" fill="${SUIT_D}"/>` + line(W("M100 232C170 256 236 256 310 230M150 262C176 270 230 270 256 261")) });
	const belt = `<g opacity="${n(frontOp)}">` + shape(W("M184 250L226 250C231 250 233 252 233 257L230 280C229 285 227 287 222 287L188 287C183 287 181 285 180 280L177 257C177 252 179 250 184 250Z"), "#aeb9d6", { inside: `<path d="${W(K.ell(194, 269, 5.5, 5.5))}" fill="${C.red}"/><path d="${W(K.ell(216, 269, 5.5, 5.5))}" fill="${C.blue}"/>` }) + `</g>`;
	/* zap: a dark flash with the bones showing */
	const zap = `<g opacity="${n(p.zap)}"><path d="${cheese}" fill="${INK}"/><path d="${crustD}" fill="${INK}"/><path d="${W("M204 240C201 256 206 276 203 296M204 250C197 245 188 246 182 252M204 250C211 245 220 246 226 252M204 265C198 261 192 262 188 267M204 265C210 261 216 262 220 267M204 280C200 277 197 278 195 281M204 280C208 277 211 278 213 281M120 104C160 84 244 84 286 104")}${W(K.ell(137, 158, 12.5, 12))}${W(K.ell(262, 212, 10.5, 10))}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round"/></g>`;
	const bodyG = joint(...PIV, body,
		wear(pack, w2) + layer(armL.to((p.hAbs ? 0 : armL.angle) + p.hLr), 1 - p.aLf) + layer(armR.to((p.hAbs ? 0 : armR.angle) + p.hRr), 1 - p.aRf) + wear(tails, 1 - w2)
		+ shape(cheese, CH, { inside }) + back + wear(apronB, w1) + wear(suit, w2) + drip + crust + wear(knotS, 1 - w2) + zap + wear(apron + bowB + toque, w1) + wear(packB + belt + dome, w2) + face
		+ layer(armL.to((p.hAbs ? 0 : armL.angle) + p.hLr), p.aLf) + layer(armR.to((p.hAbs ? 0 : armR.angle) + p.hRr), p.aRf) + gL + gR);
	/* effects ride with the figure but do not tumble */
	const top = toRoot(...warp(205, 70)), cx = 200 + p.x, cy = 360 + p.y;
	const fx = K.swoosh(cx + p.bx, cy - 118, { r: p.swR, ry: p.swR * 0.42, a0: p.swA, a1: p.swB, op: p.sw, width: 30 })
		+ K.orbit(top[0] + p.x, top[1] + p.y - 6, { op: p.stars, phase: p.starP, rx: 70 }) + K.zzz(top[0] + p.x + 80, top[1] + p.y - 4, { op: p.zzz, t: p.zt })
		+ K.sparks(cx, cy - 165, { op: p.sparks, phase: p.sparkP, r: 150, ry: 150 }) + K.qmark(top[0] + p.x + 122, top[1] + p.y - 26, { op: p.q, s: 1.8, r: 14 })
		+ K.glint(...(([gx, gy]) => [gx + p.x, gy + p.y])(toRoot((aLx + aRx) / 2 - 6, (p.aLy + p.aRy) / 2 - 4)), { t: p.gl, rot: p.glR, R: 26 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 78, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 205, { r: p.tumble }, legs + shoes + bodyG)) + fx;
}

/* ---------- clips ---------- */
const top = (p) => p.x + p.bx + p.br * 4 + p.bend;
const spring = {
	drip: { drive: top, k: 150, c: 6.5, gain: -1.3, max: 48 },
	dripL: { drive: (p) => p.y + p.by, k: 190, c: 8, gain: 0.5, max: 16 },
	tail: { drive: (p) => top(p) + 0.8 * (p.y + p.by), k: 100, c: 6.5, gain: -1.7, max: 85 },
	tailW: { drive: (p) => top(p) + p.y, k: 260, c: 5, gain: 0.07, max: 1.6 },
	tip: { drive: (p) => p.x + p.bx, k: 210, c: 8, gain: 0.6, max: 14 },
};
const step = ["hL", "hR", "aLf", "aRf", "hAbs"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];
const clips = {};
const HL_COVER = -8, HR_COVER = 188; // extra hand turn so the flat hands lie across the eyes

/* Ready: he bounces on his toes like a boxer waiting for the bell, fists up and clear of the body, then a quick one-two pump of the high fist and a glance at the opponent. */
clips.idle = mk(2.6, { loop: true }, [
	[0, { sy: 1, sx: 1, by: 0, bx: -5, br: 5, bend: -10, aLx: 86, aLy: 240, aRx: 336, aRy: 124 }],
	[0.3, { sy: 0.97, sx: 1.03, bend: -8, aLy: 246, aRy: 130 }], [0.6, { sy: 1.03, sx: 0.975, bend: -12, aLy: 234, aRy: 116 }, "out"],
	[0.9, { sy: 0.97, sx: 1.03, bend: -8, aLy: 246, aRy: 130 }], [1.2, { sy: 1.03, sx: 0.975, bend: -12, aLy: 234, aRy: 116, bx: -5, br: 5 }, "out"],
	[1.45, { sy: 0.96, sx: 1.04, bx: 0, br: 8, bend: -6, aRx: 318, aRy: 176, aLx: 92, aLy: 246 }],
	[1.58, { sy: 1.04, sx: 0.97, aRx: 338, aRy: 102, bend: -13 }, "out"], [1.72, { aRx: 322, aRy: 168, sy: 0.98, sx: 1.02 }], [1.84, { aRx: 338, aRy: 106, sy: 1.03, sx: 0.975 }, "out"],
	[2.2, { bx: -5, br: 5, bend: -10, sy: 0.98, sx: 1.02, aRx: 336, aRy: 126, aLx: 86, aLy: 242 }],
	...blink(0.75),
	[1.3, { px: 0.3, py: 0, bRy: -8, ms: 0.5 }], [1.42, { px: -0.3, py: 0.05, bRy: -14, ms: 1.4 }, "out"], [2.05, { px: -0.3, py: 0.05, bRy: -14, ms: 1.4 }], [2.2, { px: 0.3, py: 0, bRy: -8, ms: 0.5 }, "out"],
	[1.5, { fRr: 0 }], [1.58, { fRr: -15 }, "out"], [1.66, { fRr: 0 }, "in"], [1.78, { fRr: -15 }, "out"], [1.86, { fRr: 0 }, "in"],
]);

/* Clear out: a two-handed swing, like sweeping the table with an invisible broom. He coils low and back, both fists together well clear of the bandana knot,
   and the sweep itself starts to show: a glint grows on the fists and a white arc builds behind them. The pose keeps creeping back to the last frame. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.5, t1: 1, amp: 2, hz: 15, grow: 1 }, { p: "aLy", t0: 0.5, t1: 1, amp: 3.2, hz: 15, grow: 1, phase: 1 }, { p: "aRy", t0: 0.5, t1: 1, amp: 3.2, hz: 15, grow: 1, phase: 1.4 }] }, [
	[0.1, { bx: 4, br: 9, sy: 0.96, sx: 1.04, px: 0.9, aLx: 150, aLy: 250, aRx: 296, aRy: 256 }],
	[0.2, { lidL: 0.03, lidR: 0.03, bLr: -6, bRr: 10, bLy: 0, bRy: -5, mo: 0, mc: 0.75, teeth: 0, mw: 46, ms: 1, hR: H.fist }],
	[0.3, { aLx: 124, aLy: 262, aRx: 236, aRy: 290, hRr: 0 }],
	[0.48, { bx: -22, br: -6, bend: -17, sy: 0.93, sx: 1.07, aLx: 86, aLy: 226, hLr: 0, aLs: 1, aRx: 110, aRy: 242, aRs: 0, fRr: -18, fRx: 247,
		bLr: 17, bRr: -15, bLy: 6, bRy: 5, lidL: 0.22, lidR: 0.22, low: 0.25, mo: 0.42, mc: 0.9, teeth: 1, mw: 52, ms: 0.3, py: 0, gl: 0, glR: 0, sw: 0, swA: 204 }, "backOut"],
	[1.0, { bx: -30, br: -10, bend: -24, sy: 0.9, sx: 1.1, aLx: 76, aLy: 216, aRx: 100, aRy: 232, gl: 1, glR: 90, sw: 0.7, swA: 140, fRr: -24 }, "line"],
]);

clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.001, { swA: 205 }, "hold"],
	[0.033, { bx: -10, br: -1, bend: -6, aLx: 88, aLy: 250, aRx: 110, aRy: 264, sw: 0.95, swB: 150, mo: 1, mw: 44, mc: 0.3, teeth: 0, lidL: 0, lidR: 0, low: 0.1, fRy: 352, fRx: 252, fRr: -8, sy: 0.96, sx: 1.04, gl: 0.5 }, "in"],
	[0.067, { bx: 16, br: 9, bend: 12, aLx: 172, aLy: 300, aRx: 196, aRy: 304, swB: 84, gl: 0 }, "line"],
	[0.1, { bx: 32, br: 15, bend: 17, aLx: 276, aLy: 288, aRx: 300, aRy: 276, sy: 1.05, sx: 0.95, swB: 14, swA: 196, fRx: 266, fRy: 360, fRr: 0 }, "line"],
	[0.167, { bx: 42, br: 19, bend: 9, aLx: 374, aLy: 172, aRx: 394, aRy: 152, hLr: 0, swB: -34, swA: 120, sw: 0.9 }, "out"],
	[0.3, { bx: 30, br: 12, bend: 3, aLx: 326, aLy: 176, aRx: 344, aRy: 158, sy: 1, sx: 1, sw: 0, swA: 20, swB: -40, mo: 0.5, mc: 0.95, teeth: 1, mw: 50 }],
	[0.34, { swA: 205, swB: 204, glR: 0 }, "hold"],
	[0.5, { bx: 28, br: 11, bend: -2, aLx: 322, aLy: 184, aRx: 340, aRy: 166, mo: 0, mc: 0.8, ms: 1.5, teeth: 0, bRy: -11, bRr: 10, bLr: 6, bLy: 2, lidL: 0.25, lidR: 0.25, low: 0, px: -0.2, py: 0.05, fRx: 266, fRy: 360 }],
	[0.63, { aLx: 236, aLy: 296, aRx: 322, aRy: 232, hR: H.open, hRr: -40, aRs: -0.6, fRx: 254, fRy: 353 }], [0.75, { aLx: 86, aLy: 240, hLr: SL_HL }],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: -10, br: -6, bend: 12, sx: 1.12, sy: 0.89, lidL: 1, lidR: 1, low: 0, mo: 0.5, mc: -0.7, mw: 44, teeth: 1, ms: 0, bLr: -18, bRr: 20, bLy: -4, bRy: -6,
		aLx: 104, aLy: 214, hL: H.splay, hLr: 0, aRx: 330, aRy: 176, hR: H.splay, hRr: 0, aRs: 0.6 }, "out"],
	[0.17, { bx: -22, br: -13, bend: -14, sx: 0.95, sy: 1.05, aLx: 82, aLy: 186, aRx: 320, aRy: 146, fRy: 349, fRx: 236, fRr: -22 }],
	[0.32, { bx: 5, br: 5, bend: 6, sx: 1.03, sy: 0.97, fRy: 360, fRx: 240, fRr: 0, lidL: 0.3, lidR: 0.3, low: 0, mo: 0.15, mc: -0.3, teeth: 0, aLx: 122, aLy: 240, aRx: 310, aRy: 232, bLr: -6, bRr: 10 }],
	[0.44, { bx: -2, br: 1, bend: -9, sx: 1, sy: 1, hL: H.fist, hR: H.open, aLx: 86, aLy: 240, hLr: SL_HL, aRs: -1, hRr: -58 }],
]);

clips.hitSpin = mk(1.5, { shake: [{ p: "bx", t0: 1.36, t1: 1.48, amp: 3, hz: 12, decay: 0.6 }] }, [
	[0.08, { sy: 1.08, sx: 0.93, lidL: 0, lidR: 0, pr: 0.4, mo: 0.3, mw: 26, mc: 0, ms: 0, bLy: -8, bRy: -10, aLx: 96, aLy: 220, aRx: 320, aRy: 215, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0 }],
	[0.1, { tw: 1, y: 0 }], [0.24, { tw: -1 }], [0.36, { tw: 1 }], [0.48, { tw: -1 }], [0.6, { tw: 1 }], [0.74, { tw: -1 }], [0.92, { tw: 1 }, "out"],
	[0.3, { y: -22, aLx: 60, aLy: 184, aRx: 345, aRy: 180, aRs: 0.3, fLx: 188, fRx: 214, br: 0, bend: 0 }, "out"], [0.72, { y: -22, fLx: 188, fRx: 214 }],
	[0.9, { y: 0, fLx: 158, fRx: 250, sy: 1.04, sx: 0.96, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend") }, "in"], [0.96, { sy: 0.86, sx: 1.15, ...pin("bx", "fRy") }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.25, mw: 34, mc: -0.2, ms: -1, bLr: -16, bRr: 18 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.02, { fRy: 353 }], [1.08, { sy: 1.03, sx: 0.97, bx: 14, br: 9, bend: 10, fRx: 264, fRy: 360, aLx: 110, aLy: 160, aRx: 330, aRy: 236 }],
	[1.22, { bx: -13, br: -8, bend: -14, aLx: 88, aLy: 240, aRx: 312, aRy: 150, ms: 1.2, mc: 0.1, sy: 1, sx: 1 }],
	[1.36, { bx: 5, br: 5, bend: 2, aLx: 122, aLy: 232, aRx: 312, aRy: 232, mo: 0, fRx: 264, fRy: 360, hL: H.fist, hR: H.open }], [1.43, { fRx: 250, fRy: 354 }],
]);

clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.28, t1: 1.46, amp: 3, hz: 11, decay: 0.6 }] }, [
	[0.25, { lidL: 0.55, lidR: 0.6, bLr: -14, bRr: 18, bLy: 2, bRy: 0, px: 0.1, py: 0.3, sy: 0.97, sx: 1.03, bend: 0, br: 4, aLx: 124, aLy: 262, hL: H.open, hLr: -40, aRx: 298, aRy: 262, mc: 0.1, ms: 0, mo: 0, mw: 46 }],
	[0.5, { mo: 0.9, mw: 30, mc: 0, lidL: 0.92, lidR: 0.92, bend: -12, br: 0, sy: 1.03, sx: 0.97, aLx: 110, aLy: 240, aRx: 312, aRy: 240 }], [0.72, { mo: 0.9, bend: -12 }],
	[0.9, { mo: 0, mw: 36, mc: 0.2, lidL: 1, lidR: 1, br: 8, bend: 10, bx: 6, sy: 0.94, sx: 1.06, aLx: 128, aLy: 272, aRx: 296, aRy: 272, by: 0 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.06, { br: 14, bend: 22, bx: 11, by: 3, y: 0, ...pin("pr", "hRr", "hLr", "lidL", "lidR", "bLy", "bRy", "mo", "mw", "mc", "aLx", "aLy", "aRx", "aRy", "sy", "sx", "px", "py") }, "in"],
	[1.13, { br: -4, bend: -14, bx: -4, by: 0, y: -13, sy: 1.1, sx: 0.92, lidL: 0, lidR: 0, pr: 0.36, bLy: -10, bRy: -12, mo: 0.35, mw: 30, mc: -0.2, aLx: 86, aLy: 156, aRx: 336, aRy: 150, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aRs: 0.4, px: 0.1, py: 0 }, "out"],
	[1.22, { y: 0, sy: 0.94, sx: 1.06 }, "in"], [1.32, { sy: 1, sx: 1, lidL: 0.03, lidR: 0.03, pr: 0.56, mo: 0, mc: 0.5, mw: 44, aLx: 130, aLy: 240, aRx: 306, aRy: 240 }], [1.38, { hL: H.fist, hR: H.open, aRs: -1 }],
]);

/* Swap: he squeezes his eyes shut and when they open, eyes and mouth have traded places. The mouth, up on his forehead, says "?!" out loud while the eyes look up at it; he shrugs. */
clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.9, t1: 1.0, amp: 4, hz: 12 }] }, [
	[0.1, { sy: 0.94, sx: 1.06, lidL: 1, lidR: 1, low: 0, mw: 30, mc: 0, ms: 0, eLy: 0, eRy: 0, my: 0, mo: 0, teeth: 0 }],
	[0.133, { eLy: 55, eRy: 55, my: -56 }, "hold"], [0.15, { lidL: 1, lidR: 1, mw: 30, mo: 0, teeth: 0 }],
	[0.2, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, mw: 56, mo: 0.7, mc: -0.1, teeth: 1, pr: 0.4, py: -0.2, px: 0, bLy: -4, bRy: -8, bLr: -14, bRr: 16 }, "backOut"],
	[0.26, { q: 0, sy: 1, sx: 1 }], [0.36, { q: 1, py: -1, cross: 0.4 }, "backOut"],
	[0.4, { aLx: 86, aLy: 240, aRx: 336, aRy: 124, ...pin("hLr", "hRr", "aRs") }],
	[0.5, { aLx: 92, aLy: 176, hL: H.splay, hLr: -40, aRx: 328, aRy: 170, hR: H.splay, hRr: 30, aRs: -0.5, sy: 1.04, sx: 0.97, bend: -4, br: 2 }, "backOut"],
	[0.5, { mo: 0.7, mw: 56, ms: 0 }], [0.58, { mo: 0.25, mw: 44, ms: 1.5 }], [0.66, { mo: 0.75, mw: 58, ms: -1 }], [0.74, { mo: 0.3, mw: 46, ms: 1.5 }], [0.82, { mo: 0.7, mw: 56, ms: 0 }],
	[0.56, { px: 0, cross: 0.4 }], [0.66, { px: 0.6, cross: 0 }], [0.76, { px: -0.6 }], [0.86, { px: 0, py: -1 }],
	[0.62, { aLx: 86, aLy: 190, aRx: 334, aRy: 184, sy: 0.98, sx: 1.02, bend: -14, br: 7 }], [0.76, { aLx: 92, aLy: 172, aRx: 336, aRy: 124, sy: 1.04, sx: 0.97, bend: -4, br: 2 }], [0.88, { aLx: 90, aLy: 180, aRx: 330, aRy: 174 }],
	[0.88, pin("lidL", "lidR", "sy", "sx", "mw", "mo", "teeth")],
	[0.96, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, eLy: 55, eRy: 55, my: -56, q: 1, mo: 0, mw: 30, teeth: 0 }],
	[0.99, { eLy: 0, eRy: 0, my: 0, q: 0 }, "hold"], [1.01, { lidL: 1, lidR: 1 }],
	[1.08, { sy: 1.06, sx: 0.95, lidL: 0, lidR: 0, py: 0, pr: 0.56, mw: 44, mc: 0.2, bLy: -6, bRy: -9 }, "backOut"], [1.14, { sy: 1, sx: 1 }],
	...blink(1.24, 0, 0.14), [1.14, { aLx: 92, aLy: 178, aRx: 328, aRy: 172 }], [1.26, { aLx: 104, aLy: 226, aRx: 322, aRy: 222 }], [1.3, { hL: H.fist, hR: H.open }], [1.36, { mc: 0.75, ms: 1, mw: 46, hRr: -58, hLr: SL_HL, aRs: -1 }],
]);

/* Spotlight: too bright. Eyes screw shut, both hands slap flat over them, he twists away from the light. Then one hand lifts for a peek, the eye squints out, and he blinks it off. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.8, amp: 1.2, hz: 9 }] }, [
	[0.07, { lidL: 1, lidR: 1, low: 0, br: -2, bx: -10, bend: -14, sy: 0.95, sx: 1.05, mo: 0.4, mc: -0.6, teeth: 1, mw: 44, ms: 0, bLr: -18, bRr: 20, bLy: 2, bRy: 0, aLx: 112, aLy: 226, aRx: 318, aRy: 206, hL: H.flat, hR: H.flat, faceX: -3 }, "out"],
	[0.1, { aLf: 1, aRf: 1, hAbs: 1, hLr: -14, hRr: 196 }, "hold"],
	[0.2, { aLx: 138, aLy: 176, hLr: HL_COVER, aLs: -1.5, aRx: 262, aRy: 172, hRr: HR_COVER, aRs: 1.5, br: -4, bx: -16, bend: -20, sy: 1, sx: 1, faceX: -6, fRr: -16, tw: 0.9 }, "backOut"],
	[0.8, { aLx: 138, aLy: 176, aRx: 262, aRy: 172, br: -5, bx: -18, bend: -22, mo: 0.4, tw: 0.9 }],
	[0.84, pin("lidR", "px", "py", "pr", "low", "hRr", "mw", "mc")],
	[0.94, { aRx: 272, aRy: 134, hRr: HR_COVER - 14, lidR: 0.3, low: 0.26, px: 0.9, py: -0.2, pr: 0.32, mo: 0.15, mw: 34, mc: -0.8 }, "backOut"], [1.1, { aRx: 272, aRy: 136, lidR: 0.3, low: 0.26, lidL: 1 }],
	[1.16, { aLf: 0, aRf: 0, hL: H.open, hR: H.open, hAbs: 0, hLr: -30, hRr: -30 }, "hold"],
	[1.14, pin("aLs", "aRs", "bend", "tw", "bx", "br", "aLx", "aLy")], [1.24, { aLs: 1, aRs: -1, aLx: 122, aLy: 238, aRx: 310, aRy: 234, br: 4, bx: -6, bend: -10, lidL: 0.5, lidR: 0.5, low: 0.2, mo: 0, mc: -0.2, teeth: 0, hRr: -58, hLr: SL_HL, faceX: 0, fRr: 0, tw: 1 }],
	[1.3, { lidL: 1, lidR: 1, low: 0 }], [1.36, { lidL: 0.3, lidR: 0.3 }], [1.4, { hL: H.fist }], [1.42, { lidL: 1, lidR: 1 }], [1.48, { lidL: 0.03, lidR: 0.03, pr: 0.56, mc: 0.6 }],
]);

const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
/* Jitter: he is thrown between two zigzag poses (one arm up, one down, then the other way; bandana on end) while the shock runs.
   Only two held X-ray flashes: inside is a little fishbone and two pepperoni rings. Then he fizzles and droops. */
const jA = { aLx: 66, aLy: 104, aRx: 330, aRy: 232, aLs: 0.5, aRs: -0.5, bend: -14, br: -6, fLx: 146, fRx: 262, fLr: 14, fRr: -14, eLy: -3, eRy: 3 };
const jB = { aLx: 72, aLy: 236, aRx: 338, aRy: 100, aLs: -0.5, aRs: 0.5, bend: 14, br: 6, fLx: 176, fRx: 232, fLr: -8, fRr: 8, eLy: 3, eRy: -3 };
const jRows = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.06 + i * 0.115, a = i % 2 ? jB : jA; return [[+t.toFixed(3), a, "out"], [+(t + 0.07).toFixed(3), a]]; });
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: 1.57 }, { p: "x", t0: 0.98, t1: 1.12, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.06, { y: -10, sy: 1.12, sx: 0.92, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, lidL: 0, lidR: 0, pr: 0.3, px: 0, mo: 0.55, teeth: 1, mw: 54, mc: 0, ms: 0, bLy: -10, bRy: -12, bLr: 0, bRr: 0, sparks: 1, sparkP: 0, tail: 68, tailW: 1 }, "out"],
	...jRows, ...flashes("zap"),
	[0.84, { sparks: 1, sparkP: 260, y: -10, sy: 1.12, sx: 0.92, tail: 68, tailW: 1, mo: 0.55, pr: 0.3, lidL: 0, lidR: 0, ...pin("cross", "mw", "teeth", "mc", "bLy", "bRy", "bLr", "bRr", "hLr", "hRr") }, "line"], [0.88, { sparks: 0 }], [0.9, { sparkP: 0 }, "hold"],
	[0.96, { y: 0, sy: 0.9, sx: 1.1, bend: 12, br: 8, aLx: 122, aLy: 272, aRx: 300, aRy: 272, aRs: -1, aLs: 1, hL: H.open, hR: H.open, hLr: -40, hRr: -58, lidL: 0.6, lidR: 0.6, pr: 0.5, cross: 0.35, mo: 0.2, mw: 30, mc: -0.3, teeth: 0, fLx: 160, fRx: 248, fLr: 0, fRr: 0, eLy: 0, eRy: 0, bLr: -16, bRr: 18, bLy: 0, bRy: -3, tail: -40, tailW: 0, dripL: 12 }, "in"],
	[1.12, { sy: 0.9, sx: 1.1, bend: 12, br: 8, tail: -40, dripL: 12, cross: 0.35, lidL: 0.6, lidR: 0.6 }], [1.2, { hL: H.fist }],
]);

clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: -12, br: -8, sx: 1.15, sy: 0.86, lidL: 1, lidR: 1, low: 0.3, mo: 0.6, mc: -0.7, teeth: 1, mw: 46, ms: 0, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aLx: 96, aLy: 200, aRx: 332, aRy: 180, aRs: 0.4, x: 0, y: 0 }, "out"],
	[0.1, { tw: 1 }], [0.14, { sx: 0.9, sy: 1.12 }], [0.25, { tw: -1 }], [0.42, { tw: 1 }],
	[0.3, { y: -80, aLx: 70, aLy: 130, aRx: 340, aRy: 120, fLx: 150, fLy: 342, fRx: 260, fRy: 346, fLr: 30, fRr: -30, br: -14, bx: 0, mo: 1, mw: 40, mc: 0, teeth: 0, lidL: 0, lidR: 0, low: 0, pr: 0.35, bLy: -10, bRy: -12 }, "out"],
	[0.54, { y: 0, x: -26, by: 0, sy: 1.1, sx: 0.92, fLy: 352, fRy: 352 }, "in"],
	[0.6, { by: 44, sy: 0.66, sx: 1.3, br: -4, bend: 0, fLx: 116, fRx: 288, fLy: 349, fRy: 349, fLr: 48, fRr: -48, kL: -0.7, kR: 0.7, aLx: 92, aLy: 280, aRx: 330, aRy: 300, hL: H.open, hR: H.open, lidL: 1, lidR: 1, low: 0.3, mo: 0.4, mc: -0.6, teeth: 1, dizzy: 0, stars: 0 }, "out"],
	[0.72, { by: 34, sy: 1.02, sx: 0.98, y: -9 }, "out"], [0.84, { by: 44, sy: 0.86, sx: 1.12, y: 0 }, "in"],
	[0.96, { sy: 0.92, sx: 1.06, dizzy: 1, stars: 1, lidL: 0, lidR: 0, low: 0, mo: 0.32, mc: 0.6, mw: 40, teeth: 0, ms: -1, bLr: -16, bRr: 18, bLy: -4, bRy: -8, br: -9, bend: -10, aLx: 90, aLy: 284, hLr: -30, aRx: 326, aRy: 306 }],
	[0.6, { spin: 0, starP: 0 }], [1.8, { spin: -1300, starP: 560 }, "out"],
	[1.18, { br: 5, bend: 8 }], [1.4, { br: -5, bend: -4, aRx: 326, aRy: 306 }], [1.6, { br: -2, bend: 10, aRx: 338, aRy: 232, hR: H.thumb, hRr: -20, aRs: -0.6 }, "backOut"], [1.8, { br: -3, bend: 16 }],
]);

const crouch = { sy: 0.86, sx: 1.14, bend: -2, br: 0, y: 0, aLx: 112, aLy: 268, aRx: 296, aRy: 268, hL: H.fist, hR: H.fist, hLr: 0, hRr: 0, aLs: 1, aRs: -1, mo: 0.4, mc: 1, teeth: 1, mw: 52, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -6, bRy: -8, px: 0.2, fLx: 160, fRx: 250, fLy: 360, fRy: 360, fLr: 0, fRr: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.1, { sy: 1.16, sx: 0.88, y: -14, aLx: 100, aLy: 150, aRx: 312, aRy: 140, fLy: 360, fRy: 360 }, "in"],
	[0.34, { y: -68, sy: 1.02, sx: 0.98, aLx: 82, aLy: 74, aRx: 324, aRy: 60, hL: H.splay, hR: H.splay, aLs: 0.3, aRs: -0.3, fLx: 148, fLy: 348, fRx: 264, fRy: 342, fLr: 26, fRr: -30, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 0.9, mw: 50, teeth: 0, br: -6, bend: -12 }, "out"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, fLx: 160, fRx: 250, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: 2, bend: 0 }, "in"],
	[0.63, { sy: 0.82, sx: 1.2, aLx: 96, aLy: 130, aRx: 318, aRy: 120, bend: 6 }, "out"],
	[0.78, { sy: 1.05, sx: 0.96, low: 0.25, lidL: 0, lidR: 0, aLx: 143, aLy: 250, hL: H.fist, hLr: SL_HL, aRx: 326, aRy: 92, hR: H.fist, aRs: -0.6, bend: -10, br: 4, mo: 0.6, teeth: 1 }],
	[0.9, { aRy: 152, aRx: 320, sy: 0.97, sx: 1.03 }], [1.0, { aRy: 90, aRx: 328, sy: 1.03, sx: 0.97 }, "out"],
	[1.2, crouch],
]);

clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.24, mw: 50, mc: 0.95, bx: -5, br: 5, bend: -10, aRx: 336, aRy: 124, hRr: SL_HR, aRs: -1, bRy: -8, bLy: -4, hR: H.fist, aLx: 86, aLy: 240, hLr: SL_HL, hL: H.fist }],
	[0.08, { mo: 0.6, mw: 42 }], [0.2, { mo: 0.12, mw: 48 }], [0.3, { mo: 0.7, mw: 40 }], [0.42, { mo: 0.1, mw: 48 }], [0.55, { mo: 0.55, mw: 44 }], [0.66, { mo: 0.2 }], [0.78, { mo: 0.55, mw: 42 }], [0.92, { mo: 0.24, mw: 50 }],
	[0.14, { hR: H.open }], [0.28, { aRx: 334, aRy: 196, hRr: -30, bRy: -13, bend: -5, br: 7, bx: -2 }, "backOut"], [0.5, { aRx: 328, aRy: 204, bRy: -8 }],
	[0.44, { aLx: 86, aLy: 240 }], [0.48, { hL: H.open }], [0.6, { aLx: 76, aLy: 200, hLr: -10, bLy: -9, bend: -13, br: 3 }, "backOut"], [0.72, { aRx: 334, aRy: 190 }, "out"], [0.8, { aLx: 80, aLy: 208, bLy: -4 }], [0.88, { hL: H.fist, hR: H.fist }],
	...blink(0.62),
]);

export default { id: "slice", name: "Slice", color: C.sky, view: [400, 400], rest, draw, clips };
