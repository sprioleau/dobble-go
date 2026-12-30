/* Battle backdrops for Noodle bay and Copycat studio, 390 x 844, the same layout as backdrops.mjs: feet at y 306, ledge y 294 to 324, checked ground below.
   backdrop(key, { wide }) -> svg string. key: "noodle" | "studio". wide: true draws the same picture carried on 1500px to both sides, so a wide window
   needs no rewriting afterwards (it replaces wideBackdrop() for these two worlds). The hero's corner (x 15 to 100), the boss (x 110 to 290)
   and the goal card (y 60 to 160) only ever have pale, lineless shapes behind them; everything with a contour stands at x 290 and beyond or hangs above y 60. */
import * as L from "./_lib.mjs";
import noodleLair from "../../maps/worlds/noodle.mjs";
import studioLair from "../../maps/worlds/studio.mjs";
const { n, mix, INK } = L, O = L.OUT, I = L.IN;
export const KEYS = ["noodle", "studio"];
export const STAGE = { x: 195, y: 306, bossHeight: 180 };
/** The two worlds in the shape of WORLDS in _lib.mjs. */
export const WORLD = {
	noodle: { id: "noodle", name: "Noodle bay", sym: 40, badge: "wiggle", task: "Ride the waves", base: "#4fb4d8", lite: "#8fd6ea", dark: "#2489b3", pale: "#d3f1f7", deep: "#0f5473" },
	studio: { id: "studio", name: "Copycat studio", sym: 43, badge: "decoy", task: "Spot the fakes", base: "#a98af0", lite: "#cbb6fb", dark: "#7a52cf", pale: "#ece2ff", deep: "#4a2590" },
};

/* ---------- the lairs' own props, with stable ids and an optional far tint ---------- */
const PROPS = { ...studioLair.props, ...noodleLair.props, studioStool: studioLair.props.stool } /* both have a stool */, cache = new Map();
/** A prop from maps5/worlds/noodle.mjs or studio.mjs, standing on (x, y). tint + amt: wash it toward one colour and drop every contour (far layers).
    Pure: the same call always gives the same string. */
export function prop(name, x, y, s = 1, { flip = false, tint, amt = 0.8, ...opt } = {}) {
	const key = JSON.stringify([name, s, flip, tint, amt, opt]);
	if (!cache.has(key)) {
		let a = PROPS[name]({ s, flip, ...opt }), i = 0; const ids = {};
		a = a.replace(/id="([^"]+)"/g, (_, id) => { ids[id] ??= `q${i++}`; return `id="@${ids[id]}"`; }).replace(/url\(#([^)]+)\)/g, (_, id) => `url(#@${ids[id]})`).replace(/ data-anim="[^"]*"| data-i="[^"]*"/g, "");
		if (tint) a = a.replace(/<ellipse[^>]*fill="#081732"[^>]*\/>/g, "").replace(/<path [^>]*fill="#081732" opacity="0?\.\d+"\/>/g, "").replace(/stroke="#081732"/g, 'stroke="none"').replace(/#[0-9a-f]{6}\b/gi, (c) => mix(c, tint, amt));
		cache.set(key, a);
	}
	const tag = `${name}${Math.round(x)}_${Math.round(y)}_`.replace(/-/g, "m");
	return `<g transform="translate(${n(x)} ${n(y)})">${cache.get(key).replace(/@/g, tag)}</g>`;
}

