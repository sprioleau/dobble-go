/* Battle backdrops for Burger heights and the Trick theatre, same layout and units as backdrops.mjs (390 x 844, ledge at y 294 to 324, feet at y 306).
   backdrop(key) -> svg string for a phone. wideBackdrop(key) -> the same picture carried on to both sides (x -1500 to 1890), for windows wider than a phone:
   it is finished, so it does not go through wide.ts. key: "burger" | "trick".
   Calm rule: behind the hero, the boss and the goal card there is only pale, line-free scenery. Things with a line stand outside, at the edges. */
import * as L from "./_lib.mjs";
import burgerWorld from "../../maps/worlds/burger.mjs";
import trickWorld from "../../maps/worlds/trick.mjs";
const { n, mix, INK } = L, O = L.OUT, I = L.IN, B = burgerWorld.props, K = trickWorld.props;
export const KEYS = ["burger", "trick"];
export const STAGE = { x: 195, y: 306, bossHeight: 180 };

/** A maps5 prop, drawn once and kept, so its clip ids never change between frames. */
const kept = new Map();
export function prop(world, name, opts = {}) {
	const key = `${world}${name}${JSON.stringify(opts)}`;
	if (!kept.has(key)) kept.set(key, (world === "burger" ? B : K)[name](opts));
	return kept.get(key);
}
/** Wash every colour toward one tint, the ink too: scenery far away, without a hard line. */
export const wash = (art, tint, amt) => art.replace(/#[0-9a-f]{6}\b|#fff\b/gi, (c) => mix(c === "#fff" ? "#ffffff" : c, tint, c.toLowerCase() === INK ? 1 - (1 - amt) * 0.45 : amt));
const at = (x, y, art, flip) => `<g transform="translate(${n(x)} ${n(y)})${flip ? " scale(-1 1)" : ""}">${art}</g>`;
const range = (wide) => (wide ? [-1500, 1890] : [-4, 394]);
/** Tiles from the middle outward so that phone and wide show the same picture in the middle. */
const every = (step, from, [a, b], fn) => { let s = ""; for (let x = from + Math.ceil((a - step - from) / step) * step; x < b + step; x += step) s += fn(x, Math.round((x - from) / step)); return s; };
const both = (wide, fn, count = 4) => { if (!wide) return ""; let s = ""; for (let i = 0; i < count; i++) for (const v of [-1, 1]) s += fn(v, i, (d) => (v < 0 ? -d : 390 + d)); return s; };

const rays = (col, cnt, op, R) => Array.from({ length: cnt }, (_, i) => { const a = (i / cnt) * 6.2832 + 0.12, b = a + 3.1416 / cnt; return `<path d="M195 212L${n(195 + Math.cos(a) * R)} ${n(212 + Math.sin(a) * R)}L${n(195 + Math.cos(b) * R)} ${n(212 + Math.sin(b) * R)}z" fill="${col}" opacity="${op}"/>`; }).join("");
const halo = (c1, c2) => `<circle cx="195" cy="212" r="122" fill="${c1}"/><circle cx="195" cy="212" r="88" fill="${c2}"/>`;
const ground = (col, id, [a, b]) => `<defs><pattern id="g${id}" width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="translate(-5 12)"><path d="M0 0h50v50H0zM50 50h50v50H50z" fill="${INK}" opacity=".07"/></pattern></defs><rect x="${a}" y="324" width="${b - a}" height="1100" fill="${col}"/><rect x="${a}" y="324" width="${b - a}" height="1100" fill="url(#g${id})"/><rect x="${a}" y="325" width="${b - a}" height="8" fill="${INK}" opacity=".12"/>`;
function ledge(id, top, lite, front, face, [a, b]) {
	const w = b - a;
	return `<rect x="${a}" y="294" width="${w}" height="16" fill="${top}"/><path d="M${a} 300h${w}" stroke="${lite}" stroke-width="3" fill="none"/><rect x="${a}" y="310" width="${w}" height="14" fill="${front}"/><clipPath id="lf${id}"><rect x="${a}" y="310" width="${w}" height="14"/></clipPath><g clip-path="url(#lf${id})">${face}</g><path d="M${a} 294h${w}" stroke="${INK}" stroke-width="${I}" fill="none"/><path d="M${a} 310h${w}M${a} 324h${w}" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
}
const stand = (x, art, flip, rx = 20) => L.shadow(x, 304, rx, 4, .16) + at(x, 303, art, flip);

/* ---------- Burger heights: an open-air diner under a striped awning, towers of burgers far away ---------- */
const TOM = "#e8412f", TOM_D = "#b3261f", CREAM = "#fff6e2", SKY = "#8fd3e6";
function tower(x, floors, s) { // burgers piled on each other, pale
	let t = ""; for (let i = 0; i < floors; i++) t += at((i % 2 ? 2 : -2) * s, -i * 33 * s, prop("burger", "burger", { s: s * 1.02 }));
	return at(x, 298, wash(t, "#bfe7f2", .74));
}
function burger(wide) {
	const R = range(wide), [a, b] = R;
	let s = `<rect x="${a}" y="-300" width="${b - a}" height="612" fill="${SKY}"/>` + rays("#a1dcec", 12, .7, wide ? 1700 : 520) + halo("#bfe9f3", "#e2f7fa");
	s += [[56, 74, .8], [338, 92, .65]].map(([x, y, k]) => L.put(x, y, k, L.cloud, { far: true, a: "#c4ebf4", b: "#c4ebf4" })).join("") + both(wide, (v, i, X) => L.put(X(150 + i * 330), 84 + (i % 2) * 40, 1.05, L.cloud, { far: true, a: "#c4ebf4", b: "#c4ebf4" }));
	// far: the heights
	s += tower(30, 4, 1.25) + tower(352, 5, 1.35) + tower(92, 2, .9) + tower(296, 2, .85);
	s += both(wide, (v, i, X) => tower(X(95 + i * 290), 3 + (i + (v > 0)) % 3, 1.5) + tower(X(185 + i * 290), 2, 1.05) + tower(X(5 + i * 290), 1, 1));
	s += ledge("burger", CREAM, "#ffffff", "#fff", every(14, -2, R, (x, j) => `<rect x="${x}" y="${j & 1 ? 317 : 310}" width="14" height="7" fill="${TOM}"/>`), R);
	// things with a line only stand outside the phone picture: on a phone the hero and the boss fill the edges
	s += both(wide, (v, i, X) => stand(X(186 + i * 330), prop("burger", "dinerSign", { s: 1.5 }), false, 24) + stand(X(258 + i * 330), prop("burger", "stool", { s: 1.15 }), false, 15) + stand(X(300 + i * 330), prop("burger", "stool", { s: 1.15 }), false, 15) + stand(X(368 + i * 330), prop("burger", i % 2 ? "fryBox" : "soda", { s: 1.3 }), v > 0, 22) + stand(X(414 + i * 330), prop("burger", v > 0 ? "ketchup" : "mustard", { s: 1 }), false, 12));
	// the awning: cream and tomato scallops, hung high
	const aw = (x, j) => { const f = j & 1 ? CREAM : TOM, d = j & 1 ? "#e3d3ae" : TOM_D; return `<path d="M${x} -300h30V26a15 14 0 0 1 -30 0z" fill="${f}"/><path d="M${x} 22h30v4a15 14 0 0 1 -30 0z" fill="${d}"/><path d="M${x} -300V26a15 14 0 0 0 30 0V-300" fill="none" stroke="${INK}" stroke-width="${I}"/>`; };
	s += every(30, 0, R, aw) + `<path d="M${a} 20h${b - a}" stroke="${INK}" stroke-width="${I}" fill="none"/>`;
	return s + ground("#ff9d86", "b", R);
}

/* ---------- Trick theatre: the stage from the front, velvet over the top, pale houses of cards far back ---------- */
const VELVET = "#c02f52", VELVET_D = "#8c1c3d", GOLD = "#f0b429", GOLD_L = "#ffdf7a", WALL = "#8b62bd";
const HEART = "M0 .95C-.35 .7 -1 .15 -1 -.4C-1 -.8 -.72 -1 -.48 -1C-.22 -1 -.08 -.85 0 -.66C.08 -.85 .22 -1 .48 -1C.72 -1 1 -.8 1 -.4C1 .15 .35 .7 0 .95z", DIAMOND = "M0 -1.1L.85 0L0 1.1L-.85 0z", SPADE = "M0 -1.05C.35 -.75 1 -.25 1 .2C1 .6 .55 .75 .16 .45L.4 1.05H-.4L-.16 .45C-.55 .75 -1 .6 -1 .2C-1 -.25 -.35 -.75 0 -1.05z", CLUB = "M-.16 .4C-.5 .75 -1.02 .5 -1.02 .1C-1.02 -.25 -.7 -.42 -.42 -.32C-.65 -.7 -.35 -1.08 0 -1.08C.35 -1.08 .65 -.7 .42 -.32C.7 -.42 1.02 -.25 1.02 .1C1.02 .5 .5 .75 .16 .4L.4 1.05H-.4z";
export const SUITS = [HEART, SPADE, DIAMOND, CLUB];
const suit = (i, x, y, r, col, op = 1) => `<path transform="translate(${n(x)} ${n(y)}) scale(${r})" d="${SUITS[((i % 4) + 4) % 4]}" fill="${col}"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const drape = (x, side, w = 34) => { const c = L.mk(1), v = side; return c.S(`M${x} -300H${x + v * w}V40q${v * 5} 74 ${-v * 9} 132q${-v * 5} 50 ${v * 3} 122H${x}z`, VELVET, VELVET_D, { off: 5 }) + `<path d="M${x + v * w * .36} 30q${v * 4} 110 ${-v * 1} 258M${x + v * w * .7} 30q${v * 5} 80 ${-v * 6} 150" stroke="${VELVET_D}" stroke-width="3" fill="none"/>` + c.S(`M${x} 170h${v * (w - 5)}q${v * 4} 0 ${v * 4} 5t${-v * 4} 5H${x}z`, GOLD, "#c07f12", { off: 2 }); };
function trick(wide) {
	const R = range(wide), [a, b] = R, pale = "#a27fce";
	let s = `<rect x="${a}" y="-300" width="${b - a}" height="612" fill="${WALL}"/>` + rays("#956dc6", 12, .8, wide ? 1700 : 520);
	// quiet suits on the wall
	s += every(78, 39, R, (x, j) => { let q = ""; for (let r = 0; r < 4; r++) { const X = x + (r % 2) * 39, y = 78 + r * 56; if (Math.hypot(X - 195, y - 212) > 140) q += suit(j + r, X, y, 7, "#a07acd", .7); } return q; });
	s += halo("#b494dc", "#dccbf2");
	const house = (x, k) => at(x, 298, wash(prop("trick", "cardhouse", { s: k }), pale, .72));
	s += house(74, 1.5) + house(330, 1.75) + both(wide, (v, i, X) => house(X(70 + i * 300), 2.2) + house(X(-20 + i * 300), 1.2) + at(X(170 + i * 300), 298, wash(prop("trick", "hat", { s: 1.9 }), pale, .72)));
	s += ledge("trick", "#c98d4e", "#e2ad70", VELVET, every(26, 0, R, (x) => `<circle cx="${x}" cy="317" r="3.600" fill="#fff0a8" stroke="${INK}" stroke-width="1"/>`), R);
	if (!wide) s += drape(-4, 1, 17) + drape(394, -1, 17);
	else s += both(true, (v, i, X) => stand(X(196 + i * 340), prop("trick", "wandSign", { s: 1.2 }), false, 18) + stand(X(262 + i * 340), prop("trick", i % 2 ? "trunk" : "rabbit", { s: 1.25 }), v > 0, 22) + stand(X(330 + i * 340), prop("trick", i % 2 ? "spotlight" : "card", { s: 1.3 }), v > 0, 18));
	// velvet swags with a gold fringe, one every 130
	s += every(130, 0, R, (x) => `<path d="M${x} -300h130V30q-65 44 -130 0z" fill="${VELVET}"/><path d="M${x} 16q65 44 130 0v14q-65 44 -130 0z" fill="${VELVET_D}"/><path d="M${x + 30} -300q6 200 14 338M${x + 65} -300V42M${x + 100} -300q-6 200 -14 338" stroke="${VELVET_D}" stroke-width="2.500" fill="none"/><path d="M${x} 30q65 44 130 0" fill="none" stroke="${INK}" stroke-width="${5 + O * 2}"/><path d="M${x} 30q65 44 130 0" fill="none" stroke="${GOLD}" stroke-width="5"/>`);
	s += every(130, 0, R, (x) => L.mk(1).S(`M${x - 5} 34h10l4 20h-18z`, GOLD_L, GOLD, { off: 2 }) + L.mk(1).S(L.circ(x, 30, 7), GOLD_L, GOLD, { off: 2 }));
	return s + ground("#b998e2", "t", R);
}
const MAKE = { burger, trick };
export function backdrop(key) { L.resetIds(); return L.svgOpen(390, 844) + MAKE[key](false) + "</svg>"; }
export function wideBackdrop(key) { L.resetIds(); return L.svgOpen(390, 844).replace('style="', 'style="overflow:visible;') + MAKE[key](true) + "</svg>"; }
export default { backdrop, wideBackdrop, KEYS, STAGE };
