/* Flick, boss of Flame camp. A little campfire flame (symbol 47): a sly, sleepy-eyed storyteller who toasts a marshmallow over his own side flame. Power: Blink.
   One idea: the body is fire and never holds still. A wave runs up it, the tip lags and licks, the side flame flaps by itself. He can sink to a dim ember and flare up.
   Loose parts: the tip (lag), the side flame (lkx, lky), the marshmallow stick. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const FL = C.red, FL_D = "#d9501f", FL_L = "#ff9361", CO = C.orange, CO_D = "#ee9600", HOT = C.yellow, LID = "#ea9300", EMBER = "#5a2148", BOOT = C.brown, BOOT_D = "#8c4500", WOOD = "#c98032";
const Z = 0.92;   // family size chart: Flick is a little one
const H = K.HAND, PIV = [200, 360], BASE = 306, TALL = 248, rad = (d) => d * Math.PI / 180;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * K.clamp(t))).join(",")})`; };

export const rest = {
	x: 0, y: 0, r: 0, turn: 0, twist: 0,                        // whole figure; turn = round his upright axis (deg), twist = how far the tip lags that turn
	bx: -3, by: 0, br: -3, sx: 1, sy: 1,                         // body over planted feet
	size: 1, tall: 1, wide: 1, lean: -4, lag: 0, ph: 0, fa: 4,   // flame: whole size, tip height, belly width, tip bend, tip lag (spring), wave phase (turns) and size
	lkx: 0, lky: 0, glow: 1, flare: 0,                           // side flame offset; glow 1 lit .. 0 nearly out; flare 0..1 white hot
	aLx: 90, aLy: 196, aLs: 1, aLf: 0, hL: H.open, hLr: 92, hLabs: 0,   // hLabs 1: hLr is the direction on screen, 0: added to the arm's
	aRx: 314, aRy: 234, aRs: -1, aRf: 0, hR: H.fist, hRr: 0,
	st: 1, stA: -82, stL: 108, toast: 0.55, burnt: 0,           // marshmallow stick: shown, direction (deg, -90 is up), length, toasted, burnt
	fLx: 158, fLy: 360, fLr: 13, fRx: 240, fRy: 360, fRr: 0, kL: 1, kR: -1,
	faceX: 0, faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.46, lidR: 0.4, low: 0, px: -0.45, py: 0.1, cross: 0, pr: 0.56,
	bLy: 3, bLr: 10, bRy: -6, bRr: 12, mw: 40, mo: 0, mc: 0.75, ms: -1.6, teeth: 0, mx: 0, my: 0, blush: 0.5,
	smoke: 0, smT: 0, em: 0, emT: 0, sp: 0, spx: 0, spy: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	outfit: 0,                                                  // 0 himself, 1 firefighter, 2 camp scout
};

const BODY = "M152 48C182 68 236 106 239 158C247 151 256 142 263 126C282 160 297 198 293 238C288 282 248 306 200 306C150 306 109 280 108 234C107 186 160 160 163 114C164 92 160 68 152 48Z";
const CORE = "M172 148C186 174 226 180 232 206C237 200 242 192 245 183C258 204 263 228 259 250C254 280 230 297 198 297C162 297 134 277 132 243C130 208 164 188 172 148Z";
const HEART = "M189 230C199 248 227 256 227 275C227 289 212 297 196 297C178 297 163 289 163 275C163 258 184 250 189 230Z";

const BOOTS = [{}, { color: C.yellow, dark: "#e0b400", sole: "#3a4a78" }, { color: C.green, dark: "#015f58" }];

function draw(p) {
	const [own, w1, w2] = worn(p.outfit);
	const cAt = (t) => { const c = Math.cos(rad(p.turn + p.twist * t)); return Math.abs(c) < 0.08 ? (c < 0 ? -0.08 : 0.08) : c; };
	const lean = p.lean + p.lag;
	const warp = (x, y, dph = 0, amp = 1) => {
		const t = Math.max(0, (BASE - y) / TALL), a = 0.46, h = t < a ? t : a + (t - a) * p.tall;
		const wl = Math.exp(-((x - 263) ** 2 + (y - 128) ** 2) / 1100);                       // the side flame
		const belly = 1 + (p.wide - 1) * Math.sin(Math.PI * K.clamp(t / 0.9)) ;
		const wave = p.fa * amp * Math.sin(2 * Math.PI * (p.ph + dph - t * 1.25)) * Math.pow(t, 1.5);
		const lx = wl * (p.lkx + p.fa * 0.9 * Math.sin(2 * Math.PI * (2 * p.ph + 0.3))), ly = wl * (p.lky + p.fa * 0.7 * Math.cos(2 * Math.PI * (2 * p.ph + 0.3)));
		return [200 + ((x - 200) * belly + lean * t * t * (0.4 + 0.6 * p.tall) + wave + lx) * cAt(t) * p.size * Z, BASE - (h * TALL - ly - Math.abs(lean) * t * t * 0.1) * p.size * Z];
	};
	const W = (d, dph, amp) => K.tp((x, y) => warp(x, y, dph, amp), d);
	const cF = cAt(0.36), tk = Math.max(0.04, Math.abs(cF)) * p.size * Z, z = p.size * Z, frontOp = K.clamp(cF * 7), hx = (x) => 200 + (x - 200) * cAt(0.3), aLx = hx(p.aLx), aRx = hx(p.aRx);
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body);
	const dk = 1 - K.clamp(p.glow), fl = rgb(FL, "#a22c40", dk), flD = rgb(FL_D, "#84203a", dk), flL = rgb(FL_L, "#c4495a", dk), co = rgb(CO, "#e0702a", dk), coD = rgb(CO_D, "#c85a22", dk), hot = rgb(HOT, "#f39a2c", dk), layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* legs and boots, in root space so that the feet stay put */
	const boot = { color: BOOT, dark: BOOT_D, sole: C.cream, ...BOOTS[w1 ? 1 : w2 ? 2 : 0] };
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 0.98, ...boot }, [186, 294], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 1.03, ...boot }, [214, 294], p.kR]];
	let legs = "", shoes = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), h = toRoot(...warp(...hip)); legs += K.limb(h[0], h[1], a[0], a[1], { len: 48, side, width: 11, color: fl, end: K.intoShoe(o) }).svg; shoes += K.shoe(fx, fy, o); }
	/* arms */
	const shL = warp(128, 240), shR = warp(272, 238);
	const armL = K.limb(shL[0], shL[1], aLx, p.aLy, { len: 80, side: p.aLs, color: fl }), armR = K.limb(shR[0], shR[1], aRx, p.aRy, { len: 80, side: p.aRs, color: fl });
	if (globalThis.__J) globalThis.__J.L = ((d) => Math.abs(((d + 180) % 360 + 360) % 360 - 180))(p.hLabs ? p.hLr - armL.angle : p.hLr);
	const gL = K.glove(aLx, p.aLy, { r: armL.angle * (1 - p.hLabs) + p.hLr, flip: -1, hand: p.hL }), mir = cAt(0.3) < 0 ? -1 : 1;
	/* the stick goes through the right fist; the marshmallow sits near its end */
	/* the stick leads: the fist closes square across it, giving way a little (30 deg at most) towards the forearm, and the arm runs straight into the cuff */
	const m0 = warp(272, 238), across = p.stA + 90, reach = Math.atan2(p.aRy - m0[1], Math.abs(aRx - shR[0])) * 180 / Math.PI, give = 30 * Math.tanh((reach - across) / 40), gr0 = rad(across + give + p.hRr);
	const face1 = (a) => Math.atan2(Math.sin(a), Math.cos(a) * mir), gr = face1(gr0), sa = face1(rad(p.stA)), hx0 = aRx + 17 * Math.cos(gr), hy0 = p.aRy + 17 * Math.sin(gr), sc = Math.cos(sa), ss = Math.sin(sa);
	const gR = K.glove(aRx, p.aRy, { r: gr * 180 / Math.PI, flip: mir, hand: p.hR });
	const armRd = K.limb(shR[0], shR[1], aRx, p.aRy, { len: 80, side: p.aRs, color: fl, end: gr * 180 / Math.PI });
	globalThis.__bend = { bend: reach - across, square: 90 + give };
	const stick = K.limb(hx0 - sc * 24, hy0 - ss * 24, hx0 + sc * p.stL, hy0 + ss * p.stL, { len: 1, min: 0, width: 6.4, color: WOOD }).svg;
	const mf = K.place({ x: hx0 + sc * (p.stL - 17), y: hy0 + ss * (p.stL - 17), r: sa * 180 / Math.PI });
	const mD = K.tp(mf, "M-9 -15L9 -15C13 -15 15 -12 15 -8L15 8C15 12 13 15 9 15L-9 15C-13 15 -15 12 -15 8L-15 -8C-15 -12 -13 -15 -9 -15Z");
	const marsh = shape(mD, K.WHITE, { inside: `<path d="${K.tp(mf, "M-20 4C-6 9 8 9 20 4L20 20L-20 20Z")}" fill="#e4dcef"/><path d="${K.tp(mf, "M3 -20L20 -20L20 20L3 20C7 8 7 -8 3 -20Z")}" fill="#e2983a" opacity="${n(p.toast)}"/><path d="${K.tp(mf, "M-20 -20L20 -20L20 20L-20 20Z")}" fill="#3a2a35" opacity="${n(p.burnt)}"/>` });
	const prop = layer(stick + marsh, p.st);
	/* flame */
	const bodyD = W(BODY), coreD = W(CORE, 0.12, 1.25), heartS = 0.3 + 0.7 * K.clamp(p.glow), heartD = K.tp((x, y) => warp(196 + (x - 196) * heartS, 297 + (y - 297) * heartS, 0.2, 1.4), HEART);
	const inside = `<path d="${W("M340 110L340 330L160 330C236 306 284 250 276 150Z")}" fill="${flD}"/>`
		+ `<path d="${W("M121 226C123 204 133 186 145 170")}" fill="none" stroke="${flL}" stroke-width="7" stroke-linecap="round"/><path d="${W("M152 158L155 152")}" fill="none" stroke="${flL}" stroke-width="7" stroke-linecap="round"/>`
		+ shape(coreD, co, { line: 0, inside: `<path d="${W("M300 170L300 320L190 320C238 300 262 262 250 196Z", 0.12, 1.25)}" fill="${coD}"/><path d="${heartD}" fill="${hot}"/>` })
		+ `<path d="${bodyD}" fill="${HOT}" opacity="${n(p.flare * 0.4)}"/><path d="${coreD}" fill="${HOT}" opacity="${n(p.flare * 0.7)}"/>`;
	const zap = `<g opacity="${n(p.zap)}"><path d="${bodyD}" fill="${INK}"/><path d="${W("M157 296L146 206L154 205L165 295Z")}" fill="${C.cream}"/><path d="${W(K.ell(148, 194, 10.5, 14, -7))}" fill="${C.red}" stroke="${C.cream}" stroke-width="${IN}"/></g>`;
	/* where a hat would sit (see the hats below) */
	const tilt = w2 ? 0.12 : 0.45, h0 = warp(190, 155), hA = warp(146, 155, 0, 0.6), hB = warp(234, 155, 0, 0.6), hU = warp(180, 112), hw = (hB[0] - hA[0]) / 88, hh = 0.5 * Math.min(1.05, Math.abs(h0[1] - hU[1]) / 51) + 0.5 * z * Math.min(1.05, p.wide), hk = K.clamp((hU[0] - h0[0]) / Math.max(12, h0[1] - hU[1]), -0.3, 0.3);
	const brim = (x) => h0[1] + (w2 ? 10 : 8) * hh + (x - h0[0]) * hk * tilt, browY = (x, y) => (own ? y : Math.max(y, brim(x) + 4 * z + 4.5));   // brows stay under the brim
	const blush = (y) => (own ? p.blush : p.blush * K.clamp((BASE - 48 * z - y) / 5));                                                      // cheeks never tint the coat or the scarf
	/* face */
	const fc = (x, y) => { const q = warp(x + p.faceX, y); return [q[0], q[1] + p.faceY * z]; };
	const eL = fc(171 + p.eLx, 213 + p.eLy), eR = fc(214 + p.eRx, 211 + p.eRy), mo = fc(190 + p.mx, 264 + p.my), lid = rgb(LID, "#c85a22", dk);
	const eyeO = { bare: 1, skin: lid, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const face = `<g opacity="${n(frontOp)}">` + K.cheek(eL[0] - 13 * cF * z, eL[1] + 36 * z, { op: blush(eL[1] + 36 * z), rx: 7.5 * tk, ry: 6 * z, color: C.red }) + K.cheek(eR[0] + 19 * cF * z, eR[1] + 37 * z, { op: blush(eR[1] + 37 * z), rx: 10 * tk, ry: 6.5 * z, color: C.red })
		+ K.eye(eL[0], eL[1], { ...eyeO, rx: 19.5 * tk, ry: 26.5 * z, r: -3, lid: p.lidL, px: p.px + p.cross, spin: p.spin })
		+ K.eye(eR[0], eR[1], { ...eyeO, rx: 21.5 * tk, ry: 28 * z, r: 3, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 })
		+ K.brow(eL[0] - 1, browY(eL[0], eL[1] + (p.bLy - 36) * z), { w: 27 * tk, r: p.bLr, arch: 4 * z, thick: 5.5 * (0.4 + 0.6 * z) }) + K.brow(eR[0] + 1, browY(eR[0], eR[1] + (p.bRy - 37) * z), { w: 30 * tk, r: p.bRr, arch: 4 * z, thick: 5.5 * (0.4 + 0.6 * z) })
		+ K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: 2, drop: 26 * z }) + `</g>`;
	/* hats ride on the flame above the brows and keep their own shape (the flame bends, felt does not); the tip burns on behind them */
	const hat = (d) => K.tp((x, y) => [h0[0] + x * hw - y * hk * hh * (w2 ? 0.3 : 0.7), h0[1] + y * hh + x * hw * hk * tilt], d);
	const helmet = shape(hat("M-54 2C-56 -44 -34 -66 -2 -66C32 -66 54 -44 52 2Z"), C.yellow, { inside: `<path d="${hat("M16 -80L70 -80L70 20L30 20C40 -16 36 -46 16 -66Z")}" fill="#e0b400"/><path d="${hat("M-41 -24C-38 -38 -31 -47 -22 -52")}" fill="none" stroke="${K.WHITE}" stroke-width="6" stroke-linecap="round"/>` + line(hat("M20 -62C32 -48 36 -26 34 0")) })
		+ shape(hat("M-82 8C-80 -4 -64 -8 -52 -8C-20 -2 20 -2 50 -8C64 -8 80 -4 82 8C84 16 74 16 66 13C24 3 -24 3 -66 13C-74 16 -84 16 -82 8Z"), C.yellow, { inside: `<path d="${hat("M30 -20L100 -20L100 30L40 30Z")}" fill="#e0b400"/>` })
		+ `<g opacity="${n(frontOp)}">` + shape(hat("M-22 -45C-14 -44 -8 -47 -2 -52C4 -47 10 -44 18 -45C20 -26 14 -11 -2 -3C-18 -11 -24 -26 -22 -45Z"), C.red, { inside: `<path d="${hat("M-2 -43C2 -35 9 -31 9 -23C9 -16 4 -12 -2 -12C-8 -12 -13 -16 -13 -23C-13 -31 -6 -35 -2 -43Z")}" fill="${K.WHITE}"/>` }) + `</g>`;
	const coat = shape(bodyD, "none", { inside: `<path d="${W("M80 244C140 290 260 290 330 240L330 340L80 340Z")}" fill="#3a4a78" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M80 262C140 306 260 306 330 258")}" fill="none" stroke="${C.yellow}" stroke-width="5.5"/>` });
	const scout = shape(hat("M-44 0C-43 -18 -39 -32 -32 -42C-22 -48 -9 -56 0 -68C9 -56 22 -48 32 -42C39 -32 43 -18 44 0Z"), "#d9a441", { inside: `<path d="${hat("M10 -80L70 -80L70 20L28 20C34 -14 30 -40 10 -56Z")}" fill="#bd8628"/><path d="${hat("M-60 -16C-20 -8 20 -8 60 -16L60 10L-60 10Z")}" fill="${C.green}"/>` + line(hat("M-60 -16C-20 -8 20 -8 60 -16M-24 -45C-18 -42 -15 -37 -14 -32M24 -45C18 -42 15 -37 14 -32")) })
		+ shape(hat("M-88 2C-88 -5 -66 -7 -44 -6C-16 -3 16 -3 44 -6C66 -7 88 -5 88 2C88 9 66 11 44 11C16 10 -16 10 -44 11C-66 11 -88 9 -88 2Z"), "#d9a441", { inside: `<path d="${hat("M30 -20L100 -20L100 30L44 30Z")}" fill="#bd8628"/>` });
	const Wd = (d) => K.tp((x, y) => { const q = warp(x, Math.min(y, BASE)); return [q[0], q[1] + Math.max(0, y - BASE) * z]; }, d);   // cloth that hangs below the flame
	const scarf = shape(bodyD, "none", { inside: `<path d="${W("M90 234C140 294 262 294 318 230L318 250C262 312 140 312 90 254Z")}" fill="${C.blue}" stroke="${INK}" stroke-width="${IN}"/>` })
		+ `<g opacity="${n(frontOp)}">` + shape(Wd("M138 277C172 294 232 294 268 274C254 299 230 318 204 331C178 320 152 301 138 277Z"), C.blue, { inside: `<path d="${Wd("M210 260L290 250L290 340L204 340Z")}" fill="#1f5fe0"/><path d="${Wd("M138 277C152 301 178 320 204 331C230 318 254 299 268 274")}" fill="none" stroke="${K.WHITE}" stroke-width="9"/>` }) + shape(W(K.ell(202, 297, 8.5, 7.5)), C.yellow) + `</g>`;
	const badge = `<g opacity="${n(frontOp)}">` + shape(hat(K.ell(0, -24, 9, 9)), C.yellow, { line: IN }) + `</g>`;
	const bodyG = joint(...PIV, body,
		layer(armL.to(armL.angle * (1 - p.hLabs) + p.hLr), 1 - p.aLf) + layer(armRd.svg, 1 - p.aRf)
		+ shape(bodyD, fl, { inside }) + zap + wear(coat + helmet, w1) + wear(scarf + scout + badge, w2) + face
		+ layer(armL.to(armL.angle * (1 - p.hLabs) + p.hLr), p.aLf) + layer(armRd.svg, p.aRf) + prop + gL + gR);
	/* effects: in the air, not on the body */
	const tip = toRoot(...warp(152, 48)), tx = tip[0] + p.x, ty = tip[1] + p.y, cx = 200 + p.x, cy = 360 + p.y;
	const sm = (k, s) => { const y0 = ty - 10 - p.smT * 46 * s, a = 5 + 7 * p.smT; return K.curve([[tx + k * 3, y0], [tx + k * 3 + a, y0 - 14], [tx + k * 3 - a, y0 - 30], [tx + k * 3 + a * 0.6, y0 - 46 - 8 * p.smT]]); };
	const smoke = `<path d="${sm(0, 1)}" fill="none" stroke="#e9e4f4" stroke-width="6.5" stroke-linecap="round" opacity="${n(p.smoke * 0.9)}"/><path d="${K.ell(tx + 13 - 6 * p.smT, ty - 64 - p.smT * 62, 5 + 4 * p.smT, 4.5 + 3.5 * p.smT)}" fill="#e9e4f4" opacity="${n(p.smoke * 0.75)}"/>`;
	let em = ""; for (let i = 0; i < 7; i++) { const a = rad(-90 + (i - 3) * 38 + (i % 2) * 9), q = 104 + 96 * p.emT + (i % 3) * 16, f = K.place({ x: cx + p.bx + q * Math.cos(a) * 1.08, y: cy - 150 + q * Math.sin(a) + 30 * p.emT * p.emT, r: a * 180 / Math.PI + 90, s: (1.25 - 0.5 * p.emT) * (1 + (i % 2) * 0.3) }); em += K.tp(f, "M0 -9C4 -3 6 0 6 3C6 7 3 9 0 9C-3 9 -6 7 -6 3C-6 0 -4 -3 0 -9Z"); }
	const embers = `<path d="${em}" fill="${HOT}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(p.em)}"/>`;
	const pop = K.star(tx + p.spx, ty + p.spy, 8.5, { rot: p.spx * 6, op: p.sp });
	const fx = smoke + embers + pop
		+ K.orbit(tx, ty + 34, { op: p.stars, phase: p.starP, rx: 60 }) + K.zzz(tx + 96, ty - 6, { op: p.zzz, t: p.zt })
		+ K.sparks(cx, cy - 170, { op: p.sparks, phase: p.sparkP, r: 150, ry: 150 }) + K.qmark(tx + 84, ty + 40, { op: p.q, s: 1.7, r: 14 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 80, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, legs + shoes + bodyG) + fx;
}

