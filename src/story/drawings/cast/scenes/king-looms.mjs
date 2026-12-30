/* Half-way: the squad cheers in the orchard, the light dims, a crown-shaped shadow creeps over the grass and over them, the King drains a disk on his balcony,
   the squad looks up and Slice steps out of the shadow. 9s, three shots. */
import { L, INK, O, I, n, cl, lerp, seg, tr, bump, pop, shake, wiggle, ez, g, poseOf, set, draw, aim, handOn, shade, walk, text, rays, checks, disk, diskSpot, fly, burst, sparkle, puff, dim, whip, confetti } from "./_fx.mjs";
import slice from "../rigs/slice.mjs"; import dizzy from "../rigs/dizzy.mjs"; import flick from "../rigs/flick.mjs"; import twins from "../rigs/twins.mjs"; import king from "../rigs/king.mjs";
const { put } = L;
const DUR = 9, HZ = 556;
const T = { dimA: 1.15, look: 1.45, shadow: 1.5, up: 2.8, king: 3.15, drain: 3.5, toss: 4.95, twirl: 5.3, laugh: 5.7, cut: 6.68, step: 7.05, plant: 7.75 };
const DISK = [33, 30, 47, 38, 17, 60, 2]; // cherries, donut, flame, pizza, star, hearts, heart
const NAVY = "#10204a";

/* ---------- the orchard ---------- */
function orchardBack(t, dark = 0) {
	const sky = L.mix("#a9e6c4", "#6f9fb0", dark), pale = L.mix("#b9edcf", "#7aa9b8", dark);
	let s = `<rect y="-40" width="390" height="620" fill="${sky}"/>` + rays(195, 330, pale, 12, 0.7 * (1 - dark)) + `<circle cx="195" cy="330" r="150" fill="${L.mix("#cdf3da", "#86b2bd", dark)}"/><circle cx="195" cy="330" r="104" fill="${L.mix("#e8fbe9", "#93bcc3", dark)}"/>`;
	// far: Crown castle standing on its hill, pale and without line
	s += put(206, 468, 1.5, L.castle, { far: true, tint: L.mix("#bfeccd", "#7aa9b8", dark), amt: 0.72 });
	s += `<path d="M-10 470q70 -44 150 -14t130 -10t130 -8v130h-410z" fill="${L.mix("#93dba6", "#5c9a94", dark)}"/><path d="M-10 512q90 -30 190 -8t220 -12v80h-410z" fill="${L.mix("#84d38f", "#52918a", dark)}"/>`;
	const far = { far: true, tint: L.mix("#8fd89c", "#5c9a94", dark), amt: 0.86 };
	s += put(126, 520, 0.8, L.cherryTree, far) + put(282, 514, 1.0, L.cherryTree, far) + put(84, 516, 0.55, L.cherryTree, far);
	s += put(64, 190, 0.9, L.cloud, { far: true, a: "#e8fbf0", b: "#e8fbf0" }) + put(330, 150, 0.7, L.cloud, { far: true, a: "#e8fbf0", b: "#e8fbf0", flip: true });
	return s + checks("kl-g", HZ, 300, L.mix("#8ed873", "#7cc66c", dark)) + Array.from({ length: 27 }, (_, j) => `<circle cx="${j * 15 + 2}" cy="${HZ + 2}" r="7" fill="${L.mix("#8ed873", "#7cc66c", dark)}"/>`).join("");
}
const orchardMid = () => put(60, 566, 1.0, L.fence, { w: 96 }) + put(330, 566, 1.0, L.fence, { w: 96 }) + L.shadow(6, 574, 60, 8, 0.14) + put(2, 572, 2.5, L.cherryTree) + L.shadow(388, 574, 56, 8, 0.14) + put(390, 572, 2.3, L.cherryTree, { flip: true }) + L.sym(1, 184, 566, 18) + L.sym(93, 262, 570, 13, 10);
/** Leafy branch across the top and a basket by the tree: things in front. */
function orchardNear() {
	const leaf = (x, y, sc, flip) => put(x, y, sc, (c) => c.S(`M-8 -30c-18 4 -34 -8 -30 -24c-10 -12 0 -30 14 -30c2 -14 22 -22 34 -12c14 -6 30 6 26 20c12 8 10 28 -6 32c-4 12 -22 16 -30 8c-2 4 -6 6 -8 6z`, "#3fa35a", "#1f7d52", { off: 5 }) + [[-18, -50], [14, -52], [-2, -40]].map(([x2, y2]) => c.F(L.circ(x2, y2, 3.6), "#f16932")).join(""), { flip });
	let s = `<path d="M-10 8q100 22 180 6" stroke="${INK}" stroke-width="${8 + O * 2}" fill="none"/><path d="M-10 8q100 22 180 6" stroke="#a8631f" stroke-width="8" fill="none"/><path d="M400 4q-70 24 -150 10" stroke="${INK}" stroke-width="${7 + O * 2}" fill="none"/><path d="M400 4q-70 24 -150 10" stroke="#a8631f" stroke-width="7" fill="none"/>`;
	return s + leaf(30, 78, 1.5, false) + leaf(120, 64, 1.05, true) + leaf(182, 52, 0.7, false) + leaf(362, 76, 1.45, true) + leaf(280, 58, 0.95, false);
}
/* The crown's shadow lies on the grass: ONE whole crown, about 300 wide, grass on both sides. Its band is the far side; three big points
   with a ball on each tip lead toward us, the middle one longest. It slides over the horizon from the castle and is clipped to the ground. */
