/* Dot, a hero. The raccoon detective: curious, dry, never fooled. Power: Spotlight (a flash through the magnifying glass).
   Artwork adapted from "Seymore the raccoon" by null-painter-error, CC BY 4.0 (credit required): same head, whiskers, mask, snout, ears, fedora, open coat, tie and fat tail,
   with fewer nodes, our colours, our even line. All art below is written in the coordinates of the source picture (393 x 524) and put in our view by S().
   One idea: a huge fedora head sitting right on a coat collar. Loose parts: tail, hat, tie. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";
import { wear, worn } from "./_wear.mjs";

const FUR = "#9ca7c6", FUR_D = "#7d89ad", MASK = "#454f86", MASK_D = "#33374f", CREAM = "#f6efe2", CREAM_D = "#e2d3c0", PINK = "#ffbcae";
const COAT = "#f3b033", COAT_D = "#d18c1e", COAT_L = "#ffd685", HAT = "#e0a03a", HAT_D = "#b87a22", HAT_L = "#f8ca78", TIE = C.red, TIE_D = "#cf4d1c", GOLD = C.yellow, WOOD = "#7a4316", GLASS = "#d6eeff";
/* outfits: 0 the detective, 1 space explorer, 2 gala night. Cloth colours: coat, its shade, collar and cuffs, chest, chest shade, leg, leg shade, paw or boot */
const WEAR = [[COAT, COAT_D, COAT_L, CREAM, FUR_D, FUR, FUR_D, MASK], ["#f2f5fb", "#c3cde2", C.red, C.blue, "#1f5fe0", "#f2f5fb", "#c3cde2", C.blue], ["#a32a50", "#7b1a3b", "#dc6c8e", "#ffffff", "#d5dbe8", FUR, FUR_D, MASK]];
const H = K.HAND, PIV = [200, 360], NECK = [203, 236], Z = 0.6, rad = (d) => d * Math.PI / 180;
const S = (x, y) => [200 + (x - 215) * Z, 360 + (y - 517) * Z], T = (d) => K.tp(S, d), P = ([x, y]) => `${n(x)} ${n(y)}`;
const BONE = 40, SH_L = S(172, 343), SH_R = S(248, 347), HIP_L = S(182, 432), HIP_R = S(249, 428), THIGH = 25;

export const rest = {
	outfit: 0, x: 0, y: 0, r: 0, tumble: 0, tw: 1,                         // whole figure
	bx: 0, by: 0, br: 0, sx: 1, sy: 1,                       // body over planted feet
	hx: 0, hy: 0, hr: 0, hat: 0, hatX: 0, hatY: 0, ear: 0, nx: 0, ny: 0,            // head on the collar: shift, tilt; hat tilt and lift; ears
	aLx: 171, aLy: 306, aLs: 1, aLf: 0, hL: H.fist, hLr: -6,  // wrist target (kept in reach of two fixed bones), elbow side, in front of the head (aLf 1 = forearm and glove, 2 = whole arm; aRf 1 = arm, that glove is always in front), hand shape, turn
	aRx: 292, aRy: 268, aRs: 1, aRf: 0, hR: H.fist, hRr: 10,
	mag: 1, mg: 28, fold: 0, peek: 0, fog: 0, legF: 0,                       // legF 1: sitting, legs over the coat. Magnifier: shown, tilt in the fist, 1 = folded shut, 1 = the big eye shows in it
	fLx: 179, fLy: 360, fLr: 0, fRx: 232, fRy: 360, fRr: 0,
	eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.16, lidR: 0.05, low: 0, px: 0.35, py: 0, cross: 0, pr: 0.55,
	bLy: 0, bLr: 6, bRy: -1, bRr: 8, mw: 25, mo: 0, mc: 0.8, ms: 1, teeth: 0, mx: 0, my: 0,
	tail: 0, tailC: 0, puff: 0, tie: 0, ouch: 0,                               // tail swing from its root, extra curl; tie swing
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	gl: 0, glR: 0, fl: 0, flo: 0, bu: 0, sw: 0, swA: 0, hAbs: 0,                   // glint on the lens; the flash: how far it has flown 0..1, opacity
};

