/* Eye Tower (world 3, boss Iris, never drawn here). The lighthouse's lantern room IS the eye: glass almond, lamp for an iris, roof for a lid, aerials for lashes.
   Thumbnails compared: A striped tower with an eye painted on (a sticker, rejected); B eye-shaped island seen from above (fights the side view);
   C the lantern as the eye, shut when locked, peeking when current, wide open and sweeping when done (chosen: the symbol does the acting). */
import { INK, n, ell, rr, pen, at, pivot, shadow, slab, glint, motion, props } from "./_lpc.mjs";
const FOAM = "#dbe6ff", STONE = "#aab6f4", STONE_D = "#6f7fd9", ROCK = "#9690d6", ROCK_D = "#625cae", ROCK_L = "#c4c0f0", CREAM = "#f4f2eb", CREAM_D = "#cfcde6", BLUE = "#2d76ff", BLUE_D = "#1b55d6", VIO = "#4b49b5", VIO_D = "#33318f", DEEP = "#16277a", YEL = "#f9d744", YEL_D = "#e0a800", GLOW = "#fff6b8", RED = "#f16932", RED_D = "#c9401a", WOOD = "#c98032", WOOD_D = "#8a4f14", LILAC = "#c6a5ff", LILAC_D = "#a584ee", SEA = "#6f97f5";