/* ---------- clips ---------- */
const top = (p) => p.x + p.bx + p.br * 4;
const spring = {
	lag: { drive: top, k: 130, c: 6, gain: -1.5, max: 46 },
	lkx: { drive: top, k: 210, c: 5.5, gain: -0.8, max: 20 },
	lky: { drive: (p) => p.y + p.by - p.sy * 120, k: 170, c: 6, gain: -0.7, max: 18 },
};
const step = ["hL", "hR", "aLf", "aRf", "hLabs"];
const mk = (dur, opt, rows, waves = Math.round(dur * 1.5)) => clip(rest, dur, { spring, step, ...opt }, [[0, { ph: 0 }], [dur - 0.002, { ph: waves }, "line"], ...rows]);
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];
const clips = {};

/** Move to a pose between t0 and t1: everything in it holds still until t0. */
const mv = (t0, t1, set, ease) => [[t0, pin(...Object.keys(set))], [t1, set, ease]];
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
const R0 = { aLx: 90, aLy: 196, hLr: 92, aLs: 1, aRx: 314, aRy: 234, hRr: 0, aRs: -1, stA: -82 };   // arms at rest

clips.idle = mk(2.6, { loop: true, shake: [{ p: "lky", t0: 1.45, t1: 2.0, amp: 3, hz: 5, grow: 0.2, decay: 0.2 }, { p: "lkx", t0: 0, t1: 2.6, amp: 7, hz: 0.7692 }, { p: "lag", t0: 0, t1: 2.6, amp: 5, hz: 0.3846 }] }, [
	[0, { sy: 1, sx: 1, bx: -3, br: -3, lean: -4, aLx: 90, aLy: 196, hLr: 92 }], [0.65, { sy: 1.03, sx: 0.975, lean: -8, aLx: 88, aLy: 191 }],
	[1.3, { sy: 1, sx: 1, bx: 4, br: 1.5, lean: 0, aLx: 93, aLy: 200, hLr: 100 }], [1.95, { sy: 1.03, sx: 0.975, lean: -6, aLx: 90, aLy: 193 }],
	...blink(0.6),
	[0.06, { fLr: 13 }], [0.14, { fLr: 0 }, "in"], [0.24, { fLr: 13 }, "out"], [0.32, { fLr: 0 }, "in"], [0.44, { fLr: 13 }, "out"],
	/* the quirk: he holds the marshmallow over his own side flame, which reaches up to toast it */
	...mv(0.98, 1.1, { px: 0.8, py: -0.4 }, "out"),
	...mv(1.06, 1.36, { aRx: 304, aRy: 204, stA: -103, lidR: 0.2, lidL: 0.34, bRy: -12, bLy: 0 }, "inOut"),
	...mv(1.3, 1.5, { lkx: 9, lky: -15 }, "backOut"), [1.95, { lkx: 9, lky: -15 }],
	[1.98, { aRx: 304, aRy: 204, stA: -103, bRy: -12 }], [2.3, { aRx: 314, aRy: 234, stA: -82, lidR: 0.4, lidL: 0.46, bRy: -6, bLy: 3, lkx: 0, lky: 0 }, "inOut"],
	[2.04, { px: 0.8, py: -0.4 }], [2.16, { px: -0.45, py: 0.1 }, "out"],
	...mv(2.12, 2.26, { ms: -2.3, mw: 46 }, "backOut"), [2.5, { ms: -1.6, mw: 40 }],
	[2.18, { sp: 0, spx: 0, spy: 0 }], [2.22, { sp: 1 }], [2.5, { spx: -30, spy: -40 }, "out"], [2.42, { sp: 1 }], [2.5, { sp: 0 }],
]);

