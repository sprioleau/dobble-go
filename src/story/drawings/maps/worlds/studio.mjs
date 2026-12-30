/* Copycat studio (world 4, boss: the pink camera, never drawn here). The building IS the camera of symbol 43: shutter button, flash on the roof and a big blue lens.
   The lens is the door: its iris blades are shut and padlocked when locked, half open with eyes behind when current, folded back into the ring when done (same door, same size).
   The three pictures of one cat are the copycat joke; the paper backdrop is where the beaten boss poses. */
import { INK, n, ell, rr, pen, at, pivot, shadow, slab, glint, motion, props } from "./_lpc.mjs";
const ORCH = "#d57bf0", ORCH_D = "#a94bcf", ORCH_L = "#f0bcff", VIO = "#7a35b8", VIO_D = "#55208a", FLOOR = "#eee3ff", FLOOR_D = "#cdb4ee", WHITE = "#ffffff", WHITE_D = "#d8cde8", BLACK = "#2b1a45", BLACK_L = "#59427d", BLUE = "#2d76ff", BLUE_L = "#6ba0ff", BLUE_D = "#1b55d6", AMB = "#f8ae05", AMB_D = "#d98300", GLOW = "#fff6b8", YEL = "#f9d744", PAPER = "#8fc6ff", PAPER_D = "#5f9fe6", CAT = "#f8a24a", CAT_D = "#d97a22", GREY = "#b9afcf", GREY_D = "#8d80aa";
const tube = (P, d, w, col) => P.L(d, w + P.o * 2, INK) + P.L(d, w, col);

/** Six iris blades around cx,cy: R the ring, r the hole, ky the squash for a stage seen from above. */
function iris(P, cx, cy, R, r, ky, cols, lw = P.i) {
	const q = (a, k) => [Math.cos(a) * k, Math.sin(a) * k], f = ([x, y]) => `${n(cx + x)} ${n(cy + y * ky)}`, A = (j) => q(j * Math.PI / 3 + 0.3, r); let s = "";
	const out = (j) => { const a = A(j), b = A(j + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); let k = 0; while (Math.hypot(b[0] + dx / l * k, b[1] + dy / l * k) < R) k += 0.5; return [b[0] + dx / l * k, b[1] + dy / l * k]; };
	for (let j = 0; j < 6; j++) { const a = out(j), b = out(j + 1), m = Math.atan2(a[1] + b[1], a[0] + b[0]); s += `<path d="M${f(A(j + 1))}L${f(a)}L${f(q(m, R * 1.5))}L${f(b)}L${f(A(j + 2))}z" fill="${cols[j % cols.length]}" stroke="${INK}" stroke-width="${n(lw)}" stroke-linejoin="round"/>`; }
	return s;
}
const legs = (P, h, w = 12) => tube(P, `M0 ${-h}L${-w} 0M0 ${-h}L${w} 0M0 ${-h}V-1`, 2 / P.s, GREY);
const softbox = ({ s = 1, lit = true, flip = false } = {}) => { const P = pen(s); return shadow(0, 0, 17, 4) + legs(P, 26) + tube(P, "M0 -24V-62", 2.6 / s, GREY) + `<g transform="translate(0 -82) rotate(8)">` + P.S("M-12 -9H-21V9H-12z", BLACK_L, null) + P.S("M-15 -14L-3 -27H22V27H-3L-15 14z", BLACK, null) + P.S(rr(-3, -29, 28, 58, 4), BLACK, null) + P.S(rr(1.500, -24.500, 19, 49, 2), lit ? GLOW : WHITE_D, null, { line: P.i }) + P.L("M11 -24V24M2 0H20", P.i, lit ? YEL : GREY) + "</g>"; };
/** One print on an easel. Every one is the same picture. */
const photo = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 14, 3) + tube(P, "M-7 -16L-10 0M7 -16L10 0", 2 / s, AMB_D) + P.S(rr(-14, -48, 28, 37, 2), WHITE, WHITE_D, { off: 2 }) + P.S(rr(-10.500, -44.500, 21, 23, 1), BLUE_L, null, { line: P.i, inside:
	P.S("M-8 -20V-31L-7.500 -41L-2.500 -36.500H2.500L7.500 -41L8 -31V-20z", CAT, CAT_D, { off: 1.5, line: P.i }) + P.F(ell(-3.300, -31.500, 1.500, 2) + ell(3.300, -31.500, 1.500, 2), INK) + P.L("M-2.800 -26.500Q-1 -25 0 -27Q1 -25 2.800 -26.500", P.i) }) + P.S(rr(-13, -13.500, 26, 4, 1.5), AMB, AMB_D, { off: 1, line: P.i }); };
