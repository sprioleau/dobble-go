/* Power Plant (world 4, boss Zap, never drawn here). Second pass after the owner's review: a generator hall with a real roller gate at ground level
   (down with hazard stripes = shut, rolled up on a glowing turbine and coil = open), a huge bolt sign on the roof (grey, then blazing), the bolt set into the stage,
   and proper billowing plumes from the stacks. Thumbnails compared: A bolt-shaped doorway (first pass: read as a sign, not a door, rejected); B sliding barn doors
   (too close to the orchard); C roller gate under the roof sign (chosen: shut and open read in one glance).*/
import { INK, n, ell, rr, pen, at, pivot, shadow, slab, glint, motion, props } from "./_lpc.mjs";
const TEAL = "#35bfb1", TEAL_L = "#8fe3d9", TEAL_D = "#149488", DEEP = "#0a5f63", NIGHT = "#0d2740", YEL = "#f9d744", YEL_D = "#e0a800", GLOW = "#fff6b8", STEEL = "#cfdbe8", STEEL_D = "#8fa3bb", CONC = "#e3ecf0", CONC_D = "#a3b6c8", KERB = "#e9fbf8", RED = "#f16932", RED_D = "#c9401a", CREAM = "#f4f2eb", CREAM_D = "#d3d0c6", COPPER = "#f0984a", COPPER_D = "#b9571c", GREEN = "#7fcf62";
const tube = (P, d, w, col) => P.L(d, w + P.o * 2, INK) + P.L(d, w, col);
const zig = (w) => `M${-w} 0l${w * 0.4} -3l${w * 0.4} 5l${w * 0.4} -5l${w * 0.4} 5l${w * 0.4} -2`;
const spark = (P, w) => P.L(zig(w), 6 / P.s, GLOW, `opacity=".75"`) + P.L(zig(w), 2.4 / P.s, YEL) + P.L(zig(w), 0.8 / P.s, "#fff");

