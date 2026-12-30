/* Iris, boss of the Eye tower (night). One big eye with lashes (symbol 7): the night watch who suspects everybody. Power: Spotlight.
   One idea: the whole body is one eye, so the lid, the pupil and the lashes do all the acting; a watchman's cape with a popped collar and a torch give the silhouette.
   Loose parts: the cape and the lashes. The torch is in her front hand (aL) and always drawn; `tor` is its direction on screen (deg), `beam` its light. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const SK = C.lilac, SK_D = "#ac88f2", SK_L = "#e2d3ff", LIDC = "#9672ea", IR = C.blue, IR_D = "#1f5fe0", IR_L = "#69a0ff";
const CAPE = C.green, CAPE_D = "#015f58", CAPE_L = "#0c958b", TOR = C.red, TOR_D = "#d2501f", LENS = "#fff6b8", BEAM = "#fff1a0", SHOE = C.pink, SHOE_D = "#ff93c6";
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0, tw: 1,
	bx: 0, by: 0, br: -3, sx: 1, sy: 1, bend: 5,
	aLx: 64, aLy: 240, aLs: -1, aLf: 0, hL: H.fist, hLr: 0, tor: -122, beam: 0, beamL: 90, beamW: 0.3, beamF: 0, lit: 0, torOp: 1,
	aRx: 318, aRy: 268, aRs: -1, aRf: 0, hR: H.flat, hRr: 30,
	fLx: 160, fLy: 360, fLr: 0, fRx: 244, fRy: 360, fRr: 0, kL: 1, kR: -1,
	lid: 0.16, lidT: 0.55, low: 0, px: -0.5, py: 0.05, pr: 0.5, ir: 1, irOp: 1,
	lash: 0, lashF: 1, lashL: 1, lashZ: 0,
	mw: 20, mo: 0, mc: -0.15, ms: -0.6, teeth: 0, mx: 0, my: 0, mOp: 1, blush: 0.6,
	inM: 0, inMo: 0.6, cE: 0, cEx: 0, cEy: 0,
	cape: 0, capeF: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0, glare: 0, spots: 0,
	outfit: 0,                              // 0 night watch, 1 sea captain, 2 stargazer
};

/* lashes on the top contour: [x, y, direction (deg), length] */
const LASH = [[150, 109, -118, 27], [181, 96, -100, 35], [214, 94, -82, 40], [247, 102, -64, 40], [276, 119, -47, 34]];

const CAPES = [[CAPE, CAPE_D, CAPE_L], [C.cream, "#d3d6e4", K.WHITE], ["#262c78", "#1b2060", "#4a54b8"]], TORCH = [[TOR, TOR_D], ["#3a4a78", "#2b3860"], [C.pink, SHOE_D]];
const FEET = [{}, { color: "#3a4a78", dark: "#2b3860", sole: C.yellow }, { color: C.yellow, dark: "#e0b400" }];