const stool = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 12, 3) + tube(P, "M-6 -18L-10 0M6 -18L10 0M-8 -8H8", 2 / s, GREY) + P.S("M-12 -20v3a12 4 0 0 0 24 0v-3z", VIO, VIO_D, { off: 1 }) + P.S(ell(0, -20, 12, 4), ORCH, null); };
const backdrop = ({ s = 1, w = 29 } = {}) => { const P = pen(s); return shadow(0, 2, w + 12, 5) + [-1, 1].map((k) => tube(P, `M${k * (w + 5)} -98V-2M${k * (w + 5) - 5} 0L${k * (w + 5)} -9L${k * (w + 5) + 5} 0`, 2.2 / s, GREY)).join("")
	+ P.S(`M${-w} -92H${w}V-6Q${w} 8 ${w + 7} 25Q0 34 ${-w - 7} 25Q${-w} 8 ${-w} -6z`, PAPER, null, { inside: P.F(`M${-w - 9} 4Q0 10 ${w + 9} 4V40H${-w - 9}z`, "#c9e5ff") + P.F(`M${w - 7} -92H${w + 9}V3H${w - 7}z`, PAPER_D) + P.S(ell(w * 0.36, -66, 7.500), YEL, null, { line: P.i }) + [[-w * 0.3, -46, 1], [w * 0.42, -24, 0.8]].map(([x, y, k]) => P.S(`M${n(x - 13 * k)} ${y}q${-5 * k} ${-8 * k} ${4 * k} ${-9 * k}q${3 * k} ${-8 * k} ${11 * k} ${-4 * k}q${8 * k} ${-3 * k} ${8 * k} ${5 * k}q${8 * k} ${2 * k} ${3 * k} ${8 * k}z`, WHITE, null, { line: P.i })).join("") })
	+ P.S(rr(-w - 8, -101, w * 2 + 16, 13, 6), WHITE, WHITE_D, { off: 3 }) + P.S(ell(-w - 4, -94.500, 4, 6), VIO, null, { line: P.i }); };
const tripod = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 16, 4) + legs(P, 30, 13) + P.S(rr(-7, -53, 9, 6, 1.5), AMB, null, { line: P.i }) + P.S(rr(-15, -48, 30, 20, 4), ORCH, ORCH_D, { off: 2 }) + P.S(ell(1, -38, 7.500), BLUE, null) + P.L("M4.500 -37Q4 -34 1 -34", P.i, WHITE); };
const film = ({ s = 1 } = {}) => { const P = pen(s); let h = ""; for (let x = 13; x < 32; x += 6) h += P.F(rr(x, -17, 3, 3, 0.5) + rr(x, -5, 3, 3, 0.5), WHITE); return shadow(8, 0, 24, 4) + P.S("M6 -20H33Q36 -10 33 0H6z", BLACK, null, { inside: h }) + P.S(rr(-4, -27, 8, 5, 1.5), BLACK, null) + P.S(rr(-10, -23, 20, 24, 3), YEL, AMB, { off: 2.5, inside: P.F("M-12 -14H12V-7H-12z", VIO) }) + P.S(rr(-12, -25, 24, 5, 2), BLACK_L, null) + P.S(rr(-12, -3, 24, 5, 2), BLACK_L, null); };
const umbrella = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 16, 4) + legs(P, 24) + tube(P, "M0 -22V-58", 2.4 / s, GREY) + `<g transform="translate(0 -58) rotate(24)">` + P.S("M-26 0Q-24 -26 0 -27Q24 -26 26 0Q19 -5 13 0Q6 -5 0 0Q-6 -5 -13 0Q-19 -5 -26 0z", WHITE, WHITE_D, { off: 3 }) + P.L("M0 -27Q-12 -16 -13 0M0 -27Q12 -16 13 0", P.i, GREY) + "</g>"; };
const cube = ({ s = 1, a = ORCH, b = ORCH_D, l = ORCH_L } = {}) => { const P = pen(s); return shadow(2, 0, 17, 4) + P.S(rr(-13, -20, 26, 21, 2), a, b, { off: 3 }) + P.S("M-13 -19L-7 -27H18L13 -19z", l, null) + P.S("M13 -19L18 -27V-6L13 1z", b, null); };
const lens = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 15, 4) + P.S("M-13 -26V-3Q0 5 13 -3V-26z", BLACK, null, { inside: P.F("M-15 -13Q0 -5 15 -13V-8Q0 0 -15 -8z", ORCH) }) + P.S(ell(0, -26, 13, 5), WHITE, null) + P.S(ell(0, -26, 8.500, 3), BLUE, null, { line: P.i }); };

