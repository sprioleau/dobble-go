/* Crown Castle (world 5, boss the King, never drawn here). The keep wears the crown: its battlements are the three gold points with their balls and jewels.
   Thumbnails compared: A a castle with a crown badge over the gate (a sticker, rejected); B a gate arch cut in a crown shape (too small to read at 300 px);
   C the crown as the top of the keep, drawbridge up when locked, down with eyes behind the portcullis when current, gate open and carpet out when done (chosen). */
import { INK, n, ell, rr, pen, at, pivot, shadow, slab, glint, motion, props } from "./_lpc.mjs";
const STONE = "#f4f2eb", STONE_D = "#cdc3ea", STONE_M = "#e2dbf3", ROOF = "#7a4fd6", ROOF_D = "#5632b3", ROOF_L = "#a385ee", GOLD = "#f8ae05", GOLD_D = "#d98300", GOLD_L = "#f9d744", PINK = "#ffbcdd", RED = "#f16932", RED_D = "#c9401a", GRASS = "#9bdc7c", GRASS_D = "#3fa35a", LEAF = "#3fa35a", LEAF_D = "#1f7d52", WATER = "#6f97f5", WATER_L = "#c9d9ff", DARK = "#2a1a5e", WOOD = "#c98032", WOOD_D = "#8a4f14", GLOW = "#fff6b8", KERB = "#fdf1c0";
const tube = (P, d, w, col) => P.L(d, w + P.o * 2, INK) + P.L(d, w, col);
const flame = (P, k = 1) => pivot(0, 0, "flame", `<g transform="scale(${k})">` + P.F(ell(0, -8, 13), GLOW, 0.45) + P.S("M0 -19Q8 -10 6.500 -4Q5 1 0 1Q-5 1 -6.500 -4Q-7.500 -9 -3 -12Q-2.500 -9 -1 -8.500Q-3 -14 0 -19z", RED, null, { line: pen(P.s * k).o }) + P.F("M0 -9Q3.500 -4.500 3 -2Q2 0 0 0Q-3 0 -3 -3Q-2 -5.500 0 -9z", GOLD_L) + "</g>");
const pennant = (P, col = RED, dk = RED_D) => pivot(0, 0, "flag", P.S("M0 -5H17L12 0L17 5H0z", col, dk, { off: 2 }));