function draw(q) {
	const [own, w1, w2] = worn(q.outfit), fit = w1 ? 1 : w2 ? 2 : 0, [CAPE, CAPE_D, CAPE_L] = CAPES[fit], [TOR, TOR_D] = TORCH[fit];
	const p = Math.abs(q.tw) < 0.08 ? { ...q, tw: q.tw < 0 ? -0.08 : 0.08 } : q;
	const warp = (x, y) => { const t = (250 - y) / 190; return [200 + (x + p.bend * t * Math.abs(t) - 200) * p.tw, y]; };
	const W = (d) => K.tp(warp, d), tk = Math.max(0.05, Math.abs(p.tw)), frontOp = K.clamp(p.tw * 7), hx = (x) => 200 + (x - 200) * p.tw;
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body), layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* cape: hangs in the root space from two points of the body, so it lags by itself; cape sways the hem, capeF flares it */
	const cA = toRoot(...warp(136, 226)), cB = toRoot(...warp(288, 204)), hemY = Math.max(cA[1], cB[1]) + 80 - p.capeF * 0.5, sw = p.cape, fl = p.capeF + (w2 ? 26 : 0);
	const h = [[cA[0] - 2 * tk - fl * 0.5 + sw * 0.8, hemY - 8], [cA[0] + 34 * tk + sw, hemY + 5 - fl * 0.2], [(cA[0] + cB[0]) / 2 + 14 + sw * 1.1, hemY - 2], [cB[0] - 8 * tk + sw * 1.15, hemY + 9 - fl * 0.2], [cB[0] + 38 * tk + fl * 0.6 + sw * 1.25, hemY + 2 - fl * 0.5]];
	const capeD = `M${P(...cA)}C${P(cA[0] - 8 * tk, cA[1] + 30)} ${P(h[0][0] - 2, h[0][1] - 30)} ${P(...h[0])}Q${P((h[0][0] + h[1][0]) / 2, h[0][1] + 13)} ${P(...h[1])}Q${P((h[1][0] + h[2][0]) / 2 + 2, h[1][1] + 12)} ${P(...h[2])}Q${P((h[2][0] + h[3][0]) / 2 + 2, h[3][1] + 12)} ${P(...h[3])}Q${P((h[3][0] + h[4][0]) / 2 + 4, h[3][1] + 12)} ${P(...h[4])}C${P(h[4][0] - 4, h[4][1] - 44)} ${P(cB[0] + 22 * tk, cB[1] + 44)} ${P(...cB)}Z`;
	const fold = (a, b, k) => `M${P(a[0] + (b[0] - a[0]) * 0.12, a[1] + 26)}Q${P(a[0] + (b[0] - a[0]) * 0.5 + k, (a[1] + b[1]) / 2 + 20)} ${P(b[0], b[1] - 9)}`;
	const cape = shape(capeD, CAPE, { inside: `<path d="M${P(...h[3])}L${P(cB[0] - 26 * tk, cB[1])}L${P(cB[0] + 80, cB[1])}L${P(h[4][0] + 60, h[4][1] + 30)}L${P(h[3][0], h[3][1] + 30)}Z" fill="${CAPE_D}"/><path d="${fold(cA, h[1], -6)}" fill="none" stroke="${CAPE_L}" stroke-width="6" stroke-linecap="round"/>` + line(fold([(cA[0] + cB[0]) / 2, cA[1]], h[2], 4), IN, CAPE_D) });
	const onCape = (a, b) => { const l = h[0], r = h[4], t = [cA[0] + (cB[0] - cA[0]) * a, cA[1] + (cB[1] - cA[1]) * a], u = [l[0] + (r[0] - l[0]) * a, l[1] + (r[1] - l[1]) * a]; return [t[0] + (u[0] - t[0]) * b, t[1] + (u[1] - t[1]) * b]; };
	const night = [[0.08, 0.72, 12], [0.4, 0.66, 9], [0.62, 0.86, 12], [0.9, 0.5, 12], [0.95, 0.86, 8]].map(([a, b, r], i) => K.star(...onCape(a, b), r, { rot: i * 17 })).join("");
	/* legs and shoes */
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 1.02, color: SHOE, dark: SHOE_D, ...FEET[fit] }, [184, 246], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 0.98, color: SHOE, dark: SHOE_D, ...FEET[fit] }, [216, 244], p.kR]];
	let legs = "", shoes = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), hp = toRoot(...warp(...hip)); legs += K.limb(hp[0], hp[1], a[0], a[1], { len: 92, side, width: 11, color: SK, end: K.intoShoe(o) }).svg; shoes += K.shoe(fx, fy, o); }
	/* arms, torch, beam */
	const aLx = hx(p.aLx), aRx = hx(p.aRx), shL = warp(128, 228), shR = warp(288, 198);
	const armL = K.limb(shL[0], shL[1], aLx, p.aLy, { len: 86, side: p.aLs, color: SK }), armR = K.limb(shR[0], shR[1], aRx, p.aRy, { len: 86, side: p.aRs, color: SK });
	const gr = armL.angle + p.hLr, gL = K.glove(aLx, p.aLy, { r: gr, flip: -1, hand: p.hL }), gR = K.glove(aRx, p.aRy, { r: armR.angle + p.hRr, flip: 1, hand: p.hR });
	const tf = K.place({ x: aLx + 17 * Math.cos(rad(gr)), y: p.aLy + 17 * Math.sin(rad(gr)), r: p.tw < 0 ? 180 - p.tor : p.tor, s: 1.25 }), T = (d) => K.tp(tf, d);
	const torch = `<g opacity="${n(p.torOp)}">` + shape(T("M-27 -7.5L24 -7.5L24 7.5L-27 7.5C-33 7.5 -33 -7.5 -27 -7.5Z"), TOR, { inside: `<path d="${T("M-34 1.5L26 1.5L26 10L-34 10Z")}" fill="${TOR_D}"/><path d="${T("M-20 -10L-20 10M-15 -10L-15 10")}" fill="none" stroke="${INK}" stroke-width="${IN}"/>` })
		+ shape(T("M22 -9L34 -15.5L43 -15.5L43 15.5L34 15.5L22 9Z"), C.yellow, { inside: `<path d="${T("M20 2.5L46 5L46 20L20 20Z")}" fill="#e0b400"/><path d="${T("M35.5 -20L35.5 20")}" fill="none" stroke="${INK}" stroke-width="${IN}"/>` })
		+ `<path d="${T(K.ell(43.5, 0, 4, 14))}" fill="${C.cream}" stroke="${INK}" stroke-width="${IN}"/><path d="${T(K.ell(43.5, 0, 4, 14))}" fill="${LENS}" opacity="${n(p.lit)}"/></g>`;
	const scope = `<g opacity="${n(p.torOp)}">` + shape(T("M-32 -5L-10 -5L-10 5L-32 5C-36 5 -36 -5 -32 -5Z"), "#c07f12") + shape(T("M-14 -8L18 -8L18 8L-14 8Z"), C.orange, { inside: `<path d="${T("M-20 2L24 2L24 12L-20 12Z")}" fill="#d48a00"/>` })
		+ shape(T("M14 -12L43 -14.5L43 14.5L14 12Z"), C.yellow, { inside: `<path d="${T("M10 3L48 4L48 20L10 20Z")}" fill="#e0b400"/><path d="${T("M36 -20L36 20")}" fill="none" stroke="${INK}" stroke-width="${IN}"/>` })
		+ `<path d="${T(K.ell(43.5, 0, 4, 14))}" fill="${C.sky}" stroke="${INK}" stroke-width="${IN}"/><path d="${T(K.ell(43.5, 0, 4, 14))}" fill="${LENS}" opacity="${n(p.lit)}"/></g>`;
	const bl = Math.max(1, p.beamL), bw = 13 + bl * p.beamW;
	const beamAt = (op) => `<path d="${T(`M44 -13L${44 + bl} ${-bw}Q${44 + bl + bw * 0.5} 0 ${44 + bl} ${bw}L44 13Z`)}" fill="${BEAM}" opacity="${n(K.clamp(p.beam * 1.3) * op)}"/>`, beam = beamAt(0.96), beamIn = beamAt(p.beamF * 0.6);
	/* lashes: tapered ink spikes behind the top of the body. lash sweeps them (deg), lashF fans, lashL length, lashZ frazzles */
	let lashes = "";
	LASH.forEach(([lx, ly, a, len], i) => {
		const an = rad(-90 + (a + 90) * p.lashF + p.lash), l = len * p.lashL * (w2 && i > 0 && i < 4 ? 0.05 : 1), dx = Math.cos(an), dy = Math.sin(an), nx = -dy, ny = dx, z = p.lashZ * (i % 2 ? 9 : -9), curl = 8 + i * 0.8;
		const b = [lx - dx * 10, ly - dy * 10], m = [lx + dx * l * 0.55 + nx * (z - curl * 0.4), ly + dy * l * 0.55 + ny * (z - curl * 0.4)], t = [lx + dx * l + nx * curl * 0.5 - nx * z * 0.6, ly + dy * l + ny * curl * 0.5 - ny * z * 0.6];
		lashes += `M${P(...warp(b[0] - nx * 3.6, b[1] - ny * 3.6))}Q${P(...warp(m[0] - nx * 2.8, m[1] - ny * 2.8))} ${P(...warp(...t))}Q${P(...warp(m[0] + nx * 2.8, m[1] + ny * 2.8))} ${P(...warp(b[0] + nx * 3.6, b[1] + ny * 3.6))}Z`;
	});
	const lashS = `<path d="${lashes}" fill="${INK}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>`;
	/* collar tips, behind the body */
	const collar = shape(W("M106 222C92 210 84 196 80 176C96 184 110 194 122 208Z"), CAPE, { inside: `<path d="${W("M80 176C86 194 96 208 110 220L90 226Z")}" fill="${CAPE_L}"/>` }) + shape(W("M300 220C312 206 320 190 322 170C306 180 290 190 278 204Z"), CAPE, { inside: `<path d="${W("M322 170C318 190 310 206 298 218L330 226Z")}" fill="${CAPE_D}"/>` });
	/* body and the eye */
	const skinD = W("M95 182C106 134 156 94 206 94C254 94 292 122 307 157C298 214 258 258 200 258C148 258 104 228 95 182Z");
	const skin = shape(skinD, SK, { inside: `<path d="${W("M340 110L340 290L150 290C230 280 292 232 304 150Z")}" fill="${SK_D}"/><path d="${W("M112 160C122 134 144 114 170 105")}" fill="none" stroke="${SK_L}" stroke-width="7" stroke-linecap="round"/><path d="${W("M184 101L192 99.5")}" fill="none" stroke="${SK_L}" stroke-width="7" stroke-linecap="round"/>` + beamIn });
	const openD = W("M111 178C126 142 164 114 206 113C244 112 274 132 290 159C278 196 246 221 204 222C164 223 126 206 111 178Z");
	const ix = 201 + K.clamp(p.px, -1.3, 1.3) * 36, iy = 168 + K.clamp(p.py, -1.3, 1.3) * 20, R = 41 * p.ir, E = (cx, cy, r, r2 = r) => K.ell(hx(cx), cy, r * tk, r2);
	const iris = `<g opacity="${n(p.irOp * (p.dizzy >= 0.5 ? 0 : 1))}"><path d="${E(ix, iy, R)}" fill="${IR}" stroke="${INK}" stroke-width="${IN}"/><path d="${E(ix + R * 0.1, iy + R * 0.12, R * 0.78)}" fill="${IR_L}"/><path d="${E(ix, iy, R * 0.86)}" fill="none" stroke="${IR_D}" stroke-width="${IN}" stroke-dasharray="1.5 7" stroke-linecap="round"/>`
		+ `<path d="${E(ix, iy, 41 * p.pr * Math.min(1.2, p.ir))}" fill="${INK}"/><path d="${E(ix - R * 0.36, iy - R * 0.4, R * 0.2)}" fill="${K.WHITE}"/><path d="${E(ix + R * 0.38, iy + R * 0.42, R * 0.09)}" fill="${K.WHITE}" opacity="0.85"/></g>`;
	let sp = ""; for (let i = 0; i <= 56; i++) { const a = rad(p.spin + i / 56 * 1260), r = i / 56 * 50; sp += (i ? "L" : "M") + P(hx(ix + r * Math.cos(a) * 1.25), iy + r * Math.sin(a)); }
	const swirl = `<path d="${sp}" fill="none" stroke="${INK}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round" opacity="${p.dizzy >= 0.5 ? 1 : 0}"/>`;
	const u = K.clamp(p.lid), cy = 20 + 262 * u, tl = p.lidT * 26 * (1 - u * 0.8), lw = K.clamp(p.low), cyb = 290 - 190 * lw;
	const topEdge = W(`M92 ${n(176 + tl)}Q200 ${n(cy)} 310 ${n(160 - tl)}`), lowEdge = W(`M92 ${n(190 - lw * 20)}Q200 ${n(cyb)} 310 ${n(176 - lw * 20)}`);
	const lids = `<path d="${lowEdge}${W("L330 300L70 300Z")}" fill="${SK}"/><path d="${topEdge}${W("L330 60L70 60Z")}" fill="${LIDC}"/>`
		+ `<path d="${lowEdge}" fill="none" stroke="${INK}" stroke-width="${IN}" opacity="${n(K.clamp(lw * 10))}"/><path d="${topEdge}" fill="none" stroke="${INK}" stroke-width="${n(IN + (OUT - IN) * K.clamp((u - 0.6) / 0.3))}"/>`;
	const glare = `<path d="${W("M60 60L340 60L340 300L60 300Z")}" fill="${BEAM}" opacity="${n(p.glare * 0.75)}"/>`;
	const spots = `<g opacity="${n(p.spots)}"><path d="${E(ix - 46, iy - 6, 9)}" fill="${C.yellow}"/><path d="${E(ix + 40, iy + 14, 6.5)}" fill="${C.pink}"/><path d="${E(ix + 22, iy - 24, 5)}" fill="${C.green}"/></g>`;
	const inner = K.mouth(hx(202), 150, { w: 88 * tk, open: p.inMo, curve: 0.5, teeth: 1, drop: 52, op: p.inM });
	const eyeS = shape(openD, K.WHITE, { inside: `<path d="${W("M250 100L320 100L320 240L190 240C240 226 272 196 280 150Z")}" fill="#e6e9f5"/>` + iris + swirl + spots + inner + lids + glare + beamIn });
	const mo = warp(182 + p.mx, 240 + p.my), cEp = warp(186 + p.cEx, 238 + p.cEy);
	const face = `<g opacity="${n(frontOp)}">` + eyeS + K.cheek(hx(128), 217, { op: p.blush * (1 - w1), rx: 9 * tk, ry: 5.5, color: "#ff7fb8", r: 30 }) + K.cheek(hx(262), 222, { op: p.blush * (1 - w1), rx: 10 * tk, ry: 6, color: "#ff7fb8", r: -35 })
		+ K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, drop: 16, r: -3, op: p.mOp })
		+ K.eye(cEp[0], cEp[1], { rx: Math.max(0.4, 11.5 * p.cE) * tk, ry: Math.max(0.4, 13 * p.cE), px: p.px, py: p.py, pr: 0.55, skin: LIDC, op: K.clamp(p.cE * 6) }) + `</g>`;
	const back = `<g opacity="${n(K.clamp(-p.tw * 7))}">` + shape(skinD, SK_D, { inside: `<path d="${W("M60 196C110 170 290 160 340 176L340 300L60 300Z")}" fill="${CAPE}"/>` + line(W("M60 196C110 170 290 160 340 176")) + line(W("M196 172C200 200 198 230 200 262"), IN, CAPE_D) }) + `</g>`;
	const zap = `<g opacity="${n(p.zap)}"><path d="${skinD}" fill="${INK}"/><path d="${openD}" fill="none" stroke="${C.cream}" stroke-width="${OUT}"/><path d="${E(ix, iy, 30)}${E(ix, iy, 9)}" fill="none" stroke="${C.cream}" stroke-width="${OUT}"/><path d="${W("M150 240C170 248 230 248 250 238M176 236L176 250M200 240L200 253M224 237L224 250")}" fill="none" stroke="${C.cream}" stroke-width="${IN}" stroke-linecap="round"/></g>`;
	/* captain: peaked cap and an open coat. Stargazer: a headband of stars */
	const cap = shape(W("M142 84C104 50 150 20 208 20C268 20 312 48 274 84Z"), K.WHITE, { inside: `<path d="${W("M250 10L330 10L330 100L258 100C282 70 276 40 250 24Z")}" fill="#d3d6e4"/>` })
		+ shape(W("M140 80C172 64 246 62 276 78L282 102C246 86 168 88 134 106Z"), "#3a4a78", { inside: `<path d="${W("M130 100C168 80 246 78 288 96")}" fill="none" stroke="${C.yellow}" stroke-width="5"/>` })
		+ shape(W("M124 112C156 82 256 78 292 106C294 112 286 114 278 111C240 98 176 100 138 116C130 119 121 118 124 112Z"), "#22305a", { inside: `<path d="${W("M150 104C176 96 200 94 222 94")}" fill="none" stroke="#5b70ad" stroke-width="4" stroke-linecap="round"/>` })
		+ `<g opacity="${n(frontOp)}">` + shape(W("M208 34C218 40 230 40 234 38C236 58 226 72 208 80C190 72 180 58 182 38C186 40 198 40 208 34Z"), C.yellow, { inside: line(W("M208 46L208 68M199 52L217 52M195 60C198 69 218 69 221 60")) }) + `</g>`;
	const coat = `<g opacity="${n(frontOp)}">` + shape(skinD, "none", { inside: `<path d="${W("M70 130C100 194 146 238 192 264L70 290Z")}" fill="${CAPE}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M340 118C304 190 262 236 212 264L340 290Z")}" fill="${CAPE_D}" stroke="${INK}" stroke-width="${IN}"/><path d="${W("M66 143C96 204 140 246 184 270M344 132C308 200 268 244 220 270")}" fill="none" stroke="${C.yellow}" stroke-width="5"/>` }) + `</g>`;
	const tiara = shape(skinD, "none", { inside: `<path d="${W("M80 176C106 96 160 84 206 84C256 84 296 106 322 150L300 156C280 122 246 105 206 105C160 105 124 126 104 172Z")}" fill="${C.pink}" stroke="${INK}" stroke-width="${IN}"/>` })
		+ `<g opacity="${n(frontOp)}">` + [[143, 113, 12, -22], [267, 111, 12, 20], [205, 86, 23, 0]].map(([x, y, r, a]) => K.star(...warp(x, y), r, { rot: a })).join("") + `</g>`;
	const bodyG = joint(...PIV, body, beam + layer(armL.to(gr), 1 - p.aLf) + layer(armR.to(armR.angle + p.hRr), 1 - p.aRf) + wear(lashS, 1 - w1) + collar + skin + wear(coat, w1) + face + back + zap + wear(cap, w1) + wear(tiara, w2)
		+ layer(armL.to(gr), p.aLf) + layer(armR.to(armR.angle + p.hRr), p.aRf) + wear(torch, 1 - w2) + wear(scope, w2) + gL + gR);
	const top = toRoot(...warp(205, 92)), cx = 200 + p.x, cyy = 360 + p.y;
	const fx = K.orbit(top[0] + p.x, top[1] + p.y - 38, { op: p.stars, phase: p.starP, rx: 78 }) + K.zzz(top[0] + p.x + 96, top[1] + p.y - 4, { op: p.zzz, t: p.zt, color: "#fff3d6" })
		+ K.sparks(cx, cyy - 185, { op: p.sparks, phase: p.sparkP, r: 150, ry: 140 }) + K.qmark(top[0] + p.x + 104, top[1] + p.y + 2, { op: p.q, s: 1.7, r: 14, color: C.cream });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 80, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 200, { r: p.tumble }, cape + wear(night, w2) + legs + shoes + bodyG)) + fx;
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.bend;
const spring = {
	cape: { drive: lean, k: 110, c: 6.5, gain: -1.1, max: 46 },
	capeF: { drive: (p) => p.y + p.by, k: 150, c: 7, gain: -0.9, max: 60 },
	lash: { drive: lean, k: 240, c: 7, gain: -1.1, max: 30 },
};
const step = ["hL", "hR", "aLf", "aRf", "irOp", "inM", "mOp", "beamF"], HP = Math.PI / 2;
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lid, b = a) => [[t - 0.07, { lid: a }], [t, { lid: 1 }, "in"], [t + 0.1, { lid: b }, "out"]];
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
const talkM = (mw) => [[0.08, { mo: 0.8, mw: mw - 6 }], [0.2, { mo: 0.1, mw }], [0.3, { mo: 0.9, mw: mw - 8 }], [0.42, { mo: 0.1, mw }], [0.55, { mo: 0.7, mw: mw - 4 }], [0.66, { mo: 0.25 }], [0.78, { mo: 0.8, mw: mw - 6 }], [0.9, { mo: 0, mw }]];
const clips = {};

