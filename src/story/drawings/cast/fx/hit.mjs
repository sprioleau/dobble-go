/* Battle effects around a boss who stands with the feet on (x, y) and is h px tall.
   hitFx(kind, t, { x, y, h })     drawn OVER the boss while the rig plays its hit clip (HIT_CLIP[kind], HIT_DUR[kind] seconds)
   behindFx(kind, t, { x, y, h })  the part of the same effect that belongs BEHIND the boss
   warnFx(kind, t, { x, y, h })    1.0s build-up while the boss plays `windup`: particles gather, a floor ring fills clockwise from the badge
                                   at the front and is full at t = 1, when the attack lands. With { split: true } it draws only what is in
                                   front of the boss; draw warnBehindFx under the boss for the far half of the ring.
   All lines are 2.2px on screen whatever h is. No flicker: nothing blinks, shapes move. */
import { INK, LW, LI, CREAM, YELLOW, GLOW, WHITE, POWER, E, TAU, rad, clamp, lerp, seg, rng, n, badge, P, circle, ellipse, starD, glintD, fill, stroke, inked, piped, about, cloud, quad, trailD, glyph, ellRuns } from "./_fx.mjs";

export const HIT_KINDS = ["match", "spin", "blink", "swap", "spotlight", "jitter"];
export const HIT_CLIP = { match: "hit", spin: "hitSpin", blink: "hitBlink", swap: "hitSwap", spotlight: "hitSpotlight", jitter: "hitJitter" };
export const HIT_DUR = { match: 0.6, spin: 1.5, blink: 1.5, swap: 1.4, spotlight: 1.5, jitter: 1.3 };
export const WARN_DUR = 1.0;
const geo = ({ x = 195, y = 306, h = 180 } = {}) => ({ x, y, h, cy: y - h * 0.52 });
const live = (kind, t) => t >= 0 && t <= (HIT_DUR[kind] ?? 0);

/* ---------- match: a star smack with impact lines, 0.6s ---------- */
const smackAt = (g) => [g.x - g.h * 0.29, g.y - g.h * 0.54];
function matchBehind(t, g) {
	const [px, py] = smackAt(g), s = t < 0.08 ? lerp(0.4, 1.12, E.out(t / 0.08)) : lerp(1.12, 1, E.out(seg(t, 0.08, 0.2))), k = s * (1 - E.in(seg(t, 0.14, 0.3)));
	if (k < 0.03) return "";
	return fill(starD(lerp(px, g.x, 0.5), lerp(py, g.cy, 0.5), g.h * 0.66 * k, g.h * 0.47 * k, 12, -90 + t * 40, (i) => 1 + 0.12 * Math.sin(i * 2.4)), GLOW, 0.9);
}
function matchOver(t, g) {
	const { h } = g, [px, py] = smackAt(g); let s = "";
	// impact lines shoot out and shorten
	const p = E.out(seg(t, 0.02, 0.34)), len = h * 0.2 * (1 - seg(t, 0.12, 0.34));
	if (len > 1) for (let i = 0; i < 9; i++) { const a = rad(-200 + i * 40 + (i % 2) * 9), r0 = h * lerp(0.26, 0.5, p) * (i % 2 ? 1 : 1.12), r1 = r0 + len * (i % 2 ? 0.7 : 1); s += stroke(`M${n(px + Math.cos(a) * r0)} ${n(py + Math.sin(a) * r0)}L${n(px + Math.cos(a) * r1)} ${n(py + Math.sin(a) * r1)}`, INK, LW); }
	// the smack: pops in 3 frames, overshoots, holds, shrinks away
	const k = (t < 0.1 ? lerp(0.25, 1.2, E.out(t / 0.1)) : lerp(1.2, 1, E.out(seg(t, 0.1, 0.2)))) * (1 - E.in(seg(t, 0.24, 0.38)));
	if (k > 0.03) { const R = h * 0.25 * k, rot = -100 + 14 * E.out(seg(t, 0, 0.3)); s += inked(starD(px, py, R, R * 0.52, 8, rot, (i) => (i % 4 === 0 ? 1.18 : 1)), YELLOW) + fill(starD(px, py, R * 0.5, R * 0.24, 8, rot + 22), WHITE); }
	// three stars are knocked loose and fall
	[[-150, 1.05, 0.085], [-62, 1.25, 0.07], [-110, 1.5, 0.055]].forEach(([deg, v, size], i) => {
		const tt = t - 0.04; if (tt < 0) return; const a = rad(deg), sx = px + Math.cos(a) * v * h * tt * 1.5, sy = py + Math.sin(a) * v * h * tt * 1.5 + h * 2.2 * tt * tt, r = h * size * (1 - E.in(seg(t, 0.4, 0.6)));
		if (r > 0.8) s += inked(starD(sx, sy, r, r * 0.46, 5, -90 + tt * (i % 2 ? 500 : -420)), i === 1 ? WHITE : YELLOW);
	});
	return s;
}