const HEAD = [[92, 198], [40, 233], [63, 246], [38, 268], [67, 270], [54, 287], [180, 301], [250, 316], [315, 298], [367, 287], [346, 270], [379, 269], [347, 246], [373, 234], [344, 204], [343, 130], [218, 88], [95, 130]]; // the head outline as a polygon, to test what crosses it
/** Two bones of fixed length. The target is pulled into reach, so an arm never stretches and never folds flat. */
function bones([ax, ay], tx, ty, side, L) {
	const dx = tx - ax, dy = ty - ay, l0 = Math.hypot(dx, dy) || 1, k = Math.min(1, Math.abs(side)), l1 = K.clamp(l0, L * 1.0, L * 1.97), l = l1 + (L * 1.997 - l1) * (1 - k) /* a side that blends from 1 to -1 passes through a straight arm, so the elbow never jumps */, ux = dx / l0, uy = dy / l0, h = Math.sqrt(Math.max(0, L * L - l * l / 4)) * (side < 0 ? -1 : 1);
	const w = [ax + ux * l, ay + uy * l], e = [ax + ux * l / 2 - uy * h, ay + uy * l / 2 + ux * h];
	return { a: [ax, ay], e, w, angle: Math.atan2(w[1] - e[1], w[0] - e[0]) * 180 / Math.PI };
}
/** A coat sleeve on the bones: wide at the shoulder, a soft elbow, a turned-back cuff. */
function sleeve({ a, e, w, angle }, W) {
	const at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], c0 = at(e, a, 0.62), c1 = at(e, w, 0.62), ctr = [], N = 8;
	ctr.push(a, at(a, c0, 0.5)); for (let i = 0; i <= N; i++) { const t = i / N; ctr.push(at(at(c0, e, t), at(e, c1, t), t)); } ctr.push(w);
	const L = [], R = [], m = ctr.length - 1;
	ctr.forEach((c, i) => { const p = ctr[Math.max(0, i - 1)], q = ctr[Math.min(m, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, t = i / m, hw = 13.6 - 2.6 * Math.sin(Math.PI * Math.min(1, t * 1.05) * 0.5) + 0.6 * t; L.push([c[0] + nx * hw, c[1] + ny * hw]); R.push([c[0] - nx * hw, c[1] - ny * hw]); });
	const back = Math.atan2(a[1] - ctr[1][1], a[0] - ctr[1][0]), cap = [-50, 0, 50].map((d) => [a[0] + 13.6 * Math.cos(back - rad(d)), a[1] + 13.6 * Math.sin(back - rad(d))]);
	const d = K.curve([...R.slice().reverse(), ...cap, ...L]) + "Z";
	const low = `M${L.concat(ctr.map((c, i) => ((u) => [c[0] + (L[i][0] - c[0]) * u, c[1] + (L[i][1] - c[1]) * u])(1 - 0.75 * Math.min(1, i / 4))).reverse()).map(P).join("L")}Z`;
	const f = K.place({ x: w[0], y: w[1], r: angle }), cuff = K.tp(f, "M-15 -13C-16 -15 -14 -15.5 -12 -15.5L-1 -15C2 -15 3 -12 3 -8L3 8C3 12 2 15 -1 15L-12 15.5C-14 15.5 -16 15 -15 13C-13 5 -13 -5 -15 -13Z");
	/* no line round the shoulder cap: the sleeve melts into the coat */
	return `<path d="${K.curve(L)}${K.curve(R)}" fill="none" stroke="${INK}" stroke-width="${n(OUT * 2)}" stroke-linejoin="round" stroke-linecap="round"/>` + shape(d, W[0], { inside: `<path d="${low}" fill="${W[1]}"/>`, line: 0 }) + shape(cuff, W[2]);
}
/** A stubby leg with a dark paw, drawn as one shape from the hip to a foot that stays where it is put. */
function leg(hip, fx, fy, r, W) {
	const f = K.place({ x: fx, y: fy, r }), dx = fx - hip[0], dy = fy - 14 - hip[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, h = (s) => P([hip[0] + nx * s, hip[1] + ny * s]), q = (x, y) => P(f(x, y));
	const d = `M${h(-13)}C${h(-14)} ${q(-13, -30)} ${q(-15, -16)}C${q(-17, -7)} ${q(-16, 0)} ${q(-8, 0)}L${q(11, 0)}C${q(20, 0)} ${q(20, -9)} ${q(17, -16)}C${q(14, -30)} ${h(14)} ${h(13)}C${P([hip[0] + nx * 13 - dx / l * 11, hip[1] + ny * 13 - dy / l * 11])} ${P([hip[0] - nx * 13 - dx / l * 11, hip[1] - ny * 13 - dy / l * 11])} ${h(-13)}Z`;
	const boot = W[7] === C.blue, paw = K.tp(f, boot ? "M-24 -16L-14 -16L-9 -16L-3 -16L4 -16L9 -16L16 -16L26 -16L26 6L-24 6Z" : "M-24 -15L-14 -11L-9 -20L-3 -11L4 -21L9 -11L16 -19L26 -13L26 6L-24 6Z"), sh = K.tp(f, "M7 -60C6 -30 8 -10 11 6L32 6L32 -60Z");
	return shape(d, W[5], { inside: `<path d="${sh}" fill="${W[6]}"/><path d="${paw}" fill="${W[7]}"/>` }) + line(K.tp(f, boot ? "M-14.5 -16L16.5 -16" : "M3 -1.5L3 -6M10 -1.5L10 -5.5"));
}
const TAIL = [[176, 410, 11], [150, 409, 17], [122, 400, 24], [94, 386, 30], [68, 368, 35], [44, 348, 37]].map(([x, y, r]) => [...S(x, y), r * Z]);
function tail(p) {
	const pts = [[...TAIL[0]]]; let a = 0;
	for (let i = 1; i < TAIL.length; i++) { a += rad(p.tail * 0.32 + p.tailC * i * 0.12); const dx = TAIL[i][0] - TAIL[i - 1][0], dy = TAIL[i][1] - TAIL[i - 1][1], c = Math.cos(a), s = Math.sin(a), o = pts[i - 1]; pts.push([o[0] + dx * c - dy * s, o[1] + dx * s + dy * c, TAIL[i][2]]); }
	const pf = 1 + p.puff * 0.32, m = pts.length - 1, at = (t) => { const v = K.clamp(t, 0, 1) * m, i = Math.min(m - 1, Math.floor(v)), u = v - i, A = pts[Math.max(0, i - 1)], B = pts[i], D = pts[i + 1], E = pts[Math.min(m, i + 2)]; return [0, 1, 2].map((k) => 0.5 * (2 * B[k] + (D[k] - A[k]) * u + (2 * A[k] - 5 * B[k] + 4 * D[k] - E[k]) * u * u + (3 * B[k] - A[k] - 3 * D[k] + E[k]) * u ** 3)); };
	const pt = (t, s) => { const c = at(t), td = K.clamp(t, 0.03, 0.97), q0 = at(td - 0.02), q1 = at(td + 0.02), l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, ux = (q1[0] - q0[0]) / l, uy = (q1[1] - q0[1]) / l, ov = Math.max(0, t - 1) * 70; return [c[0] + ux * ov - uy * c[2] * s * pf, c[1] + uy * ov + ux * c[2] * s * pf]; };
	const N = 7, up = [], dn = []; for (let i = 0; i <= N; i++) { up.push(pt(i / N, 1)); dn.push(pt(i / N, -1)); }
	const e = at(1), b = at(0.96), an = Math.atan2(e[1] - b[1], e[0] - b[0]), cap = [60, 30, 0, -30, -60].map((d) => [e[0] + e[2] * pf * Math.cos(an + rad(d)), e[1] + e[2] * pf * Math.sin(an + rad(d))]);
	const d = K.curve([...up, ...cap, ...dn.reverse()]) + "Z", band = (t0, t1) => { const A = [], B = []; for (const s of [-1.4, -0.7, 0, 0.7, 1.4]) { const bow = 0.07 * (1 - s * s / 2); A.push(pt(t0 + bow, s)); B.push(pt(t1 + bow, s)); } return K.curve(A) + "L" + K.curve(B.reverse()).slice(1) + "Z"; };
	const sh = []; for (let i = 0; i <= N; i++) sh.push(pt(i / N, -0.3)); for (let i = N; i >= 0; i--) sh.push(pt(i / N, -1.6));
	const shEnd = pt(1.35, -1.6), sh2 = pt(1.3, -0.5); sh.splice(N + 1, 0, sh2, shEnd);
	return shape(d, FUR, { inside: [[0.17, 0.32], [0.49, 0.65]].map(([u, v]) => `<path d="${band(u, v)}" fill="${MASK}"/>`).join("") + `<path d="${band(0.83, 1.9)}" fill="${MASK}"/><path d="M${sh.map(P).join("L")}Z" fill="${INK}" opacity="0.18"/>` });
}

function skeleton(p) {
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, inB = K.through(...PIV, body), root = (q) => K.through(...PIV, { x: p.x, y: p.y, r: p.r })(...K.through(200, 215, { r: p.tumble, sx: p.tw })(...q));
	const armL = bones(inB(...SH_L), ...inB(p.aLx, p.aLy), p.aLs, BONE), armR = bones(inB(...SH_R), ...inB(p.aRx, p.aRy), p.aRs, BONE) /* solved after the body has squashed: bones and the glass keep their size */;
	const turn = (arm, r) => (p.hAbs ? r : arm.angle + K.clamp(r, -40, 40)), rL = turn(armL, p.hLr), rR = turn(armR, p.hRr);
	const head = { x: p.hx, y: p.hy, r: p.hr }, inHead = K.through(...NECK, head);
	/* the magnifier: the handle goes through the fist, across the palm */
	const GS = 0.88, grip = K.place({ x: armR.w[0], y: armR.w[1], r: rR })(17 * GS, 0), ma = rR - 90 + p.mg, tipP = K.place({ x: grip[0], y: grip[1], r: ma })(25, 0), la = ma + p.fold * 104, lens = K.place({ x: tipP[0], y: tipP[1], r: la })(27, 0);
	/* the far glove is always in front: when its forearm crosses the head, the forearm comes in front too */
	const hp = HEAD.map((q) => inB(...inHead(...S(...q)))), inside = ([x, y]) => { let c = false; for (let i = 0, j = hp.length - 1; i < hp.length; j = i++) if ((hp[i][1] > y) !== (hp[j][1] > y) && x < (hp[j][0] - hp[i][0]) * (y - hp[i][1]) / (hp[j][1] - hp[i][1]) + hp[i][0]) c = !c; return c; };
	const cuffPts = (arm) => { const f = K.place({ x: arm.w[0], y: arm.w[1], r: arm.angle }); return [f(-17, -17), f(-17, 17), f(-17, 0), f(4, -17), f(4, 17), f(-28, -14), f(-28, 14)]; };
	const overHead = cuffPts(armR).some(inside), overHeadL = cuffPts(armL).some(inside);
	return { overHead, overHeadL, inB, root, armL, armR, rL, rR, head, inHead, GS, grip, ma, tipP, la, lens, hips: [inB(...HIP_L), inB(...HIP_R)] };
}

function draw(q0) {
	const tw = (q0.tw < 0 ? -1 : 1) * (0.62 + 0.38 * Math.min(1, Math.abs(q0.tw))) /* a round body never goes paper thin */, p = { ...q0, tw }, front = tw > 0 ? 1 : 0, ws = worn(p.outfit), W = WEAR[ws.indexOf(1)];
	const k = skeleton(p), { armL, armR, rL, rR, GS } = k, layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	const legs = leg(k.hips[1], p.fRx, p.fRy, p.fRr, W) + leg(k.hips[0], p.fLx, p.fLy, p.fLr, W);
	/* coat, belly, tie */
	const farCoat = shape(T("M232 292C262 318 290 378 298 426C284 433 266 437 246 439L200 439L206 300Z"), W[1]);
	const torso = shape(T("M190 276C160 300 145 372 143 405C143 432 175 449 215 449C254 449 279 432 279 400C279 362 266 322 248 298C238 282 210 270 190 276Z"), ws[0] ? FUR : W[3], { inside: `<path d="${T("M233 316C210 322 198 355 197 388C197 412 213 431 238 431C262 431 277 415 276 392C274 356 262 312 233 316Z")}" fill="${W[3]}"/><path d="${T("M140 300L300 300L300 316C260 322 210 320 140 306Z")}" fill="${W[4]}"/>` + wear(`<path d="${T("M262 300C282 350 282 400 236 452L300 452L300 300Z")}" fill="${W[4]}"/>`, 1 - ws[0]) + wear(`<path d="${T("M130 398C180 414 240 414 290 392L290 426C240 446 180 446 130 430Z")}" fill="${GOLD}" stroke="${INK}" stroke-width="${IN}"/>` + line(T("M236 345L236.1 345.1M238 366L238.1 366.1M239 387L239.1 387.1"), 4), ws[2]) });
	const chest = wear(shape(T("M218 348L262 345C266 345 268 347 268 351L268 384C268 388 266 390 262 390L220 393C216 393 214 391 214 387L214 352C214 350 215 348 218 348Z"), K.WHITE, { line: IN }) + [[229, 361, C.red], [250, 360, GOLD]].map(([x, y, c]) => `<path d="${K.ell(...S(x, y), 4.2)}" fill="${c}"/>`).join("") + line(T("M226 379L256 377"), 3.4, C.green) + line(T("M240 405L240 440"), IN), ws[1])
		+ wear(shape(T("M234 322L210 308C206 316 206 330 210 338Z"), GOLD) + shape(T("M236 322L262 306C267 314 268 328 264 336Z"), GOLD) + shape(K.ell(...S(236, 322), 4.6, 5.4), GOLD), ws[2]);
	const tq = K.place({ x: S(238, 326)[0], y: S(238, 326)[1], r: p.tie }), tie = shape(K.tp(tq, "M-4 0L5 0C8 12 12 20 12 26L3 38C-4 32 -9 27 -10 22C-9 14 -6 8 -4 0Z"), TIE, { inside: `<path d="${K.tp(tq, "M2 -4C5 12 6 24 1 42L24 42L24 -4Z")}" fill="${TIE_D}"/>` }) + shape(K.tp(tq, "M-7 -9L8 -10C10 -7 9 -1 6 2L-4 2C-7 -1 -9 -6 -7 -9Z"), TIE);
	const tieS = wear(tie, ws[0]) + chest;
	const nearCoat = shape(T("M160 284C147 306 142 342 138 372C133 398 125 418 117 437C142 450 172 457 203 460C209 425 211 380 206 345C202 320 194 300 184 284Z"), W[0], { inside: `<path d="${T("M188 280C204 350 200 420 178 470L230 470L230 280Z")}" fill="${W[1]}"/>` + wear(line(T("M150 432L166 404L179 409L163 438Z")), ws[0]) + wear(`<path d="${T("M100 414C140 432 175 440 215 442L215 456C170 454 135 444 100 428Z")}" fill="${C.red}" stroke="${INK}" stroke-width="${IN}"/>`, ws[1]) + wear(`<path d="${T("M206 292C222 330 214 366 178 392C180 356 176 322 178 292Z")}" fill="${W[2]}" stroke="${INK}" stroke-width="${IN}"/>`, ws[2]) }) + `<path d="${K.ell(...S(194, 422), 2.7)}" fill="${INK}" opacity="${1 - ws[1]}"/>`;
	const backCoat = layer(shape(T("M160 284C147 306 142 342 138 372C133 398 125 418 117 437C180 470 250 462 298 428C290 378 262 318 240 286Z"), W[0], { inside: `<path d="${T("M240 280C262 340 268 400 250 470L320 470L320 280Z")}" fill="${W[1]}"/>` + line(T("M206 402L204 468")) }) + shape(T("M172 378C196 384 224 384 248 377L250 397C224 404 196 404 170 398Z"), W[2], { line: IN }) + `<path d="${K.ell(...S(182, 389), 2.4)}${K.ell(...S(239, 388), 2.4)}" fill="${INK}"/>`, 1 - front);
	const collar = shape(T("M240 284L282 322L258 334C248 324 240 308 234 292Z"), W[2]) + shape(T("M156 280C150 298 150 314 153 330C172 334 192 332 210 322C209 306 203 292 196 280Z"), W[2]);
	/* arms and hands */
	const slL = sleeve(armL, W), slR = sleeve(armR, W);
	const handL = K.glove(...armL.w, { r: rL, flip: -1, hand: p.hL, s: GS }), handR = K.glove(...armR.w, { r: rR, flip: 1, hand: p.hR, s: GS });
	const mf = K.place({ x: k.grip[0], y: k.grip[1], r: k.ma }), lf = K.place({ x: k.tipP[0], y: k.tipP[1], r: k.la }), [lx, ly] = k.lens;
	const peekO = p.peek > 0.5 ? 1 : 0, glassD = K.ell(lx, ly, 18.5), ringD = K.ell(lx, ly, 23.5);
	const mag = layer(shape(K.tp(mf, "M-19 -4.4L23 -3.4L23 3.4L-19 4.4C-24 4.4 -24 -4.4 -19 -4.4Z"), WOOD) + shape(K.tp(lf, "M-4 -4.6L4 -4.6L4 4.6L-4 4.6Z"), GOLD) + shape(ringD, GOLD)
		+ shape(glassD, GLASS, { line: IN, inside: `<g opacity="${peekO}"><path d="${glassD}" fill="${MASK}"/>` + K.eye(lx, ly + 1, { rx: 15.5, ry: 17.5, lid: p.lidR, low: p.low, px: p.px, py: p.py, pr: 0.62, skin: FUR }) + `</g>` + `<path d="${glassD}" fill="#f4f8fc" opacity="${n(p.fog * 0.94)}"/>` + layer(line(`M${n(lx - 7)} ${n(ly + 2)}L${n(lx - 7)} ${n(ly + 11)}M${n(lx + 6)} ${n(ly - 3)}L${n(lx + 6)} ${n(ly + 5)}`, 3, C.sky), K.clamp(p.fog * 2 - 1)) })
		+ `<path d="M${n(lx - 12.5)} ${n(ly - 1)}C${n(lx - 12)} ${n(ly - 8)} ${n(lx - 7)} ${n(ly - 12.5)} ${n(lx - 1)} ${n(ly - 13)}" fill="none" stroke="${K.WHITE}" stroke-width="4" stroke-linecap="round"/>`, p.mag);
	/* head */
	const earL = K.place({ x: S(150, 110)[0], y: S(150, 110)[1], r: -p.ear }), earR = K.place({ x: S(318, 100)[0], y: S(318, 100)[1], r: p.ear }), rel = (f, x0, y0, d) => K.tp((x, y) => f((x - x0) * Z, (y - y0) * Z), d);
	const ears = shape(rel(earL, 150, 110, "M218 95C196 52 150 20 110 12C98 30 95 52 99 74C101 90 106 104 114 122L200 130Z"), FUR, { inside: `<path d="${rel(earL, 150, 110, "M127 38C152 42 185 62 202 90L190 118L136 122C126 96 122 62 127 38Z")}" fill="${PINK}" opacity="${front}"/>` })
		+ shape(rel(earR, 318, 100, "M238 102C262 66 310 42 352 33L358 48C356 64 340 90 324 124L250 132Z"), FUR, { inside: `<path d="${rel(earR, 318, 100, "M355 52C330 58 295 78 276 106L316 122L342 82Z")}" fill="${PINK}" opacity="${front}"/>` });
	const headD = T("M92 198C80 210 55 222 40 233C47 240 55 243 63 246C56 253 47 261 38 268L67 270C63 276 58 281 54 287C105 288 150 293 180 299C220 305 270 304 302 298C325 292 346 289 367 287C360 280 353 275 346 270L379 269C370 259 358 252 347 246C356 244 366 240 373 234C364 222 353 211 344 204C343 130 296 88 218 88C140 88 95 130 92 198Z");
	const headS = shape(headD, FUR, { inside: `<path d="${T("M100 190C130 166 162 157 190 157C207 157 218 159 223 164C231 180 233 210 236 240L80 240Z")}${T("M246 240C248 214 254 186 262 168C266 160 276 157 288 158C314 162 332 184 350 206L350 240Z")}" fill="${CREAM}"/>`
		+ `<path d="${T("M20 226L92 199C120 180 150 173 180 173C198 173 210 175 215 180C225 196 229 218 234 240L236 330L20 330Z")}${T("M400 240L346 207C325 186 304 173 283 172C269 172 262 187 258 202C254 216 251 228 248 240L246 330L400 330Z")}" fill="${MASK}"/>`
		+ `<path d="${T("M318 150C330 200 332 250 296 310L420 330L420 150Z")}" fill="${INK}" opacity="0.22"/><path d="${T("M60 120L400 120L400 163C330 176 170 176 100 152L60 152Z")}" fill="${INK}" opacity="${n(0.16 * K.clamp(1 + p.hatY / 26))}"/>` });
	const jaw = p.mo * 13, muzD = T(`M183 270C185 258 199 245 214 238C225 232 240 230 253 231C276 236 306 252 314 261C321 270 322 279 319 286C313 ${297 + jaw * 0.5} 286 ${311 + jaw} 255 ${311 + jaw}C225 ${310 + jaw} 200 ${301 + jaw * 0.6} 188 290C182 283 181 277 183 270Z`);
	const muzzle = shape(muzD, CREAM, { inside: `<path d="${T("M326 262C322 300 280 316 214 304L214 340L340 340Z")}" fill="${CREAM_D}"/>` });
	const nf = (d) => K.tp((x, y) => { const v = S(x, y); return [v[0] + p.nx, v[1] + p.ny]; }, d), nose = `<path d="${nf("M291 247C306 247 314 252 315 260C315 267 308 272 301 273C298 270 292 269 288 272C278 274 268 267 268 259C269 251 281 247 291 247Z")}" fill="${INK}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/><path d="${K.ell(S(283, 255)[0] + p.nx, S(283, 255)[1] + p.ny, 3.4, 2, -14)}" fill="${K.WHITE}"/>`;
	const eL = S(182, 213), eR = S(291, 209), eO = { bare: 0, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const mP = S(258, 285);
	const shutEye = (x, y, sg) => shape(K.ell(x, y, 18, 19), FUR) + line(`M${n(x - 9 * sg)} ${n(y - 9)}L${n(x + 8 * sg)} ${n(y)}L${n(x - 9 * sg)} ${n(y + 9)}`, OUT * 1.15);
	const eyeR = K.eye(eR[0] + p.eRx, eR[1] + p.eRy, { ...eO, rx: 17.4, ry: 21.4, lid: p.lidR, px: p.px - p.cross, skin: FUR, spin: p.spin + 140 }), low1 = p.eRy > 8 ? 1 : 0, away = p.ny < -8 ? 1 : 0, eyeL = K.eye(eL[0] + p.eLx, eL[1] + p.eLy, { ...eO, rx: 19, ry: 22.6, lid: p.lidL, px: p.px + p.cross, skin: FUR, spin: p.spin });
	const face = layer(eyeR, 1 - low1) + layer(shutEye(eR[0], eR[1], -1), p.ouch > 0.5 ? 1 : 0)
		+ muzzle + layer(shape(K.ell(S(291, 260)[0] + p.nx - 5, S(291, 260)[1] + p.ny + 7, 31, 23), CREAM), away) + layer(eyeR, low1) + eyeL + layer(shutEye(eL[0], eL[1], 1), p.ouch > 0.5 ? 1 : 0)
		+ nose + K.mouth(mP[0] + p.mx, mP[1] + p.my, { w: p.mw, open: p.mo, curve: p.mc, skew: p.ms * 0.6, teeth: p.teeth, drop: 15 });
	const brows = K.brow(eL[0], eL[1] - 27.5 + p.bLy, { w: 25, r: p.bLr, arch: 2.5, thick: 4.2 }) + K.brow(eR[0] + 1, eR[1] - 26 + p.bRy, { w: 23, r: p.bRr, arch: 2.5, thick: 4.2 });
	/* fedora */
	const crownD = T("M118 110C130 90 144 50 158 22C161 18 170 18 180 19C200 22 215 24 230 23C250 19 284 0 299 -1C307 1 316 23 323 40C334 70 339 95 341 122C300 130 265 136 232 136C190 136 150 125 118 110Z");
	const brim = shape(T("M128 96C96 91 76 97 76 112C76 136 140 160 230 162C312 164 391 152 391 124C391 112 366 104 334 98Z"), HAT, { inside: `<path d="${T("M300 80C320 110 316 140 286 180L420 180L420 80Z")}" fill="${HAT_D}"/><path d="${T("M96 122C112 134 138 143 166 148")}" fill="none" stroke="${HAT_L}" stroke-width="5" stroke-linecap="round"/>` });
	const crown = shape(crownD, HAT, { inside: `<path d="${T("M176 10C194 32 212 42 229 42C250 40 268 28 284 6L284 -10L176 -10Z")}" fill="${HAT_D}"/><path d="${T("M292 -10C300 40 306 90 298 140L360 140L360 -10Z")}" fill="${HAT_D}"/><path d="${T("M163 40C156 54 150 66 146 76")}" fill="none" stroke="${HAT_L}" stroke-width="5" stroke-linecap="round"/><path d="${T("M110 78L131 80C160 89 195 94 225 93C255 91 270 83 295 83C310 83 325 86 350 92L350 150L100 150Z")}" fill="${C.red}"/><path d="${T("M296 83C304 100 306 118 302 150L360 150L360 94C330 86 310 83 296 83Z")}" fill="${TIE_D}"/>` + line(T("M127 80C160 89 195 94 225 93C255 91 270 83 295 83C310 83 322 85 337 89")) }) + line(T("M186 27C200 36 214 42 229 42C246 40 262 31 275 20"));
	const cap = `<g>` + line(T("M218 56L218 8"), OUT * 1.2) + shape(K.ell(...S(218, 2), 9.5), C.red) + shape(T("M95 172C88 98 138 50 218 50C300 50 348 98 344 174C304 154 270 150 220 150C170 150 132 156 95 172Z"), "#f2f5fb", { inside: `<path d="${T("M290 40C330 90 330 130 320 190L370 190L370 40Z")}" fill="#c3cde2"/><path d="${T("M196 40L240 40L242 160L194 160Z")}" fill="${C.red}"/>` })
		+ layer(shape(T("M124 130C122 102 154 88 218 87C286 87 316 100 318 130C318 146 304 150 292 147C244 138 196 138 150 148C136 151 124 146 124 130Z"), GOLD) + shape(T("M140 128C140 112 166 101 218 100C274 100 300 110 302 128C300 136 296 136 290 134C244 125 198 126 152 136C144 137 140 134 140 128Z"), "#2b78ff", { line: IN, inside: `<path d="${T("M160 126L178 104L196 104L176 130Z")}" fill="${K.WHITE}"/>` }), front) + `</g>`;
	const TH = "#a32a50", TH_D = "#7b1a3b", topper = shape(T("M82 134C92 114 150 106 215 105C290 105 346 112 362 130C370 148 318 160 226 162C130 162 74 152 82 134Z"), TH, { inside: `<path d="${T("M300 90C322 120 312 145 280 175L400 175L400 90Z")}" fill="${TH_D}"/>` })
		+ shape(T("M142 122C146 80 138 24 130 -10C160 -24 280 -26 316 -14C308 24 300 80 306 120C280 134 170 136 142 122Z"), TH, { inside: `<path d="${T("M276 -40C268 30 266 90 272 150L340 150L340 -40Z")}" fill="${TH_D}"/><path d="${T("M154 4C160 30 163 50 163 72")}" fill="none" stroke="#d2597d" stroke-width="5" stroke-linecap="round"/><path d="${T("M120 84C170 98 270 98 330 82L330 140L120 140Z")}" fill="${GOLD}"/>` + line(T("M120 84C170 98 270 98 330 82")) });
	const hat = joint(...S(228, 130), { x: p.hatX, y: p.hatY - 7, r: p.hat }, wear(brim + crown, ws[0]) + wear(cap, ws[1]) + wear(topper, ws[2]));
	const zapHead = layer(`<path d="${headD}" fill="${INK}"/>` + line(T("M196 270L208 262L220 272L232 262L244 272L256 262L268 270M60 236L92 238M58 266L96 258M340 236L362 238M336 258L364 266"), OUT, C.cream) + `<path d="${K.ell(...S(184, 200), 14, 16)}${K.ell(...S(262, 200), 13, 16)}${T("M224 226L238 250L212 250Z")}" fill="${C.cream}"/><path d="${K.ell(...S(188, 204), 5)}${K.ell(...S(264, 204), 5)}" fill="${INK}"/>`, p.zap);
	const backHead = layer(shape(headD, FUR, { inside: `<path d="${T("M20 220C80 214 110 236 116 262L128 254L132 278L146 268L150 300L20 330ZM400 220C340 214 312 236 306 262L294 254L290 278L276 268L272 304L400 330Z")}" fill="${MASK}"/><path d="${T("M196 150C204 190 206 230 212 262C218 230 224 190 232 150Z")}" fill="${FUR_D}"/>`+line(T("M176 268L184 280L192 270M232 270L240 281L248 269"))+`<path d="${T("M318 80L420 80L420 330L290 330C330 260 330 180 318 80Z")}" fill="${INK}" opacity="0.18"/>` }), 1 - front);
	const headG = joint(...NECK, k.head, ears + headS + zapHead + layer(face + brows, p.zap > 0.5 ? 0 : front) + backHead + hat);
	const zap = layer(`<path d="${T("M160 284C147 306 142 342 138 372C133 398 125 418 117 437C180 466 250 456 298 426C290 378 262 318 240 292Z")}" fill="${INK}" stroke="${INK}" stroke-width="${OUT * 1.6}"/>` + line(T("M215 300L215 420M180 330L250 330M184 355L246 355M188 380L242 380"), OUT, C.cream), p.zap);
	const B = (s) => joint(...PIV, { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, s);
	const legB = layer(legs, p.legF > 0.5 ? 0 : 1), legA = layer(legs, p.legF > 0.5 ? 1 : 0);
	const xray = ({ a, e, w }) => layer(line(`M${P(a)}L${P(e)}L${P(w)}`, 30) + line(`M${P(a)}L${P(e)}L${P(w)}`, OUT, C.cream) + `<path d="${K.ell(...a, 4)}${K.ell(...e, 4)}${K.ell(...w, 4)}" fill="${C.cream}"/>`, p.zap > 0.5 ? 1 : 0);
	const fore = (arm, sl, from) => { const f = K.place({ x: arm.e[0], y: arm.e[1], r: arm.angle }); return shape(K.tp(f, `M${from} -19L${from} 19L56 19L56 -19Z`), "none", { inside: sl, line: 0 }); };
	const foreL = p.aLf < 1.5 && (p.aLf > 0.5 || k.overHeadL) ? 1 : 0, handF = foreL || p.aLf > 0.5 ? 1 : 0, foreR = k.overHead ? 1 : 0;
	const bodyG = layer(slR, 1 - p.aRf) + xray(armR) + B(farCoat + torso + tieS + nearCoat + zap + backCoat) + legA + layer(B(tail(p)), 1 - front) + layer(slL, p.aLf > 1.5 ? 0 : 1) + xray(armL) + layer(B(collar), p.zap > 0.5 ? 0 : 1) + layer(handL, 1 - handF) + B(headG) + layer(fore(armL, slL, -20), foreL * (p.zap > 0.5 ? 0 : 1)) + layer(slL, p.aLf > 1.5 ? 1 : 0) + layer(handL, handF) + layer(fore(armR, slR, 22), foreR * (p.zap > 0.5 ? 0 : 1)) + layer(slR, p.aRf) + mag + handR;
	const tailG = B(tail(p));
	/* effects */
	const top = k.root(k.inB(...k.inHead(...S(228, 0)))), L = k.root([lx, ly]);
	/* the flash: a cone of light that stays on the glass, and a burst with our contour on the lens. flo is how wide the cone is open */
	const len = 26 + p.fl * 132, h0 = 15 * p.flo, h1 = (16 + p.fl * 44) * p.flo, coneD = (a, b, l) => `M${n(L[0])} ${n(L[1] - a)}L${n(L[0] + l)} ${n(L[1] - b)}C${n(L[0] + l + b * 0.45)} ${n(L[1] - b * 0.5)} ${n(L[0] + l + b * 0.45)} ${n(L[1] + b * 0.5)} ${n(L[0] + l)} ${n(L[1] + b)}L${n(L[0])} ${n(L[1] + a)}Z`;
	const st = (R, w) => { const d = []; for (let i = 0; i < 16; i++) { const a = rad(p.glR + i * 22.5), q = i % 2 ? w : R * (i % 4 ? 0.72 : 1); d.push(P([L[0] + q * Math.cos(a), L[1] + q * Math.sin(a)])); } return `M${d.join("L")}Z`; }, sr = 8 + p.bu * 36;
	const flash = layer(`<path d="${coneD(h0, h1, len)}" fill="${C.yellow}" opacity="0.75"/><path d="${coneD(h0 * 0.7, h1 * 0.55, len * 0.92)}" fill="#fff7cf"/>`, p.flo > 0.03 ? 1 : 0) + layer(shape(st(sr, sr * 0.58), C.yellow) + `<path d="${st(sr * 0.66, sr * 0.4)}" fill="${K.WHITE}"/>`, p.bu > 0.05 ? 1 : 0);
	const sx0 = 200 + p.x + p.bx, streak = K.swoosh(sx0, 205 + p.y, { r: 118, ry: 24, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 20 }) + K.swoosh(sx0, 292 + p.y, { r: 98, ry: 20, a0: p.swA + 170, a1: p.swA + 330, op: p.sw, width: 17 });
	const fx = K.glint(...L, { t: p.gl, rot: p.glR, R: 40 }) + flash + streak + K.orbit(top[0], top[1] + 4, { op: p.stars, phase: p.starP, rx: 76 }) + K.zzz(top[0] + 74, top[1] + 10, { op: p.zzz, t: p.zt })
		+ K.sparks(200 + p.x, 205 + p.y, { op: p.sparks, phase: p.sparkP, r: 148, ry: 148 }) + K.qmark(top[0] + 100, top[1] - 10, { op: p.q, s: 1.8, r: 14 });
	return K.shadow(203 + p.x + p.bx * 0.4, 361, { rx: 74, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 215, { r: p.tumble, sx: p.tw }, layer(tailG, front) + legB + bodyG)) + fx;
}

export { skeleton };
/** Every joint in page coordinates. */
export function joints(p) {
	const k = skeleton(p), B = (q) => k.root(k.inB(...q)), knee = (hip, x, y) => { const b = bones(hip, x, y - 9, -1, THIGH); return [k.root(b.e), k.root(b.w)]; };
	const [kL, aL] = knee(k.hips[0], p.fLx, p.fLy), [kR, aR] = knee(k.hips[1], p.fRx, p.fRy);
	return { pelvis: B(S(214, 428)), chest: B(S(214, 345)), neck: B(NECK), head: B(k.inHead(...S(218, 215))), shoulderL: B(SH_L), elbowL: k.root(k.armL.e), wristL: k.root(k.armL.w), shoulderR: B(SH_R), elbowR: k.root(k.armR.e), wristR: k.root(k.armR.w), hipL: k.root(k.hips[0]), hipR: k.root(k.hips[1]), kneeL: kL, kneeR: kR, ankleL: aL, ankleR: aR, tailRoot: B(TAIL[0]), grip: k.root(k.grip), lens: k.root(k.lens) };
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.hr;
const spring = {
	tail: { drive: (p) => lean(p) - 0.8 * (p.y + p.by), k: 110, c: 6, gain: 0.9, max: 30 },
	tie: { drive: (p) => p.x + p.bx + p.br * 2, k: 170, c: 6, gain: 1.6, max: 26 },
	hat: { drive: (p) => p.x + p.bx + p.hr + p.br * 2, k: 260, c: 11, gain: -0.35, max: 7 },
	hatY: { drive: (p) => p.y + p.by + p.hy, k: 260, c: 12, gain: 0.5, max: 9 },
};
const step = ["outfit", "ouch", "legF", "hL", "hR", "aLf", "aRf", "hAbs", "mag", "peek"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t) => [[t - 0.07, pin("lidL", "lidR")], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: rest.lidL, lidR: rest.lidR }, "out"]];
const clips = {};

/* On the case: breathing, a slow tail swish; then the glass goes up to one eye, the eye turns huge in it, a look left and right, and down again. */
const PEEK = { aRx: 281, aRy: 221, hRr: 16, mg: -4 };
clips.idle = mk(2.8, { loop: true }, [
	[0, { sy: 1, sx: 1, tail: 0, tailC: 0, aLy: 306 }], [0.4, { sy: 1.025, sx: 0.985, tail: -10, tailC: 8, aLy: 304 }], [0.8, { sy: 0.985, sx: 1.015, tail: 6, tailC: -6, aLy: 307 }], [1.3, { sy: 1.02, sx: 0.985, tail: -8, tailC: 8 }], [1.9, { sy: 0.99, sx: 1.01, tail: 9, tailC: -8 }], [2.35, { sy: 1.02, sx: 0.985, tail: -4 }],
	[0.4, { bx: -6, br: -3 }], [0.8, { bx: -3, br: -1 }], [2.8, { bx: 0, br: 0 }],
	...blink(0.5),
	[1.02, pin("lidL", "lidR")], [0.85, { aRx: 292, aRy: 268, hRr: 10, mg: 28, peek: 0, hr: 0 }], [1.02, { aRx: 294, aRy: 274, hr: -2 }], [1.22, { ...PEEK, hr: 4, bx: 6, br: 2, bLy: 0, bRy: -5, lidL: 0.55, lidR: 0, px: 0.35 }, "backOut"], [1.2, { peek: 1 }],
	[1.5, { px: 0.35 }], [1.62, { px: -0.8 }, "inOut"], [1.9, { px: -0.8 }], [2.02, { px: 0.9 }, "inOut"], [2.2, { px: 0.9, ...PEEK, hr: 4, bx: 6, br: 2, lidL: 0.55, lidR: 0 }], [2.27, { peek: 0 }],
	[2.5, { aRx: 292, aRy: 268, hRr: 10, mg: 28, hr: 0, bx: 1, br: 0.5, px: 0.35, lidL: rest.lidL, lidR: rest.lidR, bRy: -3 }],
]);

/* Spotlight: Dot tucks the glass shut against the coat, turns away and sinks, eyes on the target from under the brim; light starts to leak out of the fist. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.55, t1: 1, amp: 1.3, hz: 15, grow: 1 }] }, [
	[0.12, { aRx: 296, aRy: 262, hr: 3, bx: 4 }], [0.2, { fold: 0, lidL: 0.16, lidR: 0.05, low: 0, mw: 25, gl: 0 }],
	[0.48, { bx: -13, br: -7, sy: 0.93, sx: 1.05, hr: -3, hy: 3, aRx: 262, aRy: 292, hRr: -10, mg: -14, fold: 1, aLx: 144, aLy: 296, hLr: 0, hL: H.fist, lidL: 0.42, lidR: 0.36, low: 0.12, bLr: 14, bRr: -12, bLy: 4, bRy: 3, px: 0.9, mc: 1, ms: 2, mw: 27, tail: -26, tailC: 20, gl: 0.45, glR: 0 }, "backOut"], [0.72, { gl: 0.95 }], [0.82, { gl: 0.7 }],
	[1.0, { bx: -19, br: -10, sy: 0.9, sx: 1.07, hr: -4, aRx: 257, aRy: 294, tail: -34, gl: 1.2, glR: 90 }, "line"],
]);

clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.033, { bx: -14, br: -6, sy: 0.95, gl: 0, aRx: 270, aRy: 286 }, "in"],
	[0.05, { fRy: 347, fRx: 239, fRr: -10 }, "out"], [0.1, { bx: 14, br: 7, sy: 1.05, sx: 0.96, hr: 2, hy: 0, aRx: 308, aRy: 246, hRr: 8, mg: 24, fold: 0, lidL: 0, lidR: 0, low: 0, bLy: -4, bRy: -6, bLr: 0, bRr: 4, mo: 0.8, mc: 0.9, mw: 28, teeth: 1, ms: 0.5, fRx: 246, fRy: 360, fRr: 0, tail: 20, tailC: -10, aLx: 132, aLy: 284 }, "line"],
	[0.07, { fl: 0, flo: 0, bu: 0, glR: 0 }], [0.1, { bu: 1, flo: 0 }, "line"], [0.134, { flo: 1, fl: 0.45, bu: 0.85 }, "line"], [0.2, { fl: 1, bu: 0.6 }, "out"], [0.34, { fl: 1, flo: 1, bu: 0.62, glR: 20 }], [0.42, { bu: 0 }], [0.46, { flo: 0, fl: 1 }, "in"], [0.48, { fl: 0 }, "hold"],
	[0.18, { bx: 21, br: 10, sy: 1, sx: 1, aRx: 316, aRy: 240, aLx: 126, aLy: 276 }, "out"], [0.42, { bx: 17, br: 8, aRx: 312, aRy: 244, mo: 0.5, lidL: 0, lidR: 0, tail: 10, fRx: 246, fRy: 360 }],
	[0.56, { bx: 9, br: 4, aRx: 298, aRy: 254, mo: 0, teeth: 0, ms: 1.6, lidL: 0.3, lidR: 0.2, fRx: 239, fRy: 354, aLx: 146, aLy: 296 }], [0.7, { glR: 0 }, "hold"], [0.68, { fRx: 232, fRy: 360 }],
]);

clips.hit = mk(0.6, {}, [
	[0.033, { ouch: 1, ms: 0 }, "hold"], [0.05, { bx: -7, br: -4, sx: 1.1, sy: 0.9, hr: -6, hy: 3, mo: 1.1, mc: -0.9, mw: 32, teeth: 1, bLr: 20, bRr: -20, bLy: 5, bRy: 5, aLx: 134, aLy: 280, hL: H.splay, hLr: 0, aRx: 292, aRy: 254, hRr: 0, ear: -16 }, "out"],
	[0.17, { bx: -17, br: -10, sx: 0.96, sy: 1.04, hr: -9, hy: 0, aLx: 122, aLy: 262, aRx: 294, aRy: 238, fRx: 224, fRy: 350, fRr: -20, tail: -22, hatY: -12, mo: 1.1, mw: 32 }],
	[0.3, { ouch: 0 }, "hold"], [0.3, { lidL: 1, lidR: 1, hatY: 2, bLy: 1, bRy: 1 }], [0.34, { bx: 4, br: 3, sx: 1.03, sy: 0.97, hr: 3, fRx: 228, fRy: 360, fRr: 0, lidL: 0.35, lidR: 0.3, mo: 0.15, mc: -0.5, teeth: 0, mw: 22, aLx: 140, aLy: 290, aRx: 290, aRy: 272, bLr: -10, bRr: 14, ear: 0 }],
	[0.46, { bx: -1, br: 0, sx: 1, sy: 1, hr: 0, hatY: 0, hL: H.fist, mo: 0, mc: 0.4, aLx: 168, aLy: 300, fRx: 232 }],
]);

/* Spun like a top so fast that the hat stays up in the air. It drops back on, over the eyes, and Dot pushes it straight with a nod. */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { sy: 1.06, sx: 0.95, lidL: 0, lidR: 0, pr: 0.38, mo: 0.6, mw: 20, mc: 0, ms: 0, bLy: -4, bRy: -5, aLx: 112, aLy: 270, aRx: 296, aRy: 260, hL: H.splay, hLr: 0, hRr: 0, hatY: 3 }],
	[0.12, { fLx: 179, fRx: 232, sw: 0, swA: 0 }], [0.24, { sw: 0.9 }], [0.78, { sw: 0.9 }], [0.92, { sw: 0, swA: 1080 }, "line"], [0.94, { swA: 0 }, "hold"], [0.1, { tw: 1, y: 0, hatY: 3, hat: 0, tail: 0 }], [0.22, { tw: -1 }], [0.34, { tw: 1 }], [0.46, { tw: -1 }], [0.58, { tw: 1 }], [0.72, { tw: -1 }], [0.88, { tw: 1 }, "out"],
	[0.3, { y: -14, aLx: 98, aLy: 250, aRx: 298, aRy: 250, fLx: 190, fRx: 220, tail: 20, tailC: 14 }, "out"], [0.4, { hatY: -62, hat: -20 }, "out"], [0.62, { hatY: -58, hat: 200 }], [0.74, { y: -14, fLx: 190, fRx: 220 }],
	[0.88, { y: 0, fLx: 176, fRx: 236, sy: 1.02, sx: 0.98 }, "in"], [0.94, { hatY: 15, hat: 372, sy: 0.92, sx: 1.07, hy: 4 }, "in"], [0.95, { hat: 12 }, "hold"],
	[0.6, { dizzy: 0, spin: 0 }], [0.62, { dizzy: 1 }], [1.32, { dizzy: 1 }], [1.33, { dizzy: 0, spin: -800 }, "line"], [1.35, { spin: 0 }, "hold"],
	[0.94, { stars: 0, starP: 0 }], [1.0, { stars: 1 }], [1.28, { stars: 1 }], [1.38, { stars: 0, starP: 380 }, "line"], [1.4, { starP: 0 }, "hold"],
	[1.08, { bx: 11, br: 6, hr: 6, hy: 0, sy: 1, sx: 1, mo: 0.35, mw: 26, mc: -0.3, ms: -1.5, aLx: 118, aLy: 288, aRx: 294, aRy: 262, hatY: 13, hat: 14, bLr: -12, bRr: 14, pr: 0.5 }],
	[1.24, pin("lidL", "lidR")], [1.22, { bx: -9, br: -6, hr: -7, aLx: 126, aLy: 296, aRx: 290, aRy: 268, ms: 1.5, hatY: 12, hat: 6, tail: -20 }], [1.3, { lidL: 1, lidR: 1, hr: 5, hatY: 12, hat: 6 }], [1.38, { hatY: -9, hat: 0, hr: -5, lidL: 0.3, lidR: 0.3, bx: 2, br: 1, mo: 0 }, "out"], [1.42, { hL: H.fist }],
]);

