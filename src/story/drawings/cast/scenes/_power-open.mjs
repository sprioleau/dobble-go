/* The power-up screen of _power.mjs, open to new powers: the demo on the disk comes from the scene (o.demo) instead of a closed table.
   Everything else (beats, charm, titles, badge, loop) is the code of _power.mjs, copied because that file is finished and its parts are not exported.
   To merge later: in _power.mjs use `(c.demo ?? DEMO[kind])(t, c)`, add `e.rot`, `o.under` and export charm; then this file can go.
   New options: demo(t, c) -> { rot, dx, dy, deco, under, over, each(i) -> { x, y, sc, op, rot } } and under(t, c), drawn just below the demo disk. */
import { actor } from "../stage.mjs";
import { pose } from "../engine.mjs";
import * as L from "../maps/_lib.mjs";
import { INK, LW, LI, CREAM, YELLOW, GLOW, WHITE, POWER, E, TAU, rad, clamp, lerp, seg, track, mix, rng, n, bdg, badge, sym, P, circle, ellipse, starD, glintD, fill, stroke, inked, piped, group, about, quad, trailD, glyph, title, words } from "../fx/_fx.mjs";
import { impact, shake } from "../fx/stagefx.mjs";
import { T, LOOP, loopFrom, dur, ph, CHARM, FLOOR, dropDefault, enterLeap } from "./_power.mjs";

/* ---------- the charm ---------- */
export function charm(w, { x, y, r = 0, sx = 1, sy = 1, gap = 0, glow = 0, t = 0 }) {
	const R = CHARM.r; let s = "";
	if (glow > 0.01) { // light leaks sideways out of the seam
		const len = glow * (58 + 10 * Math.sin(t * TAU * 1.2));
		for (const side of [-1, 1]) [[-40, 0.7], [-13, 1.15], [12, 0.85], [36, 0.55]].forEach(([deg, k], i) => { const a = rad(deg + 4 * Math.sin(t * TAU * 0.7 + i)), l = R + len * k * 1.3, hw = 2.2 + 3.2 * glow, ca = Math.cos(a), sa = Math.sin(a); s += fill(P([[side * R * 0.7, -gap / 2], [side * (l * ca + hw * sa), -gap / 2 + l * sa - hw * ca], [side * (l * ca - hw * sa), -gap / 2 + l * sa + hw * ca]]), GLOW, 0.92); });
		s += fill(ellipse(0, -gap / 2, R + 3 + 5 * glow, 2 + gap / 2 + 3 * glow), WHITE);
	}
	s += inked(`M${-R} 0A${R} ${R} 0 0 0 ${R} 0z`, w.dark) + fill(`M${-R + 5} 6A${R - 5} ${R - 5} 0 0 0 ${R - 5} 6z`, mix(w.dark, INK, 0.16), 0.6);
	s += `<g transform="translate(0 ${n(-gap)})">` + inked(`M${-R} 0A${R} ${R} 0 0 1 ${R} 0z`, w.base) + stroke(`M${-R + 9} -9A${R - 9} ${R - 9} 0 0 1 -9 ${-R + 9}`, w.pale, 3.4) + stroke(circle(0, -R - 5, 5.5), INK, LW) + `</g>`;
	s += inked(starD(0, -gap / 2, 13, 6.2, 5), YELLOW);
	return group(s, { x, y, r, sx, sy });
}
const SYMS = [30, 47, 33, 7, 46, 42];
export const SLOT = SYMS.map((id, i) => { const a = rad(-90 + i * 60 + [4, -6, 5, -3, 6, -5][i]); return { id, a: -90 + i * 60 + [4, -6, 5, -3, 6, -5][i], x: Math.cos(a) * 57, y: Math.sin(a) * 57, size: [47, 43, 47, 42, 46, 43][i], rot: [-12, 18, -8, 24, -20, 10][i] }; });
const R = 92;
function disk(t, c) {
	const pop = E.backOut(seg(t, T.disk, T.disk + 0.35)); if (pop <= 0.02) return "";
	const d = c.demo(t, c), rot = d.rot ?? 0;
	const bump = 0.09 * Math.exp(-(t - T.hit) / 0.09) * Math.cos((t - T.hit) * 34) * (t >= T.hit ? 1 : 0) + 0.08 * Math.exp(-(t - T.on) / 0.09) * Math.cos((t - T.on) * 30) * (t >= T.on ? 1 : 0);
	let face = fill(circle(5, 7, R), INK, 0.34) + inked(circle(0, 0, R), CREAM, { width: 2.4 }) + stroke(`M${-R + 9} -14A${R - 9} ${R - 9} 0 0 1 -30 ${-R + 14}`, WHITE, 4);
	let inner = d.under ?? "", top = "";
	SLOT.forEach((q, i) => { const e = d.each?.(i) ?? {}, o = e.op ?? 1; if (o < 0.01) return; const it = sym(q.id, e.x ?? q.x, e.y ?? q.y, q.size * (e.sc ?? 1), q.rot + (e.rot ?? 0), n(o)); if (e.top) top += it; else inner += it; });
	inner += top;
	let landed = ""; if (t >= T.on) { const k = 1 + 0.34 * Math.exp(-(t - T.on) / 0.07) * Math.cos((t - T.on) * 26); landed = `<g transform="scale(${+k.toFixed(3)} ${+(2 - k).toFixed(3)})">${d.lit ? fill(circle(0, 0, 27), GLOW) : ""}${bdg(c.badge, 0, 0, 46)}</g>`; }
	const body = face + `<g transform="rotate(${n(rot)})">${inner}${d.lit ? "" : landed}</g>` + (d.over ?? "") + (d.lit ? landed : "") + (d.deco ?? "");
	return group(body, { x: c.DISK.x + (d.dx ?? 0), y: c.DISK.y + (d.dy ?? 0) + 70 * (1 - E.out(seg(t, T.disk, T.disk + 0.3))), sx: pop * (1 + bump), sy: pop * (1 - bump) });
}