const pylon = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 18, 4) + tube(P, "M-14 0L-4 -60L0 -92L4 -60L14 0M-11 -18L8 -38M11 -18L-8 -38M-7 -40L5 -60M7 -40L-5 -60M-22 -62H22M-15 -78H15", 2.2 / s, STEEL) + [[-22, -62], [22, -62], [-15, -78], [15, -78]].map(([x, y]) => P.S(rr(x - 2.5, y + 1, 5, 8, 2), TEAL, null, { line: P.i })).join("") + P.S(ell(0, -94, 3.200), RED, null); };
const PLUME = "M-8 0Q-13 -8 -7 -14Q-18 -22 -8 -31Q-14 -45 3 -47Q9 -60 24 -53Q39 -56 40 -43Q50 -35 40 -26Q42 -15 29 -15Q25 -5 13 -9Q11 -2 8 0z";
/** One billowing cloud per stack: scalloped edge, curls, a shade, leaning with the wind. */
const plume = (P) => pivot(0, 0, "steam", P.S(PLUME, "#fff", "#cfd9e6", { off: 3.5, inside: P.L("M-2 -22q5 -7 12 -2M8 -36q7 -6 13 1q3 5 -2 8M24 -24q6 -3 8 3M-1 -8q4 -4 9 0", P.i, "#a9b8ca") }));
const tower = ({ s = 1, steam = true } = {}) => { const P = pen(s); const d = "M-26 0Q-13 -40 -18 -80H18Q13 -40 26 0Q0 8 -26 0z"; return shadow(3, 1, 30, 6) + P.S(d, CREAM, null, { inside: P.F("M-30 -80H30V-64Q0 -58 -30 -64z", TEAL) + P.L("M-30 -64Q0 -58 30 -64", P.i) + P.F("M6 -90H40V12H14Q4 -40 6 -90z", INK, 0.15) + P.L("M-13 -56Q-10 -34 -17 -10", 3, "#fff", `opacity=".8"`) }) + P.S(ell(0, -80, 18, 5), DEEP, null) + (steam ? at(0, -80, plume(P)) : ""); };
const coil = ({ s = 1, live = true } = {}) => { const P = pen(s); return shadow(0, 0, 17, 4) + P.S(rr(-14, -10, 28, 11, 3), TEAL_D, DEEP, { off: 2 }) + P.S(rr(-6, -48, 12, 39, 2), COPPER, COPPER_D, { off: 2.5, inside: P.L("M-8 -42l16 4M-8 -35l16 4M-8 -28l16 4M-8 -21l16 4M-8 -14l16 4", P.i, COPPER_D) }) + P.S(ell(0, -52, 16, 6.500), STEEL, STEEL_D, { off: 2.5 }) + P.L("M-10 -54Q-4 -57 3 -56.500", P.i * 1.4, "#fff") + (live ? pivot(-17, -60, "zap", `<g transform="rotate(-35)">${spark(P, 5)}</g>`) + pivot(18, -62, "zap", `<g transform="rotate(30)">${spark(P, 5)}</g>`) : ""); };
const jacob = ({ s = 1, t = 0, live = true } = {}) => { const P = pen(s), f = (t * 0.8) % 1; return shadow(0, 0, 18, 4) + tube(P, "M-5 -13L-14 -68M5 -13L14 -68", 2.4 / s, STEEL) + P.S(ell(-14, -69, 3), YEL, null, { line: P.i }) + P.S(ell(14, -69, 3), YEL, null, { line: P.i }) + (live ? pivot(0, -19, "climb", spark(P, 6), `transform="translate(0 ${n(-44 * f)}) scale(${n(1 + 1.5 * f)} 1)"`) : "") + P.S(rr(-16, -14, 32, 15, 3), TEAL_D, DEEP, { off: 2.5, inside: P.F("M-20 -9H20V-5H-20z", YEL) }); };
const console_ = ({ s = 1, on = false } = {}) => { const P = pen(s); return shadow(1, 0, 23, 5) + P.S(rr(-19, -24, 38, 25, 3), TEAL_D, DEEP, { off: 3 }) + P.S("M-22 -22L-17 -37H17L22 -22z", STEEL, STEEL_D, { off: 2.5 }) + P.S(ell(-11, -11, 3.200), RED, null, { line: P.i }) + P.S(ell(-2, -11, 3.200), YEL, null, { line: P.i }) + P.S(ell(7, -11, 3.200), on ? GREEN : STEEL_D, null, { line: P.i }) + P.S(ell(-8, -30, 4.500, 3), CREAM, null, { line: P.i }) + P.S(rr(3, -34, 10, 6, 2), NIGHT, null, { line: P.i }) + `<g transform="translate(8 -31) rotate(${on ? -20 : 62})">` + tube(P, "M0 0V-17", 2.2 / s, STEEL) + P.S(ell(0, -19, 4), on ? GREEN : RED, null) + "</g>"; };
const battery = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 15, 3.500) + P.S(rr(-5, -36, 10, 6, 2), STEEL, STEEL_D, { off: 1 }) + P.S(rr(-12, -32, 24, 33, 4), TEAL, TEAL_D, { off: 3, inside: P.F("M-14 -34H14V-22H-14z", YEL) + P.L("M-14 -22H14", P.i) }) + P.L("M-3 -8H3M0 -11V-5", P.o) + P.L("M-8 -27Q-8.500 -15 -8 -5", 2.4, "#fff", `opacity=".7"`); };
const drum = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 22, 4.500) + P.S(rr(-12, -24, 24, 20, 2), COPPER, COPPER_D, { off: 2, inside: P.L("M-12 -19H12M-12 -14H12M-12 -9H12", P.i, COPPER_D) }) + P.S(rr(-20, -30, 8, 31, 3.500), CREAM, CREAM_D, { off: 2 }) + P.S(rr(12, -30, 8, 31, 3.500), CREAM, CREAM_D, { off: 2 }) + P.L("M16 -8Q26 -4 24 2Q22 6 30 5", P.o, COPPER_D); };
const transformer = ({ s = 1 } = {}) => { const P = pen(s); return shadow(1, 0, 22, 5) + [-10, 0, 10].map((x) => P.L(`M${x} -30V-38`, P.o) + P.S(rr(x - 3.500, -44, 7, 9, 3), CREAM, CREAM_D, { off: 1.5, line: P.i })).join("") + P.S(rr(-18, -31, 36, 32, 3), STEEL, STEEL_D, { off: 3 }) + P.L("M-11 -24V-6M-5 -24V-6M1 -24V-6", P.i, STEEL_D) + P.S("M7 -8L14 -22L21 -8z", YEL, null, { line: P.i }) + P.L("M14 -17V-12.500", P.i) ; };
const lamp = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 9, 2.500) + P.S(rr(-2.500, -34, 5, 35, 2), STEEL, STEEL_D, { off: 1.5 }) + P.S(rr(-7, -38, 14, 5, 2), NIGHT, null) + pivot(0, -44, "beacon", P.F(ell(0, 0, 12), RED, 0.3)) + P.S("M-6 -38V-43Q-6 -50 0 -50Q6 -50 6 -43V-38z", RED, RED_D, { off: 2 }) + P.L("M-3 -45Q-2 -47 0 -47.500", P.i, "#fff"); };
const cone = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 13, 3) + P.S(rr(-12, -4, 24, 5, 2), RED, RED_D, { off: 1 }) + P.S("M-8 -3L-2.500 -27Q0 -30 2.500 -27L8 -3z", RED, RED_D, { off: 2.5, inside: P.F("M-10 -17H10V-11H-10z", CREAM) }); };
const gauge = ({ s = 1 } = {}) => { const P = pen(s); return shadow(0, 0, 10, 2.500) + P.S(rr(-3, -18, 6, 19, 2), STEEL, STEEL_D, { off: 1.5 }) + dial(P, 0, -30, 13); };
function dial(P, x, y, r, rot = 20) { return at(x, y, P.S(ell(0, 0, r), YEL, YEL_D, { off: 2 }) + P.S(ell(0, 0, r - 3.500), CREAM, null, { line: P.i, inside: P.F(`M0 0L${r} ${-r}V${r * 0.2}z`, RED, 0.9) }) + P.L(`M${-r + 5.500} 0h2M0 ${-r + 5.500}v2M${r - 7.500} 0h2`, P.i) + pivot(0, 0, "needle", P.L(`M0 1.500L${-(r - 6) * 0.6} ${-(r - 6) * 0.75}`, P.o), `transform="rotate(${rot})"`) + P.F(ell(0, 0, 1.800), INK)); }

