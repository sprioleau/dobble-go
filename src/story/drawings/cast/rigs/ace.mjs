/* Ace, boss of the Trick theatre. A playing card (symbol 62) who is his own best trick: a charming show-off. Power: Shuffle.
   One idea: the body is one bendy card. It curls (curl), bows (bend) and flips round to its patterned back (tw).
   Loose parts: the top hat and the fan of cards. The fan is always in the hand nearest the hero (aL); `fa` is its direction on screen (deg), `fs` how wide it is open.
   rif: cards leaping from hand to hand. spray: cards flying at the hero. rain: cards falling round him. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";
import { wear, worn } from "./_wear.mjs";

const PAPER = "#ffffff", PAPER_D = "#d9e0f2", WARM = C.red, WARM_D = "#d2501f", COOL = C.sky, COOL_D = "#6fa3d2", BACK = C.blue, BACK_D = "#1f5fe0", LID = "#ffd9a8", NIGHT = "#3d5296", NIGHT_D = "#2c3d78", PLUM = "#8a5cf0", PLUM_D = "#6d3fd6";
const H = K.HAND, PIV = [200, 360], rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;
const TOP = 96, BOT = 296, CX = 200, HWID = 73, ARM = 100, LEG = 58;

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0, tw: 1,                            // tw 1 face .. -1 back
	bx: 0, by: 0, br: 4, sx: 1, sy: 1, bend: -13, curl: 9,          // bend bows the card sideways, curl lifts its left and right edges
	aLx: 72, aLy: 190, aLs: -1, aLf: 0, hL: H.fist, hLr: 6,
	aRx: 296, aRy: 256, aRs: -1, aRf: 0, hR: H.fist, hRr: 10,
	fa: -108, fs: 1, fan: 1,
	fLx: 160, fLy: 360, fLr: 0, fRx: 240, fRy: 360, fRr: 0, kL: 1, kR: -1,
	faceX: 0, faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.14, lidR: 0.14, low: 0, px: -0.55, py: 0.05, cross: 0, pr: 0.54,
	bLy: 0, bLr: 6, bRy: -8, bRr: 4, mw: 46, mo: 0.2, mc: 0.95, ms: -1.2, teeth: 1, mx: 0, my: 0, blush: 1,
	hatX: 0, hatY: 0, hatR: 0,
	rif: 0, rifT: 0, spray: 0, sprT: 0, rain: 0, rainT: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0, glint: 0, sw: 0, swA: 0,
	outfit: 0,                                                       // 0 classic, 1 joker, 2 stage star
};

/* suits, about 2 units wide, centred on 0 */
const SUIT = {
	heart: "M0 1C-0.5 0.5 -1.08 0.15 -1.08 -0.4C-1.08 -1.05 -0.3 -1.15 0 -0.5C0.3 -1.15 1.08 -1.05 1.08 -0.4C1.08 0.15 0.5 0.5 0 1Z",
	diamond: "M0 -1.15C0.25 -0.7 0.5 -0.35 0.86 0C0.5 0.35 0.25 0.7 0 1.15C-0.25 0.7 -0.5 0.35 -0.86 0C-0.5 -0.35 -0.25 -0.7 0 -1.15Z",
	spade: "M0 -1.1C0.4 -0.6 1.05 -0.3 1.05 0.25C1.05 0.75 0.45 0.8 0.16 0.5L0.36 1.05L-0.36 1.05L-0.16 0.5C-0.45 0.8 -1.05 0.75 -1.05 0.25C-1.05 -0.3 -0.4 -0.6 0 -1.1Z",
	club: "M0 -1.1C0.55 -1.1 0.65 -0.5 0.4 -0.2C0.75 -0.35 1.1 -0.05 1.05 0.3C1 0.75 0.4 0.8 0.16 0.45L0.36 1.05L-0.36 1.05L-0.16 0.45C-0.4 0.8 -1 0.75 -1.05 0.3C-1.1 -0.05 -0.75 -0.35 -0.4 -0.2C-0.65 -0.5 -0.55 -1.1 0 -1.1Z",
};
const NAMES = ["heart", "spade", "diamond", "club"], TINT = { heart: WARM, diamond: WARM, spade: COOL_D, club: COOL_D };
/** A little playing card in the air or in a hand: centre, turn, flip (its own tw). */
function mini(x, y, r, i, { s = 1, tw = 1, line: lw = IN } = {}) {
	const k = Math.abs(tw) < 0.12 ? 0.12 : Math.abs(tw), f0 = K.place({ x, y, r, s }), f = (a, b) => f0(a * k, b), su = NAMES[i % 4];
	return shape(K.tp(f, "M-10 -21L10 -21C14 -21 15 -19 15 -16L15 16C15 19 14 21 10 21L-10 21C-14 21 -15 19 -15 16L-15 -16C-15 -19 -14 -21 -10 -21Z"), tw < 0 ? BACK : PAPER, { line: lw }) + `<path d="${K.tp((a, b) => f(a * 8.5, b * 9.5), SUIT[su])}" fill="${tw < 0 ? K.WHITE : TINT[su]}"/>`;
}

