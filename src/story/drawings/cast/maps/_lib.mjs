/* Shared parts for the three Symbol Squad maps: colour, the line rule, scenery props, path, stops, UI.
   Line rule ON SCREEN: contour 2.2px, inner 1.5px. Every prop is drawn in its own units and placed with put(x, y, s, fn):
   the context it gets carries line widths already divided by s, so a scaled prop still lands on 2.2 / 1.5. */
import { INK, CREAM, RED, YELLOW, PINK, BLUE, ORANGE, GREEN, SYMBOL_ART, getBadgeSvg, kid, text, word, badge } from "../../../kit";
import { actor, startFrame } from "../stage.mjs";
import { setLine } from "../ink.mjs";
import slice from "../rigs/slice.mjs"; import dizzy from "../rigs/dizzy.mjs"; import flick from "../rigs/flick.mjs"; import twins from "../rigs/twins.mjs"; import iris from "../rigs/iris.mjs"; import zap from "../rigs/zap.mjs"; import king from "../rigs/king.mjs";
/** For figures shown small: arms and legs 1.7x wider with the same contour, so they keep their colour instead of going black. Rigs are untouched. */
export const chunky = (svg, k = 1.7) => svg.replace(/(<path d="([^"]+)" fill="none" stroke="#081732" stroke-width=")([\d.]+)(" stroke-linecap="round"\/><path d="\2" fill="none" stroke="[^"]+" stroke-width=")([\d.]+)(")/g, (m, a, d, A, b, B, c) => { const w = (+A + +B) / 2 * k, o = (+A - +B) / 2; return a + n(w + o) + b + n(Math.max(1, w - o)) + c; });
/** The same rig, drawn for the map. */
export const mapRig = (rig) => ({ ...rig, id: rig.id + "-map", draw: (p) => chunky(rig.draw(p)) });
export const HERO = mapRig(slice), BOSSES = [dizzy, flick, twins, iris, zap, king].map(mapRig);
export { INK, CREAM, RED, YELLOW, PINK, BLUE, ORANGE, GREEN };
export const OUT = 2.2, IN = 1.5;
export const n = (v) => +(+v).toFixed(2);
const h2 = (c) => { if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); };
export const mix = (a, b, t) => { const A = h2(a), B = h2(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export const WORLDS = [
	{ id: "donut", name: "Donut dash", sym: 30, badge: "spin", task: "Skate the rink", base: "#ff9ccb", lite: "#ffc4e0", dark: "#e0609f", pale: "#ffe4f1", deep: "#a8336f" },
	{ id: "flame", name: "Flame camp", sym: 47, badge: "blink", task: "Light the fire", base: "#f9a93a", lite: "#fcc66a", dark: "#e07a1f", pale: "#fee7bd", deep: "#9c4a12" },
	{ id: "cherry", name: "Cherry pair", sym: 33, badge: "swap", task: "Fill the basket", base: "#7fcf62", lite: "#a6e07f", dark: "#3fa35a", pale: "#dcf4c9", deep: "#017a71" },
	{ id: "eye", name: "Eye tower", sym: 7, badge: "spotlight", task: "Dodge the lights", base: "#3f6fe8", lite: "#6f97f5", dark: "#2548b8", pale: "#c9d9ff", deep: "#16277a" },
	{ id: "power", name: "Power plant", sym: 46, badge: "jitter", task: "Flip the switch", base: "#35bfb1", lite: "#7adbd0", dark: "#149488", pale: "#c8f1eb", deep: "#0a5f63" },
	{ id: "crown", name: "Crown castle", sym: 42, badge: "spin", badges: ["spin", "swap", "jitter"], task: "Face the King", base: "#f6c93a", lite: "#fbe07a", dark: "#e39a12", pale: "#fdf1c0", deep: "#b3331f" },
];

let uid = 0;
export const resetIds = () => { uid = 0; };
const circ = (cx, cy, r) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`;
const ell = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;
export { circ, ell };

/** A drawing context for a prop scaled by s. tint/amt wash every colour toward one hue (locked or far away). far: no contour at all. */
export function mk(s = 1, { tint = "#ffffff", amt = 0, far = false, inkTint } = {}) {
	const k = (c) => (amt ? mix(c, tint, amt) : c);
	const ink = far ? "none" : INK; // ONE RULE: every contour is the navy ink, open or locked. Far layers have no line at all.
	const o = far ? 0 : n(OUT / s), i = n(IN / s);
	const c = { s, k, ink, o, i, far };
	/** Filled shape with a shade on the lower right (the base fill is redrawn shifted up-left inside a clip), then the contour. */
	c.S = (d, fill, dark, { off = 3, line = true, rule = "", lite } = {}) => {
		const id = `m${++uid}`, er = rule ? ` clip-rule="${rule}" fill-rule="${rule}"` : "";
		let out = "";
		if (dark) out += `<clipPath id="${id}"><path d="${d}"${er}/></clipPath><path d="${d}" fill="${k(dark)}"${er}/><g clip-path="url(#${id})"><path d="${d}" fill="${k(fill)}"${er} transform="translate(${-off} ${-off})"/>${lite ?? ""}</g>`;
		else out += `<path d="${d}" fill="${k(fill)}"${er}/>`;
		if (line && !far) out += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${o}"${er}/>`;
		return out;
	};
	c.F = (d, fill, op = 1) => `<path d="${d}" fill="${k(fill)}"${op === 1 ? "" : ` opacity="${op}"`}/>`;
	c.L = (d, wd = i, col) => (far && !col ? "" : `<path d="${d}" fill="none" stroke="${col ? k(col) : ink}" stroke-width="${n(wd)}"/>`);
	return c;
}
/** Place a prop: base centre at x, y, scale s (negative flip = mirrored). */
export const put = (x, y, s, fn, opt = {}) => `<g transform="translate(${n(x)} ${n(y)}) scale(${opt.flip ? -s : s} ${s})">${fn(mk(s, opt), opt)}</g>`;
/** One of the game's own symbols as a small detail. */
export const sym = (id, x, y, size, rot = 0, op = 1) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${rot})"${op === 1 ? "" : ` opacity="${op}"`}>${SYMBOL_ART[id].replace(/width="108" height="108"/, `x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}"`)}</g>`;
export const bdg = (kind, x, y, size) => getBadgeSvg(kind).replace("<svg ", `<svg x="${n(x - size / 2)}" y="${n(y - size / 2)}" width="${size}" height="${size}" `);

