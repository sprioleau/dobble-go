/* Trick theatre (world 7, boss: the playing card magician, never drawn here). A little theatre wearing a magician's top hat, between two towers built of playing cards.
   The door is the stage curtain: shut to the floor behind a padlocked rope when locked, a gap with eyes when current, tied back on a lit stage when done (same curtain, same arch). */
import { INK, n, ell, rr, pen, at, pivot, shadow, slab, glint, motion, props } from "./_lpc.mjs";
const BURG = "#9c2146", BURG_D = "#6f1233", BURG_L = "#c94a6c", CURT = "#dd3f58", CURT_D = "#a81f3e", GOLD = "#f0b429", GOLD_D = "#c07f12", GOLD_L = "#ffdf7a", PLUM = "#4a2c66", PLUM_D = "#301a48", PLUM_L = "#7a559c", FLOOR = "#8a66ab", FLOOR_D = "#50316e", CARD = "#fff8ea", CARD_D = "#e2cfc0", GLOW = "#fff3b0", GREY = "#b7a9c4", GREY_D = "#8c7c9e", WHITE = "#ffffff", PINK = "#ffbcdd";
const tube = (P, d, w, col) => P.L(d, w + P.o * 2, INK) + P.L(d, w, col);
const star = (r, q = 0.48) => { let d = ""; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, k = j % 2 ? r * q : r; d += `${j ? "L" : "M"}${n(Math.cos(a) * k)} ${n(Math.sin(a) * k)}`; } return d + "z"; };
/* the four suits, the shapes of symbol 62, about 2 x 2 around 0,0 */
const SUIT = {
	heart: "M0 .95C-.35 .7 -1 .15 -1 -.4C-1 -.8 -.72 -1 -.48 -1C-.22 -1 -.08 -.85 0 -.66C.08 -.85 .22 -1 .48 -1C.72 -1 1 -.8 1 -.4C1 .15 .35 .7 0 .95z",
	diamond: "M0 -1.1L.85 0L0 1.1L-.85 0z",
	spade: "M0 -1.05C.35 -.75 1 -.25 1 .2C1 .6 .55 .75 .16 .45L.4 1.05H-.4L-.16 .45C-.55 .75 -1 .6 -1 .2C-1 -.25 -.35 -.75 0 -1.05z",
	club: "M-.16 .4C-.5 .75 -1.02 .5 -1.02 .1C-1.02 -.25 -.7 -.42 -.42 -.32C-.65 -.7 -.35 -1.08 0 -1.08C.35 -1.08 .65 -.7 .42 -.32C.7 -.42 1.02 -.25 1.02 .1C1.02 .5 .5 .75 .16 .4L.4 1.05H-.4z" };
const RED = { heart: 1, diamond: 1 };
const suit = (k, x, y, r, { ry = r, line = 0, col } = {}) => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(r)} ${n(ry)})" d="${SUIT[k]}" fill="${col ?? (RED[k] ? CURT : PLUM_D)}"${line ? ` stroke="${INK}" stroke-width="${n(line)}" stroke-linejoin="round" vector-effect="non-scaling-stroke"` : ""}/>`;