/** Everything that says where things are: used by draw and by joints. */
function frame(q) {
	const p = Math.abs(q.tw) < 0.08 ? { ...q, tw: q.tw < 0 ? -0.08 : 0.08 } : q;
	const warp = (x, y) => { const t = (BOT - y) / 200, u = (x - CX) / HWID; return [CX + (x + p.bend * (t * t * 1.6 - t * 0.5) - CX) * p.tw, y - p.curl * u * u * (0.35 + 0.65 * K.clamp(t, 0, 1.2)) + 0.14 * p.bend * u * t]; };
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body), hx = (x) => CX + (x - CX) * p.tw;
	const shL = warp(131, 210), shR = warp(269, 208), aL = [hx(p.aLx), p.aLy], aR = [hx(p.aRx), p.aRy];
	const flip = p.tw < 0 ? -1 : 1, tone = { L: NIGHT, R: NIGHT }, [, w1, w2] = worn(p.outfit);
	if (w1) { tone.L = C.yellow; tone.R = C.blue; } if (w2) tone.L = tone.R = PLUM;
	const armL = K.limb(...shL, ...aL, { len: ARM, side: p.aLs * flip, width: 12, color: tone.L }), armR = K.limb(...shR, ...aR, { len: ARM, side: p.aRs * flip, width: 12, color: tone.R });
	const gl = armL.angle + p.hLr * flip, gr = armR.angle + p.hRr * flip;
	const feet = [{ x: p.fLx, y: p.fLy, o: { r: p.fLr, flip: -1, s: 1 }, hip: toRoot(...warp(182, 288)), side: p.kL }, { x: p.fRx, y: p.fRy, o: { r: p.fRr, flip: 1, s: 1 }, hip: toRoot(...warp(218, 288)), side: p.kR }];
	return { p, warp, body, toRoot, hx, shL, shR, aL, aR, armL, armR, gl, gr, flip, feet, tone };
}
const world = (p) => { const a = K.through(200, 200, { r: p.tumble }), b = K.through(...PIV, { x: p.x, y: p.y, r: p.r }); return (x, y) => b(...a(x, y)); };
/** Every joint in page coordinates. */
export function joints(q) {
	const f = frame(q), W = world(q), B = (pt) => W(...f.toRoot(...pt)), leg = (g) => { const a = K.shoeAnkle(g.x, g.y, g.o); return [W(...K.limb(...g.hip, ...a, { len: LEG, side: g.side }).elbow), W(...a)]; };
	const [kL, nL] = leg(f.feet[0]), [kR, nR] = leg(f.feet[1]);
	return { pelvis: B(f.warp(200, 280)), chest: B(f.warp(200, 210)), neck: B(f.warp(200, 235)), head: B(f.warp(200, 160)), shoulderL: B(f.shL), elbowL: B(f.armL.elbow), wristL: B(f.aL), shoulderR: B(f.shR), elbowR: B(f.armR.elbow), wristR: B(f.aR), hipL: W(...f.feet[0].hip), hipR: W(...f.feet[1].hip), kneeL: kL, kneeR: kR, ankleL: nL, ankleR: nR };
}