/* Blink: he sinks to a dim ember, winks, flickers on and off, then flares. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.45, t1: 0.7, amp: 1.3, hz: 14, grow: 0.5 }, { p: "bx", t0: 0.7, t1: 1, amp: 4, hz: 14, grow: 0.5 }, { p: "glow", t0: 0.5, t1: 1, amp: 0.2, hz: 5, grow: 0.2 }, { p: "stA", t0: 0.6, t1: 1, amp: 7, hz: 14, grow: 0.6 }, { p: "lean", t0: 0.7, t1: 1, amp: 5, hz: 14, grow: 0.5 }] }, [
	[0.1, { sy: 1.05, sx: 0.96, tall: 1.12, bx: -9, br: -6, px: -0.95, lidL: 0.3, lidR: 0.3, ms: -2.2, mw: 46 }],
	[0.14, pin("size", "glow", "fa", "wide", "lean", "aLx", "aLy", "hLr", "aLs", "aRx", "aRy", "stA", "bLr", "bRr", "bLy", "bRy", "mc", "mo", "low", "fLr", "py")], [0.2, { hL: H.fist }],
	[0.46, { sy: 0.93, sx: 1.06, size: 0.8, tall: 0.85, wide: 1.04, glow: 0.36, fa: 1.6, bx: 9, br: 5, lean: 6, aLx: 126, aLy: 298, hLr: 0, aLs: 1, aRx: 298, aRy: 262, stA: -66, fLr: 0,
		lidL: 0.08, lidR: 1, low: 0.2, px: -0.95, py: 0.1, bLr: 18, bRr: -14, bLy: 6, bRy: 5, mw: 13, mo: 0.2, mc: 0, ms: 0 }, "backOut"],
	[0.62, { smoke: 0, smT: 0 }], [0.74, { smoke: 0.8 }], [1.0, { smT: 0.7, smoke: 0.8 }, "line"],
	[1.0, { sy: 0.84, sx: 1.15, size: 0.68, tall: 0.72, glow: 0.2, bx: 21, br: 12, lean: 13, aLx: 132, aLy: 310, aRx: 292, aRy: 270, stA: -64 }, "line"],
]);

clips.attack = mk(0.85, { from: endPose({ rest, clips }, "windup") }, [
	[0, { em: 0, emT: 0 }], [0.034, { hLabs: 0 }],
	[0.033, { sy: 0.94, sx: 1.04, size: 0.9, tall: 0.95, glow: 0.8, bx: 2, br: 1, lean: 0, smoke: 0, lidL: 0.1, lidR: 0.1, low: 0 }, "in"],
	[0.067, { y: -16, sy: 1.15, sx: 0.89, size: 1.08, tall: 1.3, wide: 1.06, glow: 1, flare: 1, fa: 8, bx: -13, br: -7, lean: -14, em: 1, aLx: 58, aLy: 158, hL: H.splay, hLr: 0, aLs: 0.3, aRx: 340, aRy: 150, stA: -72, aRs: -0.3,
		lidL: 0, lidR: 0, mo: 1, mw: 42, mc: 0.5, ms: 0, teeth: 0, bLr: -6, bRr: 6, bLy: -8, bRy: -11, fLr: 26, fRr: -24, px: -0.7 }, "line"],
	[0.133, { y: -26, size: 1.1, tall: 1.3, wide: 1.1, bx: -21, br: -11, lean: -20, aLx: 50, aLy: 132, aRx: 346, aRy: 124, emT: 0.3 }, "out"],
	[0.27, { y: 0, sy: 1.08, sx: 0.93, tall: 1.3, fLr: 0, fRr: 0 }, "in"],
	[0.32, { sy: 0.88, sx: 1.13, size: 1.06, tall: 1.05, flare: 0.5, bx: -16, br: -8, lean: -6, aLx: 56, aLy: 176, aRx: 340, aRy: 176, mo: 0.6, teeth: 1, mc: 1 }, "out"],
	[0.36, { em: 1 }], [0.44, { sy: 1.04, sx: 0.97, size: 1, tall: 1.12, flare: 0, wide: 1, fa: 4, em: 0, emT: 1,
		aLx: 60, aLy: 196, hLr: 0, mo: 0.45, mw: 48, lidL: 0.28, lidR: 1, low: 0.25, bLr: 14, bRr: -8, bLy: 3, bRy: -2, ms: -2 }],
	[0.4, { hL: H.point }],   // a plain sideways point at the player
	
	[0.62, { sy: 1, sx: 1, tall: 1, bx: -14, br: -7, aLx: 58, aLy: 192, aRx: 336, aRy: 184, stA: -72, mo: 0.45, lidR: 1, low: 0.25, lidL: 0.28, bLr: 14, bRr: -8, bLy: 3, bRy: -2, px: -0.7, lean: -6, mw: 48, mc: 1, ms: -2 }],
	[0.72, { teeth: 0, mo: 0 }], [0.57, { hL: H.open }],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 8, br: 5, sx: 1.13, sy: 0.88, size: 0.92, tall: 0.8, glow: 0.78, lidL: 1, lidR: 1, low: 0.3, mo: 0.5, mc: -0.7, mw: 42, teeth: 1, ms: 0, bLr: -16, bRr: 18, bLy: -4, bRy: -8,
		aLx: 72, aLy: 180, hL: H.splay, hLr: 0, aRx: 320, aRy: 196, stA: -72, aRs: -0.4, fLr: 0 }, "out"],
	[0.17, { bx: 21, br: 12, sx: 0.95, sy: 1.06, size: 1, tall: 1.16, glow: 1, aLx: 66, aLy: 150, aRx: 318, aRy: 160, stA: -74, fLy: 349, fLx: 166, fLr: 24 }],
	[0.32, { bx: -7, br: -6, sx: 1.03, sy: 0.97, tall: 0.98, fLy: 360, fLx: 158, fLr: 13, lidL: 0.46, lidR: 0.4, low: 0, mo: 0.15, mc: -0.3, teeth: 0, aLx: 76, aLy: 212, aRx: 318, aRy: 226, stA: -86, bLr: 10, bRr: 12, bLy: 3, bRy: -6 }],
	[0.44, { bx: -3, br: -3, sx: 1, sy: 1, tall: 1, hL: H.open, ...R0 }],
]);

clips.hitSpin = mk(1.5, { shake: [{ p: "bx", t0: 1.36, t1: 1.48, amp: 3, hz: 12, decay: 0.6 }] }, [
	[0.08, { sy: 1.08, sx: 0.93, lidL: 0, lidR: 0, pr: 0.4, mo: 0.35, mw: 26, mc: 0, ms: 0, bLy: -8, bRy: -11, bLr: 0, bRr: 0, aLx: 72, aLy: 196, aRx: 330, aRy: 196, hL: H.splay, hLr: 0, stA: -70, br: 0, bx: 0, lean: 0, fLr: 0 }],
	[0.1, { turn: 0, twist: 0, y: 0, tall: 1, wide: 1, fa: 4 }], [0.24, { turn: 150 }, "in"], [0.76, { turn: 930 }, "line"], [0.94, { turn: 1080 }, "out"], [0.96, { turn: 0 }, "hold"],
	[0.3, { twist: 46, y: -22, tall: 1.28, wide: 0.86, fa: 7, aLx: 50, aLy: 176, aRx: 350, aRy: 170, aRs: -0.3, aLs: 0.3, fLx: 186, fRx: 214, stA: -76 }, "out"], [0.72, { twist: 46, y: -22, fLx: 186, fRx: 214, tall: 1.28, wide: 0.86 }],
	[0.9, { y: 0, twist: 0, fLx: 152, fRx: 248, tall: 1.1, wide: 1, sy: 1.04, sx: 0.96, ...pin("aLx", "aLy", "aRx", "aRy", "stA") }, "in"], [0.96, { sy: 0.86, sx: 1.15, tall: 0.8, twist: -24 }, "out"], [1.08, { twist: 0, tall: 1, fa: 4 }],
	[0.6, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.25, mw: 34, mc: -0.2, ms: 1, bLr: -16, bRr: 18 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.02, { fLy: 360, fLx: 152 }], [1.06, { fLy: 353 }], [1.1, { sy: 1.03, sx: 0.97, bx: -15, br: -9, fLx: 136, fLy: 360, aLx: 70, aLy: 236, hLr: 40, aRx: 336, aRy: 160, stA: -100 }],
	[1.24, { bx: 13, br: 8, hLr: 0, aLx: 84, aLy: 150, aRx: 322, aRy: 240, stA: -60, ms: -1.2, mc: 0.1, sy: 1, sx: 1 }],
	[1.34, { lidL: 0, lidR: 0, pr: 0.4 }], [1.36, { bx: -5, br: -4, aLx: 78, aLy: 212, aRx: 316, aRy: 230, stA: -84, mo: 0, fLx: 136, fLy: 360, hL: H.open, hLr: 92, aRs: -1, aLs: 1 }], [1.43, { fLx: 150, fLy: 354 }],
]);

/* Blink on him: he nods off, sinks until he is nearly out with a wisp of smoke, then relights with a start. */
clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.28, t1: 1.46, amp: 3, hz: 11, decay: 0.6 }] }, [
	[0.25, { lidL: 0.7, lidR: 0.66, bLr: -12, bRr: 16, bLy: 0, bRy: -2, px: -0.1, py: 0.3, sy: 0.97, sx: 1.03, size: 0.94, tall: 0.9, glow: 0.8, br: -1, bx: 0, lean: 4, aLx: 92, aLy: 250, hLr: 60, aRx: 310, aRy: 244, stA: -72, mc: 0.1, ms: 0, mo: 0, mw: 40, fLr: 0 }],
	[0.5, { mo: 0.95, mw: 28, mc: 0, lidL: 0.94, lidR: 0.94, tall: 1.12, sy: 1.04, sx: 0.97, lean: 10, br: 3, aLx: 78, aLy: 226, aRx: 322, aRy: 222, glow: 0.7 }], [0.7, { mo: 0.95, lean: 10, tall: 1.12 }],
	[0.92, { mo: 0, mw: 30, mc: 0.25, lidL: 1, lidR: 1, br: -7, bx: -6, lean: -8, size: 0.6, tall: 0.7, glow: 0.14, fa: 0.8, sy: 0.95, sx: 1.04, aLx: 110, aLy: 300, aRx: 296, aRy: 296, stA: -22, by: 0 }, "inOut"],
	[0.8, { smoke: 0, smT: 0, zzz: 0, zt: 0 }], [0.92, { smoke: 1, zzz: 1 }], [1.1, { smT: 1, zt: 1, smoke: 1, zzz: 1 }, "line"], [1.14, { smoke: 0, zzz: 0 }], [1.2, { smT: 0, zt: 0 }, "hold"],
	[1.08, { br: -9, bx: -8, lean: -14, size: 0.5, tall: 0.6, glow: 0.04, sy: 0.9, sx: 1.08, y: 0, flare: 0, em: 0, emT: 0, ...pin("pr", "hLr", "lidL", "lidR", "bLy", "bRy", "bLr", "bRr", "mo", "mw", "mc", "aLx", "aLy", "aRx", "aRy", "stA", "px", "py", "aRs", "aLs", "fa") }, "in"],
	[1.15, { br: 3, bx: 3, lean: 8, size: 1.12, tall: 1.4, glow: 1, flare: 0.9, fa: 8, y: -14, sy: 1.14, sx: 0.9, lidL: 0, lidR: 0, pr: 0.36, bLy: -10, bRy: -13, bLr: 0, bRr: 0, mo: 0.4, mw: 28, mc: -0.2, em: 1,
		aLx: 60, aLy: 150, aRx: 340, aRy: 146, stA: -84, hL: H.splay, hLr: 0, aRs: -0.4, aLs: 0.4, px: -0.2, py: 0 }, "out"],
	[1.24, { y: 0, sy: 0.93, sx: 1.07, size: 1.04, tall: 1.2, flare: 0.3 }, "in"],
	[1.34, { sy: 1, sx: 1, size: 1, tall: 1, flare: 0, fa: 4, em: 0, emT: 1, lidL: 0.3, lidR: 0.26, pr: 0.56, mo: 0, mc: 0.4, mw: 38, aLx: 76, aLy: 204, aRx: 318, aRy: 226, br: -3, bx: -3, lean: -4 }], [1.4, { hL: H.open, aRs: -1, aLs: 1, emT: 0 }],
]);

clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.86, t1: 0.98, amp: 4, hz: 12 }] }, [
	[0.1, { sy: 0.94, sx: 1.06, lidL: 0.9, lidR: 0.9, low: 0.3, mw: 30, mc: 0, ms: 0, eLy: 8, eRy: 8, my: -8 }],
	[0.2, { eLy: 50, eRy: 52, my: -56, sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, low: 0, mw: 38, mc: 0.6 }, "backOut"],
	[0.26, { q: 0, sy: 1, sx: 1, ...pin("pr", "py", "px", "cross", "bLy", "bRy", "bLr", "bRr", "mo") }], [0.36, { q: 1, pr: 0.4, py: -0.9, px: 0, cross: 0.5, bLy: -3, bRy: -9, bLr: -14, bRr: 16, mo: 0.7, mw: 50, mc: -0.1, teeth: 1 }, "backOut"],
	[0.44, { aLx: 90, aLy: 196, aRx: 314, aRy: 234, ...pin("hLr", "aRs", "aLs", "stA", "fLr") }], [0.54, { aLx: 66, aLy: 150, hL: H.splay, hLr: 0, aLs: 0.5, aRx: 336, aRy: 156, stA: -84, aRs: -0.5, fLr: 0 }, "backOut"], [0.86, { aLx: 64, aLy: 146, aRx: 338, aRy: 152 }],
	[0.56, { px: -0.7, cross: 0 }], [0.74, { px: 0.7 }], [0.86, { px: 0, py: -0.5 }],
	[0.88, pin("lidL", "lidR", "low", "sy", "sx", "mw", "mo")],
	[0.96, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, low: 0.4, eLy: 50, eRy: 52, my: -56, q: 1, mo: 0.2, mw: 30, teeth: 0 }],
	[1.06, { eLy: 0, eRy: 0, my: 0, sy: 1.06, sx: 0.95, q: 0 }, "backOut"],
	[1.14, { lidL: 0, lidR: 0, low: 0, py: 0.1, px: -0.45, pr: 0.56, sy: 1, sx: 1, mo: 0, mw: 40, mc: 0.2, bLy: -4, bRy: -10 }],
	...blink(1.24, 0, 0.4), [1.2, { aLx: 70, aLy: 170, aRx: 330, aRy: 180 }], [1.3, { hL: H.open }], [1.34, { mc: 0.75, ms: -1.6, hLr: 92, aLs: 1, aRs: -1, stA: -82, fLr: 13 }],
]);

