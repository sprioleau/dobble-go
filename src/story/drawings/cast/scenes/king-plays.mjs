/* The end: the King sulks by his pile of taken symbols, the squad peeks round a pillar, Slice sends him a disk, he lights up and holds it high,
   the symbols fly home and everyone plays round one big disk. 12.8s, four shots. */
import { L, INK, O, I, n, cl, lerp, seg, tr, bump, pop, shake, wiggle, ez, g, about, poseOf, set, draw, aim, handOn, walk, text, rays, checks, disk, diskSpot, fly, burst, sparkle, puff, streaks, whip, whipX, confetti } from "./_fx.mjs";
import slice from "../rigs/slice.mjs"; import dizzy from "../rigs/dizzy.mjs"; import flick from "../rigs/flick.mjs"; import twins from "../rigs/twins.mjs"; import iris from "../rigs/iris.mjs"; import zap from "../rigs/zap.mjs"; import king from "../rigs/king.mjs";
const { put } = L;
const DUR = 12.8, HZ = 548, FLOOR = 640; // horizon of the hall floor, and where the actors stand
const T = { idea: 2.45, cutB: 3.2, wind: 3.75, throw: 4.55, whip: 4.84, roll: 5.0, stop: 5.85, offered: 5.7, joy: 6.84, pick: 7.3, lift: 7.56, home: 7.75, up: 9.3, table: 9.6, caption: 10.75, jump: 11.2 };
const GIFT = [38, 30, 47, 33, 7, 46, 17]; // the squad's own symbols, and a star
const PILE = [2, 9, 17, 30, 33, 38, 47, 46, 7, 1, 26, 31, 60, 32, 35, 54, 29, 27];

