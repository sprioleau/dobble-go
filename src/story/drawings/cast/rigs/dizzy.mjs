/* Dizzy, first boss. A pink glazed donut on roller skates (symbol 28): show-off roller disco diva, never still. Power: Spin cycle.
   One idea: a round body that really turns (the face and sprinkles travel round it), long lashes, leg warmers. Loose part: the glaze. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { wear, worn, onLimb } from "./_wear.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";

const DO = C.orange, DO_L = "#ffc23d", DO_D = "#e39200", DO_DD = "#b87400", BOW = C.lilac, BOW_D = "#a986f0", GL = C.pink, GL_D = "#ff9ccb", LID = C.lilac;
const H = K.HAND, PIV = [200, 360], CX = 200, CY = 157, R = 94, rad = (d) => d * Math.PI / 180;

const DZ_AS = 1, DZ_HR = 20;
export const rest = {
	x: 0, y: 0, r: 0, tumble: 0,
	bx: 0, by: 0, br: -6, sx: 1, sy: 1, turn: -9,          // turn: the body turns round its upright axis (deg); 360 is a full pirouette
	aLx: 78, aLy: 108, aLs: -1, aLf: 0, hL: H.flat, hLr: -38,
	aRx: 342, aRy: 132, aRs: DZ_AS, aRf: 0, hR: H.flat, hRr: DZ_HR,
	fLx: 162, fLy: 360, fLr: 0, fRx: 270, fRy: 330, fRr: -32, kL: 1, kR: -1,
	faceY: 0, eLx: 0, eLy: 0, eRx: 0, eRy: 0, lidL: 0.12, lidR: 0.12, low: 0, px: -0.4, py: 0.1, cross: 0, pr: 0.54, lash: 1,
	bLy: -3, bLr: 8, bRy: -7, bRr: 2, mw: 46, mo: 0.22, mc: 0.95, ms: -0.4, teeth: 1, mx: 0, my: 0, blush: 0.8,
	gw: 0, gl: 0, bow: 0, hAbs: 0, gLb: 0,                           // loose parts: glaze swing and stretch, bow tilt. hAbs 1: hLr / hRr are angles on screen
	dizzy: 0, spin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0,
	sw: 0, swA: 0, sw2: 0, wheel: 0,
	outfit: 0,                                       // 0 her own bow, 1 roller derby, 2 disco star
};
const SPR = [[150, -56, -40, 1], [4, -72, 5, 2], [70, -44, 60, 3], [62, -24, -20, 0], [68, 14, 80, 1], [-66, 26, 10, 2], [-46, 52, -55, 3], [50, 46, 35, 2], [8, 66, 80, 0], [-20, 62, 20, 1], [30, 64, -30, 3], [-70, -6, 70, 0],
	[110, -50, 20, 1], [140, -10, 70, 2], [165, 40, -30, 0], [195, -60, 40, 3], [215, 10, -60, 1], [240, 50, 10, 2], [265, -30, 50, 0], [285, 30, -10, 3], [180, 62, 0, 2], [125, 30, 45, 3], [230, -44, 0, 0], [262, -58, 30, 1]];
const SPR_C = [K.WHITE, C.blue, C.yellow, C.green];

/* skates per outfit; {} is the skate as it always was */
const SKATES = [{}, { trim: C.blue, wheel: C.red, wheelDark: "#c04a1c", warmer: C.yellow, warmerDark: "#e0b400", stop: C.blue }, { boot: C.yellow, trim: C.red, wheel: C.pink, wheelDark: "#ff7fbb", warmer: "#ff8fc8", warmerDark: "#f068ac" }];

