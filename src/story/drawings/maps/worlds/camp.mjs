/* Flame Camp lair: a camp clearing. The big tent's doorway is cut in the shape of a flame (the boss symbol) and its pennant is a flame too; the clearing is ringed with stones like a fire pit.
   Thumbnails weighed: (a) one huge bonfire as the lair: nowhere to hide a boss, the player would stand in fire; (b) a totem pole with a flame on top: a sticker on a stick; (c) a tent with a flame-shaped door, laced shut until the fight, a fire and seats round a stone-ringed clearing: chosen. */
import { INK, CREAM, CREAM_D, YELLOW, YELLOW_D, RED, BLUE, TEAL, WOOD, WOOD_D, n, circ, ell, rr, pen, at, anim, prop, shadow, sparkle, plat, padlock, eyes } from "./_art.mjs";
const OR = "#f9a93a", OR_L = "#fcc66a", OR_D = "#e07a1f", PALE = "#fee7bd", DEEP = "#9c4a12", FL = "#f16932", FL_D = "#d1451a", CANVAS = "#fff6dc", CANVAS_D = "#ecd49c", PINE = "#1f8f6a", PINE_D = "#0f6a55", STONE = "#e6e2d6", STONE_D = "#b9b4a6", LOG = "#c9782b", LOG_D = "#8a4410", LOG_L = "#f0c48a", NIGHT = "#4a2148";
const FLAME = `M-2 -98c6 16 26 26 26 52c0 6-1 10-2 13c3-3 5-7 6-10c4 22-10 37-28 37s-30-13-30-31c0-13 8-20 12-29c2 6 4 9 8 11c-3-15 6-28 8-43z`;