/* ---------- spin: a ribbon whirls round the body, 1.5s ---------- */
function ribbons(t, g, part) {
	const { x, y, h } = g, P0 = POWER.spin; let s = "";
	const head = 360 * 2.7 * E.out(seg(t, 0, 1.15)), len = 230 * E.out(seg(t, 0, 0.16)) * (1 - E.inOut(seg(t, 0.72, 1.12)));
	if (len < 4) return "";
	[[0.28, 0.5, 0, -7, 1], [0.74, 0.44, 180, 8, 0.82]].forEach(([up, wide, phase, tilt, wk]) => {
		const cy = y - h * (up + 0.1 * E.sine(seg(t, 0, 1.1)) * (phase ? -1 : 1)), rx = h * wide * lerp(0.82, 1, E.out(seg(t, 0, 0.2))), ry = rx * 0.27, a1 = head + phase, a0 = a1 - len, wMax = h * 0.085 * wk;
		const edge = (off, wm) => ellRuns(x, cy, rx, ry, a0, a1, part, { tilt, step: 5 }).map((run) => {
			const top = [], bot = [];
			for (const [px, py, u] of run) { const w = wm * Math.min(1, (1 - u) * 7) * Math.min(1, u * 1.6) ** 0.7; top.push([px, py - w / 2 + off]); bot.push([px, py + w / 2 + off]); }
			return { top, bot };
		});
		for (const { top, bot } of edge(0, wMax)) s += fill(P([...top, ...bot.slice().reverse()]), CREAM);
		for (const { top, bot } of edge(wMax * 0.18, wMax * 0.36)) s += fill(P([...top, ...bot.slice().reverse()]), P0.tint);
		for (const { top, bot } of edge(0, wMax)) s += stroke(P(top, false), INK, LW) + stroke(P(bot, false), INK, LW);
	});
	return s;
}
function spinOver(t, g) {
	const { x, y, h } = g; let s = ribbons(t, g, "front");
	// wind marks fly off the sides while it is fast
	const sp = seg(t, 0.03, 0.2) * (1 - seg(t, 0.5, 0.8));
	if (sp > 0.02) [[-1, 0.86, 0], [1, 0.52, 0.5], [-1, 0.2, 0.25], [1, 0.95, 0.8]].forEach(([side, up, ph]) => { const u = (t * 2.2 + ph) % 1, px = x + side * h * (0.56 + 0.2 * u), py = y - h * up, l = h * 0.16 * sp * Math.sin(u * Math.PI); if (l > 1.5) s += stroke(`M${n(px)} ${n(py)}q${n(side * l * 0.5)} ${n(-l * 0.16)} ${n(side * l)} ${n(l * 0.1)}`, INK, LW); });
	return s;
}