/* the night watch: a slow suspicious look at you, a blink, then a noise behind her: wide eye, lashes up; nothing; she clicks the torch twice */
clips.idle = mk(2.6, { loop: true }, [
	[0, { sy: 1, sx: 1, bx: 0, br: -3, bend: 5, px: -0.5, py: 0.05, lid: 0.12, low: 0, lidT: 0.55, tor: -122, aLx: 64, aLy: 240, aRx: 318, aRy: 268, lashF: 1, pr: 0.5, lit: 0, beam: 0, beamL: 70, mc: -0.15, ms: -0.6, mw: 20, hRr: 30 }],
	[0.65, { sy: 1.025, sx: 0.98, tor: -126, aLy: 236, aRy: 264 }], [1.3, { sy: 1, sx: 1, tor: -120, aLy: 240, aRy: 268 }], [1.95, { sy: 1.025, sx: 0.98, tor: -125, aLy: 237, aRy: 265 }],
	[0.2, { px: -0.5, py: 0.05, lid: 0.12, low: 0, lidT: 0.55, bx: 0, br: -3 }], [0.8, { px: -1, py: 0.15, lid: 0.46, low: 0.22, lidT: 0.55, bx: -4, br: -5 }, "inOut"],
	...blink(0.98, 0.46, 0.42),
	[1.26, { px: -1, py: 0.15, lid: 0.42, low: 0.22, bx: -4, br: -5, bend: 5, lashF: 1, pr: 0.5, lidT: 0.55 }], [1.33, { px: 0.85, py: -0.05, lid: 0.06, low: 0, lashF: 1.25, pr: 0.4, lidT: 0 }, "out"], [1.42, { bx: 5, br: 0, bend: 9 }, "backOut"],
	[1.9, { px: 0.85, py: -0.05, lid: 0.06, bx: 5, br: 0, bend: 9, lashF: 1.25, pr: 0.4, lidT: 0 }],
	[1.98, { px: -0.5, py: 0.05 }, "out"], [2.12, { lid: 0.12, lidT: 0.55, lashF: 1, pr: 0.5, bx: 0, br: -3, bend: 5 }],
	[2.14, { lit: 0, beam: 0 }], [2.16, { lit: 1, beam: 0.8 }, "hold"], [2.38, { lit: 0, beam: 0 }, "hold"], [2.12, pin("px", "py")], [2.2, { px: -1.1, py: -0.8 }, "out"], [2.4, { px: -1.1, py: -0.8 }], [2.5, { px: -0.5, py: 0.05 }, "out"], /* one held blink of the torch, not a flicker */
	[2.1, { ms: -0.6, mw: 20, mc: -0.15 }], [2.2, { ms: -1.8, mw: 30, mc: 0.7 }, "backOut"], [2.46, { ms: -1.8, mw: 30, mc: 0.7 }], [2.56, { ms: -0.6, mw: 20, mc: -0.15 }],
	[1.3, { hRr: 30 }], [1.4, { hRr: -12 }, "backOut"], [1.95, { hRr: -12 }], [2.1, { hRr: 30 }],
]);