/* Sleepy: a huge yawn fogs the glass, the hat sinks over the eyes, a nod too far, then a start that makes the hat jump. */
clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.24, t1: 1.42, amp: 2.4, hz: 11, decay: 0.6 }] }, [
	[0.22, { lidL: 0.6, lidR: 0.55, bLr: -12, bRr: 16, bLy: -1, bRy: -2, py: 0.3, hr: 2, mc: 0, ms: 0, sy: 0.98, sx: 1.02, aRx: 288, aRy: 262, fog: 0 }],
	[0.46, { mo: 1.15, mw: 26, mc: 0, lidL: 1, lidR: 1, hr: -8, br: -3, sy: 1.04, sx: 0.97, aRx: 282, aRy: 252, mg: 10, aLx: 150, aLy: 304, hLr: 0, bLy: -4, bRy: -5, tail: -12 }], [0.66, { mo: 1.15, fog: 1, hr: -8 }],
	[0.86, { mo: 0.12, mw: 18, hr: 8, hy: 4, br: 4, bx: 4, sy: 0.95, sx: 1.04, hatY: 8, hat: 3, aRx: 284, aRy: 284, mg: 30, aLx: 150, aLy: 310, tail: 20, tailC: 20, lidL: 1, lidR: 1 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.04, { zzz: 1, zt: 1 }, "line"], [1.08, { zzz: 0 }], [1.1, { zt: 0 }, "hold"],
	[1.04, { hr: 14, hy: 6, br: 9, bx: 9, hatY: 14, hat: 6, sy: 0.93, sx: 1.05, fog: 1, y: 0, ...pin("lidL", "lidR", "mo", "mw", "pr", "aLx", "aLy", "aRx", "aRy", "bLy", "bRy") }, "in"],
	[1.12, { hr: -6, hy: -4, br: -4, bx: -4, y: -13, sy: 1.08, sx: 0.94, hatY: -24, hat: -6, lidL: 0, lidR: 0, pr: 0.34, mo: 0.7, mw: 20, aLx: 118, aLy: 266, hL: H.splay, aRx: 296, aRy: 248, mg: 26, bLy: -5, bRy: -6, tail: -28, tailC: 0, py: 0, ear: -10 }, "out"],
	[1.22, { y: 0, sy: 0.95, sx: 1.04, hatY: 4, hat: 0, hy: 2, hr: 0 }, "in"], [1.24, { fog: 0.6 }], [1.34, { fog: 0, pr: 0.55, mo: 0, mc: 0.2, sy: 1, sx: 1, hy: 0, lidL: 0.1, lidR: 0.05, ear: 0, aLx: 138, aLy: 294, hatY: 0 }], [1.4, { hL: H.fist }],
]);