/* Spotlight on him: a little fire in a big light looks pale. He shrinks, shades his eyes, peeks. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.2, t1: 0.56, amp: 1.6, hz: 9 }, { p: "aRy", t0: 0.6, t1: 0.96, amp: 9, hz: 4 }] }, [
	[0.04, { hL: H.flat }], [0.06, { aLf: 1 }], [1.14, { aLf: 0 }],
	[0.1, { lidL: 1, lidR: 1, low: 0.4, br: 7, bx: 10, lean: 10, sy: 0.94, sx: 1.06, size: 0.9, tall: 0.86, glow: 0.7, fa: 2, mo: 0.35, mc: -0.6, teeth: 1, mw: 40, ms: 0, bLr: -16, bRr: 18, bLy: -2, bRy: -8,
		aLx: 150, aLy: 224, hLr: 0, aLs: -0.3, aRx: 300, aRy: 244, stA: -70, fLr: 0 }, "out"],
	[0.2, { sy: 0.97, sx: 1.03, br: 10, bx: 15, lean: 15, size: 0.84, aLx: 148, aLy: 228 }], [0.56, { br: 11, bx: 16, size: 0.8, glow: 0.6, aLx: 148, aLy: 228, hLr: 0, aRx: 300, aRy: 244, stA: -70, lidL: 1, lidR: 1, low: 0.4, mo: 0.35 }],
	/* second beat: he feels about with the marshmallow, and peeks under the hand */
	[0.68, { aRx: 284, aRy: 204, stA: -70, aRs: -0.6 }, "out"], [0.96, { aRx: 284, aRy: 208, stA: -76 }],
	[0.74, pin("aLy", "hLr", "lidL", "lidR", "low", "px", "py", "pr", "mo", "mw", "mc", "teeth")], [0.84, { aLy: 200, hLr: -14, lidL: 0.42, lidR: 0.5, low: 0.15, px: -0.7, py: 0.5, pr: 0.36, mo: 0.1, mw: 22, mc: -0.4, teeth: 0 }, "out"], [0.98, { aLy: 200, lidL: 0.42 }],
	[1.04, { aLy: 228, hLr: 0, lidL: 1, lidR: 1 }, "in"], [1.12, { aLy: 228, aLx: 148, aLs: -0.3, hLr: 0 }], [1.19, { aLs: 1 }], 
	[1.26, { aLx: 90, aLy: 196, hLr: 92, aLs: 1, aRx: 316, aRy: 230, stA: -82, aRs: -1, br: -2, bx: -1, lean: -2, sy: 1, sx: 1, size: 1, tall: 1, glow: 1, fa: 4, lidL: 0.5, lidR: 0.5, low: 0.2, mo: 0, mc: -0.2, faceX: 0 }], [1.2, { hL: H.open }],
	[1.32, { lidL: 1, lidR: 1 }], [1.38, { lidL: 0.3, lidR: 0.3 }], [1.43, { lidL: 1, lidR: 1 }], [1.48, { lidL: 0.46, lidR: 0.4, low: 0, pr: 0.56, mc: 0.6 }],
]);