const BOLT = "M2 -78L18 -78L8 -48L20 -48L-9 -3L-3 -35L-18 -35z";
const GATE = "M-33 2V-53q0 -4 4 -4H29q4 0 4 4V2z";
function hall(P, state) {
	const lit = state !== "locked", done = state === "done"; let s = shadow(4, 2, 76, 9, 0.18);
	// the roof sign: a huge bolt on two struts
	s += P.L("M-12 -76V-92M12 -76V-90", P.o * 1.5);
	if (done) s += pivot(0, -122, "hum", P.L("M-26 -22l-8 -5M-30 2l-9 2M-22 24l-7 6M26 -26l8 -6M31 -2l9 -1M22 22l7 6M-2 -36l-2 -9", 2.8, YEL));
	s += `<g transform="translate(-1 -84) scale(.94)">` + pen(0.94).S(BOLT, done ? YEL : STEEL, done ? YEL_D : STEEL_D, { off: 4, inside: done ? pen(0.94).L("M8 -72L-8 -40", 3.4, "#fff", `opacity=".8"`) : "" }) + "</g>";
	// hall
	s += P.S(rr(-66, -72, 132, 75, 3), TEAL, TEAL_D, { off: 5, inside: P.F("M-70 -6H70V6H-70z", DEEP) + P.L("M-70 -6H70", P.i) + P.L("M-59 -62V-12", 3, TEAL_L, `opacity=".8"`) });
	s += P.S(rr(-72, -80, 144, 11, 4), TEAL_L, TEAL, { off: 2.5 });
	s += at(-54, -80, pivot(0, -6, "beacon", P.F(ell(0, 0, 11), RED, lit ? 0.35 : 0)) + P.S("M-5 0V-5Q-5 -11 0 -11Q5 -11 5 -5V0z", lit ? RED : STEEL_D, null) + P.S(rr(-7, -1, 14, 4, 1.5), NIGHT, null, { line: P.i }));
	s += dial(P, -51, -44, 11.500, done ? 98 : -62);
	for (const [x, y, k] of [[41, -62, 0], [53, -62, 1], [41, -50, 2], [53, -50, 3]]) s += P.S(rr(x, y, 9.500, 9.500, 2), done || (lit && k === 1) ? YEL : DEEP, null, { line: P.i });
	s += P.S(rr(41, -30, 21.500, 12, 2), DEEP, null, { line: P.i }) + P.L("M44 -26h15M44 -22h15", P.i, TEAL);
	// the roller gate
	if (done) s += P.F("M-33 2L-46 24H46L33 2z", GLOW, 0.6);
	s += P.L(GATE, 12.4, INK) + P.L(GATE, 8, YEL) + P.L("M-33 2V-53q0 -4 4 -4H29q4 0 4 4V2", 8, INK, `stroke-dasharray="6 7" stroke-linecap="butt"`);
	if (!done) {
		let lines = ""; for (let y = -50; y < 0; y += 6) lines += `M-36 ${y}H36`;
		s += P.S(GATE, STEEL, STEEL_D, { off: 4, inside: P.L(lines, P.i, STEEL_D) + P.F("M-36 -10H36V4H-36z", YEL) + [-34, -20, -6, 8, 22].map((x) => P.F(`M${x} 4l7 -14h7l-7 14z`, INK)).join("") + P.L("M-36 -10H36", P.i) }) + P.S(rr(-7, -22, 14, 5, 2), NIGHT, null, { line: P.i });
		if (lit) s += pivot(0, 3, "hum", P.L("M-29 0H29", 3, GLOW), `opacity=".9"`);
	} else {
		let inn = P.F(ell(-9, -21, 25), "#11707a") + P.F("M-36 -5H36V6H-36z", "#11707a");
		inn += at(-10, -22, P.S(ell(0, 0, 16.500), YEL, YEL_D, { off: 3 }) + pivot(0, 0, "spin", P.L("M0 -12V12M-10.400 -6L10.400 6M-10.400 6L10.400 -6", P.i)) + P.S(ell(0, 0, 4.500), CREAM, null, { line: P.i }) + P.S(rr(-13, 15, 26, 6, 2), STEEL, null, { line: P.i }));
		inn += at(20, 1, P.S(rr(-3, -26, 6, 26, 1.500), COPPER, null, { line: P.i }) + P.S(ell(0, -28, 8, 3.600), STEEL, null, { line: P.i }) + pivot(-6, -34, "zap", `<g transform="rotate(-30)">${spark(P, 3.500)}</g>`) + pivot(6, -36, "zap", `<g transform="rotate(35)">${spark(P, 3.500)}</g>`));
		inn += P.S(rr(-36, -60, 72, 11, 2), STEEL, STEEL_D, { off: 2 }) + P.L("M-36 -55H36", P.i, STEEL_D);
		s += P.S(GATE, "#0b4a52", null, { inside: inn });
	}
	return s;
}
/** Six-sided switch plate with a hazard-striped edge and the bolt set into the top. */
function platform(P, cx, cy, state) {
	const lit = state !== "locked", q = (dx, dy) => `${cx + dx} ${cy + dy}`, top = `M${q(-58, 0)}L${q(-29, -21)}H${cx + 29}L${q(58, 0)}L${q(29, 21)}H${cx - 29}z`, side = `M${q(-58, 0)}V${cy + 10}L${q(-29, 31)}H${cx + 29}L${q(58, 10)}V${cy}L${q(29, 21)}H${cx - 29}z`;
	let st = ""; for (let x = -70; x < 80; x += 13) st += `<path d="M${cx + x} ${cy - 4}l-13 40" stroke="${INK}" stroke-width="6" fill="none"/>`;
	const inner = `M${q(-47, 0)}L${q(-24, -16)}H${cx + 24}L${q(47, 0)}L${q(24, 16)}H${cx - 24}z`;
	return shadow(cx + 3, cy + 14, 62, 22, 0.2) + P.S(side, lit ? YEL : "#e6dfae", null, { inside: st }) + P.S(top, lit ? TEAL_L : "#c9e6e2", null) + P.L(inner, P.i, lit ? TEAL_D : STEEL_D) + P.L(`M${q(-29, 21)}v10M${q(29, 21)}v10`, P.i)
		+ `<g transform="translate(${cx - 1} ${cy + 15.500}) scale(.74 .38)"><path d="${BOLT}" fill="${lit ? YEL : "#e6dfae"}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>` + P.L(`M${q(-48, -3)}L${q(-27, -17)}`, 2.4, "#fff", `opacity=".7"`);
}
const PAD = "M12 234Q10 200 52 193H250Q290 200 288 234Q288 268 246 278H54Q12 268 12 234z";
function draw({ t = 0, state = "locked" } = {}) {
	const P = pen(1), done = state === "done", lit = state !== "locked"; let s = "";
	s += slab(P, PAD, CONC, CONC_D, KERB, 9);
	s += P.L("M30 232Q30 208 56 203H246Q270 208 270 232", P.i, YEL_D, `stroke-dasharray="7 6"`);
	s += at(272, 208, tower({ s: 0.74, steam: done }), 0.74) + at(238, 204, tower({ steam: done }));
	s += at(36, 210, pylon({})) + P.L("M58 148Q66 152 71 140M51 132Q62 136 71 138", P.i);
	s += at(142, 216, hall(P, state));
	if (done) s += pivot(234, 236, "pool", P.L(ell(0, 0, 25, 8.500), 3.4, YEL, `stroke-dasharray="6 5"`) + P.F(ell(0, 0, 25, 8.500), GLOW, 0.5));
	s += platform(P, 150, 242, state);
	s += at(56, 284, jacob({ t, live: done })) + at(270, 284, console_({ on: done }));
	if (done) s += pivot(112, 108, "glint", P.F(glint(5), YEL)) + pivot(176, 124, "glint", P.F(glint(4), YEL)) + pivot(104, 196, "glint", P.F(glint(4), YEL));
	return `<g data-world="power" data-state="${state}">${s}</g>`;
}
function animate(root, gsap) {
	const m = motion(root, gsap);
	m.fromTo("climb", { y: 0, scaleX: 1, opacity: 1 }, { y: -44, scaleX: 2.5, opacity: 0.35, duration: 1.1, repeatDelay: 0.25, ease: "power1.in" }); // signature: the spark climbs the ladder and snaps
	m.to("zap", { opacity: 0, scale: 0.6, duration: 0.12, repeatDelay: 0.5, ease: "steps(2)" }, 0.27);
	m.to("needle", { rotation: "+=9", duration: 0.35 }, 0.4);
	m.fromTo("steam", { scale: 0.95, skewX: -3, x: 0 }, { scale: 1.07, skewX: 4, x: 2, duration: 2.2, yoyo: true, ease: "sine.inOut" }, 0.7); // plumes billow and lean
	m.fromTo("spin", { rotation: 0 }, { rotation: 360, duration: 1.6 });
	m.to("beacon", { opacity: 0, duration: 0.6, ease: "steps(1)" });
	m.to("hum", { opacity: 0.3, duration: 0.5 });
	m.to("glint", { scale: 0.2, opacity: 0.1, duration: 0.45 }, 0.3);
	m.to("pool", { scale: 1.07, duration: 1.2 });
	return m.list;
}
export default { key: "power", size: [300, 300], anchor: [150, 242], bossSpot: [234, 236], draw, animate,
	props: props({ pylon, tower, coil, jacob, console: console_, battery, drum, transformer, lamp, cone, gauge }) };
