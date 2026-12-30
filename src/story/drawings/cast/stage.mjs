/* Put rigs on a 390 x 844 phone stage. A scene is { id, name, dur, draw(t) -> svg string for a 390 x 844 view }. */
import { frame, pose } from "./engine.mjs";
let actors = 0;
export const startFrame = () => { actors = 0; };
/** One character: feet at x, y, `h` = how tall a 300-unit body stands in px. flip: -1 mirrors. `from`: { clip, t } to blend out of. Ids are kept apart for you. */
export function actor(rig, clip, t, { x, y, h = 200, flip = 1, from, blend = 0.14, op = 1, extra } = {}) {
	const k = h / 300, id = `a${++actors}`;
	const p = pose(rig, clip, Math.max(0, t), { from: from && pose(rig, from.clip, from.t), blend });
	const body = frame(rig, extra ? { ...p, ...extra } : p).replace(/id="(c\d+)"/g, `id="${id}$1"`).replace(/url\(#(c\d+)\)/g, `url(#${id}$1)`);
	return `<g transform="translate(${x} ${y}) scale(${+(k * flip).toFixed(4)} ${+k.toFixed(4)}) translate(-200 -360)"${op < 1 ? ` opacity="${op.toFixed(2)}"` : ""}>${body}</g>`;
}
/** Which clip plays at time t from a list [[start, clip], ...]; blends from the one before. */
export function play(rig, cues, t, place) {
	let i = 0; while (i + 1 < cues.length && t >= cues[i + 1][0]) i++;
	const [start, clip] = cues[i], before = cues[i - 1];
	return actor(rig, clip, t - start, { ...place, from: before && { clip: before[1], t: start - before[0] } });
}