function draw(q) {
	const { p, warp, body, toRoot, aL, aR, armL, armR, gl, gr, flip, feet, tone } = frame(q), [own, w1, w2] = worn(p.outfit);
	const W = (d) => K.tp(warp, d), tk = Math.max(0.05, Math.abs(p.tw)), front = p.tw > 0 ? 1 : 0, layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* legs and shoes */
	const shoeC = w1 ? [{ color: C.blue, dark: BACK_D }, { color: C.yellow, dark: "#e0b400" }] : w2 ? [{ color: C.yellow, dark: "#e0b400" }, { color: C.yellow, dark: "#e0b400" }] : [{ color: WARM, dark: WARM_D }, { color: WARM, dark: WARM_D }];
	let legs = "", shoes = "";
	feet.forEach((g, i) => { const o = { ...g.o, ...shoeC[i] }, a = K.shoeAnkle(g.x, g.y, o); legs += K.limb(...g.hip, ...a, { len: LEG, side: g.side, width: 12, color: i ? tone.R : tone.L, end: K.intoShoe(o) }).svg; shoes += K.shoe(g.x, g.y, o); });
	/* the card */
	const cardD = W("M141 96C160 95 180 95 200 95C220 95 240 95 259 96C269 96 273 101 273 110C273.500 150 273.500 240 273 282C273 292 269 296 259 296C240 297 220 297 200 297C180 297 160 297 141 296C131 296 127 292 127 282C126.500 240 126.500 150 127 110C127 101 131 96 141 96Z");
	const suitAt = (su, x, y, s, up = 1, col = TINT[su]) => `<path d="${W(K.tp((a, b) => [x + a * s, y + b * s * up], SUIT[su]))}" fill="${col}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>`;
	const letter = (x, y, up, on) => `<path d="${W(`M${x - 6} ${y + 8 * up}L${x} ${y - 8 * up}L${x + 6} ${y + 8 * up}M${x - 3.8} ${y + 2.5 * up}L${x + 3.8} ${y + 2.5 * up}`)}" fill="none" stroke="${INK}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round" opacity="${on}"/>`;
	const starPip = (x, y) => K.star(...warp(x, y), 10, { color: w2 ? C.yellow : WARM });
	const pips = wear(letter(146, 117, 1, 1) + suitAt("heart", 146, 139, 8.5) + letter(254, 275, -1, 1) + suitAt("heart", 254, 253, 8.5, -1), own) + wear(starPip(146, 118) + starPip(254, 274), 1 - own);
	const inside = `<path d="${W("M248 80L300 80L300 310L214 310C240 270 254 180 248 80Z")}" fill="${PAPER_D}"/>`;
	const faceCard = shape(cardD, PAPER, { inside: inside + pips });
	let lat = ""; for (let i = -6; i < 8; i++) lat += `M${127 + i * 24} 110L${127 + i * 24 + 172} 282M${273 - i * 24} 110L${273 - i * 24 - 172} 282`;
	const backCard = shape(cardD, PAPER, { inside: shape(W("M150 109L250 109C258 109 261 112 261 119L261 273C261 280 258 283 250 283L150 283C142 283 139 280 139 273L139 119C139 112 142 109 150 109Z"), w2 ? PLUM : BACK, { line: IN, inside: `<path d="${W(lat)}" fill="none" stroke="${w2 ? PLUM_D : BACK_D}" stroke-width="4"/>` + suitAt("diamond", 200, 196, 34, 1, K.WHITE) + suitAt("heart", 200, 196, 14, 1, WARM) }) });
	/* face */
	const fc = (x, y) => { const v = warp(x + p.faceX, y); return [v[0], v[1] + p.faceY]; };
	const eL = fc(178 + p.eLx, 168 + p.eLy), eR = fc(224 + p.eRx, 167 + p.eRy), mo = fc(198 + p.mx, 222 + p.my), tilt = p.bend * 0.1;
	const eyeO = { bare: 1, skin: LID, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy };
	const cheekAt = (x, y, k) => `<path d="${K.tp((a, b) => [x + a * 8 * k * tk, y + b * 7.5], SUIT.diamond)}" fill="${WARM}" opacity="${n(p.blush * 0.85)}"/>`;
	const face = layer(cheekAt(eL[0] - 17 * p.tw, eL[1] + 38, 1) + cheekAt(eR[0] + 20 * p.tw, eR[1] + 38, 1)
		+ K.eye(eL[0], eL[1], { ...eyeO, rx: 20 * tk, ry: 27, r: -2 + tilt, lid: p.lidL, px: p.px + p.cross, spin: p.spin })
		+ K.eye(eR[0], eR[1], { ...eyeO, rx: 21.5 * tk, ry: 28, r: 2 + tilt, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140 })
		+ K.brow(eL[0] - 1, eL[1] - 36 + p.bLy, { w: 28 * tk, r: p.bLr + tilt, arch: 4 }) + K.brow(eR[0] + 1, eR[1] - 37 + p.bRy, { w: 30 * tk, r: p.bRr + tilt, arch: 5 })
		+ K.mouth(mo[0], mo[1], { w: p.mw * tk, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, r: tilt, drop: 25 }), front);
	/* bow tie, ruff, gold bow */
	const bow = (col, dark, s) => { const b = (d) => W(K.tp((a, c) => [200 + a * s, 260 + c * s], d)); return shape(b("M0 0C-10 -13 -26 -17 -31 -13C-34 -6 -34 6 -31 13C-26 17 -10 13 0 0C10 13 26 17 31 13C34 6 34 -6 31 -13C26 -17 10 -13 0 0Z"), col, { inside: `<path d="${b("M-40 4C-20 4 -8 2 0 0C8 2 20 4 40 4L40 24L-40 24Z")}" fill="${dark}"/>` }) + shape(b("M-7 -7C-3 -9 3 -9 7 -7C9 -3 9 3 7 7C3 9 -3 9 -7 7C-9 3 -9 -3 -7 -7Z"), col); };
	const ruffD = W("M121 246C140 238 160 246 200 247C240 246 260 238 279 246L287 270L266 264L255 288L236 270L219 294L200 273L181 294L164 270L145 288L134 264L113 270Z");
	const ruff = shape(ruffD, C.yellow, { inside: `<path d="${W("M145 240L164 242L164 270L145 288L134 264ZM181 240L200 240L200 273L181 294L164 270ZM219 240L236 240L255 288L236 270L219 294L200 273ZM266 236L290 236L290 272L266 264Z")}" fill="${C.blue}"/>` }) + shape(W(K.ell(145, 289, 5, 5)) + W(K.ell(181, 295, 5, 5)) + W(K.ell(219, 295, 5, 5)) + W(K.ell(255, 289, 5, 5)), WARM, { line: IN });
	const collars = layer(wear(bow(WARM, WARM_D, 1), own) + wear(bow(C.yellow, "#e0b400", 1.12), w2), front) + wear(ruff, w1);
	/* hats: seated on the top edge, tilting with it and lagging by themselves */
	const h0 = warp(208, 93), hk = 0.35 + 0.65 * tk, hf = K.place({ x: h0[0] + p.hatX, y: h0[1] + p.hatY, r: (9 + p.bend * 0.5 + p.hatR) * flip }), HT = (d) => K.tp((a, b) => hf(a * hk * flip, b), d);
	const topper = (col, dark, band) => shape(HT("M-31 -2C-31 -20 -35 -42 -39 -56C-14 -63 14 -63 39 -56C35 -42 31 -20 31 -2Z"), col, { inside: `<path d="${HT("M12 -70L50 -70L50 10L14 10C18 -20 20 -44 12 -70Z")}" fill="${dark}"/><path d="${HT("M-40 -21C-14 -15 14 -15 40 -21L40 -3L-40 -3Z")}" fill="${band}" stroke="${INK}" stroke-width="${IN}"/><path d="${HT("M-27 -50C-26 -42 -25 -36 -24 -30")}" fill="none" stroke="${K.WHITE}" stroke-width="5" stroke-linecap="round" opacity="0.55"/>` })
		+ shape(HT("M-52 -5C-54 -12 -46 -13 -40 -9C-16 -2 16 -2 40 -9C46 -13 54 -12 52 -5C48 6 24 10 0 10C-24 10 -48 6 -52 -5Z"), col, { inside: `<path d="${HT("M14 -20L60 -20L60 20L20 20Z")}" fill="${dark}"/>` });
	const hatStar = layer(K.star(...hf(-2 * hk * flip, -37), 14, { color: K.WHITE }), front);
	const jl = p.hatR * 0.4, jester = shape(HT(`M-44 2C-50 -26 -62 -40 -82 ${n(-30 + jl)}C-74 -66 -34 -72 -16 -46C-14 -66 -8 -80 2 -88C12 -78 16 -64 18 -46C38 -72 76 -64 82 ${n(-28 - jl)}C62 -40 50 -26 44 2Z`), C.blue, { inside: `<path d="${HT("M-44 10L-90 10L-90 -90L-16 -90L-16 -46C-20 -26 -20 -10 -18 10Z")}" fill="${WARM}"/><path d="${HT("M18 10L90 10L90 -90L18 -90L18 -46C22 -26 22 -10 20 10Z")}" fill="${C.yellow}"/>` + line(HT("M-16 -46C-20 -26 -20 -10 -18 10M18 -46C22 -26 22 -10 20 10")) })
		+ shape(HT("M-46 -5C-18 1 18 1 46 -5C52 -5 52 9 46 10C18 15 -18 15 -46 10C-52 9 -52 -5 -46 -5Z"), PLUM) + shape(HT(K.ell(-82, -26 + jl, 8, 8)) + HT(K.ell(2, -91, 8, 8)) + HT(K.ell(82, -24 - jl, 8, 8)), K.WHITE);
	const hats = wear(topper(NIGHT, NIGHT_D, WARM), own) + wear(jester, w1) + wear(topper(C.yellow, "#e0b400", PLUM) + hatStar, w2);
	/* cape of the stage star, behind everything */
	const ck = 0.75 + 0.25 * tk, cs = K.clamp(p.hatR, -14, 14) * 0.9, cp = (x, y) => { const v = K.clamp((y - 150) / 170), b = warp(CX, Math.min(y, 296))[0]; const q1 = [b + (x - CX) * ck + cs * v * v, y]; const f = toRoot(...q1)[1]; return f > 352 ? [q1[0], y - (f - 352) / p.sy] : q1; };
	const cape = shape(K.tp(cp, "M132 158C112 146 100 130 96 112C116 116 130 122 142 134L258 134C270 122 284 116 304 112C300 130 288 146 268 158C284 220 298 280 304 326C284 338 268 334 252 326C236 338 218 338 200 328C182 338 164 338 148 326C132 334 116 338 96 326C102 280 116 220 132 158Z"), PLUM, { inside: `<path d="${K.tp(cp, "M262 100L330 100L330 350L262 350C276 280 276 200 262 100Z")}" fill="${PLUM_D}"/>` });
	/* hands and the fan */
	const gA = K.glove(...aL, { r: gl, flip: -1 * flip, hand: p.hL }), gB = K.glove(...aR, { r: gr, flip: flip, hand: p.hR });
	const pc = [aL[0] + 17 * Math.cos(rad(gl)), aL[1] + 17 * Math.sin(rad(gl))], fan = [0, 1, 2, 3].map((i) => { const a = (flip < 0 ? 180 - p.fa : p.fa) + (i - 1.5) * 24 * p.fs, d = 31; return mini(pc[0] + d * Math.cos(rad(a)), pc[1] + d * Math.sin(rad(a)), a + 90, i, { s: 1.12 }); }).join("");
	const zapS = `<g opacity="${n(p.zap)}"><path d="${cardD}" fill="${INK}"/><path d="${W("M200 238L200 280M176 250L224 250M181 264L219 264M187 278L213 278")}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round"/><path d="${W(K.tp((a, b) => [148 + a * 10, 124 + b * 10], SUIT.heart))}" fill="none" stroke="${C.cream}" stroke-width="${OUT}"/></g>`;
	const aLs = armL.to(gl), aRs = armR.to(gr);
	const bodyG = joint(...PIV, body, wear(cape, w2) + layer(aLs, 1 - p.aLf) + layer(aRs, 1 - p.aRf) + layer(faceCard, front) + layer(backCard, 1 - front) + collars + zapS + face + hats + layer(aLs, p.aLf) + layer(aRs, p.aRf) + layer(fan, p.fan) + gA + gB);
	/* cards in the air */
	const to = (pt) => { const w = world(p)(...toRoot(...pt)); return w; }, a0 = to([aR[0], aR[1] - 14]), a1 = to([aL[0], aL[1] - 14]);
	let rif = ""; for (let i = 0; i < 7; i++) { const t = ((i / 7 + p.rifT) % 1 + 1) % 1, x = a0[0] + (a1[0] - a0[0]) * t, y = a0[1] + (a1[1] - a0[1]) * t - 165 * 4 * t * (1 - t); rif += layer(mini(x, y, -50 + 100 * (1 - t) + 40 * Math.sin(i), i, { tw: Math.cos(t * 9 + i), s: 0.95 }), K.clamp(Math.min(t, 1 - t) * 60)); }
	let spr = ""; for (let i = 0; i < 9; i++) { const t = K.clamp(p.sprT * 1.72 - i * 0.085), u = i / 8, x = 34 - 215 * t * (0.75 + 0.25 * Math.sin(Math.PI * u)) + p.x, y = 150 - (130 - 210 * u) * t - 80 * Math.sin(Math.PI * t) + 40 * t * t + ((i * 2) % 3 - 1) * 34 * Math.min(1, t * 2); spr += layer(mini(x, y, -90 + 260 * t * (i % 2 ? 1 : -1) + i * 23, i, { tw: Math.cos(t * 11 + i * 2.1), s: 1.3 }), t > 0 && t < 1 ? K.clamp((1 - t) * 6) : 0); }
	let rain = ""; for (let i = 0; i < 6; i++) { const t = K.clamp(p.rainT * 1.3 - i * 0.05), side = [-1, 1, -0.55, 0.6, -1.35, 1.3][i], x = 200 + p.x + side * (60 + 52 * Math.min(1, t * 1.6)) + 10 * Math.sin(t * 9 + i), y = Math.min(352, 90 - 90 * Math.sin(Math.min(1, t * 2) * Math.PI * 0.5) + 390 * t * t); const land = K.clamp((y - 330) / 22); rain += mini(x, y, (i * 57 + 300 * t) * (1 - land) + 90 * land, i, { tw: Math.cos(t * 10 + i) * (1 - land) + 0.35 * land, s: 1 }); }
	const top = to(warp(205, 70)), cx = 200 + p.x, cy = 360 + p.y, gp = to([pc[0], pc[1] - 44]);
	const fx = layer(rif, p.rif) + layer(spr, p.spray) + layer(rain, p.rain) + K.swoosh(cx + p.bx, cy - 150, { r: 132, ry: 34, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 20 })
		+ K.orbit(top[0], top[1] - 4, { op: p.stars, phase: p.starP, rx: 78 }) + K.zzz(top[0] + 84, top[1] + 8, { op: p.zzz, t: p.zt, color: C.cream }) + K.sparks(cx, cy - 180, { op: p.sparks, phase: p.sparkP, r: 150, ry: 145 })
		+ K.qmark(top[0] + 104, top[1] + 14, { op: p.q, s: 1.8, r: 14, color: C.cream }) + K.glint(gp[0] - 20, gp[1], { t: p.glint, R: 26 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 80, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 200, { r: p.tumble }, legs + shoes + bodyG)) + fx;
}

