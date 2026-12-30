/* Hoot, the ninja owl. Base idea: "Owlie Ninja Cartoon Owl" (freesvg.org / OpenClipart, CC0), redrawn from scratch.
   One idea: a round owl whose body IS the head, on two sturdy orange legs. Power: Whirlwind (spins and throws a pinwheel star).
   The outline with both ear tufts is ONE path. Wings are arms: fixed bones (shoulder, elbow, wrist) posed by angles, so they cannot stretch or fold wrong.
   Angles are on screen: 0 right, 90 down, 180 left, -90 up. aLu / aRu upper arm, aLe / aRe elbow bend (15..125 either way), hLr / hRr wrist (max 40).
   turn (deg) rolls the face and belly around the ball like a globe: a real turn, not a flat squash. */
import { INK, OUT, IN, C, n, shape, line, joint } from "../ink.mjs";
import * as K from "../parts.mjs";
import { clip, endPose, pin, flashes } from "../anim.mjs";
import { pose as poseAt } from "../engine.mjs";
import { wear, worn } from "./_wear.mjs";

const FUR = "#4a5ab4", FUR_D = "#3a4795", FUR_L = "#7284d8", MASK = "#8d9cec", BELLY = C.yellow, BELLY_D = "#e6bd1f", LEG = C.orange, LEG_D = "#e08f00", LID = MASK;
const PIV = [200, 360], rad = (d) => d * Math.PI / 180, cos = (d) => Math.cos(rad(d)), sin = (d) => Math.sin(rad(d));
const UP = 45, FORE = 42, THIGH = 30, SHIN = 30, SHY = 214, SHX = 84, R = 103;
/** hand shapes (change with step): */
export const HAND = { fist: 0, open: 1, splay: 2, grip: 3, point: 4 };
const HANDS = [ // three feathers and a thumb: [angle, length], k = knuckle lines
	{ f: [[-8, 7], [0, 8.5], [8, 7]], t: [-8, 9], k: 1, s: 1.36 },
	{ f: [[-15, 19], [2, 23], [19, 19]], t: [-58, 14], k: 0 },
	{ f: [[-34, 21], [0, 25], [34, 21]], t: [-88, 16], k: 0 },
	{ f: [[-3, 15], [5, 18], [16, 14]], t: [14, 17], k: 0 },
	{ f: [[-4, 26], [6, 9], [16, 8]], t: [-50, 12], k: 0 },
];

export const rest = {
	x: 0, y: 0, r: 0, tumble: 0,
	bx: 0, by: 0, br: 3, sx: 1, sy: 1, turn: 0, wrap: 0,                 // wrap 1: arms swing round with the turn
	aLu: 133, aLe: -36, hL: 0, hLr: -6, aLf: 0, aRu: 32, aRe: -94, hR: 3, hRr: 8, aRf: 0,
	fLx: 170, fLy: 360, fLr: 0, fRx: 238, fRy: 360, fRr: 0,
	lidL: 0, lidR: 0, low: 0, px: 0.35, py: 0, cross: 0, pr: 0.6, eLy: 0, eRy: 0, faceX: 0, faceY: 0,
	bLy: -2, bLr: 4, bRy: -5, bRr: -1, mo: 0.32, mw: 1, mc: 0.8, blush: 0.75,
	tuft: 0, tuftY: 0, tail: 0, tailW: 0,
	star: 1, starS: 1, spin: 0, free: 0, sX: 420, sY: 190, trail: 0,       // star in the hand (1/0), its size and spin; free: the flying one at sX, sY
	dizzy: 0, eyeSpin: 0, stars: 0, starP: 0, zzz: 0, zt: 0, zap: 0, sparks: 0, sparkP: 0, q: 0, sw: 0, swA: 200, swB: 199, swR: 140, gl: 0, glR: 0,
	face: 0, beakY: 0, puff: 0,   // face: the face alone goes round (owls can); beakY moves the beak; puff: feathers on end
	sw2: 0,                       // a second streak at head height, opposite the first
	outfit: 0,                    // 0 ninja, 1 night-school wizard, 2 pilot
};

