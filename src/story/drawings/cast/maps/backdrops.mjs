/* Battle backdrops, 390 x 844, one per world, in the same line and props as the maps.
   backdrop(world) -> svg string. world: "donut" | "flame" | "cherry" | "eye" | "plant" | "king", or 0 to 5.
   Layout every backdrop keeps: scenery frames the top and the two edges; the middle (x 100 to 290, y 110 to 300) is a calm pale halo
   for a boss about 180px tall; the boss stands on the stage ledge (feet at y 306); below y 320 is the game's calm checked ground. */
import * as L from "./_lib.mjs";
const { put, mix, n, INK, WORLDS } = L;
export const KEYS = ["donut", "flame", "cherry", "eye", "plant", "king"];
export const STAGE = { x: 195, y: 306, bossHeight: 180 };
const O = L.OUT, I = L.IN;
const rays = (cx, cy, col, cnt = 14, op = 1, R = 520) => Array.from({ length: cnt }, (_, i) => { const a = (i / cnt) * 6.2832 + 0.12, b = a + 3.1416 / cnt; return `<path d="M${cx} ${cy}L${n(cx + Math.cos(a) * R)} ${n(cy + Math.sin(a) * R)}L${n(cx + Math.cos(b) * R)} ${n(cy + Math.sin(b) * R)}z" fill="${col}" opacity="${op}"/>`; }).join("");
/** The lower part: flat world colour with the game's 50px checks, and a soft shade right under the ledge. */
const ground = (col, id) => `<defs><pattern id="g${id}" width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="translate(-5 12)"><path d="M0 0h50v50H0zM50 50h50v50H50z" fill="#081732" opacity=".07"/></pattern></defs><rect y="324" width="390" height="520" fill="${col}"/><rect y="324" width="390" height="520" fill="url(#g${id})"/><rect y="325" width="390" height="8" fill="#081732" opacity=".12"/>`;
/** The stage ledge: a top surface (y 294 to 310) and a front face (310 to 324). `face` draws inside the front face. */
const ledge = (top, front, face = "", topArt = "") => `<rect x="-4" y="294" width="398" height="16" fill="${top}"/>${topArt}<rect x="-4" y="310" width="398" height="14" fill="${front}"/><clipPath id="lf"><rect x="-4" y="310" width="398" height="14"/></clipPath><g clip-path="url(#lf)">${face}</g><path d="M-4 294h398" stroke="${INK}" stroke-width="${I}" fill="none"/><path d="M-4 310h398M-4 324h398" stroke="${INK}" stroke-width="${O}" fill="none"/>`;
const halo = (c1, c2, r = 122) => `<circle cx="195" cy="212" r="${r}" fill="${c1}"/><circle cx="195" cy="212" r="${r - 34}" fill="${c2}"/>`;
const farP = (tint) => ({ far: true, tint, amt: 0.86 });