/* ---------- scenery. Each prop: base centre at 0,0, grows up (negative y), about 100 units tall. Light from the upper left. ---------- */
const wavy = (cx, cy, r, amp, lobes, ph = 0) => { let d = ""; const N = lobes * 2; for (let j = 0; j <= N; j++) { const a = ph + j / N * Math.PI * 2, rr = r + (j % 2 ? amp : -amp), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (!j) d = `M${n(x)} ${n(y)}`; else { const am = a - Math.PI / N, rc = (r + (j % 2 ? -amp : amp) * 0) / Math.cos(Math.PI / N) + (j % 2 ? 0 : 0); d += `Q${n(cx + Math.cos(am) * rc)} ${n(cy + Math.sin(am) * rc)} ${n(x)} ${n(y)}`; } } return d + "z"; };
export const blob = wavy;

/** Giant donut standing on a chequered stage, a mirror ball hanging in the hole. */
export function donutArch(c) {
	const cy = -60, ring = circ(0, cy, 46) + circ(0, cy, 14), frost = wavy(0, cy, 37, 2.6, 9, 0.3) + circ(0, cy, 20.5);
	const spr = [[-27, -80, 40, BLUE], [-12, -91, -20, YELLOW], [10, -90, 60, CREAM], [27, -78, 10, "#017a71"], [31, -58, 80, YELLOW], [26, -40, -40, BLUE], [8, -31, 20, CREAM], [-12, -32, 70, "#017a71"], [-29, -44, -30, YELLOW], [-32, -62, 85, CREAM]];
	let s = "";
	// stage
	s += c.S(`M-34 0v-9q0-4 4-4h60q4 0 4 4v9z`, CREAM, "#d9d6cc", { off: 2 });
	for (let j = 0; j < 6; j++) s += c.F(`M${-30 + j * 10 + (j % 2 ? 0 : 0)} ${j % 2 ? -6.5 : -11.5}h10v5h-10z`, BLUE);
	s += c.L(`M-34 0v-9q0-4 4-4h60q4 0 4 4v9z`, c.o);
	s += c.S(ring, "#f8ae05", "#d98300", { off: 4, rule: "evenodd" });
	s += c.S(frost, "#ffbcdd", "#f58cc0", { off: 3.5, rule: "evenodd", line: false });
	if (!c.far) s += `<path d="${frost}" fill="none" stroke="${c.ink}" stroke-width="${c.i}" fill-rule="evenodd"/>`;
	for (const [x, y, r, col] of spr) s += `<path d="M-3.2 0h6.4" transform="translate(${x} ${y}) rotate(${r})" stroke="${c.k(col)}" stroke-width="3.4" fill="none"/>`;
	s += `<path d="M-30 -72a33 33 0 0 1 14 -18" fill="none" stroke="${c.k("#fff")}" stroke-width="3" opacity=".85"/>`;
	// mirror ball
	s += c.L(`M0 ${cy - 14}v7`, c.i);
	s += c.S(circ(0, cy + 1, 8), "#dfe9ff", "#9fb8ee", { off: 2.4 });
	if (c.s >= 0.9) s += c.L(`M-7.500 ${cy - 1}q7.500 4 15 0M-6 ${cy + 5}q6 3 12 0M0 ${cy - 7}v16M-4 ${cy - 6}q-3 7 0 14M4 ${cy - 6}q3 7 0 14`, c.i * 0.7);
	else s += c.F(circ(-2.5, cy - 1.5, 2.2), "#fff");
	return s;
}
/** The rink: a giant donut lying flat (seen from the front and above), a mirror ball on a pole in the hole. About 120 wide, 40 high + pole. */
export function donutRink(c, { ball = true } = {}) {
	const top = ell(0, -14, 60, 30), side = `M-60 -14v12a60 30 0 0 0 120 0v-12z`;
	let s = c.S(side, "#e39a12", "#c47a00", { off: 4 });
	s += c.S(top, "#f8ae05", null, { line: false });
	// frosting with a wavy rim, flattened
	const N = 22; let f = ""; for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, rr = j % 2 ? 1 : 0.9, x = Math.cos(a) * 54 * rr, y = -15 + Math.sin(a) * 26 * rr; if (!j) f = `M${n(x)} ${n(y)}`; else { const am = a - Math.PI / N, rc = 1.0; f += `Q${n(Math.cos(am) * 56 * rc)} ${n(-15 + Math.sin(am) * 27 * rc)} ${n(x)} ${n(y)}`; } }
	s += c.S(f + "z", "#ffbcdd", "#f58cc0", { off: 3, line: false }) + c.L(f + "z", c.i);
	s += c.L(top, c.o);
	// the hole: inner wall, then the floor
	const id = `h${++uid}`;
	s += `<clipPath id="${id}"><path d="${ell(0, -15, 20, 9.5)}"/></clipPath>` + c.F(ell(0, -15, 20, 9.5), "#c47a00") + `<g clip-path="url(#${id})">${c.F(ell(0, -9, 20, 9.5), "#fff")}</g>` + c.L(ell(0, -15, 20, 9.5), c.i);
	const spr = [[-40, -18, 30, BLUE], [-30, -30, -20, YELLOW], [-8, -35, 50, "#fff"], [16, -33, -30, "#017a71"], [36, -24, 20, YELLOW], [42, -10, 70, BLUE], [22, 2, -15, "#fff"], [-4, 6, 40, "#017a71"], [-28, 0, -40, YELLOW], [-44, -6, 80, "#fff"]];
	for (const [x, y, r, col] of spr) s += `<path d="M-3 0h6" transform="translate(${x} ${y}) rotate(${r})" stroke="${c.k(col)}" stroke-width="3" fill="none"/>`;
	s += `<path d="M-46 -24q8 -9 22 -12" fill="none" stroke="#fff" stroke-width="2.6" opacity=".8"/>`;
	if (ball) {
		s += c.L(`M0 -10v-44`, c.o);
		s += c.S(circ(0, -62, 10), "#eaf1ff", "#a9bff0", { off: 2.6 });
		s += c.L(`M-9.300 -64q9.300 5 18.600 0M-8 -57q8 4 16 0M0 -72v20M-5 -70.500q-4 8.500 0 17M5 -70.500q4 8.500 0 17`, c.i * 0.7);
	}
	return s;
}
/** A roller skate, for close-up corners. */
export function skate(c) {
	let s = "";
	s += c.S(circ(-13, -7, 7), YELLOW, "#e0a800", { off: 2 }) + c.S(circ(13, -7, 7), YELLOW, "#e0a800", { off: 2 });
	s += c.F(circ(-13, -7, 2.2), INK) + c.F(circ(13, -7, 2.2), INK);
	s += c.S(`M-24 -14v-6q0-3 3-3h3v-26q0-4 4-4h10q4 0 4 4v15q0 5 6 7l10 3q7 2 7 9v1q0 3-3 3h-41q-3 0-3-3z`, "#fff", "#cfe0ff", { off: 3 });
	s += c.F(`M-24 -14v-5h47v5q0 3-3 3h-41q-3 0-3-3z`, "#ff6fae");
	s += c.L(`M-24 -19h47`, c.i) + c.L(`M-11 -44h8M-11 -37h8M-11 -30h9`, c.i, "#ff6fae") + c.L(`M-24 -14v-6q0-3 3-3h3v-26q0-4 4-4h10q4 0 4 4v15q0 5 6 7l10 3q7 2 7 9v1q0 3-3 3h-41q-3 0-3-3z`, c.o);
	return s;
}
/** Campfire: three-tone flame on crossed logs. */
export function campfire(c) {
	let s = "";
	s += c.S(`M-30 -3l52 -15q5 -1 6 3l1 3q1 4-4 6l-52 15q-5 1-6-3l-1-3q-1-4 4-6z`, "#b5651d", "#8a4410", { off: 2.5 });
	s += c.S(`M30 -3l-52 -15q-5 -1 -6 3l-1 3q-1 4 4 6l52 15q5 1 6-3l1-3q1-4-4-6z`, "#c9782b", "#8a4410", { off: 2.5 });
	const fl = `M-2 -96c4 14 22 22 24 46c1 8-1 12-3 16c-1-8-4-13-9-16c2 12-2 20-4 24c14-2 22-12 22-12c-2 18-14 28-28 28s-28-10-28-28c0-12 7-18 11-26c2 6 4 9 8 11c-4-16 6-28 7-43z`;
	s += c.S(`M-2 -98c6 16 26 26 26 52c0 6-1 10-2 13c3-3 5-7 6-10c4 22-10 37-28 37s-30-13-30-31c0-13 8-20 12-29c2 6 4 9 8 11c-3-15 6-28 8-43z`, "#f16932", "#d1451a", { off: 4 });
	s += c.F(`M-1 -62c3 10 15 15 15 30c0 12-7 20-15 20s-17-7-17-19c0-8 4-12 7-17c1 3 3 5 5 6c-1-8 4-13 5-20z`, "#f8ae05");
	s += c.F(`M-1 -38c2 6 8 9 8 16c0 6-4 10-8 10s-9-4-9-10c0-5 3-7 5-10c0 2 1 3 2 3c0-3 1-6 2-9z`, "#f9d744");
	return s;
}
export function tent(c, { a = "#f16932", b = CREAM } = {}) {
	let s = "";
	s += c.S(`M-38 0l34 -58q4 -6 8 0l34 58z`, a, mix(a, "#5a1500", 0.28), { off: 4 });
	s += c.F(`M-21 0l21 -38l-8 38zM20 0l-14 -30l4 30z`, b, 0.9);
	s += c.F(`M-9 0q2 -22 9 -38q7 16 9 38z`, "#5b2408");
	s += c.L(`M0 -61v-12`, c.o) + c.S(`M0 -73l13 5l-13 5z`, YELLOW);
	s += c.L(`M-38 0l34 -58q4 -6 8 0l34 58z`, c.o);
	return s;
}
export function pine(c, { a = "#1f8f6a", b = "#0f6a55" } = {}) {
	let s = c.S(`M-5 0v-14h10v14z`, "#9a5a1c", "#6e3d0e", { off: 2 });
	s += c.S(`M0 -100q3 0 5 4l14 26q2 4-3 4h-3l16 26q3 5-3 5h-4l16 22q3 5-3 5h-70q-6 0-3-5l16-22h-4q-6 0-3-5l16-26h-3q-5 0-3-4l14-26q2-4 5-4z`, a, b, { off: 5 });
	s += c.L(`M-4 -66q6 3 12 1M-8 -35q9 4 18 1`, c.i, b);
	return s;
}
export function mesa(c, { a = "#e5863a", b = "#b9571c" } = {}) {
	let s = c.S(`M-46 0l8 -52q1 -6 7 -6h18l3 -14q1 -5 6 -5h22q5 0 6 5l4 26h8q5 0 6 5l6 41z`, a, b, { off: 6 });
	s += c.L(`M-36 -40h20M-2 -58h24M8 -30h22M-30 -18h14`, c.i, b);
	return s;
}
/** Round orchard tree with cherries. */
export function cherryTree(c, { a = "#3fa35a", b = "#1f7d52" } = {}) {
	let s = c.S(`M-6 0q2 -18 -1 -34h14q-3 16 -1 34z`, "#a8631f", "#7a4310", { off: 2.5 });
	s += c.S(`M-8 -30c-18 4 -34 -8 -30 -24c-10 -12 0 -30 14 -30c2 -14 22 -22 34 -12c14 -6 30 6 26 20c12 8 10 28 -6 32c-4 12 -22 16 -30 8c-2 4 -6 6 -8 6z`, a, b, { off: 6 });
	s += `<path d="M-26 -68q2 -10 12 -14" fill="none" stroke="${c.k("#a6e07f")}" stroke-width="3" opacity=".9"/>`;
	for (const [x, y] of [[-18, -50], [-2, -72], [14, -52], [22, -76], [-2, -40]]) s += c.F(circ(x, y, 4.2), "#f16932") + c.F(circ(x - 1.2, y - 1.4, 1.2), "#fff", 0.8);
	return s;
}
/** The pair: two giant cherries on a bent stem with a leaf. */
export function cherryPair(c) {
	let s = "";
	s += c.L(`M-22 -36q0 -40 30 -62M22 -30q-2 -40 -14 -68`, c.o * 1.6, "#1f7d52");
	s += c.S(`M8 -98q18 -16 40 -8q-14 18 -40 8z`, "#3fa35a", "#1f7d52", { off: 3 }) + c.L(`M12 -98q14 -6 30 -6`, c.i, "#1f7d52");
	s += c.S(circ(22, -26, 24), "#f16932", "#c9401a", { off: 5 }) + c.S(circ(-22, -28, 26), "#f47a45", "#d1451a", { off: 5 });
	s += `<path d="M-40 -36a20 20 0 0 1 10 -13" fill="none" stroke="#fff" stroke-width="3.4" opacity=".85"/><path d="M8 -34a17 17 0 0 1 7 -10" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>`;
	return s;
}
export function fence(c, { w = 60 } = {}) {
	let s = c.L(`M${-w / 2} -9h${w}M${-w / 2} -17h${w}`, c.i * 1.6, "#fff");
	for (let x = -w / 2 + 4; x <= w / 2 - 4; x += 10) s += c.S(`M${x - 3} 0v-21l3 -4l3 4v21z`, "#fff", "#d6e6d0", { off: 1.5 });
	return s;
}
export function basket(c) {
	let s = c.L(`M-18 -20q18 -34 36 0`, c.o * 1.5, "#a8631f");
	for (const [x, y] of [[-10, -24], [0, -28], [10, -24], [-3, -20], [6, -19]]) s += c.S(circ(x, y, 6), "#f16932", "#c9401a", { off: 1.6 });
	s += c.S(`M-22 -20h44l-5 18q-1 2-3 2h-28q-2 0-3-2z`, "#e2a14a", "#b5701f", { off: 3 });
	s += c.L(`M-17 -13h34M-14 -6h28M-8 -20l3 20M8 -20l-3 20`, c.i, "#8a4f14");
	return s;
}
/** Watchtower with a big eye on top. Beams are drawn separately (beam) so they can sit behind other scenery. */
export function eyeTower(c) {
	let s = "";
	s += c.S(`M-17 0l5 -76h24l5 76z`, "#5d86f0", "#2f55c4", { off: 6 });
	s += c.F(`M-13.800 -48h27.600l.900 13h-29.400zM-15.800 -17h31.600l.700 10h-33z`, "#f4f2eb", 0.92);
	s += c.S(`M-5 0v-10q0-5 5-5t5 5v10z`, "#16277a");
	s += c.F(`M-4 -68h8v9h-8z`, YELLOW) + c.F(`M-4 -31h8v9h-8z`, YELLOW);
	s += c.L(`M-17 0l5 -76h24l5 76z`, c.o);
	s += c.S(`M-22 -76h44l-4 -8h-36z`, "#16277a", null);
	// lashes
	s += c.L(`M0 -118v-9M-14 -115l-4 -8M14 -115l4 -8M-26 -108l-7 -6M26 -108l7 -6`, c.o);
	s += c.S(`M-34 -100q34 -30 68 0q-34 30 -68 0z`, "#fff", "#cfdcf7", { off: 4 });
	s += c.S(circ(0, -100, 11.5), "#2d76ff", "#1b4fc9", { off: 3 });
	s += c.F(circ(0, -100, 5.5), INK) + c.F(circ(-3.500, -103.500, 2.6), "#fff");
	return s;
}
/** A searchlight cone from 0,0 pointing up, len long. No line, see-through. */
export const beam = (x, y, ang, len, spread, col = "#fff3a6", op = 0.42) => `<path d="M0 0L${n(-spread)} ${-len}A${n(spread)} ${n(spread * 0.35)} 0 0 1 ${n(spread)} ${-len}z" fill="${col}" opacity="${op}" transform="translate(${n(x)} ${n(y)}) rotate(${ang})"/>`;
export function house(c, { a = "#6f97f5", roof = "#16277a", lit = YELLOW } = {}) {
	let s = c.S(`M-16 0v-24h32v24z`, a, mix(a, "#0b1a5a", 0.3), { off: 3 });
	s += c.S(`M-20 -24l20 -18l20 18z`, roof, null);
	s += c.F(`M-10 -18h8v9h-8zM3 -18h8v9h-8z`, lit);
	return s;
}
export function moon(c) {
	return c.S(`M10 -34a22 22 0 1 0 14 34a18 18 0 1 1 -14 -34z`, "#fff3a6", "#f0d264", { off: 3 });
}
/** Power plant: two cooling towers, a control block with a bolt sign. Steam is separate (cloud). */
export function plant(c) {
	let s = "";
	const tw = (x, sc) => { const p = `M${x - 20 * sc} 0q${7 * sc} ${-36 * sc} ${4 * sc} ${-72 * sc}h${32 * sc}q${-3 * sc} ${36 * sc} ${4 * sc} ${72 * sc}z`; return c.S(p, "#f4f2eb", "#c9d8d4", { off: 6 }) + c.F(`M${x - 16.200 * sc} ${-72 * sc}h${32.400 * sc}l${-0.500 * sc} ${12 * sc}h${-31.400 * sc}z`, "#f16932") + c.L(`M${x - 14.200 * sc} ${-40 * sc}h${28.400 * sc}`, c.i, "#9fbdb7") + c.L(p, c.o); };
	s += tw(26, 0.86) + tw(-18, 1.12);
	s += c.S(`M2 0v-30q0-3 3-3h40q3 0 3 3v30z`, "#149488", "#0a5f63", { off: 4 });
	s += c.F(`M8 -25h8v8h-8zM34 -25h8v8h-8z`, YELLOW);
	s += c.S(`M28 -31l-9 15h6l-3 12l11 -17h-6z`, YELLOW, null, { line: true });
	return s;
}
export function pylon(c) {
	const d = `M-14 0l9 -78h10l9 78M-22 -58h44M-17 -40h34M-12 -22l22 -18M12 -22l-22 -18M-7 -58l12 -20M7 -58l-12 -20`;
	if (c.far) return `<path d="${d}" fill="none" stroke="${c.k("#149488")}" stroke-width="5"/>`;
	let s = `<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${n(3.4 + c.o * 2)}"/><path d="${d}" fill="none" stroke="${c.k("#7adbd0")}" stroke-width="3.400"/>`;
	s += c.S(circ(-22, -58, 3.4), YELLOW) + c.S(circ(22, -58, 3.4), YELLOW);
	return s;
}
export function bolt(c, { a = YELLOW, b = "#e0a800" } = {}) {
	return c.S(`M8 -60l-26 34h14l-6 26l28 -38h-15z`, a, b, { off: 3 });
}
/** Crown castle: a keep that wears a crown, two turrets with red roofs, a wall with a gate. */
export function castle(c) {
	let s = "";
	const gold = "#f9d744", gd = "#e39a12", red = "#f16932", rd = "#b3331f", stone = "#fdf1c0", sd = "#ecd389";
	// turrets
	for (const x of [-38, 38]) {
		s += c.S(`M${x - 11} 0v-58h22v58z`, stone, sd, { off: 4 });
		s += c.F(`M${x - 3} -44h6v10h-6z`, rd);
		s += c.S(`M${x - 15} -58l15 -30l15 30z`, red, rd, { off: 4 });
		s += c.L(`M${x} -88v-12`, c.o) + c.S(`M${x} -100l${x < 0 ? -12 : 12} 4.500l${x < 0 ? 12 : -12} 4.500z`, x < 0 ? "#2d76ff" : "#2d76ff");
	}
	// wall
	s += c.S(`M-30 0v-34h6v-6h8v6h8v-6h16v6h8v-6h8v6h6v34z`, stone, sd, { off: 4 });
	// keep
	s += c.S(`M-19 0v-70h38v70z`, "#fff7d6", sd, { off: 5 });
	s += c.S(`M-9 0v-18q0-9 9-9t9 9v18z`, rd, "#7d1d10", { off: 2.5 });
	s += c.F(`M-11 -56h7v11h-7zM4 -56h7v11h-7z`, rd);
	// the crown on the keep
	s += c.S(`M-25 -70l-4 -30l14 12l15 -22l15 22l14 -12l-4 30z`, gold, gd, { off: 4 });
	s += c.F(`M-25 -70l-1 -7h52l-1 7z`, red) + c.L(`M-26 -77h52`, c.i);
	s += c.L(`M-25 -70l-4 -30l14 12l15 -22l15 22l14 -12l-4 30z`, c.o);
	s += c.S(circ(-29, -102, 4), red) + c.S(circ(29, -102, 4), red) + c.S(circ(0, -113, 4.6), "#ffbcdd");
	s += c.F(circ(0, -84, 3), "#2d76ff");
	return s;
}
export function cloud(c, { a = "#fff", b = "#dfe8f5" } = {}) {
	return c.S(`M-34 0q-12 0 -12 -10t13 -10q2 -14 17 -14q10 0 14 8q5 -4 12 -3q11 2 11 12q10 0 10 9t-10 8z`, a, b, { off: 3.5 });
}
export function bush(c, { a = "#3fa35a", b = "#1f7d52" } = {}) {
	return c.S(`M-30 0q-10 0 -8 -10q2 -8 10 -8q0 -12 13 -12q8 0 11 6q6 -4 13 0q6 4 4 11q9 1 8 8q-1 5 -7 5z`, a, b, { off: 4 });
}
export function rock(c, { a = "#e5863a", b = "#b9571c" } = {}) {
	return c.S(`M-20 0q-6 0 -4 -6l5 -12q2 -4 6 -4h12q4 0 6 3l10 13q3 6 -3 6z`, a, b, { off: 3 });
}
export const sparkle = (x, y, r, col = "#fff", op = 1) => `<path d="M${n(x)} ${n(y - r)}q${n(r * 0.18)} ${n(r * 0.82)} ${n(r)} ${n(r)}q${n(-r * 0.82)} ${n(r * 0.18)} ${n(-r)} ${n(r)}q${n(-r * 0.18)} ${n(-r * 0.82)} ${n(-r)} ${n(-r)}q${n(r * 0.82)} ${n(-r * 0.18)} ${n(r)} ${n(-r)}z" fill="${col}"${op === 1 ? "" : ` opacity="${op}"`}/>`;