/* ---------- blink: soft sleepy clouds, 1.5s ---------- */
const CLOUDS = [ // dx, dy (in h, from the feet), size, delay, front
	[-0.5, -0.98, 0.2, 0.0, 0], [0.52, -0.84, 0.17, 0.12, 0], [-0.62, -0.08, 0.19, 0.06, 1], [0.6, -0.12, 0.16, 0.18, 1], [0.04, -1.08, 0.12, 0.26, 0],
];
function clouds(t, g, front) {
	const { x, y, h } = g, B = POWER.blink; let s = "";
	CLOUDS.forEach(([dx, dy, size, delay, f], i) => {
		if (f !== front) return;
		const u = E.out(seg(t, delay, delay + 0.5)), away = E.in(seg(t, 1.05 + i * 0.03, 1.36 + i * 0.03)), k = lerp(0.3, 1, u) * (1 - away) * seg(t, delay, delay + 0.07);
		const out = lerp(1.5, 1, u) + away * 0.5, bob = Math.sin(t * TAU * 0.55 + i * 1.7);
		s += cloud(x + dx * h * out + bob * h * 0.014, y + dy * h * lerp(1, 1, u) + h * 0.16 * (1 - u) + Math.cos(t * TAU * 0.5 + i) * h * 0.012 - away * h * 0.1, h * size * k, { light: B.lite, shade: B.tint });
	});
	return s;
}
function blinkOver(t, g) {
	const { x, y, h } = g, B = POWER.blink; let s = clouds(t, g, 1);
	// a moon and two glints drift up above the head, slow
	const u = seg(t, 0.25, 1.15), k = Math.sin(clamp(u) * Math.PI) ** 0.6 * seg(t, 0.25, 0.4) * (1 - seg(t, 1.0, 1.15));
	if (k > 0.03) {
		const mx = x + h * 0.42 + Math.sin(t * 3) * h * 0.02, my = y - h * (1.02 + 0.16 * E.out(u)), r = h * 0.075 * k;
		s += inked(`M${n(mx + r * 0.5)} ${n(my - r)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 0.55)} ${n(r * 1.55)}a${n(r * 0.8)} ${n(r * 0.8)} 0 1 1 ${n(-r * 0.55)} ${n(-r * 1.55)}z`, GLOW, { width: LI });
		s += fill(glintD(x - h * 0.44, y - h * (0.62 + 0.14 * u), h * 0.045 * k), WHITE) + fill(glintD(x + h * 0.6, y - h * (0.7 + 0.1 * u), h * 0.03 * k), WHITE);
	}
	return s;
}

/* ---------- swap: two arrow trails cross over, then back, 1.4s ---------- */
function swapOver(t, g) {
	const { x, y, h } = g, S = POWER.swap; let s = "";
	const A = [[x - h * 0.62, y - h * 0.3], [x - h * 0.1, y - h * 1.42], [x + h * 0.62, y - h * 0.78]], B = [[x + h * 0.62, y - h * 0.3], [x + h * 0.1, y - h * 1.42], [x - h * 0.62, y - h * 0.78]];
	const arrow = (c, color, t0, t1, rev, k = 1) => {
		const hu = E.inOut(seg(t, t0, t1)), tu = E.inOut(seg(t, t0 + 0.13, t1 + 0.15)), pop = E.backOut(seg(t, t0 - 0.08, t0)) * (1 - E.in(seg(t, t1 + 0.04, t1 + 0.16)));
		if (pop <= 0.03) return "";
		const at = (u) => { const q = quad(c[0], c[1], c[2], rev ? 1 - u : u); return rev ? { ...q, tx: -q.tx, ty: -q.ty } : q; };
		const end = at(1), done = seg(t, t1, t1 + 0.16);
		let o = inked(trailD(at, tu, Math.max(hu, 0.02), h * 0.1 * k * pop, { head: h * 0.23 * k * pop, headLen: h * 0.18 * k * pop }), color);
		if (done > 0 && done < 1) for (let i = 0; i < 4; i++) { const a = rad(45 + i * 90), r0 = h * lerp(0.08, 0.2, E.out(done)), l = h * 0.07 * (1 - done); o += stroke(`M${n(end.x + Math.cos(a) * r0)} ${n(end.y + Math.sin(a) * r0)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`, INK, LW); }
		return o;
	};
	s += arrow(B, S.lite, 0.1, 0.42, false) + arrow(A, S.tint, 0.08, 0.4, false);
	s += arrow(B, S.lite, 0.9, 1.14, true, 0.8) + arrow(A, S.tint, 0.88, 1.12, true, 0.8);
	return s;
}