function draw(p) {
	const [own, w1, w2] = worn(p.outfit);
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy }, toRoot = K.through(...PIV, body);
	const at = (dy) => Math.sqrt(Math.max(0, 76 * 76 - dy * dy)), lon = (deg, rr = 76) => { const a = rad(deg + p.turn), c = Math.cos(a); return { x: CX + rr * Math.sin(a), c, k: Math.max(0.05, c), op: K.clamp(c * 6) }; };
	/* legs and skates */
	const roll = (x) => x * 360 / (2 * Math.PI * 8.5);
	const feet = [[p.fLx, p.fLy, { r: p.fLr, flip: -1, roll: -roll(p.fLx + p.x) - p.wheel }, [183, 244], p.kL], [p.fRx, p.fRy, { r: p.fRr, flip: 1, roll: roll(p.fRx + p.x) + p.wheel * 0.8 }, [217, 244], p.kR]];
	let legs = "", skates = "", pads = "";
	for (const [fx, fy, o, hip, side] of feet) { const a = K.skateAnkle(fx, fy, o), h = toRoot(...hip), leg = K.limb(h[0], h[1], a[0], a[1], { len: 56, side, width: 11, color: DO, end: K.intoShoe(o) }).svg, kn = onLimb(leg, 0.6); legs += leg; skates += K.skate(fx, fy, { ...o, ...SKATES[w1 ? 1 : w2 ? 2 : 0] });
		pads += shape(K.ell(kn.x, kn.y, 11, 13.5, kn.a), C.blue, { inside: `<path d="${K.ell(kn.x, kn.y, 5, 7, kn.a)}" fill="${K.WHITE}"/>` }); }
	/* arms */
	const armL = K.limb(CX - 84, 172, p.aLx, p.aLy, { len: 84, side: p.aLs, color: DO }), armR = K.limb(CX + 84, 172, p.aRx, p.aRy, { len: 84, side: p.aRs, color: DO });
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	if (globalThis.__J) { globalThis.__J.L = ((d) => Math.abs(((d + 180) % 360 + 360) % 360 - 180))(p.hAbs ? p.hLr - armL.angle : p.hLr); globalThis.__J.R = ((d) => Math.abs(((d + 180) % 360 + 360) % 360 - 180))(p.hAbs ? p.hRr - armR.angle : p.hRr); }
	const gL = K.glove(p.aLx, p.aLy, { r: (p.hAbs ? 0 : armL.angle) + p.hLr, flip: -1, hand: p.hL }), gR = K.glove(p.aRx, p.aRy, { r: (p.hAbs ? 0 : armR.angle) + p.hRr, flip: 1, hand: p.hR });
	/* the hole goes right through: every body shape carries it as a reversed sub-path, so the world shows through. It sits where a nose would. */
	const ha = rad(p.turn), hc = Math.cos(ha), hk = Math.max(0.06, Math.abs(hc)), hx = CX + at(21) * Math.sin(ha) * (hc < 0 ? -1 : 1), hy = CY + 21, hrx = 12.5 * hk, hry = 11.5;
	const holeD = K.ell(hx, hy, hrx, -hry), rim = `<path d="${K.ell(hx, hy, hrx + 0.5, hry + 0.5)}${K.ell(hx, hy + 4, hrx * 0.84, -(hry - 4.5))}" fill="${DO_DD}"/>`;
	/* bow: sits on top behind the dough, tilts with a lag */
	const ba = rad(26 + p.turn), bk = 0.45 + 0.55 * Math.abs(Math.cos(ba)), bf = K.place({ x: CX + 34 * Math.sin(ba), y: CY - R + 7, r: 12 * Math.sin(ba) + p.bow }), bw = (x, y) => bf(x * bk, y);
	const loop = (sg) => K.tp(bw, `M0 -2C${-10 * sg} -26 ${-36 * sg} -34 ${-40 * sg} -14C${-42 * sg} 2 ${-18 * sg} 6 0 -2Z`);
	const bowS = shape(loop(1), BOW, { inside: `<path d="${K.tp(bw, "M-44 -4C-30 -2 -14 0 0 -2L0 12L-44 12Z")}" fill="${BOW_D}"/>` }) + shape(loop(-1), BOW, { inside: `<path d="${K.tp(bw, "M44 -4C30 -2 14 0 0 -2L0 12L44 12Z")}" fill="${BOW_D}"/>` })
		+ line(K.tp(bw, "M-8 -8C-16 -14 -24 -16 -30 -15M8 -8C16 -14 24 -16 30 -15")) + shape(K.tp(bw, K.ell(0, -5, 7.5, 9)), BOW);
	/* dough and glaze */
	const dough = K.ell(CX, CY, R, R) + holeD;
	const pts = []; for (let i = 0; i < 40; i++) { const th = i / 40 * Math.PI * 2, down = Math.pow(Math.max(0, Math.sin(th)), 0.7), a = th + rad(p.gw) * down * 0.9, wv = 0.5 + 0.5 * Math.sin(10 * th + 1.9), rr = 78.5 + 2.2 * (wv - 0.5) + down * (1.5 + (10.5 + p.gl) * wv * (0.75 + 0.25 * Math.sin(3 * th))); pts.push([CX + rr * Math.cos(a), CY + rr * Math.sin(a)]); }
	const glazeD = K.blob(pts) + holeD;
	let spr = ""; for (const [deg, dy, rot, c] of SPR) { const half = Math.sqrt(Math.max(0, 73 * 73 - dy * dy)), q = lon(deg, half), dx = 4.6 * Math.cos(rad(rot)) * q.k, sy = 4.6 * Math.sin(rad(rot)); spr += `<path d="M${n(q.x - dx)} ${n(CY + dy - sy)}L${n(q.x + dx)} ${n(CY + dy + sy)}" fill="none" stroke="${SPR_C[c]}" stroke-width="4.4" stroke-linecap="round" opacity="${n(K.clamp(q.c * 6 - 1.5))}"/>`; }
	const glaze = shape(glazeD, GL, { line: IN, inside: `<path d="M${CX + 20} ${CY + 100}C${CX + 66} ${CY + 70} ${CX + 82} ${CY + 20} ${CX + 74} ${CY - 40}L${CX + 120} ${CY - 40}L${CX + 120} ${CY + 100}Z" fill="${GL_D}"/><path d="M${CX - 68} ${CY - 20}C${CX - 64} ${CY - 42} ${CX - 52} ${CY - 56} ${CX - 36} ${CY - 64}" fill="none" stroke="${K.WHITE}" stroke-width="7" stroke-linecap="round" opacity="0.9"/>` + spr });
	/* her back: plain dough, the glaze only shows as an edge wrapping round */
	const backS = `<g opacity="${n(K.clamp(-hc * 7))}">` + shape(K.ell(CX, CY, 69, 69) + holeD, DO_L, { line: IN, inside: `<path d="M${CX - 10} ${CY + 90}C${CX + 44} ${CY + 66} ${CX + 70} ${CY + 16} ${CX + 62} ${CY - 50}L${CX + 110} ${CY - 50}L${CX + 110} ${CY + 90}Z" fill="${DO}"/><path d="${K.ell(CX - 30, CY - 28, 6, 4.5)}${K.ell(CX + 22, CY - 40, 4.5, 3.5)}${K.ell(CX - 38, CY + 26, 5, 4)}${K.ell(CX + 34, CY + 38, 6, 4.5)}" fill="${DO_D}"/>` }) + `</g>`;
	/* face */
	const eq = [lon(-16 + p.eLx, at(-17 + p.eLy)), lon(16 + p.eRx, at(-17 + p.eRy))], ey = CY - 17 + p.faceY, mq = lon(p.mx * 0.7, at(53 + p.my) * 0.96), cq = [lon(-31), lon(31)];
	const browY = (y) => (own ? y : Math.max(y, 102));   // brows stay clear of the helmet rim and the glasses
	const eyeO = { skin: LID, low: p.low, py: p.py, pr: p.pr, dizzy: p.dizzy, ry: 27 };
	const face = K.cheek(cq[0].x, ey + 46, { op: p.blush * cq[0].op * 0.8, rx: 10 * cq[0].k, ry: 6.5, color: "#ff6fae" }) + K.cheek(cq[1].x, ey + 46, { op: p.blush * cq[1].op * 0.8, rx: 10 * cq[1].k, ry: 6.5, color: "#ff6fae" })
		+ K.eye(eq[0].x, ey + p.eLy, { ...eyeO, rx: 20 * eq[0].k, lid: p.lidL, px: p.px + p.cross, lash: p.lash * K.clamp((eq[0].c - 0.62) * 6), side: -1, spin: p.spin, op: eq[0].op })
		+ K.eye(eq[1].x, ey + p.eRy, { ...eyeO, rx: 20 * eq[1].k, lid: p.lidR, px: p.px - p.cross, lash: p.lash * K.clamp((eq[1].c - 0.62) * 6), side: 1, spin: p.spin + 140, op: eq[1].op })
		+ K.brow(eq[0].x, browY(ey - 37 + p.eLy + p.bLy), { w: 26 * eq[0].k, r: p.bLr, arch: 5, thick: 4.5, op: eq[0].op }) + K.brow(eq[1].x, browY(ey - 37 + p.eRy + p.bRy), { w: 26 * eq[1].k, r: p.bRr, arch: 5, thick: 4.5, op: eq[1].op })
		+ K.mouth(mq.x, CY + 53 + p.faceY + p.my, { w: p.mw * mq.k, open: p.mo, curve: p.mc, skew: p.ms, teeth: p.teeth, op: mq.op, drop: 26 });
	/* outfit 1: derby helmet. outfit 2: star glasses pushed up on her head and a cape that hangs down whichever way up she is */
	const wx = (x, y) => [CX + x, y], hs = lon(0, 78), hf = K.clamp(hc * 6);
	const helmet = shape(K.tp(wx, "M-91 121C-99 76 -58 50 0 50C58 50 99 76 91 121C89 128 82 127 79 121C66 97 38 87 0 87C-38 87 -66 97 -79 121C-82 127 -89 128 -91 121Z"), C.blue, { inside: `<path d="${K.tp(wx, "M34 40L110 40L110 140L82 140C84 106 66 74 34 58Z")}" fill="#1f5fe0"/><path d="${K.tp(wx, "M-100 128C-84 92 -50 79 0 79C50 79 84 92 100 128L80 130C64 97 40 87 0 87C-40 87 -64 97 -80 130Z")}" fill="${C.yellow}"/><path d="${K.tp(wx, "M-74 84C-66 73 -56 66 -44 61")}" fill="none" stroke="#8fb6ff" stroke-width="6" stroke-linecap="round"/>` })
		+ `<g opacity="${n(hf)}">` + K.star(hs.x * 0.75 + CX * 0.25, 67, 13, { color: K.WHITE }) + `</g>`;
	const down = Math.cos(rad(p.tumble + p.r + p.br)), hang = down > 0 ? down : down * 0.28, capeK = 0.72 + 0.28 * Math.abs(hc), cs = p.gw * 0.55;
	const cw = (x, y) => { const t = Math.max(0, (y - 100) / 184); return [CX + x * (hang < 0.5 && y < 90 ? 0.78 + 0.44 * Math.max(0, hang) : 1) * capeK * (1 + (1 - Math.abs(hang)) * 0.12 * t) + cs * t * t, y > 100 ? 100 + (y - 100) * hang : y]; };
	const capeD = K.tp(cw, "M0 92L-64 84C-78 66 -106 58 -114 74C-120 90 -100 108 -104 150C-108 200 -122 244 -126 280C-106 296 -86 294 -66 282C-46 296 -22 296 0 284C22 296 46 296 66 282C86 294 106 296 126 280C122 244 108 200 104 150C100 108 120 90 114 74C106 58 78 66 64 84Z");
	/* mirror-ball tiles, bent with the cloth */
	const tile = (pick) => { let d = ""; for (let r = 0; r < 16; r++) for (let c = -9; c < 9; c++) if (pick(((c * 7 + r * 5 + r * r) % 9 + 9) % 9)) { const y = 60 + r * 15, s0 = 13 + r * 0.45, s1 = 13.45 + r * 0.45; d += `M${c * s0} ${y}L${(c + 1) * s0} ${y}L${(c + 1) * s1} ${y + 15}L${c * s1} ${y + 15}Z`; } return K.tp(cw, d); };
	const mirror = `<path d="${tile((k) => k === 0 || k === 4)}" fill="${K.WHITE}"/><path d="${tile((k) => k === 2 || k === 7)}" fill="#b3bdd6"/><path d="${tile(() => true)}" fill="none" stroke="#8f9cc0" stroke-width="1.3" stroke-linejoin="round"/>`;
	const shine = `<path d="${capeD}" fill="none" stroke="#ff3f9b" stroke-width="15" stroke-linejoin="round"/>` + [[-100, 178, 15], [-88, 252, 12], [98, 200, 13], [104, 262, 16], [30, 266, 12]].map(([x, y, r]) => K.glint(...cw(x, y), { t: 1, R: r })).join("");
	const cape = shape(capeD, "#d6dceb", { inside: mirror + `<path d="${K.tp(cw, "M60 60L140 60L140 310L84 310C96 230 92 150 60 60Z")}" fill="#2b3f8a" opacity="0.2"/>` + shine });
	const capeB = `<g opacity="${hc < -0.07 ? 1 : 0}">` + shape(capeD, "#cdd6ee", { inside: mirror + `<path d="${K.tp(cw, "M-60 120C-66 180 -74 230 -80 280M0 120L0 284M60 120C66 180 74 230 80 280")}" fill="none" stroke="#7f8fbd" stroke-width="${IN}"/>` + shine }) + `</g>`;
	const sq = [lon(-25, 72), lon(25, 72)], star5 = (q, r, R) => { let d = ""; for (let i = 0; i < 10; i++) { const a = rad(r - 90 + i * 36), k = i % 2 ? R * 0.58 : R; d += (i ? "L" : "M") + `${n(q.x + k * Math.cos(a) * Math.max(0.3, q.k))} ${n(62 + k * Math.sin(a))}`; } return d + "Z"; };
	const shades = `<g opacity="${hc > 0.08 ? 1 : 0}">` + sq.map((q, i) => shape(star5(q, i ? 10 : -10, 34), C.yellow, { inside: `<path d="${star5(q, i ? 10 : -10, 21)}" fill="${INK}"/><path d="M${n(q.x - 8)} 65L${n(q.x)} 55" fill="none" stroke="${K.WHITE}" stroke-width="3" stroke-linecap="round"/>` })).join("") + `</g>`;
	const zap = `<g opacity="${n(p.zap)}"><path d="${dough}" fill="${INK}"/><path d="${K.ell(CX, CY, 58, 58)}${K.ell(hx, hy, hrx + 9, hry + 9)}" fill="none" stroke="${C.cream}" stroke-width="${OUT}"/></g>`;
	const bodyG = joint(...PIV, body,
		layer(armL.to((p.hAbs ? 0 : armL.angle) + p.hLr), 1 - p.aLf) + layer(gL, p.gLb) + layer(armR.to((p.hAbs ? 0 : armR.angle) + p.hRr), 1 - p.aRf) + wear(bowS, own) + rim
		+ shape(dough, DO, { inside: `<path d="M${CX - 10} ${CY + 110}C${CX + 60} ${CY + 80} ${CX + 92} ${CY + 20} ${CX + 82} ${CY - 60}L${CX + 130} ${CY - 60}L${CX + 130} ${CY + 110}Z" fill="${DO_D}"/>` })
		+ glaze + backS + zap + wear(helmet, w1) + wear(shades + capeB, w2) + face + layer(armL.to((p.hAbs ? 0 : armL.angle) + p.hLr), p.aLf) + layer(armR.to((p.hAbs ? 0 : armR.angle) + p.hRr), p.aRf) + layer(gL, 1 - p.gLb) + gR);
	const top = toRoot(CX, CY - R), cx = 200 + p.x, cy = 360 + p.y;
	const fx = K.swoosh(cx + p.bx, cy - 272 + p.by, { r: 122, ry: 22, a0: p.swA, a1: p.swA + 150, op: p.sw, width: 20 }) + K.swoosh(cx + p.bx, cy - 96 + p.by, { r: 128, ry: 24, a0: p.swA + 170, a1: p.swA + 330, op: p.sw2, width: 20 })
		+ K.orbit(top[0] + p.x, top[1] + p.y - 4, { op: p.stars, phase: p.starP, rx: 70 }) + K.zzz(top[0] + p.x - 70, top[1] + p.y + 6, { op: p.zzz, t: p.zt, color: "#fff3d6", dir: -1 })
		+ K.sparks(cx, cy - 190, { op: p.sparks, phase: p.sparkP, r: 140, ry: 140 }) + K.qmark(top[0] + p.x - 112, top[1] + p.y - 6, { op: p.q, s: 1.8, r: -14 });
	return K.shadow(200 + p.x + p.bx * 0.4, 361, { rx: 84, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 200, { r: p.tumble }, wear(joint(...PIV, body, cape), w2) + legs + wear(pads, w1) + skates + bodyG)) + fx;
}

