/* Burger heights lair: a retro diner built as a tall stacked burger (the boss symbol): seeded bun roof, two patties, cheese, tomato and lettuce, bun at the bottom.
   A cream porch with a tomato canopy holds the double doors, which reach the ground. Sign on a pole, fries fence, giant soda with a straw, ketchup and mustard bottles, and a bun for a stage. */
import { INK, CREAM, CREAM_D, n, circ, ell, rr, pen, at, anim, prop, shadow, sparkle, star, plat, padlock, eyes } from "./_art.mjs";
const TOM = "#e8412f", TOM_D = "#b3261f", TOM_L = "#ff8a73", MUS = "#ffc72e", MUS_D = "#e09a0c", BUN = "#eea044", BUN_D = "#c8752a", BUN_L = "#ffc981", PAT = "#8b4a2b", PAT_D = "#5f2d1a", LET = "#7cc552", LET_D = "#4b9a3c", SEED = "#fff3d3", NIGHT = "#401722", STEEL = "#c9d3de", STEEL_D = "#8d9bb0";

/* ---------- parts ---------- */
/** A wavy layer between xa and xb: flat top at y, h deep, N drips of depth amp. */
const wavy = (xa, xb, y, h, N, amp) => { const w = (xb - xa) / N; let d = `M${n(xa + 3)} ${y}H${n(xb - 3)}q4 0 3 5V${y + h}`; for (let j = 0; j < N; j++) d += `q${n(-w / 2)} ${amp} ${n(-w)} 0`; return d + `V${y + 5}q-1 -5 3 -5z`; };
const cheese = (cx, hw, y, tips) => { let d = `M${cx - hw} ${y}H${cx + hw}l-2 5`; for (const [x, w, h] of tips) d += `L${cx + x + w} ${y + 5}L${cx + x} ${y + 5 + h}L${cx + x - w} ${y + 5}`; return d + `L${cx - hw + 2} ${y + 5}z`; };
const seeds = (c, list) => list.map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${c.S(ell(0, 0, 2.2, 3.4), SEED, null, { lw: c.i * 0.7 })}</g>`).join("");
/** The symbol, front on, standing on 0,0 : 56 wide, 42 tall. */
const burgerB = (c) => c.S(`M-25 -11h50v3q0 8 -8 8h-34q-8 0 -8 -8z`, BUN, BUN_D, { off: 2.5 }) + c.S(rr(-28, -18, 56, 8, 4), PAT, PAT_D, { off: 2 }) + c.S(rr(-28, -23, 56, 6, 3), TOM, null, { lw: c.i }) + c.S(wavy(-26, 26, -28, 5, 5, 5), LET, null) + c.S(`M-27 -26q0 -17 19 -17h16q19 0 19 17q0 1 -2 1h-50q-2 0 -2 -1z`, BUN, BUN_D, { off: 3 }) + c.H(`M-20 -31q2 -7 10 -8`, 2.2) + c.F(ell(-2, -36, 1.6, 2.2) + ell(8, -33, 1.6, 2.2) + ell(14, -37, 1.6, 2.2), SEED);
const bottleB = (c, { mustard = false } = {}) => { const a = mustard ? MUS : TOM, b = mustard ? MUS_D : TOM_D; return c.S(`M-3 -44l2 -13h2l2 13z`, a, b, { off: 1 }) + c.S(rr(-8, -46, 16, 7, 2), a, b, { off: 1.5 }) + c.S(`M-10 -39h20q3 3 3 9v26q0 4 -4 4h-18q-4 0 -4 -4v-26q0 -6 3 -9z`, a, b, { off: 3.5 }) + c.S(rr(-13, -25, 26, 14, 0.5), CREAM, null, { lw: c.i, inside: mustard ? c.F(star(0, -17.500, 5), MUS_D) : c.F(circ(0, -18, 4.200), TOM) }) + c.H(`M-8 -34v5`, 2.2); };
const friesB = (c, { w = 52, tall = 0 } = {}) => { let s = ""; const m = Math.round(w / 8.6), st = w / m; for (let j = 0; j < m; j++) { const h = 24 + [5, 0, 8, 2, 6, 1, 7][j % 7] + tall; s += c.S(rr(-w / 2 + j * st + st * 0.12, -h, st * 0.76, h, 1.2), MUS, MUS_D, { off: 2 }); } return s + c.S(rr(-w / 2 - 3, -17, w + 6, 7, 2.5), TOM, TOM_D, { off: 2 }); };
const fryBoxB = (c) => { let s = ""; for (const [x, h, r] of [[-13, 40, -9], [-6, 47, -4], [1, 43, 2], [8, 48, 5], [14, 39, 10]]) s += `<g transform="rotate(${r})">${c.S(`M${x - 3.500} -8v${-h + 8}h7v${h - 8}z`, MUS, MUS_D, { off: 1.6 })}</g>`; return s + c.S(`M-19 -28q19 11 38 0l-5 26q0 2 -2 2h-24q-2 0 -2 -2z`, TOM, TOM_D, { off: 3, inside: c.F(circ(0, -11, 5.500), CREAM) }); };
const sodaB = (c) => c.T(`M4 -68l5 -26l12 -5`, 5, CREAM) + c.L(`M5 -73l1.500 -7M7.500 -85.500l1.300 -6.500M14 -96l4 -1.700`, 5, TOM) + c.S(`M-23 -62h46l-6 59q0 3 -4 3h-26q-4 0 -4 -3z`, TOM, TOM_D, { off: 4.500, inside: c.F(`M-24 -43h48v20h-48z`, CREAM) + c.F(star(0, -33, 8), MUS) + c.L(`M-24 -43h48M-24 -23h48`, c.i) }) + c.S(rr(-27, -69, 54, 9, 4), CREAM, CREAM_D, { off: 2.5 }) + c.H(`M-16 -55l0.800 7`, 2.4);
const signB = (c, { lit = true } = {}) => {
	let s = c.T(`M-9 -4v-60M9 -4v-60`, 3.6, STEEL) + c.S(rr(-17, -6, 34, 6, 2), STEEL, STEEL_D, { off: 1.5 });
	s += c.S(rr(-29, -106, 58, 54, 13), TOM, TOM_D, { off: 3.5 }) + c.S(rr(-23, -100, 46, 42, 8), lit ? "#fff6d8" : "#e3d6c0", null, { lw: c.i }) + at(0, -65, burgerB(pen(c.k * 0.68)), 0.68);
	for (const [x, y] of [[-15, -103], [0, -103], [15, -103], [-15, -55], [0, -55], [15, -55], [-26, -88], [-26, -70], [26, -88], [26, -70]]) s += `<g data-anim="bulb">${c.F(circ(x, y, 1.9), lit ? "#ffe58a" : "#8f2a28")}</g>`;
	return s + c.S(star(0, -112, 12), lit ? MUS : "#d5b97a", lit ? MUS_D : "#a98d52", { off: 2 });
};
const stoolB = (c) => c.T(`M0 -4v-18`, 4, STEEL) + c.S(`M-11 0q0 -5 11 -5t11 5z`, STEEL, STEEL_D, { off: 1.5 }) + c.S(rr(-14, -30, 28, 9, 4), TOM, TOM_D, { off: 2.5 }) + c.L(`M-13 -24h26`, 1.8, CREAM);
const shakeB = (c) => c.T(`M5 -40l5 -18`, 3, TOM) + c.S(`M-13 -36q0 -11 13 -13q13 2 13 13z`, "#fff", CREAM_D, { off: 2 }) + c.S(circ(-2, -51, 4), TOM, null) + c.S(`M-14 -36h28l-7 29h-14z`, "#ffb7a6", "#ef8b78", { off: 3 }) + c.S(`M-10 0q0 -7 10 -7t10 7z`, STEEL, STEEL_D, { off: 1.5 }) + c.H(`M-8 -31l2 11`, 2);
const tomatoB = (c) => c.S(`M0 -25q17 -4 17 11q0 14 -17 14t-17 -14q0 -15 17 -11z`, TOM, TOM_D, { off: 3 }) + c.S(`M0 -23l-9 -3l6 -1l2 -6l4 5l7 0l-5 4z`, LET, LET_D, { off: 1, lw: c.i }) + c.H(`M-11 -14q0 -5 4 -6`, 2.2);
const pickleB = (c) => c.S(ell(0, -13, 13, 13), LET, LET_D, { off: 2.5 }) + c.S(ell(-0.5, -13.500, 9, 9), "#c4e69a", null, { lw: c.i }) + c.F(ell(-4, -16, 1.4, 2.2) + ell(4, -15, 1.4, 2.2) + ell(0, -9, 1.4, 2.2), LET_D);

/* ---------- the lair ---------- */
const CX = 150, CY = 188, BX = 150, G = 160, DT = 110;
/** One door leaf, hinge at 0,0 on the floor, 25 wide. The same leaf in every state: only its transform changes. */
const leaf = (c, tr, lit) => `<g transform="${tr}">${c.S(`M0 0v${DT - G}h25v${G - DT}z`, TOM, TOM_D, { off: 3, inside: c.F(`M-1 -10h27v11h-27z`, STEEL) }) + c.L(`M0 -10h25`, c.i) + c.S(rr(5, -43, 15, 20, 7), lit ? "#fff6c4" : "#a9b8cc", lit ? MUS : "#8293ad", { off: 2, lw: c.i })}</g>`;
function draw({ t = 0, state = "locked", k = 1 } = {}) {
	const c = pen(k), done = state === "done", cur = state === "current" || state === "open", lit = done || cur;
	let s = shadow(150, 161, 84, 8) + shadow(34, 161, 24, 5) + shadow(263, 161, 26, 5);
	// fries fence behind, both sides
	s += at(74, 159, friesB(c, { w: 38, tall: 9 })) + at(226, 159, friesB(c, { w: 38, tall: 9 }));
	// toothpick and olive on the roof
	s += c.T(`M150 34V14`, 2.4, "#f0d9a8") + c.S(ell(150, 14, 8, 9), LET, LET_D, { off: 2 }) + c.S(circ(148, 11.500, 2.6), TOM, null, { lw: c.i });
	// the stack, bottom to top
	s += c.S(`M84 138H216V148q0 12 -13 12H97q-13 0 -13 -12z`, BUN, BUN_D, { off: 5 });
	s += c.S(rr(79, 123, 142, 17, 8), PAT, PAT_D, { off: 4 }) + c.H(`M88 128h14`, 2.4, 0.4);
	s += c.S(cheese(150, 65, 117, [[52, 15, 13], [-50, 16, 12]]), MUS, MUS_D, { off: 1.5 });
	s += c.S(rr(82, 107, 136, 11, 5), TOM, TOM_D, { off: 3 });
	s += c.S(wavy(77, 223, 97, 8, 9, 9), LET, LET_D, { off: 2.5 });
	s += c.S(rr(80, 82, 140, 16, 8), PAT, PAT_D, { off: 4 }) + c.H(`M89 87h14`, 2.4, 0.4);
	s += c.S(cheese(150, 65, 76, [[44, 15, 12], [-2, 16, 13], [-48, 14, 11]]), MUS, MUS_D, { off: 1.5 });
	s += c.S(`M82 74q-1 -46 48 -47h40q49 1 48 47q0 4 -4 4H86q-4 0 -4 -4z`, BUN, BUN_D, { off: 7 }) + c.H(`M94 60q3 -19 24 -23`, 4);
	s += seeds(c, [[121, 51, 30], [142, 40, -20], [165, 44, 40], [186, 47, 60], [150, 58, 80], [200, 63, 20], [175, 63, -30], [107, 65, -10]]);
	// the porch: cream front, tomato canopy, double doors to the ground
	s += c.S(`M114 ${G}V106q0 -7 7 -7h58q7 0 7 7V${G}z`, CREAM, CREAM_D, { off: 3 });
	let room = "";
	if (done) { let fl = ""; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) & 1) fl += `M${121 + i * 6.5} ${149 + j * 6}h6.500v6h-6.500z`; room = `<g data-anim="glowin">${c.F(circ(BX, 128, 20), "#fffbe0")}</g>` + c.F(`M120 149h60v12h-60z`, "#fff") + c.F(fl, TOM) + c.L(`M120 149h60`, c.i) + at(BX, 157, stoolB(pen(k * 0.85)), 0.85); }
	else if (cur) room = eyes(BX, 133, 2.6, 3.3);
	s += c.S(`M125 ${G}V${DT}H175V${G}z`, done ? "#ffdf70" : NIGHT, null, { inside: room });
	const tr = done ? " matrix(-0.66 0.13 0 1.03 0 0)" : cur ? " scale(.74 1)" : "";
	s += leaf(c, `translate(125 ${G})${tr}`, lit) + leaf(c, `translate(175 ${G}) scale(-1 1)${tr}`, lit);
	if (state === "locked") s += c.S(rr(119, 134, 62, 7, 2), STEEL, STEEL_D, { off: 2 }) + padlock(c, BX, 140, 1.35);
	s += c.S(rr(106, 97, 88, 13, 6), TOM, TOM_D, { off: 3 });
	for (let j = 0; j < 7; j++) s += `<g data-anim="bulb">${c.S(circ(114 + j * 12, 103.500, 2.7), lit ? "#fff0a0" : "#c9a5a0", null, { lw: c.i * 0.8 })}</g>`;
	// sign, left; giant soda, right
	s += at(34, G, signB(c, { lit })) + at(263, G, sodaB(c));
	// bottles, front left
	s += shadow(29, 222, 17, 4) + shadow(61, 228, 17, 4) + at(29, 222, bottleB(pen(k * 0.95)), 0.95) + at(61, 228, bottleB(pen(k * 0.95), { mustard: true }), 0.95);
	// the stage: a seeded bun with the burger on it
	let sd = ""; for (let j = 0; j < 14; j++) { const a = (j + 0.5) / 14 * Math.PI * 2; sd += ell(CX + Math.cos(a) * 52.500, CY - 0.3 + Math.sin(a) * 21.500, 2.3, 1.3); }
	s += shadow(CX, CY + 18, 64, 26, 0.16);
	s += plat(c, CX, CY, 58, 25, 13, { top: "#fff3d6", rim: BUN, side: BUN, sideD: BUN_D, rimW: 11, inner: at(CX, CY + 13, `<g transform="scale(1 .66)">${burgerB(pen(k * 1.02))}</g>`, 1.02), sideIn: c.L(`M${CX - 58} ${CY + 4}a58 25 0 0 0 116 0`, 5.500, LET) + c.L(`M${CX - 58} ${CY + 6.500}a58 25 0 0 0 116 0`, 4, PAT) }) + c.F(sd, SEED);
	if (done) s += [[88, 28, 4], [226, 40, 4], [206, 18, 3]].map(([x, y, r], j) => anim("twinkle", x, y, sparkle(x, y, r), "", `data-i="${j}"`)).join("");
	return `<g class="lair lair-burger" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
	const q = (name) => Array.from(root.querySelectorAll(`[data-anim="${name}"]`)), tl = gsap.timeline(), O = { svgOrigin: "0 0" };
	// signature: the bulbs on the sign and the canopy chase
	if (q("bulb").length && root.querySelector('[data-state="locked"]') === null) tl.to(q("bulb"), { opacity: 0.35, duration: 0.45, ease: "steps(1)", stagger: { each: 0.12, repeat: -1, yoyo: true } }, 0);
	// ambient: warm light in the doorway, twinkles, eyes blink
	if (q("glowin").length) tl.fromTo(q("glowin"), { opacity: 0.4 }, { opacity: 1, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("twinkle").length) tl.fromTo(q("twinkle"), { scale: 0.3, opacity: 0.2, ...O }, { scale: 1, opacity: 1, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.5 }, 0);
	if (q("blink").length) tl.to(q("blink"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 2.7, ...O }, 1);
	return tl;
}
export default {
	key: "burger", size: [300, 244], anchor: [CX, CY], spots: { boss: [249, 218], door: [BX, G] }, draw, animate,
	props: { burger: prop(burgerB, 0.8), ketchup: prop((c) => bottleB(c), 0.8), mustard: prop((c) => bottleB(c, { mustard: true }), 0.8), friesFence: prop(friesB, 0.9), fryBox: prop(fryBoxB, 0.8), soda: prop(sodaB, 0.6), dinerSign: prop(signB, 0.55), stool: prop(stoolB, 0.85), milkshake: prop(shakeB, 0.8), tomato: prop(tomatoB, 0.8), pickle: prop(pickleB, 0.8) },
};
