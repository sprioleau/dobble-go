/* A rig is { id, name, view: [w, h], rest: { param: number }, draw(p) -> svg string, clips: { name: { dur, loop?, hold?, keys: { param: [[time, value, ease?], ...] } } } }.
   All motion is numbers over time. draw() must return the SAME elements in the same order for every pose (use opacity 0 to hide), so that a clip can be turned into an animated SVG. */
import { resetIds, setLine } from "./ink.mjs";
import { seek } from "./motion.mjs";
const back = 1.70158;
export const EASE = {
	line: (t) => t, hold: () => 0,
	in: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
	sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
	backOut: (t) => 1 + (back + 1) * (t - 1) ** 3 + back * (t - 1) ** 2,
	backIn: (t) => (back + 1) * t ** 3 - back * t * t,
	elastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
	bounce: (t) => { const a = 7.5625, d = 2.75; if (t < 1 / d) return a * t * t; if (t < 2 / d) return a * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return a * (t -= 2.25 / d) * t + 0.9375; return a * (t -= 2.625 / d) * t + 0.984375; },
};
/** The ease on a key says how to ARRIVE at that key. */
export function sample(track, t) {
	if (t <= track[0][0]) return track[0][1];
	for (let i = 1; i < track.length; i++) {
		const [t1, v1, ease = "sine"] = track[i], [t0, v0] = track[i - 1];
		if (t <= t1) return v0 + (v1 - v0) * EASE[ease]((t - t0) / (t1 - t0 || 1));
	}
	return track[track.length - 1][1];
}
/** The pose at a time. from: another pose to blend out of during the first `blend` seconds. */
export function pose(rig, name, time, { from, blend = 0.12 } = {}) {
	const clip = rig.clips[name];
	const t = clip.loop ? time % clip.dur : Math.min(time, clip.dur);
	const p = { ...seek(rig, name, t) };
	if (from && time < blend) { const k = EASE.sine(time / blend); for (const key in p) if (!key.startsWith("zap")) p[key] = from[key] + (p[key] - from[key]) * k; }
	return p;
}
/** line: optional line multiplier (see setLine in ink.mjs). */
export const frame = (rig, p, line = 1) => { resetIds(); if (line === 1) return rig.draw(p); setLine(line); try { return rig.draw(p); } finally { setLine(1); } };
export const svg = (rig, p, attrs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rig.view.join(" ")}" ${attrs}>${frame(rig, p)}</svg>`;

/** Sample a clip and write one self-contained animated SVG: every attribute that changes becomes an <animate>. */
export function toAnimatedSvg(rig, names, { fps = 30, background = "" } = {}) {
	const list = [].concat(names), frames = [];
	for (const name of list) { const { dur } = rig.clips[name]; for (let i = 0; i < Math.round(dur * fps); i++) frames.push(frame(rig, pose(rig, name, i / fps))); }
	const total = frames.length / fps;
	const parse = (s) => [...s.matchAll(/<(\/?)([\w]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)].map((m) => ({ raw: m[0], close: m[1], tag: m[2], self: m[4], attrs: Object.fromEntries([...m[3].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])) }));
	const all = frames.map(parse), base = all[0];
	all.forEach((f, i) => { if (f.length !== base.length) throw new Error(`${rig.id}: frame ${i} has ${f.length} tags, not ${base.length}. draw() must keep the same elements`); });
	const thin = (values) => { // drop frames a straight line already covers, for strings that hold numbers
		const keep = [0], num = values.map((v) => (v.match(/-?\d*\.?\d+/g) ?? []).map(Number));
		let a = 0;
		for (let b = 2; b < values.length; b++) for (let m = a + 1; m < b; m++) if (num[m].some((v, k) => Math.abs(v - (num[a][k] + (num[b][k] - num[a][k]) * (m - a) / (b - a))) > 0.12)) { keep.push(b - 1); a = b - 1; break; }
		keep.push(values.length - 1); return keep;
	};
	const time = (keep) => keep.map((k, i) => (i === keep.length - 1 ? 1 : +(k / (values0 - 1)).toFixed(4))).join(";");
	const values0 = frames.length;
	const animate = (name, values) => { const keep = thin(values); return `<animate attributeName="${name}" dur="${total}s" repeatCount="indefinite" keyTimes="${time(keep)}" values="${keep.map((k) => values[k]).join(";")}"/>`; };
	let out = "";
	base.forEach((el, i) => {
		if (el.close) { out += el.raw; return; }
		let inner = "";
		for (const key in el.attrs) {
			const values = all.map((f) => f[i].attrs[key]);
			if (values.every((v) => v === values[0])) continue;
			if (key === "transform") { // split into four stacked parts so each can move by itself
				const parts = values.map((v) => [...v.matchAll(/(\w+)\(([^)]*)\)/g)].map((m) => [m[1], m[2]]));
				parts[0].forEach(([type], k) => { const vs = parts.map((q) => q[k][1]); const keep = thin(vs); inner += `<animateTransform attributeName="transform" type="${type}" additive="${k ? "sum" : "replace"}" dur="${total}s" repeatCount="indefinite" keyTimes="${time(keep)}" values="${keep.map((q) => vs[q]).join(";")}"/>`; });
			} else inner += animate(key, values);
		}
		out += el.self ? (inner ? `${el.raw.slice(0, -2)}>${inner}</${el.tag}>` : el.raw) : el.raw + inner;
	});
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rig.view.join(" ")}">${background}${out}</svg>`;
}