/* Spotlight: she pulls back, hoists the torch up beside her head like a lamp operator and takes aim down it with a narrowed eye. The lens comes on, the beam stutters and grows */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.5, t1: 1, amp: 1.4, hz: 15, grow: 0.5 }, { p: "bx", t0: 0.7, t1: 1, amp: 2.6, hz: 15, grow: 0.6, phase: 1 }, { p: "aLy", t0: 0.7, t1: 1, amp: 4.5, hz: 15, grow: 0.6 }, { p: "tor", t0: 0.6, t1: 1, amp: 6, hz: 15, grow: 0.6 }, { p: "aRy", t0: 0.6, t1: 1, amp: 5, hz: 15, grow: 0.6, phase: 2 }] }, [
	[0.1, { bx: -7, br: -6, sy: 0.97, sx: 1.03, px: -1, lid: 0.1, aLx: 58, aLy: 246 }],
	[0.2, { hR: H.splay, low: 0, lidT: 0.55, lash: 0, lashF: 1, pr: 0.5, mo: 0, mc: -0.15, ms: -0.6, mw: 20, lit: 0, beam: 0, beamL: 8, hRr: 30, aRs: -1, bend: 5, py: 0.05, fLr: 0, aLs: -1, tor: -122 }],
	[0.46, { bx: 18, br: 8, bend: 12, sy: 0.93, sx: 1.07, aLx: 58, aLy: 128, aLs: -0.5, tor: -203, aRx: 340, aRy: 236, hRr: 0, aRs: -0.5, fLr: 16, fLx: 164,
		lid: 0.46, low: 0.34, lidT: 0.9, px: -1.1, py: -0.35, pr: 0.38, lashF: 0.8, lash: 10, mc: 0.8, ms: -1.7, mw: 30 }, "backOut"],
	[0.54, { lit: 0, beam: 0 }], [0.56, { lit: 1 }, "hold"], [0.62, { beam: 0.75, beamL: 14 }], [0.72, { beam: 0.1, beamL: 12 }], [0.84, { beam: 0.9, beamL: 24 }], [0.9, { beam: 0.35 }],
	[1.0, { bx: 27, br: 12, bend: 17, sy: 0.9, sx: 1.1, aLx: 54, aLy: 120, tor: -207, aRx: 344, aRy: 244, lid: 0.58, low: 0.42, pr: 0.3, beam: 1, beamL: 34 }],
]);

