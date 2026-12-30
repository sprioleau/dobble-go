/* Stage effects: camera shake for a hit and the iris wipe between shots. Pure functions of time. */
import { INK, E, n, seg, lerp } from "./_fx.mjs";

export const impactDur = 0.35;
/** Camera shake for a hit, t seconds since the impact (0 to 0.35). The first frame is already off centre (the smack), then it rings down.
    Returns { x, y, scale }; use shake() to apply it. power 1 = a normal hit, 1.6 = the last hit. */
export function impact(t, power = 1) {
	if (!(t >= 0) || t >= impactDur) return { x: 0, y: 0, scale: 1 };
	const d = (1 - t / impactDur) ** 2;
	return { x: n(8 * power * d * Math.cos(t * 2 * Math.PI * 11)), y: n(5 * power * d * Math.sin(t * 2 * Math.PI * 14 + 0.6)), scale: +(1 + 0.03 * power * d).toFixed(4) };
}
/** Wrap a stage in the camera: scale around (cx, cy), then move. */
export const shake = (body, cam, cx = 195, cy = 300) => (cam.x || cam.y || cam.scale !== 1 ? `<g transform="translate(${n(cx + cam.x)} ${n(cy + cam.y)}) scale(${cam.scale}) translate(${-cx} ${-cy})">${body}</g>` : body);

export const irisDur = 0.5;
/** The open radius of the iris at progress t (0 to 1). dir "out": closes on (x, y), with a short hold on a small circle before it shuts (the classic beat).
    dir "in": opens from (x, y), with a small overshoot. */
export function irisRadius(t, dir = "out", x = 195, y = 300, { w = 390, h = 844, hold = 52 } = {}) {
	const R = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)) + 4;
	if (dir === "in" || dir === 1) return t <= 0 ? 0 : t >= 1 ? R : t < 0.3 ? hold * E.backOut(t / 0.3) : lerp(hold, R, E.in(seg(t, 0.36, 1)));
	return t <= 0 ? R : t >= 1 ? 0 : t < 0.55 ? lerp(R, hold, E.out(t / 0.55)) : t < 0.72 ? hold + 5 * Math.sin((t - 0.55) / 0.17 * Math.PI) : hold * (1 - E.in(seg(t, 0.72, 1)));
}
/** Iris wipe in ink, as an svg path that covers the 390 x 844 screen except a circle on (x, y). t is progress 0 to 1 (play it over irisDur seconds).
    dir "out" closes to black, dir "in" opens from black. */
export function iris(t, dir = "out", x = 195, y = 300, opt = {}) {
	const { w = 390, h = 844 } = opt, r = irisRadius(t, dir, x, y, opt), frame = `M-12 -12H${w + 12}V${h + 12}H-12z`;
	if (r >= Math.hypot(w, h)) return "";
	const hole = r > 0.4 ? `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z` : "";
	return `<path d="${frame}${hole}" fill="${INK}" fill-rule="evenodd"/>`;
}
export default { impact, impactDur, shake, iris, irisRadius, irisDur };
