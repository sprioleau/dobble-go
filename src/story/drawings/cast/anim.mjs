/* Write clips as poses over time instead of one track per number.
   clip(rest, dur, options, [[time, { param: value | [value, ease] }, ease for this row], ...])
   - one-shots start at rest and are brought back to rest at the end by themselves; `hold: true` stays on the last pose;
     `loop: true` closes the loop (last = first) by itself; `from: pose` starts from another pose (attack after windup).
   - step: [params] change in one frame (hand shapes, in-front flags): no blending through the shapes in between.
   - a value of "=" (or pin("a", "b")) holds a param where it was until that time, so a later key does not start drifting from 0s.
   - shake: [{ p, t0, t1, amp, hz, grow, decay }] adds a tremble on top of a track.
   - spring: { param: { drive: (pose) => number, k, c, gain, max } } makes a loose part lag behind and overshoot what drives it
     (follow-through for free). The value is added to whatever the track says. */
import { sample, pose as poseAt } from "./engine.mjs";

const FPS = 30;
function bake(track, t0, t1, fn) {
	const before = track.filter((k) => k[0] < t0 - 1e-6), after = track.filter((k) => k[0] > t1 + 1e-6), mid = [], count = Math.max(1, Math.round((t1 - t0) * FPS));
	for (let i = 0; i <= count; i++) { const t = t0 + (t1 - t0) * i / count; mid.push([+t.toFixed(4), sample(track, t) + fn(t), "line"]); }
	return [...before, ...mid, ...after];
}
export function clip(rest, dur, { loop = false, hold = false, from = null, shake = [], spring = {}, step = [] } = {}, rows = []) {
	const keys = {}, first = (k) => (from ? from[k] : rest[k]);
	for (const [t, set, rowEase] of [...rows].sort((a, b) => a[0] - b[0])) for (const k in set) {
		if (!(k in rest)) throw new Error(`clip: unknown param "${k}"`);
		let [value, ease] = Array.isArray(set[k]) ? set[k] : [set[k], rowEase];
		if (value === "=") value = keys[k]?.length ? keys[k][keys[k].length - 1][1] : first(k); // "=": stay where you were until now
		(keys[k] ??= []).push(step.includes(k) ? [t, value, "hold"] : ease ? [t, value, ease] : [t, value]);
	}
	if (from) for (const k in rest) if (from[k] !== rest[k]) keys[k] ??= [];
	for (const s of shake) keys[s.p] ??= [];
	for (const k in keys) {
		const tr = keys[k];
		if (!tr.length || tr[0][0] > 0) tr.unshift([0, first(k)]);
		const last = tr[tr.length - 1];
		if (last[0] < dur - 1e-6) { if (loop) tr.push(step.includes(k) ? [dur, tr[0][1], "hold"] : [dur, tr[0][1]]); else if (!hold) tr.push(step.includes(k) ? [Math.max(last[0] + 0.001, dur - 0.034), rest[k], "hold"] : [dur, rest[k]]); }
		else if (loop && Math.abs(last[1] - tr[0][1]) > 1e-6) throw new Error(`clip: loop does not close on "${k}"`);
		else if (!loop && !hold && Math.abs(last[1] - rest[k]) > 1e-6) throw new Error(`clip: "${k}" does not end at rest`);
	}
	for (const { p, t0 = 0, t1 = dur, amp = 1, hz = 14, grow = 0, decay = 0, phase = 0 } of shake)
		keys[p] = bake(keys[p], t0, t1, (t) => { const u = (t - t0) / (t1 - t0 || 1); return amp * Math.sin((t - t0) * hz * 2 * Math.PI + phase) * (grow ? Math.min(1, u / grow) : 1) * (decay ? Math.min(1, (1 - u) / decay) : 1); });
	const raw = { ...keys }, body = { ...rest }; let now = 0; for (const k in raw) Object.defineProperty(body, k, { get: () => sample(raw[k], now) }); const at = (t) => { now = t; return body; };
	const settle = (k) => {
		const { drive, k: stiff = 140, c = 9, gain = 1, max = 1e9 } = spring[k], dt = 1 / 240, steps = Math.round(dur / dt), track = [];
		let x = drive(at(0)), v = 0;
		for (let pass = 0; pass < (loop ? 3 : 1); pass++) for (let i = 0; i <= steps; i++) {
			const t = i * dt, target = drive(at(Math.min(t, dur)));
			v += (stiff * (target - x) - c * v) * dt; x += v * dt;
			if (pass === (loop ? 2 : 0) && (i % 8 === 0 || i === steps)) { const fade = loop || hold ? 1 : Math.min(1, (dur - t) / 0.2); track.push([+t.toFixed(4), (raw[k] ? sample(raw[k], t) : rest[k]) + Math.max(-max, Math.min(max, (x - target) * gain)) * fade, "line"]); }
		}
		if (loop) track[track.length - 1][1] = track[0][1];
		return track;
	};
	for (const k in spring) { let track; Object.defineProperty(keys, k, { get: () => (track ??= settle(k)), set: (next) => { track = next; }, enumerable: true, configurable: true }); }
	return { dur, ...(loop ? { loop } : {}), ...(hold ? { hold } : {}), keys };
}
/** The last pose of a clip (to start the next one from). */
export const endPose = (rig, name) => poseAt(rig, name, rig.clips[name].dur);

/** pin("px", "py") -> { px: "=", py: "=" }: a row that keeps those params still until its time. */
export const pin = (...names) => Object.fromEntries(names.map((k) => [k, "="]));

/** Held flashes for a 0/1 param (the X-ray in hitJitter). Kids play this: at most 2 or 3 flashes in a clip, each held, never a flicker.
    spans [[on, off], ...]: steps on, steps off; every one ends in a single frame, because a half-faded X-ray looks like mud. Two flashes a clip keeps this under the limit of 3 a second. */
export function flashes(p, spans = [[0.08, 0.36], [0.6, 0.84]]) {
	const rows = [];
	for (const [on, off] of spans) rows.push([on, { [p]: 1 }, "hold"], [off, { [p]: 0 }, "hold"]);
	return rows;
}