/* ---------- pieces ---------- */
/** A tapered limb through three joints, soft at the middle one. grow < 0 gives the inside of the contour. side/from: only a strip, for the shade. */
function taper(a, b, c, w, grow = 0, strip = 0) {
	const pts = [], q = (p, r, t) => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t], s = q(a, b, 0.4), e = q(b, c, 0.6);
	for (let i = 0; i <= 5; i++) pts.push(q(a, s, i / 5)); for (let i = 1; i <= 8; i++) { const t = i / 9; pts.push(q(q(s, b, t), q(b, e, t), t)); } for (let i = 0; i <= 5; i++) pts.push(q(e, c, i / 5));
	const N = pts.length, L = [], Rr = [], acc = [0]; for (let i = 1; i < N; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
	pts.forEach((p, i) => { const u = pts[Math.max(0, i - 1)], v = pts[Math.min(N - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l, t = acc[i] / (acc[N - 1] || 1), h = (t < 0.5 ? w[0] + (w[1] - w[0]) * t * 2 : w[1] + (w[2] - w[1]) * (t * 2 - 1)) + grow;
		const lo = strip ? h * 0.3 * strip : -h, hi = strip ? h * strip : h; L.push([p[0] + nx * lo, p[1] + ny * lo]); Rr.push([p[0] + nx * hi, p[1] + ny * hi]); });
	return "M" + [...L, ...Rr.reverse()].map((p) => `${n(p[0])} ${n(p[1])}`).join("L") + "Z";
}
/** One round-tipped feather from (x, y): narrow at the base, full near the tip. */
const feather = (f, x, y, a, len, w, g = 0) => K.tp((u, v) => f(...K.place({ x, y, r: a })(u, v)), `M-5 0C-4 ${-w - g} ${len * 0.35} ${-w * 1.05 - g} ${len - w * 0.7} ${-w - g}C${len - w * 0.7 + (w + g) * 1.25} ${-w - g} ${len - w * 0.7 + (w + g) * 1.25} ${w + g} ${len - w * 0.7} ${w + g}C${len * 0.35} ${w * 1.05 + g} -4 ${w + g} -5 0Z`);
function pinwheel(x, y, spin, s, op) {
	const cols = [[C.red, "#d2501f"], [C.yellow, "#e0b400"], [C.blue, "#1f5fe0"], [C.pink, "#ff9ccd"]];
	const blade = (i) => { const f = K.place({ x, y, r: spin + i * 90, s: Math.max(0.01, s) }); return `<path d="${K.tp(f, "M0 0L-3 -35C12 -33 24 -26 21 -9Z")}" fill="${cols[i][0]}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/><path d="${K.tp(f, "M2 -4L19 -9.5C19.5 -13 19 -16 17.5 -19Z")}" fill="${cols[i][1]}"/>`; };
	return `<g opacity="${n(op)}">` + blade(0) + blade(1) + blade(2) + blade(3) + `<path d="${K.ell(x, y, 5.5 * s, 5.5 * s)}" fill="${C.cream}" stroke="${INK}" stroke-width="${IN}"/></g>`;
}
/** Where everything is, before the whole-figure move. Everything that draws or checks uses this. */
function skeleton(p) {
	const body = { x: p.bx, y: p.by, r: p.br, sx: p.sx, sy: p.sy };
	/* planted feet stay planted: when a leg cannot reach, the body sinks until it can (fades out as he leaves the ground) */
	{ const T0 = K.through(...PIV, body), reach = (THIGH + SHIN) * 0.99; let drop = 0;
		for (const [hx, x, y, r] of [[178, p.fLx, p.fLy, p.fLr], [228, p.fRx, p.fRy, p.fRr]]) { const h = T0(hx, 284), a = K.place({ x, y, r })(0, -14); drop = Math.max(drop, a[1] - h[1] - Math.sqrt(Math.max(0, reach ** 2 - (a[0] - h[0]) ** 2))); }
		body.y += drop * K.clamp(1 + p.y / 14); }
	const T = K.through(...PIV, body), ct = cos(p.turn), k = p.wrap ? (ct < 0 ? -1 : 1) * Math.max(0.68, Math.abs(ct)) : 1, front = [sin(p.turn) > 0.42 || p.aLf ? 1 : 0, sin(p.turn) < -0.42 || p.aRf ? 1 : 0];
	const arm = (s, u, e, h) => {
		const fr = front[s < 0 ? 0 : 1], sc = s * ct, ins = 0.73 - 0.4 * Math.min(0.5, Math.abs(sin(p.turn))), S = T(200 + SHX * (fr ? Math.max(-ins, Math.min(ins, sc)) : sc), SHY + (fr && !p.wrap ? 12 + 14 * p.aLf : 0)), a = u + p.br, go = (P, ang, l) => [P[0] + l * cos(ang) * k, P[1] + l * sin(ang)], E = go(S, a, UP), W = go(E, a + e, FORE);
		const dir = Math.atan2(W[1] - E[1], W[0] - E[0]) * 180 / Math.PI, r = dir + h, H = K.place({ x: W[0], y: W[1], r });
		return { S, E, W, r, dir, star: H(57, 2) };
	};
	const leg = (hx, fx, fy, fr) => {
		const H = T(hx, 284), F = K.place({ x: fx, y: fy, r: fr }); let A = F(0, -14), f = [fx, fy]; const dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy) || 1, max = (THIGH + SHIN) * 0.995;
		if (d > max) { const q = max / d; const mx = H[0] + dx * q - A[0], my = H[1] + dy * q - A[1]; A = [A[0] + mx, A[1] + my]; f = [fx + mx, fy + my]; } // the foot never leaves the leg
		const l = Math.min(d, max), b = Math.sqrt(Math.max(0, THIGH ** 2 - (l / 2) ** 2));
		return { H, K: [(H[0] + A[0]) / 2 + dy / d * b, (H[1] + A[1]) / 2 - dx / d * b], A, f }; // the knee goes toward the toes
	};
	return { body, T, front, L: arm(-1, p.aLu, p.aLe, p.hLr), R: arm(1, p.aRu, p.aRe, p.hRr), lL: leg(178, p.fLx, p.fLy, p.fLr), lR: leg(228, p.fRx, p.fRy, p.fRr) };
}
/** Every joint in page coordinates. */
export function joints(p) {
	const s = skeleton(p), t1 = K.through(200, 205, { r: p.tumble }), t2 = K.through(...PIV, { x: p.x, y: p.y, r: p.r }), g = (q) => t2(...t1(...q)), b = (x, y) => g(s.T(x, y));
	return { pelvis: b(203, 284), chest: b(200, 214), neck: b(200, 190), head: b(200, 180), shoulderL: g(s.L.S), elbowL: g(s.L.E), wristL: g(s.L.W), shoulderR: g(s.R.S), elbowR: g(s.R.E), wristR: g(s.R.W),
		hipL: g(s.lL.H), kneeL: g(s.lL.K), ankleL: g(s.lL.A), hipR: g(s.lR.H), kneeR: g(s.lR.K), ankleR: g(s.lR.A), star: g(p.free ? [p.sX, p.sY] : s.R.star) };
}

function draw(p) {
	const S = skeleton(p), c = cos(p.turn), g = OUT / 2, [own, w1, w2] = worn(p.outfit), [BAND, BAND_D] = w1 ? [C.green, "#01605a"] : w2 ? ["#ffe9c2", "#e8cf9f"] : [C.red, "#d2501f"];
	const layer = (s, op) => `<g opacity="${n(op)}">${s}</g>`;
	/* ----- legs: orange shin and foot, a short feathered thigh over it ----- */
	const leg = (l, fr, s) => {
		const f = K.place({ x: l.f[0], y: l.f[1], r: fr, fx: s });
		const foot = K.tp(f, "M-15 -1.6C-22 -2 -22 -13 -13 -15C-8 -20 6 -21 13 -17C18 -20 25 -18 27 -14C35 -14 37 -2 28 -1.6Z");
		const shin = taper(l.H, l.K, l.A, [8.2, 8.2, 8.2]);
		return `<path d="${shin}" fill="${LEG}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/>` + shape(foot, LEG, { inside: `<path d="${K.tp(f, "M-26 -6C-6 -4 16 -4 40 -7L40 4L-26 4Z")}" fill="${LEG_D}"/>` }) + line(K.tp(f, "M7 -2.5C5 -7 6 -9 8 -11M18 -2.5C16 -7 17 -9 19 -11"))
			+ `<path d="${taper(l.H, l.K, l.A, [8.2 - g, 8.2 - g, 8.2 - g])}" fill="${LEG}"/>`;
	};
	const legs = leg(S.lL, p.fLr, -1) + leg(S.lR, p.fRr, 1);
	/* ----- wings: one ink pass, one colour pass, so no line ever crosses a join ----- */
	const AW = [17, 15, 11.5];
	const wing = (a, hand, flip, star, front) => {
		const h = HANDS[Math.round(K.clamp(hand, 0, 4))], HS = h.s ?? 1.16, f = K.place({ x: a.W[0], y: a.W[1], r: a.r, fy: flip, s: HS }), base = [[19, -8.5], [22, 0], [19, 8.5]], fw = [6.6, 7, 6.6];
		const all = (gr) => h.f.map(([an, l], i) => feather(f, ...base[i], an, l, fw[i], gr)).join(""), palm = (gr) => K.tp(f, K.ell(14, 0, 15 + gr, 14 + gr)), thB = [11, -9];
		const ink = (d) => `<path d="${d}" fill="${INK}"/>`, [SLV, SLV_D] = w2 ? [C.brown, "#8c4500"] : [FUR, FUR_D], col = (d, q = SLV) => `<path d="${d}" fill="${q}"/>`;
		const th = (gr) => feather(f, ...thB, h.t[0], h.t[1], 5.6, gr);
		const seams = [0, 1].map((i) => { const m = (h.f[i][0] + h.f[i + 1][0]) / 2, y = i ? 4.4 : -4.4; return `M${K.tp(f, `${22} ${y}`)}L${K.tp(f, `${22 + 6 * cos(m)} ${y + 6 * sin(m)}`)}`; }).join("");
		const band = K.tp(f, "M-9 -12.5C-6 -14 1 -14 4 -13C6 -6 6 6 4 13C1 14 -6 14 -9 12.5C-7 5 -7 -5 -9 -12.5Z");
		const over = 1; // wings over the eyes: the shoulder is a closed round shape, like a folded wing
		return `<path d="${K.ell(a.S[0], a.S[1], AW[0] + g)}" fill="${INK}" opacity="${front && over ? 1 : 0}"/>` + ink(taper(a.S, a.E, a.W, AW, g)) + ink(all(g / HS)) + ink(palm(g / HS))
			+ col(taper(a.S, a.E, a.W, AW, -g)) + col(taper(a.S, a.E, a.W, AW, -g, 1), SLV_D) + col(all(-g / HS), K.WHITE) + col(palm(-g / HS), K.WHITE)
			+ `<path d="${K.ell(a.S[0], a.S[1], over ? AW[0] - g : AW[0] + g + 0.6)}" fill="${SLV}" opacity="${front ? 1 : 0}"/>`
			+ `<path d="${seams}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round" opacity="${h.k}"/>`
			+ star + ink(th(g / HS)) + col(th(-g / HS), K.WHITE) + col(K.tp(f, K.ell(thB[0] + 0.5, thB[1] + 5, 8, 6.5)), K.WHITE) + shape(band, BAND);
	};
	const [inFrontL, inFrontR] = S.front;
	const none = pinwheel(0, 0, 0, 1, 0), held = pinwheel(...S.R.star, S.R.r + 95 + p.spin, p.starS, p.star);
	/* ----- the ball: outline with the tufts in one path ----- */
	const ek = Math.max(0.66, Math.abs(c)), ex = (x) => 200 + (x - 200) * ek, eo = (x) => 200 + (x - 200) * (0.8 + 0.2 * ek), pf = p.puff, ty0 = p.tuftY + Math.abs(p.tuft) * 0.2;
	const V = (x, y) => `${n(x)} ${n(y)}`;
	/* an owl horn: three soft feathers sweeping outward. s -1 left, 1 right; from the outer root to the crown */
	const hp = (s, x, y, t) => [t < 0 ? eo(200 + s * x) : ex(200 + s * (x + t * pf * 12) - p.tuft * 0.55 * t), y + (t > 0 ? (ty0 - pf * 12) * t : 0)];
	const horn = (s) => [hp(s, 80, 126, -1), hp(s, 117, 94, 0.7), hp(s, 107, 87, 0.2), hp(s, 128, 55, 1), hp(s, 94, 72, 0.2), hp(s, 93, 50, 0.9), hp(s, 38, 90, 0)];
	const hornD = (P0) => { let d = ""; for (let i = 0; i + 2 < P0.length; i += 2) { const [a, t, b] = [P0[i], P0[i + 1], P0[i + 2]], q = (u, k, m) => [u[0] + (t[0] - u[0]) * k + m * (t[1] - u[1]), u[1] + (t[1] - u[1]) * k - m * (t[0] - u[0])], m = -0.13;
		d += `Q${V(...q(a, 0.5, -m))} ${V(...q(a, 0.86, -m * 0.25))}Q${V(...t)} ${V(...q(b, 0.86, m * 0.25))}Q${V(...q(b, 0.5, m))} ${V(...b)}`; } return d; };
	const hL = horn(-1), hR = horn(1).reverse();
	/* the round part is cut into short pieces whose middles can stand on end */
	const lower = (() => { const segs = [[[296, 176], [301, 204], [305, 228], [298, 248]], [[298, 248], [284, 286], [246, 302], [200, 302]], [[200, 302], [154, 302], [116, 286], [102, 248]], [[102, 248], [95, 228], [99, 204], [104, 176]]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
		const split = ([a, b, c0, d], t) => { const e = mix(a, b, t), f = mix(b, c0, t), g0 = mix(c0, d, t), h = mix(e, f, t), i = mix(f, g0, t), j = mix(h, i, t); return [[a, e, h, j], [j, i, g0, d]]; };
		const cs = []; segs.forEach((sg, k) => { const N = k === 1 || k === 2 ? 8 : 6; let rest0 = sg; for (let i = N; i > 1; i--) { const [x, y] = split(rest0, 1 / i); cs.push(x); rest0 = y; } cs.push(rest0); });
		const push = (P0, k) => { const dx = P0[0] - 200, dy = P0[1] - 200, l = Math.hypot(dx, dy); return [P0[0] + dx / l * k * pf, P0[1] + dy / l * k * pf]; };
		return cs.map((q, i) => { const odd = i % 2, a = odd ? push(q[1], 9) : push(q[1], 0), b = odd ? push(q[2], 0) : push(q[2], 9), e = odd ? q[3] : push(q[3], 15); return `C${V(...a)} ${V(...b)} ${V(...e)}`; }).join(""); })();
	const outline = `M104 176C107 157 113 142 ${V(...hL[0])}${hornD(hL)}C${V(ex(186), 81)} ${V(ex(214), 81)} ${V(...hR[0])}${hornD(hR)}C287 142 293 157 296 176${lower}Z`;
	/* globe: slide a point of the face round the ball */
	const globe = (x, rot = p.turn + p.face) => { const a = Math.asin(K.clamp((x - 200) / R, -1, 1)) * 180 / Math.PI + rot, m = ((a + 180) % 360 + 360) % 360 - 180; return 200 + R * (Math.abs(m) > 90 ? Math.sign(m) * 1.06 : sin(m)); };
	const wide = (x) => { const rot = p.turn + p.face, a = Math.asin(K.clamp((x - 200) / R, -1, 1)) * 180 / Math.PI; return cos(a + rot) / cos(a); };
	const G = (d) => K.tp((x, y) => [globe(x, p.turn), y], d), F = (d) => K.tp((x, y) => [globe(x + p.faceX), y + p.faceY], d), facing = cos(p.turn + p.face) > 0 ? 1 : 0, eyY = (p.eLy + p.eRy) / 2;
	const eye = (x, y, rx, ry, lid, cr, sp, r) => { const w = wide(x + p.faceX); return K.eye(globe(x + p.faceX), y + p.faceY, { rx: Math.max(2, rx * w), ry, r, lid, low: p.low, px: p.px + cr, py: p.py, pr: p.pr, skin: LID, dizzy: p.dizzy, spin: p.eyeSpin + sp, bare: 1, op: w > 0.1 ? 1 : 0 }) + `<path d="${K.ell(globe(x + p.faceX), y + p.faceY, Math.max(2, rx * w), ry, r)}" fill="none" stroke="${INK}" stroke-width="${OUT}" opacity="${w > 0.1 ? 1 : 0}"/>`; };
	const brow = (x, y, w0, r) => { const w = wide(x + p.faceX); return K.brow(globe(x + p.faceX), y + p.faceY, { w: Math.max(2, w0 * w), r, arch: 3.5, thick: 6.5, op: w > 0.15 ? 1 : 0 }); };
	/* beak: the upper half stays, the lower jaw drops; the corners turn up for a smile */
	const bw = 20 * p.mw, cy = 222 - p.mc * 8, o = K.clamp(p.mo, 0, 1.3) * 25, bx = 206;
	const jaw = F(`M${bx - bw} ${cy}C${bx - bw * 0.95} ${n(226 + o * 0.9)} ${bx - bw * 0.5} ${n(231 + o)} ${bx} ${n(231 + o)}C${bx + bw * 0.5} ${n(231 + o)} ${bx + bw * 0.95} ${n(226 + o * 0.9)} ${bx + bw} ${cy}Z`);
	const throat = F(`M${bx - bw * 0.8} ${cy}C${bx - bw * 0.76} ${n(222 + o * 0.8)} ${bx - bw * 0.4} ${n(224 + o)} ${bx} ${n(224 + o)}C${bx + bw * 0.4} ${n(224 + o)} ${bx + bw * 0.76} ${n(222 + o * 0.8)} ${bx + bw * 0.8} ${cy}Z`);
	const upper = F(`M${bx - bw} ${cy}C${bx - bw * 0.7} ${cy - 8} ${bx - 8} 201 ${bx} 201C${bx + 8} 201 ${bx + bw * 0.7} ${cy - 8} ${bx + bw} ${cy}C${bx + bw * 0.7} ${cy + 7} ${bx + 6} 224 ${bx} 232C${bx - 6} 224 ${bx - bw * 0.7} ${cy + 7} ${bx - bw} ${cy}Z`);
	const beakOp = wide(bx) > 0.12 ? 1 : 0;
	const beak = layer(shape(jaw, LEG_D, { inside: `<path d="${throat}" fill="${K.MOUTH}"/><path d="${F(K.ell(bx + 1, 226 + o, bw * 0.5, o * 0.3 + 1))}" fill="${K.TONGUE}"/>` }) + shape(upper, LEG, { inside: `<path d="${F(`M${bx + 3} 198C${bx + 8} 210 ${bx + 5} 222 ${bx - 2} 236L${bx + 30} 236L${bx + 30} 198Z`)}" fill="${LEG_D}"/>` }), beakOp);
	const bandD = "M90 156C130 126 160 121 204 121C248 121 276 126 312 156L312 140C276 111 248 104 204 104C160 104 130 109 90 140Z"; // a ring all the way round: the same from every side
	const bz = (y, t) => { const u = 1 - t, m = (a, b, c0, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c0 + t * t * t * d; return `${n(m(204, 248, 276, 312))} ${n(m(104, 104, 111, 140) + y)}`; }, ts = [0.62, 0.7, 0.8, 0.9, 1];
	const bandShade = "M" + [...ts.map((t) => bz(0, t)), ...[...ts].reverse().map((t) => bz(16.5, Math.min(1, t + 0.04)))].join("L") + "Z";
	/* outfit 1: wizard hat, round gold glasses, scarf. outfit 2: leather cap, goggles, open flight jacket with a fleece collar */
	const bellyOn = c > -0.2 ? 1 : 0, SC = [C.green, "#01605a"], JK = [C.brown, "#8c4500", "#cf7a1c"];
	const scarf = wear(shape("M80 200C130 247 270 247 320 200L320 228C270 275 130 275 80 228Z", SC[0]) + `<path d="M258 232L310 196L310 238L258 262Z" fill="${SC[1]}"/>` + line("M80 213C130 260 200 262 232 252")
		+ layer(shape(G("M230 258L257 254L268 294L238 299Z"), SC[0]) + `<path d="${G("M235.5 281L262.5 277L265 286L237 290Z")}" fill="${C.yellow}"/>` + shape(G("M226 243C238 236 254 238 260 246C263 257 255 266 243 267C231 267 222 255 226 243Z"), SC[0]), bellyOn), w1);
	/* the jacket and its collar go all the way round; the open front and the two collar points turn with him */
	const jacket = wear(shape("M80 204C130 248 270 248 320 204L320 330L80 330Z", JK[0]) + `<path d="M330 212L330 320L190 320C246 306 274 272 280 236Z" fill="${JK[1]}"/>` + layer(shape(G("M160 240L254 240C244 268 240 290 242 330L170 330C172 290 170 268 160 240Z"), BELLY) + shape(G("M152 236L258 236L254 256L236 281L206 254L176 281L158 256Z"), "#ffe9c2"), c > -0.6 ? 1 : 0)
		+ `<path d="M80 196C130 243 270 243 320 196L320 220C270 267 130 267 80 220Z" fill="#ffe9c2"/>` + line("M80 196C130 243 270 243 320 196", OUT) + line("M80 220C100 238 126 248 152 253", OUT) + line("M320 220C300 238 278 248 256 253", OUT) + layer(line("M152 253C186 258 222 258 256 253", OUT), c > 0.55 ? 0 : 1), w2);
	const capTop = `L${V(...hL[0])}C${V(ex(128), 108)} ${V(ex(146), 100)} ${V(...hL[6])}C${V(ex(186), 70)} ${V(ex(214), 70)} ${V(...hR[0])}C${V(ex(254), 100)} ${V(ex(272), 108)} ${V(...hR[6])}`, capP = (d, o) => `<path d="${d}" fill="${JK[0]}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round" opacity="${o}"/>`;
	const cap = wear(capP(`M80 208${capTop}L320 208${G("C296 210 282 194 281 168C278 140 250 128 206 128C162 128 130 140 128 168C128 194 112 210 88 208")}Z`, facing) + capP(`M80 200${capTop}L320 202C270 249 130 249 80 202Z`, 1 - facing)
		+ `<path d="M96 142C140 98 266 98 306 142" fill="none" stroke="${INK}" stroke-width="13"/><path d="M96 142C140 98 266 98 306 142" fill="none" stroke="${JK[2]}" stroke-width="8"/>`, w2);
	/* one frame: all the ink first, then all the gold */
	const ringD = (x, y, rx, ry, r) => K.ell(globe(x), y, Math.max(1, rx * Math.max(0, wide(x))), ry, r), specs = ringD(174, 179 + p.eLy, 31, 34.5, -3) + ringD(236, 178 + p.eRy, 29.5, 33.5, 3) + F(`M199 ${n(161 + eyY)}Q205.5 ${n(153 + eyY)} 212 ${n(161 + eyY)}`);
	const glasses = wear(layer(line(specs, 9.8) + line(specs, 4.6, C.yellow), facing), w1);
	const lens = (x) => { const w = cos(p.turn + (x - 204) * 0.5) / 1, gx = globe(x, p.turn); return layer(shape(K.ell(gx, 106, Math.max(1, 27 * w), 19), C.cream) + shape(K.ell(gx, 106, Math.max(1, 20 * w), 13), C.sky) + line(`M${V(gx - 10 * w, 107)}L${V(gx - 3 * w, 99)}`, 4, "#ffffff"), w > 0.15 ? 1 : 0); };
	const goggles = wear(lens(174) + lens(234), w2);
	const clothes = scarf + jacket + cap + goggles + wear(`<path d="${bandD}" fill="${BAND}"/><path d="${bandShade}" fill="${BAND_D}"/>` + line("M90 156C130 126 160 121 204 121C248 121 276 126 312 156") + line("M90 140C130 109 160 104 204 104C248 104 276 111 312 140"), own);
	const inside = `<path d="M330 90L330 320L170 320C240 306 276 262 280 204C282 170 276 140 262 112L300 40Z" fill="${FUR_D}"/>`
		+ `<path d="${`M${V(...hp(-1, 84, 104, 0.1))}L${V(...hp(-1, 110, 72, 0.7))}M${V(...hp(1, 84, 104, 0.1))}L${V(...hp(1, 110, 72, 0.7))}`}" fill="none" stroke="${FUR_L}" stroke-width="6" stroke-linecap="round"/>`
		+ `<path d="M113 196C110 212 111 228 115 240M121 254L124 260" fill="none" stroke="${FUR_L}" stroke-width="7" stroke-linecap="round"/>`
		+ `<path d="${G("M206 226C240 226 262 246 262 272C262 300 240 316 206 316C172 316 150 300 150 272C150 246 172 226 206 226Z")}" fill="${BELLY}" opacity="${c > -0.6 ? 1 : 0}"/>`
		+ `<path d="${G("M262 262C262 300 240 316 206 316C190 316 176 312 166 306C214 306 244 290 250 246C258 252 262 262 262 272Z")}" fill="${BELLY_D}" opacity="${c > -0.6 ? 1 : 0}"/>`
		+ `<path d="${F(K.ell(172, 178 + eyY, 41, 42))}${F(K.ell(236, 178 + eyY, 39, 41))}" fill="${MASK}" opacity="${facing}"/>`
		+ K.cheek(globe(136 + p.faceX), 219 + p.faceY, { rx: Math.max(0.1, 11 * wide(136)), ry: 7, color: C.pink, op: p.blush * (wide(136) > 0.1 ? 1 : 0) }) + K.cheek(globe(267 + p.faceX), 218 + p.faceY, { rx: Math.max(0.1, 9 * wide(267)), ry: 6.5, color: C.pink, op: p.blush * (wide(267) > 0.1 ? 1 : 0) })
		+ clothes
		+ eye(174, 179 + p.eLy, 31, 34, p.lidL, p.cross, 0, -3) + eye(236, 178 + p.eRy, 29, 33, p.lidR, -p.cross, 140, 3) + glasses + `<g transform="translate(0 ${n(p.beakY)})">${beak}</g>`
		+ brow(172, 141 + p.bLy, 36, p.bLr) + brow(239, 140 + p.bRy, 33, p.bRr);
	const ball = shape(outline, FUR, { inside });
	const tipX = 236 - p.tuft * 1.2, tipY = 14 + p.tuftY, HT = (d) => K.tp((x, y) => [202 + (x - 202) * 1.3, 120 + (y - 120) * 1.2], d), hat = wear(shape(HT(`M158 100C170 74 182 44 196 26C208 14 224 8 ${V(tipX, tipY)}C222 26 220 36 224 48C230 68 238 84 246 100C220 112 184 112 158 100Z`), "#9557f0", { inside: `<path d="${HT("M214 0L262 0L262 120L224 120C226 80 212 60 214 0Z")}" fill="#7438cc"/><path d="${HT("M150 84C180 100 224 100 254 84L254 104C224 118 180 118 150 104Z")}" fill="${C.yellow}" stroke="${INK}" stroke-width="${IN}"/>` })
		+ shape(HT("M134 104C150 96 160 98 170 102C190 108 214 108 234 102C246 98 256 96 270 104C262 120 232 124 202 124C172 124 142 120 134 104Z"), "#9557f0") + K.star(194, 56, 12), w1);
	const zap = layer(`<path d="${outline}" fill="${INK}"/><path d="M200 168L200 276M172 200C186 192 214 192 228 200M170 222C186 214 214 214 230 222M176 244C188 237 212 237 224 244M180 274C192 266 208 266 220 274${K.ell(176, 160, 20, 22)}${K.ell(228, 160, 20, 22)}" fill="none" stroke="${C.cream}" stroke-width="${OUT}" stroke-linecap="round"/>`, p.zap);
	/* headband tails and knot at the back of the head */
	const kside = c < 0 ? -1 : 1, sn = sin(p.turn), knot = [200 - 91 * kside * (sn < 0 ? 1 : Math.max(0.3, Math.abs(c))), 146];
	const tailD = (len, a, wave, wd) => {
		const r = rad((kside < 0 ? 180 - a : a) + p.tail), dx = Math.cos(r), dy = Math.sin(r), nx = -dy, ny = dx, q = (t, o) => [knot[0] + dx * len * t + nx * (o + Math.sin(t * 3.4 + wave) * (6 + p.tailW * 9) * t), knot[1] + dy * len * t + ny * (o + Math.sin(t * 3.4 + wave) * (6 + p.tailW * 9) * t)];
		const s = (v) => `${n(v[0])} ${n(v[1])}`;
		return `M${s(q(0, -4))}Q${s(q(0.5, -wd * 0.45))} ${s(q(1, -wd / 2))}L${s(q(0.82, 0))}L${s(q(1, wd / 2))}Q${s(q(0.5, wd * 0.45))} ${s(q(0, 4))}Z`;
	};
	const tails = wear(shape(tailD(48, 128, 2.2 + p.tailW, 17), BAND_D) + shape(tailD(62, 163, 0.6 + p.tailW, 18), BAND), own);
	const knotS = wear(layer(shape(K.ell(knot[0], knot[1], 9, 10.5, -14), BAND), sn > -0.3 ? 1 : 0), own);
	const wL = (fr) => wing(S.L, p.hL, -1, none, fr), wR = (fr) => wing(S.R, p.hR, 1, held, fr);
	const zapWear = layer(shape(outline, "none", { inside: clothes }), p.zap); // clothes stay on over the X-ray
	const bodyG = joint(...PIV, S.body, layer(tails, sn > 0.5 ? 0 : 1)) + legs + layer(wL(0), 1 - inFrontL) + layer(wR(0), 1 - inFrontR) + joint(...PIV, S.body, ball + zap + zapWear + hat + layer(tails, sn > 0.5 ? 1 : 0) + knotS) + layer(wL(1), inFrontL) + layer(wR(1), inFrontR);
	/* the star in flight, with three speed lines behind it */
	const fx0 = p.sX, fy0 = p.sY, tl = p.trail;
	const flying = `<path d="M${n(fx0 - 30 - 95 * tl)} ${n(fy0 - 16)}L${n(fx0 - 30)} ${n(fy0 - 16)}M${n(fx0 - 34 - 130 * tl)} ${n(fy0 + 3)}L${n(fx0 - 34)} ${n(fy0 + 3)}M${n(fx0 - 28 - 80 * tl)} ${n(fy0 + 21)}L${n(fx0 - 28)} ${n(fy0 + 21)}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="${n(p.free && tl > 0.05 ? 0.85 : 0)}"/>` + pinwheel(fx0, fy0, p.spin, 1, p.free);
	const cx = 200 + p.x, ty = p.y, top = S.T(200, 84);
	const fx = K.swoosh(cx + p.bx, 236 + ty, { r: p.swR, ry: p.swR * 0.36, a0: p.swA, a1: p.swB, op: p.sw, width: 26 }) + K.swoosh(cx + p.bx, 130 + ty, { r: p.swR * 0.95, ry: p.swR * 0.3, a0: p.swA + 180, a1: p.swB + 180, op: p.sw2, width: 20 })
		+ K.orbit(top[0] + p.x, top[1] + ty - 26, { op: p.stars, phase: p.starP, rx: 78 }) + K.zzz(top[0] + p.x + 138, top[1] + ty - 14, { op: p.zzz, t: p.zt })
		+ K.sparks(cx, 196 + ty, { op: p.sparks, phase: p.sparkP, r: 150, ry: 145 }) + K.qmark(top[0] + p.x + 150, top[1] + ty - 50, { op: p.q, s: 1.8, r: 14 }) + K.glint(S.R.star[0] + p.x, S.R.star[1] + ty, { t: p.gl, rot: p.glR, R: 30 });
	return K.shadow(202 + p.x + p.bx * 0.4, 361, { rx: 80, lift: -p.y }) + joint(...PIV, { x: p.x, y: p.y, r: p.r }, joint(200, 205, { r: p.tumble }, bodyG)) + flying + fx;
}

/* ---------- clips ---------- */
const drive = (p) => p.x + p.bx + p.br * 3 + p.turn * 0.25;
const spring = {
	tail: { drive: (p) => drive(p) + 0.8 * (p.y + p.by), k: 100, c: 6.5, gain: -1.4, max: 60 },
	tailW: { drive: (p) => drive(p) + p.y, k: 260, c: 5, gain: 0.07, max: 1.6 },
	tuft: { drive: (p) => p.x + p.bx + p.br * 3, k: 190, c: 8, gain: 0.7, max: 16 },
	tuftY: { drive: (p) => p.y + p.by - p.sy * 60, k: 210, c: 9, gain: 0.35, max: 10 },
};
const step = ["hL", "hR", "aLf", "aRf", "star", "free", "wrap"];
const mk = (dur, opt, rows) => clip(rest, dur, { spring, step, ...opt }, rows);
const blink = (t, a = rest.lidL) => [[t - 0.07, { lidL: a, lidR: a }], [t, { lidL: 1, lidR: 1 }, "in"], [t + 0.1, { lidL: a, lidR: a }, "out"]];
const clips = {};

/* Ready: slow owl breathing, weight from foot to foot, then the quirk: one eye droops, the star flicks once round, he snaps awake. */
clips.idle = mk(2.6, { loop: true }, [
	[0, { sy: 1, sx: 1, bx: 0, br: 3, aLu: 133, aRu: 32, aRe: -94, turn: 0 }],
	[0.45, { sy: 0.97, sx: 1.025, bx: -3, br: 1, aLu: 138, aRu: 36 }], [0.95, { sy: 1.025, sx: 0.98, bx: 0, br: 3, aLu: 130, aRu: 29 }],
	...blink(0.6),
	[1.0, { lidL: 0, py: 0, bLy: 0, mo: 0.32 }], [1.4, { lidL: 0.68, lidR: 0.4, py: 0.3, bLy: 5, mo: 0.05, sy: 0.955, sx: 1.04, br: 6, bx: 3, aLu: 140, aRu: 42, aRe: -84 }], [1.62, { lidL: 0.76, lidR: 0.5, sy: 0.95, sx: 1.045, br: 6.5, aRu: 43, aRe: -82, bLy: 5, spin: 0 }],
	[1.74, { lidL: 0, lidR: 0, py: 0, bLy: -5, bRy: -7, mo: 0.45, sy: 1.045, sx: 0.96, br: 1, bx: -1, aLu: 126, aRu: 24, aRe: -102 }, "backOut"],
	[2.05, { spin: 360, bLy: 0, bRy: -3, lidL: 0, lidR: 0, sy: 0.985, sx: 1.01 }, "out"], [2.06, { spin: 0 }, "hold"], // 360 is the same picture as 0
]);

/* Whirlwind: a discus coil. He sinks, turns his back shoulder in, the star goes low across the belly, eyes stay on the target. */
clips.windup = mk(1.0, { hold: true, shake: [{ p: "bx", t0: 0.5, t1: 1, amp: 1.8, hz: 15, grow: 1 }, { p: "aRu", t0: 0.5, t1: 1, amp: 1.6, hz: 15, grow: 1, phase: 1 }] }, [
	[0.12, { bx: 5, br: 7, sy: 1.03, sx: 0.98, aRu: 10, aRe: -80, px: 0.9, turn: 6 }],
	[0.5, { bx: -14, br: -7, sy: 0.92, sx: 1.07, turn: -18, aRu: 112, aRe: 50, hRr: 6, aLu: 158, aLe: 40, hL: HAND.open, hLr: 0, px: 1, lidL: 0.24, lidR: 0.24, low: 0.18, bLr: 18, bRr: -16, bLy: 6, bRy: 4, mo: 0.1, mc: 1, mw: 1.1, fRr: 0, gl: 0 }, "backOut"],
	[0.3, { aRf: 1 }],
	[1.0, { bx: -20, br: -11, sy: 0.88, sx: 1.1, turn: -22, aRu: 104, aRe: 74, aLu: 168, aLe: 46, gl: 1, glR: 90, spin: 0 }, "line"],
]);
clips.attack = mk(0.8, { from: endPose({ rest, clips }, "windup") }, [
	[0.001, { wrap: 1, gl: 0, aRf: 0 }, "hold"],
	[0.04, { turn: 30, bx: -6, br: -2, sy: 1.02, sx: 0.98, aRu: 20, aRe: -18, aLu: 170, aLe: -18, y: 0, sw: 0.9, swA: 180, swB: 60, mo: 0.7, mc: 0.5, lidL: 0, lidR: 0, low: 0 }, "in"],
	[0.1, { turn: 180, bx: 4, br: 2, y: -10, fLx: 182, fRx: 240, sw: 0.9, swA: 90, swB: -80 }, "line"], [0.16, { turn: 330, bx: 14, br: 8, y: 0, swA: -20, swB: -190, aRu: 6, aRe: -16 }, "line"],
	[0.161, { wrap: 0 }, "hold"], [0.2, { turn: 376, bx: 19, br: 11, by: 2, sy: 0.97, sx: 1.03, fLx: 194, aRu: -4, aRe: -16, hRr: 0, aLu: 150, aLe: 24, fRx: 254, mo: 1.1, sw: 0.25, swA: -120, swB: -260 }, "line"],
	[0.199, { star: 1, free: 0 }, "hold"], [0.2, { star: 0, free: 1, hR: HAND.splay, sX: 424, sY: 180, spin: 0, trail: 0 }, "hold"], [0.4, { sX: 640, sY: 164, spin: 760, trail: 1 }, "line"], [0.401, { free: 0, trail: 0, spin: 0, sX: 420, sY: 190 }, "hold"],
	[0.28, { turn: 374, bx: 22, br: 11, by: 2, sy: 0.98, sx: 1.02, sw: 0, aRu: -10, aRe: -20 }, "out"], [0.42, { turn: 366, bx: 17, br: 8, by: 4, sy: 0.98, sx: 1.01, fLx: 194, fLy: 360, aRu: 0, aRe: -24, hRr: 8, mo: 0.5, mc: 1, fRx: 254 }],
	[0.51, { fLx: 182, fLy: 352 }], [0.6, { fLx: 170, fLy: 360 }], [0.56, { turn: 360, aRu: 40, aRe: -40, hR: HAND.fist, fRx: 246, fRy: 354, hL: HAND.fist }], [0.561, { turn: 0 }, "hold"],
	[0.64, { hR: HAND.grip, star: 1, starS: 0.2, fRx: 238, fRy: 360 }], [0.74, { starS: 1.12 }, "out"],
]);

clips.hit = mk(0.6, {}, [
	[0.05, { bx: -9, br: -5, sx: 1.12, sy: 0.89, lidL: 1, lidR: 1, mo: 0.5, mc: -0.6, bLr: -16, bRr: 16, bLy: 2, bRy: 0, aLu: 158, aLe: 34, hL: HAND.splay, hLr: 0, aRu: 14, aRe: -70, turn: -8 }, "out"],
	[0.17, { bx: -20, br: -12, sx: 0.95, sy: 1.05, aLu: 176, aLe: 40, aRu: 2, aRe: -78, fRx: 226, fRy: 348, fRr: -14, turn: -14, mo: 0.8, mc: -1, lidL: 1, lidR: 1 }], [0.24, { lidL: 0.25, lidR: 0.25 }, "out"],
	[0.32, { bx: 5, br: 6, sx: 1.03, sy: 0.97, fRx: 230, fRy: 360, fRr: 0, lidL: 0.35, lidR: 0.35, mo: 0.15, mc: -0.2, aLu: 126, aLe: -24, aRu: 42, aRe: -88, bLr: -6, bRr: 8, turn: 3 }],
	[0.46, { bx: -2, br: 2, sx: 1, sy: 1, hL: HAND.fist, turn: 0 }],
]);

const crouch = { sy: 0.88, sx: 1.12, br: 0, y: 0, aLu: 140, aLe: -44, aRu: 40, aRe: -70, hL: HAND.fist, hLr: 0, mo: 0.4, mc: 1, lidL: 0, lidR: 0, low: 0.1, bLr: 0, bRr: 0, bLy: -4, bRy: -5, fLx: 170, fRx: 238, fLy: 360, fRy: 360, fLr: 0, fRr: 0, spin: 0, tail: 0 };
clips.cheer = mk(1.2, { loop: true }, [
	[0, crouch], [1.06, { hL: HAND.fist }],
	[0.1, { sy: 1.12, sx: 0.91, y: -12, aLu: 190, aLe: 30, aRu: -14, aRe: -40, fLy: 360, fRy: 360, low: 0.05, lidL: 0, lidR: 0 }, "in"], [0.17, { low: 0.52, lidL: 0.5, lidR: 0.5 }], [0.62, { low: 0.52, lidL: 0.5, lidR: 0.5 }], [0.7, { low: 0.05, lidL: 0, lidR: 0 }],
	[0.34, { y: -62, sy: 1.02, sx: 0.98, aLu: 212, aLe: 34, hL: HAND.splay, aRu: -32, aRe: -36, fLx: 160, fLy: 352, fRx: 250, fRy: 348, fLr: 16, fRr: -18, low: 0.52, lidL: 0.5, lidR: 0.5, mo: 1.05, br: -4, tail: -34 }, "out"],
	[0.56, { y: 0, sy: 1.05, sx: 0.95, fLx: 170, fRx: 238, fLy: 360, fRy: 360, fLr: 0, fRr: 0, br: 2 }, "in"], [0.63, { tail: -75, sy: 0.85, sx: 1.15, aLu: 196, aLe: 48, aRu: -16, aRe: -56 }, "out"],
	[0.8, { tail: -34, sy: 1.05, sx: 0.96, aLu: 208, aLe: 36, aRu: -28, aRe: -40, low: 0.1, lidL: 0, lidR: 0, br: 5, mo: 0.8 }], [0.95, { sy: 0.96, sx: 1.04, aLu: 196, aLe: 50, br: -3, aRu: -16, aRe: -54 }],
	[1.2, crouch],
]);

/* Whirled: owls can turn their heads right round, and his head is all of him: the face leads, belly, headband and wings whip round after it, over planted feet. */
clips.hitSpin = mk(1.5, {}, [
	[0.08, { face: -24, sy: 0.93, sx: 1.07, br: 6, pr: 0.42, mo: 0.35, mc: -0.2, bLy: -7, bRy: -9, aLu: 166, aLe: 18, hL: HAND.splay, hLr: 0, aRu: 14, aRe: -22, px: 0.9, turn: 0 }, "out"],
	[0.09, { wrap: 1 }, "hold"], [0.24, { turn: 120, face: 34, br: -5, bx: -6, sy: 1.05, sx: 0.96, aLu: 176, aRu: 4 }, "in"], [0.45, { br: 7, bx: 6 }], [0.7, { turn: 610, face: 16, br: -5, bx: -5 }, "line"], [0.92, { turn: 732, face: 0, br: 4, bx: 2, sy: 1, sx: 1, aLu: 168, aRu: 10 }, "out"], [1.02, { turn: 720 }], [1.021, { turn: 0 }, "hold"], [0.95, { wrap: 0 }, "hold"],
	[0.1, { sw: 0, sw2: 0, swA: 200, swB: 130 }], [0.2, { sw: 0.85, sw2: 0.85 }], [0.7, { sw: 0.85, sw2: 0.85 }], [0.84, { sw: 0, sw2: 0, swA: -480, swB: -550 }, "line"], [0.86, { swA: 200, swB: 199 }, "hold"],
	[0.3, { dizzy: 0, eyeSpin: 0 }], [0.38, { dizzy: 1 }, "hold"], [1.31, { dizzy: 1 }], [1.32, { dizzy: 0 }, "hold"], [1.32, { eyeSpin: -900 }, "line"], [1.33, { eyeSpin: 0 }, "hold"], [1.24, { lidL: 0, lidR: 0 }], [1.31, { lidL: 1, lidR: 1 }, "in"], [1.38, { lidL: 0, lidR: 0, pr: 0.6 }, "out"],
	[0.9, { stars: 0, starP: 0 }], [0.98, { stars: 1 }], [1.28, { stars: 1 }], [1.38, { stars: 0, starP: 400 }, "line"], [1.39, { starP: 0 }, "hold"],
	[1.04, { bx: 9, br: 10, sy: 0.96, sx: 1.04, aLu: 160, aRu: 20, aLe: 26, aRe: -58, mo: 0.5, mc: 0.2, bLr: -10, bRr: 14, px: 0 }], [1.2, { bx: -10, br: -6, aLu: 142, aRu: 6, sy: 1, sx: 1, fRy: 360 }], [1.36, { bx: 4, br: 5, bLr: 4, bRr: -1, mo: 0.2 }],
	[1.4, { hL: HAND.fist }],
]);

/* Sleepy: huge lids come down, he sinks into a feather ball, nods, then remembers he is in a fight. */
clips.hitBlink = mk(1.5, {}, [
	[0.22, { lidL: 0.5, lidR: 0.62, bLy: 4, bRy: 2, bLr: -10, bRr: 12, sy: 0.97, sx: 1.03, aLu: 126, aLe: -22, aRu: 44, aRe: -70, py: 0.3, mo: 0.1 }],
	[0.46, { lidL: 0.74, lidR: 0.8, mo: 0.95, mw: 0.85, sy: 1.04, sx: 0.98, br: -3 }], [0.62, { mo: 0.95, mw: 0.85 }],
	[0.82, { lidL: 1, lidR: 1, mo: 0.05, mw: 1, mc: 0.5, sy: 0.9, sx: 1.09, br: 8, bx: 3, aLu: 118, aLe: -16, aRu: 58, aRe: -50, puff: 0 }],
	[0.7, { zzz: 0, zt: 0 }], [0.84, { zzz: 1 }], [1.1, { zzz: 1, zt: 1 }, "line"], [1.13, { zzz: 0 }], [1.2, { zt: 0 }, "hold"],
	[1.07, { sy: 0.87, sx: 1.12, br: 15, bx: 7, aLu: 114, aRu: 62, aLe: -16, aRe: -50, lidL: 1, lidR: 1, y: 0, puff: 0, pr: 0.6 }, "in"],
	[1.17, { y: -15, sy: 1.1, sx: 0.93, br: -3, bx: -3, lidL: 0, lidR: 0, pr: 0.38, px: 0.2, py: 0, bLy: -9, bRy: -11, mo: 0.6, mc: 0, puff: 0.55 }], [1.1, { aLu: 116, aRu: 58, aLe: -18, aRe: -52 }], [1.13, { hL: HAND.splay }], [1.24, { aLu: 178, aLe: 38, hLr: 0, aRu: 2, aRe: -66 }],
	[1.27, { y: 0, sy: 0.94, sx: 1.05 }, "in"], [1.36, { sy: 1.01, sx: 1, puff: 0, pr: 0.6, aLu: 140, aLe: 20, mo: 0.2, br: 3, bx: 0 }], [1.4, { hL: HAND.fist, aLe: -20 }],
]);

/* Muddled: he blinks and his face is upside down, eyes low and beak on the forehead. He feels for it, blinks again and it is back. */
const SWAP = { eLy: 50, eRy: 50, beakY: -58, bLy: 48, bRy: 45 };
clips.hitSwap = mk(1.4, {}, [
	[0.1, { sy: 0.93, sx: 1.07, lidL: 1, lidR: 1, mo: 0, mc: 0, mw: 0.9, eLy: 0, eRy: 0, beakY: 0, bLy: 0, bRy: 0 }], [0.133, SWAP, "hold"], [0.16, { lidL: 1, lidR: 1 }],
	[0.22, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, pr: 0.42, mo: 0.6, bLr: -12, bRr: 14, px: 0 }, "backOut"], [0.3, { sy: 1, sx: 1, q: 0 }], [0.4, { q: 1, py: -0.9, cross: 0.35 }, "backOut"],
	[0.45, { aLu: 172, aLe: 44, hL: HAND.open, hLr: 10, aRu: 10, aRe: -70, br: 6, mo: 0.2 }], [0.58, { mo: 0.6, px: -0.5, br: 6 }], [0.7, { aLu: 160, aLe: 56, br: -5, mo: 0.15, px: 0.6 }], [0.84, { aLu: 172, aLe: 44, aRu: 4, mo: 0.55, px: 0, br: 3 }],
	[0.9, pin("lidL", "lidR", "sy", "sx", "py", "pr")], [0.98, { sy: 0.92, sx: 1.08, lidL: 1, lidR: 1, q: 1, mo: 0, ...SWAP }, "hold"], [0.93, { lidL: 0.8, lidR: 0.8 }],
	[1.01, { eLy: 0, eRy: 0, beakY: 0, bLy: 0, bRy: 0, q: 0 }, "hold"], [1.03, { lidL: 1, lidR: 1 }],
	[1.1, { sy: 1.05, sx: 0.96, lidL: 0, lidR: 0, py: 0, cross: 0, pr: 0.6, mo: 0.3, mc: 0.3 }, "backOut"], [1.2, { sy: 1, sx: 1, aLu: 146, aLe: 20, hLr: 0, bLy: -5, bRy: -8, mc: 0.8 }], [1.3, { hL: HAND.fist, aLe: -20 }],
]);

/* Dazzled: night bird, bright light. Both wings slap over the eyes; one lifts for a peek, too bright, then he blinks it off. */
const COV = { aLu: 205, aLe: 107, hLr: 38, aRu: -25, aRe: -107, hRr: -38, blush: 0, low: 0 };
const spotlight = (dropped) => { const [sx0, sy0, spin0] = dropped; return mk(1.5, { shake: [{ p: "bx", t0: 0.3, t1: 0.75, amp: 1.2, hz: 9 }] }, [
	[0.07, { lidL: 1, lidR: 1, bx: -8, br: -5, sy: 0.95, sx: 1.05, mo: 0.5, mc: -0.8, bLr: -14, bRr: 16, bLy: 4, bRy: 2, aLu: 176, aLe: 70, hL: HAND.open, aRu: 4, aRe: -98 }, "out"],
	[0.066, { sX: sx0, sY: sy0, spin: spin0 }, "hold"], [0.067, { star: 0, free: 1, hR: HAND.open }, "hold"], [0.27, { sY: 326 }, "in"], [0.36, { sY: 304 }, "out"], [0.45, { sY: 326 }, "in"], [0.7, { sY: 326, sX: 510, spin: spin0 + 420 }, "line"], [0.701, { free: 0, sX: 420, sY: 190, spin: 0 }, "hold"], [0.1, { aLf: 1, aRf: 1 }, "hold"],
	[0.2, { ...COV, bx: -12, br: -8, sy: 0.98, sx: 1.02 }, "backOut"], [0.78, { ...COV, bx: -12, br: -8, mo: 0.4, lidR: 1 }],
	[0.92, { aRu: -20, aRe: -80, hRr: -16, lidR: 0.34, low: 0.2, px: 0.5, pr: 0.36, mo: 0.15, lidL: 1 }, "backOut"], [1.06, { aRu: -20, aRe: -80, hRr: -16, lidR: 0.34, low: 0.2, bx: -10, br: -6, lidL: 1, ...pin("aLu", "aLe", "hLr") }],
	[1.13, { aLu: 176, aLe: 76, aRu: 4, aRe: -98, hLr: 0, hRr: 0, low: 0, lidL: 1, lidR: 1 }], [1.14, { aLf: 0, aRf: 0 }, "hold"],
	[1.24, { lidL: 0.3, lidR: 0.3, aLu: 148, aLe: 24, aRu: 26, aRe: -90, bx: 0, br: 3, sy: 1.02, sx: 0.99, mc: 0 }], [1.3, { lidL: 1, lidR: 1 }], [1.31, { hR: HAND.grip, star: 1, hL: HAND.fist, starS: 0.3 }, "hold"], [1.4, { lidL: 0, lidR: 0, starS: 1.1, pr: 0.6 }, "out"],
]); };
{ const c0 = spotlight([420, 190, 0]), q = poseAt({ rest, clips: { a: c0 } }, "a", 0.0665), k = { ...q, free: 0 }; clips.hitSpotlight = spotlight([...joints(k).star, skeleton(k).R.r + k.r + 95]); }

/* Electric: every feather stands on end while he jerks between two poses; two held X-ray flashes; then he fizzles, still fluffy. */
const jA = { aLu: 212, aLe: 26, aRu: 40, aRe: -26, br: -6, fLx: 158, fRx: 250 }, jB = { aLu: 140, aLe: 26, aRu: -30, aRe: -26, br: 8, fLx: 176, fRx: 232 };
const jRows = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const t = 0.06 + i * 0.115, a = i % 2 ? jB : jA; return [[+t.toFixed(3), a, "out"], [+(t + 0.07).toFixed(3), a]]; });
clips.hitJitter = mk(1.3, { shake: [{ p: "x", t0: 0.06, t1: 0.84, amp: 3, hz: 15, phase: 1.57 }] }, [
	[0.06, { y: -8, sy: 1.05, sx: 0.97, puff: 1, hL: HAND.splay, hLr: 0, lidL: 0, lidR: 0, pr: 0.32, px: 0, mo: 0.8, mc: -0.3, bLy: -8, bRy: -10, sparks: 1, sparkP: 0, tail: 50, tailW: 1 }, "out"],
	...jRows, ...flashes("zap"),
	[0.84, { sparks: 1, sparkP: 260, y: -8, puff: 1, sy: 1.05, sx: 0.97, tail: 50, tailW: 1, ...pin("lidL", "lidR", "pr", "mo", "mc", "bLy", "bRy", "bLr", "bRr", "hLr", "cross") }, "line"], [0.88, { sparks: 0 }], [0.9, { sparkP: 0 }, "hold"],
	[0.95, { y: 0, sy: 0.9, sx: 1.08, br: 9, puff: 0.7, aLu: 118, aLe: -18, aRu: 58, aRe: -40, hL: HAND.open, lidL: 0.5, lidR: 0.62, cross: 0.3, pr: 0.5, mo: 0.15, mc: -0.3, bLr: -12, bRr: 14, bLy: 2, bRy: 0, fLx: 170, fRx: 238, tail: -30, tailW: 0 }, "in"],
	[1.08, { puff: 0.6, sy: 0.92, sx: 1.07, br: 8, lidL: 0.5, lidR: 0.62, cross: 0.3, aLu: 118, aRu: 58 }], [1.14, { puff: 0.75 }], [1.24, { puff: 0 }, "backOut"], [1.2, { hL: HAND.fist, br: 1 }],
]);