const banner = ({ s = 1, a = ROOF, b = ROOF_D, flip = false } = {}) => { const P = pen(s), k = flip ? -1 : 1; return shadow(0, 0, 8, 2.500) + tube(P, "M0 0V-80", 2.4 / s, GOLD) + tube(P, `M0 -72H${22 * k}`, 2 / s, GOLD) + P.S(ell(0, -83, 3.800), GOLD_L, null) + pivot(11 * k, -71, "banner", P.S("M-9 0H9V36L0 28L-9 36z", a, b, { off: 3, inside: P.F("M-10 6H10V12H-10z", GOLD_L) + P.L("M-10 6H10M-10 12H10", P.i) }) + P.S(ell(0, 20, 3), GOLD_L, null, { line: P.i })); };
const torch = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(0, 0, 9, 2.500) + P.S(rr(-3.500, -22, 7, 23, 2), STONE, STONE_D, { off: 2 }) + (lit ? at(0, -27, flame(P)) : "") + P.S("M-10 -29H10L6 -20H-6z", ROOF_D, DARK, { off: 2 }); };
const topiary = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 13, 3) + P.L("M0 -8V-44", P.o * 1.6, WOOD_D) + P.S("M-9 0L-11 -11H11L9 0z", RED, RED_D, { off: 2 }) + [[-24, 12], [-42, 9], [-56, 6]].map(([y, r]) => P.S(ell(0, y, r), LEAF, LEAF_D, { off: r * 0.3 }) + P.L(`M${-r * 0.55} ${y - r * 0.2}Q${-r * 0.4} ${y - r * 0.6} ${-r * 0.05} ${y - r * 0.65}`, P.i * 1.3, GRASS)).join("") + P.S(ell(0, -64, 2.800), GOLD_L, null, { line: P.i }); };
const hedge = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 28, 4.500) + P.S("M-25 0V-10Q-25 -19 -15 -19H15Q25 -19 25 -10V0z", LEAF, LEAF_D, { off: 3 }) + [[-14, -11, PINK], [0, -6, GOLD_L], [12, -12, PINK], [-4, -15, "#fff"]].map(([x, y, c]) => P.S(ell(x, y, 2.800), c, null, { line: P.i })).join(""); };
function towerArt(P, lit, col = RED) { return P.S(rr(-15, -76, 30, 78, 2), STONE, STONE_D, { off: 4, inside: P.L("M-15 -52h9M2 -40h9M-11 -24h8M4 -12h8", P.i, STONE_D) }) + P.S("M-3.500 -46v-9q0 -3.500 3.500 -3.500t3.500 3.500v9z", lit ? GOLD_L : DARK, null, { line: P.i }) + P.S(rr(-19, -84, 38, 10, 2.500), STONE_M, STONE_D, { off: 2 }) + P.L("M0 -120V-136", P.o) + at(0, -131, pennant(P, col, col === RED ? RED_D : ROOF_D)) + P.S("M-21 -84L0 -121L21 -84z", ROOF, ROOF_D, { off: 5 }) + P.L("M-9 -91L-1 -106", 2.4, ROOF_L) + P.S(ell(0, -121, 3.400), GOLD_L, null, { line: P.i }); }
const turret = ({ s = 1, lit = true } = {}) => { const P = pen(s); return shadow(2, 0, 20, 4) + `<g transform="scale(.74)">${towerArt(pen(s * 0.74), lit)}</g>`; };
const stanchion = ({ s = 1 } = {}) => { const P = pen(s); const one = (x) => P.S(ell(x, 0, 6, 2.400), GOLD, GOLD_D, { off: 1 }) + tube(P, `M${x} -2V-20`, 2.2 / s, GOLD) + P.S(ell(x, -23, 3.400), GOLD_L, null); return shadow(0, 1, 26, 3) + one(-17) + tube(P, "M-17 -18Q0 -6 17 -18", 2.4 / s, RED) + one(17); };
const shield = ({ s = 1 } = {}) => { const P = pen(s); const d = "M-12 -40H12V-25Q12 -13 0 -8Q-12 -13 -12 -25z"; return shadow(0, 0, 9, 2.500) + P.S(rr(-2.500, -12, 5, 13, 2), WOOD, WOOD_D, { off: 1 }) + P.S(d, ROOF, null, { inside: P.F("M0 -42H14V-25H0z", GOLD_L) + P.F("M-14 -25H0V-6H-14z", GOLD_L) + P.L("M0 -42V-6M-14 -25H14", P.i) + P.F("M5 -44H16V-4H9z", INK, 0.14) }); };
const pavilion = ({ s = 1 } = {}) => { const P = pen(s); return shadow(2, 0, 28, 5) + P.L("M0 -44V-56", P.o) + at(0, -52, pennant(P, ROOF, ROOF_D)) + P.S(rr(-22, -22, 44, 23, 2), STONE, STONE_D, { off: 3, inside: [-22, -6, 10].map((x) => P.F(`M${x} -24h8V2h-8z`, GOLD_L)).join("") }) + P.S("M-7 1V-11Q-7 -17 0 -17Q7 -17 7 -11V1z", DARK, null, { line: P.i }) + P.S("M-27 -21Q-8 -28 0 -45Q8 -28 27 -21Q20 -17 13.500 -21Q7 -17 0 -21Q-7 -17 -13.500 -21Q-20 -17 -27 -21z", ROOF, ROOF_D, { off: 4 }) + P.S(ell(0, -45, 3), GOLD_L, null, { line: P.i }); };
const well = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 20, 4.500) + P.L("M-12 -14V-36M12 -14V-36", P.o * 1.5, WOOD_D) + P.L("M0 -34V-22", P.i) + P.S(rr(-4, -23, 8, 7, 2), WOOD, WOOD_D, { off: 1.5, line: P.i }) + P.S("M-16 -2V-13H16V-2Q0 4 -16 -2z", STONE, STONE_D, { off: 3, inside: P.L("M-6 -13v6M6 -9v8M-16 -7h10", P.i, STONE_D) }) + P.S(ell(0, -13, 16, 4.500), WATER, null) + P.S("M-20 -34L0 -50L20 -34z", ROOF, ROOF_D, { off: 3 }); };