/* ---------- spotlight: a hard beam from above and a lit pool on the floor, 1.5s ---------- */
function beamShape(t, g) {
	const { x, y, h } = g;
	const wd = t < 0.05 ? 0.07 : t < 0.14 ? lerp(0.07, 1.12, E.out(seg(t, 0.05, 0.14))) : t < 1.2 ? lerp(1.12, 1, E.out(seg(t, 0.14, 0.26))) : lerp(1, 0, E.in(seg(t, 1.2, 1.34)));
	const sway = Math.sin(t * TAU * 0.6) * h * 0.03 * seg(t, 0.3, 0.5) * (1 - seg(t, 1.0, 1.2)), fx = x + sway, fy = y + h * 0.03, rx = h * 0.6 * wd, ry = h * 0.16 * Math.min(1, wd * 1.4), ax = x + h * 0.34, ay = y - h * 2.3, aw = h * 0.07 * Math.min(1, wd * 3);
	return { wd, fx, fy, rx, ry, d: `M${n(ax - aw)} ${n(ay)}L${n(fx - rx)} ${n(fy)}A${n(rx)} ${n(ry)} 0 0 0 ${n(fx + rx)} ${n(fy)}L${n(ax + aw)} ${n(ay)}z` };
}
function spotBehind(t, g) {
	const b = beamShape(t, g); if (b.wd <= 0.01) return "";
	return fill(b.d, GLOW, 0.62) + fill(ellipse(b.fx, b.fy, b.rx, b.ry), "#fffbe0", 0.9) + stroke(ellipse(b.fx, b.fy, b.rx * 0.72, b.ry * 0.7), GLOW, LW, 0.9 * seg(b.wd, 0.5, 1));
}
function spotOver(t, g) {
	const { x, y, h } = g, b = beamShape(t, g), dark = E.out(seg(t, 0, 0.12)) * (1 - E.inOut(seg(t, 1.2, 1.45))); let s = "";
	if (dark > 0.01) s += `<path d="M-3000 -3000h6800v6800h-6800z${b.wd > 0.01 ? b.d : ""}" fill="${INK}" fill-rule="evenodd" opacity="${n(0.5 * dark)}"/>`;
	// dust in the beam
	if (b.wd > 0.6) { const r = rng(7); for (let i = 0; i < 7; i++) { const u = (r() + t * (0.12 + r() * 0.1)) % 1, side = r() * 2 - 1, py = y - h * 1.5 + u * h * 1.4, wide = lerp(0.14, 0.5, (py - (y - h * 1.5)) / (h * 1.5)) * h; s += fill(circle(b.fx + h * 0.2 * (1 - (py - (y - h * 1.5)) / (h * 1.5)) + side * wide, py, 1.3 + r() * 1.3), WHITE, 0.85 * seg(t, 0.2, 0.4) * (1 - seg(t, 1.05, 1.2))); } }
	return s;
}