function donut() {
	const sky = "#ff86bf", pale = "#ffa9d2";
	let s = `<rect width="390" height="312" fill="${sky}"/>` + rays(195, 212, pale, 12, .55) + halo("#ffc4e0", "#ffe0ef");
	// far: disco lights, soft and without line
	const r = L.rng(11); for (let i = 0; i < 26; i++) { const x = r() * 390, y = 20 + r() * 250; if (Math.abs(x - 195) < 110 && y > 96) continue; s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(3 + r() * 7)}" fill="${["#ffe4f1", "#fff3a6", "#c9d9ff"][i % 3]}" opacity=".55"/>`; }
	s += `<path d="M-10 312V236a62 62 0 0 1 124 0v76zM276 312V222a70 70 0 0 1 140 0v90z" fill="#ff9ccb"/><path d="M6 312V238a46 46 0 0 1 92 0v74zM294 312V224a52 52 0 0 1 104 0v88z" fill="#ffb5d8"/>`;
	// light beams from the mirror ball
	s += L.beam(66, 178, 128, 190, 34, "#fff", .22) + L.beam(66, 178, 164, 150, 26, "#fff", .2) + L.beam(66, 178, 96, 240, 30, "#fff", .16);
	// bunting across the top
	const sw = (x) => 14 + 34 * Math.sin((x + 10) / 410 * Math.PI); let fl = "";
	for (let x = 4, j = 0; x < 390; x += 27, j++) { const y = sw(x), y2 = sw(x + 20); fl += `<path d="M${x} ${n(y)}L${x + 20} ${n(y2)}L${x + 10} ${n((y + y2) / 2 + 22)}z" fill="${[L.BLUE, L.YELLOW, "#fff", "#017a71"][j % 4]}" stroke="${INK}" stroke-width="${I}"/>`; }
	s += fl + `<path d="M-10 ${sw(-10)}${Array.from({ length: 41 }, (_, i) => `L${i * 10} ${n(sw(i * 10))}`).join("")}" fill="none" stroke="${INK}" stroke-width="${O}"/>`;
	// the mirror ball, big, hanging on the left
	const bx = 66, by = 178, br = 30, c = L.mk(1);
	s += `<path d="M${bx} 22V${by - br}" stroke="${INK}" stroke-width="${O}" fill="none"/>` + c.S(L.circ(bx, by, br), "#eaf1ff", "#a9bff0", { off: 7 });
	s += `<clipPath id="mb"><path d="${L.circ(bx, by, br)}"/></clipPath><g clip-path="url(#mb)" fill="none" stroke="${INK}" stroke-width="1">${[-18, -6, 6, 18].map((d) => `<path d="M${bx - br} ${by + d}q${br} ${12 - Math.abs(d) * .3} ${br * 2} 0"/>`).join("")}${[-20, -8, 8, 20].map((d) => `<path d="M${bx + d} ${by - br}q${d * .5} ${br} 0 ${br * 2}"/>`).join("")}<path d="M${bx} ${by - br}v${br * 2}"/></g>` + c.L(L.circ(bx, by, br), O);
	s += `<path d="M${bx - 20} ${by - 10}a22 22 0 0 1 10 -12" fill="none" stroke="#fff" stroke-width="3.500"/>` + L.sparkle(bx + 34, by - 30, 9, "#fff") + L.sparkle(bx - 38, by + 24, 6, "#fff") + L.sparkle(bx + 30, by + 34, 5, "#fff3a6");
	// right: the giant donut, on the stage
	s += ledge("#fff7fb", "#fff", Array.from({ length: 28 }, (_, j) => `<rect x="${j * 14 - 2}" y="${j % 2 ? 310 : 317}" width="14" height="7" fill="${L.BLUE}"/>`).join(""), `<path d="M-4 300h398" stroke="#ffc4e0" stroke-width="3" fill="none"/>`);
	s += L.shadow(350, 302, 50, 6, .16) + put(350, 300, 1.42, L.donutArch) + L.shadow(34, 303, 22, 4, .16) + put(34, 302, .92, L.skate) + L.sym(31, 86, 286, 26, -12) + L.sym(26, 112, 284, 20, 10);
	return s + ground("#ffb0d5", "d");
}
function flame() {
	const sky = "#ffb55a";
	let s = `<rect width="390" height="312" fill="${sky}"/>` + rays(195, 212, "#ffc373", 12, .6) + halo("#ffd58f", "#ffe9bd");
	// far: mesas and small pines, pale, no line
	s += put(52, 300, 1.5, L.mesa, farP("#ffc57a")) + put(330, 300, 1.7, L.mesa, { ...farP("#ffc57a"), flip: true }) + put(128, 300, .7, L.pine, farP("#ffc57a")) + put(262, 300, .9, L.pine, farP("#ffc57a")) + put(286, 300, .6, L.pine, farP("#ffc57a"));
	s += L.sparkle(118, 40, 7, "#fff7d6") + L.sparkle(300, 26, 9, "#fff7d6") + L.sparkle(232, 14, 5, "#fff7d6") + L.sparkle(30, 96, 5, "#fff7d6") + put(338, 96, .8, L.moon, { far: true, tint: "#fff7d6", amt: .5 });
	s += ledge("#e58a3a", "#b9571c", `<path d="M10 316h26M70 319h18M150 315h30M236 319h22M300 316h34M362 319h20" stroke="#8a3f10" stroke-width="${I}" fill="none"/>`, `<path d="M-4 301h398" stroke="#f3a55a" stroke-width="3" fill="none"/>`);
	// mid: tall pines at both edges, a tent, a small campfire with a log seat
	s += put(2, 306, 2.7, L.pine) + put(390, 306, 2.5, L.pine) + put(62, 304, 1.3, L.pine, { a: "#2aa37a", b: "#1f8f6a" }) + put(340, 304, 1.45, L.pine, { a: "#2aa37a", b: "#1f8f6a" }) + put(298, 305, .86, L.tent);
	s += L.shadow(100, 307, 22, 4, .18) + put(100, 307, .5, L.campfire) + put(24, 307, .7, L.rock);
	return s + ground("#f9a93a", "f");
}
function cherry() {
	const sky = "#a9e6c4";
	let s = `<rect width="390" height="312" fill="${sky}"/>` + rays(195, 212, "#b9edcf", 12, .7) + halo("#cdf3da", "#e8fbe9");
	// far hills and trees, pale
	s += `<path d="M-10 262q70 -44 150 -14t130 -10t130 -8v90h-410z" fill="#93dba6"/><path d="M-10 284q90 -30 190 -8t220 -12v60h-410z" fill="#84d38f"/>`;
	s += put(126, 290, .7, L.cherryTree, farP("#8fd89c")) + put(270, 286, .9, L.cherryTree, farP("#8fd89c")) + put(92, 286, .5, L.cherryTree, farP("#8fd89c"));
	s += put(64, 110, .8, L.cloud, { far: true, a: "#e8fbf0", b: "#e8fbf0" }) + put(330, 84, .6, L.cloud, { far: true, a: "#e8fbf0", b: "#e8fbf0", flip: true });
	s += ledge("#7fcf62", "#a8631f", `<path d="M20 316h22M90 319h16M168 316h28M250 319h20M320 316h26" stroke="#7a4310" stroke-width="${I}" fill="none"/>`, Array.from({ length: 27 }, (_, j) => `<circle cx="${j * 15 + 2}" cy="309" r="6" fill="#7fcf62"/>`).join("") + `<path d="M-4 300h398" stroke="#a6e07f" stroke-width="3" fill="none"/>`);
	// mid: orchard trees at both edges, fence, basket
	s += put(48, 302, 1.0, L.fence, { w: 84 }) + put(338, 302, 1.0, L.fence, { w: 84 });
	s += put(2, 306, 2.3, L.cherryTree) + put(388, 306, 2.1, L.cherryTree, { flip: true }) + L.shadow(302, 306, 20, 4, .18) + put(302, 306, .9, L.basket) + put(84, 306, .8, L.bush) + L.sym(1, 112, 292, 18) + L.sym(1, 272, 296, 14, 20);
	// a leafy branch across the top with the pair hanging from it
	const leaf = (x, y, sc, flip) => put(x, y, sc, (c) => c.S(`M-8 -30c-18 4 -34 -8 -30 -24c-10 -12 0 -30 14 -30c2 -14 22 -22 34 -12c14 -6 30 6 26 20c12 8 10 28 -6 32c-4 12 -22 16 -30 8c-2 4 -6 6 -8 6z`, "#3fa35a", "#1f7d52", { off: 5 }) + [[-18, -50], [14, -52], [-2, -40]].map(([x2, y2]) => c.F(L.circ(x2, y2, 3.6), "#f16932")).join(""), { flip });
	s += `<path d="M-10 8q100 22 180 6" stroke="${INK}" stroke-width="${8 + O * 2}" fill="none"/><path d="M-10 8q100 22 180 6" stroke="#a8631f" stroke-width="8" fill="none"/><path d="M400 4q-70 24 -150 10" stroke="${INK}" stroke-width="${7 + O * 2}" fill="none"/><path d="M400 4q-70 24 -150 10" stroke="#a8631f" stroke-width="7" fill="none"/>`;
	s += put(118, 104, .62, L.cherryPair) + put(296, 96, .5, L.cherryPair, { flip: true }) + leaf(30, 78, 1.5, false) + leaf(120, 64, 1.05, true) + leaf(182, 52, .7, false) + leaf(362, 76, 1.45, true) + leaf(280, 58, .95, false);
	return s + ground("#8ed873", "c");
}
function eye() {
	const sky = "#2a3596";
	let s = `<rect width="390" height="312" fill="${sky}"/>` + halo("#3a48b8", "#4c5cd0");
	const r = L.rng(5); for (let i = 0; i < 34; i++) { const x = r() * 390, y = r() * 230; if (Math.hypot(x - 195, y - 212) < 128) continue; s += i % 6 === 0 ? L.sparkle(x, y, 4 + r() * 4, "#fff3a6") : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(1 + r() * 1.3)}" fill="#fff" opacity="${n(.5 + r() * .5)}"/>`; }
	// far: the city skyline, one pale tone, lit windows
	const sky2 = "#3644ad"; let b = "", wn = "";
	[[0, 46, 96], [40, 34, 64], [70, 30, 118], [98, 28, 70], [262, 30, 80], [290, 36, 124], [324, 30, 66], [352, 44, 100]].forEach(([x, w, h], j) => { b += `<rect x="${x}" y="${300 - h}" width="${w}" height="${h}" fill="${sky2}"/>`; for (let yy = 300 - h + 10; yy < 286; yy += 16) for (let xx = x + 6; xx < x + w - 8; xx += 12) if ((xx * 7 + yy * 3 + j) % 5 < 2) wn += `<rect x="${xx}" y="${yy}" width="5" height="7" fill="#fff3a6" opacity=".7"/>`; });
	s += b + wn;
	// searchlights cross behind the boss: pale, narrowing to their lamps
	s += L.beam(18, 300, 26, 330, 44, "#aab2ff", .26) + L.beam(372, 300, -30, 320, 40, "#aab2ff", .24) + L.beam(342, 190, -58, 170, 24, "#aab2ff", .3);
	s += put(48, 196, 1.1, L.moon) + put(-6, 70, 1.2, L.cloud, { far: true, a: "#1f2a80", b: "#1f2a80" }) + put(360, 52, 1.5, L.cloud, { far: true, a: "#1f2a80", b: "#1f2a80", flip: true }) + put(170, 30, 1.0, L.cloud, { far: true, a: "#232e88", b: "#232e88" });
	s += ledge("#6f97f5", "#2548b8", Array.from({ length: 14 }, (_, j) => `<path d="M${j * 30 + 6} 310v7M${j * 30 + 21} 317v7" stroke="#16277a" stroke-width="${I}" fill="none"/>`).join("") + `<path d="M-4 317h398" stroke="#16277a" stroke-width="${I}" fill="none"/>`, `<path d="M-4 300h398" stroke="#9db8fa" stroke-width="3" fill="none"/>`);
	// mid: the eye tower on the right, houses on the left
	s += L.shadow(342, 305, 28, 5, .25) + put(342, 304, 1.16, L.eyeTower) + put(296, 304, .8, L.house, { a: "#8fb0fa" }) + put(36, 304, 1.5, L.house) + put(88, 304, .95, L.house, { a: "#8fb0fa", flip: true }) + L.sym(9, 112, 250, 16);
	return s + ground("#3f6fe8", "e");
}
function plant() {
	const sky = "#86ddd2";
	let s = `<rect width="390" height="312" fill="${sky}"/>` + rays(195, 212, "#98e5db", 12, .7) + halo("#b4ece4", "#d9f6f1");
	// far: more towers and pylons, pale
	s += put(132, 300, 1.0, L.plant, farP("#9fe3da")) + put(258, 300, .9, L.pylon, farP("#9fe3da")) + put(292, 300, .6, L.pylon, farP("#9fe3da"));
	// wires sag across the top, from the big pylon out of frame
	s += `<path d="M306 200Q200 130 -10 60M306 200Q180 170 -10 112M386 200Q396 186 420 176" fill="none" stroke="#0a5f63" stroke-width="${I}"/>`;
	// steam fills the top left
	s += put(20, 40, 1.4, L.cloud, { far: true, a: "#e9faf7", b: "#e9faf7" }) + put(96, 26, 1.0, L.cloud, { far: true, a: "#dcf6f2", b: "#dcf6f2", flip: true });
	s += ledge("#9be5dc", "#f9d744", Array.from({ length: 22 }, (_, j) => `<path d="M${j * 20 - 6} 324l10 -14h9l-10 14z" fill="#0a5f63"/>`).join(""), `<path d="M-4 300h398" stroke="#c8f1eb" stroke-width="3" fill="none"/>` + Array.from({ length: 10 }, (_, j) => `<circle cx="${j * 42 + 12}" cy="305" r="1.700" fill="#0a5f63"/>`).join(""));
	// mid: cooling towers left with their steam, the big pylon right, a control box with a bolt
	s += L.shadow(40, 305, 54, 6, .16) + put(40, 304, 1.42, L.plant) + put(14, 196, .8, L.cloud) + put(48, 164, 1.1, L.cloud, { flip: true }) + put(82, 236, .6, L.cloud);
	s += L.shadow(346, 305, 30, 5, .16) + put(346, 304, 1.8, L.pylon) + put(300, 304, .7, L.bolt) + L.sym(46, 104, 286, 18, -8);
	return s + ground("#35bfb1", "p");
}
function king() {
	const wall = "#e5553d";
	let s = `<rect width="390" height="312" fill="${wall}"/>`;
	// brick marks, sparse
	[[24, 150], [120, 70], [250, 60], [356, 130], [92, 236], [300, 226], [20, 250], [366, 250]].forEach(([x, y]) => { s += `<path d="M${x} ${y}h26M${x + 12} ${y + 12}h26" stroke="#c9432d" stroke-width="5" fill="none"/>`; });
	// far: the great window behind the throne, pale and without line
	s += `<path d="M82 312V170a113 113 0 0 1 226 0v142z" fill="#f07a58"/><path d="M100 312V172a95 95 0 0 1 190 0v140z" fill="#ffb37f"/><path d="M118 312V174a77 77 0 0 1 154 0v138z" fill="#ffd9a0"/>` + `<path d="M195 96v216M118 200h154" stroke="#ffb37f" stroke-width="5" fill="none"/>`;
	// gold columns at both edges
	const col = (x) => { const c = L.mk(1); return c.S(`M${x - 17} 294V96h34v198z`, "#f6c93a", "#e39a12", { off: 8 }) + `<path d="M${x - 6} 100v190M${x + 5} 100v190" stroke="#e39a12" stroke-width="${I}" fill="none"/>` + c.S(`M${x - 24} 96q0 -14 8 -14h32q8 0 8 14z`, "#fbe07a", "#e39a12", { off: 3 }) + c.S(`M${x - 25} 294q0 -14 8 -14h34q8 0 8 14z`, "#fbe07a", "#e39a12", { off: 3 }); };
	s += col(40) + col(350);
	// banners with the crown
	const ban = (x) => { const c = L.mk(1); return c.S(`M${x - 15} 132h30v66l-15 -12l-15 12z`, "#2d76ff", "#1b4fc9", { off: 4 }) + L.sym(42, x, 158, 22); };
	s += ban(88) + ban(302);
	// drapes swag across the top and fall down the sides
	const c = L.mk(1);
	s += c.S(`M-6 -6h402v40q-50 44 -100 8q-50 40 -101 6q-51 34 -101 -6q-50 36 -100 -8z`, "#b3331f", "#8a2112", { off: 6 });
	s += `<path d="M-6 34q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${L.YELLOW}" stroke-width="4"/><path d="M-6 37q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${INK}" stroke-width="${I}"/>`;
	s += c.S(`M-6 20h26q6 70 -8 130q-4 40 6 96h-24z`, "#c73a26", "#8a2112", { off: 5 }) + c.S(`M396 20h-26q-6 70 8 130q4 40 -6 96h24z`, "#c73a26", "#8a2112", { off: 5 });
	[[94, 44], [195, 52], [296, 44]].forEach(([x, y]) => { s += c.S(L.circ(x, y, 6), L.YELLOW, "#e39a12", { off: 2 }); });
	// the dais: red carpet with gold trim and gems
	s += ledge("#c73a26", "#f6c93a", Array.from({ length: 9 }, (_, j) => `<circle cx="${j * 46 + 12}" cy="317" r="3.400" fill="${j % 2 ? L.BLUE : "#ffbcdd"}" stroke="${INK}" stroke-width="1"/>`).join(""), `<path d="M-4 300h398" stroke="#e5553d" stroke-width="3" fill="none"/>`);
	s += L.sym(54, 96, 286, 20, -8) + L.sym(54, 296, 288, 16, 10);
	return s + ground("#f6c93a", "k");
}
const MAKE = { donut, flame, cherry, eye, plant, king };
export function backdrop(world = 0) {
	const key = typeof world === "number" ? KEYS[world] : world === "power" ? "plant" : world === "crown" ? "king" : world;
	L.resetIds();
	return L.svgOpen(390, 844) + MAKE[key]() + "</svg>";
}
export default { backdrop, KEYS, STAGE };
