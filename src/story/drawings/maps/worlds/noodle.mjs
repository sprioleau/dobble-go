/* Noodle bay lair: a night market stall by the water. The stall IS the takeaway noodle box (the boss symbol): folded cream front, coils of noodles heaped over the rim, two red chopsticks.
   Under the fold a striped awning shades teal double doors that reach the ground. Lanterns sit on posts, a soup pot steams, a little boat waits in the cove, and the stage is a bowl with a noodle swirl. */
import { INK, CREAM, CREAM_D, n, circ, ell, rr, pen, at, anim, prop, shadow, sparkle, plat, padlock, eyes } from "./_art.mjs";
const TEAL = "#0f6b78", TEAL_D = "#0a4756", TEAL_L = "#3a9aa3", RED = "#e23b3b", RED_D = "#ab2230", LAN = "#ffd34d", LAN_D = "#eda41c", NOO = "#ffc83d", NOO_D = "#e59a17", BOX = "#fffaf0", BOX_D = "#e6d9c3", NIGHT = "#0b2a3d", WOOD = "#b9713c", WOOD_D = "#814722", WATER = "#2f8fae", WATER_L = "#8fd3e0", STEEL = "#b9ccd6", STEEL_D = "#8199a8";

/* ---------- parts ---------- */
/** One coil of noodle: a strand wound up, like the coils on the symbol. */
const wind = (x, y, r, turns) => { let d = ""; for (let a = 0; a <= turns * Math.PI * 2; a += 0.35) { const q = r * a / (turns * Math.PI * 2); d += `${d ? "L" : "M"}${n(x + Math.cos(a + 0.6) * q)} ${n(y + Math.sin(a + 0.6) * q)}`; } return d; };
const coil = (c, x, y, r) => c.S(circ(x, y, r), NOO, NOO_D, { off: r * 0.16 }) + c.L(wind(x, y, r, r > 15 ? 3 : 2), c.i) + c.H(`M${n(x - r * 0.8)} ${n(y - r * 0.18)}A${n(r * 0.82)} ${n(r * 0.82)} 0 0 1 ${n(x - r * 0.25)} ${n(y - r * 0.78)}`, 2);
/** Steam: one wavy ribbon rising from 0,0. */
const steam = (c, h = 26, w = 4) => c.T(`M0 0q${-h * 0.24} ${n(-h * 0.25)} 0 ${n(-h * 0.5)}t0 ${n(-h * 0.5)}`, w, "#fff");
const steams = (c, x, y, list) => list.map(([dx, dy, h], j) => anim("steam", x + dx, y + dy, at(x + dx, y + dy, steam(c, h)), "", `data-i="${j}"`)).join("");
/** A round lantern standing on 0,0. */
const lantern = (c, lit = true, r = 13) => c.S(ell(0, -r - 2, r * 1.12, r), lit ? RED : "#a8525c", lit ? RED_D : "#7d3a48", { off: 3, inside: lit ? c.F(ell(0, -r - 1, r * 0.62, r * 0.78), LAN) : "" }) + c.L(`M${n(-r * 0.5)} ${n(-r * 1.95)}q${n(-r * 0.5)} ${n(r * 0.85)} 0 ${n(r * 1.7)}M${n(r * 0.5)} ${n(-r * 1.95)}q${n(r * 0.5)} ${n(r * 0.85)} 0 ${n(r * 1.7)}`, c.i * 0.8) + c.S(rr(-r * 0.6, -4, r * 1.2, 5, 1.5), TEAL, TEAL_D, { off: 1 }) + c.S(rr(-r * 0.6, -r * 2 - 4, r * 1.2, 5, 1.5), TEAL, TEAL_D, { off: 1 });
const lampB = (c, { lit = true, h = 44, two = false } = {}) => c.T(`M0 -4v${-h + 4}`, 4, WOOD) + c.S(`M-11 0q0 -7 11 -7t11 7z`, TEAL, TEAL_D, { off: 2 }) + (two ? at(0, -h - 31, lantern(c, lit, 11)) : "") + at(0, -h, lantern(c, lit, 14));
const boxB = (c) => c.T(`M8 -34l9 -30M2 -34l19 -26`, 2.6, RED) + coil(c, 6, -37, 11) + coil(c, -8, -35, 11) + c.S(`M-21 -32h42l-6 32h-30z`, BOX, BOX_D, { off: 3 }) + c.S(`M-21 -32h42l-9 13h-24z`, BOX, null, { lw: c.i }) + c.L(`M-15 0l15 -14l15 14`, c.i);
const bowlB = (c, { hot = true } = {}) => (hot ? steams(c, 0, -30, [[-8, 0, 17], [5, -2, 20]]) : "") + coil(c, -8, -21, 9) + coil(c, 8, -21, 9) + coil(c, 0, -24, 9) + c.S(`M-24 -20h48q-1 14 -14 18v2h-20v-2q-13 -4 -14 -18z`, RED, RED_D, { off: 3.5, inside: c.F(`M-26 -15h52v4h-52z`, CREAM) });
const potB = (c, { hot = true } = {}) => {
	let s = hot ? steams(c, 0, -58, [[-13, 2, 25], [1, 0, 31], [14, 2, 23]]) : "";
	s += c.S(`M-25 0v-24h50v24z`, TEAL, TEAL_D, { off: 4 }) + c.S(rr(-14, -17, 28, 17, 4), NIGHT, null, { lw: c.i, inside: hot ? c.F(`M-10 1q-1 -10 4 -13q0 4 3 5q0 -6 4 -8q0 6 5 8q3 4 1 8z`, LAN) : "" });
	s += c.T(`M-25 -41h-4v7h4M25 -41h4v7h-4`, 2, STEEL_D) + c.S(`M-23 -52h46v22q0 6 -6 6h-34q-6 0 -6 -6z`, STEEL, STEEL_D, { off: 5 }) + c.H(`M-16 -45v12`, 2.4) + c.S(ell(0, -52, 25, 5.5), STEEL, null) + c.F(ell(0, -51.500, 20, 3), NOO_D);
	return s;
};
const stoolB = (c) => c.T(`M-9 -20l-4 20M9 -20l4 20M-11 -8h22`, 3, WOOD) + c.S(rr(-15, -26, 30, 8, 4), RED, RED_D, { off: 2 }) + c.H(`M-10 -23.500h9`, 1.6);
const boatB = (c) => c.S(`M-32 -17q10 5 32 5t32 -5q-3 17 -14 17h-36q-11 0 -14 -17z`, RED, RED_D, { off: 3.5, inside: c.L(`M-34 -8q34 8 68 0`, 3, CREAM) }) + c.S(rr(-17, -31, 30, 19, 3), BOX, BOX_D, { off: 2.5 }) + c.S(rr(-12, -27, 20, 8, 2), LAN, null, { lw: c.i }) + c.L(`M-2 -27v8`, c.i) + c.S(`M-22 -30q3 -9 20 -9t20 9z`, TEAL, TEAL_D, { off: 2 });
const postB = (c) => c.S(`M-6 0v-27q0 -4 6 -4t6 4v27z`, WOOD, WOOD_D, { off: 2.5 }) + c.S(rr(-8, -20, 16, 4.500, 2), CREAM, null, { lw: c.i }) + c.S(rr(-8, -15.500, 16, 4.500, 2), CREAM, CREAM_D, { off: 1, lw: c.i });
const crateB = (c) => c.S(ell(-8, -24, 6, 7), "#ef7d32", "#c4581a", { off: 1.5, lw: c.i }) + c.S(ell(8, -24, 6, 7), "#ef7d32", "#c4581a", { off: 1.5, lw: c.i }) + c.S(ell(0, -25, 7, 8), "#ef7d32", "#c4581a", { off: 1.5, lw: c.i }) + c.S(`M-19 -21h38v21h-38z`, WOOD, WOOD_D, { off: 3, inside: c.L(`M-20 -10.500h40`, c.i) });
const tableB = (c) => c.T(`M0 -4v-18`, 4, TEAL) + c.S(`M-12 0q0 -6 12 -6t12 6z`, TEAL, TEAL_D, { off: 2 }) + at(0, -25, bowlB(pen(c.k * 0.75), { hot: false }), 0.75) + c.S(rr(-26, -27, 52, 6, 3), CREAM, CREAM_D, { off: 2 });
const reedB = (c) => c.T(`M-8 0q0 -16 -4 -28M0 0v-38M8 0q0 -14 5 -24`, 2, "#4f9e5b") + c.S(rr(-15.500, -36, 7, 14, 3.500), WOOD, WOOD_D, { off: 1.5 }) + c.S(rr(-3.500, -48, 7, 15, 3.500), WOOD, WOOD_D, { off: 1.5 }) + c.S(rr(10, -32, 7, 13, 3.500), WOOD, WOOD_D, { off: 1.5 });

