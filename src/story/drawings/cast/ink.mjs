/* The one line rule. Every drawing in v2 is made in units where a character is about 300 tall (view 400 x 400).
   OUT is the contour, IN is for lines inside a shape. The game's own 100 symbols use about 3% of their height: this matches.
   Never write a stroke width by hand: use OUT, IN, or w() when a drawing is made at another scale. */
export const INK = "#081732";
export let OUT = 3.2, IN = 2.2;
/** Line multiplier for a figure that will be shown small, so its contour still lands near 2px. Always put it back to 1: frame() in engine.mjs does. */
export const setLine = (k = 1) => { OUT = k === 1 ? 3.2 : +(3.2 * k).toFixed(3); IN = k === 1 ? 2.2 : +(2.2 * k).toFixed(3); };
export const C = { cream: "#f4f2eb", red: "#f16932", yellow: "#f9d744", pink: "#ffbcdd", blue: "#2d76ff", orange: "#f8ae05", green: "#017a71", sky: "#97c0e6", brown: "#ad5700", lilac: "#c6a5ff" };
/** Line width for a drawing that will be scaled by k, so it still ends up at the same width on screen. */
export const w = (width, k = 1) => +(width / k).toFixed(3);
export const n = (v) => +(+v).toFixed(2);
/** A closed shape. shade and light are extra svg drawn inside it, clipped to it, under the contour. */
let uid = 0;
export const resetIds = () => { uid = 0; };
export function shape(d, fill, { inside = "", line = OUT, extra = "" } = {}) {
	if (!inside) return `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" ${extra}/>`;
	const id = `c${++uid}`;
	return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${inside}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" ${extra}/>`;
}
export const line = (d, width = IN, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const fill = (d, color, opacity = 1) => `<path d="${d}" fill="${color}"${opacity === 1 ? "" : ` opacity="${n(opacity)}"`}/>`;
export const oval = (cx, cy, rx, ry = rx, r = 0) => { const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180); return `M${n(cx - rx * c)} ${n(cy - rx * s)}A${n(rx)} ${n(ry)} ${n(r)} 1 1 ${n(cx + rx * c)} ${n(cy + rx * s)}A${n(rx)} ${n(ry)} ${n(r)} 1 1 ${n(cx - rx * c)} ${n(cy - rx * s)}z`; };
/** A group with a transform around a pivot: move, turn, stretch. */
export const joint = (px, py, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }, body) => `<g transform="translate(${n(px + x)} ${n(py + y)}) rotate(${n(r)}) scale(${+(+sx).toFixed(4)} ${+(+sy).toFixed(4)}) translate(${n(-px)} ${n(-py)})">${body}</g>`;
/** A bendy arm or leg from a to b. bend pushes the elbow sideways (sign picks the side). Same contour as everything else. */
export function limb(ax, ay, bx, by, bend, width, color) {
	const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
	const d = `M${n(ax)} ${n(ay)}Q${n(mx - dy / l * bend * 2)} ${n(my + dx / l * bend * 2)} ${n(bx)} ${n(by)}`;
	return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(width + OUT * 2)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}
export const mix = (a, b, t) => a + (b - a) * t;