/* Muddled: the eyes trade places with nose and mouth. Dot leans one way and the other to look, the nose on the forehead sniffs, Dot shrugs, squeezes, and all is well. */
const SWAP = { eLx: 11, eLy: 37, eRx: -7, eRy: 39, nx: -32, ny: -36, mx: -20, my: -37 };
clips.hitSwap = mk(1.4, {}, [
	[0.1, { sy: 0.93, sx: 1.05, lidL: 1, lidR: 1, mw: 16, mc: -0.2, ms: 0, hy: 3, hatY: 5 }], [0.13, { eLx: 0, eLy: 0, eRx: 0, eRy: 0, nx: 0, ny: 0, mx: 0, my: 0 }], [0.133, SWAP, "hold"],
	[0.22, { sy: 1.04, sx: 0.97, lidL: 0, lidR: 0, pr: 0.45, px: 0, hy: -2, hatY: -10, mw: 24, mo: 0.4, mc: -0.3, bLy: -2, bRy: -5, bLr: -10, bRr: 14 }, "backOut"], [0.28, { q: 0, sy: 1, sx: 1 }], [0.36, { q: 1, hatY: 0 }, "backOut"],
	[0.3, { px: 0, py: 0, hr: 0, bx: 0, br: 0, ny: -36 }], [0.44, { bx: 7, br: 5 }, "backOut"], [0.48, { px: 0.8, hr: 7 }, "backOut"], [0.52, { ny: -40 }], [0.57, { ny: -35, px: 0.8, hr: 7, bx: 7, br: 5 }], [0.62, { ny: -40 }], [0.7, { ny: -36 }], [0.76, { bx: -8, br: -6 }], [0.78, { px: -0.8, hr: -8 }], [0.88, { px: -0.8, hr: -8, bx: -8, br: -6 }],
	[0.4, { aLx: 150, aLy: 300, hLr: 0 }], [0.54, { aLx: 116, aLy: 268, hL: H.splay, hLr: 0, aRx: 296, aRy: 250, bLy: -5, bRy: -8, hy: 2 }, "backOut"], [0.68, { aLx: 120, aLy: 276, aRx: 292, aRy: 260 }], [0.8, { aLx: 114, aLy: 266, aRx: 296, aRy: 250, mo: 0.45, mw: 24 }],
	[0.88, pin("lidL", "lidR", "sy", "sx", "hy")], [0.96, { sy: 0.92, sx: 1.06, lidL: 1, lidR: 1, hr: 0, bx: 0, br: 0, q: 1, mo: 0, hy: 4, hatY: 5, ...SWAP }], [0.99, { eLx: 0, eLy: 0, eRx: 0, eRy: 0, nx: 0, ny: 0, mx: 0, my: 0, q: 0 }, "hold"],
	[1.08, { sy: 1.04, sx: 0.97, lidL: 0, lidR: 0, hy: 0, hatY: -8, px: 0.35, pr: 0.55, mw: 25, mc: 0.3, aLx: 124, aLy: 280 }, "backOut"], [1.2, { sy: 1, sx: 1, hatY: 0, px: -0.3, lidL: 0.16, lidR: 0.05 }], [1.24, { hL: H.fist }], [1.32, { ms: 1, mc: 0.8 }],
]);