/* ---------- the throne room ---------- */
const hall = (t, o) => g(`translate(0 ${HZ - 612})`, hall0(t, o));
function hall0(t, { cx = 250, throne = true, warm = 0, thr = 0, banR = 158, light = "" } = {}) {
	const c = L.mk(1), wall = L.mix("#c9432d", "#e5553d", warm);
	let s = `<rect y="-40" width="390" height="660" fill="${wall}"/>`;
	[[cx - 226, 250], [cx - 130, 150], [cx + 106, 170], [cx - 216, 470], [cx + 96, 420], [cx - 150, 560], [cx + 130, 540]].forEach(([x, y]) => { s += `<path d="M${x} ${y}h26M${x + 12} ${y + 12}h26" stroke="${L.mix("#b3331f", "#c9432d", warm)}" stroke-width="5" fill="none"/>`; });
	// the great window, pale and without line; its light falls on the floor
	s += `<path d="M${cx - 124} 612V330a124 124 0 0 1 248 0v282z" fill="#f07a58"/><path d="M${cx - 104} 612V332a104 104 0 0 1 208 0v280z" fill="${L.mix("#f7a97a", "#ffb37f", warm)}"/><path d="M${cx - 84} 612V334a84 84 0 0 1 168 0v278z" fill="${L.mix("#f7c690", "#ffd9a0", warm)}"/><path d="M${cx} 250v362M${cx - 84} 400h168" stroke="${L.mix("#f7a97a", "#ffb37f", warm)}" stroke-width="5" fill="none"/>`;
	// banners
	const ban = (x) => c.S(`M${x - 15} 170h30v66l-15 -12l-15 12z`, "#2d76ff", "#1b4fc9", { off: 4 }) + L.sym(42, x, 196, 22);
	s += light + ban(cx - 158) + ban(cx + banR);
	// floor and carpet
	s += checks("kp-g", 612, 320, "#f6c93a") + `<rect y="613" width="390" height="8" fill="${INK}" opacity=".1"/>`;
	s += `<path d="M${cx - 62} 612h124l90 330h-304z" fill="#c73a26"/><path d="M${cx - 50} 612l-78 330M${cx + 50} 612l78 330" stroke="#f6c93a" stroke-width="4" fill="none"/><path d="M-4 612h398" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
	if (throne) {
		// the throne, far and without line so that he never merges with it
		const tx = cx + thr, a = L.mix("#e0703f", "#ee8a4c", warm), b = L.mix("#b93a24", "#c9432d", warm);
		s += `<path d="M${tx - 84} 612V424q0 -52 84 -62q84 10 84 62v188z" fill="${a}"/><path d="M${tx - 62} 612V438q0 -36 62 -44q62 8 62 44v174z" fill="${b}"/><circle cx="${tx}" cy="358" r="14" fill="${a}"/><path d="M${tx - 108} 612v-66q0 -12 12 -12h8q12 0 12 12v66zM${tx + 76} 612v-66q0 -12 12 -12h8q12 0 12 12v66z" fill="${a}"/>`;
	}
	return s;
}
function drapes() {
	const c = L.mk(1);
	let s = c.S(`M-6 -6h402v60q-50 44 -100 8q-50 40 -101 6q-51 34 -101 -6q-50 36 -100 -8z`, "#b3331f", "#8a2112", { off: 6 }) + `<path d="M-6 54q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${L.YELLOW}" stroke-width="4"/><path d="M-6 57q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${INK}" stroke-width="${I}"/>`;
	[[94, 64], [195, 72], [296, 64]].forEach(([x, y]) => { s += c.S(L.circ(x, y, 6), L.YELLOW, "#e39a12", { off: 2 }); });
	return s;
}
/** A gold pillar in front of everything, at the left edge. */
function pillar(x1 = 54) {
	const c = L.mk(1), x0 = x1 - 84;
	return c.S(`M${x0} 860V86h${x1 - x0}v774z`, "#f6c93a", "#e39a12", { off: 9 }) + `<path d="M${x1 - 34} 90v770M${x1 - 14} 90v770" stroke="#e39a12" stroke-width="${I}" fill="none"/>` + c.S(`M${x0 - 10} 86q0 -18 10 -18h${x1 - x0}q10 0 10 18z`, "#fbe07a", "#e39a12", { off: 3 });
}
/** The heap of taken symbols. left(i): 1 while symbol i is still there. Top ones leave first. */
const HEAP = (() => { const r = L.rng(21), out = []; [[5, 0], [4, 34], [3, 66], [2, 96], [1, 122]].forEach(([cnt, up], row) => { for (let i = 0; i < cnt; i++) out.push({ dx: (i - (cnt - 1) / 2) * 40 + (r() - 0.5) * 10, dy: -up - 22 + (r() - 0.5) * 6, size: 48 + r() * 9, rot: (r() - 0.5) * 50, row }); }); return out; })();
const heapOrder = HEAP.map((_, i) => i).reverse(); // launch order: from the top down
const PS = 0.6; // the heap is drawn at this size
function pile(x, y, left = () => 1, shiver = 0) {
	const lf = HEAP.reduce((a, _, i) => a + Math.min(1, left(i)), 0) / HEAP.length; // the shadow shrinks with the pile
	let s = lf > 0.02 ? L.shadow(x, y + 2, 112 * PS * Math.sqrt(lf), 9 * Math.sqrt(lf), 0.18) : "";
	HEAP.forEach((h, i) => { const k = left(i); if (k > 0.02) s += L.sym(PILE[i % PILE.length], x + h.dx * PS + shiver * Math.sin(i * 2.4), y + h.dy * PS, n(h.size * PS * 1.12 * k), n(h.rot)); });
	return s;
}

/* ---------- shot 1: he sulks, they peek ---------- */
const KA = { x: 276, y: FLOOR, h: 160 }, PA = [322, 764];
const PEEK = [ // back to front: each stands further forward, so the four heads stack up the pillar's edge
	{ rig: flick, y: 546, h: 150, t0: 1.3, eyes: 0.5 },
	{ rig: slice, y: 648, h: 150, t0: 0.85, eyes: 0.34 },
	{ rig: dizzy, y: 720, h: 128, t0: 1.6, eyes: 0.4 },
	{ rig: twins, y: 806, h: 140, t0: 1.95, eyes: 0.3 },
];
const WORRY = { px: 0.9, py: 0.2, lidL: 0.05, lidR: 0.05, bLy: -8, bRy: -10, bLr: -14, bRr: 14, mo: 0.05, mc: -0.2, mw: 26, pxA: 0.9, pxB: 0.9, pyA: 0, pyB: 0, lidLA: 0.05, lidRA: 0.05, turnA: 10 };
function peekers(t, edge) {
	let s = "";
	PEEK.forEach((c) => {
		if (t < c.t0) return; // nobody shows before their turn
		// eyes first (half a lean), a look, then the head and shoulders
		const out = tr(t, [[c.t0, 0], [c.t0 + 0.22, 0.5, "back.out(1.6)"], [c.t0 + 0.22 + c.eyes, 0.5], [c.t0 + 0.46 + c.eyes, 1, "back.out(1.4)"]]);
		const me = c.rig === slice, idea = me ? tr(t, [[T.idea - 0.07, 0], [T.idea, -0.5, "sine"], [T.idea + 0.16, 1, "back.out(2.6)"]]) : 0;
		const p = set(poseOf(c.rig, "idle", 0.3 + c.t0), WORRY);
		set(p, { aRx: 300, aRy: 250, aLx: 100, aLy: 250, hR: 1, hL: 1 }); // hands down, behind the pillar
		if (me) set(p, { bLy: -15, bRy: -15, bLr: 0, bRr: 0, mo: 0.5, mc: 0.9, mw: 44 }, cl(idea));
		const x = edge - 14 - 80 * (1 - Math.min(1, out * 2)), lean = 23 * out + 3 * idea + 1.2 * Math.sin(t * 2 + c.y);
		s += about(x, c.y, { r: lean, y: -5 * idea }, draw(c.rig, p, { x, y: c.y, h: c.h }));
	});
	return s;
}
function sulkShot(t) {
	let s = hall(t, { cx: KA.x });
	const pk = poseOf(king, "sulk", t); set(pk, { hR: 1, hRr: -70, aRs: 1, hL: 3, hLr: 0 }); aim(king, pk, KA, "R", [KA.x + 2, KA.y - 34], { reach: 220 }); aim(king, pk, KA, "L", [KA.x - 78, KA.y - 6], { reach: 220 }); // one fist props his chin, the other hand lies flat on the floor // chin on his fist
	{ const sl = seg(t, 0.3, 0.9, "sine.inOut"); set(pk, { sy: (pk.sy ?? 1) * (1 - 0.035 * sl), r: (pk.r ?? 0) - 2 * sl }); } // a slow slump
	s += draw(king, pk, KA);
	// a sigh
	[1.05, 2.9].forEach((t0) => { const u = (t - t0) / 0.9; if (u > 0 && u < 1) s += `<g opacity="${n(Math.sin(Math.PI * u) * 0.85)}"><circle cx="${n(KA.x - 74 - 26 * u)}" cy="${n(KA.y - 86 - 18 * u)}" r="${n(5 + 5 * u)}" fill="#fff"/><circle cx="${n(KA.x - 88 - 34 * u)}" cy="${n(KA.y - 98 - 22 * u)}" r="${n(3 + 4 * u)}" fill="#fff"/></g>`; });
	s += pile(PA[0], PA[1]) + peekers(t, 54);
	// Slice has an idea
	s += sparkle(136, 503, 15, t, T.idea + 0.1, 0.55, "#fff7d6") + burst(136, 503, t, T.idea + 0.14, { r: 26, count: 6, col: "#fff7d6", rot: 0.3 });
	return s + pillar(54) + drapes();
}

/* ---------- shot 2: Slice sends the disk ---------- */
const SB = { x: 200, y: 668, h: 214 }, WB = { t0: T.cutB - 0.25, t1: T.cutB + 0.42, x0: 44, x1: SB.x, h: SB.h, steps: 2, lift: 30 };
const REL = T.throw + 0.15, GR = 30;
function slicePoseB(t) {
	const w = walk(slice, t, WB), place = { ...SB, x: w.x }, p = poseOf(slice, [[0, "idle"], [T.wind, "windup", 0.18, 0, 1.25], [T.throw, "attack", 0.05]], t);
	if (t < WB.t1) set(p, w.extra);
	// until the wind-up he holds the disk out in front, in clear space, and looks at it
	const hold = 1 - seg(t, T.wind - 0.06, T.wind + 0.12);
	if (hold > 0) { set(p, { hR: 0, hRr: 0, px: 0.9, py: 0.1 }, hold); aim(slice, p, place, "R", [place.x + 76, SB.y - 124 + (p.y ?? 0) * 0.7], { reach: 84, k: hold }); }
	return { p, place };
}
/** The disk sits just past his glove, away from his body, and is drawn behind him: the fingers lie over its rim. */
function inHand(t) { const { p, place } = slicePoseB(t), [hx, hy] = handOn(slice, p, place, "R"), cx = place.x, cy = SB.y - 100, l = Math.hypot(hx - cx, hy - cy) || 1; return [Math.max(75, hx + (hx - cx) / l * 20), hy + (hy - cy) / l * 20 - 4]; }
function throwShot(t) {
	let s = hall(t, { cx: 70, throne: false });
	const { p, place } = slicePoseB(t);
	const held = () => { const [dx, dy] = inHand(t); return disk(dx, dy, GR, GIFT, { rot: 10 - 120 * seg(t, T.wind, T.throw) + 300 * seg(t, T.throw, REL) }); };
	const body = draw(slice, p, place); s += body;
	if (t < REL) { const [hx, hy] = handOn(slice, p, place, "R"); s += held() + `<clipPath id="kp-grip"><circle cx="${n(hx + 6)}" cy="${n(hy)}" r="17"/></clipPath><g clip-path="url(#kp-grip)">${body.replace(/id="(a\d+c\d+)"/g, 'id="g$1"').replace(/url\(#(a\d+c\d+)\)/g, "url(#g$1)")}</g>`; }
	if (t >= REL && t < T.whip + 0.02) { const [x0, y0] = inHand(REL), u = t - REL; s += streaks(x0 + 1100 * u - 24, y0 + 60, 80, t, 12) + disk(x0 + 1500 * u, y0 + 200 * u * u, GR, GIFT, { rot: 310 + 1100 * u }); }
	return s + pillar(40) + drapes();
}

/* ---------- shot 3: for me? ---------- */
const KB = { x: 256, y: FLOOR, h: 196 }, STOP = 112, PB = [312, 764];
const UP = [KB.x - 112, KB.y - 136]; // where his left hand holds the disk high
const HLR = 0;
function kingPoseC(t) {
	const p = poseOf(king, [[0, "sulk"], [T.offered, "offered", 0.1], [T.lift - 0.02, "cheer", 0.24, 0, 1]], t);
	if (t < T.offered) set(p, { px: -0.9, py: 0.5, lidL: 0.2, lidR: 0.2 }, seg(t, T.roll + 0.2, T.roll + 0.4)); // his eyes find the disk as it rolls in
	// he picks it up: lean to it, take it, lift it high in one arc with an overshoot
	const lean = bump(t, T.pick, T.lift + 0.1), up = tr(t, [[T.lift - 0.06, 0], [T.lift + 0.24, 1, "back.out(2.2)"]]), k = seg(t, T.pick, T.pick + 0.2, "power2.out");
	p.r -= 10 * lean;
	if (k > 0) {
		const floor = [STOP + 16, KB.y - GR - 6], high = [UP[0], UP[1] + (p.y ?? 0) * 0.6], hand = [lerp(floor[0], high[0], up), lerp(floor[1], high[1], up) - 26 * Math.sin(Math.PI * cl(up))];
		set(p, { hL: t >= T.pick + 0.14 ? 1 : 3, hLr: lerp(p.hLr, HLR, up), px: lerp(p.px, -0.8, k), py: lerp(0.5, -0.6, cl(up)), lidL: 0.05, lidR: 0.05 }, k); aim(king, p, KB, "L", hand, { reach: 104, k });
	}
	return p;
}
/** The little disk: one low bounce in, a roll that slows and rocks to a stop face-on; then it goes with his hand. */
function giftDisk(t, p) {
	if (t < T.roll - 0.1) return "";
	const x = tr(t, [[T.roll - 0.1, -50], [T.stop, STOP, "power2.out"]]), hop = 34 * bump(t, T.roll - 0.1, T.roll + 0.22) + 9 * bump(t, T.roll + 0.22, T.roll + 0.4), rock = t > T.stop ? 16 * wiggle(t, T.stop, 0.7) : 0;
	const rest = [x, KB.y - GR - hop], rot = (x - STOP) / GR * 57.3 + 14 + rock;
	const take = seg(t, T.pick + 0.14, T.pick + 0.24), [hx, hy] = handOn(king, p, KB, "L"), held = [hx, hy - GR - 8];
	return (take < 1 ? L.shadow(x, KB.y + 2, 22 * (1 - take), 4, 0.16) : "") + disk(lerp(rest[0], held[0], take), lerp(rest[1], held[1], take), GR, GIFT, { rot: lerp(rot, -6, take) }) + puff(62, KB.y - 2, t, T.roll + 0.22, { dir: -1, col: "#fdf1c0", size: 6 });
}
const GROUP = (i) => heapOrder.indexOf(i) % 4, leave = (i) => T.home + 0.04 + GROUP(i) * 0.17 + Math.floor(heapOrder.indexOf(i) / 4) * 0.035; // four bursts
const WIN = [KB.x, 262]; // the bright middle of the great window, above his crown
/** A freed symbol. Groups 0 and 2 loop out to the right and up into the open window; 1 and 3 skim the carpet to the squad at the pillar. Never over his face or crown. */
function home(id, t, t0, a, i, size) {
	const u = (t - t0) / 0.72; if (u < 0 || u >= 1) return "";
	const gr = GROUP(i), j = Math.floor(heapOrder.indexOf(i) / 4), e = ez("power1.inOut")(u), q = 1 - e, win = gr % 2 === 0;
	const c1 = win ? [372 - j * 5, a[1] - 150 - gr * 20] : [250 - j * 12, 800 - gr * 8], c2 = win ? [366 - j * 8, 250 + gr * 16] : [140, 770 - j * 14 - gr * 10], b = win ? [WIN[0] + (j - 2) * 13, WIN[1] + gr * 10] : (CATCH[(j + (gr >> 1) * 2) % 4] ?? [90, 640]);
	const x = q * q * q * a[0] + 3 * q * q * e * c1[0] + 3 * q * e * e * c2[0] + e * e * e * b[0], y = q * q * q * a[1] + 3 * q * q * e * c1[1] + 3 * q * e * e * c2[1] + e * e * e * b[1];
	const sz = size * 1.5 * lerp(1, 0.8, e) * (u > 0.88 ? (1 - u) / 0.12 : 1);
	return L.sym(id, x, y, n(Math.max(0.5, sz)), n((i % 2 ? 1 : -1) * 240 * e));
}
/** The squad at the pillar, leaning in to welcome the symbols that come their way. */
const SQUAD = [{ rig: flick, x: 62, y: 598, h: 104, ph: 0.4 }, { rig: twins, x: 158, y: 736, h: 96, ph: 1.0 }, { rig: slice, x: 100, y: 666, h: 124, ph: 0 }, { rig: dizzy, x: 112, y: 806, h: 108, ph: 0.7 }];
let CATCH = []; // this frame's open hands
function welcome(t) {
	const k = tr(t, [[T.home - 0.1, 0], [T.home + 0.25, 1, "back.out(1.5)"]]); CATCH = []; if (k <= 0) return "";
	let s = ""; SQUAD.forEach((c) => { const p = poseOf(c.rig, "cheer", t + c.ph); for (const key of ["hL", "hR", "hLA", "hRA", "hLB", "hRB"]) if (key in p && Math.abs(p[key] - 2) < 0.5) p[key] = 4; set(p, { px: 0.8, pxA: 0.8, pxB: 0.8, sw: 0, sw2: 0, sparks: 0, em: 0 }); p.r = (p.r ?? 0) + 6; const place = { x: c.x - 150 * (1 - k), y: c.y, h: c.h }; s += draw(c.rig, p, place); if (c.rig === slice || c.rig === dizzy) for (const side of ["R", "L"]) { const [hx, hy] = handOn(c.rig, p, place, side); CATCH.push([Math.max(62, hx + 4), hy - 14]); } });
	return s;
}
function giftShot(t) {
	const warm = seg(t, T.joy, T.joy + 0.5), p = kingPoseC(t), going = t > T.home;
	let light = ""; { const o = seg(t, T.home + 0.2, T.home + 0.6) * (1 - seg(t, T.up - 0.1, T.up + 0.1)); if (o > 0) light = `<clipPath id="kp-win"><path d="M${KB.x - 84} 612V334a84 84 0 0 1 168 0v278z"/></clipPath><g clip-path="url(#kp-win)"><g transform="translate(0 64)" opacity="${n(o)}">${rays(WIN[0], WIN[1], "#fff7d6", 10, 0.5, 120, t * 0.4)}<circle cx="${WIN[0]}" cy="${WIN[1]}" r="${n(54 + 4 * Math.sin(t * 8))}" fill="#fffbe6"/></g></g>`; }
	let s = hall(t, { cx: KB.x, warm, banR: 100, light }); // the window opens, bright
	// he sweeps his free hand at the pile to send them off
	const sweep = tr(t, [[T.home - 0.32, 0], [T.home - 0.14, -0.3, "sine"], [T.home + 0.06, 1, "power2.in"], [T.home + 0.5, 1], [T.home + 0.8, 0, "sine"]]);
	if (sweep !== 0) { const h0 = handOn(king, p, KB, "R"), to = sweep < 0 ? [h0[0] - 20, h0[1] - 30] : [KB.x + 116, KB.y - 70]; set(p, { hR: 4 }); aim(king, p, KB, "R", [lerp(h0[0], to[0], Math.abs(sweep)), lerp(h0[1], to[1], Math.abs(sweep))], { reach: 112 }); }
	const kb = draw(king, p, KB); s += kb + giftDisk(t, p);
	if (t > T.pick + 0.14) s += draw(king, { ...p, onlyL: 1, hL: 1 }, KB); // his closed glove, in front of the disk
	s += burst(STOP + 26, KB.y - 80, t, T.offered + 0.5, { r: 20, count: 3, rot: -0.9, col: "#fff7d6", d: 0.4 }) + burst(KB.x, KB.y - 150, t, T.joy + 0.3, { r: 120, count: 12, col: "#fff7d6", d: 0.45 }) + sparkle(UP[0] - 30, UP[1] - 64, 13, t, T.lift + 0.24, 0.6, "#fff7d6");
	// the pile empties from the top: each one squashes down, then shoots up and away
	s += pile(PB[0], PB[1], (i) => (t < leave(i) ? 1 - 0.14 * bump(t, leave(i) - 0.14, leave(i)) : 0), going && t < leave(0) ? 1.2 : 0);
	const glow = seg(t, T.home + 0.3, T.home + 0.7) * (1 - seg(t, T.up - 0.1, T.up + 0.1)); s += welcome(t) + pillar(44) + [0, 1, 2].map((r) => burst(...(CATCH[r] ?? [100, 640]), t, T.home + 0.75 + r * 0.36, { r: 30, count: 6, col: "#fff7d6", d: 0.3 })).join("");
	if (going) HEAP.forEach((h, i) => { s += home(PILE[i % PILE.length], t, leave(i), [PB[0] + h.dx * PS, PB[1] + h.dy * PS], i, h.size * PS * 1.12); });
	return s + sparkle(70, 404, 12, t, T.joy + 0.4, 0.6, "#fff7d6") + drapes();
}

/* ---------- shot 4: everybody plays ---------- */
const TB = { x: 195, y: 514, rx: 126, ry: 72 }, HZ2 = 446;
const RING = [ // back row behind the table, front row before it; cool colours between the warm ones
	{ rig: iris, x: 86, y: 488, h: 129, ph: 0.5, back: true }, { rig: king, x: 188, y: 470, h: 155, ph: 0, back: true }, { rig: zap, x: 300, y: 488, h: 129, ph: 0.8, back: true },
	{ rig: slice, x: 68, y: 708, h: 112, ph: 0.15 }, { rig: twins, x: 222, y: 706, h: 108, ph: 1.0 }, { rig: dizzy, x: 142, y: 748, h: 108, ph: 0.3 }, { rig: flick, x: 328, y: 748, h: 112, ph: 0.65 }, // staggered: two back, two forward
];
const BIG = [38, 30, 47, 33, 7, 46, 42]; // everyone's own symbol on one disk
const land = (i) => T.table + 0.45 + Math.floor(i / 2) * 0.34 + (i % 2) * 0.07; // in pairs
/** Unsynchronised cheers, then one jump all together, landing in a pose that holds. */
function partyPose(c, t) {
	const hold = 0.95, u = t - T.jump;
	const S = T.table + 0.2 + (c.ph % 0.5) * 0.4;
	const p = u < 0 ? poseOf(c.rig, [[0, "idle"], [S, "cheer", 0.3, (S + c.ph) % 1.2, 1]], t) : poseOf(c.rig, [[0, "cheer", 0, (T.jump + c.ph) % 1.2, 0], [0.0001, "cheer", 0.2, 0, 1]], u < hold - 0.2 ? u : hold - 0.2 + 0.2 * ez("power2.out")(cl((u - hold + 0.2) / 0.3))); // the last 0.2s of the jump eases to rest
	for (const key of ["hL", "hR", "hLA", "hRA", "hLB", "hRB"]) if (key in p && Math.abs(p[key] - 2) < 0.5) p[key] = 4; // open hands, never one raised finger
	set(p, { sw: 0, sw2: 0, sparks: 0, em: 0 }); // no loose effects in the group picture: Flick's embers flew past the right edge
	if (c.rig === zap) set(p, { aLx: Math.max(p.aLx, 100), aRx: Math.min(p.aRx, 286), shot: 0, glow: 0, sparks: 0, zap: 0 }); if (c.rig === slice) set(p, { aLx: Math.max(p.aLx, 100) }); if (c.rig === iris) set(p, { aRx: Math.min(p.aRx, 300), aLx: Math.max(p.aLx, 92), beam: 0, beamF: 0, lit: 0 }); if (c.rig === flick) set(p, { aRx: Math.min(p.aRx, 296) }); if (c.rig === king) set(p, { aLx: Math.max(p.aLx, 70), aRx: Math.min(p.aRx, 330) });
	if (u > hold) { const b = 1.2 * Math.sin((u - hold) * 3 + c.x); set(p, { by: (p.by ?? 0) + b, byA: (p.byA ?? 0) + b, byB: (p.byB ?? 0) - b }); }
	return p;
}
function playShot(t) {
	const c = L.mk(1), grow = tr(t, [[T.up + 0.12, 0.24], [T.table + 0.3, 1, "back.out(1.4)"]]);
	let s = `<rect y="-40" width="390" height="900" fill="#e5553d"/>` + rays(195, 350, "#ee6a4c", 14, 0.9, 700, t * 0.12) + `<circle cx="195" cy="350" r="210" fill="#f07a58"/><circle cx="195" cy="350" r="160" fill="#f99a6c"/>`;
	s += checks("kp-g2", HZ2, 440, "#f6c93a") + `<path d="M-4 ${HZ2}h398" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
	RING.filter((r) => r.back).forEach((r) => { s += draw(r.rig, partyPose(r, t), r); });
	// the big disk, lying like a table top: it grows out of the little one he was given
	const bob = BIG.reduce((a, _, i) => a + (i % 2 ? 0 : bump(t, land(i) + 0.42, land(i) + 0.6)), 0);
	let tbl = L.shadow(0, 30, 126, 60, 0.2) + c.S(`M${-TB.rx} 0a${TB.rx} ${TB.ry} 0 0 0 ${TB.rx * 2} 0v18a${TB.rx} ${TB.ry} 0 0 1 ${-TB.rx * 2} 0z`, "#e9e4d6", "#cfc8b4", { off: 3 });
	const on = (i) => t > land(i) + 0.46, face = BIG.map((id, i) => (on(i) ? id : GIFT[i]));
	tbl += g(`scale(1 ${n(TB.ry / TB.rx)})`, disk(0, 0, TB.rx, face, { rot: -6, show: (i) => (on(i) ? 0.7 + 0.3 * pop(t, land(i) + 0.46, 0.26) : 1 - seg(t, land(i) + 0.22, land(i) + 0.4)) }).replace(`stroke-width="${O}"`, `stroke-width="0"`)) + `<ellipse rx="${TB.rx}" ry="${TB.ry}" fill="none" stroke="${INK}" stroke-width="${O}"/>`;
	s += g(`translate(${TB.x} ${n(TB.y + 2 * bob)}) scale(${grow.toFixed(4)})`, tbl);
	// each symbol comes in from the side and lands in front of its owner; one small burst per pair
	BIG.forEach((id, i) => { const [bx, by, sz] = diskSpot(0, 0, TB.rx, i, -6), b = [TB.x + bx, TB.y + by * TB.ry / TB.rx], left = b[0] < 195; s += fly(id, t, { t0: land(i), d: 0.5, a: [left ? -30 : 420, TB.y - 14], b, arc: 16, size: sz * 0.9, size1: sz * 0.8, spin: left ? 200 : -200, col: "#fff7d6" }) + (i % 2 ? "" : burst(b[0], b[1], t, land(i) + 0.46, { r: 24, count: 6, d: 0.28, col: "#fff" })); });
	RING.filter((r) => !r.back).forEach((r) => { s += draw(r.rig, partyPose(r, t), r); });
	s += confetti(t, T.table + 1.3, { seed: 8, count: 30, d: 2.6, y1: 830 });
	// caption
	const cp = pop(t, T.caption, 0.34); if (cp > 0) s += g(`translate(195 126) scale(${cp.toFixed(4)})`, `<rect x="-166" y="-27" width="332" height="54" rx="27" fill="${INK}" opacity=".16" transform="translate(3 4)"/><rect x="-166" y="-27" width="332" height="54" rx="27" fill="#fffdf6" stroke="${INK}" stroke-width="${O}"/>` + text("Nobody had asked him to play.", 0, 7, { size: 19.5, bold: true }));
	return `<clipPath id="kp-scr"><rect width="390" height="844"/></clipPath><g clip-path="url(#kp-scr)">${s + drapes()}</g>`;
}

export default {
	id: "king-plays", name: "The King plays", dur: DUR,
	draw(t) {
		L.resetIds();
		let s;
		if (t < T.cutB) s = sulkShot(t);
		else if (t < T.up - 0.02) s = whipX(t, T.whip, 0.24, () => throwShot(Math.min(t, T.whip + 0.24)), () => g(`translate(${shake(t, T.joy + 0.3, 4, 0.3).join(" ")})`, giftShot(t)), 1, "#fff7d6");
		else s = whip(t, T.up, 0.3, () => giftShot(Math.min(t, T.up + 0.3)), () => playShot(t), 1, "#fff7d6");
		return `<rect width="390" height="844" fill="#c9432d"/>` + s;
	},
};
