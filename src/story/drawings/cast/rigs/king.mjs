/* The King of Crowns, the final boss. A living crown (symbol 42) with a grand moustache (symbol 52) and a cape.
   He took the symbols because nobody asked him to play: pompous and a bit vain on top, lonely underneath. He calls two powers at once.
   One idea: a broad round crown that really turns (six points on a ring, the back ones show through the gaps), all pomp above tiny legs.
   Loose parts: cape, the two halves of the moustache, the balls on the points, the soft tips of the points, the jewel's glint.
   Extra clips: windupTwo, attackTwo, rage, sulk, offered. badgeSpots(p) gives the place for a power badge at each hand. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const GO = C.orange, GO_L = "#ffc83d", GO_D = "#e39200", GO_B = "#cf8500", YE = C.yellow, YE_D = "#e9bb14", YE_B = "#d9a300", LID = "#e89200";
const CAPE = "#9a78ee", CAPE_D = "#7f5be0", CAPE_DD = "#6a47cc", FUR = C.cream, FUR_D = "#dedacb", JEW = C.pink, JEW_D = "#ff8fc4", TASH_L = "#3a4d78";
const H = K.HAND, PIV = [200, 360], CX = 200, RB = 106, YB = 268, YV = 126, YP = 60, GS = 1.08;
const rad = (d) => d * Math.PI / 180, P = (x, y) => `${n(x)} ${n(y)}`;

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0,
	bx: 0, by: 0, br: 3, sx: 1, sy: 1, bend: -7, turn: -14, droop: 0,     // body over the feet; bend curves the crown; turn = round its upright axis (360 = once round)
	aLx: 60, aLy: 240, aLs: -1, aLf: 0, hL: H.point, hLr: 104.3,   // near hand: one finger curling the moustache
	aRx: 368, aRy: 206, aRs: -1, aRf: 0, hR: H.flat, hRr: -84.9,   // far hand: palm out, waiting for tribute
	fLx: 156, fLy: 360, fLr: 0, fRx: 254, fRy: 360, fRr: 0, kL: 1, kR: -1, fF: 0,
	faceY: 0, eLy: 0, eRy: 0, lidL: 0.3, lidR: 0.3, low: 0, px: -0.5, py: 0.2, cross: 0, pr: 0.52,
	bLy: 0, bLr: 9, bRy: -8, bRr: 4, mw: 30, mo: 0, mc: 0.7, ms: -0.8, teeth: 0, my: 0, blush: 0,
	mst: 0, mL: 0, mR: 0, mty: 0,                                           // moustache: lift of both halves (deg, + is perky), loose swing of each half, hop
	sway: 0, ballS: 0, ballY: 0, rattle: 0, ratP: 0,                        // soft tips, balls lagging, balls rattling
	capeSp: 0, capeSw: 0, capeLift: 0,
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	hot: 0, steam: 0, steamT: 0, veil: 0, tear: 0, tearT: 0, gleam: 0, chL: 0, chR: 0, chP: 0, flag: 0, flagW: 0, sw: 0, swA: 200, swB: 199,
	outfit: 0,                                                              // 0 the King, 1 pyjamas, 2 knight
};

/* outfits: cape colours (day cape, blanket, knight's cloak), sleeves, shoes, belt */
const PJ = "#9fd0f2", PJ_D = "#78b4e0", ST = "#d5dcec", ST_D = "#a9b5d2";
const CAPES = [[CAPE, CAPE_D, CAPE_DD], [C.pink, "#ff9ccb", "#ee7fb4"], [C.blue, "#1f5fe0", "#164bb8"]], SLEEVE = [GO, PJ, ST_D], BELT = [[YE, YE_D], [K.WHITE, "#d6e4f2"], [ST, ST_D]];
const FEET = [{}, { color: "#ff9ccb", dark: "#ee7fb4", sole: C.cream }, { color: ST, dark: ST_D, sole: "#6d7aa0" }];
const tri = (u) => 1 - 2 * Math.abs(u - Math.round(u));
const NT = 4, STEP = 360 / NT, HW = STEP / 2; // four points on the ring: at rest one is in front, two stand on the edges, the back one shows in the gap
const Rat = (y) => RB + (YB - y) / (YB - YV) * 17;
/** Where both hands end up on screen and which way the fingers point (after every joint). */
function hands(p) {
	const wx = (y) => p.bend * Math.pow(K.clamp((YB - y) / (YB - YP), 0, 1.3), 1.5);
	const shL = [CX - 96 + wx(204), 204], shR = [CX + 96 + wx(202), 202];
	const armL = K.limb(shL[0], shL[1], p.aLx, p.aLy, { len: 96, side: p.aLs, width: 13, color: SLEEVE[worn(p.outfit).indexOf(1)] }), armR = K.limb(shR[0], shR[1], p.aRx, p.aRy, { len: 96, side: p.aRs, width: 13, color: SLEEVE[worn(p.outfit).indexOf(1)] });
	const a = K.through(...PIV, { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }), b = K.through(200, 200, { r: p.tumble }), c = K.through(...PIV, { x: p.x, y: p.y, r: p.r });
	const out = (x, y) => c(...b(...a(x, y))), turn = p.br + p.tumble + p.r;
	return { wx, armL, armR, out, rL: armL.angle + p.hLr, rR: armR.angle + p.hRr, turn, toBody: a };
}
/** Centres for a power badge (about 60 wide) hovering over each open hand: [left on screen, right on screen], each { x, y, on }.
    on (0..1) says how far the King has called a power into that hand: windup uses the right one only, windupTwo both. */
export function badgeSpots(p) {
	const h = hands(p), spot = (x, y, r, on) => { const a = rad(r), q = h.out(x + 70 * Math.cos(a), y + 70 * Math.sin(a)); return { x: n(q[0]), y: n(q[1]), on: n(K.clamp(on)) }; };
	return [spot(p.aLx, p.aLy, h.rL, p.chL), spot(p.aRx, p.aRy, h.rR, p.chR)];
}