/* ---------- the teammate ---------- */
function act(rig, cues, t, place) { // cues: [[start, clip, rate]]
	let i = 0; while (i + 1 < cues.length && t >= cues[i + 1][0]) i++;
	const [s0, clip, rate = 1] = cues[i], prev = cues[i - 1], cl = rig.clips[clip], at = (r, d) => (typeof r === "function" ? r(d) : d * r), lt = cl.loop ? at(rate, t - s0) : Math.min(at(rate, t - s0), cl.dur);
	let from; if (prev) { const pc = rig.clips[prev[1]], v = at(prev[2] ?? 1, s0 - prev[0]); from = { clip: prev[1], t: pc.loop ? v : Math.min(v, pc.dur) }; }
	const extra = place.tweak?.(pose(rig, clip, lt), t);
	return actor(rig, clip, lt, { ...place, from, extra });
}
export function powerScene(kind, o = {}) {
	const W = POWER[kind], w = W.world, rig = W.rig, side = o.side ?? -1, X = (v) => (side < 0 ? v : 390 - v), dir = -side;
	const c = { kind, W, w, rig, side, dir, X, badge: W.badge, CH: { x: X(o.chx ?? 140), y: 442, h: o.h ?? 200 }, BADGE: { x: X(o.bx ?? 312), y: o.by ?? 246, size: 92 }, DISK: { x: X(256), y: 584 }, charmX: o.charmX ?? 195, wall: mix(w.deep, INK, o.dark ? 0.58 : 0.36), floor: mix(w.deep, INK, o.dark ? 0.34 : 0.18), ...o };
	const atk = rig.clips.attack.dur, tIdle = T.attack + atk, idleRate = rig.clips.idle.dur / LOOP;
	const cheer0 = T.enter + (o.cheerDelay ?? 0), span = T.landed - T.enter;
	const cues = [...(o.lurk ? [[0, "idle", idleRate]] : []), [cheer0, "cheer", o.enterClip ? (d) => o.enterClip(d / span) : rig.clips.cheer.dur / (T.landed - cheer0)], [T.landed, "idle", idleRate], [T.wind, "windup", 1 / (T.attack - T.wind)], [T.attack, "attack", 1], [tIdle, "idle", idleRate]];
	const drop = o.drop ?? dropDefault;

	function backdrop(t) {
		let s = `<rect x="-20" y="-20" width="430" height="884" fill="${c.wall}"/>`;
		// rays open from the burst and keep turning slowly (one wedge per loop: seamless)
		const open = E.out(seg(t, T.burst, T.burst + 0.4)), turn = ph(t) * 30 * (o.rayTurn ?? 1);
		if (open > 0.01) { const col = mix(w.dark, c.wall, 0.72); for (let i = 0; i < 12; i++) { const a = rad(i * 30 + turn), b = rad(i * 30 + 15 + turn), RR = 1700 * open; s += fill(`M195 330L${n(195 + Math.cos(a) * RR)} ${n(330 + Math.sin(a) * RR)}L${n(195 + Math.cos(b) * RR)} ${n(330 + Math.sin(b) * RR)}z`, col); } }
		s += fill(circle(195, 320, 150 + 12 * open), mix(w.dark, c.wall, 0.55)) + fill(circle(195, 320, 104 + 10 * open), mix(w.base, c.wall, 0.6));
		s += o.sky?.(t, c) ?? "";
		for (const [fn, px, py, ps, opt] of o.props ?? []) s += L.put(px, py ?? FLOOR, ps, fn, { tint: c.wall, amt: 0.66, far: true, ...opt });
		s += `<rect x="-20" y="${FLOOR}" width="430" height="${864 - FLOOR}" fill="${c.floor}"/>`;
		let chk = ""; for (let r = 0; r < 9; r++) for (let q = -1; q < 5; q++) chk += `M${q * 100 + (r % 2) * 50 - 5} ${FLOOR + r * 50}h50v50h-50z`; // the game's 50px checks, quiet
		s += fill(chk, INK, 0.1) + fill(ellipse(195, FLOOR + 30, 178, 24), mix(w.dark, c.floor, 0.5)) + stroke(`M-24 ${FLOOR}H414`, INK, LW);
		return s;
	}
	function charmLayer(t) {
		if (t >= T.burst + 0.6) return "";
		let s = "";
		if (t < T.burst) {
			const d = drop(t), u = seg(t, T.charge, T.burst), f = o.charge?.(u, t, c) ?? {}, quiet = f.quiet ?? 1;
			const amp = (0.4 + 3.6 * u * u) * quiet * (t >= T.charge ? 1 : 0), pre = seg(t, T.burst - 0.1, T.burst), k = 1 - 0.2 * E.inOut(u);
			s += fill(ellipse(d.x, FLOOR + 24, 30 * k * clamp(1 - (CHARM.y - d.y) / 300, 0.3, 1), 6), INK, 0.3);
			// sparks are pulled in while it charges
			const r = rng(11); for (let i = 0; i < 12; i++) { const th = r() * 360, far = 90 + r() * 60, st = T.charge + (i / 12) * 0.5, v = seg(t, st, st + 0.3); if (v > 0 && v < 1) s += glyph(kind, d.x + Math.cos(rad(th + v * 90)) * lerp(far, 22, E.in(v)), d.y + Math.sin(rad(th + v * 90)) * lerp(far, 22, E.in(v)) * 0.9, 6.5 * (1 - 0.5 * v) * Math.min(1, v * 6), th, i % 3 ? W.tint : W.lite); }
			s += f.under ?? "";
			s += charm(w, { x: d.x + Math.sin(t * TAU * 11) * amp + (f.dx ?? 0), y: d.y + (f.dy ?? 0) + Math.cos(t * TAU * 13) * amp * 0.3, r: (d.r ?? 0) + (f.r ?? 0) + Math.sin(t * TAU * 9.5) * amp * 1.4, sx: (d.sx ?? 1) * (f.sx ?? 1) * k * (1 + 0.2 * pre), sy: (d.sy ?? 1) * k * (1 - 0.2 * pre), gap: 5 * u * u + 3 * pre, glow: E.in(u) * (f.glow ?? 1), t });
			s += f.over ?? "";
		} else {
			const b = t - T.burst, cx = CHARM.x, cy = CHARM.y;
			// the two halves are thrown off
			for (const [vx, vy, spin, top] of [[-150, -420, -500, 1], [170, -260, 420, 0]]) { const k = 1 - E.in(seg(b, 0.25, 0.55)); if (k > 0.03) s += group(top ? inked(`M-40 0A40 40 0 0 1 40 0z`, w.base) : inked(`M-40 0A40 40 0 0 0 40 0z`, w.dark), { x: cx + vx * b, y: cy + vy * b + 900 * b * b, r: spin * b, sx: k }); }
			const k = (b < 0.1 ? lerp(0.3, 1.15, E.out(b / 0.1)) : lerp(1.15, 1, seg(b, 0.1, 0.2))) * (1 - E.in(seg(b, 0.18, 0.36)));
			if (k > 0.03) s += inked(starD(cx, cy - 10, 92 * k, 52 * k, 10, -90 + b * 60, (i) => (i % 4 === 0 ? 1.16 : 1)), GLOW) + fill(starD(cx, cy - 10, 52 * k, 28 * k, 10, -72), WHITE);
			const ring = seg(b, 0.02, 0.5); if (ring > 0 && ring < 1) s += stroke(circle(cx, cy - 10, lerp(40, 190, E.out(ring))), CREAM, LW, 1 - ring);
			const r = rng(5); for (let i = 0; i < 12; i++) { const a = rad(i * 30 + r() * 20), v = 150 + r() * 170, px = cx + Math.cos(a) * v * b, py = cy - 10 + Math.sin(a) * v * b + 420 * b * b, sz = (5 + r() * 4) * (1 - E.in(seg(b, 0.3, 0.6))); s += glyph(i % 2 ? kind : "match", px, py, sz, i * 50 + b * 300, [W.tint, YELLOW, w.lite][i % 3]); }
		}
		return c.charmX === 195 ? s : `<g transform="translate(${c.charmX - 195} 0)">${s}</g>`;
	}
	function badgeLayer(t) {
		if (t < T.burst || t >= T.on) return "";
		const B = c.BADGE, D = c.DISK; let x, y, size, r;
		if (t < T.fly) {
			const e = E.out(seg(t, T.burst, T.burst + 0.5)), q = quad([c.charmX, CHARM.y - 10], [c.charmX, B.y - 90], [B.x, B.y], e), bob = seg(t, T.burst + 0.5, T.burst + 0.9);
			x = q.x; y = q.y + bob * 5 * Math.sin((t - T.burst) * TAU / 1.6); size = B.size * (seg(t, T.burst, T.burst + 0.28) < 1 ? lerp(0.3, 1, E.backOut(seg(t, T.burst, T.burst + 0.28))) : 1); r = lerp(-200, 0, E.out(seg(t, T.burst, T.burst + 0.55))) + 4 * Math.sin((t - T.burst) * TAU / 2.2) * bob;
		} else {
			// anticipation: lift and swell; then a swoop down to the middle of the disk, shrinking
			const y0 = B.y + 5 * Math.sin((T.fly - T.burst) * TAU / 1.6), a = E.out(seg(t, T.fly, T.fly + 0.16)), e = E.in(seg(t, T.fly + 0.16, T.on)), q = quad([B.x, y0 - 16], [B.x + dir * 50, B.y + 60], [D.x, D.y], e);
			x = q.x; y = t < T.fly + 0.16 ? y0 - 16 * a : q.y; size = lerp(B.size * (1 + 0.12 * a), 46, e); r = dir * 360 * e;
		}
		let s = "";
		if (t < T.fly) { const k = E.out(seg(t, T.burst + 0.2, T.burst + 0.6)) * (1 - E.in(seg(t, T.fly - 0.32, T.fly - 0.02))), tw = 0.5 + 0.5 * Math.sin(t * TAU / 1.2); s += fill(starD(x, y, 68 * k, 51 * k, 12, t * 20), mix(w.lite, c.wall, 0.35), 0.9) + fill(glintD(x + 48, y - 44, 13 * k * tw), WHITE) + fill(glintD(x - 52, y + 30, 8 * k * (1 - tw)), WHITE); }
		else { const e = seg(t, T.fly + 0.16, T.on); if (e > 0.1) s += fill(trailD((u) => quad([c.BADGE.x, c.BADGE.y - 16], [c.BADGE.x + dir * 50, c.BADGE.y + 60], [D.x, D.y], u), Math.max(0, E.in(e) - 0.22), E.in(e), size * 0.34, { steps: 10 }), W.lite, 0.8); }
		return s + about(badge(W.badge, x, y, size), x, y, { r });
	}
	function zip(t) { // the attack reaches the disk
		const D = c.DISK, zf = o.zipFrom ?? [84, -120], a = [c.CH.x + dir * zf[0], c.CH.y + zf[1]], b = [D.x - dir * 30, D.y - 78], m = o.zipMid ? [a[0] + dir * o.zipMid[0], a[1] + o.zipMid[1]] : [b[0] + dir * 70, a[1] - 10], at = (u) => quad(a, m, b, u);
		const hu = E.in(seg(t, T.attack + 0.08, T.hit)), tu = E.inOut(seg(t, T.attack + 0.16, T.hit + 0.1)); let s = "";
		if (hu > 0.02 && tu < 0.99) s += inked(trailD(at, tu, hu, 15, { steps: 12 }), W.tint) + fill(trailD(at, lerp(tu, hu, 0.5), hu, 6, { steps: 8 }), W.lite);
		const p = t - T.hit; if (p >= 0 && p < 0.3) { const k = (p < 0.07 ? lerp(0.3, 1.15, p / 0.07) : 1) * (1 - E.in(seg(p, 0.14, 0.3))); s += inked(starD(b[0], b[1], 30 * k, 15 * k, 8, -100), W.tint) + fill(starD(b[0], b[1], 15 * k, 7 * k, 8, -78), WHITE); }
		return s;
	}
	function landing(t) { // the badge is now a symbol: a ring and glints that keep time with the loop
		if (t < T.on) return ""; const D = c.DISK, p = t - T.on; let s = "";
		const ring = seg(p, 0, 0.4); if (ring < 1) s += stroke(circle(D.x, D.y, lerp(24, 70, E.out(ring))), YELLOW, LW, 1 - ring);
		if (p < 0.5) for (let i = 0; i < 6; i++) { const a = rad(i * 60 + 20), r0 = lerp(30, 58, E.out(seg(p, 0, 0.35))), l = 10 * (1 - seg(p, 0.15, 0.45)); if (l > 0.5) s += stroke(`M${n(D.x + Math.cos(a) * r0)} ${n(D.y + Math.sin(a) * r0)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`, YELLOW, LW); }
		const tw = Math.sin(ph(t) * TAU), k = E.backOut(seg(p, 0.1, 0.4));
		s += piped(circle(D.x, D.y, (29 + 1.5 * tw) * k), YELLOW, 2.6);
		s += inked(glintD(D.x + 25, D.y - 25, (8 + 4 * tw) * k), YELLOW, { width: LI }) + inked(glintD(D.x - 26, D.y + 21, (6.5 - 3 * tw) * k), YELLOW, { width: LI });
		return s;
	}
	function titles(t) {
		let s = "";
		const a = seg(t, T.burst + 0.05, T.burst + 0.4); if (a > 0) { const k = a < 0.35 ? lerp(1.32, 0.94, E.in(a / 0.35)) : lerp(0.94, 1, E.out(seg(a, 0.35, 1))); s += about(title(W.name, 195, 114, 40, CREAM), 195, 102, { sx: k, op: seg(a, 0, 0.2) }); const np = E.backOut(seg(t, T.burst + 0.02, T.burst + 0.3)); s += about(title("New power", 195, 72, 19, YELLOW, { drop: 2 }), 195, 66, { sx: np }); }
		const b = E.out(seg(t, T.hit + 0.1, T.hit + 0.5)); if (b > 0) s += words(c.line, 195, 146 + 8 * (1 - b), 15.5, CREAM, { op: b });
		const p = E.backOut(seg(t, T.on + 0.08, T.on + 0.4)); if (p > 0.03) {
			const lx = X(60), ly = 578, nod = 2 * Math.sin(ph(t) * TAU * 2);
			let lab = title("New", lx, ly, 19, YELLOW, { drop: 2 }) + title("symbol", lx, ly + 21, 19, YELLOW, { drop: 2 });
			const ax = lx + dir * (54 + nod), ay = ly + 4; lab += stroke(`M${n(ax)} ${ay}h${dir * 16}`, CREAM, LW) + stroke(`M${n(ax + dir * 10)} ${ay - 6}l${dir * 6} 6l${-dir * 6} 6`, CREAM, LW);
			s += about(lab, lx, ly + 6, { sx: p });
		}
		return s;
	}
	function teammate(t) {
		const before = o.lurk && t < T.enter;
		if (t < T.enter && !before) return "";
				const u = (t - T.enter) / (T.landed - T.enter), e = before ? { x: c.CH.x, y: c.CH.y } : u < 1 ? (o.enter ?? enterLeap)(u, c) : { x: c.CH.x, y: c.CH.y }, ld = t - T.landed, sq = ld >= 0 && ld < 0.22 && !o.noSquash ? Math.sin(ld / 0.22 * Math.PI) : 0;
		let s = fill(ellipse(e.x, c.CH.y + 3, 52 * clamp(1 - (c.CH.y - e.y) / 320, 0.4, 1), 7), INK, 0.28 * (e.op ?? 1));
		s += (u < 1 ? e.under ?? "" : "");
		const body = act(rig, cues, t, { x: e.x, y: e.y, h: c.CH.h * (e.k ?? 1), flip: W.flip * (side < 0 ? 1 : -1), op: e.op ?? 1, tweak: o.tweak && ((p, tt) => o.tweak(p, tt, c)) });
		return s + about(body, e.x, e.y, { r: e.r ?? 0, sx: (e.sx ?? 1) * (1 + 0.1 * sq), sy: 1 - 0.13 * sq });
	}
	function draw(time) {
		const t = clamp(time, 0, T.end); L.resetIds();
		const tUp = T.fly + (o.badgeBehind ?? 0), hover = t < tUp ? badgeLayer(t) : "", inFront = o.badgeFront || t < T.enter; // the badge hangs behind the teammate, so a raised hand is never hidden
		let st = backdrop(t) + (o.behind?.(t, c) ?? "") + charmLayer(t) + (inFront ? "" : hover) + `<g id="tm">${teammate(t)}</g>` + (o.front?.(t, c) ?? "") + (inFront ? hover : "") + (o.under?.(t, c) ?? "") + disk(t, c) + zip(t) + landing(t) + (t >= tUp ? badgeLayer(t) : "");
		return shake(st, impact(t - T.burst, 1.1), 195, 380) + titles(t);
	}
	return { id: `power-${kind}`, name: `New power: ${W.name}`, dur, loopFrom, draw };
}
export { T, LOOP, CHARM, FLOOR, ph };
