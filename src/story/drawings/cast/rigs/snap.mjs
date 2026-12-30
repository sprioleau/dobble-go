/* Snap, boss of Copycat studio. An instant camera (symbol 43): cheeky, a show-off, copies everybody and swears the fake is the real one. Power: Decoy.
   One idea: his grin is the photo slot. Fakes slide out of it like a tongue. Two eyes over the lens, and the lens is his nose. Loose parts: the strap, the flash cube.
   Hand angles (hLr, hRr) are angles on the body, not relative to the arm: the arm always runs into the glove by itself. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const PK = C.pink, PK_D = "#ff9ccb", PK_L = "#ffe0ef", OR = C.orange, OR_D = "#d98f00", BL = C.blue, BL_D = "#1f5fe0", STRAP = C.lilac, STRAP_D = "#a986f0";
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;
const ARM = 92, LEG = 70, SH_L = [108, 200], SH_R = [292, 200], HIP_L = [170, 278], HIP_R = [230, 278];

export const rest = {
	outfit: 0, x: 0, y: 0, r: 0, tumble: 0, tw: 1,            // outfit 0 classic, 1 film director, 2 tourist
	bx: 0, by: 0, br: -3, sx: 1, sy: 1, bend: 4,
	aLx: 56, aLy: 214, aLs: 1, aLf: 0, hL: H.point, hLr: 200,
	aRx: 316, aRy: 262, aRs: -1, aRf: 0, hR: H.fist, hRr: 150,
	fLx: 156, fLy: 360, fLr: 0, fRx: 244, fRy: 360, fRr: 0, kL: 1, kR: -1,
	faceX: 0, faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.2, lidR: 0.08, low: 0, px: -0.5, py: 0.05, cross: 0, pr: 0.52,
	bLy: 0, bLr: 12, bRy: -6, bRr: 4, mw: 62, mo: 0.3, mc: 0.9, ms: -0.8, teeth: 1, mx: 0, my: 0, blush: 0.6,
	zoom: 0, btn: 0, cube: 0, strap: 0, expo: 0,              // lens pushed out, button pressed, cube tilt, strap swing, washed out by light
	prn: 0, hold: 0, holdR: 0, phx: 40, phy: 190, phr: 0, pho: 0, p2x: 168, p2y: 250, p2r: 0, p2o: 0, p3x: 168, p3y: 250, p3r: 0, p3o: 0,       // photo: out of the slot 0..1, in the left hand, flying (place, turn, shown)
	fls: 0, flR: 0, sw: 0, swA: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
};

/** The fake: a white instant photo of a star that is not quite right. (x, y) is the middle of its top edge. */
const PW = 21, PH = 50;
function photo(x, y, r, s = 1) {
	const f = K.place({ x, y, r, s }), T = (d) => K.tp(f, d);
	let st = ""; for (let i = 0; i < 10; i++) { const a = rad(-84 + i * 36), q = i % 2 ? 6.4 : 13; st += (i ? "L" : "M") + P(...f(q * Math.cos(a), 23 + q * Math.sin(a))); }
	return shape(T(`M${-PW} 0L${PW} 0L${PW} ${PH}L${-PW} ${PH}Z`), K.WHITE) + shape(T(`M${-PW + 5} 5L${PW - 5} 5L${PW - 5} 39L${-PW + 5} 39Z`), C.sky, { line: IN }) + `<path d="${st}Z" fill="${C.yellow}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>`
		+ `<path d="${T(K.ell(-3.4, 21, 1.8, 2.4))}${T(K.ell(3.4, 22.5, 1.8, 1.8))}" fill="${INK}"/>` + line(T("M-3 28C-1 26 2 30 4 27"), IN * 0.8);
}

const rootOf = (p) => (q) => K.through(...PIV, { x: p.x, y: p.y, r: p.r })(...K.through(200, 210, { r: p.tumble })(...q));
function skeleton(q) {
	const tw = (q.tw < 0 ? -1 : 1) * (0.55 + 0.45 * Math.min(1, Math.abs(q.tw))), p = { ...q, tw };   // a box has depth: it never goes thin
	const warp = (x, y) => { const t = (280 - y) / 180; return [200 + (x + p.bend * t * Math.abs(t) - 200) * tw, y]; }, hx = (x) => 200 + (x - 200) * tw;
	const toRoot = K.through(...PIV, { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy });
	const reach = ([ax, ay], x, y) => { const dx = x - ax, dy = y - ay, l = Math.hypot(dx, dy) || 1, k = Math.min(1, ARM * 0.985 / l); return [ax + dx * k, ay + dy * k]; };
	/* solved on the page, after the squash: arms and gloves keep their size, and a glove is always at the end of its arm */
	const turn = (a) => { const r = rad(a), c = Math.cos(r) * (tw < 0 ? -1 : 1), s = Math.sin(r); return Math.atan2(s, c) * 180 / Math.PI + p.br; };
	const sL = toRoot(...warp(...SH_L)), sR = toRoot(...warp(...SH_R)), wL = reach(sL, ...toRoot(hx(p.aLx), p.aLy)), wR = reach(sR, ...toRoot(hx(p.aRx), p.aRy)), sg = tw < 0 ? -1 : 1;
	const o = p.zap > 0.5 ? INK : PK, armL = K.limb(...sL, ...wL, { len: ARM, side: p.aLs * sg, width: 13, color: o }), armR = K.limb(...sR, ...wR, { len: ARM, side: p.aRs * sg, width: 13, color: o });
	return { p, tw, sg, warp, toRoot, sL, sR, wL, wR, armL, armR, rL: turn(p.hLr), rR: turn(p.hRr), hips: [HIP_L, HIP_R].map(([x, y]) => toRoot(200 + (x - 200) * Math.abs(tw), y)) };
}