/* the torch swings down level and the light floods out; the kick of it rocks her back on her heels, eye wide; the beam roams up, down, and clicks off */
clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.033, { bx: 31, br: 14, aLx: 56, aLy: 108, tor: -214, sy: 0.88, sx: 1.12, beam: 0.2, beamL: 20 }, "out"],
	[0.1, { bx: 2, br: -4, bend: -6, sy: 1.08, sx: 0.93, aLx: 74, aLy: 206, tor: -180, aLs: -0.4, aRx: 336, aRy: 150, hRr: 0, aRs: -0.4, fLr: 0, fLx: 160, lid: 0, low: 0, lidT: 0, pr: 0.74, px: -0.9, py: 0.05, lashF: 1.3, lash: 24, beam: 1, beamL: 30, beamW: 0.5, mo: 0.9, mw: 26, mc: 0.3, ms: 0 }, "in"],
	[0.18, { bx: 12, br: 4, bend: 6, sy: 0.97, sx: 1.03, aLx: 70, aLy: 206, beamL: 56, tor: -176, aRx: 346, aRy: 170 }, "out"],
	[0.3, { bx: 8, br: 2, sy: 1, sx: 1, aLx: 62, aLy: 208, tor: -160, lash: 6, px: -1, py: -0.5 }],
	[0.44, { tor: -194, px: -1, py: 0.5, lid: 0.2, low: 0.3, lidT: 0.7, pr: 0.5, mo: 0, mc: 0.8, ms: -1.7, mw: 30, lashF: 1 }],
	[0.54, { tor: -178, beam: 1, bx: 8, br: 2, bend: 6, aLx: 62, aLy: 208, beamL: 56, beamW: 0.5, py: 0.05 }], [0.57, { beam: 0, lit: 0 }, "hold"],
	[0.62, { aLx: 80, aLy: 224, bx: 4, br: 0, bend: 5 }], [0.7, { hR: H.flat, hRr: 30 }], [0.76, { aLx: 64, aLy: 240, tor: -122, bx: 0, br: -3, bend: 5, aRx: 318, aRy: 268, aLs: -1, aRs: -1, lid: 0.12, low: 0, lidT: 0.55, ms: -0.6, mc: -0.15, mw: 20, beamW: 0.3, beamL: 90 }, "backOut"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 9, br: 6, bend: -8, sx: 1.12, sy: 0.89, lid: 1, low: 0.3, lash: 20, lashF: 1.3, mo: 0.6, mc: -0.7, mw: 26, teeth: 1, ms: 0, aLx: 70, aLy: 196, tor: -100, aRx: 334, aRy: 200, hR: H.splay, hRr: 0, aRs: -0.4 }, "out"],
	[0.17, { bx: 20, br: 12, bend: 12, sx: 0.95, sy: 1.05, aLx: 56, aLy: 172, tor: -80, aRx: 344, aRy: 170, fLy: 349, fLx: 164, fLr: 20 }],
	[0.32, { bx: -4, br: -6, bend: 2, sx: 1.03, sy: 0.97, fLy: 360, fLx: 160, fLr: 0, lid: 0.08, low: 0, lidT: -0.3, pr: 0.3, px: -0.3, lash: 0, lashF: 1.15, mo: 0.2, mc: -0.5, teeth: 0, aLx: 62, aLy: 230, tor: -118, aRx: 322, aRy: 250 }],
	[0.44, { bx: 0, br: -3, bend: 5, sx: 1, sy: 1, hR: H.flat, hRr: 30, aRs: -1, aLx: 64, aLy: 240, tor: -122, aRx: 318, aRy: 268, lid: 0.12, lidT: 0.55, pr: 0.5, lashF: 1 }],
]);