/* ---------- clips ---------- */
const spring = {
	gw: { drive: (p) => p.x + p.bx + p.br * 3, k: 150, c: 6, gain: 2.2, max: 34 },
	gl: { drive: (p) => p.y + p.by, k: 180, c: 7, gain: 0.7, max: 12 },
	bow: { drive: (p) => p.x + p.bx + p.br * 3 + 0.5 * (p.y + p.by), k: 120, c: 5.5, gain: -2.6, max: 46 },
};
const step = ["hL", "hR", "aLf", "aRf", "hAbs", "gLb"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL, b = a) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: b, lidR: b }, "out"]];
const flick = (p, t0, t1, every = 0.067) => { const rows = []; let on = 1; for (let t = t0; t < t1 - 1e-6; t += every, on = 1 - on) rows.push([+t.toFixed(3), { [p]: on }, "hold"]); rows.push([t1, { [p]: 0 }, "hold"]); return rows; };
const HP = Math.PI / 2, clips = {};

/* She never stands: she glides on one skate, the other leg kicked up behind, arms out like a figure skater, drifting left and right.
   Quirk: mid-glide she turns her head away, eyes shut, soaking up the applause, then flutters her lashes at you. */
clips.idle = mk(2.4, { loop: true }, [
	[0, { x: 0, bx: 0, br: -6, sy: 1, sx: 1, fRx: 270, fRy: 330, fRr: -32, hLr: -38, aLx: 78, aLy: 108, aRx: 342, aRy: 132 }],
	[0.6, { x: -14, bx: 5, br: -10, sy: 1.02, sx: 0.98, fRx: 278, fRy: 321, fRr: -42, aLx: 72, aLy: 100, aRx: 346, aRy: 122 }],
	[1.2, { sy: 1, sx: 1, fRx: 270, fRy: 330, fRr: -32, aLx: 80, aLy: 110, aRx: 342, aRy: 134 }],
	[1.8, { x: 12, bx: -5, br: -1, sy: 1.02, sx: 0.98, fRx: 262, fRy: 338, fRr: -24, aLx: 84, aLy: 116, aRx: 338, aRy: 144 }],
	[0, { wheel: 0 }], [0.6, { wheel: -40 }], [1.8, { wheel: 36 }],
	[0.15, { hLr: -16 }], [0.3, { hLr: -48 }], [0.45, { hLr: -18 }], [0.6, { hLr: -38 }],
	...blink(0.5),
	[1.2, { turn: -9, faceY: 0, bLy: -3, bRy: -7, mo: 0.22, mw: 46 }], [1.3, { lidL: 0.12, lidR: 0.12 }],
	[1.48, { turn: 16, lidL: 1, lidR: 1, faceY: -3, bLy: -7, bRy: -11, mo: 0, mw: 32 }, "inOut"], [1.86, { turn: 16, lidL: 1, lidR: 1, faceY: -3 }],
	[2.12, { turn: -9, lidL: 0.12, lidR: 0.12, faceY: 0, bLy: -3, bRy: -7, mo: 0.22, mw: 46 }, "inOut"],
	[2.18, { lidL: 1, lidR: 1 }], [2.24, { lidL: 0.12, lidR: 0.12 }], [2.3, { lidL: 1, lidR: 1 }], [2.36, { lidL: 0.12, lidR: 0.12 }],
]);