/* ---------- clips ---------- */
const lean = (p) => p.x + p.bx + p.br * 3 + p.bend;
const spring = {
	hatR: { drive: lean, k: 190, c: 8, gain: 0.9, max: 16 },
	hatY: { drive: (p) => p.y + p.by, k: 240, c: 11, gain: -0.5, max: 9 },
	fs: { drive: (p) => (p.aLx + p.aLy) * 0.01, k: 160, c: 8, gain: 0.5, max: 0.3 },
};
const step = ["hL", "hR", "aLf", "aRf", "outfit"], HP = Math.PI / 2, clips = {};
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];

/* On stage: sways from foot to foot, snaps the fan shut and open, then tips his hat and winks */
clips.idle = mk(2.6, { loop: true }, [
	[0, { bx: 0, br: 4, bend: -13, sy: 1, sx: 1, curl: 9, aLx: 72, aLy: 190 }], [0.6, { bx: -6, br: 1, bend: -13, sy: 1.02, sx: 0.985, curl: 9, aLx: 66, aLy: 182 }], [1.1, { bx: 4, br: 5, bend: -5, sy: 0.99, sx: 1.01, curl: 2, aLx: 76, aLy: 194 }],
	...blink(0.25), [0.62, { fs: 1, fa: -108 }], [0.72, { fs: 0.06, fa: -96 }, "in"], [0.92, { fs: 0.06, fa: -96 }], [1.02, { fs: 1.15, fa: -112 }, "backOut"], [1.2, { fs: 1, fa: -108 }],
	[1.08, { glint: 0 }], [1.18, { glint: 1 }, "out"], [1.34, { glint: 0 }],
	[1.3, pin("aRx", "aRy", "hRr", "aRs", "hatX", "br", "bend", "bx", "lidR", "lidL", "bRy", "bLy", "mo", "ms", "px", "hatY")], [1.42, { aRx: 330, aRy: 190, aRs: 0.9 }],
	[1.56, { aRx: 298, aRy: 116, aRs: 1, hRr: -80, br: 0, bend: -14, bx: -4 }, "out"], [1.52, { hR: H.open }], [1.6, { lidR: 0.14 }], [1.68, { lidR: 1, bLy: -7, mo: 0.3, ms: -1.6, hatX: 4, bRy: -2 }, "out"],
	[1.7, { aRx: 288, aRy: 98, hRr: -80, br: -2, hatY: -7 }], [1.95, { aRx: 288, aRy: 98, hRr: -80, hatY: -7, lidR: 1, br: -2, bend: -14, bx: -4 }], [2.05, { lidR: 0.14, lidL: 0.14, aRx: 300, aRy: 124, hatY: 0, bLy: 0, bRy: -8, hatX: 0 }],
	[2.2, { aRx: 332, aRy: 186, aRs: 0.9 }], [2.3, { hR: H.fist }], [2.5, { aRx: 296, aRy: 256, aRs: -1, hRr: 10, br: 4, bend: -13, bx: 0, mo: 0.2, ms: -1.2 }, "backOut"],
]);