const rock = ({ s = 1, a = ROCK, b = ROCK_D } = {}) => { const P = pen(s); return shadow(1, 0, 21, 5) + P.S("M-19 0Q-24 -9 -16 -17Q-9 -26 3 -23Q15 -22 20 -10Q23 0 15 1Q0 4 -19 0z", a, b, { off: 3.5 }) + P.L("M-12 -15Q-6 -20 2 -19", P.i * 1.6, ROCK_L) + P.L("M4 -9l5 5", P.i); };
const rocks = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 30, 6) + P.S("M2 0Q-2 -22 10 -34Q20 -40 26 -28Q32 -12 28 0z", ROCK, ROCK_D, { off: 4 }) + P.S("M-28 1Q-32 -10 -22 -18Q-10 -24 0 -16Q8 -8 6 1Q-10 4 -28 1z", mixc(ROCK, 0.12), ROCK_D, { off: 3 }) + P.L("M-20 -13Q-14 -18 -6 -15", P.i * 1.6, ROCK_L) + P.L("M9 -28Q13 -33 19 -32", P.i * 1.6, ROCK_L) + P.S(star(15, -8, 6), RED, null, { line: P.i }); };
const mixc = (c) => c === ROCK ? "#a5a0e0" : c;
const star = (cx, cy, r) => { let d = ""; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? r * 0.45 : r; d += `${j ? "L" : "M"}${n(cx + Math.cos(a) * q)} ${n(cy + Math.sin(a) * q)}`; } return d + "z"; };
const ripple = (P, w, y = 2) => P.L(`M${-w} ${y}q${w / 4} -3 ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0`, P.i * 1.5, FOAM);
const buoy = ({ s = 1 } = {}) => { const P = pen(s); return ripple(P, 15, 3) + pivot(0, 0, "bob", P.S("M-12 -2Q-12 -8 0 -8Q12 -8 12 -2Q12 3 0 3Q-12 3 -12 -2z", RED, RED_D, { off: 2 }) + P.S("M-7 -6L-4 -27H4L7 -6z", CREAM, CREAM_D, { off: 2, inside: P.F("M-8 -20H8V-13H-8z", RED) }) + P.L("M0 -27V-32", P.o) + P.S(ell(0, -35, 4), YEL, null) + pivot(0, -35, "blink", P.F(ell(0, 0, 8), GLOW, 0.55))); };
const rowboat = ({ s = 1 } = {}) => { const P = pen(s); return ripple(P, 28, 4) + pivot(0, 0, "bob", P.L("M-6 -12L-30 -2", P.o) + P.S(ell(-31, -1, 5, 2.6), CREAM, null, { line: P.i }) + P.S("M-27 -13Q-24 3 -12 3H13Q24 3 28 -13z", RED, RED_D, { off: 3 }) + P.S("M-29 -16H30q2 0 1 3l-1 2H-27l-2 -2q-1 -3 0 -3z", CREAM, CREAM_D, { off: 1.5 }) + P.L("M-14 -4H16M-17 -9", P.i, RED_D) + P.S(rr(-5, -17, 12, 4, 1.5), WOOD, null, { line: P.i })); };
const hut = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(2, 0, 26, 5) + P.S(rr(8, -46, 7, 14, 1.5), ROCK, ROCK_D, { off: 1.5 }) + P.S(rr(-20, -25, 40, 26, 2), CREAM, CREAM_D, { off: 3 }) + P.S("M-26 -23L-15 -42H15L26 -23z", RED, RED_D, { off: 3 }) + P.L("M-17 -32H19", P.i, RED_D) + P.S("M-14 1V-13q0 -4 4.500 -4t4.500 4V1z", WOOD, WOOD_D, { off: 1.5 }) + P.S(rr(2, -18, 12, 10, 2), lit ? YEL : DEEP, null, { line: P.i }) + P.L("M8 -18v10M2 -13h12", P.i) + pivot(11.5, -50, "smoke", P.S(ell(0, 0, 4), CREAM, null, { line: P.i }) + P.S(ell(4, -8, 5.500), CREAM, null, { line: P.i })); };
const post = ({ s = 1, gull = true } = {}) => { const P = pen(s); return shadow(0, 0, 8, 2.5) + P.S(rr(-4, -20, 8, 21, 2.5), WOOD, WOOD_D, { off: 2 }) + P.L("M-4 -13q4 2.500 8 0M-4 -10q4 2.500 8 0", P.i, CREAM) + (gull ? pivot(0, -20, "nod", P.L("M-2 0v-3M2 0v-3", P.i, YEL_D) + P.S("M-8 -8Q-6 -13 1 -13Q7 -13 8 -8Q5 -3 -1 -3Q-5 -3 -11 -6z", "#fff", CREAM_D, { off: 1.5 }) + P.S(ell(6, -14, 4), "#fff", null) + P.S("M9.500 -15l6 1.500l-6 1.500z", YEL_D, null, { line: P.i }) + P.F(ell(7, -15, 1), INK)) : ""); };
const lantern = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(0, 0, 9, 2.5) + P.L("M-5 -22Q0 -32 5 -22", P.o) + P.S(rr(-7, -4, 14, 5, 1.5), VIO, VIO_D, { off: 1 }) + P.S(rr(-6, -19, 12, 15, 2), lit ? YEL : STONE, lit ? YEL_D : STONE_D, { off: 2 }) + P.S(rr(-7, -23, 14, 5, 1.5), VIO, VIO_D, { off: 1 }) + P.L("M0 -18v13", P.i) + (lit ? pivot(0, -11, "blink", P.F(ell(0, 0, 13), GLOW, 0.45)) : ""); };
const anchor = ({ s = 1 } = {}) => { const P = pen(s); const d = "M0 -26V-6M-11 -12Q-10 -2 0 -3Q10 -2 11 -12M-6 -21H6"; return shadow(0, 0, 13, 3) + `<g transform="rotate(-14)">` + P.L(d, 8.4 / s, INK) + P.L(d, 4 / s, "#dfe3f6") + P.L(ell(0, -30, 4), P.o) + "</g>"; };
const sailboat = ({ s = 1 } = {}) => { const P = pen(s); return ripple(P, 20, 4) + pivot(0, 0, "bob", P.L("M0 -6V-46", P.o) + P.S("M3 -44Q20 -28 19 -11H3z", CREAM, CREAM_D, { off: 3, inside: P.F("M0 -30H30V-23H0z", BLUE) }) + P.S("M-3 -38L-16 -11H-3z", YEL, YEL_D, { off: 2 }) + P.S("M-20 -8H22Q19 3 11 3H-11Q-18 3 -20 -8z", VIO, VIO_D, { off: 2.5 })); };
const crate = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 15, 3.5) + P.S(rr(-12, -20, 24, 21, 2), WOOD, WOOD_D, { off: 2.5 }) + P.L("M-12 -13H12M-12 -6H12M-5 -20V1M5 -20V1", P.i, WOOD_D) + P.S(ell(0, -22, 9, 4), CREAM, CREAM_D, { off: 1.5, rule: "evenodd" }) + P.L(ell(0, -22.500, 4, 1.300), P.i); };
const wave = ({ s = 1 } = {}) => { const P = pen(s); return pivot(0, 0, "drift", P.L("M-16 0q4 -5 8 0t8 0t8 0t8 0", P.i * 1.7, FOAM) + P.L("M-8 7q4 -5 8 0t8 0", P.i * 1.7, FOAM)); };