/* Dazzled by their own trick: eyes screwed shut, glove over one eye, glass held up as a shield, hat ducked low. A peek, too bright, and a blink. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.78, amp: 1.1, hz: 9 }] }, [
	[0.06, { ouch: 1, ms: 0, mc: -0.7, aLf: 1 }, "hold"], [0.08, { bx: -8, br: -5, sy: 0.95, sx: 1.04, hr: -5, mo: 0.8, mw: 28, teeth: 1, hatY: 5, aLx: 98, aLy: 258, hL: H.flat, hLr: 20, aRx: 292, aRy: 240, hRr: 0 }, "out"], [0.013, { aLs: "=" }], [0.147, { aLs: -1 }, "line"],
	[0.22, { bx: -14, br: -8, hr: -7, aLx: 152, aLy: 194, hLr: 40, aRx: 284, aRy: 206, hRr: -20, mg: 16, hatY: 9, sy: 0.98, sx: 1.01, tail: -24, gl: 0 }, "backOut"], [0.3, { gl: 1, glR: 0 }], [0.72, { gl: 0.7, glR: 90, mo: 0.6 }], [0.8, { gl: 0, bx: -14, br: -8, hr: -7, aLx: 152, aLy: 194, hatY: 9 }],
	[0.82, { ouch: 0 }, "hold"], [0.82, { lidL: 1, lidR: 1, pr: 0.55 }], [0.94, { lidR: 0.22, low: 0.12, pr: 0.44, px: 0.8, aRx: 294, aRy: 236, hr: -2, mo: 0.2, mw: 20, teeth: 0, hatY: 3 }, "backOut"], [1.08, { lidR: 0.22, low: 0.12, lidL: 1, aLx: 142, aLy: 200, aRx: 294, aRy: 238, hLr: 36 }],
	[1.2, { aLx: 98, aLy: 268, lidL: 0.6, lidR: 1, bx: -4, br: -2, hLr: 0 }], [1.133, { aLs: "=" }], [1.267, { aLs: 1 }, "line"], [1.2, { aLf: 0 }, "hold"], [1.24, { hL: H.fist }], [1.28, { lidL: 1, lidR: 1, low: 0 }], [1.34, { lidL: 0.3, lidR: 0.3, mo: 0, mc: 0, hr: 0 }], [1.4, { lidL: 1, lidR: 1 }],
]);

/* Shocked: bones flash, the tail puffs up like a bottle brush, the hat hovers and rattles. Then a fizzle: all of it sags. */
const jA = { aLx: 106, aLy: 226, aRx: 294, aRy: 272, br: -5, hr: 5, fLx: 168, fRx: 240 }, jB = { aLx: 110, aLy: 286, aRx: 298, aRy: 224, br: 5, hr: -5, fLx: 182, fRx: 228 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: 1.57 }] }, [
	[0.05, { y: -8, sy: 1.07, sx: 0.95, puff: 1, tail: 10, hL: H.splay, hLr: 0, hRr: 0, lidL: 0, lidR: 0, pr: 0.28, px: 0, mo: 0.8, teeth: 1, mw: 32, mc: -0.3, ms: 0, bLy: -4, bRy: -5, sparks: 1, sparkP: 0, ear: 12, hatY: -22 }, "out"],
	...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.06 + i * 0.115, a = { ...(i % 2 ? jB : jA), hatY: i % 2 ? -26 : -16, hat: i % 2 ? 9 : -9 }; return [[+t.toFixed(3), a, "out"], [+(t + 0.07).toFixed(3), a]]; }), [0.034, { aLx: 98, aLy: 264 }, "line"], [0.001, { aLs: "=" }], [0.101, { aLs: -1 }, "line"], ...flashes("zap"),
	[0.84, { y: -8, sy: 1.07, sx: 0.95, puff: 1, sparks: 1, sparkP: 260, tail: 10, ...pin("lidL", "lidR", "pr", "mo", "mw", "teeth", "mc", "bLy", "bRy", "ear", "cross", "bLr", "bRr") }, "line"], [0.88, { sparks: 0, aLx: 98, aLy: 268 }], [0.813, { aLs: "=" }], [0.947, { aLs: 1 }, "line"], [0.9, { sparkP: 0 }, "hold"],
	[0.96, { y: 0, sy: 0.91, sx: 1.07, puff: 0, br: 5, hr: 9, hy: 5, hatY: 12, hat: 8, aLx: 138, aLy: 312, aRx: 270, aRy: 306, mg: 34, hL: H.open, lidL: 0.65, lidR: 0.55, pr: 0.5, cross: 0.4, mo: 0.3, mw: 18, mc: -0.4, teeth: 0, fLx: 179, fRx: 232, tail: 30, tailC: 24, bLr: -14, bRr: 16, bLy: 1, bRy: 0, ear: -14 }, "in"],
	[1.12, { sy: 0.92, sx: 1.06, br: 5, hr: 9, hatY: 12, hat: 8, cross: 0.4, lidL: 0.65, lidR: 0.55, tail: 30, aLx: 138, aLy: 312, aRx: 270, aRy: 306, mo: 0.2 }], [1.18, { hL: H.fist }],
]);