/* ---------- the lair ---------- */
const CX = 150, CY = 188, BX = 150, G = 160, DT = 113;
/** One door leaf, hinge at 0,0 on the floor, 27 wide. The same leaf in every state: only its transform changes. */
const leaf = (c, tr, lit) => `<g transform="${tr}">${c.S(`M0 0v${DT - G}h27v${G - DT}z`, TEAL, TEAL_D, { off: 3 }) + c.L(rr(5, -17, 17, 12, 2), c.i) + c.S(circ(13.500, -31, 7), lit ? "#fff3b0" : "#7fb4c4", lit ? LAN : "#5a90a4", { off: 2, lw: c.i }) + c.L(`M13.500 -38v14`, c.i * 0.8)}</g>`;
function draw({ t = 0, state = "locked", k = 1 } = {}) {
	const c = pen(k), done = state === "done", cur = state === "current" || state === "open", lit = done || cur;
	let s = shadow(150, 161, 82, 8) + shadow(262, 161, 32, 6) + shadow(38, 161, 18, 4);
	// chopsticks behind the noodles, noodles heaped in the box
	s += c.S(`M150 74L205 5q2 -3 5 -1t1 5L160 78z`, RED, RED_D, { off: 1.5 }) + c.S(`M162 76L228 17q3 -2 5 0t0 5L172 80z`, RED, RED_D, { off: 1.5 });
	s += c.S(`M80 73L61 52L101 60z`, BOX_D, null) + c.S(`M220 73L239 52L199 60z`, BOX_D, null);
	if (done) s += steams(c, 104, 46, [[-7, 4, 32], [8, -8, 34]]);
	s += coil(c, 122, 43, 20) + coil(c, 176, 44, 20) + coil(c, 149, 33, 22) + coil(c, 101, 62, 20) + coil(c, 201, 62, 19) + coil(c, 134, 61, 21) + coil(c, 169, 62, 21);
	// the box, folded like the symbol
	s += c.S(`M78 72H222L208 ${G}H92z`, BOX, BOX_D, { off: 6 });
	s += c.L(`M92 ${G}L123 128M208 ${G}L177 128`, c.i);
	s += c.S(`M78 72H222L198 97H102z`, "#fff", BOX_D, { off: 2.5 });
	// doorway
	let room = "";
	if (done) room = `<g data-anim="glowin">${c.F(circ(BX, 132, 21), "#fffbe0")}</g>` + c.F(`M120 151h60v12h-60z`, WOOD) + at(BX, 160, tableB(pen(k * 0.78)), 0.78);
	else if (cur) room = eyes(BX, 135, 2.7, 3.4);
	s += c.S(`M123 ${G}V${DT}H177V${G}z`, done ? LAN : NIGHT, null, { inside: room });
	const tr = done ? " matrix(-0.66 0.13 0 1.03 0 0)" : cur ? " scale(.76 1)" : "";
	s += leaf(c, `translate(123 ${G})${tr}`, lit) + leaf(c, `translate(177 ${G}) scale(-1 1)${tr}`, lit);
	if (state === "locked") s += c.S(rr(118, 133, 64, 7, 2), WOOD, WOOD_D, { off: 2 }) + padlock(c, BX, 139, 1.35);
	// awning
	{
		const x0 = 98, w = 13; let d = `M106 96H194L202 113`; for (let j = 0; j < 8; j++) d += `q${-w / 2} 10 ${-w} 0`; d += "z";
		let st = ""; for (let j = 0; j < 8; j += 2) st += c.F(`M${n(106 + j * 11)} 95h11L${x0 + (j + 1) * w} 113v9h${-w}v-9z`, CREAM);
		s += c.S(d, RED, null, { inside: st }) + c.L(`M${x0} 113H202`, c.i * 0.8, INK, 0.55);
	}
	// lantern post, left; soup pot, right
	s += at(38, G, lampB(c, { lit, h: 56, two: true }));
	s += at(262, G, potB(c, { hot: lit }));
	// the cove: water with a boat, front left
	s += c.S(`${ell(48, 220, 43, 18)}`, "#f3d9a2", "#d6b26f", { off: 2 }) + c.S(`${ell(48, 220, 36.5, 13.5)}`, WATER, null, { lw: c.i, inside: c.L(`M20 226h9M64 227h11M38 230.500h15`, 1.8, WATER_L) });
	s += at(17, 213, reedB(pen(k * 0.7)), 0.7) + at(82, 213, postB(pen(k * 0.72)), 0.72);
	s += anim("boat", 48, 222, at(48, 222, boatB(pen(k * 0.86)), 0.86), `rotate(${n(Math.sin(t * 1.6) * 2)})`) + c.L(`M25 223q23 4 46 0`, 2, WATER_L);
	// the stage: a bowl with a noodle swirl
	let sw = ""; for (let a = 0; a <= 15.4; a += 0.2) { const r = 3 + a * 2.55; sw += `${sw ? "L" : "M"}${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)}`; }
	const swirl = `<g transform="translate(${CX} ${CY - 0.5}) scale(1 .42)">${c.L(sw, 13.4)}${c.L(sw, 8.4, INK).replace(INK, NOO)}</g>`;
	s += shadow(CX, CY + 17, 64, 26, 0.16);
	s += plat(c, CX, CY, 58, 25, 12, { top: "#fff0c4", rim: CREAM, side: RED, sideD: RED_D, rimW: 5.5, inner: swirl, sideIn: c.L(`M${CX - 58} ${CY + 6}a58 25 0 0 0 116 0`, 3, LAN) });
	if (done) s += [[62, 34, 4], [248, 50, 4], [270, 30, 3]].map(([x, y, r], j) => anim("twinkle", x, y, sparkle(x, y, r), "", `data-i="${j}"`)).join("");
	return `<g class="lair lair-noodle" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
	const q = (name) => Array.from(root.querySelectorAll(`[data-anim="${name}"]`)), tl = gsap.timeline(), O = { svgOrigin: "0 0" };
	// signature: steam curls up from the noodles and the pot
	q("steam").forEach((el, j) => { tl.fromTo(el, { scaleY: 0.78, rotation: -5, ...O }, { scaleY: 1.08, rotation: 5, duration: 1.3, ease: "sine.inOut", repeat: -1, yoyo: true }, j * 0.27); });
	// ambient: the boat rocks, the doorway glows, eyes blink
	if (q("boat").length) tl.fromTo(q("boat"), { rotation: -2.5, ...O }, { rotation: 2.5, duration: 1.8, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("glowin").length) tl.fromTo(q("glowin"), { opacity: 0.4 }, { opacity: 1, duration: 1, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("twinkle").length) tl.fromTo(q("twinkle"), { scale: 0.3, opacity: 0.2, ...O }, { scale: 1, opacity: 1, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.5 }, 0);
	if (q("blink").length) tl.to(q("blink"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 2.7, ...O }, 1);
	return tl;
}
export default {
	key: "noodle", size: [300, 244], anchor: [CX, CY], spots: { boss: [249, 218], door: [BX, G] }, draw, animate,
	props: { noodleBox: prop(boxB, 0.8), lanternPost: prop(lampB, 0.8), bowl: prop(bowlB, 0.8), soupPot: prop(potB, 0.7), stool: prop(stoolB, 0.8), boat: prop(boatB, 0.8), mooringPost: prop(postB, 0.85), crate: prop(crateB, 0.8), table: prop(tableB, 0.8), reeds: prop(reedB, 0.8) },
};