clips.hitSpin = mk(1.5, { shake: [{ p: "bx", t0: 1.36, t1: 1.48, amp: 3, hz: 12, decay: 0.6 }] }, [
	[0.08, { sy: 1.07, sx: 0.94, lid: 0, lidT: 0, pr: 0.34, lashF: 1.3, mo: 0.5, mw: 16, mc: 0, ms: 0, aLx: 60, aLy: 210, tor: -110, aRx: 336, aRy: 210, hR: H.splay, hRr: 0, aRs: -0.4 }],
	[0.1, { tw: 1, y: 0 }], [0.24, { tw: -1 }], [0.36, { tw: 1 }], [0.48, { tw: -1 }], [0.6, { tw: 1 }], [0.74, { tw: -1 }], [0.92, { tw: 1 }, "out"],
	[0.3, { y: -20, aLx: 44, aLy: 196, aRx: 356, aRy: 186, fLx: 184, fRx: 220, br: 0, bend: 0, tor: -150 }, "out"], [0.72, { y: -20, fLx: 184, fRx: 220 }],
	[0.9, { y: 0, fLx: 150, fRx: 254, sy: 1.04, sx: 0.96, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend", "tor") }, "in"], [0.96, { sy: 0.87, sx: 1.14, ...pin("bx", "fLy") }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.3, mw: 22, mc: -0.2, ms: 1, lid: 0.12, lidT: -0.4 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.02, { fLy: 353 }], [1.08, { sy: 1.03, sx: 0.97, bx: -13, br: -10, bend: -8, fLx: 134, fLy: 360, aLx: 56, aLy: 262, tor: -60, aRx: 336, aRy: 170 }],
	[1.22, { bx: 12, br: 8, bend: 12, aLx: 66, aLy: 200, tor: -150, aRx: 330, aRy: 262, ms: -1.2, mc: 0.1, sy: 1, sx: 1 }],
	[1.36, { bx: -4, br: -5, bend: 4, aLx: 64, aLy: 236, tor: -122, aRx: 320, aRy: 262, mo: 0, fLx: 134, fLy: 360, hR: H.flat, hRr: 30, aRs: -1, lid: 0.12, lidT: 0.55, lashF: 1, pr: 0.5 }], [1.43, { fLx: 148, fLy: 354 }],
]);

/* sleepy: the big lid is heavy, the lashes flop, a yawn, the torch sinks; then she jerks awake and the torch goes off in her hand */
clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.28, t1: 1.46, amp: 3, hz: 11, decay: 0.6 }] }, [
	[0.25, { lid: 0.62, lidT: -0.3, low: 0, px: -0.2, py: 0.4, lashF: 1.35, lashL: 0.92, sy: 0.97, sx: 1.03, bend: 0, br: 0, aLx: 80, aLy: 270, tor: -170, aRx: 312, aRy: 276, mc: 0.1, ms: 0, mo: 0, mw: 28 }],
	[0.5, { mo: 1, mw: 18, mc: 0, lid: 0.9, py: -0.5, bend: 12, br: 4, sy: 1.04, sx: 0.97, aLx: 66, aLy: 250, aRx: 324, aRy: 252, lashF: 1.2 }], [0.72, { mo: 1, bend: 12, lid: 0.9 }],
	[0.9, { mo: 0, mw: 24, mc: 0.3, lid: 1, br: -9, bend: -8, bx: -5, sy: 0.94, sx: 1.06, aLx: 86, aLy: 288, tor: -232, aRx: 308, aRy: 288, lashF: 1.5, lashL: 0.86, by: 0 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.06, { br: -14, bend: -16, bx: -10, by: 3, y: 0, ...pin("pr", "hRr", "lid", "mo", "mw", "mc", "aLx", "aLy", "aRx", "aRy", "sy", "sx", "px", "py", "tor", "lashF", "lashL", "aRs", "lidT") }, "in"],
	[1.13, { br: 4, bend: 8, bx: 4, by: 0, y: -13, sy: 1.1, sx: 0.92, lid: 0, lidT: 0, pr: 0.3, lashF: 0.55, lashL: 1.12, mo: 0.7, mw: 18, mc: -0.2, aLx: 50, aLy: 180, tor: -100, aRx: 340, aRy: 170, hR: H.splay, hRr: 0, aRs: -0.4, px: -0.2, py: 0 }, "out"],
	[1.1, { lit: 1, beam: 0.85, beamL: 44 }, "hold"], [1.24, { lit: 0, beam: 0 }, "hold"],
	[1.22, { y: 0, sy: 0.94, sx: 1.06 }, "in"], [1.32, { sy: 1, sx: 1, lid: 0.12, lidT: 0.55, pr: 0.5, lashF: 1, lashL: 1, mo: 0, mc: 0.5, mw: 28, aLx: 64, aLy: 236, tor: -122, aRx: 320, aRy: 262 }], [1.38, { hR: H.flat, hRr: 30, aRs: -1 }],
]);

/* muddled: she blinks and the eye and the mouth have traded places: a big mouth in the socket, a tiny eye on the chin that looks up at it */
clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.52, t1: 0.86, amp: 3, hz: 10 }, { p: "inMo", t0: 0.54, t1: 0.86, amp: 0.1, hz: 8 }] }, [
	[0.1, { sy: 0.93, sx: 1.07, lid: 1, low: 0.2, lidT: 0, mw: 5, mo: 0, mc: 0, ms: 0, lashF: 1.3, cE: 0 }, "in"],
	[0.12, { irOp: 0, inM: 1, mOp: 0, inMo: 0.1, cEx: 0, cEy: 0 }], [0.22, { cE: 1 }, "backOut"],
	[0.16, pin("lid", "sy", "sx", "low")], [0.28, { lid: 0.03, low: 0, sy: 1.05, sx: 0.96 }, "backOut"],
	[0.3, { q: 0, sy: 1, sx: 1, ...pin("px", "py") }], [0.4, { q: 1, px: 0.2, py: -1 }, "backOut"],
	[0.42, pin("inMo", "aLx", "aLy", "aRx", "aRy", "hRr", "aRs", "tor")], [0.44, { hR: H.splay }], [0.52, { inMo: 0.95, aLx: 50, aLy: 176, tor: -100, aRx: 340, aRy: 156, hR: H.splay, hRr: 0, aRs: -0.4 }, "backOut"],
	[0.56, { px: 0.9, py: -0.4 }], [0.7, { px: -0.9, py: -0.4 }], [0.84, { px: 0, py: -1 }],
	[0.86, { inMo: 0.95, ...pin("lid", "sy", "sx", "low", "cE") }], [0.94, { sy: 0.93, sx: 1.07, lid: 1, low: 0.2, inMo: 0.2 }, "in"],
	[0.96, { irOp: 1, inM: 0, mOp: 1, ...pin("mw", "q") }], [1.02, { cE: 0, q: 0 }], [1.06, { lid: 0.04, low: 0, sy: 1.06, sx: 0.95, px: 0, py: 0, mw: 30 }, "backOut"],
	[1.14, { sy: 1, sx: 1, mc: 0.2, ms: 0, aLx: 60, aLy: 214, aRx: 328, aRy: 230, pr: 0.4 }],
	[1.3, { hR: H.flat }], [1.36, { lid: 0.12, mc: 0.6, ms: -1, hRr: 30, aRs: -1, lidT: 0.55, lashF: 1, pr: 0.5, tor: -122 }],
]);