const LX = 0, LY = -31, RO = 48, RI = 38;
const cut = (R) => { const c = n(Math.sqrt(R * R - (LY - 2) ** 2)); return `M${-c} 2A${R} ${R} 0 1 1 ${c} 2z`; };
const lock = (P) => P.L("M-5 -5V-10Q-5 -15 0 -15Q5 -15 5 -10V-5", 2.4 + P.o * 2, INK) + P.L("M-5 -5V-10Q-5 -15 0 -15Q5 -15 5 -10V-5", 2.4, GREY) + P.S(rr(-9, -6, 18, 15, 3), YEL, AMB, { off: 2 }) + P.F(ell(0, 0, 2) + "M-1 0h2v5h-2z", INK);
function camera(P, state) {
	const lit = state !== "locked", done = state === "done"; let s = shadow(4, 3, 78, 9, 0.2);
	// roof: shutter button, flash, dial
	s += P.S(rr(-59, -122, 25, 16, 4), lit ? AMB : "#e3b566", lit ? AMB_D : "#bd8f45", { off: 2.5 });
	s += P.S(rr(38, -116, 20, 10, 2), BLACK_L, BLACK, { off: 2, inside: P.L("M43 -116v10M48 -116v10M53 -116v10", P.i, BLACK) });
	if (done) s += pivot(0, -132, "flash", P.L("M-34 -6h-9M-31 -20l-8 -6M-17 -27l-4 -9M0 -29v-10M17 -27l4 -9M31 -20l8 -6M34 -6h9", 3, WHITE));
	s += P.S(rr(-11, -118, 22, 12, 2), BLACK_L, null) + P.S(rr(-29, -147, 58, 31, 5), BLACK, null) + P.S(rr(-23, -141, 46, 19, 2.500), done ? GLOW : lit ? WHITE : GREY, done ? YEL : lit ? WHITE_D : GREY_D, { off: 2.5, line: P.i }) + P.L("M-8 -140V-123M8 -140V-123", P.i, done ? AMB : GREY_D);
	// body: white top plate, orchid front, black grip band as on the symbol's middle line
	const B = rr(-72, -108, 144, 111, 14);
	s += P.S(B, ORCH, ORCH_D, { off: 5, inside: P.F("M-80 -112H80V-88H-80z", WHITE) + P.L("M-80 -88H80", P.i) + P.F("M-80 -42H80V-12H-80z", BLACK) + P.L("M-80 -42H80M-80 -12H80", P.i) + P.L("M-63 -78V-52", 3.4, ORCH_L) });
	s += P.L("M44 -98H60", 3, INK) + P.S(ell(-55, -98, 4), lit ? "#f16932" : GREY_D, null, { line: P.i });
	// lens ring, then the iris that is the door
	s += P.S(cut(RO), WHITE, WHITE_D, { off: 3.500 });
	let inn = "";
	if (done) { inn += P.F("M-40 -72H40V4H-40z", GLOW) + P.F("M-40 -72H40V-46Q0 -62 -40 -46z", YEL) + P.F("M-40 -15H40V4H-40z", ORCH_L) + P.L("M-40 -15H40", P.i) + P.F("M-13 -9H13L17 4H-17z", VIO) + at(0, -5, tripod({ s: 0.72 }), 0.72); }
	else if (lit) inn += pivot(0, LY + 1, "eyes", P.F(ell(-6, 0, 4, 5.400) + ell(6, 0, 4, 5.400), WHITE) + P.F(ell(-5, 0.800, 1.900, 2.800) + ell(7, 0.800, 1.900, 2.800), INK));
	inn += iris(P, LX, LY, RI + 1, done ? 33.500 : lit ? 17 : 2, 1, lit ? [BLUE, BLUE_D] : ["#7c93c9", "#64799f"]);
	s += P.S(cut(RI), BLACK, null, { inside: inn });
	if (!done) s += P.L(`M-24 ${LY - 16}Q-19 ${LY - 25} -10 ${LY - 28}`, 3.400, WHITE);
	if (!lit) s += at(0, LY + 4, lock(P));
	return s;
}
/** The stage is a lens lying on its back: ridged black barrel, white rim, iris on top. */
function platform(P, cx, cy, state) {
	const lit = state !== "locked", rx = 57, ry = 22, h = 11; let t = "";
	for (let x = -52; x <= 52; x += 8) t += `M${cx + x} ${n(cy + ry * Math.sqrt(1 - (x / rx) ** 2) + 3)}v${h - 4}`;
	let s = shadow(cx + 3, cy + h + 3, rx + 5, ry, 0.2) + P.S(`M${cx - rx} ${cy}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z`, BLACK, null, { inside: P.L(t, 2.2, lit ? ORCH : GREY_D) });
	s += P.S(ell(cx, cy, rx, ry), WHITE, null);
	return s + P.S(ell(cx, cy, 48, 17.500), lit ? BLUE : GREY_D, null, { inside: (lit ? P.L(`M${cx + 4} ${cy + 5}q9 0 10 -5`, 2.4, WHITE) : "") + iris(P, cx, cy, 49, lit ? 21 : 5, 17.5 / 48, lit ? [ORCH, ORCH_L] : [GREY, "#d3cbe3"]) }) + P.L(`M${cx - 49} ${cy - 5}q8 -9 22 -11`, 2.4, lit ? ORCH_L : WHITE_D);
}
const PAD = "M8 232Q8 196 60 189Q150 180 240 189Q292 196 292 232Q292 268 236 278Q150 290 64 278Q8 268 8 232z";
function draw({ t = 0, state = "locked" } = {}) {
	const P = pen(1), done = state === "done", lit = state !== "locked"; let s = "";
	s += slab(P, PAD, FLOOR, VIO, WHITE, 9) + P.L("M22 236Q24 210 64 202M278 236Q276 262 234 269", P.i, FLOOR_D);
	s += at(256, 218, backdrop({ w: 25 })) + at(36, 217, softbox({ lit }));
	s += at(146, 209, camera(P, state));
	s += P.S("M128 212H164L170 226H122z", VIO, null, { line: P.i });
	if (!done) s += at(256, 238, stool({}));
	s += platform(P, 150, 244, state);
	s += [[28, 250], [54, 262], [80, 274]].map(([x, y]) => at(x, y, photo({ s: 0.88 }), 0.88)).join("");
	s += at(222, 275, tripod({ s: 0.75 }), 0.75);
	if (done) s += pivot(86, 84, "glint", P.F(glint(6), WHITE)) + pivot(204, 72, "glint", P.F(glint(5), WHITE));
	return `<g data-world="studio" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	const m = motion(root, gsap);
	m.fromTo("flash", { scale: 0.75, opacity: 0 }, { scale: 1.1, opacity: 1, duration: 0.16, repeatDelay: 1.1, yoyo: true, ease: "power2.out" }); // signature: the flash pops
	m.pop("eyes", { scaleY: 0.1 }, { dur: 0.1, wait: 2.6 });
	m.to("glint", { scale: 0.2, opacity: 0, duration: 0.9 }, 0.45);
	return m.list;
}
export default { key: "studio", size: [300, 300], anchor: [150, 244], bossSpot: [256, 242], draw, animate,
	props: props({ softbox, photo, stool, backdrop, tripod, film, umbrella, cube, lens }) };