/* Spin cycle: she coils the other way (never past three-quarter, so the face stays whole), fist on hip, one finger twirling overhead while wind rings gather. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.55, t1: 1, amp: 1.4, hz: 15, grow: 1 }, { p: "aRx", t0: 0.5, t1: 1, amp: 12, hz: 3 }, { p: "aRy", t0: 0.5, t1: 1, amp: 6, hz: 3, phase: HP }] }, [
	[0.1, { turn: -22, bx: -6, sy: 0.97, sx: 1.03, aLx: 70, aLy: 120 }],
	[0.2, { hL: H.fist, hR: H.splay, lidL: 0.12, lidR: 0.12, mo: 0, mc: 0.8, mw: 44, teeth: 0, bLr: 12, bRr: 4, bLy: 0, bRy: -5, px: -0.4, sw: 0, sw2: 0, swA: 0, aRx: 300, aRy: 214 }], [0.34, { aRx: 338, aRy: 140 }],
	[0.5, { turn: 28, bx: 12, br: 7, sy: 0.9, sx: 1.1, aLx: 134, aLy: 240, hLr: 40, aLs: -1, aRx: 300, aRy: 56, hRr: 0, aRs: 0.5, fLx: 178, fLy: 352, fLr: -24, fRx: 238, fRy: 360, fRr: 0,
		px: -1, py: 0.1, lidL: 0.45, lidR: 0.45, low: 0.2, bLr: 14, bRr: -12, bLy: 4, bRy: 3, mo: 0.3, mc: 1, teeth: 1, mw: 48, ms: -0.5 }, "backOut"],
	[0.75, { sw: 0.6, sw2: 0.6 }],
	[1.0, { turn: 34, sy: 0.87, sx: 1.13, bx: 16, br: 9, swA: 150 }],
]);

clips.attack = mk(0.9, { from: endPose({ rest, clips }, "windup") }, [
	[0, { swA: 150 }],
	[0.08, { turn: -60, sy: 1.1, sx: 0.92, bx: 0, br: 0, y: -6, x: 0, aLx: 70, aLy: 170, aRx: 330, aRy: 170, fLx: 190, fRx: 212, fLy: 360, fLr: 0, sw: 1, sw2: 1, lidL: 1, lidR: 1, low: 0, mo: 0.2, mc: 1, teeth: 0, mw: 40, hL: H.flat, hR: H.flat, hLr: 0, hRr: 0, bLy: -4, bRy: -8, bLr: 12, bRr: 4 }, "in"],
	[0.2, { aLx: 168, aLy: 34, aRx: 232, aRy: 34, aLs: -0.4, aRs: 0.4 }],
	[0.4, { turn: [-960, "line"], x: -30, aLx: 168, aLy: 34, aRx: 232, aRy: 34, sw: 1, sw2: 1, y: -6 }],
	[0.52, { turn: [-1089, "out"], x: -34, y: 0, sy: 0.94, sx: 1.06, bx: -12, br: -8, aLx: 56, aLy: 150, hL: H.point, aLs: -0.2, aRx: 296, aRy: 58, hR: H.splay, fLx: 148, fRx: 272, sw: 0, sw2: 0, lidL: 0.3, lidR: 1, mo: 0.6, mc: 1, teeth: 1, mw: 46, px: -0.8 }],
	[0.54, { turn: -9 }, "hold"], [0.56, { swA: -900 }, "line"], [0.6, { swA: 0 }, "hold"],
	[0.6, { sy: 1.04, sx: 0.97, bx: -8 }], [0.66, { sy: 1, sx: 1, x: -34, bx: -10, br: -8, aLx: 56, aLy: 150, aRx: 296, aRy: 58, lidR: 1, lidL: 0.3, mo: 0.6, mw: 46, teeth: 1, fLx: 148, fRx: 272, px: -0.8 }],
	[0.69, { hL: H.flat }], [0.76, { hR: H.flat }],
	[0.8, { x: 5, bx: 5, br: 1, aLx: 88, aLy: 98, hLr: -44, aLs: -1, aRx: 340, aRy: 144, hRr: 0, aRs: -1, fLx: 164, fRx: 272, sy: 0.98, sx: 1.02, lidR: 0.3, mo: 0, mw: 46, teeth: 0 }],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: 8, br: 5, sx: 0.88, sy: 1.13, lidL: 1, lidR: 1, low: 0.35, mo: 0.45, mw: 24, mc: -0.5, ms: 0, bLr: -14, bRr: 16, bLy: -5, bRy: -8, aLx: 64, aLy: 150, hL: H.splay, hLr: 0, aRx: 334, aRy: 160, hR: H.splay, aRs: 0.4 }, "out"],
	[0.18, { x: 16, bx: 16, br: 12, sx: 1.05, sy: 0.95, fRx: 292, fLy: 357, fLx: 172, fLr: 22, aLx: 80, aLy: 120, aRx: 336, aRy: 130 }],
	[0.32, { x: 20, bx: -4, br: -5, sx: 1, sy: 1, fRx: 278, fLy: 360, fLx: 162, fLr: 0, lidL: 0.2, lidR: 0.2, low: 0.15, bLr: 22, bRr: -18, bLy: 7, bRy: 5, mo: 0, mw: 22, mc: -0.9, aLx: 86, aLy: 150, aRx: 326, aRy: 206, aRs: -0.5 }],
	[0.46, { x: 8, fRx: 270, hL: H.flat, hR: H.flat, aLx: 78, aLy: 108, hLr: -38, aRx: 342, aRy: 132, aRs: -1 }],
]);

/* her own trick, used on her: she LOVES the first turns (arms up, eyes shut), then it goes too fast and her eyes pop open. She is facing front again by 0.8 s
   and staggers for a good half second with swirl eyes, skates sliding out from under her, before she shakes it off and strikes her pose. */
