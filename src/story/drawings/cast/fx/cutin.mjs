/* Cut-in: the player fires a charged teammate. A slanted band in the teammate's world colour whips across the screen (y about 330 to 520),
   the teammate plays `attack` large and cropped, the badge pops beside them, then everything whips out to the right.
   cutin(kind, t) -> svg for the 390 x 844 screen, drawn over the battle. kind: clear (Slice) | spin | blink | swap | spotlight | jitter. t 0 to dur.
   Beats: 0 to 0.13 whip in, 0.12 the attack releases, 0.2 to 0.72 held (slow push), 0.74 to 0.9 whip out. */
import { actor } from "../stage.mjs";
import { INK, LW, CREAM, WHITE, POWER, E, clamp, lerp, seg, rng, n, badge, P, fill, stroke, about, title, glintD } from "./_fx.mjs";

export const dur = 0.9;
export const CUTIN_KINDS = ["clear", "spin", "blink", "swap", "spotlight", "jitter"];
const SL = -0.098; // slope of the band: it climbs to the right
const TOP = (x) => 331 + (x - 195) * SL, BOT = (x) => 519 + (x - 195) * SL;

export function cutin(kind, t) {
	const W = POWER[kind]; if (!W || !(t >= 0 && t < dur)) return "";
	const w = W.world, id = `cut${kind}`;
	const inX = lerp(-90, 480, E.out(seg(t, 0, 0.13))), outX = lerp(-90, 480, E.in(seg(t, 0.76, 0.9)));
	const grow = 1 + 0.1 * Math.sin(seg(t, 0.06, 0.24) * Math.PI) - 0.5 * E.in(seg(t, 0.8, 0.9)); // the band overshoots its height on arrival, thins on the way out
	const top = (x) => 425 + (x - 195) * SL - 94 * grow, bot = (x) => 425 + (x - 195) * SL + 94 * grow;
	const lead = 46; // slanted leading and trailing edge
	const band = P([[outX - lead, top(outX - lead)], [inX + lead, top(inX + lead)], [inX - lead, bot(inX - lead)], [outX - lead * 3, bot(outX - lead * 3)]]);
	const dim = E.out(seg(t, 0, 0.1)) * (1 - seg(t, 0.78, 0.9));
	let s = `<rect x="-20" y="-20" width="430" height="884" fill="${INK}" opacity="${n(0.34 * dim)}"/>`;
	s += `<clipPath id="${id}"><path d="${band}"/></clipPath><g clip-path="url(#${id})">`;
	s += `<rect x="-20" y="200" width="430" height="460" fill="${w.base}"/>`;
	// light top strip, deep bottom strip
	s += fill(P([[-20, top(-20)], [410, top(410)], [410, top(410) + 46], [-20, top(-20) + 46]]), w.lite, 0.75) + fill(P([[-20, bot(-20) - 40], [410, bot(410) - 40], [410, bot(410)], [-20, bot(-20)]]), w.dark, 0.8);
	// speed streaks rush against the teammate
	const r = rng(kind.length * 7 + 3);
	for (let i = 0; i < 9; i++) { const y0 = i % 2 ? -84 + r() * 30 : 62 + r() * 20, // only along the top and bottom of the band: the middle belongs to the face and the badge
		 len = 60 + r() * 120, sp = 900 + r() * 700, x = 470 - ((t * sp + r() * 640) % 640), th = 3 + r() * 7, yy = 425 + (x - 195) * SL + y0; s += fill(P([[x, yy], [x + len, yy + len * SL], [x + len, yy + len * SL + th], [x, yy + th]]), i % 3 ? w.pale : WHITE, i % 3 ? 0.55 : 0.8); }
	// the teammate: slides in with the band, overshoots, a slow push while held, leaves first
	const tx = lerp(-190, 84, E.backOut(seg(t, 0.02, 0.2))) + 14 * seg(t, 0.2, 0.74) + 460 * E.in(seg(t, 0.74, 0.9));
	const clip = W.rig.clips.attack, ta = clamp(t - 0.1 + (W.cut?.t0 ?? 0), 0, clip.dur);
	s += actor(W.rig, "attack", ta, { x: tx + (W.cut?.dx ?? 0), y: 612 + (W.cut?.dy ?? 0) + (tx - 195) * SL, h: W.cut?.h ?? 270, flip: W.flip, extra: W.cut?.extra });
	// the badge pops beside them
	const pop = E.backOut(seg(t, 0.14, 0.3)), bx = 326 + 6 * seg(t, 0.2, 0.74) + 420 * E.in(seg(t, 0.76, 0.9)), by = 398 + (bx - 195) * SL;
	if (pop > 0.03) {
		s += fill(starD12(bx, by, 60 * pop, t), w.pale, 0.7);
		s += about(badge(W.badge, bx, by, 84 * pop), bx, by, { r: lerp(-34, 0, E.out(seg(t, 0.14, 0.34))) + 3 * Math.sin(t * 9) });
		const tw = W.name.length * 9.6 + 20, tp = E.backOut(seg(t, W.cut?.pillAt ?? 0.2, (W.cut?.pillAt ?? 0.2) + 0.12)), px = Math.min(bx, 400 - tw / 2 - 14), py = bot(px) - 30; // the name sits along the bottom of the band, below hand height
		if (tp > 0.05) s += about(`<rect x="${n(px - tw / 2)}" y="${n(py - 12)}" width="${n(tw)}" height="24" rx="12" fill="${INK}"/>` + title(W.name, px, py + 6, 15, CREAM, { drop: 0 }), px, py, { sx: tp, r: -5.6 });
		const g = Math.sin(seg(t, 0.26, 0.6) * Math.PI); if (g > 0.05) s += fill(glintD(bx + 40, by - 40, 13 * g), WHITE);
	}
	s += `</g>`;
	// band edges: the same fine line as everything else, with a cream pinstripe inside
	const edge = (f, off) => `M${n(Math.max(-20, outX - lead * 2))} ${n(f(Math.max(-20, outX - lead * 2)) + off)}L${n(Math.min(410, inX))} ${n(f(Math.min(410, inX)) + off)}`;
	if (inX > outX + 4) s += `<g clip-path="url(#${id})">${stroke(edge(top, 7), CREAM, 2.4)}${stroke(edge(bot, -7), CREAM, 2.4)}</g>` + stroke(band, INK, LW);
	return s;
}
function starD12(cx, cy, R, t) { const pts = []; for (let i = 0; i < 24; i++) { const a = (i * 15 + t * 50) * Math.PI / 180, k = i % 2 ? 0.74 : 1; pts.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]); } return P(pts); }
export default { cutin, dur, CUTIN_KINDS };