const bulb = (P, x, y, on, r = 2.600) => P.S(ell(x, y, r), on ? GLOW : GREY, null, { line: P.i });
const footlight = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(0, 0, 21, 3.500) + [-12, 0, 12].map((x) => P.S(ell(x, -10.500, 5.200), lit ? GLOW : GREY, lit ? GOLD_L : GREY_D, { off: 1.500 })).join("") + P.S(rr(-19, -7, 38, 8, 2.500), GOLD, GOLD_D, { off: 2 }); };
const pole = (P, h) => P.S(ell(0, 0, 7, 2.800), GOLD, GOLD_D, { off: 1 }) + tube(P, `M0 -2V${-h}`, 2.6 / P.s, GOLD);
const wandSign = ({ s = 1, lit = true } = {}) => { const P = pen(s); let b = ""; for (let j = 0; j < 10; j++) b += bulb(P, Math.cos(j * Math.PI / 5) * 21, -58 + Math.sin(j * Math.PI / 5) * 21, lit, 2.200); return shadow(0, 0, 13, 3) + pole(P, 34) + P.S(ell(0, -58, 25), GOLD, GOLD_D, { off: 2.500 }) + P.S(ell(0, -58, 17), PLUM, null, { line: P.i }) + b + tube(P, "M-9 -49L4 -62", 3.4 / s, INK) + P.L("M-10 -48L-8 -50", 4 / s, WHITE) + P.L("M-6 -52L2 -60", 1.6 / s, PLUM_L) + `<g transform="translate(5 -63)">${P.S(star(8), GOLD_L, null, { line: P.i })}</g>`; };
const hatArt = (P, k, band = BURG) => P.S(`M${-30 * k} 0Q${-33 * k} ${-34 * k} ${-37 * k} ${-60 * k}Q0 ${-70 * k} ${37 * k} ${-60 * k}Q${33 * k} ${-34 * k} ${30 * k} 0z`, PLUM, PLUM_D, { off: 5 * k, inside: P.F(`M${-50 * k} ${-19 * k}Q0 ${-10 * k} ${50 * k} ${-19 * k}V${10 * k}H${-50 * k}z`, band) + P.L(`M${-50 * k} ${-19 * k}Q0 ${-10 * k} ${50 * k} ${-19 * k}`, P.i) + P.L(`M${-28 * k} ${-52 * k}L${-25 * k} ${-26 * k}`, 3.4 * k, PLUM_L) }) + P.S(`M${-54 * k} ${-6 * k}Q${-55 * k} ${7 * k} 0 ${8 * k}Q${55 * k} ${7 * k} ${54 * k} ${-6 * k}Q${40 * k} ${3 * k} 0 ${3 * k}Q${-40 * k} ${3 * k} ${-54 * k} ${-6 * k}z`, PLUM, PLUM_D, { off: 2 * k });
/** A rabbit looking out of an upturned hat. */
const rabbit = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 18, 4) + pivot(0, -22, "nod", [-1, 1].map((k) => `<g transform="rotate(${k * 10})">` + P.S(ell(k * 5, -28, 4.200, 13), WHITE, CARD_D, { off: 1.500 }) + P.F(ell(k * 5, -27, 1.700, 8.500), PINK) + "</g>").join("") + P.S(ell(0, -7, 12, 11.500), WHITE, CARD_D, { off: 2.500 }) + P.F(ell(-4.500, -9, 1.700, 2.300) + ell(4.500, -9, 1.700, 2.300), INK) + P.F("M-2 -5h4l-2 2.500z", CURT)) + P.S("M-14 -22L-11 0Q0 4 11 0L14 -22z", PLUM, PLUM_D, { off: 3, inside: P.F("M-20 -15H20V-8H-20z", BURG_L) }) + P.S("M-20 -24Q0 -19 20 -24Q21 -17 0 -16.500Q-21 -17 -20 -24z", PLUM, PLUM_D, { off: 1.500 }); };
const hat = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 25, 5) + at(0, -3, hatArt(P, 0.44)); };
const card = ({ s = 1, k = "heart", r = -10 } = {}) => { const P = pen(s); return shadow(0, 0, 12, 3) + `<g transform="rotate(${r})">` + P.S(rr(-13, -38, 26, 38, 3), CARD, CARD_D, { off: 2 }) + suit(k, 0, -19, 8) + suit(k, -8, -32.500, 2.300) + suit(k, 8, -5.500, 2.300) + "</g>"; };
/** The classic pyramid: leaning pairs, flat cards between. */
const cardhouse = ({ s = 1 } = {}) => { const P = pen(s); const lean = (x, y, c) => P.S(`M${x - 11} ${y}L${x} ${y - 21}L${x + 7} ${y - 24}L${x - 4} ${y - 3}z`, CARD, null, { line: P.i * 1.200 }) + P.S(`M${x + 11} ${y}L${x} ${y - 21}L${x + 7} ${y - 24}L${x + 18} ${y - 3}z`, c, null, { line: P.i * 1.200 }), flat = (x, y, w) => P.S(`M${x - w} ${y}L${x - w + 7} ${y - 3.500}H${x + w + 7}L${x + w} ${y}z`, CARD, null, { line: P.i * 1.200 }); return shadow(3, 0, 28, 5) + lean(-11, 0, CURT) + lean(11, 0, CURT) + flat(0, -23, 17) + lean(0, -26, BURG_L); };
const dice = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 14, 3.500) + P.S(rr(-10, -18, 20, 19, 3), CARD, null) + P.S("M-9 -18L-3 -25H15L10 -18z", WHITE, null) + P.S("M10 -18L15 -25V-7L10 0z", CARD_D, null) + P.F(ell(-5, -13, 2) + ell(0, -8.500, 2) + ell(5, -4, 2), CURT); };
const spotlight = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(0, 0, 14, 3.500) + tube(P, "M0 -22L-10 0M0 -22L10 0M0 -30V-20", 2.4 / s, GREY) + `<g transform="translate(0 -36) rotate(-24)">` + P.S(rr(-13, -9, 24, 18, 4), PLUM, PLUM_D, { off: 2.500 }) + P.S("M9 -11L17 -14V14L9 11z", GOLD, null) + P.S(ell(17, 0, 4, 14), lit ? GLOW : GREY, null) + "</g>"; };
const trunk = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 24, 4.500) + P.S(rr(-21, -27, 42, 28, 3), BURG, BURG_D, { off: 3 }) + P.L("M-21 -18H21", P.o) + P.S(rr(-15, -27, 5, 28, 1), GOLD, null, { line: P.i }) + P.S(rr(10, -27, 5, 28, 1), GOLD, null, { line: P.i }) + P.S(rr(-4, -21, 8, 8, 2), GOLD_L, null, { line: P.i }) + `<g transform="translate(0 -7)">${P.F(star(4.500), GOLD_L)}</g>`; };
const wand = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 11, 3) + P.S("M-10 0Q-9 -9 0 -9Q9 -9 10 0z", GOLD, GOLD_D, { off: 2 }) + tube(P, "M0 -9V-46", 3.6 / s, PLUM) + P.L("M0 -10V-14M0 -42V-46", 3.6 / s, WHITE) + pivot(0, -55, "twinkle", P.S(star(11), GOLD_L, GOLD, { off: 2 })); };