clips.hitSpin = mk(1.5, { shake: [{ p: "aLy", t0: 0.46, t1: 0.8, amp: 14, hz: 6 }, { p: "aRy", t0: 0.46, t1: 0.8, amp: 14, hz: 6, phase: 3 }] }, [
	[0.08, { turn: -28, sy: 1.08, sx: 0.93, y: -5, aLx: 168, aLy: 36, aRx: 232, aRy: 36, hL: H.flat, hR: H.flat, hLr: 0, hRr: 0, aLs: -0.4, aRs: 0.4, fLx: 190, fRx: 212, fRy: 360, fRr: 0, lidL: 1, lidR: 1, mc: 1, mw: 40, bLy: -4, bRy: -8, br: 0, sw: 0, sw2: 0, swA: 0 }],
	[0.16, { sw: 0.9, sw2: 0.9 }], [0.4, { lidL: 1, lidR: 1, aLx: 168, aLy: 36, aRx: 232, aRy: 36, fLx: 190, fRx: 212, mo: 0, ...pin("ms", "bLr", "bRr", "pr", "bLy", "bRy", "mw", "mc") }],
	[0.46, { lidL: 0, lidR: 0, pr: 0.34, mo: 0.85, mw: 28, mc: 0, bLy: -10, bRy: -13, aLx: 60, aLy: 140, aRx: 340, aRy: 146, hL: H.splay, hR: H.splay, fLx: 176, fRx: 226, y: -2 }],
	[0.52, { turn: [860, "line"] }], [0.74, { sw: 0.9, sw2: 0.9 }],
	[0.8, { turn: [1071, "out"], swA: [1200, "line"], y: 0, sy: 0.92, sx: 1.08, sw: 0, sw2: 0, aLx: 60, aLy: 140, aRx: 340, aRy: 146, fLx: 168, fRx: 236, by: 0, br: 0, bx: 0, stars: 0, starP: 0, mo: 0.85, pr: 0.34, ...pin("fRy", "fRr", "ms", "bLr", "bRr", "spin") }],
	[0.81, { turn: -9, swA: 0, dizzy: 1, stars: 1 }, "hold"],
	[0.92, { fLx: 128, fRx: 284, by: 18, br: 9, bx: 10, sy: 1, sx: 1, aLx: 70, aLy: 96, aRx: 342, aRy: 200, mo: 0.3, mw: 34, mc: -0.2, ms: 1, bLr: -12, bRr: 14 }, "out"],
	[1.06, { fLx: 146, fRx: 262, by: 8, br: -10, bx: -12, aLx: 56, aLy: 206, aRx: 330, aRy: 92, ms: -1 }],
	[1.2, { fLx: 120, fRx: 280, by: 20, br: 7, bx: 8, aLx: 74, aLy: 110, aRx: 344, aRy: 196, ms: 1 }],
	[1.32, { fLx: 150, fRx: 256, by: 6, br: -4, bx: -3, aLx: 84, aLy: 190, aRx: 318, aRy: 180, starP: 380, spin: -700, mo: 0.2 }],
	[1.34, { dizzy: 0, stars: 0, lidL: 1, lidR: 1 }, "hold"], [1.36, { spin: 0, starP: 0 }, "hold"], [1.4, { lidL: 1, lidR: 1, pr: 0.54 }], [1.42, { hL: H.flat, hR: H.flat }],
]);