/* dazzled by her own trick: she fumbles the torch, it goes off straight into her eye. Pupil to a pinpoint, lid slammed, arm held out but still aimed at herself */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "aLy", t0: 0.38, t1: 0.82, amp: 2.5, hz: 13 }, { p: "bx", t0: 0.38, t1: 0.82, amp: 1.2, hz: 13, phase: 1 }] }, [
	[0.1, { aLx: 60, aLy: 262, tor: -70, bx: -4, br: -5, bend: 2, lid: 0.08, lidT: 0, pr: 0.42, px: -1, py: 0.9, lashF: 1.2, mo: 0.4, mw: 16, mc: 0, ms: 0 }, "out"],
	[0.24, { aLx: 46, aLy: 270, tor: -34, aLs: -0.5, bx: -6, br: -6 }, "backOut"],
	[0.26, { beam: 1, lit: 1, glare: 0.25, beamL: 120, beamF: 1 }, "hold"], [0.26, { pr: 0.42 }], [0.27, { pr: 0.1 }, "hold"],
	[0.3, { hR: H.splay }], [0.3, pin("lid", "low", "lash", "bx", "br", "bend", "sy", "sx", "aRx", "aRy", "hRr", "aRs", "mc", "teeth", "fLr", "mw", "mo")],
	[0.37, { pr: 0.1, lid: 0.92, low: 0.45, lash: 26, lashF: 1.2, bx: 14, br: 9, bend: 14, sy: 0.96, sx: 1.04, aRx: 338, aRy: 150, hR: H.splay, hRr: 0, aRs: -0.4, mo: 0.6, mw: 28, mc: -0.7, teeth: 1, aLx: 38, aLy: 274, fLr: 14, px: -0.3, py: 0.2 }, "out"],
	[0.8, { lid: 1, low: 0.5, bx: 17, br: 11, bend: 16, aLx: 34, aLy: 276, tor: -36, aRx: 342, aRy: 142, lash: 26 }],
	[0.84, { beam: 0, lit: 0, glare: 0, beamF: 0 }, "hold"],
	[0.84, pin("spots", "px", "py", "mw", "mo", "mc", "sy", "sx", "lashF", "pr")],
	[0.96, { lid: 0.5, low: 0.3, pr: 0.16, px: 0.5, py: -0.3, spots: 0, lash: 0, lashF: 1.3, aLx: 56, aLy: 252, tor: -100, aRx: 330, aRy: 214, bx: 6, br: 3, bend: 6, mo: 0.2, mc: -0.4, teeth: 0, mw: 22, fLr: 0 }, "out"],
	[1.12, { px: -0.5, py: 0.2, lid: 0.5 }],
	[1.22, { px: 0.1, lid: 0.45, low: 0.2, aLx: 64, aLy: 240, tor: -122, aLs: -1, aRx: 320, aRy: 262, bx: 0, br: -3, bend: 5, sy: 1, sx: 1 }], [1.2, { hR: H.flat, hRr: 30, aRs: -1 }],
	[1.28, { lid: 1 }], [1.34, { lid: 0.35 }], [1.4, { lid: 1 }], [1.46, { lid: 0.12, low: 0, lidT: 0.55, pr: 0.5, spots: 0, mc: 0.5, lashF: 1 }],
]);

/* electric: three snapped poses. Stiff as a post with her lashes on end, then splayed like a scarecrow with a saucer pupil, then stiff the other way with the torch stuck on. Then she fizzles, lashes frizzed */
const stiff = { y: -9, sy: 1.12, sx: 0.92, fLx: 178, fRx: 228, fLr: 20, fRr: -20, lid: 0, low: 0, lidT: 0, pr: 0.16, px: 0, py: 0, mo: 1, teeth: 0, mw: 16, mc: 0, ms: 0, bend: 0, lashZ: 0.3, lashF: 0.25, lashL: 1.3, hRr: 0 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 5, hz: 15, phase: HP }, { p: "aLy", t0: 0.06, t1: 0.84, amp: 5, hz: 15 }, { p: "aRy", t0: 0.06, t1: 0.84, amp: 5, hz: 15, phase: 3 }, { p: "x", t0: 0.98, t1: 1.12, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.04, { hR: H.splay }],
	[0.07, { ...stiff, br: -5, aLx: 84, aLy: 300, tor: -250, aLs: -0.15, aRx: 320, aRy: 296, aRs: -0.15, sparks: 1, sparkP: 0 }, "out"],
	[0.3, { ...stiff, br: -5, aLx: 84, aLy: 300, tor: -250, aRx: 320, aRy: 296 }],
	[0.37, { y: 0, sy: 0.88, sx: 1.12, br: 2, fLx: 132, fRx: 274, fLr: -10, fRr: 10, aLx: 40, aLy: 150, tor: -60, aLs: -1, aRx: 356, aRy: 136, aRs: 1, pr: 0.8, px: 0.3, py: -0.2, mo: 1, teeth: 1, mw: 34, mc: 0.2, lashZ: 1, lashF: 1.6, lashL: 1.05, lid: 0 }, "out"],
	[0.56, { y: 0, sy: 0.88, sx: 1.12, br: 2, fLx: 132, fRx: 274, fLr: -10, fRr: 10, aLx: 40, aLy: 150, tor: -60, aRx: 356, aRy: 136, pr: 0.8, px: -0.3, py: -0.2, mo: 1, teeth: 1, mw: 34, mc: 0.2, lashZ: 1, lashF: 1.6, lashL: 1.05 }],
	[0.63, { ...stiff, br: 6, aLx: 56, aLy: 120, tor: -90, aLs: -0.2, aRx: 326, aRy: 298, aRs: -0.15 }, "out"],
	[0.84, { ...stiff, br: 6, aLx: 56, aLy: 120, tor: -90, aRx: 326, aRy: 298, sparks: 1, sparkP: 260 }], [0.8, { sparkP: 250 }, "line"], [0.9, { sparks: 0 }], [0.92, { sparkP: 0 }, "hold"],
	...flashes("zap"), [0.6, { lit: 0 }], [0.62, { lit: 1 }, "hold"], [0.86, { lit: 0 }, "hold"],
	[0.96, { y: 0, sy: 0.9, sx: 1.1, bend: 8, br: -6, aLx: 84, aLy: 290, tor: -232, aRx: 306, aRy: 290, aRs: -1, aLs: -1, hR: H.open, hRr: 30, lid: 0.62, lidT: -0.3, pr: 0.5, px: 0.2, py: 0.5, mo: 0.2, mw: 18, mc: -0.4, teeth: 0, fLx: 160, fRx: 244, fLr: 0, fRr: 0, lashF: 1.5, lashL: 0.9, lashZ: 1 }, "in"],
	[1.12, { sy: 0.9, sx: 1.1, bend: 8, br: -6, aLx: 84, aLy: 290, tor: -232, aRx: 306, aRy: 290, lid: 0.62, lidT: -0.3, px: 0.2, py: 0.5, lashF: 1.5, lashL: 0.9, lashZ: 1, mo: 0.2, mw: 18, mc: -0.4 }], [1.2, { hR: H.flat }],
]);