const TIP = 760;
const frontAt = (k) => HZ - 16 + (TIP + 14 - HZ + 16) * k; // where the leading ball is
function crownShadow(k) {
	if (k <= 0) return "";
	const dy = frontAt(k) - (TIP + 14);
	const d = `M45 600Q195 578 345 600L349 650L334 728L306 728Q262 640 213 ${TIP}L177 ${TIP}Q128 640 84 728L56 728L41 650z`;
	const balls = [[70, 732, 21], [195, TIP + 4, 24], [320, 732, 21]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r * 0.62)}"/>`).join("");
	return `<clipPath id="kl-gr"><rect x="-10" y="${HZ}" width="410" height="300"/></clipPath><g clip-path="url(#kl-gr)"><g fill="${NAVY}" opacity=".36" transform="translate(0 ${n(dy)})"><path d="${d}"/>${balls}</g></g>`;
}
const shadowK = (t) => tr(t, [[T.shadow, 0], [T.shadow + 0.95, 1.04, "power1.inOut"], [T.shadow + 1.15, 1, "sine"]]);

const CAST = [
	{ rig: dizzy, x: 72, y: 632, h: 132, ph: 0.25, look: 0.08 },
	{ rig: flick, x: 306, y: 636, h: 134, ph: 0.6, look: 0.2 },
	{ rig: twins, x: 122, y: 694, h: 148, ph: 0.9, look: 0.14 },
	{ rig: slice, x: 222, y: 688, h: 164, ph: 0, look: 0 },
];
/** A frightened face and hands, for any rig (params a rig does not have are ignored by set()). */
const SCARED = (rig) => ({ py: -1, px: 0.3, lidL: 0, lidR: 0, bLy: -14, bRy: -14, mo: 0.32, mc: -0.6, mw: 30, pyA: -1, pyB: -1, pxA: 0.2, pxB: 0.5, lidLA: 0, lidRA: 0, lidLB: 0, lidRB: 0, bLyA: -10, bRyA: -10, moA: 0.4, moB: 0.4, mcA: -0.7, mcB: -0.7, glow: 0.6, pr: (rig.rest.pr ?? 0.5) * 0.8, prA: (rig.rest.prA ?? 0.5) * 0.8, prB: (rig.rest.prB ?? 0.5) * 0.8,
	...(rig === dizzy ? { aLx: 118, aLy: 232, aRx: 286, aRy: 236, hL: 1, hR: 1, hLr: 0, hRr: 0, fRy: 360, fRr: 0, fRx: 240 } : {}), ...(rig === flick ? { hL: 1, aLy: 244, aLx: 100, aRx: 300 } : {}), ...(rig === slice ? { aRx: 300, aRy: 240, hR: 4, hRr: 0, aLx: 96, aLy: 232, hL: 4 } : {}) });