clips.hitBlink = mk(1.5, {}, [
	[0.12, { aLf: 1 }], [0.74, { aLf: 0 }],   // the yawning hand keeps its arm
	[0.22, { aLx: 152, aLy: 218, hLr: -98, aLs: 0.8 }, "out"],
	[0.3, { lidL: 0.8, lidR: 0.85, bLr: -8, bRr: 14, bLy: -3, bRy: -6, br: -7, bx: -3, sy: 1.03, sx: 0.97, aLx: 152, aLy: 218, hLr: -98, aLs: 0.8, mo: 0.8, mw: 24, mc: 0, ms: 0, faceY: -3, px: -0.2, py: 0.3 }],
	[0.65, { mo: 0.8, lidL: 1, lidR: 1, aLx: 152, aLy: 218, faceY: -3 }],
	[0.8, { mo: 0, mw: 30, mc: 0.3, aLx: 96, aLy: 244, hLr: 0, aLs: 0.8, faceY: 0, br: -7, bx: -3, by: 0, fLx: 162, fRx: 270, fRy: 330, fRr: -32, aRx: 342, aRy: 132 }],
	[0.6, { zzz: 0, zt: 0 }], [0.75, { zzz: 1 }], [1.05, { zzz: 1, zt: 1 }, "line"], [1.1, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.05, pin("pr", "aRs", "lidL", "lidR", "bLy", "bRy", "mo", "mw", "mc", "hLr")],
	[1.05, { br: -13, bx: -6, by: 24, sy: 0.96, sx: 1.04, fLx: 124, fRx: 286, fRy: 360, fRr: 0, aLx: 92, aLy: 262, aRx: 304, aRy: 262, hR: H.open }, "in"],
	[1.12, { lidL: 0, lidR: 0, pr: 0.34, bLy: -9, bRy: -12, mo: 0.5, mw: 26, mc: -0.3, aLx: 66, aLy: 110, aRx: 334, aRy: 112, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aRs: 0.4, aLs: -1, by: 27, br: 6 }, "out"],
	[1.2, { fLx: 150, fRx: 262, by: 10 }], [1.27, { fLx: 138, fRx: 252, by: 12 }], [1.34, { fLx: 166, fRx: 240, by: 2, br: -3, fRy: 360, fRr: 0 }],
	[1.42, { fLx: 162, fRx: 270, fRy: 330, fRr: -32, by: 0, lidL: 0.12, lidR: 0.12, pr: 0.54, mo: 0, mc: 0.6, mw: 40, aLx: 78, aLy: 108, aRx: 342, aRy: 132, hL: H.flat, hR: H.flat, hLr: -38, aRs: -1 }],
]);

/* Swap: eyes drop under the hole, the mouth pops up on her forehead and squeals "?!" while the eyes stare up at it. She shrugs, skates skittering. */
clips.hitSwap = mk(1.4, { shake: [{ p: "bx", t0: 0.5, t1: 0.9, amp: 3.5, hz: 10 }, { p: "fLx", t0: 0.5, t1: 0.9, amp: 4, hz: 10 }, { p: "fRx", t0: 0.5, t1: 0.9, amp: 4, hz: 10, phase: 3 }] }, [
	[0.1, { sy: 0.94, sx: 1.06, lidL: 1, lidR: 1, mw: 28, mc: 0, ms: 0, mo: 0, teeth: 0, eLy: 0, eRy: 0, my: 0, eLx: 0, eRx: 0 }],
	[0.133, { eLy: 68, eRy: 68, my: -72, eLx: -15, eRx: 15 }, "hold"], [0.15, { lidL: 1, lidR: 1, mw: 28, mo: 0, teeth: 0 }],
	[0.2, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, mw: 52, mo: 0.75, mc: -0.1, teeth: 1, pr: 0.4, py: -0.2, px: 0, bLy: -2, bRy: -4, bLr: -12, bRr: 14 }, "backOut"],
	[0.26, { q: 0, sy: 1, sx: 1 }], [0.36, { q: 1, py: -1, cross: 0.4 }, "backOut"],
	[0.4, { aLx: 78, aLy: 108, aRx: 342, aRy: 132, ...pin("hLr", "aRs", "aLs") }],
	[0.5, { aLx: 62, aLy: 168, aRx: 338, aRy: 168, hL: H.splay, hR: H.splay, hLr: -50, hRr: 50, aLs: -1, aRs: 1, by: -3 }, "backOut"],
	[0.5, { mo: 0.75, mw: 52, ms: 0 }], [0.58, { mo: 0.25, mw: 40, ms: 1.5 }], [0.66, { mo: 0.8, mw: 54, ms: -1 }], [0.74, { mo: 0.3, mw: 42, ms: 1.5 }], [0.82, { mo: 0.75, mw: 52, ms: 0 }],
	[0.56, { px: 0, cross: 0.4 }], [0.66, { px: 0.6, cross: 0 }], [0.76, { px: -0.6 }], [0.86, { px: 0, py: -1 }],
	[0.64, { aLx: 56, aLy: 184, aRx: 344, aRy: 184, by: 3 }], [0.78, { aLx: 62, aLy: 166, aRx: 338, aRy: 166, by: -3 }], [0.9, { aLx: 60, aLy: 174, aRx: 340, aRy: 174, by: 0 }],
	[0.88, pin("lidL", "lidR", "sy", "sx", "mw", "mo", "teeth")],
	[0.96, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, eLy: 68, eRy: 68, my: -72, eLx: -15, eRx: 15, q: 1, mo: 0, mw: 28, teeth: 0 }],
	[0.99, { eLy: 0, eRy: 0, my: 0, eLx: 0, eRx: 0, q: 0 }, "hold"], [1.01, { lidL: 1, lidR: 1 }],
	[1.08, { sy: 1.06, sx: 0.95, lidL: 0, lidR: 0, py: 0.1, px: -0.4, cross: 0, pr: 0.54, mw: 36, mc: 0.2, bLy: -5, bRy: -9 }, "backOut"], [1.14, { sy: 1, sx: 1, aLx: 62, aLy: 172, aRx: 338, aRy: 172 }],
	[1.2, { lidL: 1, lidR: 1 }], [1.25, { lidL: 0.2, lidR: 0.2 }], [1.3, { lidL: 1, lidR: 1 }], [1.35, { lidL: 0.12, lidR: 0.12, hL: H.flat, hR: H.flat }],
]);

/* Spotlight: far too bright. She screws her eyes shut, throws a hand up as a visor and leans away, feeling the air in front of her with the other hand.
   One squinting peek under the visor, no, still too bright, then she blinks it away. The story stays on eyes and hands. */