/* Beaten: up he goes, star flies off, he lands sitting with his legs out, and the star comes down on his head and keeps turning. */
clips.defeat = mk(1.8, { hold: true }, [
	[0.06, { bx: -10, br: -8, sx: 1.12, sy: 0.88, lidL: 1, lidR: 1, mo: 0.6, mc: -0.8, hL: HAND.splay, hLr: 0, aLu: 164, aLe: 36, aRu: 8, aRe: -60, x: 0, y: 0, by: 0 }, "out"],
	[0.13, { sX: 340, sY: 120, spin: 0 }, "hold"], [0.133, { star: 0, free: 1, hR: HAND.splay, hRr: 0 }, "hold"],
	[0.3, { y: -64, sx: 0.94, sy: 1.07, br: -10, bx: 0, aLu: 206, aLe: 30, aRu: -26, aRe: -30, fLx: 156, fLy: 352, fRx: 250, fRy: 352, fLr: 14, fRr: -14, puff: 0.6, lidL: 0, lidR: 0, pr: 0.36, mo: 1, bLy: -9, bRy: -10 }, "out"],
	[0.55, { sX: 262, sY: -30, spin: 500 }, "out"], [0.98, { sX: 200, sY: 134, spin: 1000 }, "in"], [1.06, { sY: 124 }, "out"], [1.14, { sY: 134 }, "in"], [1.8, { spin: 1330, sX: 200, sY: 134 }, "out"],
	[0.54, pin("lidL", "lidR")], [0.54, { y: 0, by: 6, br: 0, sy: 1.04, sx: 0.97, fLy: 356, fRy: 356 }, "in"],
	[0.6, { by: 40, sy: 0.84, sx: 1.16, fLx: 104, fRx: 302, fLy: 358, fRy: 358, fLr: 24, fRr: -24, aLu: 172, aLe: -30, aRu: 8, aRe: 30, lidL: 1, lidR: 1, mo: 0.5, puff: 0.3, bLy: 0, bRy: 0 }, "out"],
	[0.72, { by: 36, sy: 1.0, sx: 1.0 }, "out"], [0.86, { by: 42, sy: 0.95, sx: 1.05, puff: 0, aLu: 166, aLe: -46, aRu: 14, aRe: 46 }],
	[0.65, { dizzy: 0, eyeSpin: 0 }], [0.72, { dizzy: 1 }, "hold"], [0.86, { lidL: 1, lidR: 1 }], [0.96, { lidL: 0, lidR: 0, mo: 0.3, mc: 0.6, bLr: -12, bRr: 14, bLy: -3, bRy: -5 }, "out"], [1.0, { by: 42, sy: 0.95, sx: 1.05 }], [1.04, { sy: 0.88, sx: 1.12 }, "out"], [1.16, { sy: 0.96, sx: 1.04 }],
	[1.8, { eyeSpin: -900 }, "out"], [1.3, { hL: HAND.open, hR: HAND.open }], [1.8, { aLu: 163, aRu: 17, sy: 0.94, sx: 1.05, mo: 0.4 }],
]);