/* ---------- jitter: bolts crawl round the outline, 1.3s ---------- */
const ZIG = (() => { const r = rng(31); return Array.from({ length: 90 }, (_, i) => (i % 2 ? 1 : -1) * (0.06 + r() * 0.05)); })();
function jitterOver(t, g) {
	const { x, cy, h, y } = g, J = POWER.jitter; let s = "";
	const env = E.out(seg(t, 0.02, 0.12)) * (1 - E.inOut(seg(t, 0.82, 1.04)));
	if (env > 0.02) for (let b = 0; b < 3; b++) {
		const head = b * 120 + 360 * (0.95 * t + 0.07 * Math.sin(t * TAU * 2.2 + b)), span = (64 + 14 * Math.sin(t * 5 + b * 2)) * env, i1 = Math.floor(head / 10), i0 = Math.ceil((head - span) / 10), pts = [];
		const at = (deg, k) => [x + Math.cos(rad(deg)) * h * 0.47 * (1 + k), cy + Math.sin(rad(deg)) * h * 0.56 * (1 + k)];
		pts.push(at(head - span, 0)); for (let i = i0; i <= i1; i++) pts.push(at(i * 10, ZIG[((i % 36) + 36) % 36])); pts.push(at(head, 0.02));
		s += piped(P(pts, false), J.tint, 3.6);
		const [hx, hy] = at(head, 0.02), r = h * (0.055 + 0.012 * Math.sin(t * 9 + b));
		s += inked(starD(hx, hy, r, r * 0.4, 4, head * 0.5), WHITE, { width: LI });
		for (let i = 0; i < 2; i++) { const a = rad(head + 20 + i * 38), r0 = h * 0.085, l = h * 0.05; s += stroke(`M${n(hx + Math.cos(a) * r0)} ${n(hy + Math.sin(a) * r0)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`, INK, LW); }
	}
	// fizzled: three puffs of smoke rise
	[[-0.18, 0.0], [0.14, 0.07], [0.0, 0.14]].forEach(([dx, d], i) => { const u = seg(t, 0.92 + d, 1.3), k = Math.sin(u * Math.PI) ** 0.7; if (u > 0 && u < 1) s += cloud(x + dx * h + Math.sin(u * 4 + i) * h * 0.03, y - h * (0.98 + 0.26 * E.out(u)), h * 0.075 * k, { light: CREAM, shade: "#c9c5b6", lumps: [[-0.6, 0.1, 0.55], [0.1, -0.2, 0.7], [0.7, 0.15, 0.5]] }); });
	return s;
}
function jitterBehind(t, g) {
	const { x, cy, h } = g, k = E.backOut(seg(t, 0.03, 0.14)) * (1 - E.in(seg(t, 0.8, 0.98))); if (k < 0.03) return "";
	const pts = []; for (let i = 0; i < 32; i++) { const a = rad(i * 11.25 + t * 30), tip = i % 2 === 0, rr = (tip ? 1.0 + 0.1 * Math.sin(t * TAU * 1.4 + i * 1.9) : 0.76) * k; pts.push([x + Math.cos(a) * h * 0.68 * rr, cy + Math.sin(a) * h * 0.76 * rr]); }
	return fill(P(pts), GLOW, 0.85);
}

const OVER = { match: matchOver, spin: spinOver, blink: blinkOver, swap: swapOver, spotlight: spotOver, jitter: jitterOver };
const BEHIND = { match: matchBehind, spin: (t, g) => ribbons(t, g, "back"), blink: (t, g) => clouds(t, g, 0), spotlight: spotBehind, jitter: jitterBehind };
/** Over the boss. kind: match | spin | blink | swap | spotlight | jitter. t: seconds since the hit clip started. */
export const hitFx = (kind, t, o) => (OVER[kind] && live(kind, t) ? OVER[kind](t, geo(o)) : "");
/** Behind the boss, same clock. */
export const behindFx = (kind, t, o) => (BEHIND[kind] && live(kind, t) ? BEHIND[kind](t, geo(o)) : "");