clips.hitSpotlight = mk(1.5, { shake: [{ p: "aLx", t0: 0.34, t1: 1.0, amp: 12, hz: 2.6 }, { p: "aLy", t0: 0.34, t1: 1.0, amp: 9, hz: 2.6, phase: HP }, { p: "bx", t0: 0.3, t1: 1.0, amp: 1.5, hz: 8 }] }, [
	[0.08, { lidL: 1, lidR: 1, low: 0.4, br: 4, bx: 6, sy: 0.95, sx: 1.05, mo: 0.4, mc: -0.6, mw: 34, teeth: 1, ms: 0, bLr: -16, bRr: 18, bLy: 3, bRy: 1, aRx: 306, aRy: 150, hR: H.flat, aLx: 70, aLy: 150, hL: H.splay, hLr: 0, hRr: 0, faceY: 2 }, "out"],
	[0.1, { aRf: 1 }],
	[0.24, { aRx: 252, aRy: 124, hRr: 0, aRs: 0.45, aLx: 44, aLy: 176, hLr: 0, aLs: -0.4, br: 9, bx: 12, turn: 4, sy: 1, sx: 1, fLx: 150, fRx: 272, fRy: 360, fRr: 0 }, "backOut"],
	[0.7, { aRx: 252, aRy: 124, br: 10, bx: 13, turn: 4, ...pin("lidL", "lidR", "low", "px", "py", "pr", "mo", "mw", "mc", "teeth", "hRr") }],
	[0.8, { aRx: 254, aRy: 104, hRr: -10, lidL: 0.42, lidR: 1, low: 0.34, px: -1, py: 0.2, pr: 0.3, mo: 0.1, mw: 26, mc: -0.8, teeth: 0 }, "backOut"], [0.98, { aRx: 254, aRy: 104, lidL: 0.42, low: 0.34 }],
	[1.04, { lidL: 1, low: 0.4, aRx: 252, aRy: 124, hRr: 0, mo: 0.35, mw: 32, teeth: 1 }],
	[1.14, { aLx: 44, aLy: 176, br: 9, bx: 12, turn: 4, lidL: 1, lidR: 1 }], [1.075, { aRf: 0 }], [1.16, { hL: H.open, hR: H.open }], [1.16, pin("fRx", "fRy", "fRr", "fLx", "hRr", "hLr")],
	[1.23, { aRx: 322, aRy: 92 }, "out"], [1.3, { hRr: DZ_HR, hLr: -38, aRx: 342, aRy: 132, aLx: 80, aLy: 120, br: -6, bx: 0, turn: -9, mo: 0, mw: 36, mc: 0.2, teeth: 0, low: 0, faceY: 0, aRs: -1, aLs: -1, fLx: 162, fRx: 270, fRy: 330, fRr: -32, bLr: 12, bRr: 4, bLy: 0, bRy: -5 }, "inOut"],
	[1.26, { lidL: 0.12, lidR: 0.12 }], [1.32, { lidL: 1, lidR: 1 }], [1.38, { lidL: 0.12, lidR: 0.12, hL: H.flat, hR: H.flat }], [1.42, { lidL: 1, lidR: 1 }], [1.47, { lidL: 0.12, lidR: 0.12 }],
]);

/* Jitter: the shock twists her left, right, left like a stuck record (her body really turns), skates scissoring, bow and glaze on end.
   Only two held X-ray flashes (her skeleton is a ring, of course). Then she fizzles, glaze drooping. */
const jA = { turn: -26, aLx: 50, aLy: 132, aRx: 336, aRy: 222, aLs: -0.6, aRs: -0.6, fLx: 136, fRx: 232, fLr: 16, fRr: 10, br: -5 };
const jB = { turn: 12, aLx: 66, aLy: 226, aRx: 350, aRy: 128, aLs: 0.6, aRs: 0.6, fLx: 170, fRx: 266, fLr: -10, fRr: -16, br: 5 };
const jRows = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.06 + i * 0.115, a = i % 2 ? jB : jA; return [[+t.toFixed(3), a, "out"], [+(t + 0.07).toFixed(3), a]]; });
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: HP }, { p: "x", t0: 0.98, t1: 1.12, amp: 2.5, hz: 15, decay: 0.5 }] }, [
	[0.06, { y: -8, sy: 1.1, sx: 0.93, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, fRy: 360, lidL: 0, lidR: 0, pr: 0.3, px: 0, mo: 0.5, teeth: 1, mw: 46, mc: 0, ms: 0, bLy: -9, bRy: -12, bLr: 0, bRr: 0, sparks: 1, sparkP: 0, gl: 9, bow: 0 }, "out"],
	...jRows, ...flashes("zap"),
	[0.84, { sparks: 1, sparkP: 260, y: -8, sy: 1.1, sx: 0.93, mo: 0.5, pr: 0.3, lidL: 0, lidR: 0, gl: 9, ...pin("cross", "mw", "teeth", "mc", "bLy", "bRy", "bLr", "bRr", "hLr", "by") }, "line"], [0.88, { sparks: 0 }], [0.9, { sparkP: 0 }, "hold"],
	[0.96, { y: 0, sy: 0.92, sx: 1.08, by: 6, br: -5, turn: -9, aLx: 92, aLy: 252, aRx: 306, aRy: 254, aLs: -1, aRs: -1, hL: H.open, hR: H.open, lidL: 0.7, lidR: 0.7, cross: 0.3, pr: 0.5, mo: 0.15, mw: 26, mc: -0.4, teeth: 0, gl: 14, fLx: 158, fRx: 246, fLr: 0, fRr: 0, bLr: -12, bRr: 14, bLy: 0, bRy: -3 }, "in"],
	[1.12, { sy: 0.92, sx: 1.08, by: 6, br: -5, gl: 14, cross: 0.3, lidL: 0.7, lidR: 0.7, aLx: 92, aLy: 252, aRx: 306, aRy: 254 }], [1.2, { hL: H.flat, hR: H.flat }],
]);

