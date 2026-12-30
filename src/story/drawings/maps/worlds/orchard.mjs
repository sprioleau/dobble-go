/* Cherry Pair lair: an orchard barn. The two round windows in the gable are the cherries (the boss symbol): their stems run up the gable to a leaf at the ridge, and a matching pair hangs from the old tree over the clearing.
   Thumbnails weighed: (a) a market stall under a cherry sign: a sticker on a board; (b) two trees bent into an arch: reads as a gate, the pair is lost; (c) a barn whose loft windows ARE the pair, doors barred until the fight, with the picking tree, ladder, cart and hive round a basket-rimmed clearing: chosen. */
import { INK, CREAM, CREAM_D, YELLOW, YELLOW_D, RED, RED_D, BLUE, TEAL, WOOD, WOOD_D, n, circ, ell, rr, pen, at, anim, prop, shadow, sparkle, plat, padlock, eyes } from "./_art.mjs";
const GR = "#7fcf62", GR_L = "#a6e07f", GR_D = "#3fa35a", LEAF_D = "#1f7d52", PALE = "#dcf4c9", ROOF = "#017a71", ROOF_D = "#0a5a5c", BARN = "#f16932", BARN_D = "#c9401a", CH = "#f0483e", CH_D = "#bf2a2e", WICK = "#e9b25c", WICK_D = "#b5701f", BARK = "#a8631f", BARK_D = "#7a4310", HAY = "#f9d744", NIGHT = "#3a1830";