/* ---------- path and stops ---------- */
/** Smooth path through points (Catmull-Rom to bezier). */
export function through(pts, t = 0.5) {
	let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
		d += `C${n(p1[0] + (p2[0] - p0[0]) * t / 3)} ${n(p1[1] + (p2[1] - p0[1]) * t / 3)} ${n(p2[0] - (p3[0] - p1[0]) * t / 3)} ${n(p2[1] - (p3[1] - p1[1]) * t / 3)} ${n(p2[0])} ${n(p2[1])}`;
	}
	return d;
}
/** Sample a smooth polyline so that stops can be spaced along it. Returns points with running length. */
export function sample(pts, t = 0.5, per = 24) {
	const out = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
		const c1 = [p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3], c2 = [p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3];
		for (let j = i ? 1 : 0; j <= per; j++) { const u = j / per, v = 1 - u; out.push([v * v * v * p1[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p2[0], v * v * v * p1[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p2[1]]); }
	}
	let L = 0; out[0][2] = 0; for (let i = 1; i < out.length; i++) { L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i][2] = L; }
	return out;
}
export const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${n(p[0])} ${n(p[1])}`).join("");
/** The road: walked part is a solid cream band with a contour; the part ahead is a row of pale dots. sq squashes dots for ground seen at an angle. */
export function road(samples, uptoLen, { width = 9, sq = 1, dot = 3, gap = 11, walked = "#fff7d6", ahead = "#fff7d6", shadow = "rgba(8,23,50,.22)", band = false } = {}) {
	const a = samples.filter((p) => p[2] <= uptoLen + 0.01), total = samples[samples.length - 1][2];
	let s = "";
	if (band) { const rest = samples.filter((p) => p[2] >= uptoLen - 0.01); if (rest.length > 1) { const d = poly(rest); s += `<path d="${d}" fill="none" stroke="${mix(INK, ahead, 0.5)}" stroke-width="${width + OUT * 2}"/><path d="${d}" fill="none" stroke="${ahead}" stroke-width="${width}"/>`; } }
	else
	// dots ahead
	for (let L = Math.ceil((uptoLen + gap * 0.6) / gap) * gap; L < total; L += gap) { let i = samples.findIndex((p) => p[2] >= L); if (i < 0) break; const p = samples[i]; s += `<ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${dot}" ry="${n(dot * sq)}" fill="${ahead}" stroke="${INK}" stroke-width="${IN}" />`; }
	if (a.length > 1) { const d = poly(a); s += `<path d="${d}" fill="none" stroke="${shadow}" stroke-width="${width + OUT * 2}" transform="translate(0 3)"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + OUT * 2}"/><path d="${d}" fill="none" stroke="${walked}" stroke-width="${width}"/>`; }
	return s;
}
/** A level stop. state: done | now | next (open, not played) | locked. boss stops carry the world's own symbol. sq flattens it onto angled ground. */
export function stop(x, y, { state = "locked", boss = false, world, num = 1, sq = 1, r, big = false } = {}) {
	const R = r ?? (boss ? 14 : 9.5), col = world.base;
	let s = "";
	const disc = (rr, fill, line = INK, lw = OUT) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rr)}" ry="${n(rr * sq)}" fill="${fill}" stroke="${line}" stroke-width="${lw}"/>`;
	const depth = R < 9 ? 2 : 3;
	if (state === "now") {
		s += big ? `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(R + 4)}" ry="${n((R + 4) * sq)}" fill="none" stroke="#fff" stroke-width="2.600"><animate attributeName="rx" values="${n(R + 3)};${n(R + 9)};${n(R + 3)}" dur="1.6s" repeatCount="indefinite"/><animate attributeName="ry" values="${n((R + 3) * sq)};${n((R + 9) * sq)};${n((R + 3) * sq)}" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite"/></ellipse>` : `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(R + 10)}" ry="${n((R + 10) * sq)}" fill="#fff" opacity=".4"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(R + 5.5)}" ry="${n((R + 5.5) * sq)}" fill="none" stroke="#fff" stroke-width="2.2"/>`;
	}
	// coin edge (soft, tinted) then the face
	s += `<ellipse cx="${n(x)}" cy="${n(y + depth)}" rx="${n(R)}" ry="${n(R * sq)}" fill="${state === "locked" ? mix(col, INK, 0.45) : INK}" stroke="${state === "locked" ? mix(col, INK, 0.45) : INK}" stroke-width="${OUT}"/>`;
	if (state === "done" && big) { s += disc(R, "#fff7d6"); if (!boss) s += `<path d="M${n(x - 6)} ${n(y)}l4.500 4l8 -8.500" fill="none" stroke="#017a71" stroke-width="3.400"/>`; }
	else if (state === "done") { s += disc(R, YELLOW); s += boss ? "" : `<path d="M${n(x - 4)} ${n(y + 0.300)}l3 3l5.500 -6.500" fill="none" stroke="${INK}" stroke-width="2.2" transform="translate(0 ${n((1 - sq) * 0.5)})"/>`; }
	else if (state === "now") { s += disc(R, RED); }
	else if (state === "next") s += disc(R, "#fff");
	else { s += disc(R, mix(col, "#ffffff", 0.72), mix(col, INK, 0.45)); if (big && !boss) s += `<g transform="translate(${n(x)} ${n(y - 0.5)})" opacity=".6"><rect x="-4.500" y="-1.500" width="9" height="6.500" rx="1.600" fill="${INK}"/><path d="M-2.600 -1.500v-2a2.600 2.600 0 0 1 5.200 0v2" fill="none" stroke="${INK}" stroke-width="1.700"/></g>`; }
	if (boss) { const z = R * 1.36; s += sym(world.sym, x, y - (sq < 1 ? 1 : 0), z * (state === "locked" ? 0.94 : 1), 0, state === "locked" ? 0.55 : 1); }
	else if (state === "now" || state === "next") s += `<text x="${n(x)}" y="${n(y + (big ? 4.8 : Math.min(4.2, R * 0.42)))}" text-anchor="middle" font-family="var(--font-kid-games)" font-size="${big ? 14 : n(Math.min(state === "now" ? 12.5 : 11, R * 1.2))}" fill="${state === "now" ? "#fff" : INK}">${num}</text>`;
	return s;
}
/** Placeholder for the hero (redrawn by someone else): a 70px map pin with Slice in it. x, y is where the feet go. */
export function heroPin(x, y) {
	return `<g transform="translate(${n(x)} ${n(y)})"><path d="M0 -3c-7 -16 -24 -24 -24 -43a24 24 0 0 1 48 0c0 19 -17 27 -24 43z" fill="${INK}" opacity=".2" transform="translate(3 2)"/><path d="M0 -3c-7 -16 -24 -24 -24 -43a24 24 0 0 1 48 0c0 19 -17 27 -24 43z" fill="#fff" stroke="${INK}" stroke-width="${OUT}"/><circle cx="0" cy="-46" r="18.500" fill="${YELLOW}" stroke="${INK}" stroke-width="${IN}" stroke-dasharray="3.500 3.500"/>${sym(38, 0, -45.500, 27)}</g>`;
}
/** A tiny name tag. Sits in open space only. */
export function tag(x, y, label, { fill = "#fff", color = INK, size = 9.5, lock = false, op = 1 } = {}) {
	const w = label.length * size * 0.74 + 14 + (lock ? 9 : 0), h = size + 7;
	return `<g opacity="${op}"><rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(h / 2)}" fill="${fill}" stroke="${color}" stroke-width="${IN}"/>${lock ? `<g transform="translate(${n(x - w / 2 + 9)} ${n(y)})"><rect x="-3.200" y="-1" width="6.400" height="5" rx="1.200" fill="${color}"/><path d="M-1.900 -1v-1.600a1.900 1.900 0 0 1 3.800 0v1.600" fill="none" stroke="${color}" stroke-width="1.300"/></g>` : ""}<text x="${n(x + (lock ? 4.5 : 0))}" y="${n(y + size * 0.36)}" text-anchor="middle" font-family="var(--font-kid-games)" font-size="${size}" fill="${color}" letter-spacing="-.1">${label.toUpperCase()}</text></g>`;
}