/* Jitter: a spike, a flat sizzle, a spike the other way, then he is a fizzled ember with a burnt marshmallow. */
const jFace = { lidL: 0, lidR: 0, low: 0, pr: 0.3, px: 0, py: 0, mo: 0.55, teeth: 1, mw: 50, mc: 0, ms: 0, bLy: -10, bRy: -13, bLr: 0, bRr: 0, cross: 0 };
const spike = { y: -12, sy: 1.12, sx: 0.9, size: 1, tall: 1.5, wide: 0.8, fa: 12, lean: -6, br: 0, bx: 0, aLx: 100, aLy: 306, aLs: 0.2, hLr: 0, aRx: 304, aRy: 304, aRs: -0.2, stA: -14, fLx: 178, fRx: 222, fLr: 14, fRr: -14, ...jFace };
const sizzle = { y: 0, sy: 0.86, sx: 1.14, size: 1, tall: 0.5, wide: 1.22, fa: 14, lean: 0, br: 0, bx: 0, aLx: 62, aLy: 170, aLs: -0.6, hLr: 0, aRx: 340, aRy: 166, aRs: 0.6, stA: -80, fLx: 142, fRx: 260, fLr: 0, fRr: 0, ...jFace, cross: 0.5, mw: 56, mo: 0.4 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.86, amp: 4.5, hz: 15, phase: 1.57 }, { p: "x", t0: 0.98, t1: 1.12, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.04, { hL: H.splay }], [0.07, { ...spike, sparks: 1, sparkP: 0, burnt: 0, glow: 1, smoke: 0, smT: 0 }, "out"], [0.33, { ...spike, tall: 1.6 }],
	[0.39, sizzle, "out"], [0.57, { ...sizzle, tall: 0.46 }],
	[0.63, { ...spike, lean: 24, aLx: 66, aLy: 150, aLs: 0.3, aRx: 318, aRy: 300, stA: -18, burnt: 1 }, "out"], [0.84, { ...spike, lean: 28, aLx: 66, aLy: 150, aLs: 0.3, aRx: 318, aRy: 300, stA: -18, sparks: 1, sparkP: 260, glow: 1 }],
	[0.07, { sparkP: 0 }], [0.84, { sparkP: 260 }, "line"], [0.9, { sparks: 0 }], [0.92, { sparkP: 0 }, "hold"],
	...flashes("zap"),
	[0.96, { y: 0, sy: 0.94, sx: 1.06, size: 0.72, tall: 0.7, wide: 1, fa: 1.5, glow: 0.4, lean: 14, br: 5, bx: 3, aLx: 100, aLy: 290, aRx: 304, aRy: 288, aRs: -1, aLs: 1, hL: H.open, hLr: 50, stA: -40, lidL: 0.62, lidR: 0.62, pr: 0.5, cross: 0.35, mo: 0.2, mw: 28, mc: -0.3, teeth: 0, fLx: 158, fRx: 240, fLr: 0, fRr: 0, bLr: -16, bRr: 18, bLy: 2, bRy: -3, smoke: 1 }, "in"],
	[1.14, { sy: 0.94, sx: 1.06, size: 0.72, tall: 0.7, glow: 0.4, lean: 14, br: 5, bx: 3, cross: 0.35, lidL: 0.62, lidR: 0.62, smoke: 1, smT: 1, burnt: 1, aLx: 100, aLy: 290, aRx: 304, aRy: 288, stA: -40, fa: 1.5 }], [1.22, { smoke: 0 }], [1.28, { smT: 0 }, "hold"],
]);