/* ---------- parts ---------- */
const cherry = (c, x, y, r) => c.S(circ(x, y, r), CH, CH_D, { off: r * 0.24 }) + c.H(`M${n(x - r * 0.62)} ${n(y - r * 0.12)}a${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(r * 0.36)} ${n(-r * 0.5)}`, Math.max(1.4, r * 0.2));
/** A pair on its stems, hanging from 0,0. */
const pairB = (c, { r = 8, len = 22 } = {}) => c.T(`M0 0q-8 ${n(len * 0.5)} ${n(-r)} ${len}M0 0q7 ${n(len * 0.5)} ${n(r * 1.05)} ${n(len + 3)}`, 1.8, GR_D) + c.S(`M0 0q8 -8 17 -4q-7 9 -17 4z`, GR, GR_D, { off: 1.5, lw: c.i }) + cherry(c, -r, len + r * 0.7, r) + cherry(c, r * 1.05, len + 3 + r * 0.7, r);
const CROWN = `M-8 -30c-18 4 -34 -8 -30 -24c-10 -12 0 -30 14 -30c2 -14 22 -22 34 -12c14 -6 30 6 26 20c12 8 10 28 -6 32c-4 12 -22 16 -30 8c-2 4 -6 6 -8 6z`;
const treeB = (c, { fruit = true } = {}) => {
	let s = c.S(`M-7 0q3 -18 -1 -36h15q-3 18 0 36z`, BARK, BARK_D, { off: 3 }) + c.S(CROWN, GR_D, LEAF_D, { off: 6 }) + c.H(`M-28 -66q2 -11 13 -15`, 3, 0.55, GR_L) + c.L(`M-6 -52q8 5 16 0M8 -74q6 3 11 0`, c.i, LEAF_D);
	if (fruit) for (const [x, y] of [[-20, -48], [0, -66], [22, -50], [20, -74], [-4, -38]]) s += c.L(`M${x} ${y - 5}q2 -4 5 -5`, c.i, LEAF_D) + c.S(circ(x - 2.6, y, 3.6), CH, null, { lw: c.i * 0.85 }) + c.S(circ(x + 3.200, y + 1, 3.6), CH, null, { lw: c.i * 0.85 });
	return s;
};
const ladderB = (c, { h = 64 } = {}) => { let s = ""; for (let y = -10; y > -h + 4; y -= 11) { const u = -y / h; s += c.T(`M${n(-9 + u * 9)} ${y}h${n(12 - u * 1)}`, 2, WICK); } return s + c.T(`M-10 0l10 ${-h}`, 2.6, WOOD) + c.T(`M5 0l8 ${-h}`, 2.6, WOOD); };
const basketB = (c, { full = true } = {}) => c.T(`M-17 -19q17 -32 34 0`, 2.6, BARK) + (full ? [[-9, -22], [0, -26], [9, -22], [-3, -19], [6, -18]].map(([x, y]) => c.S(circ(x, y, 5.5), CH, CH_D, { off: 1.4, lw: c.i })).join("") : "") + c.S(`M-21 -19h42l-5 17q-1 2-3 2h-26q-2 0-3-2z`, WICK, WICK_D, { off: 3, inside: c.L(`M-22 -12.500h44M-22 -6h44M-9 -19l3 19M0 -19v19M9 -19l-3 19`, c.i, WICK_D) }) + c.S(rr(-23, -22, 46, 5, 2.5), "#f4cd84", null);
const crateB = (c, { full = true } = {}) => (full ? [[-11, -24], [0, -27], [11, -24], [-5, -21], [6, -21]].map(([x, y]) => c.S(circ(x, y, 5.5), CH, CH_D, { off: 1.4, lw: c.i })).join("") : "") + c.S(`M-20 -22h40v22h-40z`, WICK, WICK_D, { off: 3, inside: c.F(`M-22 -15h44v3h-44zM-22 -7.500h44v3h-44z`, WICK_D) }) + c.T(`M-16 -22v22M16 -22v22`, 2.4, "#f4cd84");
const cartB = (c) => {
	let s = c.T(`M18 -20l24 -10`, 2.6, WOOD) + [[-12, -32], [0, -35], [11, -32], [-5, -29], [6, -28], [-18, -28]].map(([x, y]) => c.S(circ(x, y, 6), CH, CH_D, { off: 1.5, lw: c.i })).join("");
	s += c.S(`M-28 -29h50l-6 19q-1 2-3 2h-32q-2 0-3-2z`, WOOD, WOOD_D, { off: 3.5, inside: c.L(`M-30 -22.500h60M-30 -16h60`, c.i, WOOD_D) }) + c.T(`M16 -7l6 7`, 2.4, WOOD_D);
	return s + c.S(circ(-10, -9, 9), CREAM, CREAM_D, { off: 2 }) + c.L(`M-10 -18v18M-19 -9h18M-16.400 -15.400l12.800 12.800M-16.400 -2.600l12.800 -12.800`, c.i * 0.8) + c.S(circ(-10, -9, 2.8), BARN, null, { lw: c.i });
};
const hiveB = (c, { bees = true } = {}) => {
	let s = c.T(`M-13 0l3 -14M13 0l-3 -14`, 2.6, WOOD_D) + c.S(rr(-19, -18, 38, 5, 2), WOOD, WOOD_D, { off: 1.5 });
	s += c.S(`M-15 -18q-3 -8 1 -13q-2 -8 4 -12q0 -9 10 -9t10 9q6 4 4 12q4 5 1 13z`, HAY, YELLOW_D, { off: 3.5, inside: c.L(`M-16 -31h32M-12 -43h24`, c.i, "#c98a00") }) + c.S(`M-4.500 -18v-5q0 -4.500 4.500 -4.500t4.500 4.500v5z`, NIGHT, null, { lw: c.i });
	if (bees) s += [[-20, -50], [19, -40], [6, -60]].map(([x, y], j) => anim("bee", x, y, at(x, y, c.S(ell(-1.500, -2.600, 2.6, 1.8), "#fff", null, { lw: c.i * 0.6 }) + c.S(ell(0, 0, 3.4, 2.5), YELLOW, null, { lw: c.i * 0.8, inside: c.F(`M-0.900 -3h1.800v6h-1.800z`, INK) })), "", `data-i="${j}"`)).join("");
	return s;
};
const fenceB = (c, { w = 60 } = {}) => { let s = c.T(`M${-w / 2 + 2} -9h${w - 4}M${-w / 2 + 2} -17.500h${w - 4}`, 3.2, "#fff"); for (let x = -w / 2 + 5; x <= w / 2 - 5; x += (w - 10) / 4) s += c.S(`M${n(x - 3.5)} 0v-22l3.500 -5l3.500 5v22z`, "#fff", CREAM_D, { off: 1.6 }); return s; };
const hayB = (c) => c.S(rr(-22, -26, 44, 26, 5), HAY, YELLOW_D, { off: 3.5, inside: c.L(`M-14 -20h10M2 -14h12M-10 -7h9M8 -22h6`, c.i, "#c98a00") }) + c.T(`M-8 -26v26M9 -26v26`, 1.8, BARN) + c.L(`M-20 -27l-3 -4M-12 -27l-1 -5M18 -27l3 -4`, c.i, "#c98a00");
const canB = (c) => c.L(`M-8 -24q8 -12 18 -2`, c.o + 2.6) + c.L(`M-8 -24q8 -12 18 -2`, 2.6, "#6f97f5") + c.S(`M-14 -15l-12 -10l3 -4l12 8z`, "#6f97f5", "#3f6fe8", { off: 1.5 }) + c.S(ell(-27, -27.500, 2.6, 4.500), CREAM, null, { lw: c.i }) + c.S(`M-13 -24h26l-2 22q0 2-2 2h-18q-2 0-2-2z`, "#6f97f5", "#3f6fe8", { off: 3 }) + c.H(`M-8 -20v12`, 1.8, 0.7) + c.F(circ(3, -11, 3), CH) + c.F(circ(8, -9, 3), CH);
const saplingB = (c) => c.T(`M9 0v-30`, 2, WOOD) + c.T(`M0 0q2 -16 -1 -30`, 2.6, BARK) + c.L(`M2 -18l7 -2`, c.i) + c.S(`M0 -26c-14 2 -18 -12 -10 -18c-2 -10 12 -16 18 -8c10 -2 14 10 6 16c0 8 -10 12 -14 10z`, GR, GR_D, { off: 3.5 }) + c.S(circ(-4, -36, 2.8), CH, null, { lw: c.i * 0.85 }) + c.S(circ(1, -35, 2.8), CH, null, { lw: c.i * 0.85 }) + c.S(`M-14 0q0 -5 14 -5t14 5z`, BARK, BARK_D, { off: 1.5 });
const blanketB = (c, lit) => { let g = ""; for (let j = -4; j <= 4; j++) g += c.F(`M${j * 9 - 2.500} -14h5v28h-5z`, lit ? CH : "#f58a80", 0.9) + c.F(`M-40 ${j * 3.6 - 1}h80v2h-80z`, lit ? CH : "#f58a80", 0.55); return c.S(`M-27 -3q0 -7 27 -7t27 7q2 4 0 8q0 6 -27 6t-27 -6q-2 -4 0 -8z`, "#fff", null, { inside: g }); };