/* Case closed: thrown up, lands sitting, and the hat comes down last, right over the eyes. One finger lifts the thought: good game (thumb up). */
clips.defeat = mk(1.8, { hold: true }, [
	[0.05, { ouch: 1, ms: 0 }, "hold"], [0.06, { bx: -10, br: -6, sx: 1.1, sy: 0.9, mo: 1, mc: -0.8, mw: 30, teeth: 1, hL: H.splay, hLr: 0, hRr: 0, aLx: 98, aLy: 262, aRx: 294, aRy: 250, x: 0, y: 0, by: 0, hatX: 0, hatY: 0, hat: 0 }, "out"],
	[0.26, { y: -52, br: -12, bx: 0, sx: 0.95, sy: 1.05, aLx: 104, aLy: 232, aRx: 296, aRy: 226, fLx: 190, fLy: 354, fLr: -24, fRx: 246, fRy: 348, fRr: -34, hatY: -30, hat: -18, tail: -26 }, "out"], [0.173, { aLs: "=" }], [0.307, { aLs: -1 }, "line"], [0.3, { ouch: 0 }, "hold"], [0.3, { lidL: 0, lidR: 0, pr: 0.3, mo: 1, mw: 22, mc: 0, teeth: 0, dizzy: 0 }], [0.05, pin("fLx", "fLy", "fLr", "fRx", "fRy", "fRr")], [0.88, { stars: 0 }],
	[0.5, { y: 0, x: -14, by: 6 }, "in"], [0.52, { legF: 1 }, "hold"], [0.52, { by: 32, sy: 0.93, sx: 1.06, br: -5, bx: -14, fLx: 214, fLy: 356, fLr: -62, fRx: 258, fRy: 354, fRr: -70, hy: 4, hatY: -62, hat: 14, aLx: 108, aLy: 274, aRx: 290, aRy: 266, tail: 6 }, "in"], [0.393, { aLs: "=" }], [0.527, { aLs: 1 }, "line"],
	[0.62, { by: 26, sy: 1.02, sx: 0.98, y: -5, hy: -2, hatY: -56 }, "out"], [0.72, { by: 32, sy: 0.96, sx: 1.03, y: 0, hy: 2 }, "in"], [0.84, { hatY: 24, hat: 9, hy: 6, sy: 0.95 }, "in"], [0.92, { hatY: 13, hat: 6, hy: 0, sy: 1, sx: 1 }, "out"], [1.02, { hatY: 20, hat: 10 }],
	[0.84, { dizzy: 1, pr: 0.5, mo: 1, mw: 22 }], [0.96, { stars: 1, mo: 0.35, mc: 0.7, mw: 26, ms: -1, bLr: -12, bRr: 14, bLy: 2, bRy: 2 }], [0.6, { spin: 0, starP: 0 }], [1.8, { spin: -1200, starP: 520 }, "out"],
	[1.0, { aLx: 122, aLy: 304, aRx: 280, aRy: 306, mg: 34, br: -4, hr: 0, tail: 14, tailC: -26 }], [1.16, { hr: 7, br: -1 }], [1.38, { hr: -6, br: -6, aLx: 122, aLy: 304 }], [1.44, { tail: 14, tailC: -26 }], [1.52, { hL: H.thumb }], [1.62, { aLx: 98, aLy: 250, hLr: 10, hr: 3, br: -4, tail: -34, tailC: -8 }, "backOut"], [1.8, { hr: 5, hatY: 22 }],
]);