/** A tower of big playing cards: two storeys and a leaning pair for the roof. */
function cardTower(P, a, b, k) {
	const side = (y, h) => P.S(k > 0 ? `M17 ${y}L27 ${y - 6}V${y - h - 5}L17 ${y - h}z` : `M-17 ${y}L-27 ${y - 6}V${y - h - 5}L-17 ${y - h}z`, CURT_D, null), flat = (y) => P.S(k > 0 ? `M-21 ${y}L-11 ${y - 7}H32L21 ${y}z` : `M21 ${y}L11 ${y - 7}H-32L-21 ${y}z`, CARD_D, null);
	const front = (y, h, s, r) => P.S(rr(-17, y - h, 34, h, 3), CARD, CARD_D, { off: 2.500 }) + suit(s, 0, y - h / 2, r) + suit(s, -11.500, y - h + 6.500, 2.500) + suit(s, 11.500, y - 6.500, 2.500);
	let s = shadow(k * 5, 0, 27, 5) + side(0, 44) + front(1, 45, a, 9.500) + flat(-45) + side(-51, 38) + front(-50, 39, b, 8.500) + flat(-90);
	return s + `<g transform="translate(${k * 4} -94)">` + P.S("M-17 1L-3 -27L3 -24L-10 3z", CARD, null) + P.S("M17 1L3 -27L-3 -24L10 3z", CURT, null) + "</g>";
}
const ARCH = "M-31 3V-37Q-31 -66 0 -66Q31 -66 31 -37V3z";
const lock = (P) => tube(P, "M-4.500 -4V-9Q-4.500 -13.500 0 -13.500Q4.500 -13.500 4.500 -9V-4", 2.2, GREY) + P.S(rr(-8, -5, 16, 13, 3), GOLD_L, GOLD, { off: 2 }) + P.F(ell(0, 0, 1.800) + "M-.9 0h1.800v4.500h-1.800z", INK);
function theatre(P, state) {
	const lit = state !== "locked", done = state === "done"; let s = shadow(3, 3, 64, 8, 0.22);
	s += P.S(rr(-54, -88, 108, 91, 3), BURG, BURG_D, { off: 5 });
	for (const k of [-1, 1]) s += P.S(rr(k * 46 - 6, -84, 12, 87, 2), GOLD, GOLD_D, { off: 2.500 }) + P.L(`M${k * 46} -76V-6`, P.i, GOLD_D);
	// the hat is the roof
	s += at(0, -97, P.F("M-34 0H34V8H-34z", PLUM_D) + hatArt(P, 1.04)) + P.S(rr(-62, -93, 124, 12, 4), GOLD, GOLD_D, { off: 2.500 });
	for (let x = -52; x <= 52; x += 13) s += bulb(P, x, -87, lit, 2.500);
	s += `<g transform="translate(0 -111)">` + (done ? pivot(0, 0, "twinkle", P.S(star(14), GOLD_L, GOLD, { off: 2 })) : P.S(star(14), lit ? GOLD_L : GREY, lit ? GOLD : GREY_D, { off: 2 })) + "</g>";
	// arch
	s += P.S("M-38 3V-37Q-38 -74 0 -74Q38 -74 38 -37V3z", GOLD, GOLD_D, { off: 2.500 });
	let inn = "";
	if (done) inn += P.F("M-34 -70H34V4H-34z", GLOW) + P.F("M0 -18L-40 -50V-72H-16zM0 -18L16 -72H40V-50zM0 -18L-6 -72H6z", GOLD_L) + P.F("M-34 -13H34V4H-34z", "#c98032") + P.L("M-34 -13H34M-14 -13L-20 4M0 -13V4M14 -13L20 4", P.i) + at(0, -10, hatArt(P, 0.2, CURT)) + pivot(0, -36, "glint", P.F(glint(9), WHITE) );
	else if (lit) inn += pivot(0, -22, "eyes", P.F(ell(-4.500, 0, 3.200, 4.600) + ell(4.500, 0, 3.200, 4.600), WHITE) + P.F(ell(-3.800, 0.700, 1.600, 2.400) + ell(5.200, 0.700, 1.600, 2.400), INK));
	for (const k of [-1, 1]) {
		const d = done ? "M34 -72H4Q8 -44 27 -27Q21 -12 22 5H34z" : lit ? "M34 -72H1Q9 -42 16 5H34z" : "M34 -72H0V5H34z";
		const f = done ? "M12 -70Q16 -46 29 -28M21 -70Q23 -48 31 -32M27 -22Q25 -8 26 4" : lit ? "M10 -72Q17 -36 22 4M20 -72Q24 -34 28 4" : "M8 -72V4M16 -72V4M24 -72V4";
		inn += `<g transform="scale(${k} 1)">` + pivot(34, 0, "curtain", `<g transform="translate(-34 0)">` + P.S(d, CURT, null, { inside: P.L(f, 3.400, CURT_D) + (done ? "" : P.F("M-2 -4H36V6H-2z", GOLD) + P.L("M-2 -4H36", P.i)) }) + (done ? P.S(rr(23, -31, 12, 6, 2.500), GOLD, null, { line: P.i }) : "") + "</g>") + "</g>";
	}
	inn += P.S("M-36 -74H36V-52Q30 -44 24 -52Q18 -44 12 -52Q6 -44 0 -52Q-6 -44 -12 -52Q-18 -44 -24 -52Q-30 -44 -36 -52z", BURG, null, { line: P.i }) + P.L("M-36 -56Q-30 -48 -24 -56Q-18 -48 -12 -56Q-6 -48 0 -56Q6 -48 12 -56Q18 -48 24 -56Q30 -48 36 -56", 2, GOLD);
	s += P.S(ARCH, PLUM_D, null, { inside: inn });
	if (!lit) { for (const x of [-27, 27]) s += at(x, 7, pole(P, 24) + P.S(ell(0, -26, 3.600), GOLD_L, null)); s += tube(P, "M-26 -14Q0 -4 26 -14", 3, PLUM_L) + at(0, -10, lock(P)); }
	return s;
}
function platform(P, cx, cy, state) {
	const lit = state !== "locked", rx = 57, ry = 22, h = 11; let s = shadow(cx + 3, cy + h + 3, rx + 5, ry, 0.22);
	s += P.S(`M${cx - rx} ${cy}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z`, lit ? BURG : "#7d5a72", lit ? BURG_D : "#5e4058", { off: 4 });
	for (const x of [-49, -34, -17, 0, 17, 34, 49]) s += bulb(P, cx + x, cy + ry * Math.sqrt(1 - (x / rx) ** 2) + 5.800, lit, 2.300);
	s += P.S(ell(cx, cy, rx, ry), lit ? GOLD : "#cdb98f", null) + P.S(ell(cx, cy, 50, 18.500), lit ? CARD : "#e6dccf", null, { line: P.i });
	const o = (k, x, y, r) => suit(k, cx + x, cy + y, r, { ry: r * 0.7, line: P.i, col: lit ? undefined : RED[k] ? "#b9798a" : "#7d6d8f" });
	return s + o("spade", 0, -9.500, 9.500) + o("heart", 27, 0.500, 10) + o("club", 0, 10, 9.500) + o("diamond", -27, 0.500, 10);
}
const PAD = "M8 232Q8 196 60 189Q150 180 240 189Q292 196 292 232Q292 268 236 278Q150 290 64 278Q8 268 8 232z";
function draw({ t = 0, state = "locked" } = {}) {
	const P = pen(1), done = state === "done", lit = state !== "locked"; let s = "";
	s += slab(P, PAD, FLOOR, FLOOR_D, GOLD_L, 9) + P.L("M22 238Q24 212 50 204M278 238Q276 262 234 269M112 279H140", P.i, PLUM_L);
	s += at(63, 211, cardTower(P, "spade", "heart", -1)) + at(237, 211, cardTower(P, "diamond", "club", 1));
	s += at(150, 209, theatre(P, state));
	if (done) s += P.S("M131 212H169L174 226H126z", CURT, null, { line: P.i });
	for (const [x, y] of [[86, 221], [214, 221]]) s += at(x, y, footlight({ lit, s: 0.92 }), 0.92);
	if (done) s += pivot(250, 252, "pool", P.S(ell(0, 0, 25, 8.500), PLUM, null, { line: P.i }) + P.L(ell(0, 0, 19, 6), P.i, GOLD_L, `stroke-dasharray="4 3"`));
	s += platform(P, 150, 246, state);
	s += at(34, 262, wandSign({ lit, s: 0.82 }), 0.82) + at(74, 277, rabbit({ s: 0.88 }), 0.88);
	if (done) s += pivot(96, 62, "glint", P.F(glint(6), GOLD_L)) + pivot(208, 54, "glint", P.F(glint(7), GOLD_L)) + pivot(222, 84, "glint", P.F(glint(4), WHITE));
	return `<g data-world="trick" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	const m = motion(root, gsap);
	m.fromTo("curtain", { scaleX: 1 }, { scaleX: 1.05, duration: 1.6, yoyo: true, ease: "sine.inOut" }); // signature: the curtain breathes
	m.fromTo("twinkle", { scale: 0.88, rotation: -8 }, { scale: 1.1, rotation: 8, duration: 0.9, yoyo: true, ease: "sine.inOut" });
	m.pop("eyes", { scaleY: 0.1 }, { dur: 0.1, wait: 2.6 });
	m.pop("nod", { y: 5 }, { dur: 0.35, wait: 2.8 });
	m.to("glint", { scale: 0.2, opacity: 0, duration: 0.9 }, 0.4);
	m.to("pool", { scale: 1.06, duration: 1.3 });
	return m.list;
}
export default { key: "trick", size: [300, 300], anchor: [150, 246], bossSpot: [250, 252], draw, animate,
	props: props({ wandSign, rabbit, hat, card, cardhouse, footlight, dice, spotlight, trunk, wand }) };