/* Shuffle: leans back, cards leap from hand to hand in a bridge, faster and faster */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.6, t1: 1, amp: 1.8, hz: 15, grow: 1 }, { p: "aLy", t0: 0.45, t1: 1, amp: 4, hz: 7 }, { p: "aRy", t0: 0.45, t1: 1, amp: 4, hz: 7, phase: Math.PI }] }, [
	[0.1, { bx: -8, br: -2, sy: 1.04, sx: 0.97, aRx: 330, aRy: 200, aRs: 0.4 }], [0.16, { hL: H.open, hR: H.open }],
	[0.14, { fan: 1, fs: 1 }], [0.24, { fan: 0, fs: 0.1 }], [0.2, { rif: 0, rifT: 0 }], [0.3, { rif: 1 }],
	[0.42, { bx: 18, br: 9, bend: 12, curl: 14, sy: 0.9, sx: 1.08, aLx: 80, aLy: 216, aLs: -1, hLr: 30, aRx: 334, aRy: 176, aRs: 1, hRr: -40, lidL: 0.4, lidR: 0.4, low: 0.25, bLr: 18, bRr: -16, bLy: 5, bRy: 2, mo: 0.35, mc: 1, px: -0.9 }, "backOut"],
	[0.6, { rifT: 0.9 }, "line"], [1.0, { bx: 23, br: 11, bend: 17, curl: 19, sy: 0.87, sx: 1.1, rifT: 2.6, fs: 0.1 }],
]);

/* the whole card snaps forward and the pack flies out in a rainbow arc; a bow after it */
clips.attack = mk(0.85, { from: endPose({ rest, clips }, "windup") }, [
	[0.05, { rif: 0, aLx: 80, aLy: 252, aRx: 318, aRy: 210, fan: 0 }, "in"], [0.06, { rifT: 0 }, "hold"], [0.07, { hL: H.splay }],
	[0.08, { spray: 0, sprT: 0 }], [0.1, { spray: 1 }, "hold"],
	[0.13, { bx: -20, br: -9, bend: -26, curl: -8, sy: 1.08, sx: 0.94, aLx: 50, aLy: 178, aLs: -0.3, hLr: 0, aRx: 344, aRy: 150, aRs: 0.6, hRr: 0, lidL: 0, lidR: 0, low: 0, mo: 0.9, mw: 46, bLy: -6, bRy: -12, bLr: 0, bRr: 4 }, "line"],
	[0.3, { aLx: 46, aLy: 140, bx: -24, br: -11, bend: -20 }, "out"], [0.66, { sprT: 1 }, "line"], [0.68, { spray: 0 }, "hold"], [0.7, { sprT: 0 }, "hold"],
	[0.4, { aLx: 50, aLy: 150, bx: -18, br: -7, sy: 1, sx: 1, curl: 9, bend: -16, mo: 0.6, aLs: -0.6 }], [0.5, pin("fs", "fan", "fa")], [0.58, { hL: H.fist, hR: H.fist, fan: 1, fs: 0.1 }],
	[0.7, { aLx: 74, aLy: 196, aLs: -1, hLr: 6, fs: 1.15, aRx: 296, aRy: 256, aRs: -1, hRr: 10, bx: 3, br: 5, bend: -7, lidL: 0.14, lidR: 0.14, mo: 0.2, bLy: 0, bRy: -8, bLr: 6 }, "backOut"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 12, br: 7, bend: 26, curl: -14, sx: 1.08, sy: 0.92, lidL: 1, lidR: 1, low: 0.3, mo: 0.5, mc: -0.6, mw: 34, ms: 0, bLr: -14, bRr: 16, aLx: 82, aLy: 166, aRx: 330, aRy: 176, aRs: 0.5, hR: H.splay, fs: 1.6 }, "out"],
	[0.17, { bx: 22, br: 14, bend: 30, curl: 16, sx: 0.95, sy: 1.05, fLy: 350, fLx: 168, fLr: 18, aLx: 70, aLy: 140, aRx: 344, aRy: 150 }],
	[0.32, { bx: -5, br: 0, bend: -20, curl: 0, sx: 1.02, sy: 0.98, fLy: 360, fLx: 160, fLr: 0, lidL: 0.3, lidR: 0.3, low: 0.1, mo: 0.1, mc: -0.3, aLx: 70, aLy: 196, fs: 0.8 }], [0.4, { hR: H.fist }],
	[0.47, { bx: 0, br: 4, bend: -7, sx: 1, sy: 1, aRx: 296, aRy: 256, aRs: -1, fs: 1 }],
]);

