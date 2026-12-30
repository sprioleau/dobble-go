/* After the first boss battle: Dizzy lost, Slice offers a hand instead of a gloat, they skate off, a snapshot lands. 9.6s, one wide shot then the photo. */
import { L, INK, O, I, n, cl, lerp, seg, tr, bump, pop, shake, wiggle, ez, g, poseOf, set, blendPose, draw, aim, handOn, walk, text, rays, checks, burst, sparkle, puff, streaks, dim } from "./_fx.mjs";
import slice from "../rigs/slice.mjs"; import dizzy from "../rigs/dizzy.mjs";
const { put } = L;
const FLOOR = 676, DUR = 9.6;
// beats
const T = { walkIn: 0.9, arrive: 2.2, wince: 1.7, offer: 2.55, peek: 3.45, look: 4.0, reach: 4.6, clasp: 4.9, pull: 5.06, land: 5.58, ready: 6.2, go: 6.55, gone: 7.5, flash: 7.75, drop: 7.85, settle: 8.4 };

/* ---------- the rink ---------- */
function rink(t, small = false) {
	let s = `<rect y="-60" width="390" height="620" fill="#ff86bf"/>` + rays(195, 380, "#ffa9d2", 12, 0.55) + `<circle cx="195" cy="400" r="190" fill="#ffc4e0"/><circle cx="195" cy="400" r="140" fill="#ffe0ef"/>`;
	const r = L.rng(11); for (let i = 0; i < 30; i++) { const x = r() * 390, y = 60 + r() * 380, rr = 3 + r() * 7, ph = r() * 6.28; if (Math.hypot(x - 195, y - 400) < 150) continue; s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr * (0.85 + 0.15 * Math.sin(t * 2.2 + ph)))}" fill="${["#ffe4f1", "#fff3a6", "#c9d9ff"][i % 3]}" opacity=".55"/>`; }
	// far arches, no line
	s += `<path d="M-10 560V420a62 62 0 0 1 124 0v140zM276 560V396a70 70 0 0 1 140 0v164z" fill="#ff9ccb"/><path d="M6 560V422a46 46 0 0 1 92 0v138zM294 560V398a52 52 0 0 1 104 0v162z" fill="#ffb5d8"/>`;
	s += put(195, 566, 3.3, L.donutArch, { far: true, tint: "#ffd3e8", amt: 0.86 });
	// mirror ball beams, turning slowly
	const bx = 84, by = 176, br = 30, sw = 6 * Math.sin(t * 0.8);
	s += L.beam(bx, by, 128 + sw, 260, 40, "#fff", 0.2) + L.beam(bx, by, 166 + sw, 200, 30, "#fff", 0.18) + L.beam(bx, by, 98 + sw, 300, 34, "#fff", 0.14);
	// bunting
	const sag = (x) => 62 + 38 * Math.sin((x + 10) / 410 * Math.PI); let fl = "";
	for (let x = 4, j = 0; x < 390; x += 27, j++) { const y = sag(x), y2 = sag(x + 20); fl += `<path d="M${x} ${n(y)}L${x + 20} ${n(y2)}L${x + 10} ${n((y + y2) / 2 + 22)}z" fill="${[L.BLUE, L.YELLOW, "#fff", "#017a71"][j % 4]}" stroke="${INK}" stroke-width="${I}"/>`; }
	s += fl + `<path d="M-10 ${n(sag(-10))}${Array.from({ length: 41 }, (_, i) => `L${i * 10} ${n(sag(i * 10))}`).join("")}" fill="none" stroke="${INK}" stroke-width="${O}"/>`;
	// mirror ball
	const c = L.mk(1);
	s += `<path d="M${bx} 74V${by - br}" stroke="${INK}" stroke-width="${O}" fill="none"/>` + c.S(L.circ(bx, by, br), "#eaf1ff", "#a9bff0", { off: 7 });
	s += `<clipPath id="dj-mb"><path d="${L.circ(bx, by, br)}"/></clipPath><g clip-path="url(#dj-mb)" fill="none" stroke="${INK}" stroke-width="1">${[-18, -6, 6, 18].map((d) => `<path d="M${bx - br} ${by + d}q${br} ${12 - Math.abs(d) * 0.3} ${br * 2} 0"/>`).join("")}${[-20, -8, 8, 20].map((d) => `<path d="M${bx + d} ${by - br}q${d * 0.5} ${br} 0 ${br * 2}"/>`).join("")}<path d="M${bx} ${by - br}v${br * 2}"/></g>` + c.L(L.circ(bx, by, br), O);
	s += `<path d="M${bx - 20} ${by - 10}a22 22 0 0 1 10 -12" fill="none" stroke="#fff" stroke-width="3.5"/>`;
	[[bx + 36, by - 30, 9, 0], [bx - 40, by + 24, 6, 1.1], [bx + 32, by + 36, 5, 2.3]].forEach(([x, y, rr, ph]) => { s += L.sparkle(x, y, n(rr * (0.6 + 0.4 * Math.sin(t * 2.6 + ph))), "#fff"); });
	// the rail and the giant donut behind it
	s += `<rect x="-4" y="546" width="398" height="14" fill="#fff"/>` + Array.from({ length: 28 }, (_, j) => `<rect x="${j * 14 - 2}" y="${j % 2 ? 546 : 553}" width="14" height="7" fill="${L.BLUE}"/>`).join("") + `<path d="M-4 546h398M-4 560h398" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
	// the floor: pale, with long soft shines
	s += checks("dj-g", 560, 320, "#ffb0d5") + `<rect y="561" width="390" height="8" fill="${INK}" opacity=".1"/>`;
	if (!small) s += `<path d="M40 700l60 -22h70l-60 22zM250 610l40 -14h50l-40 14zM150 790l50 -18h90l-50 18z" fill="#fff" opacity=".28"/>`;
	return s;
}
/** Big skate in the near corner, so the floor has depth. */
const near = () => L.shadow(350, 846, 70, 8, 0.16) + put(352, 846, 2.5, L.skate, { flip: true });

/* ---------- the two of them ----------
   Both are posed as numbers (poseOf, set), and each hand is put on a screen point with aim(), which reads the rig's real transforms.
   From the clasp to the exit both right hands sit on ONE point, grip(t), so the gloves cannot come apart. */
const SL = { x: 84, y: FLOOR, h: 212 }, DZ = { x: 294, y: FLOOR, h: 206 };
const G0 = [SL.x + 112, FLOOR - 100]; // where the hands meet: clear floor, between the two bodies
const HOLD = [110, -108], D0 = 82, D1 = 96; // the grip from Slice's feet once she is up; Dizzy's feet from the grip (standing, then towing)
const FLIP0 = T.pull + 0.08; // her body starts over 2 to 3 frames after his arm
const go = (t) => tr(t, [[T.ready, 0], [T.go, -14, "sine"], [T.gone + 0.25, 640, "power2.in"]]);
const WALK = { t0: T.walkIn, t1: T.arrive, x0: -80, x1: SL.x, h: SL.h, steps: 5, lift: 24 };
const sliceX = (t) => (t < T.arrive ? walk(slice, t, WALK).x : SL.x + go(t));
/** The ONE grip point on screen. Both right hands sit on it from the clasp until they are off screen; Dizzy's body is placed from it too. */
function grip(t) {
	if (t >= T.land + 0.12) return [sliceX(t) + HOLD[0], FLOOR + HOLD[1]];
	return [tr(t, [[T.clasp, G0[0]], [T.pull, G0[0] + 7, "sine"], [T.pull + 0.3, G0[0] - 24, "power2.out"], [T.land + 0.12, SL.x + HOLD[0], "sine"]]), tr(t, [[T.clasp, G0[1]], [T.pull, G0[1] + 7, "sine"], [T.pull + 0.3, G0[1] - 56, "power2.out"], [T.land + 0.12, FLOOR + HOLD[1], "sine"]])];
}
const HS = 7; // each wrist sits this far from the grip point, so the palms overlap
function slicePose(t) {
	const place = { ...SL, x: sliceX(t) }, p = poseOf(slice, "idle", t), walking = t < T.arrive;
	if (walking) set(p, walk(slice, t, WALK).extra);
	// face: friendly, eyes on her; a bigger smile when she looks at him
	const smile = seg(t, T.look, T.look + 0.25), towed = seg(t, T.go - 0.05, T.go + 0.15);
	set(p, { px: 0.8, py: lerp(0.5, 0.2, seg(t, T.pull, T.land)), lidL: 0.03, lidR: 0.03 });
	set(p, { bLy: -9, bRy: -11, mo: 0.5 }, smile);
	// body: lean in with the offer, in again before the pull, back with the heave
	p.r = tr(t, [[T.offer - 0.1, 0], [T.offer + 0.1, -3, "sine"], [T.offer + 0.42, 5, "back.out(2)"], [T.pull - 0.14, 5], [T.pull, 10, "sine"], [T.pull + 0.26, -9, "power2.out"], [T.land + 0.3, 0, "sine"], [T.ready, 0], [T.go, 3, "sine"], [T.go + 0.22, 0, "power2.out"]]);
	if (towed > 0) p.br = (p.br ?? 0) - 5 * towed + 2 * Math.sin((t - T.go) * 11) * towed; // leans back against the pull (before the hand is aimed)
	// right hand: by his side on the way in, one pull back, out to the offer, then on the grip
	const side = [place.x + 58 + (walking ? 7 * Math.sin((t - T.walkIn) * 9.6) : 0), FLOOR - 78], offer = [G0[0] - HS, G0[1] + 1], back = [side[0] - 8, side[1] - 4];
	const k = tr(t, [[T.offer - 0.12, 0], [T.offer + 0.08, -1, "sine"], [T.offer + 0.4, 1, "back.out(1.6)"]]);
	const hand = t < T.clasp ? (k < 0 ? [lerp(side[0], back[0], -k), lerp(side[1], back[1], -k)] : [lerp(side[0], offer[0], k), lerp(side[1], offer[1], k)]) : (([x, y]) => [x - HS, y + 1])(grip(t));
	// open palm for the offer; from the clasp his fingers curl over hers, hand turned straight at her
	set(p, { aRs: -1, hR: t >= T.clasp ? 0.72 : k > 0.5 ? 0 : 1, hRr: t >= T.clasp ? -p.r : lerp(p.hRr, -24, cl(k)), hAbs: t >= T.clasp ? 1 : 0 });
	aim(slice, p, place, "R", hand, { reach: 100 });
	const tuck = seg(t, T.arrive - 0.35, T.arrive) * (1 - towed);
	if (tuck > 0) { set(p, { hL: 1, hLr: 0, aLs: 1 }, tuck); aim(slice, p, place, "L", [place.x - 40, FLOOR - 66], { k: tuck }); }
	if (towed > 0) { // no skates: heels dug in on the floor line, toes up, free arm flailing
		const fl = (t - T.go) * 13;
		set(p, { fLx: 176, fRx: 268, fLy: 357, fRy: 357, fLr: -13 + 4 * Math.sin(fl), fRr: -13 - 4 * Math.sin(fl), aLx: 70 + 24 * Math.cos(fl), aLy: 150 + 36 * Math.sin(fl), hL: 4, mo: 0.8, mc: 0.2, mw: 40, bLy: -14, bRy: -14, lidL: 0, lidR: 0, px: 0.6, py: 0.1 }, towed);
	}
	return { p, place };
}
function dizzyPose(t) {
	const down = set(poseOf(dizzy, "defeat", 1.8), { x: 0, aLx: 128 }), u = cl((t - FLIP0) / (T.land - FLIP0)), e = ez("power1.inOut")(u);
	let p = down; const place = { ...DZ }; let face = 0;
	if (u <= 0) {
		// wheels spin down, feet twitch with each tick
		set(p, { wheel: down.wheel - 500 * ez("power2.out")(cl(t / 1.5)), fLr: down.fLr + 12 * (wiggle(t, 0.15, 0.3) + wiggle(t, 0.8, 0.3)), fRr: down.fRr + 12 * (wiggle(t, 0.42, 0.3) + wiggle(t, 1.32, 0.3)) });
		// eyes: follow him in, squeeze shut, one eye peeks at the hand, then both look at his face
		const shut = seg(t, T.wince, T.wince + 0.1, "power2.out");
		set(p, { lidL: tr(t, [[T.wince, 0], [T.wince + 0.1, 1, "power2.out"], [T.peek, 1], [T.peek + 0.12, 0.1, "power2.out"]]), lidR: tr(t, [[T.wince, 0], [T.wince + 0.1, 1, "power2.out"], [T.look, 1], [T.look + 0.12, 0.08, "power2.out"]]), px: tr(t, [[T.walkIn + 0.3, 0], [T.walkIn + 0.6, 1, "sine"]]), py: tr(t, [[T.peek, 0], [T.peek + 0.1, 0.5], [T.look, 0.5], [T.look + 0.12, -0.3, "sine"]]), mo: lerp(down.mo, 0.05, shut), bLy: lerp(down.bLy, 6, shut - seg(t, T.look, T.look + 0.2)) });
		place.x += 1.6 * Math.sin(t * 40) * bump(t, T.wince, T.wince + 0.5);
		face = 0;
	} else {
		// up and over: she turns in the plane, clockwise, hung from the hand he holds; skates swing round the far side.
		// No sideways squash: which way she faces swaps in ONE frame at the top of the arc (a smear covers it).
		p = blendPose(down, poseOf(dizzy, "idle", 0.4), ez("power2.inOut")(u));
		const flipped = u >= 0.5; place.flip = flipped ? -1 : 1;
		p.tumble = flipped ? 180 * (1 - e) : 180 + 180 * e;
		place.x = lerp(DZ.x, SL.x + HOLD[0] + D0, e) - 26 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0);
		p.y += -62 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0);
		face = flipped ? -p.tumble : 180 - p.tumble;
		p.gLb = u > 0.2 && u < 0.75 ? 1 : 0; // the loose glove passes behind her, not over her face
		// across the swap everything that is not on her middle line is brought onto it, so nothing jumps when she is mirrored
		const mid = ez("sine.inOut")(cl(1 - Math.abs(u - 0.5) / 0.3)), after = flipped ? 1 - seg(u, 0.5, 1) : 0;
		set(p, { x: 0, bx: 0, br: 0, r: 0, turn: 0, gw: 0, bow: 0, fLx: 191, fRx: 209, fLy: 352, fRy: 352, fLr: 0, fRr: 0, aLx: 200, aLy: 250, hL: 1, hLr: 90, aLs: 0 }, Math.max(mid, 0));
		set(p, { hL: 4, hLr: -90, aLs: -1 }, flipped ? seg(u, 0.7, 0.9) : 0); // then an upright wave, well inside the frame

		// land: squash, stretch, settle; the bow arrives late
		const sq = tr(t, [[T.land - 0.02, 0], [T.land + 0.05, 1, "power2.out"], [T.land + 0.1, 1], [T.land + 0.24, -0.3, "sine"], [T.land + 0.45, 0, "sine"]]);
		p.sy *= 1 - 0.15 * sq; p.sx *= 1 + 0.15 * sq; set(p, { bow: p.bow + 16 * tr(t, [[T.land, 0], [T.land + 0.13, 1, "power2.out"], [T.land + 0.3, -0.5, "sine"], [T.land + 0.5, 0, "sine"]]) });
		// eyes stay open and on him; while they hold she glances at their hands, then at the way out
		const out = seg(t, T.ready - 0.1, T.ready + 0.1), glance = bump(t, T.land + 0.25, T.ready - 0.1);
		set(p, { lidL: 0.05, lidR: 0.05, px: lerp(0.9, -0.8, out), py: -0.1 + 0.7 * glance, mo: lerp(0.3, 0.65, seg(t, T.land, T.land + 0.3)), mc: 1, bLy: -6, bRy: -8 });
		if (t >= T.land) { // skate off: she is placed from the grip. A weight shift, a crouch, then she leans into it with one leg kicked back
			const away = seg(t, T.go, T.go + 0.25, "power2.out"), cr = bump(t, T.ready + 0.05, T.go + 0.1);
			place.x = grip(Math.max(t, T.land + 0.12))[0] + lerp(D0, D1, seg(t, T.ready - 0.1, T.go, "sine"));
			p.sy *= 1 - 0.08 * cr; p.sx *= 1 + 0.08 * cr; p.r = 3 * glance + 5 * cr - 3 * away;
			set(p, { fLx: 148, fLy: 360, fLr: 0, fRx: 252, fRy: 360, fRr: 0, aLx: 84, aLy: 120, hL: 4, hLr: 0, wheel: p.wheel + 1400 * (t - T.go) * (t - T.go) }, away);
			p.by += 2 * Math.sin(t * 3); // breathing while they hold hands
			face = 0;
		}
	}
	// right hand: reach for his, then stay on the grip, flat and turned straight at him so that his fingers close over hers
	const k = tr(t, [[T.reach, 0], [T.reach + 0.1, -0.12, "sine"], [T.clasp, 1, "power2.inOut"]]);
	if (k !== 0) { if (t >= T.clasp) set(p, { hR: 1, hRr: face - (place.flip === -1 ? -1 : 1) * (p.r ?? 0), hAbs: 1 }); else set(p, { hRr: lerp(p.hRr, 0, cl(k)), hR: k > 0.5 ? 3 : p.hR }); const g2 = t < T.clasp ? G0 : grip(t); aim(dizzy, p, place, "R", [g2[0] + HS, g2[1] - 1], { reach: 134, k: t < T.clasp ? k : 1 }); }
	// her free hand after the landing: an upright wave, pinned well inside the frame
	if (u > 0.6) { if (t >= T.land) set(p, { hL: 4, hLr: -90, aLs: -1 }); aim(dizzy, p, place, "L", [place.x + 60, FLOOR - 200 + (p.y ?? 0) * 0.6 + 3 * Math.sin(t * 5)], { k: ez("sine.inOut")(seg(u, 0.6, 1)) * (1 - seg(t, T.go, T.go + 0.25)) }); }
	return { p, place, u };
}
/** How far apart the two held wrists really are on screen (they aim HS either side of the grip, so about 14 when all is well). */
export const gap = (t) => { const d = dizzyPose(t), sl = slicePose(t), a = handOn(dizzy, d.p, d.place, "R"), b = handOn(slice, sl.p, sl.place, "R"); return { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), dx: d.place.x, sx: sl.place.x }; };
function pair(t) {
	const d = dizzyPose(t), sl = slicePose(t);
	let s = draw(dizzy, d.p, d.place);
	// the smear lies over her body for the four frames around the swap
	const sm = cl(1 - Math.abs(d.u - 0.5) / 0.085); if (sm > 0 && d.u < 1) { const [cx, cy] = dbg(t).face, a = `<path d="M${n(cx - 52)} ${n(cy - 44)}a70 70 0 0 1 104 0M${n(cx - 62)} ${n(cy - 8)}a86 86 0 0 1 124 -6M${n(cx - 50)} ${n(cy + 30)}a80 80 0 0 1 100 -4" fill="none" stroke="#fff" stroke-linecap="round"`; s += `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="62" ry="58" fill="#ffe0ef" opacity="${n(0.55 * sm)}"/>${a} stroke-width="${n(10 * sm)}" opacity="${n(0.9 * sm)}"/>`; }
	// wheel ticks, each later than the last, and the stars over her skates
	[0.15, 0.42, 0.8, 1.32].forEach((t0, i) => { const u = bump(t, t0, t0 + 0.18); if (u > 0) { const x = DZ.x + (i % 2 ? 34 : -26), y = FLOOR - 214; s += `<path d="M${x - 9} ${y - 6}l-7 -6M${x} ${y - 10}v-9M${x + 9} ${y - 6}l7 -6" stroke="#fff" stroke-width="${I * 1.4}" stroke-linecap="round" opacity="${n(u)}" fill="none"/>`; } });
	const so = 1 - seg(t, T.walkIn + 0.2, T.wince); if (so > 0.02) for (let i = 0; i < 3; i++) { const a = t * 3.2 * (1 - 0.25 * seg(t, 0, T.wince)) + i * 2.094; s += `<g opacity="${n(so)}">${L.sparkle(DZ.x + 60 * Math.cos(a), FLOOR - 214 + 12 * Math.sin(a), n(7 + 2 * Math.sin(a)), L.YELLOW)}</g>`; }
	// her doubt, as a mark a child can see
	const qk = pop(t, T.peek + 0.14, 0.26) * (1 - seg(t, T.reach - 0.1, T.reach + 0.05)); if (qk > 0.02) s += g(`translate(${DZ.x + 6} ${FLOOR - 250 - 4 * Math.sin((t - T.peek) * 5)}) rotate(-8) scale(${+qk.toFixed(3)})`, text("?", 0, 0, { font: "KG", size: 42, fill: "#fff", extra: `stroke="${INK}" stroke-width="${O * 2}" paint-order="stroke" stroke-linejoin="round"` }));
	if (t >= T.walkIn) s += draw(slice, sl.p, sl.place);
	if (t > T.go) s += streaks(sl.place.x - 60, FLOOR - 40, 54 * seg(t, T.go, T.go + 0.4), t, 4) + puff(sl.place.x - 30, FLOOR - 3, t, T.go + 0.1, { dir: -1 });
	const gp = grip(T.clasp);
	return s + burst(gp[0], gp[1], t, T.clasp, { r: 24, col: "#fff" }) + sparkle(G0[0] - 4, G0[1] - 34, 10, t, T.offer + 0.4, 0.5)
		+ puff(SL.x + HOLD[0] + D0 - 22, FLOOR - 2, t, T.land, { dir: -1 }) + puff(SL.x + HOLD[0] + D0 + 22, FLOOR - 2, t, T.land, { dir: 1 }) + puff(SL.x + HOLD[0] + D1 + 10, FLOOR - 4, t, T.go, { dir: -1 })
		+ puff(372, FLOOR - 4, t, T.gone - 0.25, { dir: -1, d: 0.6 });
}

/* ---------- the snapshot ---------- */
const HIT = 0.3; // when the card first touches down
function photo(t) {
	if (t < T.drop) return "";
	// drops from above, bounces (GSAP CustomBounce), rocks and settles; after that only a very slow sway
	const y = tr(t, [[T.drop, -270], [T.drop + HIT, 424, "power2.in"], [T.drop + HIT + 0.11, 398, "power2.out"], [T.drop + HIT + 0.22, 424, "power2.in"], [T.drop + HIT + 0.28, 417, "power2.out"], [T.drop + HIT + 0.34, 424, "power2.in"]]);
	const rot = lerp(-20, -4, seg(t, T.drop, T.drop + HIT, "power1.in")) + 5 * wiggle(t, T.drop + HIT, 0.7, "fxWobble") * (1 - seg(t, T.drop + HIT, T.drop + HIT + 0.7)) + 0.8 * Math.sin((t - T.settle - 0.3) * 1.6) * seg(t, T.settle + 0.3, T.settle + 1.0);
	const W = 316, H = 376, pw = 284, ph = 280;
	let pic = `<rect x="${-pw / 2}" y="${-H / 2 + 16}" width="${pw}" height="${ph}" fill="#ff9ccb"/>` + g(`translate(${-pw / 2} ${-H / 2 + 16})`, rays(142, 170, "#ffb5d8", 12, 0.8, 330, 0.12 + t * 0.05) + `<circle cx="142" cy="170" r="104" fill="#ffe0ef"/><rect y="234" width="${pw}" height="46" fill="#ffb0d5"/><rect y="234" width="${pw}" height="5" fill="${INK}" opacity=".1"/>` + L.sparkle(34, 40, 9, "#fff") + L.sparkle(250, 60, 7, "#fff3a6") + L.sparkle(232, 28, 5, "#fff"));
	// the two of them, mid-jump, high five between them
	const five = [6, -56], a = { x: -52, y: 112, h: 142 }, b = { x: 66, y: 112, h: 142 }, ps = poseOf(slice, "cheer", 0.34), pd = poseOf(dizzy, "cheer", 0.34);
	set(ps, { hR: 3, hRr: 0, px: 0.9 }); set(pd, { hL: 3, hLr: 0, px: -0.9, hR: 4, hRr: 0, aRx: Math.min(pd.aRx, 318) });
	aim(slice, ps, a, "R", [five[0] - 7, five[1] + 4], { reach: 96 }); aim(dizzy, pd, b, "L", [five[0] + 7, five[1] + 4], { reach: 100 });
	pic += draw(dizzy, pd, b) + draw(slice, ps, a) + burst(five[0], five[1] - 8, 0.12, 0, { r: 22, count: 5, rot: -2.2, d: 0.4, col: "#fff" });
	const frame = `<rect x="${-W / 2 + 5}" y="${-H / 2 + 7}" width="${W}" height="${H}" rx="7" fill="${INK}" opacity=".22"/><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="7" fill="#fffdf6" stroke="${INK}" stroke-width="${O}"/>`
		+ `<clipPath id="dj-ph"><rect x="${-pw / 2}" y="${-H / 2 + 16}" width="${pw}" height="${ph}" rx="3"/></clipPath><g clip-path="url(#dj-ph)">${pic}</g><rect x="${-pw / 2}" y="${-H / 2 + 16}" width="${pw}" height="${ph}" rx="3" fill="none" stroke="${INK}" stroke-width="${I}"/>`
		+ text("The new squad", 0, H / 2 - 30, { font: "KG", size: 27 })
		+ `<path d="M-34 ${-H / 2 - 10}h68v22h-68z" fill="#ffd9a0" opacity=".92" stroke="${INK}" stroke-width="${I}" transform="rotate(-3 0 ${-H / 2})"/>`;
	return g(`translate(195 ${n(y)}) rotate(${+rot.toFixed(3)})`, frame) + burst(195, 424, t, T.drop + HIT, { r: 215, count: 10, d: 0.4 }) + sparkle(340, 250, 16, t, T.settle + 0.25, 0.6) + sparkle(50, 590, 11, t, T.settle + 0.6, 0.6, "#fff3a6");
}

export default {
	id: "dizzy-joins", name: "Dizzy joins the squad", dur: DUR,
	draw(t) {
		L.resetIds();
		const [sx, sy] = shake(t, T.land, 4, 0.3), [px, py] = shake(t, T.drop + HIT, 5, 0.3);
		// a slow push in while he offers his hand, eased back out for the skate off. Centred, so nobody leaves the frame
		const z = 1 + 0.05 * (seg(t, T.offer, T.look) - seg(t, T.land + 0.3, T.ready + 0.25));
		const world = g("translate(0 -6)", rink(t)) + pair(t) + near();
		return `<rect width="390" height="844" fill="#ffb0d5"/>` + g(`translate(${n(sx + px)} ${n(sy + py)}) translate(195 ${FLOOR}) scale(${z.toFixed(4)}) translate(-195 ${-FLOOR})`, world)
			+ dim(0.34 * seg(t, T.flash, T.drop + 0.3)) + dim(0.8 * bump(t, T.flash - 0.07, T.flash + 0.22), "#fff") + photo(t);
	},
};
export const dbg = (t) => { const d = dizzyPose(t), p = d.p, k = DZ.h / 300, a = p.tumble * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
	const pt = (x, y) => { const dx = x - 200, dy = y - 200; return [d.place.x + (dx * c - dy * sn + p.x) * k * (d.place.flip ?? 1), FLOOR + (200 + dx * sn + dy * c + p.y - 360) * k]; };
	return { body: pt(200, 200), face: pt(200, 158), skL: pt(p.fLx, p.fLy - 30), skR: pt(p.fRx, p.fRy - 30) }; };