const low = { sy: 0.9, sx: 1.09, y: 0, br: 0, hr: 0, hy: 2, aLx: 142, aLy: 298, aLs: 1, aRx: 286, aRy: 284, hL: H.fist, hLr: 0, aLf: 0, mo: 0.5, mc: 1, teeth: 1, mw: 28, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -2, bRy: -4, fLx: 179, fRx: 232, fLy: 360, fRy: 360, fLr: 0, fRr: 0, tail: 14, tailC: 0, mg: 22, hRr: 6 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, low],
	[0.1, { sy: 1.1, sx: 0.93, y: -10, aLx: 92, aLy: 262, aRx: 304, aRy: 238, fLy: 360, fRy: 360, aLf: 1 }, "in"], [0.033, { aLs: "=" }], [0.167, { aLs: -1 }, "line"],
	[0.34, { y: -46, sy: 1.02, sx: 0.98, aLx: 113, aLy: 210, hL: H.splay, aRx: 296, aRy: 208, hRr: -8, mg: 30, fLx: 168, fLy: 352, fRx: 246, fRy: 348, fLr: 20, fRr: -22, low: 0.56, lidL: 1, lidR: 1, mo: 0.95, teeth: 0, hr: -5, br: -3, tail: -24, tailC: -20 }, "out"],
	[0.56, { y: 0, sy: 1.05, sx: 0.95, fLx: 179, fRx: 232, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: 1, hr: 0 }, "in"],
	[0.63, { sy: 0.88, sx: 1.12, aLx: 110, aLy: 226, aRx: 298, aRy: 226, hy: 3 }, "out"],
	[0.78, { sy: 1.04, sx: 0.97, low: 0.14, lidL: 0, lidR: 0, aLx: 114, aLy: 212, aRx: 304, aRy: 220, hr: 3, br: 3, mo: 0.7, teeth: 1, tail: 20 }], [0.95, { aLx: 109, aLy: 232, aRx: 302, aRy: 236, hr: -3, br: -2, sy: 0.98, sx: 1.02, aLf: 1 }], [0.993, { aLs: "=" }], [1.127, { aLs: 1 }, "line"], [1.06, { aLf: 0 }, "hold"], [1.06, { aLx: 98, aLy: 276 }], [1.1, { hL: H.fist }],
	[1.2, low],
]);