/* ---------- progress model: stops per world, the last stop of each world is its boss ---------- */
export const LEVELS = [3, 3, 3, 3, 3, 1];
export const PER = 3;
/** First stop index of every world, and the total, for a levels list. */
export const offsets = (levels = LEVELS) => { const o = [0]; levels.forEach((v, i) => o.push(o[i] + v)); return o; };
/** Index of the stop being played, clamped to the last one. */
export const current = (done, level, levels = LEVELS) => { const o = offsets(levels); return Math.min(o[6] - 1, o[Math.min(done, 6)] + (done >= 6 ? 0 : level)); };
/** State of stop j of world w, when `done` worlds are finished and `level` stops of the next one are played. */
export const stateOf = (w, j, done, level = 0) => (w < done ? "done" : w > done ? "locked" : j < level ? "done" : j === level ? "now" : "next");
/** Start of the road: a little flag, so the road never begins with an open end. */
export const startFlag = (x, y) => `<g transform="translate(${n(x)} ${n(y)})"><ellipse cx="0" cy="0" rx="6.500" ry="4" fill="#fff7d6" stroke="${INK}" stroke-width="${OUT}"/><path d="M0 0v-24" stroke="${INK}" stroke-width="${OUT}" fill="none"/><path d="M0 -24l15 5l-15 5z" fill="${RED}" stroke="${INK}" stroke-width="${OUT}"/></g>`;
/** A small bouncing arrow over the stop being played (the game can bob it). */
export const nowMark = (x, y) => `<path d="M${n(x - 6)} ${n(y - 9)}h12l-6 8z" fill="#fff" stroke="${INK}" stroke-width="${IN}"><animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="1.1s" repeatCount="indefinite"/></path>`;
/** Soft contact shadow under a prop or a character. */
export const shadow = (x, y, rx, ry = rx * 0.3, op = 0.2) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${INK}" opacity="${op}"/>`;
/** The cast, as its own layer over a still art(): Slice beside the stop being played, beaten bosses at their landmarks.
    spots = { hero: { x, y, flip }, bosses: [{ x, y, flip }] }. t in seconds. The boss beaten last cheers, the others idle. */
