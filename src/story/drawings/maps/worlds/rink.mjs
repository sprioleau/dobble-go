/* Donut Dash lair: a roller disco. The bandstand's arch is a giant donut (the boss symbol): the mirror ball hangs in its hole and the curtain behind it hides Dizzy.
   Thumbnails weighed: (a) donut lying flat as the rink itself: symbol unreadable under the player; (b) skate-shaped kiosk: no donut; (c) donut as the proscenium of a bandstand over a checker rink: chosen. */
import { skate as dizzySkate } from "../../cast/parts.mjs"; import { setLine } from "../../cast/ink.mjs";
import { INK, CREAM, CREAM_D, YELLOW, YELLOW_D, RED, BLUE, TEAL, n, circ, ell, rr, scallop, pen, at, anim, prop, shadow, sparkle, star, plat, padlock, eyes } from "./_art.mjs";
const PINK = "#ff9ccb", PINK_L = "#ffc4e0", PINK_D = "#e0609f", DEEP = "#a8336f", DOUGH = "#f8ae05", DOUGH_D = "#d98300", FROST = "#ffbcdd", FROST_D = "#f58cc0", LILAC = "#c6a5ff", LILAC_D = "#a380ee", PLUM = "#6a45c4", PLUM_D = "#4a2c98", NIGHT = "#2a1c66", BALL = "#eaf1ff", BALL_D = "#a9bff0";
const SPR = [BLUE, YELLOW, CREAM, TEAL, "#fff"];