/** One of the squad, with the shade laid over it once the shadow has reached its feet. */
function member(c, p, front, x = c.x, y = c.y, h = c.h) {
	for (const key of ["hL", "hR", "hLA", "hRA", "hLB", "hRB"]) if (key in p && Math.abs(p[key] - 2) < 0.5) p[key] = c.rig === flick ? 1 : 4; // never a single raised finger: an open wave (Flick: a closed hand)
	if (c.rig === flick) set(p, { aRx: Math.min(p.aRx, 300), aLx: Math.max(p.aLx, 96) }); if (c.rig === slice && p.aRx > 316) p.aRx = 316;
	const body = draw(c.rig, p, { x, y, h }), k = seg(front, y - 14, y + 12);
	return body + shade(body, 0.3 * k);
}

function squadShot(t) {
	const dark = seg(t, T.dimA, T.dimA + 0.6), front = frontAt(shadowK(t));
	let s = orchardBack(t, dark * 0.5) + crownShadow(shadowK(t)) + orchardMid() + confetti(t, -0.6, { seed: 5, count: 30, y1: 760, cols: ["#ffbcdd", "#fff", "#f9d744", "#ffd3e8", "#f16932"] });
	[...CAST].sort((a, b) => a.y - b.y).forEach((c) => {
		const t1 = T.look + c.look, p = poseOf(c.rig, [[0, "cheer", 0, c.ph, 1], [t1, "idle", 0.24]], t);
		set(p, SCARED(c.rig), seg(t, t1, t1 + 0.2));
		s += member(c, p, shadowK(t) > 0 ? front : 0, c.x + 1.2 * Math.sin(t * 46 + c.x) * seg(t, T.shadow + 0.5, T.up));
	});
	return s + orchardNear() + dim(0.12 * dark, NAVY);
}