export function castLayer(w, h, spots, done, t = 0, { heroH = 64, bossH = 44, line = 0 } = {}) {
	startFrame();
	const act = (rig, clip, tt, o) => { if (!line) return actor(rig, clip, tt, o); setLine(line * 300 / (3.2 * o.h)); try { return actor(rig, clip, tt, o); } finally { setLine(1); } };
	let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;display:block;overflow:visible">`;
	const list = [];
	for (let i = 0; i < Math.min(done, 6); i++) { const b = spots.bosses[i]; list.push([b.y, shadow(b.x, b.y, bossH * 0.26) + act(BOSSES[i], i === done - 1 ? "cheer" : "idle", t + i * 0.37, { x: b.x, y: b.y, h: (b.h ?? bossH), flip: b.flip ?? 1 })]); }
	const he = spots.hero; list.push([he.y + 0.5, shadow(he.x, he.y, heroH * 0.24) + act(HERO, done >= 6 ? "cheer" : "idle", t, { x: he.x, y: he.y, h: heroH, flip: he.flip ?? 1 })]);
	list.sort((a, b) => a[0] - b[0]);
	return s + list.map((l) => l[1]).join("") + "</svg>";
}

/* ---------- UI in the same fine line ---------- */
const soft = "rgba(8,23,50,.2)";
const ICON = {
	back: `<path d="M19 7L10 16l9 9M11 16h14" fill="none"/>`,
	gear: `<circle cx="16" cy="16" r="4.500" fill="none"/><path d="M16 4.500v4M16 23.500v4M4.500 16h4M23.500 16h4M7.900 7.900l2.800 2.800M21.300 21.300l2.800 2.800M24.100 7.900l-2.800 2.800M10.700 21.300l-2.800 2.800" fill="none"/>`,
};
const ico = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" stroke="${INK}" stroke-width="${n(2.3 * 32 / size)}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${ICON[name]}</svg>`;
const starSvg = (size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" style="display:block;flex:none"><path d="M16 3.500l3.900 8 8.800 1.200-6.400 6.100 1.600 8.700L16 23.300 8.100 27.500l1.600-8.700-6.400-6.100 8.800-1.200z" fill="${YELLOW}" stroke="${INK}" stroke-width="${n(1.8 * 32 / size)}" stroke-linejoin="round"/></svg>`;
const box = (x, y, w, h, html, style = "") => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${html}</div>`;
/** Header: back, star count, settings. */
export function header({ stars = 21, of = 72, y = 54, face = "#fff" } = {}) {
	const btn = `background:${face};border:${OUT}px solid ${INK};box-shadow:0 3px 0 ${soft};display:grid;place-items:center;`;
	return box(16, y, 40, 40, ico("back"), btn + "border-radius:50%") +
		box(147, y + 3, 96, 34, `${starSvg(18)}<span style="font:400 15px var(--font-kid-games);color:${INK};letter-spacing:-.01em;padding-top:1px">${stars}<span style="opacity:.45"> / ${of}</span></span>`, `background:${face};border:${OUT}px solid ${INK};border-radius:17px;box-shadow:0 3px 0 ${soft};display:flex;align-items:center;justify-content:center;gap:6px`) +
		box(334, y, 40, 40, ico("gear"), btn + "border-radius:13px");
}
/** Bottom card: what is next, and Play. */
export function playCard({ world, level = 0, y = 706, done = false, count = PER }) {
	const PER = count;
	const pipsHtml = Array.from({ length: PER }, (_, i) => `<i style="display:block;width:${i === PER - 1 ? 13 : 11}px;height:${i === PER - 1 ? 13 : 11}px;border-radius:50%;border:${IN}px solid ${INK};background:${i < level ? YELLOW : i === level ? RED : "#fff"}"></i>`).join("");
	const thumb = `<div style="position:relative;width:62px;height:62px;flex:none;border-radius:16px;border:${OUT}px solid ${INK};background:${world.lite};display:grid;place-items:center;overflow:hidden"><svg width="62" height="62" viewBox="0 0 62 62" style="position:absolute;inset:0"><path d="M-4 44q18 -12 36 -4t36 -6v40h-72z" fill="${world.base}"/><path d="M-4 54q20 -8 40 -2t34 -6v30h-74z" fill="${world.dark}" opacity=".55"/></svg><svg width="44" height="44" viewBox="-22 -22 44 44" style="position:relative">${sym(world.sym, 0, 0, 42)}</svg></div>`;
	const sub = done ? "All six worlds are yours" : level === PER - 1 ? `Boss` : `Level ${level + 1} of ${PER}`;
	const mid = `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:flex-start"><span style="white-space:nowrap">${kid(world.name, 17, INK, "left")}</span>${`<span style="white-space:nowrap">${text(sub + (done ? "" : " · " + world.task), { size: 11, align: "left", lh: 1.2, color: "#3d4a66" })}</span>`}<div style="display:flex;gap:5px;align-items:center;margin-top:5px">${pipsHtml}<span style="display:flex;align-items:center;gap:3px;margin-left:6px;font:700 10px var(--font-poppins);color:#3d4a66">wins${(world.badges ?? [world.badge]).map((b) => `<span style="display:block;width:20px;height:20px;margin-right:-5px">${getBadgeSvg(b)}</span>`).join("")}</span></div></div>`;
	const play = `<div style="flex:none;width:92px;height:50px;border-radius:15px;background:${RED};border:${OUT}px solid ${INK};box-shadow:0 4px 0 ${INK};display:grid;place-items:center;margin-bottom:4px">${word(done ? "Replay" : "Play", { size: done ? 17 : 22, stroke: 4, wrap: false })}</div>`;
	return box(14, y, 362, 94, thumb + mid + play, `background:#fff;border:${OUT}px solid ${INK};border-radius:24px;box-shadow:0 5px 0 ${soft};display:flex;align-items:center;gap:12px;padding:0 14px 0 14px`) +
		box(128, 829, 134, 5, "", `border-radius:3px;background:${INK};opacity:.85`);
}
export const svgOpen = (w, h, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" style="position:absolute;left:0;top:0;display:block" ${extra}>`;