/* Explaining the case: the glass taps out each point, an open hand for "aha", a tilt of the head to check that you follow. */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.15, mw: 25, mc: 0.8, hr: 0, aRx: 292, aRy: 268, mg: 28, bLy: 0, bRy: -1, aLx: 171, aLy: 306, hLr: -6, sy: 1, sx: 1, tail: 0, bx: 0, br: 0 }], [0.18, { bx: 6, br: 4 }, "out"], [0.32, { bx: 3, br: 2 }], [0.38, { bx: 5, br: 4 }], [0.62, { bx: -7, br: -5 }], [0.78, { bx: -6, br: -4 }],
	[0.08, { mo: 0.65, mw: 23 }], [0.2, { mo: 0.1, mw: 26 }], [0.3, { mo: 0.75, mw: 22 }], [0.42, { mo: 0.12, mw: 26 }], [0.55, { mo: 0.6, mw: 24 }], [0.66, { mo: 0.15 }], [0.78, { mo: 0.5, mw: 24 }], [0.92, { mo: 0.15, mw: 25 }],
	[0.14, { aRx: 296, aRy: 256, mg: 18, hr: -3 }, "out"], [0.24, { aRx: 295, aRy: 278, mg: 34, hr: 3, sy: 0.98, sx: 1.015 }, "backOut"], [0.36, { aRx: 296, aRy: 258, mg: 20 }], [0.46, { aRx: 295, aRy: 278, mg: 34, sy: 1, sx: 1 }, "backOut"],
	[0.36, { aLx: 171, aLy: 306, hLr: -6, bLy: 0, bRy: -1 }], [0.42, { hL: H.splay }], [0.45, { aLx: 98, aLy: 264, hLr: 0 }], [0.383, { aLs: "=" }], [0.517, { aLs: -1 }, "line"], [0.45, { aLf: 1 }, "hold"], [0.56, { aLx: 116, aLy: 228, hLr: 14, bLy: -4, bRy: -5, tail: -14 }], [0.64, { hr: 4 }], [0.66, { aLy: 234 }], [0.76, { aLx: 116, aLy: 228, hLr: 14, hr: 4, bLy: -3, bRy: -4 }], [0.86, { aLx: 98, aLy: 268, hLr: 0 }], [0.793, { aLs: "=" }], [0.927, { aLs: 1 }, "line"], [0.86, { hL: H.fist, aLf: 0 }, "hold"],
	...blink(0.66),
]);

export default { id: "dot", name: "Dot", color: "#f4d9a8", view: [400, 400], rest, draw, clips, joints };