/** The landing stone: a round disc with the eye set into it in pale tiles. */
function platform(P, cx, cy, state) {
	const rx = 57, ry = 22, h = 10, lit = state !== "locked";
	return shadow(cx + 3, cy + h + 3, rx + 5, ry, 0.2) + P.S(`M${cx - rx} ${cy}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z`, VIO, VIO_D, { off: 4, inside: P.L(`M${cx - 40} ${cy + 16}v9M${cx - 14} ${cy + 21}v9M${cx + 14} ${cy + 21}v9M${cx + 40} ${cy + 16}v9`, P.i, VIO_D) })
		+ P.S(ell(cx, cy, rx, ry), lit ? SEA : STONE, null) + P.L(ell(cx, cy, rx - 6, ry - 3.4), P.i, lit ? "#c9d9ff" : ROCK_L)
		+ P.S(`M${cx - 38} ${cy}Q${cx} ${cy - 24} ${cx + 38} ${cy}Q${cx} ${cy + 24} ${cx - 38} ${cy}z`, lit ? "#e6edff" : "#c3caf5", null, { line: P.i }) + P.S(ell(cx, cy, 14, 9), lit ? BLUE : STONE_D, null, { line: P.i }) + P.L(`M${cx - 44} ${cy - 9}q10 -7 22 -9`, 2.4, "#fff", `opacity=".6"`);
}

function lighthouse(P, state, t) {
	const lit = state !== "locked", done = state === "done"; let s = shadow(4, 1, 36, 8, 0.2);
	const tower = "M-29 0L-19 -104H19L29 0Q0 9 -29 0z";
	const bands = [[-26, -50], [-76, -100]].map(([a, b]) => P.F(`M-40 ${a}Q0 ${a + 8} 40 ${a}V${b}Q0 ${b + 7} -40 ${b}z`, BLUE)).join("") + P.L("M-40 -26Q0 -18 40 -26M-40 -50Q0 -43 40 -50M-40 -76Q0 -69 40 -76", P.i);
	s += P.S(tower, CREAM, null, { inside: bands + P.F("M9 -110H40V12H20z", INK, 0.16) + P.L("M-17 -96L-23 -30", 3, "#fff", `opacity=".75"`) });
	s += P.S("M-5 -60q0 -6 5 -6t5 6v8h-10z", lit ? YEL : DEEP, null, { line: P.i }) + P.S("M6 -86q0 -5 4 -5t4 5v6h-8z", lit ? YEL : DEEP, null, { line: P.i });
	// door: shut, then open with warm light
	const door = "M-12 3V-19Q-12 -33 0 -33Q12 -33 12 -19V3Q0 5.500 -12 3z";
	if (done) s += P.S(door, GLOW, YEL, { off: 3 }) + P.S("M-12 3L-24 8V-22L-12 -27z", WOOD, WOOD_D, { off: 2 }) + P.F("M-12 4L-26 20H22L12 4z", GLOW, 0.5);
	else s += P.S(door, WOOD, WOOD_D, { off: 2.5, inside: P.L("M-4 -34V6M4 -34V6", P.i, WOOD_D) }) + P.S(ell(7, -11, 2), YEL, null, { line: P.i }) + P.L("M-12 -20H12M-12 -4H12", P.o);
	// gallery
	s += P.S("M-24 -104L-31 -112H31L24 -104z", VIO_D, null) + P.S(rr(-33, -119, 66, 8, 3), VIO, VIO_D, { off: 2 });
	// the eye
	const A = "M-38 0Q0 -44 38 0Q0 40 -38 0z", ly = state === "locked" ? 13 : done ? -42 : -11;
	let eye = P.F(A, lit ? "#fff" : "#dfe3f6") + P.F("M-40 4Q0 44 40 4V30H-40z", INK, 0.1);
	eye += pivot(0, 0, "look", (done ? P.F(ell(0, 0, 19), GLOW, 0.9) : "") + P.S(ell(0, 0, 14.500), BLUE, BLUE_D, { off: 3 }) + P.F(ell(0, 0, 6.500), INK) + P.F(ell(4.500, -5.500, 2.800), "#fff"), `transform="translate(${done ? -7 : -4} ${done ? 7 : 3})"`);
	eye += `<g data-anim="lid" transform="translate(0 ${ly})">` + P.S("M-46 -60H46V0Q0 15 -46 0z", LILAC, LILAC_D, { off: 3 }) + "</g>";
	s += `<g transform="translate(0 -138)">` + P.S(A, "#fff", null, { inside: eye, line: 0 }) + ""
		+ P.S("M-40.500 -1Q0 -62 40.500 -1Q0 -45 -40.500 -1z", VIO, VIO_D, { off: 2 }) + P.L(A, P.o)
		+ P.L("M0 -30V-50M-16 -27L-23 -45M16 -27L23 -45M-29 -19L-41 -33M29 -19L41 -33", P.o + 0.6) + pivot(0, -52, "beacon", P.S(ell(0, 0, 3.600), lit ? RED : STONE_D, null)) + "</g>";
	// railing in front of the glass
	s += P.L("M-31 -119V-130M-16 -119V-130M0 -119V-130M16 -119V-130M31 -119V-130", P.i) + P.L("M-33 -130H33", P.o);
	return s;
}