const FEET = [{ color: BL, dark: BL_D }, { color: "#3b4468", dark: "#2a3150", sole: C.cream }, { color: "#e0a45c", dark: "#c08038", sole: C.cream }];
function draw(q) {
	const k = skeleton(q), { p, tw, sg, warp, toRoot, wL, wR, armL, armR } = k, [w0, w1, w2] = worn(p.outfit), fit = w1 ? 1 : w2 ? 2 : 0, W = (d) => K.tp(warp, d), tk = Math.abs(tw), front = tw > 0 ? 1 : 0;
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`, B = (s) => joint(...PIV, { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, s);
	/* legs */
	let legs = "", shoes = "";
	[[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 1.05, ...FEET[fit] }, k.hips[0], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 1.02, ...FEET[fit] }, k.hips[1], p.kR]].forEach(([x, y, o, h, side]) => { const a = K.shoeAnkle(x, y, o); legs += K.limb(...h, ...a, { len: LEG, side, width: 14, color: PK, end: K.intoShoe(o) }).svg; shoes += K.shoe(x, y, o); });
	/* the strap: a loop from the two lugs on his far side. It lags */
	const sa = rad(p.strap), l0 = toRoot(...warp(296, 146)), l1 = toRoot(...warp(296, 232)), sp = (dx, dy) => { const c = Math.cos(sa), s = Math.sin(sa); return [l0[0] + (dx * c - dy * s) * sg, l0[1] + dx * s + dy * c]; };
	const sd = K.curve([l0, sp(27, 8), sp(42, 50), sp(40, 92), sp(24, 112), l1]), strap = `<path d="${sd}" fill="none" stroke="${INK}" stroke-width="${n(9 + OUT)}" stroke-linecap="round"/><path d="${sd}" fill="none" stroke="${STRAP}" stroke-width="${n(9 - OUT)}" stroke-linecap="round"/>`;
	/* body */
	const bodyD = W("M138 114L262 114C288 114 302 128 302 154L302 246C302 272 288 286 262 286L138 286C112 286 98 272 98 246L98 154C98 128 112 114 138 114Z");
	const lugs = [[299, 146], [299, 232]].map(([x, y]) => shape(W(`M${x - 6} ${y - 9}L${x + 4} ${y - 9}C${x + 9} ${y - 9} ${x + 9} ${y + 9} ${x + 4} ${y + 9}L${x - 6} ${y + 9}Z`), OR)).join("");
	const cf = K.place({ x: warp(141, 118)[0], y: 118, r: p.cube * sg }), CT = (d) => K.tp((x, y) => cf((x - 141) * tk, y - 118), d);
	const cube = shape(CT("M116 122L116 92C116 84 120 80 128 80L154 80C162 80 166 84 166 92L166 122Z"), OR, { inside: `<path d="${CT("M152 70L180 70L180 130L152 130Z")}" fill="${OR_D}"/>` }) + layer(shape(CT("M124 92C124 89 126 88 128 88L148 88C151 88 152 89 152 92L152 104C152 107 151 108 148 108L128 108C126 108 124 107 124 104Z"), K.WHITE, { line: IN, inside: `<path d="${CT("M124 108L140 86L152 86L152 90L136 110Z")}" fill="#d6eeff"/>` }), front);
	const by = p.btn * 8, button = shape(W(`M238 120L238 ${104 + by}C238 ${98 + by} 242 ${96 + by} 246 ${96 + by}L268 ${96 + by}C272 ${96 + by} 276 ${98 + by} 276 ${104 + by}L276 120Z`), C.red);
	const stripes = `<path d="${W("M80 186L320 186L320 196L80 196Z")}" fill="${OR}"/><path d="${W("M80 196L320 196L320 204L80 204Z")}" fill="${C.yellow}"/>`;
	const board = `<path d="${W("M80 262L320 262L320 300L80 300Z")}" fill="${K.WHITE}"/><path d="${W("M96 262L118 262L106 292L84 292ZM140 262L162 262L150 292L128 292ZM184 262L206 262L194 292L172 292ZM228 262L250 262L238 292L216 292ZM272 262L294 262L282 292L260 292Z")}" fill="${INK}"/>` + line(W("M80 262L320 262"));
	const flower = (x, y, s, c) => [0, 72, 144, 216, 288].map((a) => `<path d="${W(K.ell(x + s * Math.cos(rad(a)), y + s * Math.sin(rad(a)), s * 0.72))}" fill="${c}"/>`).join("") + `<path d="${W(K.ell(x, y, s * 0.6))}" fill="${C.yellow}"/>`;
	const panels = "M80 206L122 208C132 236 158 266 193 279C228 266 252 236 262 208L320 206L320 300L80 300Z";
	const flap = (d) => `<path d="${W(d)}" fill="#17a295" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>`;
	const shirt = `<path d="${W(panels)}" fill="${C.green}" stroke="${INK}" stroke-width="${IN}"/>` + line(W("M270 222C262 246 240 268 206 284")) + flower(113, 252, 7, K.WHITE) + flower(142, 273, 5, PK) + flower(285, 250, 7, K.WHITE) + flower(253, 274, 5, PK)
		+ flap("M108 200L126 204C130 218 136 229 145 240L120 238Z") + flap("M278 200L258 204C254 218 248 229 239 240L266 238Z") + `<path d="${W(K.ell(254, 245, 2.8) + K.ell(237, 261, 2.8) + K.ell(216, 274, 2.8))}" fill="${C.cream}" stroke="${INK}" stroke-width="1.2"/>`;
	const inside = `<path d="${W("M284 100L320 100L320 300L150 300C230 296 282 250 284 100Z")}" fill="${PK_D}"/><path d="${W("M112 158C112 138 122 128 142 127")}" fill="none" stroke="${PK_L}" stroke-width="7" stroke-linecap="round"/>`
		+ layer(stripes, w0 * front) + wear(board, w1) + wear(shirt, w2 * front) + wear(`<path d="${W("M80 206L320 206L320 300L80 300Z")}" fill="${C.green}" stroke="${INK}" stroke-width="${IN}"/>` + flower(116, 252, 7, K.WHITE) + flower(284, 252, 7, K.WHITE) + flower(200, 262, 7, PK), w2 * (1 - front));
	const body = shape(bodyD, PK, { inside: inside + layer(line(W("M80 204L320 204")), front * w0) + `<path d="${bodyD}" fill="${K.WHITE}" opacity="${n(p.expo)}"/>` });
	const back = layer(shape(W("M140 142L260 142C266 142 270 146 270 152L270 214C270 220 266 224 260 224L140 224C134 224 130 220 130 214L130 152C130 146 134 142 140 142Z"), C.sky, { inside: `<path d="${W("M130 224L176 142L206 142L160 224Z")}" fill="#c9e2f5"/>` }) + line(W("M178 172L178 178M222 172L222 178M176 194C188 206 212 206 224 194"), OUT) + `<path d="${W(K.ell(146, 246, 7) + K.ell(172, 246, 7))}" fill="${OR}" stroke="${INK}" stroke-width="${IN}"/>`, 1 - front);
	/* face: eyes ride on the lens, the slot is the grin */
	const fc = (x, y) => { const v = warp(x + p.faceX, y); return [v[0], v[1] + p.faceY]; }, eL = fc(157 + p.eLx, 159 + p.eLy), eR = fc(235 + p.eRx, 156 + p.eRy), mo = fc(192 + p.mx, 248 + p.my), le = fc(196, 202);
	const R = 28.5 + p.zoom * 4.5, lens = shape(K.ell(le[0], le[1], (R + 7) * tk, R + 7), PK_L) + shape(K.ell(le[0] - p.zoom * 3, le[1], R * tk, R), BL, { inside: `<path d="${K.ell(le[0] - 7 * tk, le[1] - 7, R * 0.9 * tk, R * 0.9)}" fill="#5593ff"/><path d="${K.ell(le[0] - p.zoom * 3, le[1], R * 0.45 * tk, R * 0.45)}" fill="${BL_D}"/>` })
		+ `<path d="M${P(le[0] - 19 * tk, le[1] - 2)}C${P(le[0] - 19 * tk, le[1] - 12)} ${P(le[0] - 12 * tk, le[1] - 19)} ${P(le[0] - 2 * tk, le[1] - 19)}" fill="none" stroke="${K.WHITE}" stroke-width="5" stroke-linecap="round"/>`;
	const eO = { bare: 0, skin: "#ffa9d2", low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const eyes = K.eye(eL[0], eL[1], { ...eO, rx: 21.5 * tk, ry: 26, r: -4, lid: p.lidL, px: p.px + p.cross, spin: p.spin }) + K.eye(eR[0], eR[1], { ...eO, rx: 20 * tk, ry: 25, r: 2, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 });
	const bt = Math.abs(p.my) > 20 ? 0 : 125, brows = K.brow(eL[0], Math.max(bt, eL[1] - 31 + p.bLy), { w: 29 * tk, r: p.bLr, arch: 3, thick: 5.5 }) + K.brow(eR[0], Math.max(bt, eR[1] - 30.5 + p.bRy), { w: 28 * tk, r: p.bRr, arch: 3, thick: 5.5 });
	const blush = K.cheek(mo[0] - 66 * tw, 222 + p.faceY, { op: p.blush * w0, rx: 10 * tk, ry: 6.5, color: "#ff6fae" }) + K.cheek(mo[0] + 76 * tw, 222 + p.faceY, { op: p.blush * w0, rx: 9 * tk, ry: 6.5, color: "#ff6fae" });
	const mouth = K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, drop: 25 });
	/* the fake sliding out: cut off at the lip */
	const lip = mo[1] + 5, out = p.prn > 0.03 ? 1 : 0, print = layer(shape(`M${P(mo[0] - 40, lip)}L${P(mo[0] + 40, lip)}L${P(mo[0] + 40, lip + 80)}L${P(mo[0] - 40, lip + 80)}Z`, "none", { line: 0, inside: photo(mo[0], lip - PH + p.prn * (PH - 2), 0) }) + line(`M${P(mo[0] - 27, lip)}L${P(mo[0] + 27, lip)}`, OUT), out * front * (p.zap > 0.5 ? 0 : 1));
	const tache = wear(shape(K.tp((x, y) => fc(x, y), "M192 234C182 226 166 228 158 238C152 244 144 242 142 235C136 246 146 255 160 253C174 252 184 246 192 240C202 246 212 252 226 253C240 255 250 246 244 235C242 242 234 244 228 238C220 228 204 226 192 234Z"), INK, { line: IN }), w1 * (Math.abs(p.my) > 20 ? 0 : 1));
	/* hats */
	const beretAt = (d) => K.tp((x, y) => warp(x + 14, y - 8), d);
	const beret = wear(line(beretAt("M238 70L244 58"), OUT * 2) + shape(beretAt("M170 104C168 76 204 62 240 66C284 70 308 90 298 110C292 122 262 126 230 124C196 122 172 118 170 104Z"), C.red, { inside: `<path d="${beretAt("M268 60L320 60L320 130L236 130C270 122 280 100 268 60Z")}" fill="#d2501f"/><path d="${beretAt("M184 98C190 86 202 80 214 78")}" fill="none" stroke="#ffb08a" stroke-width="7" stroke-linecap="round"/>` }), w1);
	const sunAt = (d) => K.tp((x, y) => warp(x + 14, y - 7), d);
	const sun = wear(shape(sunAt("M190 100C190 66 206 52 236 52C268 52 282 68 282 100Z"), "#f7dd9a", { inside: `<path d="${sunAt("M258 40L300 40L300 110L254 110C264 90 264 66 258 40Z")}" fill="#dfba68"/><path d="${sunAt("M180 82L300 82L300 110L180 110Z")}" fill="${C.red}"/>` + line(sunAt("M180 82L300 82")) }) + shape(sunAt("M164 106C160 96 186 96 236 96C288 96 316 98 312 108C308 120 270 122 236 122C202 122 168 118 164 106Z"), "#f7dd9a", { inside: `<path d="${sunAt("M262 90L330 90L330 130L250 130Z")}" fill="#dfba68"/>` }), w2);
	const xr = layer(`<path d="${bodyD}" fill="${INK}"/>` + line(W("M130 236L270 236M130 262L270 262M142 236L142 262M164 236L164 262M186 236L186 262M208 236L208 262M230 236L230 262M252 236L252 262"), OUT, C.cream) + line(W("M168 188C168 162 226 162 226 188C226 214 168 214 168 188ZM150 146L160 156M160 146L150 156M230 146L240 156M240 146L230 156"), OUT, C.cream), p.zap);
	const bone = ({ elbow }, s, w) => layer(line(`M${P(...s)}L${P(...elbow)}L${P(...w)}`, OUT, C.cream), p.zap);
	/* hands, with the photo between the fingers */
	const gL = K.glove(...wL, { r: k.rL, flip: -sg, hand: p.hL }), gR = K.glove(...wR, { r: k.rR, flip: sg, hand: p.hR });
	const grip = K.place({ x: wL[0], y: wL[1], r: k.rL })(26, 0), pa = k.rL + 90 + p.holdR, pf = K.place({ x: grip[0], y: grip[1], r: pa })(0, -PH + 6), held = layer(photo(pf[0], pf[1], pa), p.hold);
	const aL = armL.to(k.rL) + bone(armL, k.sL, wL), aR = armR.to(k.rR) + bone(armR, k.sR, wR);
	const fig = strap + legs + shoes + layer(aL, 1 - p.aLf) + layer(aR, 1 - p.aRf) + B(lugs + button + cube + body + back + layer(blush + lens + eyes, front) + layer(mouth, front) + layer(tache, front) + print + xr + beret + sun + layer(brows, front * (p.zap > 0.5 ? 0 : 1))) + layer(aL, p.aLf) + layer(aR, p.aRf) + held + gL + gR;
	/* effects */
	const root = rootOf(p), top = root(toRoot(...warp(206, 92))), fl = root(toRoot(...warp(138, 96))), fr = p.fls * 40;
	let st = "", s2 = ""; for (let i = 0; i < 16; i++) { const a = rad(p.flR + i * 22.5), q0 = i % 2 ? 0.52 : i % 4 ? 0.78 : 1; st += (i ? "L" : "M") + P(fl[0] + fr * q0 * Math.cos(a), fl[1] + fr * q0 * Math.sin(a)); s2 += (i ? "L" : "M") + P(fl[0] + fr * q0 * 0.62 * Math.cos(a), fl[1] + fr * q0 * 0.62 * Math.sin(a)); }
	const flash = layer(shape(st + "Z", C.yellow) + `<path d="${s2}Z" fill="${K.WHITE}"/>`, p.fls > 0.4 ? 1 : 0), cx = 200 + p.x + p.bx;
	const fx = flash + [[p.p3x, p.p3y, p.p3r, p.p3o], [p.p2x, p.p2y, p.p2r, p.p2o]].map(([x, y, a, o]) => layer(photo(x, y, a, K.clamp(0.5 + (168 - x) / 130, 0.5, 1.1)), o)).join("") + layer(photo(p.phx, p.phy, p.phr, 1.1), p.pho) + K.swoosh(cx, 170 + p.y, { r: 142, ry: 26, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 20 }) + K.swoosh(cx, 262 + p.y, { r: 136, ry: 24, a0: p.swA + 170, a1: p.swA + 330, op: p.sw, width: 18 })
		+ K.orbit(top[0], top[1] - 10, { op: p.stars, phase: p.starP, rx: 84 }) + K.zzz(top[0] + 74, top[1] - 6, { op: p.zzz, t: p.zt }) + K.sparks(200 + p.x, 205 + p.y, { op: p.sparks, phase: p.sparkP, r: 152, ry: 140 }) + K.qmark(top[0] + 96, top[1] - 20, { op: p.q, s: 1.8, r: 12 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 86, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 210, { r: p.tumble }, fig)) + fx;
}

export { skeleton };
/** Every joint in page coordinates. */
export function joints(q) {
	const k = skeleton(q), R = rootOf(q), B = (x, y) => R(k.toRoot(...k.warp(x, y))), foot = (x, y, r, flip, hip, side) => { const a = K.shoeAnkle(x, y, { r, flip, s: 1.03 }); return [R(K.limb(...hip, ...a, { len: LEG, side, end: 90 + r }).elbow), R(a)]; };
	const [kL, aL] = foot(q.fLx, q.fLy, q.fLr, -1, k.hips[0], q.kL), [kR, aR] = foot(q.fRx, q.fRy, q.fRr, 1, k.hips[1], q.kR);
	return { pelvis: B(200, 272), chest: B(200, 200), neck: B(200, 180), head: B(200, 160), shoulderL: R(k.sL), elbowL: R(k.armL.elbow), wristL: R(k.wL), shoulderR: R(k.sR), elbowR: R(k.armR.elbow), wristR: R(k.wR), hipL: R(k.hips[0]), hipR: R(k.hips[1]), kneeL: kL, kneeR: kR, ankleL: aL, ankleR: aR };
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.bend;
const spring = {
	strap: { drive: (p) => lean(p) - 0.6 * (p.y + p.by), k: 120, c: 6, gain: 1, max: 26 },
	cube: { drive: (p) => lean(p), k: 230, c: 8, gain: -0.4, max: 9 },
};
const step = ["outfit", "hL", "hR", "aLf", "aRf", "hold", "pho", "p2o", "p3o"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL, b = rest.lidR) => [[t - 0.07, { lidL: a, lidR: b }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: a, lidR: b }, "out"]];
const L0 = { aLx: 56, aLy: 214, aLs: 1, hLr: 200 }, R0 = { aRx: 316, aRy: 262, aRs: -1, hRr: 150 };
const PRESS = { aRx: 308, aRy: 116, aRs: 0.8, hRr: 214 }, clips = {};

/* Weight from foot to foot, finger aimed at you. Then he pokes his own button: click, a fake pokes out like a tongue, and he slurps it back in. */
clips.idle = mk(2.8, { loop: true }, [
	[0, { bx: 0, br: -3, sy: 1, sx: 1, bend: 4, ...L0, ...R0 }], [0.45, { bx: -8, br: -7, sy: 1.02, sx: 0.985, aLx: 50, aLy: 202, hLr: 192 }], [0.9, { bx: 6, br: 1, sy: 0.98, sx: 1.015, aLx: 62, aLy: 220, hLr: 206, ...R0 }],
	...blink(0.6),
	[0.84, { px: -0.5, py: 0.05, bRy: -6, btn: 0, prn: 0, fls: 0, mo: 0.3, mw: 62, ms: -0.8, mc: 0.9, zoom: 0 }], [1.02, { hR: H.fist }], [1.04, { hR: H.point }], [1.12, { ...PRESS, aRy: 100, px: 0.6, py: -0.6, bRy: -12, br: -2 }], [1.2, { ...PRESS, btn: 1, sy: 0.97, sx: 1.02 }, "in"], [1.19, { fls: 0 }], [1.24, { fls: 0.7, flR: 10 }, "line"], [1.38, { fls: 0, flR: 24 }], [1.4, { flR: 0 }, "hold"], [1.32, { ...PRESS, btn: 0, aRy: 102, sy: 1.02, sx: 0.985 }],
	[1.3, { mo: 0.12, mw: 58, prn: 0 }], [1.5, { prn: 0.9, mo: 0.12, px: -0.5, py: 0.1, low: 0.3, zoom: 1, bx: -5, br: -6 }, "backOut"], [1.62, { ...PRESS, aRy: 102 }], [1.72, { hR: H.fist }], [1.96, R0],
	[2.0, { prn: 0.9, low: 0.3, mo: 0.12, mw: 58, zoom: 1, bx: -5, br: -6 }], [2.12, { prn: 0, mo: 0.05, mw: 34, sy: 0.97, sx: 1.02, lidL: 1, lidR: 1 }, "in"], [2.3, { lidL: 0.2, lidR: 0.08, low: 0, mo: 0.3, mw: 62, zoom: 0, sy: 1.02, sx: 0.985, bRy: -6 }, "backOut"], [2.55, { bx: 2, br: -2 }],
]);

/* Decoy: he hunches and sniggers, one finger over his button, a fake creeps out of the grin, and his other hand takes it by the corner. The cube starts to glow. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.55, t1: 1, amp: 1.6, hz: 15, grow: 1 }] }, [
	[0.12, { bx: -6, br: -7, sy: 1.03, sx: 0.98, aLx: 50, aLy: 206 }], [0.22, { hL: H.fist, hR: H.point, prn: 0, lidL: 0.2, lidR: 0.08, low: 0, mo: 0.3, mw: 62, px: -0.5, bLr: 12, bRr: 4, bLy: 0, bRy: -6 }],
	[0.48, { bx: 14, br: 6, sy: 0.92, sx: 1.06, bend: 12, aLx: 76, aLy: 256, aLs: 1, hLr: 10, prn: 0.55, mo: 0.12, mw: 58, ms: 0, lidL: 0.42, lidR: 0.36, low: 0.3, bLr: 20, bRr: -18, bLy: 5, bRy: 3, px: -0.9, zoom: 0.4 }, "backOut"],
	[0.36, { ...PRESS, aRy: 100 }], [0.7, { prn: 0.9 }], [0.6, { aLf: 0 }], [0.8, { aLx: 128, aLy: 286, hLr: 6, aLs: 1.1 }],
	[1.0, { bx: 20, br: 9, sy: 0.89, sx: 1.08, bend: 16, aLx: 130, aLy: 286, prn: 0.95, zoom: 1 }],
]);
clips.windup.keys.aLf = [[0, 0], [0.62, 1, "hold"]];

clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.03, { btn: 1, aRy: 116, sy: 0.87, sx: 1.1 }, "in"], [0.05, { prn: 0.95 }], [0.051, { prn: 0 }, "hold"], [0.05, { hold: 1, holdR: 60 }], [0.05, { fls: 0, flR: 0 }], [0.085, { fls: 1.1, flR: 6 }, "line"], [0.2, { fls: 0.95, flR: 16 }], [0.3, { fls: 0, flR: 24 }], [0.32, { flR: 0 }, "hold"],
	[0.1, { bx: -14, br: -9, sy: 1.07, sx: 0.95, bend: -4, aLx: 40, aLy: 236, aLs: 0.5, hLr: 185, btn: 0, aRy: 98, mo: 0.9, mw: 58, mc: 0.9, lidL: 0, lidR: 0, low: 0.1, bLy: -5, bRy: -8, bLr: 6, bRr: -4, holdR: 60 }, "line"],
	[0.15, { bx: -15, br: -10, sy: 1, sx: 0.98, bend: -10, aLx: 22, aLy: 172, aLs: 0.3, hLr: 196, zoom: 0 }, "out"], [0.12, { aLf: 0 }], [0.134, { hold: 0, hL: H.splay, pho: 1 }], [0.12, { phx: -20, phy: 178, phr: 30 }, "hold"], [0.134, { phx: -20, phy: 178, phr: 30 }], [0.46, { phx: -230, phy: 150, phr: -340 }, "line"], [0.46, { pho: 0 }], [0.48, { phx: 40, phy: 190, phr: 0 }, "hold"],
	[0.2, { p2o: 1, p2x: 168, p2y: 250, p2r: 40 }, "hold"], [0.5, { p2x: -230, p2y: 222, p2r: 420 }, "line"], [0.5, { p2o: 0 }], [0.52, { p2x: 168, p2y: 250, p2r: 0 }, "hold"],
	[0.267, { p3o: 1, p3x: 168, p3y: 250, p3r: -30 }, "hold"], [0.4, { p3x: -10, p3y: 225 }, "line"], [0.567, { p3x: -230, p3y: 78, p3r: -390 }, "line"], [0.567, { p3o: 0 }], [0.6, { p3x: 168, p3y: 250, p3r: 0 }, "hold"],
	[0.32, { bx: -13, br: -9, sy: 1, sx: 1, bend: -6, aLx: 26, aLy: 186, hLr: 190, ...PRESS, aRy: 100, mo: 0.8 }], [0.4, { hR: H.fist }],
	[0.54, { bx: -6, br: -5, bend: 2, aLx: 46, aLy: 220, hLr: 200, aLs: 1, aRx: 326, aRy: 200, aRs: -0.2, hRr: 180, mo: 0.35, ms: -1.4, lidL: 0.35, lidR: 0.25, low: 0.25 }], [0.64, { hL: H.point }], [0.7, { ...R0, ...L0 }],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 9, br: 5, sx: 1.12, sy: 0.88, bend: -8, lidL: 1, lidR: 1, low: 0.4, mo: 0.6, mc: -0.8, mw: 54, ms: 0, bLr: -18, bRr: 20, bLy: 3, bRy: 3, aLx: 60, aLy: 176, hLr: 215, hL: H.splay, aRx: 336, aRy: 176, aRs: -0.4, hRr: -30, hR: H.splay, zoom: -1 }, "out"],
	[0.17, { bx: 19, br: 11, sx: 0.95, sy: 1.05, bend: 10, aLx: 62, aLy: 148, aRx: 346, aRy: 150, fLy: 349, fLx: 160, fLr: 20, lidL: 1, lidR: 1 }],
	[0.32, { bx: -4, br: -5, sx: 1.03, sy: 0.97, bend: 2, fLy: 360, fLx: 156, fLr: 0, lidL: 0.35, lidR: 0.3, low: 0.1, mo: 0.15, mc: -0.3, teeth: 0, zoom: 0.4 }], [0.4, { hL: H.point, hR: H.fist }], [0.5, { ...L0, ...R0, bx: 0, br: -3, sx: 1, sy: 1 }],
]);

/* Whirled round: you see his screen side, where a cheap little smile still says all is well. */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, low: 0, pr: 0.36, mo: 0.4, mw: 30, mc: 0, ms: 0, teeth: 0, bLy: -4, bRy: -7, bLr: -8, bRr: 10, aLx: 44, aLy: 206, hL: H.splay, aRx: 350, aRy: 212, aRs: -0.4, hRr: -10, hR: H.splay, br: 0, bend: 0 }],
	[0.1, { tw: 1, y: 0 }], [0.22, { tw: -1 }], [0.34, { tw: 1 }], [0.46, { tw: -1 }], [0.58, { tw: 1 }], [0.72, { tw: -1 }], [0.88, { tw: 1 }, "out"],
	[0.12, { fLx: 156, fRx: 244, sw: 0, swA: 0 }], [0.26, { sw: 0.9 }], [0.76, { sw: 0.9 }], [0.9, { sw: 0, swA: 1080 }, "line"], [0.92, { swA: 0 }, "hold"],
	[0.3, { y: -20, fLx: 178, fRx: 222, aLx: 40, aLy: 176, hLr: 190, aRx: 356, aRy: 180 }, "out"], [0.74, { y: -20, fLx: 178, fRx: 222 }], [0.88, { y: 0, fLx: 150, fRx: 250, sy: 1.02, sx: 0.98, bx: 0, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend") }, "in"], [0.95, { sy: 0.88, sx: 1.12 }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.68, { dizzy: 1 }], [1.32, { dizzy: 1 }], [1.36, { dizzy: 0, spin: -900 }, "line"], [1.38, { spin: 0 }, "hold"], [0.92, { stars: 0, starP: 0 }], [1.0, { stars: 1 }], [1.28, { stars: 1 }], [1.38, { stars: 0, starP: 400 }, "line"], [1.4, { starP: 0 }, "hold"],
	[1.08, { bx: -13, br: -9, bend: -8, sy: 1, sx: 1, mo: 0.3, mw: 40, mc: -0.3, ms: 1.5, aLx: 48, aLy: 244, aRx: 346, aRy: 160, prn: 0 }], [1.22, { bx: 12, br: 7, bend: 12, aLx: 46, aLy: 182, aRx: 344, aRy: 250, ms: -1.5 }], [1.24, pin("lidL", "lidR")], [1.33, { lidL: 1, lidR: 1 }], [1.36, { bx: -2, br: -4, bend: 4, hRr: 60 }], [1.4, { hL: H.point, hR: H.fist }],
]);

/* Dozes off on the job: every snore prints a little of a photo and breathes it back in. Then his own click wakes him. */
clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.22, t1: 1.4, amp: 2.6, hz: 11, decay: 0.6 }] }, [
	[0.22, { lidL: 0.6, lidR: 0.55, low: 0, bLr: -12, bRr: 14, bLy: 2, bRy: -1, py: 0.3, sy: 0.98, sx: 1.02, aLx: 62, aLy: 250, hLr: 130, mo: 0.1, mc: 0.1, ms: 0, mw: 48, br: 0 }], [0.26, { hL: H.open }],
	[0.46, { lidL: 1, lidR: 1, mo: 0.9, mw: 34, teeth: 0, mc: 0, sy: 1.04, sx: 0.97, br: 4, bend: 12, aLx: 60, aLy: 252, hLr: 120, aRx: 330, aRy: 272, hRr: 70 }], [0.6, { mo: 0.9, prn: 0 }],
	[0.72, { mo: 0.1, mw: 50, prn: 0.1, sy: 0.96, sx: 1.03, br: -5, bend: -4, bx: -4 }], [0.86, { prn: 0.6 }], [0.98, { prn: 0.12 }], [0.6, { zzz: 0, zt: 0 }], [0.76, { zzz: 1 }], [1.02, { zzz: 1, zt: 1 }, "line"], [1.06, { zzz: 0 }], [1.08, { zt: 0 }, "hold"],
	[1.04, { br: -13, bend: -16, bx: -10, sy: 0.95, sx: 1.04, prn: 0.3, y: 0, fls: 0, ...pin("lidL", "lidR", "mo", "mw", "pr", "aLx", "aLy", "aRx", "aRy", "hLr", "hRr", "aRs", "bLy", "bRy", "teeth") }, "in"],
	[1.1, { fls: 0.8 }, "line"], [1.24, { fls: 0 }], [1.17, { br: 4, bend: 10, bx: 4, y: -14, sy: 1.08, sx: 0.94, prn: 0, lidL: 0, lidR: 0, pr: 0.32, mo: 0.7, mw: 36, bLy: -5, bRy: -9, hL: H.splay, hR: H.splay, py: 0, zoom: 1.4 }], [1.1, pin("aLx", "aLy", "aRx", "aRy", "hLr", "hRr", "aRs")], [1.24, { aLx: 44, aLy: 168, hLr: 210, aRx: 350, aRy: 166, aRs: -0.4, hRr: -30 }],
	[1.26, { y: 0, sy: 0.95, sx: 1.04 }, "in"], [1.35, { sy: 1, sx: 1, bx: 0, br: -3, bend: 4, lidL: 0.2, lidR: 0.08, mo: 0.2, mc: 0.4, pr: 0.52, zoom: 0 }], [1.36, { hL: H.point, hR: H.fist }], [1.44, { ...L0, ...R0 }],
]);

/* He has muddled his own face: eyes under the lens, grin on top. He leans to check one side, then the other. */
const SWAP = { eLy: 84, eRy: 87, eLx: 8, eRx: -8, my: -98, mx: 6 }, NOSWAP = { eLy: 0, eRy: 0, eLx: 0, eRx: 0, my: 0, mx: 0 };
clips.hitSwap = mk(1.4, {}, [
	[0.1, { sy: 0.92, sx: 1.06, lidL: 1, lidR: 1, low: 0.2, mw: 36, mo: 0, mc: 0.2, ms: 0, bLy: 4, bRy: 2 }], [0.13, NOSWAP], [0.133, SWAP, "hold"],
	[0.22, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, low: 0, pr: 0.42, px: 0, py: -0.7, mw: 56, mo: 0.5, mc: -0.2, bLy: -74, bRy: -80, bLr: -10, bRr: 12 }, "backOut"], [0.14, { bLy: 4, bRy: 2 }], [0.3, { sy: 1, sx: 1, q: 0, bx: 0, br: -3 }], [0.38, { q: 1 }, "backOut"],
	[0.3, { ...L0, ...R0 }], [0.32, { hL: H.splay, hR: H.splay }], [0.46, { aLx: 42, aLy: 184, hLr: 215, aRx: 352, aRy: 186, aRs: -0.4, hRr: -35 }], [0.8, { aLx: 44, aLy: 192, hLr: 210, aRx: 350, aRy: 178, hRr: -30 }],
	[0.48, { bx: -9, br: -10, bend: -4, px: -0.8 }], [0.58, { bx: -9, br: -10, px: -0.8 }], [0.76, { bx: 10, br: 6, bend: 12, px: 0.8 }], [0.86, { bx: 10, br: 6, px: 0.8, ...pin("lidL", "lidR", "sy", "sx", "mo", "mw") }],
	[0.96, { sy: 0.91, sx: 1.07, lidL: 1, lidR: 1, bx: 0, br: -2, mo: 0, mw: 36, q: 1, bLy: -74, bRy: -80, ...SWAP }], [0.99, { ...NOSWAP, q: 0, bLy: -2, bRy: -8 }, "hold"],
	[1.08, { sy: 1.04, sx: 0.97, lidL: 0, lidR: 0, py: 0, px: -0.5, mo: 0.2, mw: 50, mc: 0.4, bend: 4 }, "backOut"], [1.18, { sy: 1, sx: 1, lidL: 0.2, lidR: 0.08, aLx: 48, aLy: 214, hLr: 200, aRx: 344, aRy: 214, aRs: -0.7, hRr: 20 }], [1.24, { hL: H.point, hR: H.fist }],
]);

/* Too much light for a camera: he goes pale, claps both hands over his eyes, risks a peek, and blinks the colour back in. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.78, amp: 1.2, hz: 9 }] }, [
	[0.07, { expo: 0.75, lidL: 1, lidR: 1, low: 0.3, bx: 8, br: 4, sy: 0.95, sx: 1.04, mo: 0.5, mc: -0.7, mw: 50, ms: 0, bLr: -16, bRr: 18, zoom: -1, aLx: 74, aLy: 150, hLr: 300, aRx: 326, aRy: 150, aRs: 0.6, aLs: -0.6, hRr: 240 }, "out"], [0.04, { hL: H.flat, hR: H.flat }], [0.1, { aLf: 1, aRf: 1 }],
	[0.2, { aLx: 118, aLy: 168, aLs: -1, hLr: -22, aRx: 280, aRy: 166, aRs: 1, hRr: 202, br: 7, bx: 13, bend: 12, sy: 1, sx: 1 }, "backOut"], [0.78, { aLx: 118, aLy: 168, hLr: -22, aRx: 280, aRy: 166, br: 8, bx: 14, expo: 0.5, lidL: 1 }],
	[0.92, { aLx: 98, aLy: 124, hLr: -40, lidL: 0.3, low: 0.2, px: -0.9, pr: 0.42, br: 3, mo: 0.2, mw: 36, bLy: -6 }, "backOut"], [1.06, { aLx: 98, aLy: 124, lidL: 0.3, lidR: 1, hLr: -40, aRx: 280, aRy: 166, hRr: 202, aLs: -1, aRs: 1 }],
	[1.2, { aLx: 48, aLy: 176, hLr: -110, aLs: 0, aRx: 346, aRy: 176, hRr: 300, aRs: 0, bx: 0, br: -2, bend: 4, expo: 0.2, lidL: 0.6, lidR: 0.7 }], [1.12, { aLf: 0, aRf: 0 }], [1.22, { hL: H.open, hR: H.open }], [1.28, { lidL: 1, lidR: 1 }], [1.35, { lidL: 0.3, lidR: 0.3, expo: 0, low: 0.1, mo: 0.1, mc: 0.2 }], [1.38, { hL: H.point, hR: H.fist }], [1.4, { lidL: 1, lidR: 1, hLr: -160, hRr: 390, zoom: 0 }],
	[1.401, { hLr: 200, hRr: 30 }, "hold"],
]);

/* Short circuit: thrown between two poses, printing like mad. Then it fizzles and the last picture droops out. */
const jA = { aLx: 44, aLy: 154, hLr: 220, aRx: 354, aRy: 232, hRr: 10, br: 5, bend: 12, prn: 0.9, fLx: 148, fRx: 248 }, jB = { aLx: 42, aLy: 236, hLr: 175, aRx: 354, aRy: 154, hRr: -35, br: -8, bend: -6, prn: 0.25, fLx: 160, fRx: 238 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: 1.57 }] }, [
	[0.05, { y: -8, sy: 1.06, sx: 0.96, hL: H.splay, hR: H.splay, aLs: 0.2, aRs: -0.2, lidL: 0, lidR: 0, low: 0, pr: 0.28, px: 0, mo: 0.3, mw: 60, mc: 0, ms: 0, bLy: -5, bRy: -9, bLr: 0, bRr: 0, sparks: 1, sparkP: 0, zoom: 1 }, "out"],
	...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.07 + i * 0.115, a = { ...(i % 2 ? jB : jA) }; return [[+t.toFixed(3), a], [+(t + 0.04).toFixed(3), a]]; }), ...flashes("zap"),
	[0.84, { y: -8, sy: 1.06, sx: 0.96, sparks: 1, sparkP: 260, ...pin("aLs", "aRs", "lidL", "lidR", "pr", "mo", "mw", "mc", "bLy", "bRy", "bLr", "bRr", "cross", "zoom") }, "line"], [0.88, { sparks: 0 }], [0.9, { sparkP: 0 }, "hold"],
	[0.97, { y: 0, sy: 0.9, sx: 1.07, br: -7, bend: -10, aLx: 66, aLy: 276, hLr: 110, aLs: 1, aRx: 336, aRy: 276, hRr: 70, aRs: -1, prn: 0.85, lidL: 0.62, lidR: 0.55, pr: 0.5, cross: 0.4, mo: 0.12, mw: 56, bLr: -14, bRr: 16, bLy: 3, bRy: 0, zoom: -1, fLx: 156, fRx: 244 }, "in"], [0.98, { hL: H.open, hR: H.open }],
	[1.13, { sy: 0.91, sx: 1.06, br: -7, bend: -10, prn: 0.85, lidL: 0.62, lidR: 0.55, cross: 0.4, aLx: 66, aLy: 276, aRx: 336, aRy: 276, hLr: 110, hRr: 70, mo: 0.12, mw: 56 }], [1.2, { prn: 0, hL: H.fist, hR: H.fist }], [1.27, { hL: H.point }],
]);

/* Caught out: tossed up, lands on his seat, seeing stars, and the honest photo at last comes out of the slot. He shrugs: fair game. */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 10, br: 7, sx: 1.12, sy: 0.88, lidL: 1, lidR: 1, low: 0.4, mo: 0.7, mc: -0.8, mw: 54, ms: 0, zoom: -1, bLr: -16, bRr: 18, bLy: 3, bRy: 2, aLx: 48, aLy: 190, hLr: 205, hL: H.splay, aRx: 350, aRy: 190, aRs: -0.4, hRr: -20, hR: H.splay, x: 0, y: 0, by: 0 }, "out"], [0.05, pin("fLx", "fLy", "fRx", "fRy", "fLr", "fRr", "kL", "kR")],
	[0.28, { y: -56, br: 11, bx: 0, sx: 0.95, sy: 1.05, aLx: 40, aLy: 150, aRx: 356, aRy: 150, fLx: 146, fLy: 352, fLr: 24, fRx: 254, fRy: 350, fRr: -24, lidL: 0, lidR: 0, low: 0, pr: 0.3, mo: 0.9, mw: 40, mc: 0, teeth: 0, bLy: -5, bRy: -8 }, "out"],
	[0.5, { y: 0, x: 14, sy: 1.04, sx: 0.96, by: 6 }, "in"], [0.5, pin("lidL", "lidR")], [0.57, { by: 42, sy: 0.8, sx: 1.14, br: 3, bend: 0, fLx: 118, fRx: 286, fLy: 351, fRy: 351, fLr: 44, fRr: -44, kL: 0.6, kR: -0.6, aLx: 40, aLy: 222, aRx: 352, aRy: 222, lidL: 1, lidR: 1 }, "out"],
	[0.7, { by: 34, sy: 1.02, sx: 0.98, y: -7 }, "out"], [0.82, { by: 42, sy: 0.92, sx: 1.06, y: 0, dizzy: 0 }, "in"], [0.84, { dizzy: 1, lidL: 1, lidR: 1, stars: 0, prn: 0 }], [0.94, { stars: 1, lidL: 0, lidR: 0, pr: 0.5, sy: 0.97, sx: 1.03, br: 7, mo: 0.12, mw: 56, mc: 0.4, bLr: -14, bRr: 16, bLy: 0, bRy: -4, aLx: 52, aLy: 262, hLr: 130, aRx: 344, aRy: 262, hRr: 50, aRs: -1, zoom: 0 }], [0.96, { hL: H.open, hR: H.open }], [0.6, { spin: 0, starP: 0 }], [1.8, { spin: -1200, starP: 520 }, "out"],
	[1.12, { prn: 0.25, br: 4 }], [1.2, { prn: 0.25 }], [1.32, { prn: 0.6, br: -4 }], [1.4, { prn: 0.6, ...pin("aLx", "aLy", "aRx", "aRy", "hLr", "hRr") }], [1.52, { prn: 0.95 }], [1.62, { aLx: 40, aLy: 214, hLr: 215, aRx: 358, aRy: 214, aRs: -1, hRr: -35, br: 2, by: 40, sy: 1, sx: 1, mc: 0.8 }, "backOut"], [1.8, { br: 3 }],
]);

const low = { sy: 0.88, sx: 1.1, y: 0, br: 0, bx: 0, bend: 0, aLx: 62, aLy: 262, aLs: 1, hLr: 150, aRx: 340, aRy: 262, aRs: -1, hRr: 30, hL: H.fist, hR: H.fist, mo: 0.6, mc: 1, mw: 64, ms: 0, lidL: 0, lidR: 0, low: 0.15, bLy: -4, bRy: -8, px: -0.2, fLx: 156, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, fls: 0, flR: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, low], [0.1, { sy: 1.1, sx: 0.93, y: -10, aLx: 42, aLy: 200, aLs: 0, hLr: 200, aRx: 356, aRy: 200, aRs: 0, hRr: -20, fLy: 360, fRy: 360, fLx: 156, fRx: 244, fLr: 0, fRr: 0 }, "in"], [0.2, { hL: H.splay, hR: H.splay }],
	[0.34, { y: -56, sy: 1.02, sx: 0.98, aLx: 62, aLy: 122, aLs: -0.6, hLr: 240, aRx: 340, aRy: 120, aRs: 0.6, hRr: -60, fLx: 142, fLy: 350, fLr: 24, fRx: 258, fRy: 348, fRr: -26, low: 0.5, lidL: 0.55, lidR: 0.55, mo: 1, teeth: 1, br: 5, bend: 8 }, "out"], [0.28, { fls: 0 }], [0.34, { fls: 0.85 }, "line"], [0.5, { fls: 0, flR: 24 }],
	[0.56, { y: 0, sy: 1.05, sx: 0.95, fLx: 156, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: -1, bend: 0 }, "in"], [0.63, { sy: 0.88, sx: 1.11, aLx: 52, aLy: 146, aRx: 350, aRy: 144 }, "out"],
	[0.78, { sy: 1.03, sx: 0.98, br: -7, bx: -6, low: 0.2, lidL: 0.1, lidR: 0.1, aLx: 56, aLy: 126, hLr: 235, aRx: 346, aRy: 140, hRr: -45, mo: 0.6 }], [0.95, { br: 5, bx: 6, aLx: 50, aLy: 146, aRx: 344, aRy: 122, hRr: -55, hLr: 225, aLs: -0.6, aRs: 0.6, sy: 0.98, sx: 1.015 }], [1.1, { hL: H.fist, hR: H.fist }],
	[1.2, low],
]);

/* The patter of a salesman: leans in with a finger, leans back with an open hand: would I lie to you? */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.2, mw: 60, mc: 0.9, bx: 0, br: -3, bend: 4, sy: 1, sx: 1, ...L0, ...R0, bLy: 0, bRy: -6 }],
	[0.08, { mo: 0.7, mw: 52 }], [0.18, { mo: 0.15, mw: 60 }], [0.28, { mo: 0.8, mw: 50 }], [0.4, { mo: 0.15, mw: 60 }], [0.52, { mo: 0.65, mw: 54 }], [0.64, { mo: 0.15 }], [0.76, { mo: 0.6, mw: 52 }], [0.9, { mo: 0.2, mw: 60 }],
	[0.12, { sy: 0.975, sx: 1.02 }], [0.26, { bx: -9, br: -10, bend: -4, sy: 1.02, sx: 0.985, bLy: -3 }], [0.3, { aLx: 38, aLy: 194, hLr: 190 }], [0.4, { ...R0, bRy: -6 }], [0.48, { hR: H.open }], [0.6, { bx: 7, br: 3, bend: 12, bRy: -12 }], [0.64, { aRx: 350, aRy: 218, aRs: -0.8, hRr: -20, aLx: 66, aLy: 226, hLr: 205 }], [0.78, { bx: 6, br: 3, aRx: 350, aRy: 222, hRr: -14 }], [0.9, { hR: H.fist }],
	...blink(0.46),
]);

export default { id: "snap", name: "Snap", color: C.lilac, view: [400, 400], rest, draw, clips, joints };