/* ---------- the lair ---------- */
const CX = 150, CY = 188, BX = 188, BY = 164;
function draw({ t = 0, state = "locked", k = 1 } = {}) {
	const c = pen(k), done = state === "done", cur = state === "current", lit = done || cur;
	let s = shadow(BX, BY + 1, 78, 8) + shadow(58, 166, 40, 7) + shadow(278, 162, 20, 4);
	// fence and far tree behind the barn
	s += at(272, 140, treeB(pen(k * 0.62), { fruit: false }), 0.62) + at(104, 160, fenceB(pen(k), { w: 50 }));
	// the barn
	{
		const L = BX - 62, Rr = BX + 62, wt = 96;
		let planks = ""; for (let x = L + 12; x < Rr; x += 12.400) planks += `M${n(x)} ${wt}v${BY - wt}`;
		s += c.S(`M${L} ${BY}v${-(BY - wt)}h${Rr - L}v${BY - wt}z`, BARN, BARN_D, { off: 6, inside: c.L(planks, c.i, BARN_D) });
		// sliding barn doors: two panels hang by rollers from an overhead rail and slide apart along the wall. The same panels in every state.
		const dl = BX - 27, dr = BX + 27, dt = 112, slide = done ? 27 : cur ? 6 : 0;
		let room = "";
		if (done) room = `<g data-anim="glowin">${c.F(circ(BX, dt + 16, 20), "#fff", 0.75)}</g>` + c.F(`M${dl} ${BY - 9}h60v12h-60z`, WICK) + at(BX + 13, BY + 1, hayB(pen(k * 0.55)), 0.55) + at(BX - 14, BY + 1, crateB(pen(k * 0.5)), 0.5) + c.L(`M${BX} ${dt}v9`, c.i) + c.S(rr(BX - 4.500, dt + 9, 9, 11, 2.500), "#fff", YELLOW, { off: 1.5, lw: c.i });
		else if (cur) room = eyes(BX, dt + 16, 2.6, 3.3, "blink") + eyes(BX, dt + 32, 2.6, 3.3, "blink2");
		s += c.S(`M${dl} ${BY}v${dt - BY}h${dr - dl}v${BY - dt}z`, done ? "#fff1a8" : NIGHT, done ? YELLOW : null, { off: 8, lw: 0, inside: room });
		s += c.L(`M${dl - 2} ${BY}v${dt - BY - 2}h${dr - dl + 4}v${BY - dt + 2}`, c.o + 3) + c.L(`M${dl - 2} ${BY}v${dt - BY - 2}h${dr - dl + 4}v${BY - dt + 2}`, 3, CREAM);
		const panel = (x0) => { const x1 = x0 + 27; return c.T(`M${x0 + 6} ${dt}v-7M${x1 - 6} ${dt}v-7`, 1.8, "#8fa0bf") + c.S(`M${x0} ${BY + 1}v${dt - BY - 1}h27v${BY - dt + 1}z`, "#f58a5a", BARN, { off: 3, inside: c.L(`M${x0} ${dt}L${x1} ${BY}M${x1} ${dt}L${x0} ${BY}`, 3.2, CREAM) }) + c.L(`M${x0 + 2.500} ${dt + 2.500}h22v${BY - dt - 4}h-22z`, 2.4, CREAM) + c.L(`M${x0} ${BY + 1}v${dt - BY - 1}h27v${BY - dt + 1}z`, c.o); };
		s += panel(dl - slide) + panel(BX + slide);
		s += c.T(`M${BX - 58} ${dt - 8}h116`, 2.6, "#5d6b8c");
		for (const x of [dl - slide + 6, BX - slide - 6, BX + slide + 6, dr + slide - 6]) s += c.S(circ(x, dt - 8, 3), CREAM, CREAM_D, { off: 0.8, lw: c.i });
		if (state === "locked") s += c.S(rr(dl - 5, dt + 24, dr - dl + 10, 8, 2), WOOD, WOOD_D, { off: 2 }) + padlock(c, BX, dt + 30, 1.15);
		else if (!lit) s += c.T(`M${BX - 5} ${dt + 22}v12M${BX + 5} ${dt + 22}v12`, 1.8, YELLOW);
		s += c.T(`M${L + 3} ${BY - 1}v${wt - BY + 4}M${Rr - 3} ${BY - 1}v${wt - BY + 4}`, 3, CREAM);
		// gable: a cream loft face under a green gambrel roof; the two round windows are the cherry pair
		const roof = `M${L - 8} ${wt + 3}l11 -38q1 -4 5 -6l50 -27q4 -2 8 0l50 27q4 2 5 6l11 38z`, face = `M${L + 8} ${wt + 3}l8 -30l46 -25l46 25l8 30z`;
		s += c.S(roof, ROOF, ROOF_D, { off: 5 }) + c.S(face, "#fff7e0", "#ecd9a8", { off: 4, lw: c.i });
		s += c.H(`M${L + 4} ${wt - 28}l3 -9l42 -23`, 2.2, 0.5);
		const ax = BX, ay = 50, c1 = [BX - 17, 78], c2 = [BX + 17, 80], r = 11.500;
		s += c.T(`M${ax} ${ay}q-13 8 -16 ${c1[1] - r - ay + 2}M${ax} ${ay}q12 9 15 ${c2[1] - r - ay + 2}`, 2.2, GR_D);
		s += c.S(`M${ax - 1} ${ay + 1}q10 -13 25 -8q-8 14 -25 8z`, GR, GR_D, { off: 2 }) + c.L(`M${ax + 3} ${ay - 1}q8 -4 16 -5`, c.i * 0.8, LEAF_D);
		for (const [x, y] of [c1, c2]) s += (lit ? anim("glow", x, y, c.F(circ(x, y, r + 5), done ? "#fff3a6" : "#ffd0c8", 0.55)) : "") + cherry(c, x, y, r) + c.L(`M${x} ${y - r}v${r * 2}M${x - r} ${y}h${r * 2}`, c.i, CH_D, 0.9);
		if (done) s += [[c1[0] - 5, c1[1] - 5, 3.4], [c2[0] + 5, c2[1] + 3, 2.6]].map(([x, y, q], j) => anim("glint", x, y, sparkle(x, y, q), "", `data-i="${j}"`)).join("");
		s += c.T(`M${BX} 22v-9`, 2, WOOD_D) + c.S(circ(BX, 11, 2.8), YELLOW, null, { lw: c.i });
	}
	// beehive, right
	s += at(278, 162, hiveB(pen(k * 0.86)), 0.86);
	// the picking tree, left, with its ladder; a big pair hangs from the branch over the clearing
	s += at(22, 170, ladderB(pen(k), { h: 74 })).replace("scale(1 1)", "rotate(10)");
	s += c.T(`M70 112q24 -2 44 -14`, 5, BARK);
	s += at(60, 166, treeB(pen(k * 1.34)), 1.34);
	s += c.T(`M96 104q10 -1 18 -6`, 4.4, BARK).replace(/^.*$/, "");
	s += anim("sway", 113, 98, at(113, 98, pairB(pen(k), { r: 8.500, len: 15 })), `rotate(${n(Math.sin(t * 1.8) * 7)})`);
	// the clearing: grass on a woven basket rim
	let weave = ""; for (let x = CX - 60; x < CX + 60; x += 9) weave += `M${x} ${CY - 4}q5 14 0 34`;
	let tuft = ""; for (const [x, y] of [[-36, -6], [32, -10], [40, 6], [-44, 6]]) tuft += `M${CX + x} ${CY + y}l2 -5l2 5l3 -4`;
	const mark = c.T(`M${CX + 3} ${CY - 15}q-14 4 -15 13M${CX + 3} ${CY - 15}q10 5 12 14`, 1.8, GR_D) + c.S(`M${CX + 3} ${CY - 15}q9 -6 20 -2q-8 7 -20 2z`, GR, GR_D, { off: 1.2, lw: c.i }) + [[-13, 5, 13], [16, 6.500, 12.500]].map(([x, y, r]) => c.S(ell(CX + x, CY + y, r, r * 0.62), CH, CH_D, { off: 2.6, lw: c.i }) + c.H(`M${CX + x - r * 0.62} ${CY + y - 1}q1 -4 ${n(r * 0.4)} ${n(-r * 0.36)}`, 1.8)).join("");
	s += shadow(CX, CY + 17, 65, 26, 0.14);
	s += plat(c, CX, CY, 58, 25, 12, { top: GR_L, rim: "#f4cd84", side: WICK, sideD: WICK_D, rimW: 6, inner: c.F(ell(CX, CY, 42, 16), PALE, 0.75) + c.L(tuft, c.i, GR_D) + mark, sideIn: c.L(weave, c.i, WICK_D) + c.L(`M${CX - 58} ${CY + 6}a58 25 0 0 0 116 0`, c.i, WICK_D) });
	// front: cart and basket left, the bosses stand on the grass, right
	s += shadow(44, 224, 30, 5) + at(44, 224, cartB(pen(k * 0.86)), 0.86, true) + shadow(96, 238, 17, 4) + at(96, 238, basketB(pen(k * 0.72)), 0.72);
	s += /* picnic blanket removed: it did not read; the bosses stand on the grass */ at(288, 216, crateB(pen(k * 0.5), { full: done }), 0.5).replace(/^.*$/, "");
	if (done) s += [[112, 56, 3.5], [262, 60, 3], [150, 22, 3]].map(([x, y, r], j) => anim("twinkle", x, y, sparkle(x, y, r), "", `data-i="${j}"`)).join("");
	// a leaf drifts down from the tree
	s += `<g data-anim="leaf">${c.S(`M88 60q6 -5 11 -1q-5 5 -11 1z`, GR_L, null, { lw: c.i })}</g>`;
	return `<g class="lair lair-orchard" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
	const q = (name) => Array.from(root.querySelectorAll(`[data-anim="${name}"]`)), tl = gsap.timeline(), O = { svgOrigin: "0 0" };
	// signature: the big pair of cherries sways on its stems
	if (q("sway").length) tl.fromTo(q("sway"), { rotation: -8, ...O }, { rotation: 8, duration: 1.5, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	// ambient: bees circle the hive, a leaf drifts down, the loft windows glow and glint, eyes blink between the doors
	q("bee").forEach((el, j) => { tl.to(el, { keyframes: [{ x: 5, y: -3, duration: 0.5 }, { x: 0, y: -6, duration: 0.5 }, { x: -5, y: -3, duration: 0.5 }, { x: 0, y: 0, duration: 0.5 }], ease: "sine.inOut", repeat: -1 }, j * 0.37); });
	if (q("leaf").length) tl.fromTo(q("leaf"), { x: 0, y: 0, rotation: 0, opacity: 0, transformOrigin: "50% 50%" }, { keyframes: [{ x: 8, y: 20, rotation: 40, opacity: 1, duration: 1.2 }, { x: -2, y: 46, rotation: -30, opacity: 1, duration: 1.4 }, { x: 8, y: 70, rotation: 30, opacity: 0, duration: 1.2 }], ease: "sine.inOut", repeat: -1, repeatDelay: 1.5 }, 0.5);
	if (q("glow").length) tl.fromTo(q("glow"), { opacity: 0.25, scale: 0.9, ...O }, { opacity: 0.75, scale: 1.08, duration: 1.1, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.55 }, 0);
	if (q("glowin").length) tl.fromTo(q("glowin"), { opacity: 0.3 }, { opacity: 0.85, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("glint").length) tl.fromTo(q("glint"), { scale: 0.2, opacity: 0, ...O }, { scale: 1, opacity: 1, duration: 0.5, ease: "sine.inOut", repeat: -1, yoyo: true, repeatDelay: 0.9, stagger: 0.6 }, 0);
	if (q("twinkle").length) tl.fromTo(q("twinkle"), { scale: 0.3, opacity: 0.2, ...O }, { scale: 1, opacity: 1, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.5 }, 0);
	if (q("blink").length) tl.to(q("blink"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 2.8, ...O }, 1.2);
	if (q("blink2").length) tl.to(q("blink2"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 3.7, ...O }, 2.1);
	return tl;
}
export default {
	key: "orchard", size: [300, 244], anchor: [CX, CY], spots: { boss: [246, 223], door: [BX, BY] }, draw, animate,
	props: { tree: prop(treeB, 0.62), ladder: prop(ladderB, 0.8), basket: prop(basketB, 0.8), crate: prop(crateB, 0.8), cart: prop(cartB, 0.8), beehive: prop(hiveB, 0.8), fence: prop(fenceB, 0.9), haybale: prop(hayB, 0.8), wateringCan: prop(canB, 0.8), sapling: prop(saplingB, 0.9), cherryPair: prop((c) => at(0, -44, pairB(c, { r: 8, len: 18 })), 1) },
};