/* ---------- parts ---------- */
/** Three-tone flame, base centre at 0,0 (about 60 wide, 92 tall). Each tongue is its own moving part. */
const flameB = (c, name = "flame") => at(0, 6, anim(name, 0, -6, c.S(FLAME, FL, FL_D, { off: 4 }), "", `data-i="0"`) + anim(name, 0, -6, c.F(`M-1 -62c3 10 15 15 15 30c0 12-7 20-15 20s-17-7-17-19c0-8 4-12 7-17c1 3 3 5 5 6c-1-8 4-13 5-20z`, "#f8ae05"), "", `data-i="1"`) + anim(name, 0, -6, c.F(`M-1 -38c2 6 8 9 8 16c0 6-4 10-8 10s-9-4-9-10c0-5 3-7 5-10c0 2 1 3 2 3c0-3 1-6 2-9z`, YELLOW), "", `data-i="2"`));
const logB = (c, { w = 46 } = {}) => c.S(`M${-w / 2 + 6} -15h${w - 12}q7 0 7 7.500t-7 7.500h${-(w - 12)}q-7 0-7-7.500t7-7.500z`, LOG, LOG_D, { off: 3, inside: c.L(`M${-w / 2 + 16} -10h10M${-2} -6h12`, c.i, LOG_D) }) + c.S(ell(-w / 2 + 6, -7.5, 5, 7.5), LOG_L, null) + c.L(ell(-w / 2 + 6, -7.5, 2.2, 3.6), c.i * 0.8, LOG_D) + c.T(`M${w / 2 - 14} -15q1 -6 6 -7`, 1.6, LOG);
const firewood = (c) => c.S(`M-22 2l40 -13q4 -1 5 3l1 4q1 4-3 5l-40 13q-4 1-5-3l-1-4q-1-4 3-5z`, LOG, LOG_D, { off: 2.5 }) + c.S(`M22 2l-40 -13q-4 -1-5 3l-1 4q-1 4 3 5l40 13q4 1 5-3l1-4q1-4-3-5z`, "#d98a3a", LOG_D, { off: 2.5 }) + c.S(ell(23.500, 9.500, 3.6, 6), LOG_L, null, { lw: c.i });
const ROCK = ["#a8998a", "#8f8177", "#b9aa98", "#9a8a78"], ROCK_D = "#675c55", ROCK_L = "#d2c6b4";
const rnd = (j, q) => { const v = Math.sin((j + 1) * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v); };
/** One rough rock: flat facets, a lit face on the upper left, a crack. Centre x,y; r is about half its width. */
const rock = (c, x, y, r, j = 0) => {
	const w = r * (1 + rnd(j, 1) * 0.35), h = r * (0.78 + rnd(j, 2) * 0.4), P = [[-w, h * 0.4], [-w * 0.86, -h * 0.3], [-w * 0.34, -h * (0.82 + rnd(j, 3) * 0.2)], [w * 0.36, -h * (0.66 + rnd(j, 4) * 0.34)], [w * 0.92, -h * 0.12], [w, h * 0.42], [w * 0.3, h * 0.62], [-w * 0.52, h * 0.6]].map(([a, b]) => [n(x + a), n(y + b)]);
	const d = "M" + P.map((p) => p.join(" ")).join("L") + "z", face = `M${P[1].join(" ")}L${P[2].join(" ")}L${P[3].join(" ")}L${n(x + w * 0.1)} ${n(y - h * 0.08)}L${n(x - w * 0.5)} ${n(y + h * 0.05)}z`;
	return c.S(d, ROCK[j % 4], ROCK_D, { off: r * 0.3, inside: c.F(face, ROCK_L, 0.75) }) + c.L(`M${n(x + w * 0.1)} ${n(y - h * 0.08)}l${n(r * 0.22)} ${n(h * 0.3)}l${n(-r * 0.16)} ${n(h * 0.22)}`, c.i * 0.9);
};
const stones = (c, cx, cy, rx, ry, N, r = 6, half = 0) => { const L = []; for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2 + 0.2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; if (half && Math.sin(a) < -0.05 * half) continue; L.push([y, rock(c, x, y, r * (0.78 + rnd(j, 7) * 0.55), j)]); } return L.sort((a, b) => a[0] - b[0]).map((l) => l[1]).join(""); };
const rocksB = (c, { seed = 0 } = {}) => rock(c, 8, -7, 9, seed + 2) + rock(c, -9, -8.500, 13, seed) + rock(c, 4, -4, 6, seed + 5);
const campfireB = (c, { fire = 1 } = {}) => stones(c, 0, 2, 28, 9, 8, 6.5, -9) + firewood(c) + (fire ? at(0, -4, flameB(c), 0.62 * fire) : c.F(ell(0, -2, 8, 3), INK, 0.5)) + stones(c, 0, 3, 28, 9, 8, 6.5, 1);
const pineB = (c, { a = PINE, b = PINE_D } = {}) => c.S(`M-5 0v-14h10v14z`, WOOD, WOOD_D, { off: 2 }) + c.S(`M0 -100q3 0 5 4l14 26q2 4-3 4h-3l16 26q3 5-3 5h-4l16 22q3 5-3 5h-70q-6 0-3-5l16-22h-4q-6 0-3-5l16-26h-3q-5 0-3-4l14-26q2-4 5-4z`, a, b, { off: 5 }) + c.L(`M-5 -66q7 3 13 1M-9 -35q10 4 19 1`, c.i, b) + c.H(`M-9 -78l7 -13`, 2.2, 0.5);
const tentB = (c, { a = OR, b = CREAM } = {}) => c.T(`M0 -58v-12`, 2, WOOD) + c.S(`M0 -70q8 2 12 -1q-3 6 0 9q-6 -3 -12 0z`, FL, null, { lw: c.i }) + c.S(`M-38 0l34 -56q4 -6 8 0l34 56z`, a, OR_D, { off: 4, inside: c.F(`M-20 2l20 -62l-7 62zM22 2l-22 -62l9 62z`, b) }) + c.S(`M-10 0q2 -22 10 -36q8 14 10 36z`, NIGHT, null, { lw: c.i }) + c.L(`M0 -36v36`, c.i, OR_L, 0.01);
const stumpB = (c) => c.S(`M-15 0q-4 0-3-4l3 -16h30l3 16q1 4-3 4z`, LOG, LOG_D, { off: 3, inside: c.L(`M-6 -14v9M6 -12v8`, c.i, LOG_D) }) + c.S(ell(0, -20, 15, 5.5), LOG_L, null) + c.L(ell(0, -20, 8, 2.8), c.i * 0.8, LOG_D) + c.T(`M3 -21l16 -22`, 2.6, WOOD) + c.S(`M13 -46l9 -6q7 4 8 12l-8 3q-2 -6 -9 -9z`, "#dfe6f2", "#a9b6cf", { off: 1.6 });
const lanternB = (c, { lit = true } = {}) => c.L(`M-5 -27q5 -9 10 0`, c.i) + c.S(`M-8 -3h16l-2 3h-12z`, FL, FL_D, { off: 1 }) + c.S(rr(-7, -22, 14, 19, 3), lit ? "#fff1a8" : "#8fa0bf", lit ? YELLOW : "#6c7da0", { off: 2.5, inside: lit ? c.F(`M0 -17q4 5 4 8.500a4 4 0 0 1-8 0q0-3.500 4-8.500z`, OR) : "" }) + c.L(`M-2.300 -22v19M2.300 -22v19`, c.i * 0.01) + c.S(`M-9 -22q0 -5 9 -5t9 5z`, FL, FL_D, { off: 1.5 });
const mallowB = (c) => c.T(`M-14 0l26 -40`, 2.2, WOOD) + [[8, -34], [13.500, -42.500]].map(([x, y], j) => `<g transform="translate(${x} ${y}) rotate(33)">${c.S(rr(-5.5, -4.5, 11, 9, 3), j ? "#fff" : "#fff3d6", j ? "#e6dcc8" : "#e2b877", { off: 1.6, lw: c.i })}</g>`).join("") + c.T(`M-17 0l5 -15M-7 0l-5 -15`, 2, WOOD_D);
const packB = (c) => c.S(rr(-14, -34, 28, 34, 8), TEAL, "#0a5f63", { off: 3.5 }) + c.S(rr(-17, -42, 34, 11, 5), FL, FL_D, { off: 2 }) + c.S(rr(-9, -18, 18, 13, 3), "#35bfb1", null, { lw: c.i }) + c.L(`M-9 -12h18`, c.i) + c.F(circ(0, -12, 1.8), YELLOW) + c.T(`M-10 -31v6M10 -31v6`, 2, CREAM);
const signpostB = (c) => c.T(`M0 0v-48`, 4, WOOD) + c.S(`M-18 -46h30l9 8l-9 8h-30z`, LOG_L, "#d9a460", { off: 2.5 }) + at(-3, -31.500, c.S(FLAME, FL, FL_D, { off: 3, lw: c.i / 0.13 }), 0.13) + c.S(`M16 -24h-28l-8 7l8 7h28z`, CREAM, CREAM_D, { off: 2 }) + c.L(`M-7 -17h16`, c.i, LOG_D);
const woodpileB = (c) => { let s = ""; for (const [x, y] of [[-14, -6.5], [0, -6.5], [14, -6.5], [-7, -18.5], [7, -18.5], [0, -30.500]]) s += c.S(circ(x, y, 7), LOG_L, "#d9a460", { off: 1.8 }) + c.L(circ(x, y, 3.2), c.i * 0.8, LOG_D) ; return c.S(`M-21 0l5 -13h38l5 13z`, LOG, LOG_D, { off: 3 }).replace(/.*/, "") + s; };
const kettleB = (c, { lit = true } = {}) => c.T(`M-18 0l18 -48l18 48`, 2.4, WOOD_D) + c.L(`M0 -46v16`, c.i) + c.L(`M-8 -22q8 -14 16 0`, c.i) + c.S(`M-11 -23h22q3 9 -1 14q-2 3-6 3h-8q-4 0-6-3q-4-5-1-14z`, "#3f6fe8", "#2548b8", { off: 3 }) + c.S(`M10 -20l8 -4l1 3l-8 6z`, "#3f6fe8", null, { lw: c.i }) + c.H(`M-7 -19q-2 4 0 8`, 1.6, 0.7) + (lit ? at(0, 0, flameB(c, "flame"), 0.16) : "");
const rugB = (c, lit) => c.S(ell(0, 0, 26, 10), lit ? FL : OR_D, null, { inside: c.F(ell(0, 0, 20, 7.2), lit ? YELLOW : OR_L) + c.F(ell(0, 0, 13, 4.500), lit ? FL : OR) + c.F(ell(0, 0, 6, 2), lit ? "#fff1a8" : PALE) }) ;

