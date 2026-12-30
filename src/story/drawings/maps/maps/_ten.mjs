/* A dummy for the ten-world configuration (v2): real lairs where they exist, stand-ins where they do not, and about as many shapes per world as a finished map.
   Used to measure the engine and to try the rhythm in API.md. Not a design. Try: node check.mjs _ten ; node shots.mjs _ten */
import { V2, via, stop, lair, mix, rng, n, put, props as P, INK, OUT, IN } from "../lib.mjs";
import rink from "../worlds/rink.mjs"; import camp from "../worlds/camp.mjs"; import orchard from "../worlds/orchard.mjs"; import light from "../worlds/light.mjs"; import power from "../worlds/power.mjs"; import castle from "../worlds/castle.mjs";
const MODS = { rink, camp, orchard, light, power, castle }, last = V2.worlds.length - 1;
const LAIR_X = [0.5, 0.82, 0.2, 0.62, 0.3, 0.78, 0.5, 0.18, 0.72, 0.5], TALL = [1, 0.94, 1.08, 0.97, 1.05, 0.92, 1.06, 0.98, 1.1, 1.04];
/** Five matches and the lair, as shares of the world's height above the lair before it. */
const ROWS = [0.27, 0.38, 0.5, 0.62, 0.74], SWING = [0.85, 0.35, 0.05, 0.45, 0.95];
export default {
	id: "_ten", title: "Ten worlds", config: "v2", sky: "#bfe3f7", lairs: MODS,
	layout(W, H, { x, pick, size }) {
		const k = size.k ?? 1, U = pick({ phone: 1040, tablet: 1240, desktop: Math.round(860 * k) }), f = pick({ phone: (v) => v, tablet: (v) => 0.1 + v * 0.8, desktop: (v) => 0.02 + v * 0.8 });
		const top = pick({ phone: 400, tablet: 470, desktop: 330 * k }), below = pick({ phone: 230, tablet: 360, desktop: 180 }), y = [];
		y[last] = top; for (let w = last - 1; w >= 0; w--) y[w] = y[w + 1] + U * TALL[w + 1];
		const start = y[0] + U * TALL[0] * pick({ phone: 0.78, tablet: 0.8, desktop: 0.78 }), height = Math.round(start + below), route = [via(x(f(0.3)), height - 60)];
		for (let w = 0; w <= last; w++) {
			const from = w ? y[w - 1] : y[0] + U, h = from - y[w], flip = w % 2 !== 0;
			ROWS.forEach((r, j) => { const sx = SWING[j]; route.push(stop(x(f(flip ? 1 - sx : sx)), from - h * r)); });
			route.push(lair(x(f(LAIR_X[w])), y[w]));
			if (w < last) { const side = LAIR_X[w] < 0.5 ? 1 : -1; route.push(via(x(f(LAIR_X[w])) + side * 40 * k, y[w] - 90 * k, { under: true }), via(x(f(LAIR_X[w])), y[w] - pick({ phone: 215, tablet: 250, desktop: 235 * k }), { under: true })); }
		}
		return { height, route, lairScale: pick({ phone: 0.82, tablet: 1, desktop: 0.92 }) };
	},
	scenery: {
		back: { parallax: 0.6, world({ W, band, ly, worlds }, w) { const [a, b] = band(w), y0 = w === last ? 0 : ly(a), y1 = ly(b) + 400, R = rng(w + 3); let s = `<rect x="0" y="${n(y0 - 2)}" width="${W}" height="${n(y1 - y0)}" fill="${mix(worlds[w].pale, "#ffffff", 0.2)}"/>`; for (let i = 0; i < 24; i++) s += `<ellipse cx="${n(R() * W)}" cy="${n(y0 + R() * (y1 - y0 - 420))}" rx="${n(20 + R() * 50)}" ry="12" fill="#fff" opacity=".6"/>`; return s; } },
		ground: { world({ W, worlds, lairs, band }, w) { const [a, b] = band(w), R = rng(w + 11); let s = ""; for (let i = 0; i < 16; i++) s += `<path d="M${n(R() * W)} ${n(a + R() * (b - a))}q40 -26 80 0t80 0" fill="none" stroke="${worlds[w].lite}" stroke-width="10"/>`; return s + `<ellipse cx="${lairs[w].x}" cy="${lairs[w].y + 6}" rx="150" ry="66" fill="${worlds[w].lite}"/>`; } },
		props: { world({ W, stops, lairs, path, band, prop }, w) {
			const [a, b] = band(w), R = rng(w + 29), key = V2.worlds[w].key, own = Object.values(MODS[key]?.props ?? {}), items = [], near = path.pts.filter((q) => q[1] > a - 100 && q[1] < b + 140);
			for (let i = 0; i < 500 && items.length < Math.min(70, 26 + W / 40); i++) {
				const x = 16 + R() * (W - 32), y = a + R() * (b - a); if (near.some((q) => Math.abs(q[0] - x) < 40 && q[1] > y - 20 && q[1] < y + 70) || lairs.some((l) => l.box && x > l.box[0] - 20 && x < l.box[0] + l.box[2] + 20 && y > l.box[1] - 10 && y < l.box[1] + l.box[3] + 60)) continue;
				if (stops.some((t) => Math.hypot(t.x - x, t.y - y) < 60)) continue;
				items.push([y, i % 3 === 0 ? `<g transform="translate(${n(x)} ${n(y)})"><g class="a-sway" style="--d:${3 + i % 3}s">${put(0, 0, 0.5, P.pine, {})}</g></g>` : own.length ? prop(own[i % own.length], x, y, 0.9) : put(x, y, 0.5, P.house, {})]);
			}
			return items.sort((p, q) => p[0] - q[0]).map((i) => i[1]).join("");
		} },
		front: { parallax: 1.15, world({ W, band, ly }, w) { const [a, b] = band(w), m = ly((a + b) / 2); return `<circle cx="${w % 2 ? W - 6 : 6}" cy="${n(m)}" r="30" fill="${V2.worlds[w].dark}" stroke="${INK}" stroke-width="${OUT}"/>`; } },
	},
	animateWorld(w, q, gsap, { zone, lairs }) { const bobs = q('.m5-lair [class*="a-bob"]'); if (bobs.length) zone(lairs[w].y - 400, lairs[w].y + 200, () => gsap.to(bobs, { rotation: 3, duration: 1.4, yoyo: true, repeat: -1, ease: "sine.inOut" })); },
};