/* ---------- warning: the build-up while the boss winds up, 1.0s ---------- */
const ring = (g, grow = 1) => ({ cx: g.x, cy: g.y + g.h * 0.03, rx: g.h * 0.66 * grow, ry: g.h * 0.2 * grow });
function warnRing(kind, t, g, part) {
	const W = POWER[kind] ?? POWER.match, p = clamp(t / WARN_DUR), full = seg(t, 0.94, 1.0), R = ring(g, 1 + 0.07 * Math.sin(full * Math.PI)); let s = "";
	const appear = E.backOut(seg(t, 0, 0.12)); if (appear <= 0.02) return "";
	const r2 = { ...R, rx: R.rx * appear, ry: R.ry * appear }, runs = (a0, a1) => ellRuns(r2.cx, r2.cy, r2.rx, r2.ry, a0, a1, part, { step: 5 });
	for (const run of runs(90, 450)) s += stroke(P(run, false), INK, 9, 0.3);
	if (p > 0.004) for (const run of runs(90, 90 + 360 * p)) s += piped(P(run, false), full > 0 ? WHITE : W.tint, 4.6);
	// the runner at the head of the fill
	const a = 90 + 360 * p, front = Math.sin(rad(a)) >= 0;
	if (p < 0.985 && (part === "all" || (part === "front") === front)) s += inked(circle(r2.cx + Math.cos(rad(a)) * r2.rx, r2.cy + Math.sin(rad(a)) * r2.ry, 5.4), WHITE, { width: LI });
	return s;
}
function warnFront(kind, t, g) {
	const W = POWER[kind] ?? POWER.match, { x, h, cy } = g, R = ring(g), p = clamp(t / WARN_DUR); let s = "";
	// gathering: marks in the power's shape spiral in from far out, more and faster toward the end, and are swallowed at the outline
	const r = rng(kind.length * 13 + 5), N = 20;
	for (let i = 0; i < N; i++) {
		const th = r() * 360, far = 0.95 + r() * 0.3, start = (i / N) ** 0.8 * 0.74, life = lerp(0.36, 0.24, i / N), u = seg(t, start, start + life);
		if (u <= 0 || u >= 1) continue;
		const rr = lerp(far, 0.4, E.in(u)) * h, a = rad(th + 110 * u), size = h * 0.068 * Math.min(1, u * 5) * (1 - E.in(u) * 0.7);
		s += glyph(kind, x + Math.cos(a) * rr * 0.95, cy + Math.sin(a) * rr * 0.82, size, th + u * 300, i % 3 === 2 ? W.lite : W.tint);
	}
	// the badge sits at the front of the ring: it says what is coming, the ring says when
	const pop = E.backOut(seg(t, 0.04, 0.2)), full = seg(t, 0.94, 1.0), size = h * 0.27 * pop * (1 + 0.04 * p + 0.16 * Math.sin(full * Math.PI)), tr = Math.sin(t * TAU * 9) * (0.3 + 2.2 * p * p) * (1 - full);
	if (pop > 0.05) s += about(badge(W.badge, R.cx, R.cy + R.ry + 2, size), R.cx, R.cy + R.ry + 2, { r: tr * 2.2, dx: tr * 0.5 });
	return s;
}
/** Build-up while the boss winds up. t 0 to 1.0s. { split: true } leaves the far half of the ring to warnBehindFx. */
export function warnFx(kind, t, o = {}) {
	if (!(t >= 0 && t <= WARN_DUR)) return ""; const g = geo(o);
	return warnRing(kind, t, g, o.split ? "front" : "all") + warnFront(kind, t, g);
}
/** The far half of the warning ring, to draw under the boss (only with warnFx(..., { split: true })). */
export const warnBehindFx = (kind, t, o = {}) => (t >= 0 && t <= WARN_DUR ? warnRing(kind, t, geo(o), "back") : "");
export default { hitFx, behindFx, warnFx, warnBehindFx, HIT_KINDS, HIT_CLIP, HIT_DUR, WARN_DUR };
