/* Loose scenery for maps/roadtrip.mjs, drawn with the shared pen (mk): contour 2.2, inner 1.5, one shade shape on the lower right.
   Every prop is drawn round 0,0 (its foot) in phone px and placed with put(x, y, s, fn, opts). */
import { INK, OUT, IN, mix, n, circ, ell, sym } from "../lib.mjs";
const CREAM = "#f4f2eb", CREAM_D = "#d9d6cc", YELLOW = "#f9d744", YELLOW_D = "#e0a800", RED = "#f16932", RED_D = "#c9401a", WOOD = "#c98032", WOOD_D = "#8a4f14", STEEL = "#aeb9d6", STEEL_D = "#7f8bb0";
const rr = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}q${r} 0 ${r} ${r}v${n(h - 2 * r)}q0 ${r} ${-r} ${r}h${n(-(w - 2 * r))}q${-r} 0 ${-r} ${-r}v${n(-(h - 2 * r))}q0 ${-r} ${r} ${-r}z`;
const sh = (x, y, rx, op = 0.16) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${n(rx * 0.28)}" fill="${INK}" opacity="${op}"/>`;

/** Small parked car, side on. */
export function car(c, { a = RED, lights = false } = {}) {
	const d = mix(a, INK, 0.28);
	return sh(0, 1, 22) + c.S(`M-19 -3q-3 0 -3 -4v-4q0 -4 5 -5l5 -1l5 -8q1 -2 4 -2h8q3 0 4 2l5 8q8 1 8 7v3q0 4 -3 4z`, a, d, { off: 3 })
		+ c.S(`M-5 -17l3.500 -6h4v6zM5 -17v-6h3.500l3.500 6z`, "#cfe6ff", null, { line: false }) + c.L(`M-5 -17l3.500 -6h4v6zM5 -17v-6h3.500l3.500 6z`, c.i)
		+ c.S(circ(-11, -3, 4.6), "#2a3358", null) + c.S(circ(11, -3, 4.6), "#2a3358", null) + c.F(circ(-11, -3, 1.6), CREAM) + c.F(circ(11, -3, 1.6), CREAM)
		+ c.F(circ(19.500, -10, 1.8), lights ? "#fff6b8" : YELLOW) + c.F(`M-21 -11h2.500v3h-2.500z`, "#ff5a6a");
}
/** Camper van for the quay road: the map's traveller. */
export function van(c) {
	return sh(0, 1, 26) + c.S(`M-24 -3q-3 0 -3 -4v-17q0 -5 5 -5h30q4 0 6 3l6 9q5 1 5 6v4q0 4 -3 4z`, CREAM, CREAM_D, { off: 3 })
		+ c.F(`M-27 -13h52v6q0 4 -3 4h-46q-3 0 -3 -4z`, "#35bfb1") + c.L(`M-27 -13h50`, c.i)
		+ c.S(`M8 -25h8l5 8h-13z`, "#cfe6ff", null, { line: false }) + c.L(`M8 -25h8l5 8h-13z`, c.i) + c.S(rr(-21, -25, 10, 8, 2), "#cfe6ff", null, { line: false }) + c.L(rr(-21, -25, 10, 8, 2), c.i) + c.S(rr(-8, -25, 10, 8, 2), "#cfe6ff", null, { line: false }) + c.L(rr(-8, -25, 10, 8, 2), c.i)
		+ c.S(rr(-16, -35, 26, 6, 3), RED, RED_D, { off: 1.5 }) + c.L(`M-24 -29v-3M18 -29v-3`, c.i)
		+ c.S(circ(-14, -3, 5), "#2a3358", null) + c.S(circ(14, -3, 5), "#2a3358", null) + c.F(circ(-14, -3, 1.8), CREAM) + c.F(circ(14, -3, 1.8), CREAM) + c.F(circ(25, -9, 2), "#fff6b8");
}
/** Striped beach hut. */
export function hut(c, { a = "#ff9ccb", roof = "#35bfb1" } = {}) {
	let st = ""; for (let x = -14; x < 14; x += 9) st += `M${x} -30h4.500v30h-4.500z`;
	return sh(1, 0, 20) + c.S(`M-15 0v-30h30v30z`, CREAM, CREAM_D, { off: 3, lite: c.F(st, a) }) + c.S(`M-19 -29l19 -15l19 15z`, roof, mix(roof, INK, 0.25), { off: 3 }) + c.S(`M-5 0v-13q0 -5 5 -5t5 5v13z`, mix(a, INK, 0.35), null, { line: false }) + c.L(`M-5 0v-13q0 -5 5 -5t5 5v13`, c.i) + c.F(circ(0, -34, 2.6), YELLOW);
}
/** Beach parasol with a towel. */
export function parasol(c, { a = RED } = {}) {
	return sh(0, 0, 13) + c.S(rr(8, -4, 18, 6, 2.500), "#6f97f5", "#3f6fe8", { off: 1.5 }) + c.L(`M0 0v-30`, c.o + 1.4) + c.L(`M0 0v-30`, 1.6, CREAM)
		+ c.S(`M-20 -26q2 -16 20 -16t20 16q-5 -4 -10 0q-5 -4 -10 0q-5 -4 -10 0q-5 -4 -10 0z`, a, mix(a, INK, 0.25), { off: 3, lite: c.F(`M-5 -44h10l4 20h-18z`, CREAM) }) + c.F(circ(0, -43, 2.2), YELLOW) + c.L(circ(0, -43, 2.2), c.i);
}
/** Ferris wheel. The wheel group carries data-wheel so the map can turn it; cars are plain dots so nothing hangs wrong when it turns. */
export function wheel(c, { r = 34 } = {}) {
	const cy = -r - 10; let sp = "", cars = "";
	const cols = ["#ff9ccb", YELLOW, "#35bfb1", "#6f97f5", RED, "#c6a5ff", "#7fcf62", "#ff9ccb"];
	for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; sp += `M0 0L${n(x)} ${n(y)}`; cars += c.S(circ(x, y, 5.2), cols[j], mix(cols[j], INK, 0.25), { off: 1.5 }); }
	return sh(0, 1, r * 0.8) + c.L(`M-${n(r * 0.55)} 0L0 ${cy}L${n(r * 0.55)} 0`, c.o + 3) + c.L(`M-${n(r * 0.55)} 0L0 ${cy}L${n(r * 0.55)} 0`, 3, "#c6a5ff")
		+ `<g transform="translate(0 ${cy})"><g data-wheel>${c.L(circ(0, 0, r), c.o + 3)}${c.L(circ(0, 0, r), 3, "#ff9ccb")}${c.L(sp, c.i)}${c.L(circ(0, 0, r * 0.55), c.i)}${cars}</g>${c.S(circ(0, 0, 6), YELLOW, YELLOW_D, { off: 1.5 })}</g>`
		+ c.S(rr(-r * 0.7, -5, r * 1.4, 6, 2.500), "#a584ee", "#7a5bd6", { off: 1.5 });
}
/** Street lamp. */
export function lamp(c, { lit = false } = {}) {
	return sh(0, 0, 7) + (lit ? c.F(circ(0, -38, 13), "#fff6b8", 0.35) : "") + c.L(`M0 0v-34`, c.o + 2.4) + c.L(`M0 0v-34`, 2.4, STEEL) + c.S(circ(0, -38, 5.5), lit ? "#fff6b8" : CREAM, lit ? YELLOW : CREAM_D, { off: 1.5 }) + c.S(rr(-5, -3, 10, 4, 1.5), STEEL_D, null);
}
/** Roadside sign with the next world's symbol: the road tells you what is coming. */
export function roadSign(c, { id = 30, a = "#35bfb1" } = {}) {
	return sh(0, 0, 9) + c.L(`M0 0v-22`, c.o + 2.6) + c.L(`M0 0v-22`, 2.6, STEEL) + c.S(rr(-15, -50, 30, 30, 7), "#fff", CREAM_D, { off: 2 }) + c.L(rr(-11.500, -46.500, 23, 23, 5), c.i, a) + sym(id, 0, -35, 19);
}
/** Covered bridge roof seen from above: len along +x. Drawn turned along the road. */
export function bridgeRoof(c, { len = 60, w = 34 } = {}) {
	const h = w / 2; let tiles = ""; for (let x = -len / 2 + 9; x < len / 2 - 4; x += 9) tiles += `M${n(x)} ${-h}v${w}`;
	return c.S(rr(-len / 2 - 5, -h + 3, len + 10, w - 6, 3), "#5b2408", null) // dark mouth at both ends
		+ c.S(rr(-len / 2, -h, len, w, 4), "#e2553a", "#b5351c", { off: h, lite: c.L(tiles, c.i, "#8f2410") }) + c.L(`M${-len / 2} 0h${len}`, c.i) + c.S(rr(-5, -5, 10, 10, 3), YELLOW, YELLOW_D, { off: 2 });
}
/** Reeds on a bank. */
export function reeds(c) {
	return c.L(`M-6 0q-1 -12 -4 -17M0 0q1 -14 0 -22M6 0q2 -10 5 -15`, c.i + 0.6, "#3fa35a") + c.S(rr(-2.500, -28, 5, 9, 2.500), WOOD_D, null, { line: false }) + c.S(rr(8, -21, 5, 8, 2.500), WOOD_D, null, { line: false });
}
/** A duck on the river. */
export function duck(c) {
	return c.L(`M-13 2q4 -3 8 0t8 0t8 0`, c.i * 1.4, "#dff3ff") + c.S(`M-9 -2q-2 -7 5 -7q1 -7 7 -5q4 2 2 6l4 1l-4 2q-1 5 -7 5h-4q-3 0 -3 -2z`, "#fff", CREAM_D, { off: 2 }) + c.F(`M13 -9l5 1.500l-5 1.500z`, RED) + c.F(circ(9.500, -10.500, 1), INK);
}
/** Grass tuft / flowers: tiny ground texture, no contour. */
export const tuft = (c, { a = "#3fa35a" } = {}) => c.L(`M-5 0q0 -6 -3 -8M0 0v-10M5 0q0 -6 3 -8`, 1.8, a);
export const flowers = (c, { a = "#fff", b = YELLOW } = {}) => [[-7, -3], [0, -8], [7, -2]].map(([x, y]) => c.F(circ(x, y, 3), a) + c.F(circ(x, y, 1.2), b)).join("");
/** Chain fence post with a hazard cap. */
export function post(c, { a = YELLOW } = {}) {
	return sh(0, 0, 5) + c.S(rr(-3, -20, 6, 21, 2), STEEL, STEEL_D, { off: 1.5 }) + c.S(rr(-4, -23, 8, 5, 2), a, null);
}
/** Station gate: two posts with lamps. */
export function gate(c, { w = 40 } = {}) {
	const one = (x) => c.S(rr(x - 4.500, -34, 9, 35, 2), YELLOW, YELLOW_D, { off: 2, lite: c.F(`M${x - 6} -26l12 -6v5l-12 6zM${x - 6} -14l12 -6v5l-12 6z`, "#2a3358") }) + c.S(circ(x, -39, 5), "#aef5e8", "#35bfb1", { off: 1.5 });
	return sh(-w / 2, 0, 8) + sh(w / 2, 0, 8) + one(-w / 2) + one(w / 2);
}
/** Stone marker / small cairn for the hill road. */
export function stoneWall(c, { w = 44 } = {}) {
	let s = sh(0, 0, w / 2) + c.S(rr(-w / 2, -12, w, 13, 3), "#d9cfe6", "#a99fc4", { off: 2.500 }); for (let x = -w / 2 + 8; x < w / 2 - 4; x += 11) s += c.L(`M${x} -12v5M${x + 5} -6v6`, c.i);
	return s + c.L(`M${-w / 2} -6h${w}`, c.i);
}
/** Set piece: a whale surfacing in the night harbour, spouting. */
export function whale(c) {
	return c.L(`M-40 3q5 -4 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0`, c.i * 1.6, "#dbe6ff")
		+ c.S(`M-34 0q-2 -22 22 -24q22 -1 30 14q6 -2 10 -10q6 8 2 16q-2 4 -8 4z`, "#6f97f5", "#3f6fe8", { off: 4, lite: c.F(`M-34 -2q20 8 52 2v6h-52z`, "#dbe6ff") })
		+ c.F(circ(-18, -10, 2.2), INK) + c.L(`M-28 -4q5 3 10 1`, c.i) + c.L(`M-6 -25q-2 -12 -10 -14M-6 -25q2 -12 10 -14`, c.i * 1.6, "#dbe6ff") + c.F(circ(-17, -41, 3), "#dbe6ff") + c.F(circ(5, -41, 3), "#dbe6ff") + c.F(circ(-6, -45, 3.4), "#fff") + c.F(circ(-22, -32, 2), "#dbe6ff") + c.F(circ(11, -31, 2), "#dbe6ff") + c.L(`M40 -8q6 -6 12 -2M44 2q7 -3 12 2`, c.i * 1.4, "#dbe6ff");
}
/** Set piece: striped hot-air balloon. */
export function balloon(c) {
	return c.L(`M-13 -22l5 18M13 -22l-5 18`, c.i) + c.S(rr(-8, -5, 16, 11, 3), WOOD, WOOD_D, { off: 2 })
		+ c.S(`M0 -84q30 0 30 30q0 18 -17 33h-26q-17 -15 -17 -33q0 -30 30 -30z`, RED, RED_D, { off: 5, lite: c.F(`M-9 -86q-10 30 -2 66h8q-6 -36 2 -66zM9 -86q10 30 2 66h8q4 -36 -4 -64z`, YELLOW) }) + c.S(rr(-13, -24, 26, 6, 3), "#35bfb1", "#149488", { off: 1.5 });
}
/** Set piece: giant windmill. Sails sit in a data-mill group (pivot 0,0 of that group) so the map can turn them. */
export function windmill(c) {
	let sails = ""; for (let j = 0; j < 4; j++) sails += `<g transform="rotate(${j * 90 + 20})">${c.L(`M0 0V-44`, c.o + 2)}${c.L(`M0 0V-44`, 2, WOOD)}${c.S(`M2 -14h13v30h-13z`, CREAM, CREAM_D, { off: 2, lite: c.L(`M2 -6h13M2 2h13M2 10h13M8.500 -14v30`, c.i * 0.8, WOOD) }).replace(/-14h13v30h-13z/g, "-44h13v30h-13z").replace("M2 -6h13M2 2h13M2 10h13M8.500 -14v30", "M2 -36h13M2 -28h13M2 -20h13M8.500 -44v30")}</g>`;
	return sh(0, 1, 26) + c.S(`M-20 0l7 -58h26l7 58z`, CREAM, CREAM_D, { off: 4, lite: c.F(`M-22 -22h44v7h-44z`, "#ff9ccb") }) + c.S(`M-5 0v-13q0 -5 5 -5t5 5v13z`, WOOD, WOOD_D, { off: 1.5 }) + c.S(circ(0, -36, 4.500), "#cfe6ff", null)
		+ c.S(`M-16 -57q16 -22 32 0z`, RED, RED_D, { off: 3 }) + `<g transform="translate(0 -62)"><g data-mill>${sails}</g>${c.S(circ(0, 0, 4), YELLOW, YELLOW_D, { off: 1 })}</g>`;
}
/** Set piece: the hill the road tunnels through. w: distance between the two mouths. */
export function tunnelHill(c, { w = 80 } = {}) {
	const W2 = w / 2 + 18, h = Math.min(130, 54 + w * 0.22), mouth = (x) => c.S(`M${n(x - 14)} 15v-18q0 -14 14 -14t14 14v18z`, "#d9cfe6", "#a99fc4", { off: 2 }) + c.S(`M${n(x - 9.500)} 15v-17q0 -10 9.500 -10t9.500 10v17z`, "#2a2350", null, { line: false }) + c.L(`M${n(x - 9.500)} 15v-17q0 -10 9.500 -10t9.500 10v17`, c.i);
	const bush = (x, y, s = 1) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">` + c.S(`M-18 0q-7 0 -5 -7q1 -5 7 -5q0 -8 9 -8q5 0 7 4q4 -3 8 0q4 3 3 7q6 1 5 5q-1 4 -5 4z`, "#58b56b", "#2f8a55", { off: 3 }) + `</g>`;
	return `<ellipse cx="0" cy="20" rx="${n(W2 + 10)}" ry="10" fill="${INK}" opacity=".14"/>`
		+ c.S(`M${-W2} 4C${-W2} ${n(-h * 1.05)} ${n(-W2 * 0.25)} ${n(-h * 1.2)} ${n(W2 * 0.1)} ${-h}C${n(W2 * 0.5)} ${n(-h * 0.85)} ${W2} ${n(-h * 0.7)} ${W2} 4Q${W2} 22 ${n(W2 * 0.6)} 22L${n(-W2 * 0.6)} 22Q${-W2} 22 ${-W2} 4z`, "#a9d98c", "#7fbf7c", { off: 7 })
		+ c.L(`M${n(-W2 * 0.5)} ${n(-h * 0.6)}q10 -8 22 -4M${n(W2 * 0.2)} ${n(-h * 0.62)}q10 -6 20 0M${n(-W2 * 0.1)} ${n(-h * 0.3)}q8 -5 16 0`, c.i, "#4f9a68") + c.F(circ(-W2 * 0.3, -h * 0.35, 3), "#fff") + c.F(circ(W2 * 0.35, -h * 0.3, 3), "#ffc4e0") + c.F(circ(W2 * 0.05, -h * 0.55, 3), YELLOW)
		+ mouth(w / 2) + mouth(-w / 2) + bush(-W2 * 0.55, 25, 0.9) + bush(W2 * 0.5, 26, 1) + bush(0, 27, 0.8) + bush(-W2 - 2, 14, 0.7) + bush(W2 + 4, 14, 0.7)
		+ `<g transform="translate(${n(-W2 * 0.1)} ${n(-h * 1.06)})">` + c.L(`M0 0v-22`, c.o) + c.S(`M0 -22h16l-5 5l5 5h-16z`, YELLOW, YELLOW_D, { off: 1.5 }) + `</g>`;
}
/** Small spark for the power yard. */
export const zap = (c) => c.S(`M2 -16l-9 10h6l-3 8l10 -11h-6z`, YELLOW, YELLOW_D, { off: 1.2, line: true });
/** Dune grass. */
export const dune = (c) => c.L(`M-8 0q-1 -9 -6 -13M-3 0q0 -12 -2 -17M3 0q1 -11 4 -15M8 0q2 -7 7 -10`, 2.2, "#7fbf6a") + c.L(`M-12 1h24`, 2.2, "#e8c98a");
/** Royal gate: upright, front on, level top. Stands across a straight piece of road; w is the clear opening. */
export function royalGate(c, { w = 56 } = {}) {
	const X = w / 2, post = (x) => c.S(rr(x - 7, -50, 14, 51, 2), CREAM, "#cfcde6", { off: 3, lite: c.L(`M${x - 7} -34h14M${x - 7} -18h14M${x} -50v16M${x - 3} -34v16M${x + 2} -18v18`, c.i * 0.8, "#b9b6d8") }) + c.S(rr(x - 9, -4, 18, 6, 2), "#cfcde6", null);
	const flag = (x) => c.S(`M${x - 6} -46h12v20l-6 -5l-6 5z`, "#5b3fd6", "#3d28a8", { off: 2 }) + c.F(circ(x, -38, 2.2), YELLOW);
	let cren = ""; for (let x = -X - 9; x < X + 6; x += 12) cren += `M${n(x)} -64v-7h6v7z`;
	return sh(-X, 1, 11) + sh(X, 1, 11) + post(-X) + post(X)
		+ c.S(`M${-X - 11} -50v-14h${w + 22}v14h${-(X - 6)}q${-6 - (X - 6) * 0} -11 ${-12} -11t-12 11z`.replace(/q-6 -11 -12 -11t-12 11z/, `q${-(X - 13)} -10 ${-(2 * X - 12) / 2 - 0} -10t${-(2 * X - 12) / 2} 10z`), CREAM, "#cfcde6", { off: 3 })
		+ c.S(cren, CREAM, null) + flag(-X) + flag(X)
		+ c.S(`M-11 -70l-3 -15l7 6l7 -10l7 10l7 -6l-3 15z`, YELLOW, YELLOW_D, { off: 2 }) + c.F(circ(0, -76, 1.8), RED);
}
/** Far mountain (no line). */
export const peak = (a, b, w = 120, h = 70) => `<path d="M${-w / 2} 0L${-w * 0.12} ${-h}q${w * 0.06} ${-h * 0.08} ${w * 0.12} 0L${w / 2} 0z" fill="${a}"/><path d="M${-w * 0.12} ${-h}q${w * 0.06} ${-h * 0.08} ${w * 0.12} 0l${w * 0.1} ${h * 0.26}l${-w * 0.08} ${-h * 0.06}l${-w * 0.06} ${h * 0.1}l${-w * 0.07} ${-h * 0.1}l${-w * 0.08} ${h * 0.08}z" fill="${b}"/>`;
/** Bird in flight: one stroke. */
export const bird = (x, y, s = 1, col = INK) => `<path d="M${n(x - 7 * s)} ${n(y)}q${n(3.5 * s)} ${n(-5 * s)} ${n(7 * s)} 0q${n(3.5 * s)} ${n(-5 * s)} ${n(7 * s)} 0" fill="none" stroke="${col}" stroke-width="${IN}"/>`;
/** A stroke with the ink contour round it (pier, causeway, cable). */
export const tube = (d, w, col, extra = "") => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w + OUT * 2)}" ${extra}/><path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}" ${extra}/>`;
/** Cross lines along a stroke (planks, setts). */
export const planks = (d, w, col, gap = 9) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}" stroke-dasharray="1.6 ${gap}" stroke-linecap="butt"/>`;
export { rr, ell, circ };