/* The last hit: a gust takes him. He streams out sideways, pops out, and ends as a tiny pilot light on the floor, still offering the marshmallow. */
clips.defeat = mk(1.8, { hold: true, shake: [{ p: "aLy", t0: 0.1, t1: 0.5, amp: 16, hz: 6 }, { p: "aRy", t0: 0.1, t1: 0.5, amp: 16, hz: 6, phase: 3 }, { p: "glow", t0: 0.12, t1: 0.5, amp: 0.25, hz: 7 }, { p: "lean", t0: 0.08, t1: 0.5, amp: 9, hz: 8, grow: 0.4 }, { p: "bx", t0: 0.08, t1: 0.5, amp: 3, hz: 8, grow: 0.4 }, { p: "lean", t0: 1.1, t1: 1.8, amp: 3, hz: 1.5 }] }, [
	[0.06, { bx: 8, br: 6, sx: 0.88, sy: 1.14, tall: 1.3, lidL: 0, lidR: 0, pr: 0.34, mo: 0.9, mw: 30, mc: 0, ms: 0, bLy: -9, bRy: -12, bLr: 0, bRr: 0, hL: H.splay, hLr: 0, aLx: 72, aLy: 170, aRx: 316, aRy: 176, stA: -80, aRs: -0.3, aLs: 0.3, fLr: 0, lean: 0, glow: 0.8, px: -0.2 }, "out"],
	[0.2, { sx: 1, sy: 1, bx: 16, br: 10, lean: 30, tall: 1.45, fa: 10, wide: 0.9 }], [0.5, { bx: 24, br: 16, lean: 44, tall: 1.6, fa: 12, wide: 0.82, aLx: 84, aLy: 150, aRx: 306, aRy: 176, stA: -84, fLy: 360, fLr: 0, fLx: 158, y: 0, x: 0, glow: 0.6, size: 1 }, "in"],
	[0.5, pin("lidL", "lidR", "low", "mo", "mw", "mc", "pr", "fRx", "fRr", "fRy", "kL", "kR", "by", "teeth", "bLy", "bRy", "bLr", "bRr", "hLr", "stA", "toast", "px", "py")],
	[0.58, { y: -34, x: 14, size: 0.55, tall: 0.7, lean: 0, fa: 0.6, wide: 1, glow: 0, bx: 0, br: 0, sx: 0.9, sy: 1.1, lidL: 1, lidR: 1, low: 0.3, mo: 0.3, mw: 22, mc: -0.4, fLx: 156, fRx: 244, fLr: 26, fRr: -26, aLx: 96, aLy: 200, aRx: 310, aRy: 200, smoke: 0, smT: 0 }, "out"],
	[0.74, { y: 0, by: 0, sy: 1.08, sx: 0.93 }, "in"],
	[0.8, { by: 40, sy: 0.74, sx: 1.22, fLx: 134, fRx: 270, fLy: 350, fRy: 350, fLr: 48, fRr: -48, kL: -0.7, kR: 0.7, aLx: 108, aLy: 296, aRx: 292, aRy: 298, hL: H.open, hLr: 30, stA: -62, aRs: -1, aLs: 1, smoke: 1 }, "out"],
	[0.9, { by: 32, sy: 1.0, sx: 1.0, y: -7 }, "out"], [1.0, { by: 40, sy: 0.9, sx: 1.08, y: 0 }, "in"],
	[1.1, { sy: 0.94, sx: 1.05, lidL: 0, lidR: 0, low: 0, pr: 0.42, mo: 0.12, mw: 20, mc: -0.5, bLy: -6, bRy: -10, bLr: -14, bRr: 16, px: 0, py: -0.7, smT: 1, tall: 0.7, glow: 0 }],
	[1.16, { smoke: 1 }], [1.24, { smoke: 0 }], [1.26, { smT: 0 }, "hold"],
	[1.2, pin("size", "tall", "glow", "fa", "flare")], [1.3, { size: 0.68, tall: 0.95, glow: 0.6, fa: 3, flare: 0.3, px: 0.6, py: -0.2 }, "backOut"], [1.42, { flare: 0 }],
	[1.34, pin("aRx", "aRy", "stA", "toast", "mo", "mw", "mc", "teeth", "bLr", "bRr", "bLy", "bRy", "low", "lidL", "lidR", "pr", "ms")],
	[1.56, { aRx: 312, aRy: 226, stA: -112, aRs: -0.6, toast: 1, mo: 0.4, mw: 46, mc: 1, teeth: 1, ms: -1, bLr: -12, bRr: 14, bLy: -5, bRy: -9, low: 0.3, lidL: 0.2, lidR: 0.2, pr: 0.56, px: -0.5, py: 0, br: -4 }, "backOut"],
	[1.8, { aRx: 310, aRy: 222, stA: -116, br: -5, size: 0.7 }],
]);

