/* Shared pen for the light, power and castle lairs. Units are screen px on a phone: contour 2.2, inner 1.5.
   A prop drawn at another scale passes { s } so its lines still land on 2.2 / 1.5. Light comes from the upper left. */
export const INK = "#081732";
let uid = 0;
export const n = (v) => +(+v).toFixed(2);
const h2 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = h2(a), B = h2(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const ell = (cx, cy, rx, ry = rx) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;
export const rr = (x, y, w, h, r = 3) => `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}q${r} 0 ${r} ${r}v${n(h - 2 * r)}q0 ${r} ${-r} ${r}h${n(-(w - 2 * r))}q${-r} 0 ${-r} ${-r}v${n(-(h - 2 * r))}q0 ${-r} ${r} ${-r}z`;
export function pen(s = 1) {
	const o = n(2.2 / s), i = n(1.5 / s);
	/** Closed shape: fill, a darker band on the lower right (dark), extra art clipped inside, then the contour. */
	const S = (d, fill, dark, { off = 3, inside = "", line = o, rule } = {}) => {
		const er = rule ? ` fill-rule="${rule}" clip-rule="${rule}"` : ""; let out;
		if (dark || inside) { const id = `w${++uid}`; out = `<clipPath id="${id}"><path d="${d}"${er}/></clipPath><path d="${d}" fill="${dark || fill}"${er}/><g clip-path="url(#${id})">${dark ? `<path d="${d}" fill="${fill}"${er} transform="translate(${-off} ${-off})"/>` : ""}${inside}</g>`; }
		else out = `<path d="${d}" fill="${fill}"${er}/>`;
		if (line) out += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"${er}/>`;
		return out;
	};
	const L = (d, wd = i, col = INK, extra = "") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(wd)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
	const F = (d, fill, op = 1) => `<path d="${d}" fill="${fill}"${op === 1 ? "" : ` opacity="${op}"`}/>`;
	return { s, o, i, S, L, F };
}
export const at = (x, y, body, s = 1) => `<g transform="translate(${n(x)} ${n(y)})${s === 1 ? "" : ` scale(${s})`}">${body}</g>`;
/** A moving part. It is drawn around 0,0 and placed at x,y by the outer group, so animate() can always use svgOrigin "0 0". */
export const pivot = (x, y, name, body, attr = "") => `<g transform="translate(${n(x)} ${n(y)})"><g data-anim="${name}" ${attr}>${body}</g></g>`;
export const shadow = (cx, cy, rx, ry = rx * 0.3, op = 0.16) => `<path d="${ell(cx, cy, rx, ry)}" fill="${INK}" opacity="${op}"/>`;
/** A slab of ground with a side face and a pale ring (foam, kerb) so the lair sits on any map colour. */
export const slab = (P, d, top, side, ring, h = 8) => `<path d="${d}" transform="translate(0 ${h + 1})" fill="${ring}" stroke="${ring}" stroke-width="9" stroke-linejoin="round"/>` + `<g transform="translate(0 ${h})">${P.S(d, side)}</g>` + P.S(d, top);
/** Four-point glint. */
export const glint = (r) => `M0 ${-r}Q${r * 0.18} ${-r * 0.18} ${r} 0Q${r * 0.18} ${r * 0.18} 0 ${r}Q${-r * 0.18} ${r * 0.18} ${-r} 0Q${-r * 0.18} ${-r * 0.18} 0 ${-r}z`;
/** Looping tweens on [data-anim=name] inside root. Returns the list so the engine can pause or kill them. Nothing runs under prefers-reduced-motion. */
export function motion(root, gsap) {
	const list = [], still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
	const els = (name) => [...root.querySelectorAll(`[data-anim="${name}"]`)];
	const to = (name, vars, each = 0) => { const e = els(name); if (!e.length || still) return; e.forEach((el, k) => list.push(gsap.to(el, { svgOrigin: "0 0", repeat: -1, yoyo: true, ease: "sine.inOut", ...vars, delay: (vars.delay ?? 0) + k * each }))); };
	const fromTo = (name, from, vars, each = 0) => { const e = els(name); if (!e.length || still) return; e.forEach((el, k) => list.push(gsap.fromTo(el, { svgOrigin: "0 0", ...from }, { svgOrigin: "0 0", repeat: -1, ease: "none", ...vars, delay: (vars.delay ?? 0) + k * each }))); };
	/** Go to vars and come straight back, then wait: a blink, a nod, a flicker. */
	const pop = (name, vars, { dur = 0.14, wait = 3, each = 0.4 } = {}) => { const e = els(name); if (!e.length || still) return; e.forEach((el, k) => list.push(gsap.timeline({ repeat: -1, repeatDelay: wait, delay: 0.8 + k * each }).to(el, { svgOrigin: "0 0", ease: "power1.inOut", ...vars, duration: dur, yoyo: true, repeat: 1 }))); };
	return { to, fromTo, pop, list };
}
/** Public prop: fn({ s, flip, k }) scales the drawing by s and keeps the lines at 2.2 / 1.5 (k: extra line factor when the caller scales again). */
export const prop = (fn) => (opts = {}) => { const s = opts.s ?? 1; return `<g transform="scale(${opts.flip ? -s : s} ${s})">${fn({ ...opts, s: s * (opts.k ?? 1) })}</g>`; };
export const props = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, prop(f)]));