/* a card flips better than anyone: face, back, face, back, and then he cannot stand up */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, pr: 0.34, mo: 0.6, mw: 26, mc: 0, ms: 0, bLy: -8, bRy: -12, aLx: 92, aLy: 236, aLs: 1, aRx: 310, aRy: 236, hR: H.splay }],
	[0.12, pin("fLx", "fRx")], [0.1, { tw: 1, y: 0, sw: 0, swA: 180 }], [0.22, { tw: -1 }], [0.34, { tw: 1 }], [0.46, { tw: -1 }], [0.58, { tw: 1 }], [0.72, { tw: -1 }], [0.9, { tw: 1 }, "out"], [0.2, { sw: 0.8 }], [0.7, { sw: 0.8 }], [0.82, { sw: 0, swA: 1000 }, "line"], [0.84, { swA: 0 }, "hold"],
	[0.3, { y: -20, aLx: 66, aLy: 200, aLs: -0.5, aRx: 334, aRy: 200, aRs: 0.5, fLx: 180, fRx: 220, br: 0, bend: 0, bx: 0 }, "out"], [0.7, { y: -20, fLx: 180, fRx: 220, ...pin("aLx", "aLy", "aRx", "aRy", "br", "bend", "bx") }],
	[0.88, { y: 0, fLx: 150, fRx: 250 }, "in"], [0.95, { sy: 0.9, sx: 1.08, curl: 16 }, "out"],
	[0.62, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.3, mw: 34, mc: -0.2, bLr: -14, bRr: 16 }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.06, { sy: 1.02, sx: 0.98, bx: -14, br: -10, bend: -28, curl: 4, aLx: 66, aLy: 226, aLs: -0.6, aRx: 340, aRy: 150, aRs: 0.8, ms: 1 }], [1.22, { bx: 13, br: 11, bend: 24, aLx: 66, aLy: 152, aRx: 334, aRy: 222, aRs: 0.5, ms: -1, sy: 1, sx: 1 }],
	[1.36, { bx: -4, br: 1, bend: -14, aLx: 72, aLy: 190, aLs: -1, mo: 0.2 }],
	/* every step is a real step: the foot comes up, moves and is put down */
	[0.96, { fLx: 150, fLy: 360 }], [1.01, { fLy: 346 }, "out"], [1.06, { fLx: 132, fLy: 360 }, "in"], [1.1, { fRx: 250, fRy: 360 }], [1.15, { fRy: 346 }, "out"], [1.2, { fRx: 266, fRy: 360 }, "in"],
	[1.24, { fLx: 132, fLy: 360 }], [1.29, { fLy: 348 }, "out"], [1.34, { fLx: 160, fLy: 360 }, "in"], [1.36, { fRx: 266, fRy: 360 }], [1.41, { fRy: 348 }, "out"], [1.46, { fRx: 240, fRy: 360 }, "in"],
	[1.4, { hR: H.fist }], [1.36, pin("lidL", "lidR", "pr")], [1.42, { lidL: 1, lidR: 1, pr: 0.54 }],
]);

clips.hitBlink = mk(1.5, {}, [
	[0.25, { lidL: 0.55, lidR: 0.62, bLr: -10, bRr: 12, bLy: 2, bRy: 0, px: -0.1, py: 0.3, sy: 0.98, sx: 1.02, aLx: 80, aLy: 226, fa: -140, fs: 0.7, mc: 0.1, ms: 0, mo: 0 }],
	[0.45, { mo: 1, mw: 28, mc: 0, lidL: 0.95, lidR: 0.95, bend: 20, curl: 12, br: 6, sy: 1.04, sx: 0.98, bx: 2 }], [0.68, { mo: 1, bend: 20, curl: 12, br: 6 }],
	[0.9, { mo: 0, mw: 30, mc: 0.2, lidL: 1, lidR: 1, br: -8, bend: -34, curl: 0, bx: -6, sy: 0.95, sx: 1.03, aLx: 92, aLy: 268, aLs: 1, aRx: 304, aRy: 276, hR: H.open, hRr: 0, fa: -190, fs: 0.3 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.06, { br: -13, bend: -48, bx: -9, y: 0, ...pin("pr", "hLr", "hRr", "lidL", "lidR", "bLy", "bRy", "mo", "mw", "mc", "aLx", "aLy", "aRx", "aRy", "aLs", "aRs", "sy", "sx", "px", "py", "fa", "fs", "curl") }, "in"],
	[1.13, { br: 7, bend: 16, bx: 4, y: -14, sy: 1.09, sx: 0.93, curl: -8, lidL: 0, lidR: 0, pr: 0.3, bLy: -9, bRy: -13, mo: 0.6, mw: 30, mc: -0.1, aLx: 62, aLy: 150, aLs: -1, aRx: 338, aRy: 150, aRs: 1, hR: H.splay, px: -0.2, py: 0, fa: -108, fs: 1.7 }, "out"],
	[1.23, { y: 0, sy: 0.94, sx: 1.05 }, "in"], [1.34, { sy: 1, sx: 1, bend: -13, br: 4, bx: 0, lidL: 0.14, lidR: 0.14, pr: 0.54, mo: 0.2, mc: 0.7, mw: 42, fs: 1, aLx: 72, aLy: 190 }], [1.4, { hR: H.fist }],
]);

/* shuffled himself: eyes and mouth trade places */
clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.88, t1: 0.98, amp: 4, hz: 12 }] }, [
	[0.1, { sy: 0.95, sx: 1.05, curl: 12, lidL: 0.95, lidR: 0.95, low: 0.3, mw: 30, mc: 0, ms: 0, mo: 0, eLy: 6, eRy: 6, my: -8 }],
	[0.2, { eLy: 42, eRy: 42, my: -78, sy: 1.04, sx: 0.97, curl: -4, lidL: 0, lidR: 0, low: 0, mw: 38, mc: 0.6, blush: 0 }, "backOut"],
	[0.28, { q: 0, sy: 1, sx: 1, curl: 9, ...pin("pr", "py", "px", "bLy", "bRy", "mo") }], [0.36, { q: 1, pr: 0.38, py: -0.9, px: 0, bLy: 0, bRy: -3, bLr: -12, bRr: 14, mo: 0.6, mc: -0.1 }, "backOut"],
	[0.3, pin("aRx", "aRy", "hRr", "aRs")], [0.4, { aRx: 336, aRy: 210, aRs: 0.4 }], [0.44, { hR: H.open }], [0.54, { aRx: 336, aRy: 168, aRs: 1, hRr: 30, aLx: 60, aLy: 178 }, "backOut"], [0.74, { aRx: 330, aRy: 150, aLx: 76, aLy: 168 }], [0.88, { aRx: 338, aRy: 166, aRs: 1, aLx: 66, aLy: 176 }],
	[0.36, pin("bx", "br", "bend")], [0.54, { bx: -9, br: -5, bend: -26, px: -0.8 }], [0.48, { px: -0.8 }], [0.62, { px: -0.8 }], [0.68, { px: 0.8 }], [0.76, { bx: 9, br: 10, bend: 12 }], [0.82, { px: 0.8 }], [0.9, { px: 0, bx: 0, br: 3, bend: -10 }],
	[0.88, pin("lidL", "lidR", "low", "sy", "sx", "mw", "mo", "curl", "blush")], [0.96, { sy: 0.94, sx: 1.06, curl: 14, lidL: 1, lidR: 1, low: 0.4, eLy: 42, eRy: 42, my: -78, q: 1, mo: 0.2, mw: 28 }],
	[1.06, { eLy: 0, eRy: 0, my: 0, sy: 1.05, sx: 0.96, curl: -2, q: 0, blush: 1 }, "backOut"], [1.14, { lidL: 0, lidR: 0, low: 0, py: 0, pr: 0.54, sy: 1, sx: 1, mo: 0, mw: 40, mc: 0.2, bLy: -5, bRy: -9 }],
	...blink(1.24, 0, 0.14), [1.2, { aRx: 334, aRy: 190, aRs: 0.6 }], [1.28, { hR: H.fist }],
]);