/* ---------- the lair ---------- */
const CX = 150, CY = 186, TX = 128, TY = 162;
function draw({ t = 0, state = "locked", k = 1 } = {}) {
	const c = pen(k), done = state === "done", cur = state === "current", lit = done || cur;
	let s = shadow(128, 163, 92, 8) + shadow(248, 158, 36, 6);
	// pines behind
	s += at(40, 150, pineB(pen(k * 0.95)), 0.95) + at(246, 152, pineB(pen(k * 1.22)), 1.22) + at(270, 160, pineB(pen(k * 0.74), { a: "#2ba37a" }), 0.74) + at(74, 142, pineB(pen(k * 0.6), { a: "#2ba37a" }), 0.6);
	// guy ropes and pegs
	s += c.L(`M92 92L34 166M164 92L226 164`, c.i) + c.T(`M32 168l5 -8M228 166l-5 -8`, 2, WOOD);
	// the tent. A real doorway down to the ground: laced shut before the fight, flaps tied back and lamp-lit after. The pole carries a flame pennant.
	const wave = Math.sin(t * 3) * 6;
	s += c.T(`M${TX} 40v-28`, 2.6, WOOD) + anim("flag", TX, 16, at(TX + 1, 26, c.S(`M0 0c2 -8 12 -10 12 -22c0 -4 -1 -6 -1 -6c8 6 12 14 9 22c-3 8 -12 9 -20 6z`, FL, FL_D, { off: 2, inside: c.F(`M3 -1c2 -5 8 -6 9 -13c4 5 5 9 3 12c-2 3 -7 3 -12 1z`, YELLOW) }), 1).replace("scale(1 1)", "rotate(62)"), `rotate(${n(wave)})`) + c.S(circ(TX, 11, 2.6), YELLOW, null, { lw: c.i });
	const tent = `M${TX - 84} ${TY}L${TX - 6} 40q6 -9 12 0L${TX + 84} ${TY}z`;
	let ins = c.F(`M${TX} 30L${TX - 70} ${TY + 2}h24zM${TX} 30L${TX + 70} ${TY + 2}h-24z`, OR_L);
	let hem = `M${TX - 90} ${TY + 2}v-9`; for (let j = 0; j < 15; j++) hem += `q6 -6 12 0`; hem += `v9z`;
	ins += c.F(hem, OR);
	const top = 76, hw = 30, door = `M${TX} ${top}L${TX - hw} ${TY + 2}h${hw * 2}z`;
	if (done) {
		let room = `<g data-anim="glowin">${c.F(circ(TX, top + 34, 19), "#fff", 0.8)}</g>`;
		room += c.F(`M${TX - 40} ${TY - 12}h80v16h-80z`, OR) + c.F(`M${TX - 16} ${TY - 12}h32v16h-32z`, FL) + c.F(`M${TX - 16} ${TY - 7}h32v2.500h-32z`, YELLOW);
		room += c.T(`M${TX + 8} ${TY - 2}l2 -11M${TX + 20} ${TY - 2}l-2 -11`, 2, WOOD_D) + c.S(rr(TX + 5, TY - 17, 18, 5, 2.500), LOG, LOG_D, { off: 1.5, lw: c.i });
		room += c.L(`M${TX} ${top}v22`, c.i) + c.S(`M${TX - 6} ${top + 24}q0 -4 6 -4t6 4z`, FL, null, { lw: c.i }) + c.S(rr(TX - 5, top + 24, 10, 12, 3), "#fff", YELLOW, { off: 2, lw: c.i });
		ins += c.S(door, "#fff1a8", YELLOW, { off: 9, inside: room });
		// flaps tied back
		for (const d of [-1, 1]) ins += c.S(`M${TX} ${top}L${TX + d * hw} ${TY + 2}h${d * 13}q${-d * 2} -40 ${-d * (hw + 13 - 7)} ${top + 12 - TY - 2}z`, d < 0 ? OR : OR_D, d < 0 ? OR_D : "#c0651a", { off: 2 });
	} else {
		let fl = c.F(`M${TX} ${top - 4}h40v100h-40z`, OR_D);
		if (cur) fl += c.F(`M${TX} ${top + 16}q-8 30 -9 72h18q-1 -42 -9 -72z`, NIGHT) + c.L(`M${TX} ${top + 16}q-8 30 -9 72M${TX} ${top + 16}q8 30 9 72`, c.i) + eyes(TX, TY - 24, 3, 4.2);
		else fl += c.L(`M${TX} ${top}v90`, c.i);
		ins += c.S(door, OR, null, { inside: fl });
		for (const y of cur ? [top + 12] : state === "locked" ? [top + 18, top + 38] : [top + 18, top + 38, top + 58]) ins += c.T(`M${TX - 5} ${y}h10`, 2.6, LOG_L);
		if (state === "locked") ins += padlock(c, TX, TY - 22, 1.3);
	}
	s += c.S(tent, CANVAS, CANVAS_D, { off: 7, inside: ins }) + c.H(`M${TX - 58} ${TY - 46}L${TX - 22} ${TY - 104}`, 2.4, 0.9);
	// lantern on a hook, right
	s += c.T(`M212 170v-58q0 -12 11 -12q8 0 8 7`, 2.6, WOOD_D) + anim("sway", 231, 107, at(231, 136, lanternB(pen(k), { lit })), `rotate(${n(Math.sin(t * 1.7) * 5)})`);
	if (lit) s += anim("glow", 231, 124, c.F(circ(231, 124, 15), "#fff3a6", 0.45));
	// log seats behind the clearing
	s += at(84, 178, logB(pen(k), { w: 44 })) + at(222, 182, logB(pen(k), { w: 40 }), 1, true);
	// the clearing: packed earth in a ring of stones
	s += shadow(CX, CY + 14, 66, 26, 0.14);
	s += stones(c, CX, CY, 62, 27, 15, 9, -1);
	const pc = pen(k * 0.5), mark = `<g transform="translate(${CX} ${CY + 19.500}) scale(.8 .37)">${pc.S(FLAME, FL, FL_D, { off: 5, lw: c.i / 0.48 }) + pc.F(`M-1 -62c3 10 15 15 15 30c0 12-7 20-15 20s-17-7-17-19c0-8 4-12 7-17c1 3 3 5 5 6c-1-8 4-13 5-20z`, "#f8ae05") + pc.F(`M-1 -38c2 6 8 9 8 16c0 6-4 10-8 10s-9-4-9-10c0-5 3-7 5-10c0 2 1 3 2 3c0-3 1-6 2-9z`, YELLOW)}</g>`;
	s += plat(c, CX, CY, 55, 23.500, 8, { top: PALE, rim: OR, side: OR_D, sideD: DEEP, rimW: 5, inner: c.F(ell(CX, CY, 40, 15), "#fff3d6", 0.7) + mark });
	s += stones(c, CX, CY + 4, 62, 27, 15, 9, 1);
	// the camp fire, front right, with marshmallows; cold until the fight
	s += shadow(238, 230, 30, 6);
	if (state === "locked" || state === "open") s += `<g data-anim="smoke" data-i="0">${c.L(`M238 206q-6 -7 0 -13t0 -13`, 2.4, "#fff", 0.7)}</g>`;
	s += at(238, 224, campfireB(pen(k), { fire: done ? 1.12 : cur ? 0.62 : 0 }));
	if (lit) s += [[226, 176, 0], [248, 168, 1], [238, 156, 2]].map(([x, y, j]) => `<g data-anim="ember" data-i="${j}">${c.F(circ(x, y + (done ? 0 : 22), 1.7), j % 2 ? YELLOW : FL)}</g>`).join("");
	s += at(278, 232, mallowB(pen(k * 0.9)), 0.9, true);
	// front left: a stump, a pack and the rug where the boss will stand
	s += shadow(24, 200, 18, 4) + at(22, 200, stumpB(pen(k * 0.85)), 0.85) + at(46, 196, packB(pen(k * 0.62)), 0.62).replace(/^/, "");
	s += at(60, 226, rugB(c, done));
	return `<g class="lair lair-camp" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
	const q = (name) => Array.from(root.querySelectorAll(`[data-anim="${name}"]`)), tl = gsap.timeline(), O = { svgOrigin: "0 0" };
	// signature: every tongue of flame flickers at its own speed (stretch and lean from the base)
	q("flame").forEach((el, j) => { const i = +el.getAttribute("data-i"); tl.fromTo(el, { scaleY: 0.94, scaleX: 1.04, skewX: -3 - i, ...O }, { scaleY: 1.1 + i * 0.05, scaleX: 0.95, skewX: 4 + i * 2, duration: 0.34 + i * 0.09, ease: "sine.inOut", repeat: -1, yoyo: true }, j * 0.07); });
	// ambient: pennant waves, lantern sways and glows, embers or smoke rise, eyes blink in the tent
	if (q("flag").length) tl.fromTo(q("flag"), { rotation: -7, scaleY: 0.92, ...O }, { rotation: 8, scaleY: 1.06, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("sway").length) tl.fromTo(q("sway"), { rotation: -5, ...O }, { rotation: 5, duration: 1.7, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("glow").length) tl.fromTo(q("glow"), { opacity: 0.25 }, { opacity: 0.6, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("glowin").length) tl.fromTo(q("glowin"), { opacity: 0.3 }, { opacity: 0.85, duration: 0.7, ease: "sine.inOut", repeat: -1, yoyo: true }, 0);
	if (q("ember").length) tl.fromTo(q("ember"), { y: 30, x: 0, opacity: 0 }, { keyframes: [{ y: 14, x: 3, opacity: 1, duration: 0.8 }, { y: -6, x: -3, opacity: 0, duration: 1 }], ease: "none", repeat: -1, stagger: 0.6 }, 0);
	if (q("smoke").length) tl.fromTo(q("smoke"), { y: 6, opacity: 0 }, { keyframes: [{ y: 0, opacity: 0.7, duration: 1.2 }, { y: -8, opacity: 0, duration: 1.4 }], ease: "none", repeat: -1 }, 0);
	if (q("blink").length) tl.to(q("blink"), { keyframes: [{ scaleY: 0.1, duration: 0.09 }, { scaleY: 1, duration: 0.09 }], repeat: -1, repeatDelay: 3.1, ...O }, 1.4);
	return tl;
}
export default {
	key: "camp", size: [300, 244], anchor: [CX, CY], spots: { boss: [60, 225], door: [TX, TY] }, draw, animate,
	props: { tent: prop(tentB, 0.62), pine: prop(pineB, 0.6), log: prop(logB, 0.8), stump: prop(stumpB, 0.8), lantern: prop(lanternB, 1), marshmallows: prop(mallowB, 0.85), backpack: prop(packB, 0.72), signpost: prop(signpostB, 0.8), woodpile: prop(woodpileB, 0.8), kettle: prop(kettleB, 0.8), campfire: prop(campfireB, 0.7), rocks: prop(rocksB, 0.9) },
};