clips.defeat = mk(1.8, { hold: true, shake: [{ p: "aLx", t0: 0.1, t1: 0.54, amp: 30, hz: 3.4 }, { p: "aLy", t0: 0.1, t1: 0.54, amp: 30, hz: 3.4, phase: HP }, { p: "aRx", t0: 0.1, t1: 0.54, amp: 30, hz: 3.4, phase: 3 }, { p: "aRy", t0: 0.1, t1: 0.54, amp: 30, hz: 3.4, phase: 3 + HP }, { p: "fLx", t0: 0.1, t1: 0.5, amp: 12, hz: 5 }, { p: "fRx", t0: 0.1, t1: 0.5, amp: 12, hz: 5, phase: 3 },
	{ p: "br", t0: 1.0, t1: 1.8, amp: 3, hz: 1.25, grow: 0.2 }, { p: "aLy", t0: 1.0, t1: 1.8, amp: 4, hz: 1.25, phase: 1, grow: 0.2 }, { p: "aRy", t0: 1.0, t1: 1.8, amp: 4, hz: 1.25, phase: 4, grow: 0.2 }, { p: "sy", t0: 1.0, t1: 1.8, amp: 0.015, hz: 1.25, grow: 0.2 }] }, [
	[0.06, { bx: 10, br: 8, sx: 0.86, sy: 1.14, lidL: 0, lidR: 0, pr: 0.3, mo: 0.9, mw: 28, mc: 0, ms: 0, bLy: -9, bRy: -12, hL: H.splay, hR: H.splay, hLr: 0, hRr: 0, aLx: 84, aLy: 140, aRx: 322, aRy: 150, aRs: 0.3, x: 0, fRy: 360, fRr: 0 }, "out"],
	[0.2, { sx: 1, sy: 1 }], [0.3, { br: 16, bx: 12 }], [0.5, { x: 30, br: 24, tumble: 0, y: 0, fLx: 162, fRx: 236 }, "in"],
	[0.62, { tumble: 96, y: -46, fLx: 154, fRx: 248, br: 8, bx: 0, ...pin("low", "lidL", "lidR", "hLr", "hRr") }, "line"], [0.9, pin("dizzy")],
	[0.76, { tumble: 180, y: 76, sy: 0.82, sx: 1.2, x: 44, br: 0, aLx: 56, aLy: 96, aRx: 344, aRy: 96, hL: H.open, hR: H.open, hLr: 20, hRr: -20, lidL: 1, lidR: 1, low: 0.35, mo: 0.4, mc: -0.6, mw: 30 }, "line"],
	[0.86, { y: -2, sy: 1.05, sx: 0.96 }, "out"], [0.98, { y: 23, sy: 1, sx: 1, dizzy: 1, spin: 0, lidL: 0, lidR: 0, low: 0, mo: 0.25, mw: 30, mc: -0.1, ms: 1, aLx: 60, aLy: 84, aRx: 340, aRy: 84 }, "in"],
	[0.76, { fLy: 360, fRy: 340, wheel: 0 }], [0.9, { fLy: 334, fRy: 360 }], [1.04, { fLy: 360, fRy: 338 }], [1.18, { fLy: 342, fRy: 360 }], [1.32, { fLy: 360, fRy: 346 }], [1.46, { fLy: 352, fRy: 360 }], [1.6, { fLy: 360, fRy: 354 }],
	[1.75, { wheel: 1100 }, "out"],
	[1.36, { dizzy: 1 }], [1.44, { dizzy: 0, spin: -700, lidL: 0.36, lidR: 0.36, px: 0.7, py: 0, bLr: -10, bRr: 12, bLy: -2, bRy: -5, mo: 0.2, mw: 34, mc: 0.8, ms: 1 }],
	[1.5, { lidL: 0.36, lidR: 0.36 }], [1.56, { lidL: 1, lidR: 1 }], [1.62, { lidL: 0.36, lidR: 0.36 }], [1.56, { mo: 0.2, mw: 34 }], [1.64, { mo: 0.45, mw: 22, mc: 0.2 }], [1.76, { mo: 0.2, mw: 34, mc: 0.8 }],
]);

const crouch = { sy: 0.88, sx: 1.12, br: 0, bx: 0, y: 0, aLx: 104, aLy: 226, aRx: 296, aRy: 226, hL: H.fist, hR: H.fist, hLr: 0, hRr: 0, aLs: -1, aRs: -1, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0, mo: 0.45, mc: 1, teeth: 1, mw: 48, ms: 0, lidL: 0.1, lidR: 0.1, low: 0.1, bLy: -5, bRy: -8, turn: -9, px: -0.2 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch],
	[0.1, { sy: 1.14, sx: 0.89, y: -12, aLx: 90, aLy: 150, aRx: 310, aRy: 140, hL: H.splay, hR: H.splay }, "in"],
	[0.34, { y: -62, sy: 1.02, sx: 0.98, aLx: 84, aLy: 236, aRx: 304, aRy: 44, aRs: 0.4, aLs: -0.4, fLx: 128, fLy: 346, fLr: 22, fRx: 276, fRy: 340, fRr: -20, lidL: 0.5, lidR: 0.5, low: 0.52, mo: 0.9, teeth: 0 }, "out"],
	[0.06, { turn: -9 }], [0.3, { turn: -369 }, "inOut"], [0.32, { turn: -9 }, "hold"],
	[0.56, { y: 0, sy: 1.08, sx: 0.93, fLx: 160, fRx: 240, fLy: 360, fRy: 360, fLr: 0, fRr: 0 }, "in"],
	[0.63, { sy: 0.84, sx: 1.18, aLx: 58, aLy: 150, aRx: 336, aRy: 120 }, "out"],
	[0.78, { sy: 1.04, sx: 0.97, bx: 8, br: 5, aLx: 96, aLy: 44, aRx: 284, aRy: 228, hR: H.fist, low: 0.25, lidL: 0.1, lidR: 0.1, mo: 0.6, teeth: 1 }],
	[0.92, { bx: -8, br: -5, sy: 0.98, sx: 1.02 }], [1.1, { hL: H.fist }], [1.06, { bx: 6, br: 4, sy: 1.03, sx: 0.97, aLx: 96, aLy: 44, aRx: 284, aRy: 228 }],
	[1.2, crouch],
]);

clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0, mw: 44, mc: 0.8, x: 0, bx: 0, br: -3, aLx: 78, aLy: 108, hLr: -38, turn: -9, bLy: 0, bRy: -5, aRx: 342, aRy: 132, sy: 1, sx: 1 }],
	[0.08, { mo: 0.5, mw: 36 }], [0.2, { mo: 0.1, mw: 44 }], [0.3, { mo: 0.6, mw: 34 }], [0.42, { mo: 0.1, mw: 44 }], [0.55, { mo: 0.45, mw: 38 }], [0.66, { mo: 0.15 }], [0.78, { mo: 0.5, mw: 36 }], [0.9, { mo: 0, mw: 44 }],
	[0.25, { aLx: 50, aLy: 150, hLr: 10, br: -8, bx: -5, turn: -20, bRy: -10, sy: 0.98, sx: 1.02 }, "backOut"],
	[0.5, { aLx: 96, aLy: 70, hLr: -56, br: 2, bx: 5, turn: 2, bLy: -6, bRy: -6, x: 6, sy: 1.03, sx: 0.97, aRx: 284, aRy: 220 }, "backOut"],
	[0.62, { aRx: 322, aRy: 196 }, "out"], [0.76, { aLx: 64, aLy: 116, hLr: -10, bLy: 0, aRx: 284, aRy: 224, sy: 1, sx: 1 }, "backOut"],
	...blink(0.62),
]);

export default { id: "dizzy", name: "Dizzy", color: C.green, view: [400, 400], rest, draw, clips };