/* ---------- the balcony ---------- */
function balcony(t) {
	let s = `<rect y="-40" width="390" height="900" fill="#8a2112"/>`;
	[[24, 250], [300, 120], [342, 330], [30, 470], [330, 520], [20, 660], [348, 700]].forEach(([x, y]) => { s += `<path d="M${x} ${y}h26M${x + 12} ${y + 12}h26" stroke="#761a0d" stroke-width="5" fill="none"/>`; });
	// the great doorway behind him, glowing
	s += `<path d="M34 640V330a161 161 0 0 1 322 0v310z" fill="#b3331f"/><path d="M58 640V332a137 137 0 0 1 274 0v308z" fill="#e5553d"/><path d="M84 640V334a111 111 0 0 1 222 0v306z" fill="#ffb37f"/><path d="M112 640V338a83 83 0 0 1 166 0v302z" fill="#ffd9a0"/>` + `<clipPath id="kl-arch"><path d="M112 640V338a83 83 0 0 1 166 0v302z"/></clipPath><g clip-path="url(#kl-arch)">${rays(195, 380, "#ffe8bf", 10, 0.5 * (0.8 + 0.2 * Math.sin(t * 3)), 330, t * 0.2)}</g>`;
	return s;
}
function drapes() {
	let s = "";
	const c = L.mk(1);
	s += c.S(`M-6 -6h402v70q-50 44 -100 8q-50 40 -101 6q-51 34 -101 -6q-50 36 -100 -8z`, "#5a2d91", "#40206b", { off: 6 }) + `<path d="M-6 64q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${L.YELLOW}" stroke-width="4"/><path d="M-6 67q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${INK}" stroke-width="${I}"/>`;
	[[94, 74], [195, 82], [296, 74]].forEach(([x, y]) => { s += c.S(L.circ(x, y, 6), L.YELLOW, "#e39a12", { off: 2 }); });
	s += c.S(`M10 130h30v66l-15 -12l-15 12z`, "#2d76ff", "#1b4fc9", { off: 4 }) + L.sym(42, 25, 156, 22) + c.S(`M350 130h30v66l-15 -12l-15 12z`, "#2d76ff", "#1b4fc9", { off: 4 }) + L.sym(42, 365, 156, 22);
	return s;
}
function rail() {
	const c = L.mk(1); let s = "";
	s += c.S(`M-8 640h406v204h-406z`, "#c9432d", "#a8301c", { off: 0 });
	s += `<rect x="-8" y="584" width="406" height="52" fill="#761a0d"/>`;
	for (let i = 0; i < 9; i++) { const x = 12 + i * 46; s += c.S(`M${x - 9} 636q-7 -22 0 -30q7 -8 0 -18h18q-7 10 0 18q7 8 0 30z`, "#f6c93a", "#e39a12", { off: 3 }); }
	s += c.S(`M-8 566h406v20h-406z`, "#fbe07a", "#e39a12", { off: 4 }) + c.S(`M-8 634h406v20h-406z`, "#fbe07a", "#e39a12", { off: 4 });
	s += `<path d="M30 700h34M46 714h34M300 690h34M316 704h34" stroke="#a8301c" stroke-width="5" fill="none"/>`;
	// his banner hangs over the wall
	s += c.S(`M128 646h134v108l-67 -26l-67 26z`, "#2d76ff", "#1b4fc9", { off: 6 }) + `<path d="M136 654h118" stroke="${L.YELLOW}" stroke-width="4" fill="none"/>` + L.sym(42, 195, 696, 62);
	return s;
}
const KP = { x: 168, y: 600, h: 256 }, DY = 56, DR = 46;
const HOLD = [KP.x + 138, KP.y - 170]; // where his raised hand holds the disk
const gulp = (i) => T.drain + i * 0.17;
/** The disk: on his palm until the flick lets it go, then up and away. Returns [x, y, turn]. */
function tossed(t, hand) {
	if (t < T.toss) return [hand[0] + 14, hand[1] - DR - 12, -8];
	const u = t - T.toss, [x0, y0] = HOLD; // leaves at the speed of the hand
	return [x0 + 14 - 220 * u, y0 - 34 - DR - 12 - 1150 * u + 500 * u * u, -8 + 620 * u];
}
function kingPose(t) {
	const p = poseOf(king, "idle", t - T.up), R = king.rest, laugh = seg(t, T.laugh, T.laugh + 0.12), ha = Math.abs(Math.sin((t - T.laugh) * Math.PI / 0.34)) * (t > T.laugh ? 1 : 0), haLate = Math.abs(Math.sin((t - 0.07 - T.laugh) * Math.PI / 0.34)) * (t > T.laugh + 0.07 ? 1 : 0);
	// left hand never leaves the moustache; it only rolls the tip for the twirl
	const tw = bump(t, T.twirl, T.laugh + 0.05), ta = (t - T.twirl) * 6.283 * 2.4;
	set(p, { aLx: R.aLx + 5 * Math.cos(ta) * tw, aLy: R.aLy + 5 * Math.sin(ta) * tw, hL: 1, hLr: R.hLr, aLs: R.aLs, mst: (p.mst ?? 0) - 30 * tw * (0.55 + 0.45 * Math.sin(ta)) });
	// right hand: up with the disk, a dip, a flick that lets it go, overshoot, and down. After the laugh starts it swings out wide
	const up = pop(t, T.king - 0.3, 0.4), dy = tr(t, [[T.toss - 0.3, 0], [T.toss - 0.1, 18, "sine"], [T.toss, -34, "power2.in"], [T.toss + 0.08, -50, "power2.out"], [T.toss + 0.3, -30, "sine"]]);
	const held = 1 - seg(t, T.toss + 0.12, T.toss + 0.5), wide = seg(t, T.laugh - 0.05, T.laugh + 0.15, "back.out(2)");
	const rest = handOn(king, p, KP, "R"), raised = [HOLD[0], HOLD[1] + 14 * (1 - up) + dy], out = [KP.x + 132, KP.y - 150 - 10 * ha];
	let hand = [lerp(rest[0], raised[0], held), lerp(rest[1], raised[1], held)]; hand = [lerp(hand[0], out[0], wide), lerp(hand[1], out[1], wide)];
	set(p, { hR: t < T.toss + 0.02 ? 3 : wide > 0.5 ? 4 : R.hR, hRr: lerp(lerp(R.hRr, -90, held), -30, wide) });
	aim(king, p, KP, "R", hand, { reach: 118 });
	// eyes: up at the disk, follow it out, back to us; then shut for the laugh
	const away = seg(t, T.toss + 0.55, T.toss + 0.72), fol = seg(t, T.toss, T.toss + 0.5);
	set(p, { px: lerp(0.6 - 0.5 * fol, -0.4, away), py: lerp(-0.7 - 0.3 * seg(t, T.toss, T.toss + 0.15), 0.3, away), lidL: lerp(0.25, 1, laugh), lidR: lerp(0.25, 1, laugh), mo: lerp(0.15 + 0.2 * seg(t, T.drain, T.drain + 0.3), 0.75 + 0.25 * ha, laugh), mc: 1, mw: lerp(34, 46, laugh), teeth: 1, bLr: lerp(p.bLr, 20, 1 - laugh), bRr: lerp(p.bRr, -16, 1 - laugh), gleam: seg(t, T.drain, T.drain + 0.2) });
	// the laugh: head back on the first HA, shoulders bounce on each one, the cape arrives late
	p.r += 6 * seg(t, T.laugh, T.laugh + 0.14, "back.out(2)"); p.y -= 10 * ha * laugh; p.sy *= 1 + 0.05 * ha * laugh; p.sx *= 1 - 0.05 * ha * laugh;
	set(p, { capeSp: 0.9 * seg(t, T.drain - 0.2, T.drain + 0.1) * (1 - seg(t, T.toss - 0.1, T.toss + 0.2)) + (0.35 + 0.5 * haLate) * laugh, capeLift: (p.capeLift ?? 0) + (14 + 8 * Math.abs(Math.sin((t - T.drain) * Math.PI / 0.17))) * seg(t, T.drain + 0.2, T.drain + 0.4) * (1 - seg(t, gulp(6) + 0.45, gulp(6) + 0.7)) });
	return { p, hand };
}
function kingShot(t) {
	const { p, hand } = kingPose(t), taken = DISK.reduce((a, _, i) => a + (t > gulp(i) + 0.45 ? 1 : 0), 0);
	let s = g(`translate(0 ${-DY})`, `<rect width="390" height="200" fill="#8a2112"/>`) + balcony(t) + draw(king, p, KP);
	// the disk and its symbols: each peels off bigger than it sat, and dives into the cape on either side
	const [dx, dy, rot] = tossed(t, handOn(king, p, KP, "R")), dpop = pop(t, T.king - 0.25, 0.35), shiver = t > T.drain - 0.25 && taken < 7 ? 1.2 * wiggle(t, T.drain - 0.25, 1.6, "fxWobble") : 0;
	const dsk = g(`translate(${n(dx + shiver)} ${n(dy)}) scale(${Math.max(0.01, dpop).toFixed(4)})`, disk(0, 0, DR, DISK, { rot, ghost: true, show: (i) => (t < gulp(i) ? 1 : 0) }));
	if (t < T.toss) s += dsk;
	DISK.forEach((id, i) => {
		const [ax, ay, sz] = diskSpot(dx, dy, DR, i, -8), b = [KP.x + 112 + (i % 3) * 6 - 6, KP.y - 104 - (i % 2) * 6];
		s += fly(id, t, { t0: gulp(i), d: 0.45, a: [ax, ay], b, arc: -8 + (i % 3) * 6, size: sz * 1.3 * 1.5, size1: 13, spin: 200, col: "#ffe8bf" }) + (i % 3 ? "" : burst(b[0], b[1], t, gulp(i) + 0.43, { r: 16, col: "#e9d5ff", count: 5, d: 0.26 }));
	});
	s += rail();
	s = g(`translate(0 ${DY})`, s) + drapes() + (t >= T.toss && dy > -220 ? g(`translate(0 ${DY})`, dsk) : ""); // tossed up through the arch, in front of everything
	// one short line: the laugh, one word for each bounce
	["HA", "HA", "HA"].forEach((w2, i) => { const t0 = T.laugh + 0.04 + i * 0.34, k = pop(t, t0, 0.22); if (k > 0) s += g(`translate(${[66, 262, 150][i]} ${[262, 214, 150][i]}) rotate(${[-12, 9, -5][i]}) scale(${k.toFixed(4)})`, text(w2, 0, 0, { font: "KG", size: [26, 32, 38][i], fill: "#fff", extra: `stroke="${INK}" stroke-width="${O * 1.6}" paint-order="stroke" stroke-linejoin="round"` })); });
	return s;
}