const follow = []; for (let t = 1.36; t < 1.81; t += 0.04) { const a = (560 * (t - 0.6) / 1.2) * Math.PI / 180; follow.push([+t.toFixed(2), { px: 0.75 * Math.sin(a), py: -0.8 + 0.25 * Math.cos(a) }, "line"]); }
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 10, br: 8, sx: 1.14, sy: 0.87, lid: 1, low: 0.3, lidT: 0, lash: 22, lashF: 1.3, mo: 0.6, mc: -0.7, teeth: 1, mw: 28, ms: 0, hR: H.splay, hRr: 0, aLx: 60, aLy: 190, tor: -90, aRx: 340, aRy: 190, aRs: -0.4, x: 0, y: 0 }, "out"],
	[0.14, { sx: 0.92, sy: 1.1 }], [0.1, { tw: 1 }], [0.25, { tw: -1 }], [0.42, { tw: 1 }],
	[0.3, { y: -78, aLx: 40, aLy: 150, aRx: 356, aRy: 140, fLx: 150, fLy: 342, fRx: 262, fRy: 346, fLr: 30, fRr: -30, br: 12, bx: 0, mo: 1, mw: 20, mc: 0, teeth: 0, lid: 0, low: 0, pr: 0.3, tor: -60 }, "out"],
	[0.54, { y: 0, x: 24, by: 0, sy: 1.1, sx: 0.92, fLy: 352, fRy: 352 }, "in"],
	[0.6, { by: 44, sy: 0.68, sx: 1.28, br: 4, bend: 0, fLx: 118, fRx: 292, fLy: 349, fRy: 349, fLr: 48, fRr: -48, kL: -0.7, kR: 0.7, aLx: 66, aLy: 262, tor: -96, aRx: 330, aRy: 286, hR: H.open, hRr: 30, aRs: -1, lid: 1, low: 0.3, mo: 0.4, mc: -0.6, teeth: 1, mw: 26, dizzy: 0, stars: 0, lash: 0 }, "out"],
	[0.72, { by: 34, sy: 1.02, sx: 0.98, y: -8 }, "out"], [0.84, { by: 44, sy: 0.88, sx: 1.1, y: 0 }, "in"],
	[0.96, { sy: 0.94, sx: 1.05, dizzy: 1, stars: 1, lid: 0.1, low: 0, lashF: 1.5, lashL: 0.9, lashZ: 1, mo: 0.3, mc: 0.6, mw: 26, teeth: 0, ms: 1, br: 6, bend: 8 }],
	[0.6, { spin: 0, starP: 0 }], [1.3, { starP: 330, spin: -700 }, "line"],
	[1.2, { dizzy: 1, stars: 1, ...pin("px", "py", "pr", "lid", "aLx", "aLy", "tor", "mo", "mc", "mw", "ms", "teeth", "lashZ", "lashF", "low", "aLs") }],
	[1.3, { dizzy: 0, stars: 0, lid: 0.5, pr: 0.44, px: -0.6, py: 0.6 }],
	/* she finds the torch in her lap, and cannot resist: light under the chin, spooky face */
	[1.46, { aLx: 88, aLy: 306, tor: -52, aLs: 1, lid: 0.5, px: -0.6, py: 0.6 }, "inOut"],
	[1.5, { lit: 1, beam: 1, beamL: 66, beamW: 0.5, beamF: 1, glare: 0.18 }, "hold"],
	[1.5, pin("pr", "br", "bend")], [1.6, { lid: 0.04, low: 0.3, lidT: 0, pr: 0.3, px: -0.25, py: 0.1, mo: 0.75, mc: 1, mw: 40, ms: 0, teeth: 1, lashZ: 0.4, lashF: 1.35, br: 0, bend: 2 }, "backOut"],
	[1.7, { aLx: 86, aLy: 308 }], [1.8, { aLx: 90, aLy: 304, lid: 0.04, pr: 0.3 }],
]);

const crouch = { sy: 0.88, sx: 1.12, bend: 0, br: 0, bx: 0, y: 0, aLx: 84, aLy: 262, tor: -150, aRx: 314, aRy: 250, hR: H.fist, hRr: 0, aLs: -1, aRs: -1, mo: 0.6, mc: 1, teeth: 1, mw: 30, ms: 0, lid: 0.1, low: 0.2, lidT: 0, pr: 0.56, px: -0.3, py: 0, lashF: 1.1, fLx: 160, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, lit: 0, beam: 0, beamL: 56 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.1, { sy: 1.14, sx: 0.89, y: -13, aLx: 60, aLy: 204, aRx: 330, aRy: 170 }, "in"], [0.12, { lit: 1, beam: 0.85 }, "hold"],
	[0.34, { y: -64, sy: 1.02, sx: 0.98, aLx: 62, aLy: 170, tor: -112, aRx: 338, aRy: 122, hR: H.splay, aLs: -0.3, aRs: -0.3, fLx: 140, fLy: 348, fRx: 268, fRy: 342, fLr: 26, fRr: -30, low: 0.5, lid: 0.12, pr: 0.62, mo: 1, mw: 28, teeth: 0, br: 6, bend: 8, lashF: 1.3 }, "out"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, fLx: 160, fRx: 244, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: -2, bend: 0 }, "in"],
	[0.63, { sy: 0.84, sx: 1.17, aLx: 54, aLy: 202, aRx: 342, aRy: 170, bend: -4 }, "out"],
	[0.78, { sy: 1.04, sx: 0.97, low: 0.35, aLx: 60, aLy: 174, tor: -70, aRx: 318, aRy: 262, hR: H.fist, aRs: -1, bend: 6, br: -4, mo: 0.7, teeth: 1 }],
	[0.92, { tor: -130, sy: 0.98, sx: 1.02 }], [1.04, { tor: -76, sy: 1.03, sx: 0.97 }, "out"], [1.1, { lit: 0, beam: 0 }, "hold"],
	[1.2, crouch],
]);

/* the detective explains: a finger goes up ("aha"), then a narrow sideways look at you */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0, mw: 30, mc: 0.6, bx: 0, br: -3, bend: 5, aRx: 318, aRy: 268, hRr: 30, aRs: -1, lid: 0.16, lidT: 0.55, low: 0, px: -0.5, py: 0.05, tor: -122, lashF: 1 }],
	...talkM(30),
	[0.2, { hR: H.open }], [0.3, { aRx: 334, aRy: 150, hRr: -14, aRs: -0.4, lid: 0.14, lidT: 0, bend: 8, br: -1, bx: 3, lashF: 1.2, px: -0.3, py: -0.1 }, "backOut"], [0.5, { aRx: 330, aRy: 160, lid: 0.2 }],
	[0.6, { px: -1, py: 0.1, lid: 0.46, lidT: 0.6, low: 0.2, bend: 3, br: -5, tor: -128, aRx: 336, aRy: 146 }, "out"], [0.78, { px: -1, lid: 0.46, aRx: 334, aRy: 150, low: 0.2 }],
	[0.84, { hR: H.flat }], [0.92, { px: -0.5, py: 0.05, low: 0, lid: 0.12, lidT: 0.55, lashF: 1, tor: -122, aRs: -1 }],
]);

export default { id: "iris", name: "Iris", color: "#4b49b5", view: [400, 400], rest, draw, clips };