/* ---------- parts ---------- */
function donut(c, cx, cy, R, r, { bulbs = 0, lit = true } = {}) {
	const w = R - r, ring = circ(cx, cy, R) + circ(cx, cy, r), fr = scallop(cx, cy, R - w * 0.24, w * 0.045, 11, 0.3) + circ(cx, cy, r + w * 0.2);
	let s = c.S(ring, DOUGH, DOUGH_D, { off: R * 0.07, rule: "evenodd" });
	let spr = ""; const N = Math.max(8, Math.round(R / 3.6)); for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2 + 0.5, q = r + w * (0.42 + 0.22 * ((j * 7) % 3 - 1)); spr += `<path d="M${n(-w * 0.1)} 0h${n(w * 0.2)}" transform="translate(${n(cx + Math.cos(a) * q)} ${n(cy + Math.sin(a) * q)}) rotate(${(j * 67) % 180})" stroke="${SPR[j % 5]}" stroke-width="${n(Math.max(1.8, w * 0.095))}" stroke-linecap="round" fill="none"/>`; }
	s += c.S(fr, FROST, FROST_D, { off: R * 0.06, rule: "evenodd", lw: c.i, inside: spr });
	s += c.H(`M${n(cx - R * 0.66)} ${n(cy - R * 0.36)}A${n(R * 0.76)} ${n(R * 0.76)} 0 0 1 ${n(cx - R * 0.3)} ${n(cy - R * 0.7)}`, Math.max(1.8, R * 0.05));
	for (let j = 0; j < bulbs; j++) { const a = j / bulbs * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * (R - w * 0.11), y = cy + Math.sin(a) * (R - w * 0.11); s += `<g data-anim="bulb">${c.S(circ(x, y, Math.max(1.8, w * 0.075)), lit ? (j % 2 ? "#fff" : YELLOW) : CREAM_D, null, { lw: c.i * 0.8 })}</g>`; }
	return s;
}
function ball(c, cx, cy, r, lit = true) {
	const tiles = [[-0.45, -0.3, "#fff"], [0.2, -0.55, lit ? PINK_L : "#fff"], [0.35, 0.1, lit ? YELLOW : BALL], [-0.2, 0.35, "#fff"], [-0.6, 0.1, lit ? LILAC : BALL]];
	let ins = ""; for (const [x, y, col] of tiles) ins += c.F(rr(cx + x * r - r * 0.14, cy + y * r - r * 0.12, r * 0.28, r * 0.24, r * 0.05), col, 0.95);
	ins += c.L(`M${cx - r} ${n(cy - r * 0.38)}q${r} ${n(r * 0.36)} ${r * 2} 0M${cx - r} ${n(cy + r * 0.3)}q${r} ${n(r * 0.36)} ${r * 2} 0M${cx} ${cy - r}v${r * 2}M${n(cx - r * 0.5)} ${cy - r}q${n(-r * 0.36)} ${r} 0 ${r * 2}M${n(cx + r * 0.5)} ${cy - r}q${n(r * 0.36)} ${r} 0 ${r * 2}`, c.i * 0.6, INK, 0.55);
	return c.S(circ(cx, cy, r), lit ? BALL : "#c3cbe2", lit ? BALL_D : "#98a3c6", { off: r * 0.26, inside: ins }) + c.H(`M${n(cx - r * 0.68)} ${n(cy - r * 0.2)}a${n(r * 0.7)} ${n(r * 0.7)} 0 0 1 ${n(r * 0.42)} ${n(-r * 0.5)}`, 1.8);
}
/** The skate Dizzy wears (v2/parts.mjs skate()), at this drawing's line. Kept in the old 55-unit box so every placement still fits. */
let skid = 0;
const skateB = (c) => { const z = 0.7; setLine(2.2 / (3.2 * c.k * z)); let g; try { g = dizzySkate(-9, 0, {}); } finally { setLine(1); } const p = `rs${++skid}_`; return `<g transform="scale(${z})">${g.replace(/id="c/g, `id="${p}c`).replace(/url\(#c/g, `url(#${p}c`)}</g>`; };
const speakerB = (c, { small = false } = {}) => {
	const h = small ? 40 : 62;
	let s = c.S(`M-22 0v${-h + 5}q0-5 5-5h34q5 0 5 5v${h - 5}z`, PLUM, PLUM_D, { off: 4 });
	s += anim("thump", 0, small ? -20 : -23, c.S(circ(0, small ? -20 : -23, small ? 13 : 15), LILAC, LILAC_D, { off: 3 }) + c.S(circ(0, small ? -20 : -23, small ? 7.5 : 9), INK, null, { lw: 0 }) + c.F(circ(small ? -2.5 : -3, small ? -22.5 : -26, 2.4), "#fff", 0.75));
	if (!small) s += c.S(circ(0, -49, 6), LILAC, LILAC_D, { off: 1.5 }) + c.F(circ(0, -49, 2.4), INK);
	return s + c.H(`M-17 ${-h + 9}v${small ? 10 : 16}`, 2, 0.5);
};
const coneB = (c) => c.S(`M-13 0q-2 0-1-3l1-2h26l1 2q1 3-1 3z`, RED, "#c9401a", { off: 1.5 }) + c.S(`M-8 -5l5 -29q3 -4 6 0l5 29z`, RED, "#c9401a", { off: 2.5, inside: c.F(`M-10 -18h20v6h-20zM-10 -30h20v4h-20z`, "#fff") });
const boomB = (c) => {
	let s = c.L(`M-14 -28q0 -11 14 -11t14 11`, c.o + 3.4) + c.L(`M-14 -28q0 -11 14 -11t14 11`, 3.4, LILAC);
	s += c.S(rr(-26, -29, 52, 29, 5), PINK, PINK_D, { off: 3 });
	s += c.S(circ(-14, -13, 8.5), CREAM, CREAM_D, { off: 2 }) + c.F(circ(-14, -13, 4.5), INK) + c.S(circ(14, -13, 8.5), CREAM, CREAM_D, { off: 2 }) + c.F(circ(14, -13, 4.5), INK);
	return s + c.S(rr(-5, -25, 10, 6, 1.5), YELLOW, null, { lw: c.i }) + c.L(`M-3 -9h6M-3 -5h6`, c.i);
};
const signB = (c, o = {}) => c.T(`M0 0v-30`, 3.4, LILAC) + c.S(`M-11 0q0 -5 11 -5t11 5z`, PLUM, PLUM_D, { off: 2 }) + donut(c, 0, -48, 20, 6.5, { bulbs: 0, lit: o.lit !== false }) ;
const railB = (c, { w = 56 } = {}) => { let s = ""; for (const x of [-w / 2 + 3, w / 2 - 3]) s += c.T(`M${x} 0v-22`, 3.6, CREAM) + c.S(circ(x, -24, 3.6), YELLOW, YELLOW_D, { off: 1 }); return s + c.T(`M${-w / 2 + 6} -19h${w - 12}`, 3.6, PINK) + c.T(`M${-w / 2 + 6} -9h${w - 12}`, 2.6, PINK_L); };
const benchB = (c) => c.T(`M-21 0v-13M21 0v-13`, 3.4, LILAC) + c.S(rr(-29, -18, 58, 8, 3.5), PINK, PINK_D, { off: 2.5 }) + c.H(`M-24 -15h16`, 1.8, 0.7) + c.S(`M-25 -18v-13q0-4 4-4h42q4 0 4 4v13`, "none", null, { lw: 0 }) + c.T(`M-23 -19v-13M23 -19v-13`, 2.6, LILAC) + c.S(rr(-28, -40, 56, 10, 4), PINK_L, PINK, { off: 2.5 });
const spotB = (c, { col = YELLOW, beam = true } = {}) => {
	let s = beam ? `<g data-anim="beam">${c.F(`M-5.5 -39L-25.4 -87.2L-47.6 -69.8z`, col, 0.4)}</g>` : "";
	s += c.T(`M0 -26l-10 26M0 -26l10 26M0 -26v24`, 2.4, CREAM);
	return s + at(0, -32, c.S(`M-9 -9l14 -4q5 1 5 7v4q0 6-5 7l-14 -4z`, PLUM, PLUM_D, { off: 2 }) + c.S(ell(-9, 0, 4, 9.5), col, null, { lw: c.i }), 1) .replace('scale(1 1)', 'rotate(52)');
};
const vinylB = (c) => c.S(`M-4 0l-10 -30l26 -8l10 30z`, LILAC, LILAC_D, { off: 3 }) + c.S(circ(-9, -15, 15), "#1c2452", null) + c.L(circ(-9, -15, 10.5), c.i * 0.7, "#fff", 0.35) + c.S(circ(-9, -15, 5.5), PINK, PINK_D, { off: 1.2, lw: c.i }) + c.F(circ(-9, -15, 1.4), INK) + c.H(`M-20 -19a12 12 0 0 1 6 -7.500`, 1.6, 0.6);
const sodaB = (c) => c.T(`M3 -30l5 -14`, 2, RED) + c.S(`M-9 -30h18l-3 28q0 2-2 2h-8q-2 0-2-2z`, "#fff", "#d3dcf5", { off: 2.5, inside: c.F(`M-12 -22h24v9h-24z`, PINK) }) + c.S(rr(-11, -34, 22, 5, 2), LILAC, null);

/* ---------- the lair ---------- */
/* v2 after review: the donut is a walk-through arch. Its bottom is cut away so it stands on two feet, and the doorway reaches the floor: double doors shut and dark before the fight, swung open on a lit dance floor after. The donut symbol is printed on the rink. */
const CX = 150, CY = 184, DX = 150, DY = 108, R = 66, G = 160;
const RING = `M109.400 160A66 66 0 1 1 190.600 160H177V106A27 27 0 1 0 123 106V160z`, DOOR = `M123 160V106A27 27 0 1 1 177 106V160z`;
/** One door leaf, hinge at 0,0 on the floor, 27 wide and 81 tall with a quarter-round top. The same leaf in every state: only its transform changes. */
const leaf = (c, tr, lit) => `<g transform="${tr}">${c.S(`M0 0V-54A27 27 0 0 1 27 -81V0z`, PLUM, PLUM_D, { off: 3, inside: c.F(`M-2 -9h32v10h-32z`, LILAC_D) }) + c.L(`M0 -9h27`, c.i) + c.L(rr(5, -31, 17, 17, 3), c.i, PLUM_D) + c.S(circ(15.500, -52, 6), lit ? "#fff1a8" : "#8ea4ee", lit ? YELLOW : "#6f86d8", { off: 2, lw: c.i }) + c.L(`M15.500 -58v12M9.500 -52h12`, c.i * 0.8, INK, 0.6) + c.T(`M8 -37h17`, 2.2, CREAM) + c.S(rr(-1.500, -22, 5, 7, 1.500), YELLOW, null, { lw: c.i }) + c.S(rr(-1.500, -62, 5, 7, 1.500), YELLOW, null, { lw: c.i })}</g>`;
const FROSTING = `M102.800 140A57 57 0 1 1 197.200 140q-3.600 9 -7.200 0q-3.600 10 -7.200 0q-3.600 8 -7.200 0A41 41 0 1 0 124.400 140q-3.600 8 -7.200 0q-3.600 10 -7.200 0q-3.600 9 -7.200 0z`;
function draw({ t = 0, state = "locked", k = 1 } = {}) {
	const c = pen(k), done = state === "done", cur = state === "current", lit = done || cur;
	let s = shadow(48, 162, 34, 7) + shadow(254, 162, 42, 7) + shadow(150, 162, 50, 7);
	// speakers, back left
	s += at(48, 160, speakerB(pen(k * 1.2)), 1.2) + at(48, 87, speakerB(pen(k * 0.95), { small: true }), 0.95);
	// skate counter, back right
	{
		const x = 256;
		s += c.S(rr(x - 34, 92, 68, 68, 3), NIGHT, null) + c.T(`M${x - 30} 112h60`, 2.4, LILAC);
		s += at(x - 13, 111, skateB(pen(k * 0.36)), 0.36) + at(x + 14, 111, skateB(pen(k * 0.36)), 0.36, true);
		s += c.S(rr(x - 37, 124, 74, 36, 4), PINK, PINK_D, { off: 4, inside: c.F(`M${x - 40} 130h80v7h-80z`, CREAM) + c.F(star(x, 148, 6), YELLOW) }) + c.L(`M${x - 37} 130h74M${x - 37} 137h74`, c.i);
		s += c.S(rr(x - 40, 120, 80, 7, 3), CREAM, CREAM_D, { off: 2 });
		let aw = `M${x - 42} 96v-12q0-8 8-8h68q8 0 8 8v12`; for (let j = 0; j < 6; j++) aw += `q-7 9-14 0`; aw += "z";
		let st = ""; for (let j = 0; j < 6; j += 2) st += c.F(`M${x + 42 - (j + 1) * 14} 70h14v40h-14z`, CREAM);
		s += c.S(aw, PINK, PINK_D, { off: 3, inside: st });
	}
	// through the doorway: dark until the doors open on the lit dance floor
	let ins = "";
	if (done) {
		let rays = ""; for (let j = 0; j < 12; j += 2) { const a = j / 12 * Math.PI * 2, b = (j + 1) / 12 * Math.PI * 2; rays += `M${DX} 104L${n(DX + Math.cos(a) * 70)} ${n(104 + Math.sin(a) * 70)}L${n(DX + Math.cos(b) * 70)} ${n(104 + Math.sin(b) * 70)}z`; }
		ins += c.F(`M100 60h100v110h-100z`, "#fff1a8") + anim("rays", DX, 104, c.F(rays, YELLOW), `rotate(${n(t * 12 % 360)})`);
		let fl = ""; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if ((i + j) & 1) fl += `M${122 + i * 8} ${139 + j * 7}h8v7h-8z`;
		ins += c.F(`M120 139h60v24h-60z`, "#fff") + c.F(fl, PINK) + c.L(`M120 139h60`, c.i);
	} else if (cur) ins += eyes(150, 136, 2.7, 3.3);
	s += c.S(DOOR, NIGHT, null, { lw: 0, inside: ins });
	if (done) {
		const by = 103, br = 10;
		s += anim("glow", DX, by, c.F(circ(DX, by, br + 6), "#fff", 0.6));
		s += anim("ball", DX, 79, c.L(`M${DX} 79v${by - br - 79}`, c.i) + ball(c, DX, by, br, true), `rotate(${n(Math.sin(t * 1.6) * 3)})`);
		s += [[-15, -6, 4], [14, 5, 3], [10, -15, 2.6]].map(([x, y, r], j) => anim("glint", DX + x, by + y, sparkle(DX + x, by + y, r), "", `data-i="${j}"`)).join("");
	}
	// the donut arch: dough, frosting, sprinkles, marquee bulbs
	let spr = ""; for (let j = 0; j < 17; j++) { const a = Math.PI * (0.9 + j / 16 * 1.2), q = 49 + ((j * 7) % 3 - 1) * 4.5; spr += `<path d="M-3.400 0h6.800" transform="translate(${n(DX + Math.cos(a) * q)} ${n(DY + Math.sin(a) * q)}) rotate(${(j * 67) % 180})" stroke="${SPR[j % 5]}" stroke-width="3.200" stroke-linecap="round" fill="none"/>`; }
	s += c.S(RING, DOUGH, DOUGH_D, { off: 4.5 }) + c.S(FROSTING, FROST, FROST_D, { off: 4, lw: c.i, inside: spr }) + c.H(`M${DX - 44} ${DY - 22}A50 50 0 0 1 ${DX - 20} ${DY - 45}`, 3);
	for (let j = 0; j < 19; j++) { const a = Math.PI * (0.76 + j / 18 * 1.48), x = DX + Math.cos(a) * 61.500, y = DY + Math.sin(a) * 61.500; s += `<g data-anim="bulb">${c.S(circ(x, y, 2.5), lit ? (j % 2 ? "#fff" : YELLOW) : "#b9a5c9", null, { lw: c.i * 0.8 })}</g>`; }
	s += c.L(`M107 160h21M172 160h21`, c.o);
	// the double doors: shut, ajar, or swung out towards us (hinges on the jambs, the free edges come forward and down)
	const tr = done ? " matrix(-0.62 0.15 0 1.04 0 0)" : cur ? " scale(.8 1)" : "";
	s += leaf(c, `translate(123 160)${tr}`, lit) + leaf(c, `translate(177 160) scale(-1 1)${tr}`, lit);
	if (done) s += c.S(`M131 161h38l5 9h-48z`, "#ff6fae", PINK_D, { off: 2, lw: c.i });
	else if (state === "locked") {
		s += padlock(c, 150, 137, 1.3);
		s += c.T(`M112 171v-17M188 171v-17`, 2.6, YELLOW) + c.S(circ(112, 153, 3), YELLOW, YELLOW_D, { off: 1, lw: c.i }) + c.S(circ(188, 153, 3), YELLOW, YELLOW_D, { off: 1, lw: c.i }) + c.T(`M112 157q38 15 76 0`, 2.8, RED);
	}
	// rail round the back of the rink, open towards the arch
	for (const [a0, a1] of [[188, 224], [316, 352]]) {
		const P = (a, up = 0) => [CX + Math.cos(a * Math.PI / 180) * 68, CY + Math.sin(a * Math.PI / 180) * 30 - up];
		let top = "", low = ""; for (let a = a0; a <= a1; a += 5) { const p = P(a, 15), q = P(a, 8); top += `${top ? "L" : "M"}${n(p[0])} ${n(p[1])}`; low += `${low ? "L" : "M"}${n(q[0])} ${n(q[1])}`; }
		s += c.T(low, 2, PINK_L);
		for (const a of [a0, (a0 + a1) / 2, a1]) { const p = P(a); s += c.T(`M${n(p[0])} ${n(p[1])}v-15`, 3, CREAM); }
		s += c.T(top, 3.2, PINK);
		for (const a of [a0, a1]) { const p = P(a, 17); s += c.S(circ(p[0], p[1], 3.4), YELLOW, YELLOW_D, { off: 1, lw: c.i }); }
	}
	// the rink: a round checker floor with a thick pink kerb, the donut printed on it
	let fl = `<g transform="translate(${CX} ${CY}) scale(1 .44) rotate(45)">`; for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) if ((i + j) & 1) fl += `<rect x="${i * 15}" y="${j * 15}" width="15" height="15" fill="${PINK_L}"/>`; fl += "</g>";
	let ps = ""; for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + 0.4; ps += `<path d="M-2.600 0h5.200" transform="translate(${n(CX + Math.cos(a) * 20)} ${n(CY - 1 + Math.sin(a) * 8.6)}) rotate(${(j * 67) % 180})" stroke="${SPR[j % 5]}" stroke-width="2.400" stroke-linecap="round" fill="none"/>`; }
	fl += c.S(ell(CX, CY, 34, 14.5) + ell(CX, CY - 1, 9, 3.6), DOUGH, DOUGH_D, { off: 2.5, lw: c.i, rule: "evenodd" }) + c.S(scallop(CX, CY - 1, 27, 0.9, 12, 0.2, 0.42) + ell(CX, CY - 1, 12.500, 5.2), FROST, FROST_D, { off: 2, lw: c.i, rule: "evenodd" }) + ps;
	if (done) fl += [[-40, -2, YELLOW], [40, -6, "#fff"], [42, 6, LILAC], [-4, 17, "#fff"], [-42, 8, LILAC], [6, -18, YELLOW]].map(([x, y, col], j) => `<g data-anim="dot" data-i="${j}"><ellipse cx="${CX + x}" cy="${CY + y}" rx="5" ry="2.300" fill="${col}" opacity=".85"/></g>`).join("");
	s += shadow(CX, CY + 16, 64, 26, 0.14);
	s += plat(c, CX, CY, 58, 25, 11, { top: "#fff7fb", rim: PINK, side: PINK_D, sideD: DEEP, rimW: 6.5, inner: fl, sideIn: c.L(`M${CX - 58} ${CY + 5.500}a58 25 0 0 0 116 0`, 2.4, PINK_L) });
	// front: skates left on the floor, a cone, and the winner's spot where the boss will stand
	s += shadow(40, 219, 24, 5) + at(30, 219, skateB(pen(k * 0.56)), 0.56) + at(54, 222, skateB(pen(k * 0.56)), 0.56, true) + shadow(84, 232, 11, 3) + at(84, 232, coneB(pen(k * 0.72)), 0.72);
	s += at(20, 190, boomB(pen(k * 0.55)), 0.55);
	s += c.S(`M224 216v5a25 10 0 0 0 50 0v-5z`, done ? YELLOW_D : LILAC_D, null) + c.S(ell(249, 216, 25, 10), done ? YELLOW : LILAC, null, { inside: c.F(ell(249, 216, 19, 7), done ? "#fff3a6" : "#dccbff") }) + (done ? "" : c.F(star(249, 216, 7).replace(/([\d.-]+) ([\d.-]+)/g, (m, x, y) => `${x} ${n(216 + (y - 216) * 0.45)}`), "#fff", 0.9));
	if (done) s += [[70, 46, 5], [236, 44, 4], [100, 24, 3.5], [208, 22, 3]].map(([x, y, r], j) => anim("twinkle", x, y, sparkle(x, y, r), "", `data-i="${j}"`)).join("");
	return `<g class="lair lair-rink" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
	const q = (name) => Array.from(root.querySelectorAll(`[data-anim="${name}"]`)), tl = gsap.timeline(), O = { svgOrigin: "0 0" };
	// signature: the mirror ball swings a little, its glints pop in turn and the light rays behind it turn
	if (q("ball").length) tl.fromTo(q("ball"), { rotation: -3, ...O }, { rotation: 3, duration: 1.9, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("glint").length) tl.fromTo(q("glint"), { scale: 0.2, opacity: 0, ...O }, { scale: 1, opacity: 1, duration: 0.5, ease: "sine.inOut", repeat: -1, yoyo: true, repeatDelay: 0.7, stagger: 0.45 }, 0);
	if (q("rays").length) tl.to(q("rays"), { rotation: "+=360", duration: 28, ease: "none", repeat: -1, ...O }, 0);
	if (q("glow").length) tl.fromTo(q("glow"), { scale: 0.85, opacity: 0.35, ...O }, { scale: 1.15, opacity: 0.8, duration: 1.2, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	// ambient: marquee bulbs chase, speaker cones thump, light spots on the floor, eyes blink behind the curtain
	if (q("bulb").length) tl.to(q("bulb"), { opacity: 0.35, duration: 0.45, ease: "steps(1)", repeat: -1, yoyo: true, stagger: { each: 0.45, repeat: -1, yoyo: true, from: "start", amount: 0.9 } }, 0);
	if (q("thump").length) tl.to(q("thump"), { scale: 1.07, duration: 0.28, ease: "power2.out", repeat: -1, yoyo: true, repeatDelay: 0.1, ...O }, 0);
	if (q("dot").length) tl.to(q("dot"), { opacity: 0.15, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.3 }, 0);
	if (q("twinkle").length) tl.fromTo(q("twinkle"), { scale: 0.3, opacity: 0.2, ...O }, { scale: 1, opacity: 1, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.5 }, 0);
	if (q("blink").length) tl.to(q("blink"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 2.6, ...O }, 1);
	if (q("beam").length) tl.to(q("beam"), { opacity: 0.4, duration: 1.1, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	return tl;
}
export default {
	key: "rink", size: [300, 244], anchor: [CX, CY], spots: { boss: [249, 215], door: [DX, G] }, draw, animate,
	props: { skate: prop(skateB, 0.6), speaker: prop(speakerB, 0.7), cone: prop(coneB, 0.75), boombox: prop(boomB, 0.62), donutSign: prop(signB, 0.72), rail: prop(railB, 0.8), bench: prop(benchB, 0.7), spotlight: prop(spotB, 0.7), vinyl: prop(vinylB, 0.75), soda: prop(sodaB, 0.7),
		discoBall: prop((c, o) => c.T(`M0 0v-26`, 3, CREAM) + c.S(`M-12 0q0 -5 12 -5t12 5z`, PLUM, PLUM_D, { off: 2 }) + ball(c, 0, -40, 15, o.lit !== false), 0.7) },
};