function crown(P, lit) {
	let s = P.S("M-41 0V-31L-21 -13L0 -36L21 -13L41 -31V0z", GOLD, GOLD_D, { off: 4, inside: P.L("M33 -17V-5", 2.4, GOLD_L) });
	s += P.S(rr(-47, -2, 94, 11, 5), GOLD, GOLD_D, { off: 2.5 });
	for (const [x, y] of [[-41, -36], [0, -42], [41, -36]]) s += P.S(ell(x, y, 6.500), GOLD, GOLD_D, { off: 2 }) + P.F(ell(x - 2, y - 2.200, 1.700), GOLD_L);
	s += P.S(ell(0, -12, 5.500), PINK, null, { line: P.i }) + P.S(ell(-22, -7, 3), PINK, null, { line: P.i }) + P.S(ell(22, -7, 3), PINK, null, { line: P.i }) + P.L("M-36 -22V-6", 2.4, GOLD_L);
	if (lit) s += pivot(0, -12, "glint", P.F(glint(7), "#fff")) + pivot(41, -40, "glint", P.F(glint(5), "#fff")) + pivot(-41, -40, "glint", P.F(glint(4), "#fff"));
	return s;
}
function castle(P, state) {
	const lit = state !== "locked", done = state === "done", up = state === "locked"; let s = "";
	// curtain wall behind, then the two towers, then the keep
	s += P.S("M-54 0V-50h8v6h8v-6h8v6H30v-6h8v6h8v-6h8V0z", STONE_M, STONE_D, { off: 3 });
	s += at(-66, 1, towerArt(P, lit, RED)) + at(66, 1, towerArt(P, lit, RED));
	s += P.S(rr(-38, -80, 76, 82, 2), STONE, STONE_D, { off: 5, inside: P.L("M-38 -62h10M26 -66h12M-32 -40h7M27 -34h8M-36 -12h8M30 -10h8", P.i, STONE_D) + P.L("M-32 -70V-20", 3, "#fff", `opacity=".8"`) });
	s += at(0, -89, crown(P, lit));
	// sconces
	for (const x of [-29, 29]) s += at(x, -30, (lit ? at(0, -5, flame(P, 0.62)) : "") + P.S("M-5 -6H5L3 0H-3z", ROOF_D, null, { line: P.i }) + P.L("M0 0V5", P.o));
	// gate
	s += P.S("M-23 2V-33Q-23 -56 0 -56Q23 -56 23 -33V2z", STONE_D, null, { inside: P.L("M-23 -33h6M17 -33h6M-19 -47l5 4M19 -47l-5 4M0 -56v6M-23 -16h6M17 -16h6", P.i) });
	const G = "M-17 2V-32Q-17 -50 0 -50Q17 -50 17 -32V2z";
	if (up) { s += P.S(G, WOOD, WOOD_D, { off: 3, inside: P.L("M-8.500 -52V4M0 -52V4M8.500 -52V4", P.i, WOOD_D) + P.L("M-18 -34H18M-18 -10H18", P.o) }) + [[-12, -34], [12, -34], [-12, -10], [12, -10]].map(([x, y]) => P.F(ell(x, y, 1.500), GOLD_L)).join("") + P.L("M-24 -52L-13 -42M24 -52L13 -42", P.i, INK, `stroke-dasharray="2.5 2.5"`); }
	else {
		let inn = "";
		if (done) inn += P.F("M-20 -8H20V6H-20z", GOLD_L) + P.F("M-8 -8H8V6H-8z", RED) + P.F("M9 -52H20V-8H12z", GOLD_L, 0.7);
		else inn += pivot(0, -19, "eyes", P.F(ell(-5.500, 0, 3.400, 4.400), STONE) + P.F(ell(5.500, 0, 3.400, 4.400), STONE) + P.F(ell(-4.700, 0.600, 1.600, 2.300), INK) + P.F(ell(6.300, 0.600, 1.600, 2.300), INK));
		inn += `<g data-anim="port" transform="translate(0 ${done ? -37 : 0})">` + P.L("M-11 -52V1M-5.500 -52V1M0 -52V1M5.500 -52V1M11 -52V1M-18 -38H18M-18 -26H18M-18 -14H18", 2.2, done ? GOLD_D : GOLD) + "</g>";
		s += P.S(G, done ? GLOW : DARK, null, { inside: inn });
		// drawbridge down across the moat
		s += P.S("M-17 2H17L27 28H-27z", WOOD, WOOD_D, { off: 3, inside: P.L("M-30 9H30M-30 16H30M-30 23H30", P.i, WOOD_D) + (done ? P.F("M-8 0H8L12 30H-12z", RED) + P.L("M-8 0L-12 30M8 0L12 30", P.i) : "") });
		s += P.L("M-19 -40L-25 25M19 -40L25 25", P.i, INK, `stroke-dasharray="2.5 2.5"`);
	}
	return s;
}
/** Two-step royal dais. */
function platform(P, cx, cy, state) {
	const lit = state !== "locked", done = state === "done", disc = (y, rx, ry, h, top, side, ins = "") => P.S(`M${cx - rx} ${y}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z`, side, null, { inside: P.F(`M${cx + rx * 0.45} ${y - 4}h${rx}v${ry + h + 8}h${-rx * 0.8}z`, INK, 0.16) }) + P.S(ell(cx, y, rx, ry), top, null, { inside: ins });
	let s = shadow(cx + 3, cy + 15, 64, 23, 0.2) + disc(cy + 5, 60, 23, 7, lit ? GOLD : "#ecd9a0", lit ? ROOF : "#b7a6e6");
	for (const x of [-46, -24, 0, 24, 46]) s += P.F(ell(cx + x, cy + 5 + 23 * Math.sqrt(1 - (x / 60) ** 2) + 3.500, 1.700), GOLD_L);
	s += disc(cy, 49, 18.500, 6, lit ? "#fde58a" : KERB, lit ? GOLD_D : "#dcc487", "");
	const cr = lit ? GOLD : "#ecd9a0"; s += `<g transform="translate(${cx} ${cy + 1})">` + P.S("M-22 7V-5L-11 1L0 -9L11 1L22 -5V7z", cr, null, { line: P.i }) + P.S(rr(-25, 5, 50, 5, 2.500), cr, null, { line: P.i }) + [[-22, -7], [0, -11], [22, -7]].map(([x, y]) => P.S(ell(x, y, 3.400, 2.600), cr, null, { line: P.i })).join("") + P.F(ell(0, 0.500, 2.600, 2), lit ? PINK : KERB) + "</g>";
	return s + P.L(ell(cx, cy, 43, 15.500), P.i, lit ? GOLD_D : "#cdb67a") + P.L(`M${cx - 40} ${cy - 5}q9 -8 21 -10`, 2.4, "#fff", `opacity=".75"`);
}
const MOUND = "M8 230Q6 192 68 185Q150 175 232 185Q294 192 292 230Q292 268 236 280Q150 292 64 280Q8 268 8 230z";
function draw({ t = 0, state = "locked" } = {}) {
	const P = pen(1), done = state === "done", lit = state !== "locked"; let s = "";
	s += slab(P, MOUND, GRASS, GRASS_D, KERB, 9);
	s += P.L("M30 252q5 -5 10 0M250 262q5 -5 10 0M120 280q4 -4 8 0M262 208q4 -4 8 0", P.i, GRASS_D);
	s += P.S(ell(150, 216, 116, 33), WATER, null) + pivot(60, 226, "drift", P.L("M-8 0q4 -3 8 0t8 0", P.i * 1.4, WATER_L)) + pivot(232, 230, "drift", P.L("M-8 0q4 -3 8 0t8 0", P.i * 1.4, WATER_L)) + pivot(96, 240, "drift", P.L("M-6 0q3 -3 6 0t6 0", P.i * 1.4, WATER_L));
	s += P.S(ell(150, 210, 97, 23), GRASS_D, null) + P.S(ell(150, 206, 97, 23), GRASS, null);
	s += at(22, 232, banner({})) + at(288, 205, banner({ flip: true }));
	s += at(150, 204, castle(P, state));
	s += at(108, 232, torch({ lit })) + at(192, 232, torch({ lit }));
	if (done) s += pivot(248, 253, "pool", P.S(ell(0, 0, 25, 8.500), ROOF, null, { line: P.i }) + P.L(ell(0, 0, 19, 6), P.i, GOLD_L, `stroke-dasharray="4 3"`));
	s += platform(P, 150, 246, state);
	s += at(48, 272, topiary({})) + at(94, 284, hedge({ s: 0.8 }), 0.8);
	s += at(240, 285, stanchion({}));
	return `<g data-world="castle" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	const m = motion(root, gsap);
	m.fromTo("banner", { skewX: -5, scaleX: 1 }, { skewX: 6, scaleX: 0.9, duration: 1.5, yoyo: true, ease: "sine.inOut" }, 0.4); // signature: banners and pennants wave
	m.fromTo("flag", { rotation: -7, scaleX: 1 }, { rotation: 6, scaleX: 0.82, duration: 0.9, yoyo: true, ease: "sine.inOut" }, 0.3);
	m.fromTo("flame", { scaleY: 0.9, scaleX: 1.05, rotation: -3 }, { scaleY: 1.14, scaleX: 0.94, rotation: 3, duration: 0.32, yoyo: true, ease: "sine.inOut" }, 0.13);
	m.to("glint", { scale: 0.15, opacity: 0, duration: 0.9 }, 0.5);
	m.pop("eyes", { scaleY: 0.1 }, { dur: 0.1, wait: 2.8 });
	m.to("drift", { x: 7, duration: 2.4 }, 0.6);
	m.to("pool", { scale: 1.06, duration: 1.3 });
	return m.list;
}
export default { key: "castle", size: [300, 300], anchor: [150, 246], bossSpot: [248, 253], draw, animate,
	props: props({ banner, torch, topiary, hedge, turret, stanchion, shield, pavilion, well }) };