const crouch = { sy: 0.86, sx: 1.14, size: 1, tall: 0.8, br: 0, bx: 0, y: 0, lean: 0, flare: 0, fa: 4, em: 0, aLx: 92, aLy: 262, aRx: 306, aRy: 262, hL: H.fist, hLr: 0, aLs: 1, aRs: -1, stA: -70, mo: 0.4, mc: 1, teeth: 1, mw: 50, ms: 0, lidL: 0.1, lidR: 0.1, low: 0.1, bLy: -6, bRy: -9, bLr: 0, bRr: 4, px: -0.2, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch], [0, { emT: 0 }],
	[0.1, { sy: 1.18, sx: 0.87, tall: 1.3, y: -14, aLx: 80, aLy: 170, aRx: 322, aRy: 160 }, "in"],
	[0.34, { y: -66, sy: 1.02, sx: 0.98, size: 1.06, tall: 1.4, flare: 0.5, fa: 8, aLx: 62, aLy: 96, aRx: 338, aRy: 84, stA: -84, hL: H.splay, aLs: 0.3, aRs: -0.3, fLx: 146, fLy: 348, fRx: 262, fRy: 342, fLr: 26, fRr: -30, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 0.9, mw: 48, teeth: 0, br: 5, lean: 10 }, "out"],
	[0.2, { em: 0 }], [0.3, { em: 1 }], [0.6, { em: 1 }], [0.74, { em: 0, emT: 1 }], [0.8, { emT: 0 }, "hold"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, tall: 1.3, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: -2, lean: 0 }, "in"],
	[0.63, { sy: 0.82, sx: 1.2, tall: 0.7, flare: 0, aLx: 70, aLy: 150, aRx: 334, aRy: 140, lean: -8 }, "out"],
	[0.78, { sy: 1.05, sx: 0.96, tall: 1.15, fa: 4, low: 0.25, lidL: 0.1, lidR: 0.1, aLx: 64, aLy: 110, hL: H.fist, aLs: 0.6, aRx: 318, aRy: 232, aRs: -1, stA: -80, lean: 8, br: -4, mo: 0.6, teeth: 1 }],
	[0.9, { aLy: 160, aLx: 70, sy: 0.97, sx: 1.03, tall: 0.95 }], [1.0, { aLy: 106, aLx: 62, sy: 1.03, sx: 0.97, tall: 1.15 }, "out"],
	[1.2, crouch],
]);

clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0, mw: 40, mc: 0.75, bx: -3, br: -3, lean: -4, aLx: 90, aLy: 196, hLr: 92, aLs: 1, bRy: -6, bLy: 3, stA: -82, aRx: 314, aRy: 234, lidL: 0.46, lidR: 0.4 }],
	[0.08, { mo: 0.5, mw: 34 }], [0.2, { mo: 0.1, mw: 40 }], [0.3, { mo: 0.6, mw: 32 }], [0.42, { mo: 0.1, mw: 40 }], [0.55, { mo: 0.45, mw: 36 }], [0.66, { mo: 0.15 }], [0.78, { mo: 0.5, mw: 34 }], [0.9, { mo: 0, mw: 40 }],
	[0.28, { aLx: 70, aLy: 176, hLr: 35, aLs: 0.5, bRy: -13, lean: -12, br: -6, bx: -6, lidL: 0.3, lidR: 0.24 }, "backOut"], [0.5, { aLx: 78, aLy: 192, hLr: 87, bRy: -8 }], [0.56, { bLy: -3, lean: 0, br: -2, stA: -112, aRx: 322, aRy: 206 }, "backOut"], [0.74, { stA: -100, aRx: 320, aRy: 212 }], [0.92, { stA: -82, aRx: 314, aRy: 234 }], [0.7, { aLx: 68, aLy: 172, hLr: 29, bRy: -12, lean: -10 }, "out"], [0.9, { aLx: 90, aLy: 196, hLr: 92, aLs: 1 }], [0.8, { bLy: 3 }],
	...blink(0.62),
]);

export default { id: "flick", name: "Flick", color: C.lilac, view: [400, 400], rest, draw, clips };
