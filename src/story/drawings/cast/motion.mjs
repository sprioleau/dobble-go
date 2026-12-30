/* Motion runs on GSAP. Each clip becomes one paused gsap.timeline that tweens the rig's numbers; pose() just seeks it.
   - Named eases are GSAP's own (sine, back, elastic, bounce, power).
   - Where a track passes THROUGH a key in the same direction, a plain ease would stop there for a moment and the move would stutter.
     Those segments get a CustomEase whose speed at each end matches its neighbours, so motion flows through the key.
   - Baked tracks (springs, shakes) are smoothed the same way, so they are clean at 60 fps and above. */
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
gsap.registerPlugin(CustomEase);
gsap.ticker.sleep?.();
const NAMED = { line: "none", in: "power2.in", out: "power2.out", inOut: "power2.inOut", sine: "sine.inOut", backOut: "back.out(1.70158)", backIn: "back.in(1.70158)", elastic: "elastic.out(1,0.3)", bounce: "bounce.out", hold: (t) => (t < 1 ? 0 : 1) };
const SOFT = new Set([undefined, "sine", "line", "inOut"]);
const eases = new Map();
/** A cubic ease from (0,0) to (1,1) that leaves at speed a and arrives at speed b (1 = the segment's own average speed). */
function flow(a, b) {
	a = Math.min(3, Math.max(0, a)); b = Math.min(3, Math.max(0, b));
	const key = `flow${a.toFixed(2)}_${b.toFixed(2)}`;
	if (!eases.has(key)) eases.set(key, CustomEase.create(key.replace(/\./g, "p"), `M0,0 C${(1 / 3).toFixed(4)},${(a / 3).toFixed(4)} ${(2 / 3).toFixed(4)},${(1 - b / 3).toFixed(4)} 1,1`));
	return eases.get(key);
}
function build(rig, name) {
	const clip = rig.clips[name], p = { ...rig.rest }, tl = gsap.timeline({ paused: true });
	for (const key in clip.keys) {
		const tr = clip.keys[key], n = tr.length;
		p[key] = tr[0][1];
		const speed = (i) => (tr[i + 1][1] - tr[i][1]) / (tr[i + 1][0] - tr[i][0] || 1e-6);
		/* speed through key i: zero at a turn, at an end, or beside a key that has its own ease; else the monotone average */
		const through = tr.map((_, i) => {
			const first = i === 0, last = i === n - 1;
			if ((first || last) && !clip.loop) return 0;
			const inn = first ? n - 2 : i - 1, out = last ? 0 : i;
			if (n < 3 || !SOFT.has(tr[inn + 1][2]) || !SOFT.has(tr[out + 1][2])) return 0;
			const a = speed(inn), b = speed(out); if (a * b <= 0) return 0;
			return Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b)));
		});
		for (let i = 0; i < n - 1; i++) {
			const [t0, v0] = tr[i], [t1, v1, ease] = tr[i + 1], dur = t1 - t0;
			if (dur <= 0 || v0 === v1) { if (v0 !== v1) tl.set(p, { [key]: v1 }, t1); continue; }
			const own = speed(i), soft = SOFT.has(ease);
			tl.fromTo(p, { [key]: v0 }, { [key]: v1, duration: dur, ease: soft && (through[i] || through[i + 1]) ? flow(through[i] / own, through[i + 1] / own) : NAMED[ease ?? "sine"], immediateRender: false, overwrite: false }, t0);
		}
	}
	return { p, tl };
}
const cache = new WeakMap();
export function seek(rig, name, t) {
	let clips = cache.get(rig); if (!clips) cache.set(rig, clips = {});
	const { p, tl } = clips[name] ??= build(rig, name);
	tl.time(Math.max(t, 1e-5), true);
	return p;
}
