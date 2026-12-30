/* Drawing hand shared by the maps5 lairs. Units are screen px on a phone. Line rule: contour 2.2, inner 1.5, ink #081732.
   pen(k): k is the scale the drawing will be shown at, so lines stay 2.2 / 1.5 on screen. Light comes from the upper left: S() puts one shade shape on the lower right. */
export const INK = "#081732", CREAM = "#f4f2eb", CREAM_D = "#d9d6cc", YELLOW = "#f9d744", YELLOW_D = "#e0a800", RED = "#f16932", RED_D = "#c9401a", BLUE = "#2d76ff", TEAL = "#017a71", WOOD = "#c98032", WOOD_D = "#8a4f14";
export const n = (v) => +(+v).toFixed(2);
export const circ = (cx, cy, r) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`;
export const ell = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;
export const rr = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}q${r} 0 ${r} ${r}v${n(h - 2 * r)}q0 ${r} ${-r} ${r}h${n(-(w - 2 * r))}q${-r} 0 ${-r} ${-r}v${n(-(h - 2 * r))}q0 ${-r} ${r} ${-r}z`;
const h2 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = h2(a), B = h2(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
/** Closed bumpy ring: N round lobes that swell outward by amp. */
export const scallop = (cx, cy, r, amp, N, ph = 0, sy = 1) => { let d = ""; for (let j = 0; j <= N; j++) { const a = ph + j / N * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * sy; if (!j) d = `M${n(x)} ${n(y)}`; else { const am = a - Math.PI / N, rc = r + amp * 2; d += `Q${n(cx + Math.cos(am) * rc)} ${n(cy + Math.sin(am) * rc * sy)} ${n(x)} ${n(y)}`; } } return d + "z"; };
let uid = 0;
const J = `stroke-linejoin="round" stroke-linecap="round"`;
export function pen(k = 1) {
	const o = n(2.2 / k), i = n(1.5 / k), c = { k, o, i };
	/** Filled shape, shade on the lower right, optional clipped extras, then the contour. lw 0: no contour. */
	c.S = (d, fill, dark, { off = 3, lw = o, rule = "", inside = "" } = {}) => {
		const er = rule ? ` fill-rule="${rule}" clip-rule="${rule}"` : ""; let s = "";
		if (dark || inside) { const id = `a${++uid}`; s += `<clipPath id="${id}"><path d="${d}"${er}/></clipPath><path d="${d}" fill="${dark || fill}"${er}/><g clip-path="url(#${id})">${dark ? `<path d="${d}" fill="${fill}"${er} transform="translate(${-off} ${-off})"/>` : ""}${inside}</g>`; }
		else s += `<path d="${d}" fill="${fill}"${er}/>`;
		if (lw) s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${lw}" ${J}${er}/>`;
		return s;
	};
	c.F = (d, fill, op = 1) => `<path d="${d}" fill="${fill}"${op === 1 ? "" : ` opacity="${op}"`}/>`;
	c.L = (d, lw = i, col = INK, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(lw)}" ${J}${op === 1 ? "" : ` opacity="${op}"`}/>`;
	/** White highlight stroke. */
	c.H = (d, lw = 2.2, op = 0.85, col = "#fff") => c.L(d, lw / Math.sqrt(k), col, op);
	/** A tube (pole, rope, rail): colour with the contour round it. */
	c.T = (d, w, col) => c.L(d, w + 2 * o) + c.L(d, w, col);
	return c;
}
/** Place a drawing made around 0,0. */
export const at = (x, y, body, s = 1, flip = false) => `<g transform="translate(${n(x)} ${n(y)}) scale(${flip ? -s : s} ${s})">${body}</g>`;
/** A part that moves. The inner group has its pivot at its own 0,0, so animate() can turn or stretch it with svgOrigin "0 0". tr: pose at time t for still frames. */
export const anim = (name, px, py, body, tr = "", attr = "") => `<g transform="translate(${n(px)} ${n(py)})"><g data-anim="${name}"${tr ? ` transform="${tr}"` : ""}${attr ? " " + attr : ""}><g transform="translate(${n(-px)} ${n(-py)})">${body}</g></g></g>`;
/** A prop for scattering: body(c, opts) drawn in its own units, s0 brings it to phone px. opts.s extra size, opts.k outer scale to keep lines right, opts.flip. */
export const prop = (body, s0 = 1) => (opts = {}) => { const s = s0 * (opts.s ?? 1); return `<g transform="scale(${opts.flip ? -s : s} ${s})">${body(pen(s * (opts.k ?? 1)), opts)}</g>`; };
export const shadow = (x, y, rx, ry = rx * 0.3, op = 0.16) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${INK}" opacity="${op}"/>`;
export const sparkle = (x, y, r, col = "#fff") => `<path d="M${n(x)} ${n(y - r)}q${n(r * 0.18)} ${n(r * 0.82)} ${n(r)} ${n(r)}q${n(-r * 0.82)} ${n(r * 0.18)} ${n(-r)} ${n(r)}q${n(-r * 0.18)} ${n(-r * 0.82)} ${n(-r)} ${n(-r)}q${n(r * 0.82)} ${n(-r * 0.18)} ${n(r)} ${n(-r)}z" fill="${col}"/>`;
export const star = (x, y, r) => { let d = ""; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? r * 0.45 : r; d += `${j ? "L" : "M"}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; } return d + "z"; };
/** The lair platform: a thick disc seen from the front and above. inner(clipId) is drawn on the top face inside the rim. */
export function plat(c, cx, cy, rx, ry, depth, { top, rim, side, sideD, rimW = 6, inner = "", sideIn = "" }) {
	const sd = `M${cx - rx} ${cy}v${depth}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-depth}z`, irx = rx - rimW, iry = ry - rimW * ry / rx * 1.15;
	return c.S(sd, side, sideD, { off: 5, inside: sideIn }) + c.S(ell(cx, cy, rx, ry), rim) + c.S(ell(cx, cy - 0.6, irx, iry), top, null, { lw: c.i, inside: inner });
}
export const padlock = (c, x, y, s = 1) => at(x, y, c.L(`M-3.4 -3v-3.2a3.4 3.4 0 0 1 6.800 0v3.2`, c.o / s + 1.2 / s) + c.L(`M-3.4 -3v-3.2a3.4 3.4 0 0 1 6.800 0v3.2`, 1.6, CREAM_D) + pen(c.k * s).S(rr(-6, -4, 12, 10, 2.5), YELLOW, YELLOW_D, { off: 1.5 }) + c.F(circ(0, 0.6, 1.5), INK), s);
/** Two eyes in the dark: the only tease of a boss before the fight. */
export const eyes = (x, y, r = 3.2, gap = 5, name = "blink") => anim(name, x, y, `<ellipse cx="${n(x - gap)}" cy="${y}" rx="${r}" ry="${n(r * 1.25)}" fill="#fff"/><ellipse cx="${n(x + gap)}" cy="${y}" rx="${r}" ry="${n(r * 1.25)}" fill="#fff"/><circle cx="${n(x - gap + 0.8)}" cy="${n(y + 0.6)}" r="${n(r * 0.5)}" fill="${INK}"/><circle cx="${n(x + gap + 0.8)}" cy="${n(y + 0.6)}" r="${n(r * 0.5)}" fill="${INK}"/>`);