clips.talk = mk(1.0, { loop: true }, [
	[0, { mo: 0.32, mw: 1, br: 3, bx: 0, aLu: 133, aLe: -36, hL: HAND.fist, hLr: -6, aRu: 32, aRe: -94, bLy: -2, bRy: -5, sy: 1, sx: 1, face: 0 }],
	[0.08, { mo: 0.75 }], [0.18, { mo: 0.12, mw: 1.05 }], [0.28, { mo: 0.85, mw: 0.92 }], [0.4, { mo: 0.15 }], [0.52, { mo: 0.7, mw: 1.05 }], [0.64, { mo: 0.2 }], [0.76, { mo: 0.6 }], [0.9, { mo: 0.3, mw: 1 }],
	[0.14, { hL: HAND.open }], [0.28, { aLu: 158, aLe: 40, hLr: 4, bRy: -10, sy: 1.02, sx: 0.99, face: 8 }, "backOut"], [0.48, { aLu: 152, aLe: 50 }], [0.62, { aLu: 160, aLe: 38, bRy: -5, bLy: -7, aRu: 24, aRe: -100, face: -4 }], [0.8, { aLu: 146, aLe: 16, bLy: -2 }], [0.86, { hL: HAND.fist }],
	[0.22, { bx: 5, br: 8 }, "out"], [0.42, { bx: 4, br: 6 }], [0.56, { bx: -6, br: -4 }], [0.74, { bx: -4, br: -2 }], [0.6, { sy: 0.97, sx: 1.03 }],
	...blink(0.56),
]);

export default { id: "hoot", name: "Hoot", color: C.sky, view: [400, 400], rest, draw, joints, clips };