/* ---------- shared frame ---------- */
const span = (wide) => (wide ? { x0: -1500, x1: 1890, w: 3390 } : { x0: -8, x1: 398, w: 406 });
const rays = (col, cnt, op, R) => { let s = ""; for (let i = 0; i < cnt; i++) { const a = (i / cnt) * 6.2832 + 0.12, b = a + 3.1416 / cnt; s += `<path d="M195 212L${n(195 + Math.cos(a) * R)} ${n(212 + Math.sin(a) * R)}L${n(195 + Math.cos(b) * R)} ${n(212 + Math.sin(b) * R)}z" fill="${col}" opacity="${op}"/>`; } return s; };
const halo = (c1, c2) => `<circle cx="195" cy="212" r="122" fill="${c1}"/><circle cx="195" cy="212" r="88" fill="${c2}"/>`;
const ground = (v, col, id) => `<defs><pattern id="g${id}" width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="translate(-5 12)"><path d="M0 0h50v50H0zM50 50h50v50H50z" fill="${INK}" opacity=".07"/></pattern></defs><rect x="${v.x0}" y="324" width="${v.w}" height="520" fill="${col}"/><rect x="${v.x0}" y="324" width="${v.w}" height="520" fill="url(#g${id})"/><rect x="${v.x0}" y="325" width="${v.w}" height="8" fill="${INK}" opacity=".12"/>`;
const ledge = (v, top, lite, front, face) => `<rect x="${v.x0}" y="294" width="${v.w}" height="16" fill="${top}"/><path d="M${v.x0} 300h${v.w}" stroke="${lite}" stroke-width="3" fill="none"/><rect x="${v.x0}" y="310" width="${v.w}" height="14" fill="${front}"/>${face}<path d="M${v.x0} 294h${v.w}" stroke="${INK}" stroke-width="${I}" fill="none"/><path d="M${v.x0} 310h${v.w}M${v.x0} 324h${v.w}" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
/** x values every `step` px, on a grid through `at`, over the drawn width. */
const every = (v, step, at = 0) => { const a = []; for (let x = at + Math.floor((v.x0 - at) / step) * step; x < v.x1 + step; x += step) a.push(x); return a; };
/** Things further out in a wide window: draw(x, side, i), x is `d + i * step` px outside the phone picture. */
const outer = (wide, d, step, draw, count = 4) => { if (!wide) return ""; let s = ""; for (let i = 0; i < count; i++) for (const k of [-1, 1]) s += draw(k < 0 ? -(d + i * step) : 390 + d + i * step, k, i); return s; };
/** Contact shadow. */
const sh = (x, rx, y = 305) => L.shadow(x, y, rx, 5, .16);

/* ---------- Noodle bay: a calm bay at the night market, lanterns overhead, the stage is the rim of a noodle bowl ---------- */
const swell = (v, y, amp, step, col) => { const xs = every(v, step); return `<path d="M${xs[0]} 312V${y}${xs.map(() => `q${step / 4} ${-amp} ${step / 2} 0t${step / 2} 0`).join("")}V312z" fill="${col}"/>`; };
/** A hanging lantern, top of its cord at (x, y0). */
function lantern(x, y0, y, r) {
	const c = L.mk(1), a = `M${n(x - r * 1.14)} ${y}a${n(r * 1.14)} ${r} 0 1 0 ${n(r * 2.28)} 0a${n(r * 1.14)} ${r} 0 1 0 ${n(-r * 2.28)} 0z`;
	return `<path d="M${x} ${n(y0)}V${y - r - 3}M${x} ${y + r + 3}v${n(r * .7)}" stroke="${INK}" stroke-width="${I}" fill="none"/>` + c.S(a, "#e23b3b", "#ab2230", { off: 3 }) + `<ellipse cx="${n(x - 1)}" cy="${y}" rx="${n(r * .56)}" ry="${n(r * .74)}" fill="#ffd34d"/><path d="M${n(x - r * .5)} ${n(y - r * .84)}q${n(-r * .55)} ${n(r * .84)} 0 ${n(r * 1.68)}M${n(x + r * .5)} ${n(y - r * .84)}q${n(r * .55)} ${n(r * .84)} 0 ${n(r * 1.68)}" stroke="${INK}" stroke-width="1.100" fill="none"/>` + [y - r - 3, y + r - 2].map((yy) => c.S(`M${n(x - r * .55)} ${yy}h${n(r * 1.1)}v5h${n(-r * 1.1)}z`, "#0f6b78", "#0a4756", { off: 1 })).join("");
}
function noodle(wide) {
	const v = span(wide), sag = (x) => { const u = (((x + 10) % 410) + 410) % 410 / 410; return 4 + 18 * Math.sin(u * Math.PI); };
	let s = `<rect x="${v.x0}" width="${v.w}" height="312" fill="#76c8e2"/>` + rays("#86d1e8", 12, .7, wide ? 2300 : 520);
	// far: low islands and a sail or two on the horizon, pale, no line
	const isle = (x, w, h) => `<path d="M${x - w} 262q${n(w * .3)} ${-h} ${w} ${-h}t${w} ${h}z" fill="#93d8e9"/>`;
	s += isle(30, 96, 54) + isle(372, 110, 66) + outer(wide, 190, 330, (x, k, i) => isle(x, 100 + i * 14, 44 + (i % 2) * 26));
	s += halo("#a5dfec", "#cdf0f5");
	const sail = (x, k) => `<path d="M${x} 254V${254 - 46 * k}q${-30 * k} ${16 * k} ${-24 * k} ${42 * k}zM${x + 4 * k} 254V${254 - 38 * k}q${20 * k} ${14 * k} ${16 * k} ${34 * k}zM${x - 28 * k} 257h${54 * k}l${-8 * k} ${10 * k}h${-38 * k}z" fill="#b9e6f0"/>`;
	s += outer(wide, 120, 420, (x, k, i) => sail(x, 1 + (i % 2) * .3));
	// the water: three quiet swells
	s += swell(v, 262, 5, 98, "#5cb9d8") + swell(v, 274, 5, 82, "#4bacce") + swell(v, 286, 4, 70, "#3c9dc1");
	s += ledge(v, "#fff0c4", "#fffaf0", "#e23b3b", every(v, 26, 4).map((x) => `<path d="M${x} 317.500q3.500 -6 7 0t7 0" stroke="#ffd34d" stroke-width="2.400" fill="none"/>`).join(""));
	// standing at the right: the takeaway box, a small pot. Left: only reeds, right at the edge
	s += sh(345, 34) + prop("noodleBox", 345, 305, 1.8) + sh(301, 16) + prop("bowl", 301, 306, .75, { hot: false }) + prop("reeds", 3, 306, 1.35);
	s += outer(wide, 120, 420, (x, k, i) => sh(x, 24) + prop("soupPot", x, 305, 1.5, { hot: false }) + prop("lanternPost", x + k * 74, 305, 1.7, { two: true, h: 56 }) + sh(x + k * 150, 26) + prop("stool", x + k * 150, 305, 1.3) + sh(x + k * 235, 36) + prop("noodleBox", x + k * 235, 305, 1.8, { flip: k > 0 }) + prop("crate", x + k * 305, 305, 1.3));
	// overhead: one cord of lanterns, all of it above the goal card
	const cord = every(v, 10).map((x, i) => `${i ? "L" : "M"}${x} ${n(sag(x))}`).join("");
	s += `<path d="${cord}" fill="none" stroke="${INK}" stroke-width="${O}"/>` + every(v, 410, 0).flatMap((x) => [[22, 34, 11], [104, 44, 13], [286, 44, 13], [368, 34, 11]].map(([d, y, r]) => (x + d > v.x0 && x + d < v.x1 ? lantern(x + d, sag(x + d), y, r) : ""))).join("");
	return s + ground(v, "#62bfde", "n");
}

/* ---------- Copycat studio: a photo studio, prints of one cat on a line, the stage edge is a strip of film ---------- */
/** The same picture every time: that is the joke. Pegged at (x, y). */
function print(x, y, r) {
	const c = L.mk(1), o = c.S;
	return `<g transform="translate(${n(x)} ${n(y)}) rotate(${r})">` + o("M-14 2h28v36h-28z", "#ffffff", "#d8cde8", { off: 2 }) + `<path d="M-10.500 6h21v22h-21z" fill="#6ba0ff" stroke="${INK}" stroke-width="${I}"/><path d="M-8 27.300V17L-7.500 9L-2.500 13H2.500L7.500 9L8 17V27.300z" fill="#f8a24a" stroke="${INK}" stroke-width="${I}"/><circle cx="-3.300" cy="18" r="1.500" fill="${INK}"/><circle cx="3.300" cy="18" r="1.500" fill="${INK}"/><path d="M-2.800 22.500q1.800 1.500 2.800 -.5q1 2 2.800 .5" stroke="${INK}" stroke-width="1.200" fill="none"/>` + o("M-2.500 -4h5v10h-5z", "#f8ae05", "#d98300", { off: 1 }) + `</g>`;
}
function studio(wide) {
	const v = span(wide), sag = (x) => { const u = (((x + 10) % 410) + 410) % 410 / 410; return 4 + 12 * Math.sin(u * Math.PI); }, FAR = { tint: "#c6b0f8", amt: .84 };
	let s = `<rect x="${v.x0}" width="${v.w}" height="312" fill="#b49af3"/>` + rays("#bda6f6", 12, .7, wide ? 2300 : 520);
	// far: a big roll of paper hangs behind the boss and runs out on the floor; an umbrella light at the left, all without line
	s += `<path d="M66 40H324V250Q324 280 350 312H40Q66 280 66 250z" fill="#c6b0f8"/>` + halo("#d7c6fc", "#ebe1ff");
	s += prop("umbrella", 30, 300, 1.5, FAR) + outer(wide, 210, 400, (x, k, i) => `<path d="M${x - 80} 84H${x + 80}V256Q${x + 80} 284 ${x + 100} 312H${x - 100}Q${x - 80} 284 ${x - 80} 256z" fill="#c6b0f8"/><rect x="${x - 90}" y="74" width="180" height="14" rx="7" fill="#d7c6fc"/>` + prop("umbrella", x + k * 175, 300, 1.7, { ...FAR, flip: k > 0 }));
	// the back wall meets the floor
	s += ledge(v, "#eee3ff", "#ffffff", "#2b1a45", every(v, 14, 3).map((x) => `<rect x="${x}" y="314" width="7" height="6" rx="1.500" fill="#ffffff"/>`).join(""));
	// standing at the right: one softbox, a roll of film
	s += sh(351, 24) + prop("softbox", 351, 305, 1.2) + sh(302, 18) + prop("film", 296, 305, .8);
	s += outer(wide, 100, 400, (x, k, i) => sh(x, 24) + prop("tripod", x, 305, 1.7, { flip: k > 0 }) + sh(x + k * 76, 18) + prop("photo", x + k * 76, 305, 1.3) + sh(x + k * 128, 18) + prop("photo", x + k * 128, 305, 1.3) + sh(x + k * 210, 22) + prop("cube", x + k * 210, 305, 1.4) + sh(x + k * 286, 26) + prop("softbox", x + k * 286, 305, 1.5, { flip: k < 0 }));
	// overhead: the drying line
	const cord = every(v, 10).map((x, i) => `${i ? "L" : "M"}${x} ${n(sag(x))}`).join("");
	s += every(v, 410, 0).flatMap((x) => [[24, 5], [92, -4], [298, 4], [366, -6]].map(([d, r]) => (x + d > v.x0 && x + d < v.x1 ? print(x + d, sag(x + d), r) : ""))).join("") + `<path d="${cord}" fill="none" stroke="${INK}" stroke-width="${O}"/>`;
	return s + ground(v, "#a184ec", "s");
}
const MAKE = { noodle, studio };
export function backdrop(world = "noodle", { wide = false } = {}) {
	const key = typeof world === "number" ? KEYS[world] : world;
	L.resetIds();
	const open = L.svgOpen(390, 844);
	return (wide ? open.replace('style="', 'style="overflow:visible;') : open) + MAKE[key](wide) + "</svg>";
}
export default { backdrop, prop, KEYS, STAGE, WORLD };