function draw(p) {
	const [own, w1, w2] = worn(p.outfit), fit = w1 ? 1 : w2 ? 2 : 0, [CAPE, CAPE_D, CAPE_DD] = CAPES[fit], [BE, BE_D] = BELT[fit], LIMB = SLEEVE[fit];
	const hd = hands(p), { wx, armL, armR } = hd;
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = hd.toBody;
	const lon = (deg, y) => { const a = rad(deg + p.turn), c = Math.cos(a); return { x: CX + Rat(y) * Math.sin(a) + wx(y), c, k: Math.max(0.05, c), op: K.clamp(c * 6) }; };
	/* ----- cape: behind everything, hangs from the back of the crown ----- */
	const sp = p.capeSp, cw = p.capeSw, cl = p.capeLift;
	const fl = (x, y, ins) => { const q = toRoot(x, y), ex = (q[1] + p.y - 357 + ins * 0.9) * (1 - K.clamp(Math.abs(p.tumble) / 30)); return ex > 0 ? [x, y - ex / p.sy] : [x, y]; };
	const capeD = (ins) => {
		const tL = [CX - 92, 150], tR = [CX + 92, 148], hL = fl(46 - 46 * sp + cw + ins * 1.1, 344 - 92 * sp - cl - ins, ins), hR = fl(356 + 46 * sp + cw - ins * 1.1, 341 - 84 * sp - cl - ins * 0.9, ins);
		const hy = 349 - 42 * sp - cl - ins, m = (t, dy) => fl(hL[0] + (hR[0] - hL[0]) * t + cw * 0.25 * Math.sin(t * Math.PI), hy + dy - ins * 0.1, ins);
		const up = (t) => -(hy - (hL[1] + hR[1]) / 2) * Math.pow(Math.abs(1 - 2 * t), 2.2), sc = 1 - 0.7 * K.clamp(sp);
		const a = m(0.2, 3 + up(0.2)), b = m(0.4, -4 + up(0.4)), c = m(0.6, 2 + up(0.6)), d = m(0.8, -5 + up(0.8));
		return `M${P(...tL)}C${P(tL[0] - 22 - 24 * sp + ins, 188)} ${P(hL[0] + 24 + 22 * sp + cw * 0.3, hL[1] - 52 + 36 * sp)} ${P(...hL)}`
			+ `Q${P((hL[0] + a[0]) / 2, (hL[1] + a[1]) / 2 + (8 + (a[1] - hL[1]) / 2) * sc)} ${P(...a)}Q${P((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 10 * sc)} ${P(...b)}Q${P((b[0] + c[0]) / 2, Math.max(b[1], c[1]) + 9 * sc)} ${P(...c)}Q${P((c[0] + d[0]) / 2, Math.max(c[1], d[1]) + 10 * sc)} ${P(...d)}Q${P((d[0] + hR[0]) / 2, (hR[1] + d[1]) / 2 + (8 + (d[1] - hR[1]) / 2) * sc)} ${P(...hR)}`
			+ `C${P(hR[0] - 24 - 22 * sp + cw * 0.3, hR[1] - 52 + 36 * sp)} ${P(tR[0] + 22 + 24 * sp - ins, 186)} ${P(...tR)}Z`;
	};
	let flecks = ""; for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x0 = 46 - 46 * sp + cw, x1 = 356 + 46 * sp + cw, x = x0 + (x1 - x0) * t + 9 * (0.5 - t), y0 = 343 - 42 * sp - cl - 46 * sp * Math.pow(Math.abs(1 - 2 * t), 2) + (i % 2 ? 2 : -2), y = fl(x, y0 + 6, 0)[1] - 6; flecks += `M${P(x, y)}L${P(x + (i % 2 ? 2 : -2), y - 5.5)}`; }
	const cape = shape(capeD(0), FUR, { inside: shape(capeD(13), CAPE, { line: 0, inside: `<path d="M${P(CX + 20, 120)}L${P(CX + 62 + cw, 380)}L${P(520, 380)}L${P(520, 120)}Z" fill="${CAPE_D}"/><path d="M${P(CX - 70, 250)}Q${P(CX - 96 + cw * 0.3, 300)} ${P(CX - 104 - 30 * sp + cw * 0.6, 322 - 42 * sp - cl)}M${P(CX + 84, 250)}Q${P(CX + 112 + cw * 0.3, 296)} ${P(CX + 120 + 30 * sp + cw * 0.6, 318 - 42 * sp - cl)}" fill="none" stroke="${CAPE_DD}" stroke-width="${IN}" stroke-linecap="round"/>` }) + `<path d="${flecks}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round"/>` });
	/* ----- the crown: a ring of six points. Front wall and back wall are one zigzag each, found from the turn ----- */
	const peakY = YP + p.droop * 15;
	const vert = (phi, h) => { const y = YV - h * (YV - peakY), s = Math.sin(rad(phi)); return [CX + Rat(y) * s + wx(y) + p.sway * h + p.droop * h * 13 * s, y]; };
	const wall = (front) => {
		const ph = front ? p.turn : -p.turn, hh = (phi) => K.clamp(tri(((front ? phi : 180 - phi) - p.turn) / STEP));
		let f0 = ph - HW * Math.floor((ph + 90) / HW); if (f0 <= -90 + 1e-6) f0 += HW;
		const list = [-90]; for (let k = 0; k < 180 / HW; k++) list.push(Math.min(90, f0 + HW * k)); list.push(90);
		const pts = list.map((phi) => vert(phi, hh(phi))), a = pts[0], b = pts[pts.length - 1], mid = pts.slice(1, -1);
		if (front) bones = pts.map((q, i) => (i ? "L" : "M") + P(CX + wx(q[1]) + (q[0] - CX - wx(q[1])) * 0.7, YP + (q[1] - YP) * 0.72 + 10)).join("");
		return `M${P(CX - RB, YB + 12)}Q${P((CX - RB + a[0]) / 2 - 9, (YB + 12 + a[1]) / 2 + 14)} ${P(...a)}` + mid.map((q) => `L${P(...q)}`).join("") + `L${P(...b)}Q${P((CX + RB + b[0]) / 2 + 9, (YB + 12 + b[1]) / 2 + 14)} ${P(CX + RB, YB + 12)}Z`;
	};
	let bones = ""; const frontD = wall(true), backD = wall(false);
	let ballsB = "", ballsF = "";
	for (let i = 0; i < NT; i++) {
		const a = i * STEP + p.turn, c = Math.cos(rad(a)), s = Math.sin(rad(a)), v = vert(Math.asin(s) * 180 / Math.PI, 1);
		const jx = p.rattle * 4 * Math.sin(p.ratP + i * 2.1), jy = -p.rattle * 7 * Math.abs(Math.sin(p.ratP * 1.3 + i * 1.7));
		const r = 14.5 + 1.5 * c, bx = v[0] + K.clamp(p.ballS * (0.8 + 0.2 * Math.sin(i * 2.4)) + jx + p.droop * 5 * s, -6, 6), by = v[1] - 11 + Math.max(14 - r, p.ballY * (0.8 + 0.2 * Math.cos(i * 1.9)) + jy + p.droop * 8) / Math.max(1, p.sy);
		const d = K.ell(bx, by, r, r), front = c > 0 ? 1 : 0;
		const shown = w2 ? K.clamp((Math.abs(s) - 0.78) * 12) : 1;   // the helmet hides the middle balls
		ballsB += `<g opacity="${n((1 - front) * shown)}">` + shape(d, YE_B, { inside: `<path d="${K.ell(bx + 7, by + 7, r, r)}" fill="#c08f00"/>` }) + `<path d="${d}" fill="${INK}" stroke="${C.cream}" stroke-width="${IN}" opacity="${n(p.zap)}"/></g>`;
		ballsF += `<g opacity="${n(front * shown)}">` + shape(d, YE, { inside: `<path d="${K.ell(bx + 8, by + 8, r, r)}" fill="${YE_D}"/><path d="${K.ell(bx - r * 0.38, by - r * 0.4, r * 0.24, r * 0.2, -35)}" fill="${K.WHITE}"/>` }) + `<path d="${d}" fill="${INK}" stroke="${C.cream}" stroke-width="${IN}" opacity="${n(p.zap)}"/></g>`;
	}
	const backWall = shape(backD, GO_B, { inside: `<path d="M${P(CX + 30, 0)}L${P(CX + 60, 300)}L${P(480, 300)}L${P(480, 0)}Z" fill="#b97400"/>` });
	const wallIn = `<path d="M${P(CX + 62 + wx(40), 20)}C${P(CX + 92 + wx(120), 110)} ${P(CX + 86, 210)} ${P(CX + 56, 300)}L${P(480, 300)}L${P(480, 20)}Z" fill="${GO_D}"/>`
		+ `<path d="M${P(CX - 106 + wx(142), 142)}C${P(CX - 103, 172)} ${P(CX - 99, 200)} ${P(CX - 95, 226)}" fill="none" stroke="${GO_L}" stroke-width="7" stroke-linecap="round"/><path d="M${P(CX - 93, 241)}L${P(CX - 92.5, 245)}" fill="none" stroke="${GO_L}" stroke-width="7" stroke-linecap="round"/>`
		+ `<path d="${frontD}" fill="#cf2230" opacity="${n(p.hot * 0.82)}"/>`;
	const frontWall = shape(frontD, GO, { inside: wallIn });
	/* band with jewels all the way round */
	const bandD = `M${P(CX - 104, 264)}L${P(CX + 104, 264)}C${P(CX + 118, 264)} ${P(CX + 118, 302)} ${P(CX + 104, 302)}L${P(CX - 104, 302)}C${P(CX - 118, 302)} ${P(CX - 118, 264)} ${P(CX - 104, 264)}Z`;
	let jewels = "";
	for (let i = 0; i < 8; i++) { const big = i === 0, a = rad(i * 45 + p.turn), c = Math.cos(a), k = Math.max(0.05, c), x = CX + 108 * Math.sin(a), r = big ? 11.5 : 6.5; jewels += `<g opacity="${n(K.clamp(c * 5 - 1.7))}"><path d="${K.ell(x, 283, r * k, r)}" fill="${JEW}" stroke="${INK}" stroke-width="${IN}"/><path d="${K.ell(x + r * 0.3 * k, 283 + r * 0.3, r * 0.5 * k, r * 0.5)}" fill="${JEW_D}"/><path d="${K.ell(x - r * 0.3 * k, 283 - r * 0.32, r * 0.22 * k, r * 0.2)}" fill="${K.WHITE}" opacity="${big ? 1 : 0}"/></g>`; }
	const band = shape(bandD, BE, { inside: `<path d="M${P(CX + 70, 250)}L${P(CX + 52, 310)}L${P(330, 310)}L${P(330, 250)}Z" fill="${BE_D}"/><path d="M${P(CX - 100, 271.5)}L${P(CX - 40, 271.5)}" fill="none" stroke="${K.WHITE}" stroke-width="4" stroke-linecap="round" opacity="0.75"/>` }) + jewels;
	const jq = lon(0, 283), gl = p.gleam, gx = CX + 108 * Math.sin(rad(p.turn)) - 5, gy = 276, gr = 15 * gl;
	const gleam = `<path d="M${P(gx, gy - gr)}Q${P(gx, gy)} ${P(gx + gr, gy)}Q${P(gx, gy)} ${P(gx, gy + gr)}Q${P(gx, gy)} ${P(gx - gr, gy)}Q${P(gx, gy)} ${P(gx, gy - gr)}Z" fill="${K.WHITE}" opacity="${n(K.clamp(gl * 3) * jq.op)}"/>`;
	/* ----- face ----- */
	const EY = 174 + p.faceY, eL = lon(-11.5, 174), eR = lon(11.5, 174), mq = lon(0, 222), cq = [lon(-39, 182), lon(38, 182)];
	const hx = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
	const browY = (y) => (w2 ? Math.max(y, 118) : y);
	const eyeO = { bare: 1, skin: hx(LID, "#c41f2c", K.clamp(p.hot * 0.82)), low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy, ry: 27.5 };
	const tearY = EY + p.eLy + 24 + p.tearT * 44, tx = eL.x - 15 * eL.k;
	const tash = (side, swing, col, wd, op) => {
		const r = rad(-K.clamp(p.mst + swing, -42, 32) * side), co = Math.cos(r), si = Math.sin(r), k = mq.k, y0 = 216 + p.faceY + p.my * 0.0 + p.mty;
		const f = (x, y) => { const X = x * side, xr = X * co - y * si, yr = X * si + y * co; return [mq.x + xr * k, y0 + yr]; };
		const d = K.tp(f, "M-4 -9C8 -17 34 -20 50 -9C58 -3 67 -3 70 -11C72 -17 67 -22 62 -19C72 -28 86 -16 79 -2C72 12 54 17 38 13C24 10 10 9 -4 9Z");
		return col ? `<path d="${d}" fill="${col}" opacity="${n(op)}"/>` : `<path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${wd}" stroke-linejoin="round" opacity="${n(op)}"/>`;
	};
	const tashShine = (side, swing) => { const r = rad(-K.clamp(p.mst + swing, -42, 32) * side), co = Math.cos(r), si = Math.sin(r), y0 = 216 + p.faceY + p.mty, f = (x, y) => { const X = x * side, xr = X * co - y * si, yr = X * si + y * co; return [mq.x + xr * mq.k, y0 + yr]; }; return `<path d="${K.tp(f, "M12 -9C24 -13 36 -12 46 -6")}" fill="none" stroke="${TASH_L}" stroke-width="${IN}" stroke-linecap="round" opacity="${n(mq.op)}"/>`; };
	const face = K.cheek(cq[0].x, 181 + p.faceY, { op: p.blush * cq[0].op, rx: 10 * cq[0].k, ry: 6.5, color: C.red }) + K.cheek(cq[1].x, 181 + p.faceY, { op: p.blush * cq[1].op, rx: 10 * cq[1].k, ry: 6.5, color: C.red })
		+ K.eye(eL.x, EY + p.eLy, { ...eyeO, rx: 20.5 * eL.k, r: -2, lid: p.lidL, px: p.px + p.cross, spin: p.spin, op: eL.op })
		+ K.eye(eR.x, EY + p.eRy, { ...eyeO, rx: 21.5 * eR.k, r: 2, lid: p.lidR, px: p.px - p.cross, spin: p.spin + 140, op: eR.op })
		+ K.brow(eL.x - 2 * eL.k, browY(EY - 38 + p.eLy + p.bLy), { w: 32 * eL.k, r: p.bLr, arch: 4, thick: 7.5, op: eL.op }) + K.brow(eR.x + 2 * eR.k, browY(EY - 38 + p.eRy + p.bRy), { w: 32 * eR.k, r: p.bRr, arch: 4, thick: 7.5, op: eR.op })
		+ `<path d="M${P(tx, tearY - 8)}C${P(tx + 6, tearY)} ${P(tx + 5, tearY + 6)} ${P(tx, tearY + 6)}C${P(tx - 5, tearY + 6)} ${P(tx - 6, tearY)} ${P(tx, tearY - 8)}Z" fill="${C.sky}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(p.tear * eL.op)}"/>`
		+ K.mouth(mq.x + 3 * mq.k, 233 + p.faceY + p.my, { w: p.mw * mq.k, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, op: mq.op, drop: 26 })
		+ tash(-1, p.mL, INK, 0, mq.op) + tash(1, p.mR, INK, 0, mq.op) + tashShine(-1, p.mL) + tashShine(1, p.mR);
	/* pyjamas: a sleeping cap pulled over the point that belongs to his face, striped top, slippers with pompoms. Knight: breastplate, visor pushed up */
	const na = rad(p.turn), nc = Math.cos(na), nv = vert(Math.asin(Math.sin(na)) * 180 / Math.PI, 0.42), nt = vert(Math.asin(Math.sin(na)) * 180 / Math.PI, 1), lagX = K.clamp(p.ballS, -10, 10) * 1.2 + p.sway, lagY = K.clamp(p.ballY, -10, 10);
	const ns = Math.sin(na), nx = 72 * Math.tanh((nv[0] - CX - wx(nv[1])) / 72) + CX + wx(nv[1]), nd = ns > 0.75 ? -1 : ns < -0.3 ? 1 : nc < 0 ? -1 : 1;   // the brim stays inside the crown; at the edges the tail hangs inwards
	const nk = 0.62 + 0.38 * Math.abs(nc), nf = (x, y) => { const t = K.clamp(-y / 74); return [nx + x * nk * nd + K.clamp(nt[0] - nv[0], -9, 9) * t * 1.6 + (x > 24 && y < 12 && y > -72 ? lagX : 0) * (x > 44 ? 1 : 0.5), nv[1] + y + (x > 44 ? lagY : 0)]; };
	const nightcap = shape(K.tp(nf, "M-38 0C-36 -34 -28 -68 -4 -82C28 -100 92 -92 108 -30C104 -24 98 -22 92 -24C78 -52 56 -58 36 -48C37 -30 38 -14 38 0Z"), PJ, { inside: `<path d="${K.tp(nf, "M16 -110L130 -110L130 10L26 10C32 -30 28 -50 40 -58C62 -72 60 -84 16 -92Z")}" fill="${PJ_D}"/><path d="${K.tp(nf, "M-50 -24C-20 -14 20 -14 50 -24M-40 -50C-16 -42 10 -42 40 -50M40 -100C46 -84 48 -70 44 -46M78 -100C78 -80 74 -64 66 -46")}" fill="none" stroke="${K.WHITE}" stroke-width="6"/>` })
		+ shape(K.tp(nf, "M-38 -8C-16 0 16 0 38 -8C48 -10 50 8 40 10C16 18 -16 18 -40 10C-50 8 -48 -10 -38 -8Z"), K.WHITE) + shape((([x, y]) => K.ell(x, y, 13, 13))(nf(101, -17)), K.WHITE);
	const bibD = "M80 176C104 226 150 252 200 252C250 252 296 226 320 176L320 320L80 320Z";
	let stripes = ""; for (let i = 0; i < 16; i++) { const a = rad(i * 22.5 + p.turn), x = CX + 108 * Math.sin(a), op = K.clamp(Math.cos(a) * 6); stripes += `<path d="M${P(x, 150)}L${P(x, 300)}" fill="none" stroke="${K.WHITE}" stroke-width="${n(7 * Math.max(0.2, Math.cos(a)))}" opacity="${n(op)}"/>`; }
	const pjTop = shape(frontD, "none", { inside: `<g>` + shape(bibD, PJ, { line: IN, inside: `<path d="M${P(CX + 62, 150)}L${P(CX + 56, 310)}L${P(330, 310)}L${P(330, 150)}Z" fill="${PJ_D}"/>` + stripes }) + `</g>` });
	const plate = shape(frontD, "none", { inside: `<g>` + shape(bibD, ST, { line: IN, inside: `<path d="M${P(CX + 40, 150)}L${P(CX + 48, 310)}L${P(330, 310)}L${P(330, 150)}Z" fill="${ST_D}"/><path d="M${P(CX - 96, 218)}L${P(CX - 82, 246)}" fill="none" stroke="${K.WHITE}" stroke-width="6" stroke-linecap="round"/>` }) + `</g>` });
	/* the visor is bent round the crown and turns with the face */
	const vt = (((p.turn + 180) % 360) + 360) % 360 - 180;
	const vz = (x, y) => { const f = K.clamp(Math.asin(K.clamp((x - CX) / 122, -1, 1)) * 180 / Math.PI + (vt + 14) * 0.35, -90, 90), a = rad(f); return [CX + Rat(100) * 1.03 * Math.sin(a) + wx(y), y]; };
	const vOp = Math.cos(rad(p.turn)) > 0.6 ? 1 : 0;   // pops, never a ghost
	const kx = (x, y) => [CX + x + wx(y), y], ky = (x, y0, y = 26 - (26 - y0) * 0.58) => [CX + x + wx(y) + (18 - Math.min(18, y)) * (p.ballS * 0.05 + p.sway * 0.03 + p.bend * 0.03), y + K.clamp(p.ballY, -10, 10) * K.clamp((18 - y) / 60)];
	const plume = shape(K.tp(ky, "M-14 26C-40 -10 -10 -52 36 -48C84 -46 116 -8 108 44C98 30 90 26 80 28C76 18 66 14 56 18C46 12 26 14 14 26Z"), "#d3213f", { inside: `<path d="${K.tp(ky, "M140 -60L140 60L0 60L6 14C40 -14 74 -6 100 24C96 -10 76 -32 50 -48Z")}" fill="#a81531"/>` + line(K.tp(ky, "M4 14C10 -14 30 -26 54 -22")) });
	const dome = shape(K.tp(kx, "M-112 134C-116 62 -72 14 0 14C72 14 116 62 112 134C80 112 40 103 0 103C-40 103 -80 112 -112 134Z"), ST, { inside: `<path d="${K.tp(kx, "M44 0L140 0L140 150L62 150C84 100 82 50 44 22Z")}" fill="${ST_D}"/><path d="${K.tp(kx, "M-112 122C-80 100 -40 92 0 92C40 92 80 100 112 122")}" fill="none" stroke="${INK}" stroke-width="${IN}"/><path d="${K.tp(kx, "M-94 86C-88 64 -76 48 -62 38")}" fill="none" stroke="${K.WHITE}" stroke-width="7" stroke-linecap="round"/>` })
		+ `<g opacity="${n(1 - vOp)}">` + line(K.tp(kx, "M0 16L0 92")) + `</g>`;
	const guards = [-1, 1].map((g) => shape(K.tp((x, y) => kx(x * g, y), "M84 116C98 110 112 114 114 128L112 188C104 194 96 192 90 184C96 162 94 140 84 116Z"), g < 0 ? ST : ST_D) + shape(K.tp((x, y) => kx(x * g, y), K.ell(103, 122, 11, 11)), YE)).join("");
	const helmB = `<g opacity="${n(K.clamp(-nc * 7))}">` + shape(frontD, "none", { inside: `<path d="M${P(60, 96)}L${P(340, 96)}L${P(340, 320)}L${P(60, 320)}Z" fill="${ST}"/><path d="M${P(CX + 48, 90)}L${P(CX + 50, 320)}L${P(340, 320)}L${P(340, 90)}Z" fill="${ST_D}"/>` + line(`M${P(CX - 130, 206)}C${P(CX - 60, 226)} ${P(CX + 60, 226)} ${P(CX + 130, 206)}M${P(CX, 90)}L${P(CX, 221)}`) + `<path d="${K.ell(CX - 60, 236, 4, 4)}${K.ell(CX, 240, 4, 4)}${K.ell(CX + 60, 236, 4, 4)}" fill="${INK}"/>` }) + `<path d="${K.tp(kx, "M-104 90L104 90L104 134L-104 134Z")}" fill="${ST}"/><path d="${K.tp(kx, "M48 90L104 90L104 134L48 134Z")}" fill="${ST_D}"/>` + line(`M${P(CX + wx(90), 90)}L${P(CX + wx(136), 136)}`) + `</g>`;
	const visor = `<g opacity="${n(vOp)}">` + shape(K.tp(vz, "M96 114C92 74 126 42 176 34C192 28 208 28 224 34C274 42 308 74 304 114C284 90 248 80 222 80C208 80 192 80 178 80C152 80 116 90 96 114Z"), "#eef1f9", { inside: `<path d="${K.tp(vz, "M250 20L330 20L330 130L262 130C282 96 280 64 250 40Z")}" fill="#c3cde4"/><path d="${K.tp(vz, "M140 56L140 72M160 50L160 68M180 47L180 66M200 46L200 65M220 47L220 66M240 50L240 68M260 56L260 72")}" fill="none" stroke="${INK}" stroke-width="5.500" stroke-linecap="round"/>` }) + `</g>`;
	/* zap: dark flash, the bones are a small crown inside, the balls stay lit like bulbs */
		const zap = `<g opacity="${n(p.zap)}"><path d="${frontD}" fill="${INK}"/><path d="${bandD}" fill="${INK}"/><path d="${bones}M${P(CX - 60, 283)}L${P(CX + 60, 283)}M${P(CX - 40, 275)}L${P(CX - 40, 291)}M${P(CX, 275)}L${P(CX, 291)}M${P(CX + 40, 275)}L${P(CX + 40, 291)}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
	const zapTash = tash(-1, p.mL, C.cream, 0, p.zap * mq.op) + tash(1, p.mR, C.cream, 0, p.zap * mq.op), zapBack = `<path d="${backD}" fill="${INK}" opacity="${n(p.zap)}"/>`;
	/* ----- legs, arms, hands ----- */
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, s: 1.02, color: CAPE, dark: CAPE_D, ...FEET[fit] }, [CX - 38, 294], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, s: 1.08, color: CAPE, dark: CAPE_D, ...FEET[fit] }, [CX + 38, 294], p.kR]];
	let legs = "", shoes = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), h = toRoot(...hip); legs += K.limb(h[0], h[1], a[0], a[1], { len: 37, side, width: 14, color: LIMB, end: K.intoShoe(o) }).svg; shoes += K.shoe(fx, fy, o); }
	let poms = ""; for (const [fx, fy, o] of feet) poms += shape((([x, y]) => K.ell(x, y, 9.5, 9))(K.place({ x: fx, y: fy, r: o.r, s: o.s, fx: o.flip })(33, -27)), K.WHITE);
	let legsF = ""; for (const [fx, fy, o, hip, side] of feet) { const a = K.shoeAnkle(fx, fy, o), h = toRoot(hip[0], 312); legsF += K.limb(h[0], h[1], a[0], a[1], { len: 37, side, width: 14, color: LIMB, end: K.intoShoe(o) }).svg; }
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* the cape pulled across the face: hangs from the near hand, which grips its edge */
	const vA = [70, 158], vH = [p.aLx + 4, p.aLy + 2], vB = [vA[0] + (vH[0] - vA[0]) * 0.9 + 8, vH[1] + 108], vq = (t, dy) => [vB[0] + (58 - vB[0]) * t, vB[1] + (318 - vB[1]) * t + dy * 0.7];
	const vTop = `M${P(...vA)}Q${P((vA[0] + vH[0]) / 2, (vA[1] + vH[1]) / 2 + 12)} ${P(...vH)}`, vSide = `C${P(vH[0] + 8, vH[1] + 40)} ${P(vB[0] - 6, vB[1] - 40)} ${P(...vB)}`;
	const vD = vTop + vSide + `Q${P(...vq(0.125, 10))} ${P(...vq(0.25, -3))}Q${P(...vq(0.375, 11))} ${P(...vq(0.5, 2))}Q${P(...vq(0.625, 12))} ${P(...vq(0.75, -2))}Q${P(...vq(0.875, 10))} ${P(...vq(1, 0))}Z`;
	const veil = `<g opacity="${p.veil > 0.5 ? 1 : 0}">` + shape(vD, CAPE, { inside: `<path d="M${P(vH[0] - 44, vH[1] - 20)}L${P(vB[0] - 62, 380)}L${P(520, 380)}L${P(520, 100)}Z" fill="${CAPE_D}"/><path d="M${P(vA[0] + (vH[0] - vA[0]) * 0.3, vA[1] + 40)}Q${P(vA[0] + (vH[0] - vA[0]) * 0.34, 250)} ${P(vA[0] + (vH[0] - vA[0]) * 0.28, 300)}" fill="none" stroke="${CAPE_DD}" stroke-width="${IN}" stroke-linecap="round"/><path d="${vTop + vSide}" fill="none" stroke="${FUR}" stroke-width="26" stroke-linejoin="round"/>` }) + `</g>`;
	const gL = K.glove(p.aLx, p.aLy, { r: hd.rL, flip: -1, hand: p.hL, s: GS }), gR = K.glove(p.aRx, p.aRy, { r: hd.rR, flip: 1, hand: p.hR, s: GS });
	const bodyG = joint(...PIV, body,
		layer(armL.to(hd.rL), 1 - p.aLf) + layer(armR.to(hd.rR), 1 - p.aRf)
		+ wear(plume, w2) + backWall + zapBack + ballsB + wear(layer(nightcap, nc > 0 ? 0 : 1), w1) + frontWall + wear(pjTop, w1) + wear(plate + helmB, w2) + ballsF + band + gleam + zap + wear(layer(nightcap, nc > 0 ? 1 : 0), w1) + wear(dome + visor + layer(guards, K.clamp(nc * 7 + 1)), w2) + face + zapTash + veil + layer(armL.to(hd.rL), p.aLf)
		+ layer(armR.to(hd.rR), p.aRf) + gL + gR);
	const capeG = joint(...PIV, body, cape);
	/* ----- effects: ride with the figure, stay upright ----- */
	const lie = K.clamp(Math.abs(p.tumble) / 90), top = hd.out(CX + wx(40 + 60 * lie), 40 + 60 * lie), cx = 200 + p.x, cy = 360 + p.y, spots = badgeSpots(p), hF = hd.out(p.aLx, p.aLy);
	const charge = spots.map((s, i) => { let st = ""; for (let j = 0; j < 4; j++) { const a = rad(p.chP * (i ? 1 : -1) + j * 90 + i * 40), x = s.x + 43 * Math.cos(a), y = s.y + 43 * Math.sin(a), q = 6 + 3 * (j % 2); st += `M${P(x, y - q)}Q${P(x, y)} ${P(x + q, y)}Q${P(x, y)} ${P(x, y + q)}Q${P(x, y)} ${P(x - q, y)}Q${P(x, y)} ${P(x, y - q)}Z`; } return `<g opacity="${s.on}"><path d="${K.ell(s.x, s.y, 33, 33)}" fill="${K.WHITE}" opacity="0.4"/><path d="${K.ell(s.x, s.y, 24, 24)}" fill="${K.WHITE}" opacity="0.45"/><path d="${st}" fill="${K.WHITE}"/></g>`; }).join("");
	const fw = p.flagW, fx0 = hF[0] + 2, fy0 = hF[1] - 10;
	const flag = `<g opacity="${n(p.flag)}">` + line(`M${P(fx0, fy0 + 14)}L${P(fx0 + 6, fy0 - 62)}`, OUT) + shape(`M${P(fx0 + 6, fy0 - 62)}Q${P(fx0 + 22, fy0 - 68 + fw * 6)} ${P(fx0 + 42, fy0 - 58 - fw * 4)}L${P(fx0 + 40, fy0 - 34 - fw * 4)}Q${P(fx0 + 22, fy0 - 44 + fw * 6)} ${P(fx0 + 4, fy0 - 38)}Z`, K.WHITE, { line: IN }) + `</g>`;
	const puff = (x, y, k, op) => `<path d="${K.tp(K.place({ x, y, s: k }), K.blob([[-13, 3], [-8, -8], [2, -12], [11, -6], [14, 4], [5, 10], [-6, 9]]))}" fill="${C.cream}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round" opacity="${n(op)}"/>`;
	const steam = [[-52, 0], [58, 0.5], [-8, 0.25], [96, 0.75]].map(([dx, ph]) => { const t = ((p.steamT + ph) % 1 + 1) % 1; return puff(top[0] + dx + 10 * Math.sin(t * 5 + dx), top[1] + 2 - 70 * t, 0.9 + 1.1 * t, p.steam * K.clamp(t * 8) * K.clamp((1 - t) * 3)); }).join("");
	const fx = K.swoosh(cx + p.bx, cy - 190, { r: 185, ry: 150, a0: p.swA, a1: p.swB, op: p.sw, width: 34 })
		+ charge + flag + steam
		+ K.orbit(top[0], top[1] - 6 - 134 * lie, { op: p.stars, phase: p.starP, rx: 96, ry: 18 }) + K.zzz(top[0] - 128, top[1] + 8, { op: p.zzz, t: p.zt, dir: -1, color: "#fff3d6" })
		+ K.sparks(cx, cy - 180, { op: p.sparks, phase: p.sparkP, r: 186, ry: 170, count: 6 }) + K.qmark(top[0] - 168, top[1] + 4, { op: p.q, s: 2, r: -14 });
	if (p.onlyL) return joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 200, { r: p.tumble }, joint(...PIV, body, gL)));   // just the near glove, to lay over something he holds
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 118, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 200, { r: p.tumble }, capeG + legs + layer(shoes + wear(poms, w1), 1 - p.fF) + bodyG + layer(legsF + shoes + wear(poms, w1), p.fF))) + fx;
}

/* ---------- clips ---------- */
const top = (p) => p.x + p.bx + p.br * 5 + p.bend;
const spring = {
	sway: { drive: top, k: 260, c: 9, gain: -0.5, max: 12 },
	ballS: { drive: top, k: 170, c: 6, gain: -0.75, max: 8 },
	ballY: { drive: (p) => p.y + p.by, k: 210, c: 7, gain: 0.3, max: 7 },
	mL: { drive: (p) => p.y + p.by + p.faceY + p.mty - top(p) * 0.5, k: 150, c: 6, gain: 0.5, max: 11 },
	mR: { drive: (p) => p.y + p.by + p.faceY + p.mty + top(p) * 0.5, k: 120, c: 5.5, gain: 0.55, max: 12 },
	capeSw: { drive: top, k: 60, c: 5.5, gain: -1.4, max: 52 },
	capeLift: { drive: (p) => p.y + p.by, k: 70, c: 6, gain: 0.6, max: 26 },
};
const step = ["hL", "hR", "aLf", "aRf", "fF", "veil"];
/* Step params switch in ONE frame whatever the player does between keys: every change gets a key one frame before it.
   One-shots open the twirling finger as soon as the hand leaves the moustache, and only point again on the last frame, when it is back (point: true keeps it, for the windup's pointing). */
const mk = (dur, { point = false, ...opt }, rows) => {
	if (!opt.loop && !opt.from && !point && !rows.some(([t, set]) => "hL" in set && t <= 0.07)) rows = [[0.03, { hL: H.open }], ...rows];
	const c = clip(rest, dur, { spring, step, ...opt }, rows);
	for (const k of step) { const tr = c.keys[k]; if (!tr) continue; const out = [tr[0]]; for (let i = 1; i < tr.length; i++) { if (tr[i][1] !== tr[i - 1][1] && tr[i][0] - tr[i - 1][0] > 0.04) out.push([+(tr[i][0] - 0.034).toFixed(4), tr[i - 1][1], "hold"]); out.push(tr[i]); } c.keys[k] = out; }
	return c;
};
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
/** A move that starts late: hold everything it touches until t0, then go. */
const mv = (t0, t1, set, ease) => [[t0, pin(...Object.keys(set))], [t1, set, ease]];
/** A hand by where the wrist is and where the fingers point on screen (deg: 0 right, -90 up, 180 left). side picks the elbow. */
const SH = { L: [CX - 96, 204], R: [CX + 96, 202] };
const hand = (S, x, y, deg, side) => { const a = K.limb(SH[S][0], SH[S][1], x, y, { len: 96, side }).angle; return { [`a${S}x`]: x, [`a${S}y`]: y, [`a${S}s`]: side, [`h${S}r`]: ((deg - a + 180) % 360 + 360) % 360 - 180 }; };
const L = (x, y, deg, side = -1) => hand("L", x, y, deg, side), R = (x, y, deg, side = -1) => hand("R", x, y, deg, side);
const restL = { aLx: rest.aLx, aLy: rest.aLy, aLs: rest.aLs, hLr: rest.hLr }, restR = { aRx: rest.aRx, aRy: rest.aRy, aRs: rest.aRs, hRr: rest.hRr };
const ANGRY = { bLr: 20, bRr: -17, bLy: 6, bRy: 4 }, SAD = { bLr: -16, bRr: 17, bLy: -2, bRy: -4 }, UP = { bLr: 0, bRr: 0, bLy: -10, bRy: -12 }, BROW = { bLr: rest.bLr, bRr: rest.bRr, bLy: rest.bLy, bRy: rest.bRy };
const SMIRK = { mo: 0, mw: 30, mc: 0.7, ms: -0.8, teeth: 0 };
const HL0 = rest.hL, HR0 = rest.hR, still = (t0, t1, set, ease = "out") => [[t0, set, ease], [t1, set]];
const clips = {};

/* Pomp: he twirls his moustache, shuts his eyes in bliss, lets it go (boing) and the big jewel answers with a glint. */
clips.idle = mk(2.8, { loop: true }, [
	[0, { sy: 1, sx: 1, bx: 0, br: 3, bend: -7 }], [0.7, { sy: 1.02, sx: 0.985, bend: -8.5 }], [1.4, { sy: 1, sx: 1, bx: -4, br: 1.5, bend: -6 }], [2.1, { sy: 1.02, sx: 0.985, bend: -8 }],
	...blink(0.4),
	[0.7, { px: -0.5, py: 0.2 }], [0.82, { px: -0.95, py: 0.6 }, "out"],
	[0.5, { ...restR }], [1.2, { ...R(372, 198, -34) }], [2.0, { ...restR }],
	[1.02, { mL: 0, lidL: 0.3, lidR: 0.3, low: 0, bLy: 0, bRy: -8, mc: 0.7, mw: 30 }],
	[1.2, { mL: 13, ...L(57, 233, -52), lidL: 1, lidR: 1, low: 0.35, bLy: -5, bRy: -12, mc: 1, mw: 34 }, "out"], [1.34, { mL: 9, ...L(62, 240, -46) }], [1.5, { mL: 17, ...L(54, 229, -56) }],
	[1.5, { hL: H.splay }], [1.56, { mL: -12, ...L(34, 206, -130) }, "in"],
	[1.9, { mL: 0 }, "elastic"],
	[1.58, { gleam: 0 }], [1.68, { gleam: 1 }, "out"], [1.84, { gleam: 0 }, "in"],
	[1.62, { lidL: 1, lidR: 1, low: 0.35 }], [1.74, { lidL: 0.3, lidR: 0.3, low: 0, px: -0.5, py: 0.2, bLy: 0, bRy: -8, mc: 0.7, mw: 30 }, "out"],
	[1.8, { ...L(34, 206, -130) }], [2.2, { ...restL }, "inOut"], [2.2, { hL: H.point }],
]);

/* One power: he dips at you, then rears back and calls it into the raised hand. The other hand already picks you out. */
clips.windup = mk(1.0, { hold: true, point: true, shake: [{ p: "bx", t0: 0.55, t1: 1, amp: 1.4, hz: 15, grow: 0.5 }, { p: "aRy", t0: 0.55, t1: 1, amp: 2.4, hz: 15, grow: 0.5, phase: 1 }, { p: "aLy", t0: 0.55, t1: 1, amp: 1.6, hz: 15, grow: 0.5, phase: 2 }] }, [
	[0.12, { bx: -9, br: 0, bend: -12, sy: 0.94, sx: 1.06, px: -0.9, py: 0.2, ...R(330, 266, 70), ...L(58, 232, -160) }],
	[0.2, { hR: H.splay, hL: H.point, lidL: 0.3, lidR: 0.3, low: 0, ...BROW, ...SMIRK, mst: 0, fLr: 0, capeSp: 0 }],
	[0.3, { px: 0.7, py: -0.7 }, "out"],
	[0.5, { bx: 9, br: 3.5, bend: 10, sy: 1.04, sx: 0.97, ...R(370, 154, -76), ...L(30, 236, 176), ...ANGRY, lidL: 0.25, lidR: 0.25, low: 0.25, mo: 0.45, mc: 1, teeth: 1, mw: 40, ms: 0, mst: 12, fLr: 14, capeSp: 0.2 }, "backOut"],
	[0.42, { chR: 0, chP: 0 }], [0.62, { chR: 1 }, "backOut"], [1.0, { chP: 150 }, "line"],
	[0.7, { px: 0.7, py: -0.7 }], [0.8, { px: -1, py: 0.15 }, "out"],
	[1.0, { bx: 11, br: 4.5, bend: 13, ...R(374, 148, -76), ...L(27, 232, 176), sy: 1.05, sx: 0.96 }],
]);

clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0, { sw: 0, swA: -52, swB: -54, chR: 1 }],
	[0.033, { bx: 14, br: 6, bend: 16, ...R(378, 140, -76), sw: 0 }, "out"],
	[0.1, { bx: -14, br: -4, bend: -6, ...R(380, 196, 0), ...L(48, 208, 178), fLy: 349, fLx: 146, fLr: 10, mo: 1, mw: 34, mc: 0.4, teeth: 0, lidL: 0, lidR: 0, low: 0.1, sw: 0.9, swB: -118, capeSp: 0.5 }, "in"],
	[0.067, { chR: 1 }], [0.133, { chR: 0 }],
	[0.133, { bx: -22, br: -7, bend: -20, sy: 0.92, sx: 1.08, ...R(352, 284, 96), ...L(46, 204, 180), fLx: 134, fLy: 360, fLr: 0, swB: -196, swA: -76 }, "line"],
	[0.134, { hR: H.fist }],
	[0.2, { bx: -27, br: -9, bend: -12, sy: 1.02, sx: 0.98, sw: 0.8, swA: -120 }, "out"],
	[0.32, { bx: -22, br: -7, bend: -19, sy: 1, sx: 1, sw: 0, swA: -186, swB: -198, mo: 0.5, mc: 1, teeth: 1, mw: 40, capeSp: 0 }],
	[0.34, { swA: 200, swB: 199 }, "hold"],
	[0.5, { bx: -21, br: -6.5, bend: -15, ...L(48, 206, 180), ...R(350, 280, 96), mo: 0, mc: 0.9, ms: -1.2, teeth: 0, ...BROW, lidL: 0.35, lidR: 0.35, low: 0, px: -0.8, py: 0.2, mst: 6, fLx: 134, fLy: 360 }],
	[0.62, { fLx: 146, fLy: 353, hL: H.open, hR: HR0 }], [0.72, { fLx: 156, fLy: 360 }, "in"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 8, br: 5, bend: 9, sx: 1.1, sy: 0.9, lidL: 1, lidR: 1, low: 0.3, mo: 0.5, mc: -0.7, mw: 34, teeth: 1, ms: 0, ...SAD, mst: 22, rattle: 1, ratP: 0, ...L(36, 194, -150), hL: H.splay, ...R(360, 200, -36), hR: H.splay }, "out"],
	[0.17, { bx: 21, br: 10, bend: -9, sx: 0.96, sy: 1.04, fLy: 349, fLx: 162, fLr: 18, ratP: 4, lidL: 1, lidR: 1, ...L(46, 160, -120), ...R(368, 170, -50) }],
	[0.32, { bx: -4, br: 1, bend: -2, sx: 1.03, sy: 0.97, fLy: 360, fLx: 156, fLr: 0, lidL: 0.4, lidR: 0.4, low: 0, mo: 0.12, mc: -0.3, teeth: 0, mst: -8, rattle: 0, ratP: 8, ...L(50, 226, -150), ...R(342, 246, 40), ...BROW }],
	[0.44, { bx: 0, br: 3, bend: -7, sx: 1, sy: 1, mst: 0, hL: H.open, hR: HR0, ...restL, ...restR }],
	[0.46, { ratP: 0 }, "hold"],
]);

clips.hitSpin = mk(1.5, { shake: [{ p: "bx", t0: 1.36, t1: 1.48, amp: 3, hz: 12, decay: 0.6 }] }, [
	[0.08, { sy: 1.07, sx: 0.94, lidL: 0, lidR: 0, pr: 0.4, mo: 0.3, mw: 22, mc: 0, ms: 0, ...UP, ...L(30, 204, 180), ...R(372, 198, 0), hL: H.splay, hR: H.splay }],
	[0.1, { turn: -14, y: 0 }], [0.9, { turn: -734 }, "out"], [0.92, { turn: -14 }, "hold"],
	[0.3, { y: -18, capeSp: 0.75, ...L(14, 178, 180), ...R(386, 172, 0), fLx: 176, fRx: 234, br: 0, bend: 0 }, "out"], [0.72, { y: -18, capeSp: 0.75, fLx: 176, fRx: 234 }],
	[0.9, { y: 0, fLx: 148, fRx: 262, capeSp: 0, sy: 1.04, sx: 0.96, ...pin("aLx", "aLy", "aRx", "aRy", "hLr", "hRr", "br", "bend") }, "in"], [0.96, { sy: 0.87, sx: 1.13, ...pin("bx") }, "out"],
	[0.6, { dizzy: 0, spin: 0 }], [0.7, { dizzy: 1 }], [1.34, { dizzy: 1 }], [1.42, { dizzy: 0, spin: -900 }, "line"], [1.44, { spin: 0 }, "hold"],
	[0.9, { stars: 0, starP: 0, mo: 0.25, mw: 26, mc: -0.2, ms: -1, ...SAD }], [1.0, { stars: 1 }], [1.3, { stars: 1 }], [1.42, { stars: 0, starP: 420 }, "line"], [1.44, { starP: 0 }, "hold"],
	[1.08, { sy: 1.02, sx: 0.98, bx: 14, br: 9, bend: 10, ...L(56, 150, -120), ...R(352, 244, 30) }],
	[1.22, { bx: -14, br: -5, bend: -15, ...L(38, 244, 150), ...R(352, 160, -60), ms: 1.2, mc: 0.1, sy: 1, sx: 1 }],
	[1.36, { bx: 4, br: 4, bend: -4, ...L(50, 222, -150), ...R(340, 246, 40), mo: 0, fLx: 148, fRx: 262, fLy: 360, fRy: 360, hL: H.open, hR: HR0 }], [1.4, { fLx: 152, fLy: 354, fRx: 262, fRy: 360 }], [1.44, { fLx: 156, fLy: 360, fRx: 258, fRy: 355 }], [1.48, { fRx: 254, fRy: 360 }],
]);

clips.hitBlink = mk(1.5, { shake: [{ p: "bx", t0: 1.28, t1: 1.46, amp: 3, hz: 11, decay: 0.6 }] }, [
	[0.25, { lidL: 0.6, lidR: 0.66, ...SAD, bLy: 2, bRy: 0, px: -0.2, py: 0.4, sy: 0.97, sx: 1.03, bend: -11, br: 2, droop: 0.3, mst: -12, ...L(58, 252, 140), ...restR, hL: H.open, mc: 0.1, ms: 0, mo: 0, mw: 30 }],
	[0.5, { mo: 0.95, mw: 22, mc: 0, lidL: 0.92, lidR: 0.92, bend: -1, br: 5, sy: 1.04, sx: 0.97, mst: 16, droop: 0.1, ...L(30, 170, -130), ...R(350, 236, 20) }], [0.72, { mo: 0.95, bend: -1, ...L(26, 162, -130) }],
	[0.9, { mo: 0, mw: 26, mc: 0.2, lidL: 1, lidR: 1, br: -2, bend: -19, bx: -6, sy: 0.94, sx: 1.06, droop: 0.8, mst: -24, ...L(56, 264, 130), ...R(338, 264, 50), by: 0 }],
	[0.6, { zzz: 0, zt: 0 }], [0.78, { zzz: 1 }], [1.06, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.06, { br: -6, bend: -27, bx: -11, by: 3, droop: 1, y: 0, ...pin("pr", "hRr", "hLr", "lidL", "lidR", "bLy", "bRy", "bLr", "bRr", "mo", "mw", "mc", "aLx", "aLy", "aRx", "aRy", "sy", "sx", "px", "py", "mst", "rattle") }, "in"],
	[1.13, { br: 6, bend: 5, bx: 5, by: 0, y: -12, sy: 1.09, sx: 0.93, lidL: 0, lidR: 0, pr: 0.36, ...UP, mo: 0.35, mw: 24, mc: -0.2, droop: -0.25, mst: 24, rattle: 1, ratP: 0, ...L(28, 152, -120), hL: H.splay, ...R(368, 150, -60), hR: H.splay, px: -0.1, py: 0 }, "out"],
	[1.22, { y: 0, sy: 0.94, sx: 1.06, ratP: 5 }, "in"], [1.32, { sy: 1, sx: 1, lidL: 0.3, lidR: 0.3, pr: 0.52, mo: 0, mc: 0.5, droop: 0, mst: 0, rattle: 0, ...L(48, 220, -150), ...R(340, 246, 40), ...BROW }], [1.38, { hL: H.open, hR: HR0 }], [1.4, { ratP: 0 }, "hold"],
]);

/* Muddled: the eyes drop to the chin, the mouth and the moustache hop to the forehead. */
clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.86, t1: 0.98, amp: 4, hz: 12 }] }, [
	[0.1, { sy: 0.94, sx: 1.06, lidL: 0.9, lidR: 0.9, low: 0.3, mw: 22, mc: 0, ms: 0, eLy: 6, eRy: 6, my: -8, mty: -8 }],
	[0.2, { eLy: 50, eRy: 50, my: -62, mty: -70, sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, low: 0, mw: 30, mc: 0.6, bLy: 5, bRy: 3 }, "backOut"],
	[0.26, { q: 0, sy: 1, sx: 1, ...pin("pr", "py", "px", "cross", "bLr", "bRr", "mo") }], [0.36, { q: 1, pr: 0.4, py: -0.9, px: 0, cross: 0.5, bLr: -14, bRr: 16, mo: 0.7, mw: 38, mc: -0.1, teeth: 1 }, "backOut"],
	[0.44, { ...restL, ...restR }], [0.54, { ...L(34, 150, -110), hL: H.splay, ...R(364, 146, -70), hR: H.splay }, "backOut"], [0.86, { ...L(32, 146, -110), ...R(366, 142, -70) }],
	[0.56, { px: 0.7, cross: 0 }], [0.74, { px: -0.7 }], [0.86, { px: 0, py: -0.5 }],
	[0.88, pin("lidL", "lidR", "low", "sy", "sx", "mw", "mo")],
	[0.96, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, low: 0.4, eLy: 50, eRy: 50, my: -62, mty: -70, bLy: 5, bRy: 3, q: 1, mo: 0.2, mw: 24, teeth: 0 }],
	[1.06, { eLy: 0, eRy: 0, my: 0, mty: 0, bLy: -6, bRy: -10, sy: 1.06, sx: 0.95, q: 0 }, "backOut"],
	[1.14, { lidL: 0, lidR: 0, low: 0, py: 0, pr: 0.52, sy: 1, sx: 1, mo: 0, mw: 28, mc: 0.2, bLr: 0, bRr: 0 }],
	...blink(1.24, 0, 0.3), [1.2, { ...L(40, 180, -130), ...R(354, 200, -20) }], [1.3, { hL: H.open, hR: HR0 }], [1.34, { ...SMIRK, ...restL, ...restR, ...BROW, px: -0.5, py: 0.2 }],
]);

/* Dazzled: he whips his own cape across his eyes (brows still showing), feels about with the other hand, peeks over the fur, gets another eyeful, hides again. */
const COWER = { lidL: 1, lidR: 1, low: 0.4, ...SAD };
clips.hitSpotlight = mk(1.5, { shake: [{ p: "bx", t0: 0.2, t1: 0.56, amp: 1.2, hz: 9 }, { p: "aRx", t0: 0.2, t1: 1.02, amp: 8, hz: 2.4 }, { p: "aRy", t0: 0.2, t1: 1.02, amp: 5, hz: 1.7 }] }, [
	[0.04, { ...COWER, br: 5, bx: 6, bend: 6, sy: 0.95, sx: 1.05, mo: 0.35, mc: -0.6, teeth: 1, mw: 32, ms: 0, mst: 12, ...L(74, 236, -70), hL: H.fist, ...R(356, 214, -20), hR: H.splay }, "out"],
	[0.05, { veil: 1 }],
	[0.14, { ...L(262, 148, -50), ...R(376, 232, 10), br: 7, bx: 13, bend: 14, sy: 1, sx: 1, fLr: 14 }, "out"],
	[0.56, { ...L(266, 144, -50), br: 8.5, bx: 16, bend: 17, ...COWER }],
	[0.58, pin("px", "py", "pr", "mo", "teeth", "mc", "mst")],
	[0.68, { ...L(258, 186, -40), lidL: 0, lidR: 0, low: 0, px: -0.9, py: -0.35, pr: 0.38, ...UP, br: 5, bx: 9, bend: 9, mo: 0.1, teeth: 0, mst: 0 }, "out"],
	[0.84, { ...L(258, 188, -40), lidL: 0, lidR: 0, low: 0, px: -0.9, py: -0.35, ...UP, br: 5, bx: 9, bend: 9 }],
	[0.9, { ...L(266, 142, -50), ...COWER, br: 9, bx: 16, bend: 17, mst: 14 }, "in"],
	[1.04, { ...L(264, 146, -50), ...COWER, br: 8, bx: 15, bend: 16 }],
	[1.2, { ...L(76, 238, -70), ...R(344, 240, 30), br: 3, bx: 2, bend: -5, lidL: 0.5, lidR: 0.5, low: 0.2, mo: 0, mc: -0.2, mst: 0, fLr: 0, ...BROW }, "inOut"],
	[1.14, { veil: 0 }], [1.22, { hL: H.open, hR: HR0 }],
	[1.28, { lidL: 1, lidR: 1 }], [1.34, { lidL: 0.3, lidR: 0.3 }], [1.4, { lidL: 1, lidR: 1 }], [1.46, { lidL: 0.3, lidR: 0.3, low: 0, pr: 0.52, mc: 0.6 }],
]);

/* Electric, in three held poses of his own: bolt upright like a lightning rod (X-ray), then wrung one way, then the other (X-ray), then the fizzle: everything droops. */
const ROD = { y: -8, sy: 1.12, sx: 0.91, br: 0, bend: 0, turn: -14, ...L(50, 292, 100, -0.3), ...R(350, 290, 80, -0.3), fLx: 178, fRx: 232, fLy: 360, fRy: 360, fLr: 22, fRr: -22, mst: 12, mL: 0, mR: 0, droop: -0.4, capeSp: 0.75, lidL: 0, lidR: 0, pr: 0.28, px: 0, py: 0, cross: 0, mo: 0.5, teeth: 1, mw: 44, mc: 0, ms: 0, ...UP };
const WRING1 = { y: 0, sy: 0.95, sx: 1.05, br: 7, bend: 11, turn: 24, ...L(32, 126, -100), ...R(374, 262, 40), fLx: 138, fRx: 272, fLy: 360, fRy: 360, fLr: -8, fRr: 8, mst: 0, mL: 10, mR: -10, droop: 0.3, capeSp: 0.15, cross: 0.55, mo: 0.9, mw: 28, teeth: 0 };
const WRING2 = { y: -6, sy: 1.08, sx: 0.93, br: -6, bend: -13, turn: -46, ...L(30, 254, 170), ...R(368, 118, -80), fLx: 150, fRx: 262, fLy: 346, fRy: 360, fLr: 26, fRr: 0, mst: 0, mL: -10, mR: 10, droop: -0.4, capeSp: 0.7, cross: -0.55, mo: 0.6, mw: 40, teeth: 1 };
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.08, t1: 0.98, amp: 3, hz: 15, phase: 1.57 }, { p: "mst", t0: 0.08, t1: 0.98, amp: 2, hz: 15, phase: 2 }, { p: "x", t0: 1.08, t1: 1.2, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.06, { hL: H.splay, hR: H.splay }], [0.06, { sparks: 0, sparkP: 0, rattle: 0, ratP: 0 }], [0.08, { sparks: 1, rattle: 0.3 }],
	...still(0.08, 0.34, ROD), ...still(0.4, 0.56, WRING1), ...still(0.62, 0.98, WRING2),
	...flashes("zap"),
	[0.96, { sparks: 1, sparkP: 280, rattle: 0.3, ratP: 50 }, "line"], [1.02, { sparks: 0, rattle: 0 }], [1.04, { sparkP: 0, ratP: 0 }, "hold"],
	...still(1.05, 1.16, { y: 0, sy: 0.9, sx: 1.1, bend: -15, br: 0, turn: -14, droop: 1, mst: -34, mL: 0, mR: 0, capeSp: 0, ...L(52, 270, 120), ...R(344, 272, 60), lidL: 0.6, lidR: 0.6, pr: 0.5, cross: 0.35, mo: 0.2, mw: 24, mc: -0.3, teeth: 0, fLx: 156, fRx: 254, fLy: 360, fRy: 360, fLr: 0, fRr: 0, ...SAD }, "in"),
	[1.04, { hL: H.open, hR: H.open }], [1.22, { hL: H.open, hR: HR0 }],
]);

/* The last hit: he is knocked up and round, teeters, falls flat on his side like a dropped crown, and surrenders with a little white flag. */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: 10, br: 6, sx: 1.14, sy: 0.87, lidL: 1, lidR: 1, low: 0.3, mo: 0.6, mc: -0.7, teeth: 1, mw: 36, ms: 0, hL: H.splay, hR: H.splay, ...L(36, 196, -150), ...R(362, 186, -30), mst: 26, rattle: 1, ratP: 0, x: 0, y: 0 }, "out"],
	[0.1, { turn: -14 }], [0.14, { sx: 0.92, sy: 1.1 }],
	[0.3, { y: -60, capeSp: 0.7, ...L(22, 150, -130), ...R(380, 140, -50), fLx: 152, fLy: 346, fRx: 260, fRy: 348, fLr: 28, fRr: -28, br: -5, bx: 0, mo: 1, mw: 30, mc: 0, teeth: 0, lidL: 0, lidR: 0, low: 0, pr: 0.35, ...UP }, "out"],
	[0.5, { turn: -374 }, "inOut"], [0.52, { turn: -14 }, "hold"],
	[0.54, { y: 0, sy: 1.08, sx: 0.93, fLy: 360, fRy: 360, fLr: 0, fRr: 0, capeSp: 0.2, ratP: 10 }, "in"],
	[0.6, { sy: 0.82, sx: 1.19, br: -6, bx: -8, bend: -12, rattle: 0 }, "out"],
	[0.62, { dizzy: 0, spin: 0, stars: 0, starP: 0 }], [0.72, { dizzy: 1, stars: 1 }], [1.8, { spin: -1500, starP: 600 }, "out"],
	[0.8, { sy: 1.03, sx: 0.98, br: -10, bx: -16, bend: -16, ...L(18, 226, 170), ...R(372, 130, -70), fRy: 347, fRr: -20, fLy: 360, fLr: 0, mo: 0.4, mw: 26, mc: -0.3, ms: -1, ...SAD, capeSp: 0 }],
	[1.0, { br: 9, bx: 14, bend: 12, ...L(40, 130, -100), ...R(380, 226, 20), fRy: 360, fRr: 0, fLy: 348, fLr: 20, sy: 1, sx: 1, tumble: 0, y: 0, x: 0 }],
	[1.08, { tumble: 20, y: -20, x: 12, rattle: 0 }, "in"], [1.14, { tumble: 50, y: -26, x: 20 }, "line"], [1.2, { tumble: 90, y: 27, x: 8, capeSw: -40, br: 0, bx: 0, bend: 10, fLy: 360, fLr: 0, capeLift: 30, mo: 0.7, lidL: 0, lidR: 0, rattle: 1 }, "line"],
	[1.27, { tumble: 84, y: 12, bend: -6, sy: 1.04, sx: 0.96 }, "out"], [1.36, { tumble: 90, y: 27, bend: 4, sy: 1, sx: 1, rattle: 0 }, "in"],
	[1.4, { ...L(60, 250, -100), ...R(318, 240, 96), hR: H.open, hL: H.splay, mo: 0.3, mc: 0.5, mw: 30, ms: 0, mst: -10 }],
	[1.44, pin("dizzy", "stars", "lidL", "lidR", "px", "py", "pr", "mo", "mc", "mw", "blush")], [1.54, { dizzy: 0, stars: 0, lidL: 0.12, lidR: 0.12, px: -0.95, py: 0.5, pr: 0.52, mo: 0.14, mc: 1, mw: 28, blush: 0.7 }],
	[1.46, { hL: H.fist, flag: 0, flagW: 0 }], [1.6, { ...L(42, 240, -90), flag: 1, bLy: -6, bRy: -9, bLr: -10, bRr: 12 }, "backOut"],
	[1.66, { flagW: 1, fRr: 0, fLr: 0 }], [1.72, { flagW: -1, fRr: -16, fLr: 14 }], [1.8, { flagW: 0.6, fRr: -6, fLr: 4, ...L(40, 236, -90), bend: 6 }],
]);

const crouch = { sy: 0.87, sx: 1.13, bend: -3, br: 1, bx: 0, y: 0, ...L(42, 262, 150), ...R(354, 262, 30), hL: H.fist, hR: H.fist, mo: 0.4, mc: 1, teeth: 1, mw: 40, ms: 0, lidL: 0, lidR: 0, low: 0.1, bLy: -6, bRy: -9, bLr: 0, bRr: 4, px: -0.3, py: 0, fLx: 156, fRx: 254, fLy: 360, fRy: 360, fLr: 0, fRr: 0, mst: 0, droop: 0.15, blush: 0.6, capeSp: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.1, { sy: 1.14, sx: 0.89, y: -12, ...L(38, 160, -110), ...R(362, 150, -70), fLy: 360, fRy: 360, droop: 0 }, "in"],
	[0.34, { y: -56, sy: 1.02, sx: 0.98, ...L(26, 116, -112), hL: H.splay, ...R(374, 106, -68), hR: H.splay, fLx: 146, fLy: 348, fRx: 264, fRy: 344, fLr: 24, fRr: -28, low: 0.52, lidL: 0.56, lidR: 0.56, mo: 0.9, mw: 38, teeth: 0, br: -3, bend: -11, mst: 20, droop: -0.3, capeSp: 0.45 }, "out"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, fLx: 156, fRx: 254, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: 3, bend: 0, capeSp: 0.1 }, "in"],
	[0.63, { sy: 0.82, sx: 1.19, ...L(34, 140, -112), ...R(366, 132, -68), bend: 6, mst: -10, droop: 0.35, capeSp: 0 }, "out"],
	[0.78, { sy: 1.05, sx: 0.96, low: 0.25, lidL: 0, lidR: 0, ...L(46, 236, 170), hL: H.fist, ...R(368, 110, -84), hR: H.fist, bend: -9, br: 4, mo: 0.6, teeth: 1, mst: 10, droop: 0 }],
	[0.9, { ...R(362, 156, -84), sy: 0.97, sx: 1.03 }], [1.0, { ...R(370, 106, -84), sy: 1.03, sx: 0.97 }, "out"],
	[0.8, { gleam: 0 }], [0.9, { gleam: 1 }, "out"], [1.04, { gleam: 0 }, "in"],
	[1.2, crouch],
]);

clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0, mw: 30, mc: 0.7, mst: 0, bx: 0, br: 3, bend: -7, ...restR, bRy: -8, bLy: 0 }],
	[0.08, { mo: 0.5, mw: 26, mst: 7 }], [0.2, { mo: 0.1, mw: 30, mst: -2 }], [0.3, { mo: 0.6, mw: 24, mst: 9 }], [0.42, { mo: 0.1, mw: 30, mst: -2 }], [0.55, { mo: 0.45, mw: 27, mst: 6 }], [0.66, { mo: 0.15, mst: 0 }], [0.78, { mo: 0.5, mw: 26, mst: 7 }], [0.9, { mo: 0, mw: 30, mst: 0 }],
	[0.14, { ...R(336, 244, 10), bend: -10, br: 1.5, bx: -3 }], [0.24, { ...R(384, 206, -40) }, "in"], [0.36, { ...R(378, 128, -74), bRy: -14, bend: -2, br: 5.5, bx: 5 }, "out"], [0.5, { ...R(374, 122, -78), bRy: -10 }], [0.56, { bLy: -5 }], [0.66, { ...R(376, 130, -72), bRy: -14 }], [0.8, { bLy: 0, bend: -5, br: 4, bx: 2 }], [0.92, { ...R(374, 196, -40) }, "inOut"],
	...blink(0.62),
]);

/* Two powers at once: he gathers, calls one into the near hand, then one into the far hand (he checks each), then towers over you, shaking. */
clips.windupTwo = mk(1.2, { hold: true, shake: [{ p: "bx", t0: 0.8, t1: 1.2, amp: 1.6, hz: 15, grow: 0.5 }, { p: "aRy", t0: 0.8, t1: 1.2, amp: 2.6, hz: 15, grow: 0.5, phase: 1 }, { p: "aLy", t0: 0.8, t1: 1.2, amp: 2.6, hz: 15, grow: 0.5, phase: 2.4 }] }, [
	[0.13, { sy: 0.88, sx: 1.12, bend: -11, br: 1, bx: -4, ...L(64, 256, 170), hL: H.fist, ...R(336, 262, 95), hR: H.fist, lidL: 0.5, lidR: 0.5, ...ANGRY, px: -0.9, py: 0.3, droop: 0.2 }],
	[0.2, pin("low", "mo", "mc", "teeth", "mw", "ms", "mst", "fLr", "capeSp")],
	[0.2, { hL: H.splay }], [0.36, { ...L(26, 150, -100), sy: 1, sx: 1, bx: -6, br: 0, bend: -9, px: -0.9, py: -0.7, lidL: 0.15, lidR: 0.15, bLy: -4, bRy: -8, bLr: 4, bRr: 0, droop: 0 }, "backOut"],
	[0.28, { chL: 0, chP: 0 }], [0.46, { chL: 1 }, "backOut"],
	[0.44, { ...pin("aRx", "aRy", "hRr", "aRs") }], [0.45, { hR: H.splay }], [0.6, { ...R(376, 148, -80), bx: 3, br: 3, bend: 0, px: 0.9, py: -0.7 }, "backOut"],
	[0.52, { chR: 0 }], [0.7, { chR: 1 }, "backOut"],
	[0.7, pin("px", "py", "lidL", "lidR", "bLy", "bRy", "bLr", "bRr", "sy", "sx", "low", "mo", "mc", "teeth", "mw", "ms", "mst", "fLr", "capeSp", "droop")],
	[0.86, { sy: 1.07, sx: 0.94, bx: 7, br: 3, bend: 11, capeSp: 0.45, ...L(24, 142, -100), ...R(380, 140, -80), px: -1, py: 0.2, mo: 0.5, mc: 1, teeth: 1, mw: 42, ms: 0, mst: 16, lidL: 0.2, lidR: 0.2, low: 0.3, ...ANGRY, fLr: 14, droop: -0.2 }, "backOut"],
	[1.2, { bx: 9, br: 3.8, bend: 14, ...L(22, 138, -100), ...R(382, 136, -80), chP: 220, capeSp: 0.5 }],
]);

/* He jumps and brings both down in a ground pound; the two powers go off together. Then he points at you and laughs. */
clips.attackTwo = mk(1.0, { from: endPose({ rest, clips }, "windupTwo") }, [
	[0, { chL: 1, chR: 1, sparks: 0, sparkP: 0 }],
	[0.1, { y: -26, sy: 1.12, sx: 0.9, bx: 10, br: 4, ...L(24, 128, -100), ...R(380, 126, -80), fLr: 22, fRr: -20, fLy: 352, fRy: 352, capeSp: 0.7, lidL: 0, lidR: 0, mo: 0.2 }, "out"],
	[0.15, { ...L(10, 196, -170), ...R(392, 192, -10), y: -14, bx: 2, br: 0 }, "in"],
	[0.2, { y: 0, sy: 0.86, sx: 1.15, bx: -8, br: -3, bend: -17, ...L(34, 300, 120), ...R(366, 298, 60), fLx: 146, fRx: 264, fLy: 360, fRy: 360, fLr: 0, fRr: 0, capeSp: 0.6, sparks: 1, rattle: 1, ratP: 0, mo: 1, mw: 38, mc: 0.3, teeth: 1, droop: 0.4, mst: -12, low: 0.3 }, "line"],
	[0.21, { hL: H.fist, hR: H.fist }], [0.167, { chL: 1, chR: 1 }], [0.233, { chL: 0, chR: 0 }],
	[0.3, { sy: 1.08, sx: 0.94, bend: 4, droop: -0.3, mst: 22, bx: -12, br: -5, ratP: 6 }, "out"],
	[0.42, { sy: 0.97, sx: 1.03, bx: -20, br: -8, bend: -13, ...L(44, 208, 180), ...R(372, 186, -30), capeSp: 0.2, rattle: 0, droop: 0, lidL: 0.56, lidR: 0.56, low: 0.52, mo: 0.8, mc: 1, mw: 40, mst: 14, ...BROW, bLy: -6, bRy: -10 }],
	[0.43, { hL: H.point, hR: H.splay }],
	[0.4, { sparkP: 90 }, "line"], [0.46, { sparks: 0 }], [0.5, { sparkP: 0, ratP: 0 }, "hold"],
	[0.5, { sy: 1.04, sx: 0.97, mst: 4, mo: 0.5 }], [0.58, { sy: 0.97, sx: 1.03, mst: 16, mo: 0.9 }], [0.66, { sy: 1.04, sx: 0.97, mst: 4, mo: 0.5 }], [0.74, { sy: 0.97, sx: 1.03, mst: 14, mo: 0.8, lidL: 0.56, lidR: 0.56, low: 0.52, bx: -20, br: -8, bend: -13, ...L(44, 208, 180), ...R(372, 186, -30) }],
	[0.76, { fLx: 146, fRx: 264, fLy: 360, fRy: 360 }], [0.82, { fLx: 151, fLy: 353, hL: H.open, hR: HR0 }], [0.88, { fLx: 156, fLy: 360, fRx: 259, fRy: 354 }, "in"], [0.94, { fRx: 254, fRy: 360, capeSp: 0 }, "in"],
]);

/* The change of phase: he swallows it, boils over, stamps right, left, right, then roars it at you. */
clips.rage = mk(1.4, { shake: [{ p: "aLy", t0: 0.3, t1: 0.9, amp: 7, hz: 9 }, { p: "aRy", t0: 0.3, t1: 0.9, amp: 7, hz: 9, phase: 2.6 }, { p: "x", t0: 0.96, t1: 1.16, amp: 2.2, hz: 15, decay: 0.5 }] }, [
	[0.14, { sy: 0.86, sx: 1.14, bend: -12, br: 1, ...L(66, 262, 170), hL: H.fist, ...R(332, 264, 95), hR: H.fist, lidL: 1, lidR: 1, low: 0.45, ...ANGRY, mo: 0, mw: 22, mc: -0.8, ms: 0, mst: -14, droop: 0.3, hot: 0.35, rattle: 0.4, ratP: 0 }],
	[0.28, { sy: 1.1, sx: 0.92, bend: 0, br: 2, ...L(36, 124, -100), ...R(364, 118, -84), lidL: 0.15, lidR: 0.15, low: 0.3, pr: 0.4, mo: 0.9, mw: 40, mc: -0.2, teeth: 1, mst: 26, droop: -0.3, hot: 1, rattle: 1, capeSp: 0.7, px: -0.8, py: 0.1, fRy: 360, fRr: 0, bx: 0 }, "backOut"],
	[0.36, { fRy: 334, fRr: -24, bx: -10, br: -2, sy: 1.04, sx: 0.97, capeSp: 0.9 }, "out"], [0.44, { fRy: 360, fRr: 0, bx: 6, br: 5, sy: 0.9, sx: 1.1, capeSp: 0.5, fLy: 360, fLr: 0 }, "in"],
	[0.54, { fLy: 334, fLr: 24, bx: 14, br: 8, sy: 1.04, sx: 0.97, capeSp: 0.9, ...L(30, 116, -100), ...R(370, 126, -84) }, "out"], [0.62, { fLy: 360, fLr: 0, bx: -4, br: 1, sy: 0.9, sx: 1.1, capeSp: 0.5, fRy: 360, fRr: 0 }, "in"],
	[0.72, { fRy: 330, fRr: -26, bx: -12, br: -3, sy: 1.05, sx: 0.96, capeSp: 1, ...L(38, 128, -100), ...R(366, 112, -84), mo: 0.5, mw: 34 }, "out"], [0.8, { fRy: 360, fRr: 0, bx: 6, br: 5, sy: 0.88, sx: 1.12, capeSp: 0.6, bend: 4, hot: 1, rattle: 1, fLx: 156, fLy: 360, fLr: 0 }, "in"],
	[0.86, { sy: 1.06, sx: 0.95, bx: 12, br: 7, bend: 8, ...L(44, 150, -110), ...R(360, 140, -70), mo: 0.2, lidL: 0.6, lidR: 0.6, fLx: 150, fLy: 350, fLr: 14 }, "out"],
	[0.96, { bx: -15, br: -5.5, bend: -19, sy: 0.96, sx: 1.04, ...L(40, 282, 150), ...R(372, 270, 30), mo: 1.12, mw: 54, mc: -0.1, my: -2, teeth: 1, mst: 30, lidL: 0, lidR: 0, low: 0.2, pr: 0.36, px: -1, py: 0.1, capeSp: 0.8, droop: -0.2, fLx: 140, fLy: 360, fLr: 0 }, "in"],
	[1.16, { bx: -13, br: -5, bend: -16, mo: 1.05, my: -2, hot: 0.8, rattle: 1, ratP: 60, capeSp: 0.5, ...L(42, 280, 150), ...R(370, 268, 30), mst: 26, fLx: 140 }],
	[1.22, { rattle: 0, ...ANGRY, fLx: 140, fLy: 360 }], [0.2, { steam: 0, steamT: 0 }], [0.3, { steam: 1 }], [1.16, { steam: 1, steamT: 2.9 }, "line"], [1.26, { steam: 0, steamT: 3.15 }, "line"], [1.28, { steamT: 0 }, "hold"], [1.3, { hot: 0, mo: 0, my: 0, mw: 30, mc: -0.3, mst: 0, capeSp: 0, droop: 0, lidL: 0.3, lidR: 0.3, low: 0, pr: 0.52, fLx: 148, fLy: 352, ...L(48, 232, -170), ...R(340, 256, 40) }], [1.34, { ratP: 0 }, "hold"], [1.3, { hL: H.fist, hR: HR0 }],
]);

/* After the battle: sitting on the floor, small. He draws circles on the ground with one finger, sighs, and steals one hopeful look. */
const sit = { by: 50, sy: 0.93, sx: 1.04, br: -3, bx: 0, bend: -15, droop: 0.9, turn: -14, fLx: 66, fLr: 24, fRx: 338, fRr: -26, fF: 0, capeSp: -0.75, capeLift: 50, mst: -30, lidL: 0.55, lidR: 0.6, low: 0, ...SAD, px: -0.3, py: 0.85, pr: 0.52, mo: 0, mw: 20, mc: -0.8, ms: 0, teeth: 0, ...L(44, 240, 100), hL: H.point, ...R(350, 262, 40), hR: H.open, tear: 0, tearT: 0, blush: 0 };
clips.sulk = mk(2.4, { loop: true }, [
	[0, sit],
	[0.6, { sy: 0.965, sx: 1.02, bend: -11, droop: 0.75, mst: -24, mo: 0, mw: 20 }, "inOut"],
	[0.8, { mo: 0.35, mw: 15, mc: 0 }], [1.2, { sy: 0.915, sx: 1.05, bend: -18, droop: 1, mst: -34, mo: 0.3, mw: 14 }, "inOut"], [1.45, { mo: 0, mw: 20, mc: -0.8 }],
	[2.0, { sy: 0.93, sx: 1.04, bend: -15, droop: 0.9, mst: -30 }],
	[0.3, { ...L(34, 243, 100) }], [0.6, { ...L(44, 246, 100) }], [0.9, { ...L(54, 243, 100) }], [1.2, { ...L(44, 240, 100) }], [1.5, { ...L(34, 243, 100) }], [1.8, { ...L(44, 246, 100) }], [2.1, { ...L(54, 243, 100) }],
	...blink(0.36, 0.55, 0.55),
	[1.5, { px: -0.3, py: 0.85, lidL: 0.55, lidR: 0.6, bLy: -2, bRy: -4 }], [1.62, { px: -0.95, py: -0.25, lidL: 0.3, lidR: 0.34, bLy: -8, bRy: -10 }, "out"], [1.95, { px: -0.95, py: -0.25, lidL: 0.3, lidR: 0.34 }], [2.12, { px: -0.3, py: 0.85, lidL: 0.55, lidR: 0.6, bLy: -2, bRy: -4 }, "inOut"],
	[0.9, { tear: 0, tearT: 0 }], [1.0, { tear: 1 }], [1.5, { tearT: 1, tear: 1 }, "in"], [1.56, { tear: 0 }], [1.6, { tearT: 0 }, "hold"],
]);

/* Somebody holds out a disk. Eyes first, then the head. "Me?" He checks it is not a trick. Then he is on his feet, beaming. */
clips.offered = mk(1.6, { hold: true, from: endPose({ rest, clips }, "sulk"), shake: [{ p: "y", t0: 1.36, t1: 1.6, amp: 2.5, hz: 5 }] }, [
	[0, { ...sit }],
	[0.14, { px: -0.95, py: -0.5, lidL: 0.3, lidR: 0.3 }, "out"],
	[0.16, pin("bend", "droop", "br", "bx", "bLy", "bRy", "bLr", "bRr", "mst", "sy", "sx")],
	[0.4, { bend: -4, droop: 0.45, br: 3, bx: 8, sy: 0.96, sx: 1.02, bLy: 3, bRy: -12, bLr: 12, bRr: 6, mst: -18, mw: 16, mc: -0.3 }, "inOut"],
	[0.5, { px: -0.95, py: -0.5 }], [0.58, { px: 0.8, py: 0 }, "out"], [0.74, { px: 0.8, py: 0 }], [0.82, { px: -0.95, py: -0.45 }, "out"],
	[0.5, pin("aLx", "aLy", "hLr", "aLs")], [0.55, { aLf: 1 }], [0.8, { ...L(122, 238, -12, 1) }, "backOut"],
	[0.84, pin("sy", "sx", "bend", "droop", "mst", "lidL", "lidR", "by", "bx", "br", "bLy", "bRy", "bLr", "bRr", "mo", "mw", "mc", "low", "pr", "blush", "capeLift", "fLx", "fLr", "fRx", "fRr", "aRx", "aRy", "hRr", "aRs", "y")],
	[0.98, { sy: 0.84, sx: 1.12, bend: -8, droop: 0.6, lidL: 1, lidR: 1, low: 0.3, mw: 24, mc: 0.6, bLy: -4, bRy: -8, bLr: -6, bRr: 8, ...L(126, 246, -8, 1) }, "inOut"], [1.0, { aLf: 0 }],
	[0.98, pin("fLx", "fLr", "fRx", "fRr", "fLy", "fRy", "by", "y", "capeLift", "aRx", "aRy", "hRr", "aRs", "blush", "pr", "br", "bx")],
	[1.1, { by: 0, y: -30, sy: 1.14, sx: 0.89, bend: 2, droop: -0.35, br: -2, bx: -6, mst: 14, lidL: 0, lidR: 0, low: 0.15, pr: 0.62, px: -0.8, py: -0.3, mo: 0.9, mw: 40, mc: 1, teeth: 0, ...UP, blush: 0.8, ...L(34, 196, -160), ...R(368, 130, -70), fLx: 156, fLr: 20, fRx: 254, fRr: -22, fLy: 352, fRy: 350, capeLift: 0 }, "out"],
	[1.04, { fF: 0 }], [1.1, { hL: H.flat, hR: H.splay, gleam: 0 }],
	[1.24, { y: 0, sy: 1.04, sx: 0.97, fLy: 360, fRy: 360, fLr: 0, fRr: 0 }, "in"],
	[1.3, { sy: 0.88, sx: 1.12, droop: 0.2, mst: -6, bend: -12, gleam: 1 }, "out"],
	[1.44, { sy: 1.03, sx: 0.98, droop: -0.1, mst: 7, bend: -10, br: -4, bx: -10, ...L(32, 206, -165), ...R(364, 150, -70), mo: 0.7, low: 0.3, gleam: 0 }],
	[1.6, { sy: 1, sx: 1, mst: 5, bend: -11, br: -4.5, bx: -11, ...L(30, 208, -165), ...R(362, 154, -70) }],
]);

export default { id: "king", name: "The King of Crowns", color: C.red, view: [400, 400], rest, draw, clips };