/* ---------- back to the squad ---------- */
const OUT = { x: 286, y: 806, h: 178 }; // where Slice ends: past the points of the shadow, in full light
function braveShot(t) {
	const sl = CAST[3], WK = { t0: T.step, t1: T.plant, x0: sl.x, x1: OUT.x, h: 172, steps: 2, lift: 28, bob: 5 }, w = walk(slice, t, WK), fwd = seg(t, T.step, T.plant), brave = seg(t, T.step, T.step + 0.4), planted = seg(t, T.plant + 0.07, T.plant + 0.24, "back.out(2.2)");
	let s = orchardBack(t, 0.5) + crownShadow(1) + orchardMid();
	const list = [...CAST.slice(0, 3), { ...sl, me: true, y: lerp(sl.y, OUT.y, fwd) }].sort((a, b) => a.y - b.y);
	list.forEach((c) => {
		if (!c.me) { // the others stay in the shade, shaking, and turn to watch him
			const p = set(poseOf(c.rig, "idle", t - 2), SCARED(c.rig)), seen = seg(t, T.plant, T.plant + 0.25);
			set(p, { px: c.x < OUT.x ? 0.8 : -0.8, py: 0.5, pxA: 0.9, pxB: 0.9, pyA: 0.4, pyB: 0.4 }, seen);
			s += member(c, p, 900, c.x + 1.3 * Math.sin(t * 46 + c.x) * (1 - 0.7 * seen)); return;
		}
		// Slice: scared with the rest, a gulp and a crouch, then two steps out into the light. Fear turns to courage ON the step; no blink, fists down
		const p = poseOf(slice, "idle", 0.2); set(p, SCARED(slice), 1 - brave);
		set(p, { aLx: 158, aLy: 236 }, 1 - brave); // near hand held to the chest, clear of the twin beside
		if (t > T.step && t < T.plant) set(p, w.extra);
		set(p, { lidL: 0.03, lidR: 0.03, py: lerp(-1, -0.8, fwd), px: 0.25, bLy: 5, bRy: 3, bLr: 21, bRr: -21, mo: 0, mc: 0.45, mw: 38, pr: slice.rest.pr }, brave);
		set(p, { aRx: 316, aRy: 250, hR: 1, hRr: 0, aLx: 88, aLy: 250, hL: 1, hLr: 0 }, brave);
		set(p, { aRx: 262, aRy: 258, aRs: -1, aLx: 140, aLy: 258, aLs: 1, by: -4 + 1.5 * Math.sin(t * 3.2) }, planted); // fists on hips, chest out: arrives 2 frames after the feet
		const sq = tr(t, [[T.step - 0.22, 0], [T.step - 0.04, 1, "sine"], [T.step + 0.12, -0.4, "power2.out"], [T.plant - 0.02, 0, "sine"], [T.plant + 0.06, 0.9, "power2.out"], [T.plant + 0.22, -0.4, "sine"], [T.plant + 0.4, 0, "sine"]]);
		p.sy *= 1 - 0.07 * sq; p.sx *= 1 + 0.07 * sq;
		const x = t < T.step ? sl.x : w.x, h = lerp(sl.h, OUT.h, fwd), body = draw(slice, p, { x, y: c.y, h });
		s += body + shade(body, 0.3 * (1 - seg(c.y, TIP - 22, TIP + 14))) + puff(x - 26, c.y, t, T.plant, { dir: -1, col: "#dcf4c9", size: 7 }) + puff(x + 26, c.y, t, T.plant, { dir: 1, col: "#dcf4c9", size: 7 });
	});
	return s + orchardNear() + dim(0.12, NAVY);
}

export default {
	id: "king-looms", name: "The King looms", dur: DUR,
	draw(t) {
		L.resetIds();
		const [, sy] = shake(t, T.plant, 3, 0.25); // straight down only, so the screen edges stay covered
		let s;
		if (t < T.cut) s = whip(t, T.up, 0.34, () => squadShot(Math.min(t, T.up + 0.34)), () => kingShot(t), 1, "#fff");
		else s = g(`translate(0 ${sy})`, braveShot(t));
		// the cut back dips through navy, closing on his laugh
		return `<rect width="390" height="844" fill="${NAVY}"/>` + s + dim(0.92 * bump(t, T.cut - 0.16, T.cut + 0.16), NAVY);
	},
};