/* too much limelight, even for him: hides behind his own fan, then peeps over it */
const HIDE = { aLx: 206, aLy: 214, aLs: 1, hLr: -62, fa: -96, fs: 2 };
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.95, amp: 1.3, hz: 11 }] }, [
	[0.04, { aLf: 1 }], [0.06, { aLx: 112, aLy: 292, aLs: 0.7 }], [0.15, { ...HIDE, lidL: 1, lidR: 1, low: 0.4, br: 8, bx: 10, bend: 14, sy: 0.96, sx: 1.04, mo: 0.4, mc: -0.6, mw: 30, ms: 0, bLy: -4, bRy: -8, bLr: -12, bRr: 14, aRx: 336, aRy: 184, aRs: 0.9, hRr: 0 }, "backOut"], [0.06, { hR: H.splay }],
	[0.6, { ...HIDE, lidL: 1, lidR: 1, low: 0.4, bend: 14, br: 8, bx: 10, pr: 0.54 }], [0.7, { aLy: 246, lidL: 0.1, lidR: 1, low: 0.1, pr: 0.3, bLy: -10, px: -0.8, br: 5 }, "backOut"], [0.92, { aLy: 246, lidL: 0.1, pr: 0.3 }],
	[1.0, { ...HIDE, lidL: 1, lidR: 1, low: 0.4, br: 9, bx: 12, bend: 18 }, "in"], [1.12, { ...HIDE, lidL: 1, lidR: 1, br: 9, bend: 18, bx: 12, ...pin("aRx", "aRy", "aRs", "mo", "mc") }],
	[1.29, { aLf: 0, hR: H.fist }], [1.2, { aLx: 140, aLy: 294, aLs: 1 }, "in"], [1.29, { aLx: 60, aLy: 270, aLs: 0 }, "out"], [1.42, { aLx: 72, aLy: 190, aLs: -1 }, "backOut"], [1.28, { fa: -108, fs: 1, br: 2, bx: 0, bend: -13, lidL: 0.5, lidR: 0.5, low: 0.1, mo: 0, mc: 0.2, sy: 1, sx: 1 }], [1.38, { lidL: 1, lidR: 1 }], [1.45, { lidL: 0.14, lidR: 0.14, low: 0 }],
]);

clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.8, amp: 6, hz: 15, phase: HP }, { p: "bend", t0: 0.06, t1: 0.8, amp: 16, hz: 7.5 }, { p: "x", t0: 0.96, t1: 1.1, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.06, { y: -9, sy: 1.06, sx: 0.96, bend: 0, br: 0, aLx: 62, aLy: 150, aRx: 338, aRy: 150, aRs: 1, hR: H.splay, hRr: 0, fs: 1.8, fLx: 146, fRx: 254, lidL: 0, lidR: 0, pr: 0.3, px: 0, mo: 0.8, mc: -0.1, mw: 46, ms: 0, bLy: -9, bRy: -12, sparks: 1, sparkP: 0 }, "out"],
	...flashes("zap", [[0.08, 0.34], [0.5, 0.72]]),
	[0.4, { aLx: 66, aLy: 206, aRx: 336, aRy: 120, sparkP: 120 }, "out"], [0.6, { aLx: 62, aLy: 136, aRx: 338, aRy: 200, sparkP: 240 }, "out"], [0.76, { sparks: 1, sparkP: 330, y: -9, ...pin("sy", "sx", "bend", "br", "fLx", "fRx", "lidL", "lidR", "pr", "mo", "mc", "mw", "bLy", "bRy", "fs", "aLx", "aLy", "aRx", "aRy") }],
	[0.88, { sparks: 0, y: 0, sy: 0.92, sx: 1.05, curl: 20, bend: -34, br: -4, aLx: 84, aLy: 256, aLs: 1, aRx: 312, aRy: 262, aRs: -1, hR: H.open, fs: 0.3, fa: -170, lidL: 0.6, lidR: 0.66, pr: 0.5, mo: 0.2, mw: 24, mc: -0.4, bLy: 1, bRy: -2, bLr: -14, bRr: 16, fLx: 160, fRx: 240 }, "in"], [0.9, { sparkP: 0 }, "hold"],
	[1.1, { sy: 0.94, sx: 1.04, curl: 18, bend: -30, br: -3, aLx: 84, aLy: 254, aLs: 1, aRx: 312, aRy: 260, fa: -165, fs: 0.3, lidL: 0.6, lidR: 0.66, mo: 0.1, mc: -0.3 }], [1.22, { hR: H.fist }],
]);