const ISLE = "M10 232Q8 200 62 192Q150 180 240 190Q294 198 291 234Q288 266 232 274Q150 288 66 276Q12 266 10 232z";
function draw({ t = 0, state = "locked" } = {}) {
	const P = pen(1), done = state === "done", lit = state !== "locked"; let s = "";
	s += slab(P, ISLE, STONE, STONE_D, FOAM, 9);
	s += P.L("M40 214q8 -3 16 0M232 258q9 -3 18 0M118 268q8 -3 16 0M262 236q6 -2 12 0M84 256q6 -2 12 0", P.i, STONE_D);
	s += at(36, 212, rocks()) + at(84, 208, hut({ lit }));
	s += at(280, 216, rock({ s: 0.8 }), 0.8);
	s += at(200, 208, lighthouse(P, state, t));
	s += P.S(ell(197, 219, 9, 3.500), "#c3caf5", null, { line: P.i });
	if (done) s += pivot(248, 239, "pool", P.F(ell(0, 0, 25, 8.500), GLOW, 0.6) + P.L(ell(0, 0, 25, 8.500), P.i, YEL_D, `stroke-dasharray="4 4"`));
	if (done) s += pivot(200, 76, "beam", `<path d="M-13 2L-112 158Q-52 190 12 158L4 2z" fill="#ffe66b" opacity=".4"/><path d="M-7 2L-62 170Q-50 176 -38 172L1 2z" fill="#fff6b8" opacity=".4"/>`, `transform="rotate(${n(Math.sin(t * 1.3) * 3)})"`);
	s += platform(P, 150, 240, state);
	if (done) s += pivot(150, 240, "spot", P.F(ell(0, 0, 47, 17), "#ffe66b", 0.42) + P.L(ell(0, 0, 47, 17), P.i, "#fff"));
	s += at(44, 266, rock()) + at(72, 276, lantern({ lit }));
	s += at(232, 283, post({ gull: true })) + P.L("M235 274Q242 284 250 283", P.i, CREAM);
	s += at(262, 290, rowboat()) + at(26, 290, buoy()) + at(140, 296, wave({}));
	if (lit) s += pivot(172, 30, "glint", P.F(glint(6), "#fff")) + pivot(112, 62, "glint", P.F(glint(4.500), "#fff")) + pivot(258, 84, "glint", P.F(glint(5), "#fff"));
	return `<g data-world="light" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	const m = motion(root, gsap);
	m.fromTo("beam", { rotation: -2.6 }, { rotation: 2.6, duration: 2.6, yoyo: true, ease: "sine.inOut" }); // signature: the eye's spotlight sways, always on the stage
	m.fromTo("spot", { x: 7 }, { x: -7, duration: 2.6, yoyo: true, ease: "sine.inOut" });
	m.pop("lid", { y: 13 }, { dur: 0.13, wait: 3.2 }); // the eye blinks (from wherever the state left the lid)
	m.to("look", { x: "+=3", duration: 2.6 });
	m.to("bob", { y: -2.5, rotation: 3, duration: 1.7 }, 0.5);
	m.to("beacon", { opacity: 0.25, duration: 0.7 });
	m.to("blink", { opacity: 0.35, duration: 1.1 }, 0.3);
	m.to("glint", { scale: 0.2, opacity: 0.2, duration: 1.3 }, 0.45);
	m.to("pool", { scale: 1.08, opacity: 0.75, duration: 1.4 });
	m.fromTo("smoke", { y: 0, opacity: 1 }, { y: -9, opacity: 0, duration: 2.4, ease: "sine.out" });
	m.pop("nod", { rotation: -9 }, { dur: 0.3, wait: 2.4 });
	m.to("drift", { x: 8, duration: 2.6 });
	return m.list;
}
export default { key: "light", size: [300, 300], anchor: [150, 240], bossSpot: [248, 239], draw, animate,
	props: props({ rock, rocks, buoy, rowboat, hut, post, lantern, anchor, sailboat, crate, wave }) };