/* the last trick goes wrong: the pack bursts, he flips over and over, sits down hard with his hat askew, and still offers you a card */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 14, br: 9, bend: 30, curl: -14, sx: 1.08, sy: 0.92, lidL: 1, lidR: 1, low: 0.3, mo: 0.6, mc: -0.6, mw: 34, ms: 0, aLx: 80, aLy: 160, aRx: 334, aRy: 170, aRs: 0.8, hR: H.splay, hRr: 0, y: 0, x: 0, fan: 1, rain: 0, rainT: 0, tw: 1 }, "out"], [0.1, { hL: H.splay }],
	[0.11, { fan: 0 }], [0.14, { rain: 1 }], [1.0, { rainT: 1 }, "line"],
	[0.32, { y: -78, x: 12, bend: 0, curl: 9, sx: 0.95, sy: 1.06, br: 4, aLx: 62, aLy: 150, aRx: 338, aRy: 150, lidL: 0, lidR: 0, low: 0, pr: 0.3, mo: 1, mw: 34, mc: 0, bLy: -9, bRy: -13, fLx: 146, fLy: 350, fRx: 254, fRy: 350, fLr: 20, fRr: -20 }, "out"],
	[0.22, { tw: -1 }], [0.32, { tw: 1 }], [0.42, { tw: -1 }], [0.52, { tw: 1 }, "out"],
	[0.54, { y: 0, x: 20, by: 0, fLy: 352, fRy: 352 }, "in"],
	[0.62, { by: 42, sy: 0.8, sx: 1.12, curl: 24, bend: 8, fLx: 126, fRx: 280, fLy: 349, fRy: 349, fLr: 46, fRr: -46, aLx: 88, aLy: 262, aLs: 1, aRx: 316, aRy: 248, aRs: -1, hL: H.open, hR: H.open, lidL: 1, lidR: 1, low: 0.3, mo: 0.4, mc: -0.5, hatY: 0, hatR: 0, hatX: 0 }, "out"],
	[0.74, { by: 32, sy: 1.02, sx: 0.98, curl: 0, y: -8, hatY: -26 }, "out"], [0.86, { by: 42, y: 0, sy: 0.92, sx: 1.05, curl: 12, hatY: 4, hatX: -22, hatR: -30 }, "in"],
	[0.96, { sy: 0.97, sx: 1.02, bend: 12, br: 9, lidL: 0, lidR: 0, low: 0, mo: 0.25, mc: 0.3, mw: 34, ms: 1, bLr: -14, bRr: 16, bLy: -4, bRy: -8 }],
	[0.88, pin("lidL", "lidR")], [0.86, { stars: 0 }], [0.78, { dizzy: 0 }], [0.8, { dizzy: 1 }, "hold"], [0.96, { stars: 1 }], [0.6, { spin: 0, starP: 0 }], [1.32, { spin: -900, starP: 400 }, "out"], [1.22, { dizzy: 1, stars: 1, ...pin("px", "py", "pr") }], [1.34, { dizzy: 0, stars: 0, lidL: 0.2, lidR: 0.2, px: -0.7, py: 0, pr: 0.54 }],
	[1.3, { ...pin("aLx", "aLy", "aLs", "hLr", "fan", "bend", "br", "mo", "mc", "mw", "ms", "bLr", "bRr", "fs", "fa"), fs: 0.1 }], [1.4, { hL: H.fist, fan: 1 }], [1.56, { aLx: 70, aLy: 196, aLs: -1, hLr: 6, fan: 1, fs: 1, fa: -108, bend: -8, br: 5, mo: 0.2, mc: 1, mw: 46, ms: -1.2, bLr: -8, bRr: 6, bLy: -4, bRy: -10 }, "backOut"], [1.8, { glint: 0 }],
]);

const crouch = { sy: 0.88, sx: 1.09, curl: 16, bend: -4, br: 2, y: 0, tw: 1, aLx: 84, aLy: 240, aLs: 1, aRx: 316, aRy: 240, aRs: -1, hR: H.open, hRr: 0, hLr: 0, fs: 0.5, fa: -120, mo: 0.5, mc: 1, mw: 50, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -4, bRy: -8, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0 };
/* jumps, flips once in the air like a tossed card, lands with the fan wide open */
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch], [0.11, { sy: 1.12, sx: 0.92, curl: -10, y: -14, tw: 1, aLx: 64, aLy: 170, aRx: 336, aRy: 170, aLs: -0.4, aRs: 0.4 }, "in"],
	[0.22, { tw: -1 }], [0.36, { tw: 1 }, "out"], [0.34, { y: -72, sy: 1.02, sx: 0.99, curl: 6, bend: -14, aLx: 66, aLy: 126, aLs: -0.8, aRx: 336, aRy: 122, aRs: 0.8, fs: 1.6, fa: -104, low: 0.5, lidL: 0.5, lidR: 0.5, mo: 0.95, mw: 46, fLx: 146, fLy: 348, fRx: 256, fRy: 344, fLr: 24, fRr: -28 }, "out"],
	[0.57, { y: 0, sy: 1.05, sx: 0.96, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0 }, "in"], [0.65, { sy: 0.86, sx: 1.1, curl: 20, aLx: 62, aLy: 150, aRx: 340, aRy: 146 }, "out"],
	[0.8, { sy: 1.03, sx: 0.98, curl: 2, bend: -16, br: -2, low: 0.2, lidL: 0, lidR: 0, aLx: 62, aLy: 146, aRx: 338, aRy: 150, fs: 1.4, mo: 0.6 }], [0.95, { bend: 4, br: 6, aLy: 164, aRy: 136, aLs: -0.8, aRs: 0.8 }], [1.2, crouch],
]);

/* patter: the fan does the pointing, the card sways with every phrase */
clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.1, mw: 46, bx: 0, br: 4, bend: -13, curl: 9, aLx: 72, aLy: 190, fa: -108, bRy: -8, bLy: 0 }],
	[0.06, { mo: 0.7, mw: 38 }], [0.14, { mo: 0.15, mw: 46 }], [0.22, { mo: 0.8, mw: 36 }], [0.32, { mo: 0.1, mw: 46 }], [0.42, { mo: 0.6, mw: 40 }], [0.5, { mo: 0.2 }], [0.6, { mo: 0.75, mw: 36 }], [0.7, { mo: 0.15, mw: 46 }], [0.8, { mo: 0.6, mw: 38 }], [0.92, { mo: 0.1, mw: 46 }],
	[0.22, { aLx: 60, aLy: 172, fa: -130, bend: -20, br: 0, bx: -5, curl: 10, bLy: -6 }, "backOut"], [0.46, { aLx: 80, aLy: 200, fa: -98, bend: 0, br: 7, bx: 4, curl: 2, bLy: 0 }, "backOut"], [0.72, { aLx: 64, aLy: 176, fa: -122, bend: -17, br: 1, bx: -3, bRy: -14 }, "backOut"], ...blink(0.52),
]);

export default { id: "ace", name: "Ace", color: "#b8325f", view: [400, 400], rest, draw, clips, joints };
