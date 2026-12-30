/* The shared engine for the five scrolling maps. mount(host, map, options) draws a map module at the host's size.
   Scenery is rendered to SVG once; after that only transform and opacity change. See API.md. */
import gsap from "gsap";
import { Actor, isStill, onFrame, uniq } from "../../anim";
import { HERO, BOSSES, startFlag } from "../cast/maps/_lib.mjs";
import { V1, configFor, lairsOf, info, trace, routeFaults, mk, sym, mix, n, INK, OUT, IN } from "./lib.mjs";
export * from "./lib.mjs";
export { gsap };

const CSS = `
.m5{position:absolute;inset:0;overflow:hidden;font-family:var(--font-poppins),system-ui,sans-serif;color:${INK};-webkit-tap-highlight-color:transparent}
.m5-scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y;outline:none;cursor:grab}
.m5-scroll::-webkit-scrollbar{display:none}.m5-scroll.drag{cursor:grabbing}
.m5-canvas{position:relative;width:100%;overflow:hidden}
.m5-canvas>svg{position:absolute;left:0;top:0;display:block;pointer-events:none;stroke-linejoin:round;stroke-linecap:round}
.m5-canvas>svg.par{will-change:transform}
.m5-lay{position:absolute;left:0;top:0;width:100%;height:0;pointer-events:none}.m5-lay.par{will-change:transform}
.m5-lay>svg{position:absolute;left:0;display:block;overflow:visible;pointer-events:none;stroke-linejoin:round;stroke-linecap:round}
.m5-cast,.m5-taps{position:absolute;inset:0;pointer-events:none}
.m5-cast .actor{position:absolute}
.m5-hero,.m5-boss{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.m5-hop{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
.m5-shade{position:absolute;border-radius:50%;background:${INK};opacity:.2;translate:-50% -50%}
.m5-taps button{position:absolute;pointer-events:auto;translate:-50% -50%;border:0;padding:0;background:none;border-radius:50%;cursor:pointer;font:inherit}
.m5-taps button[aria-disabled=true]{cursor:default}
.m5-taps button:focus-visible{outline:3px solid #fff;outline-offset:3px;box-shadow:0 0 0 6px ${INK}}
.m5-ui{position:absolute;inset:0;pointer-events:none}
.m5-ui>*{pointer-events:auto}
.m5-head{position:absolute;left:0;right:0;top:0;height:var(--head);display:flex;align-items:center;justify-content:space-between;padding:0 max(14px,calc((100% - 1920px)/2 + 24px));gap:10px;pointer-events:none}
.m5-head>*{pointer-events:auto}
.m5-ui>.m5-fade{position:absolute;left:0;right:0;top:0;height:calc(var(--head) + 26px);opacity:.8;pointer-events:none}
.m5-pill{height:44px;min-width:44px;box-sizing:border-box;border:${OUT}px solid ${INK};border-radius:22px;background:#fff;box-shadow:0 3px 0 rgba(8,23,50,.2);display:flex;align-items:center;justify-content:center;gap:6px;padding:0 14px;font:400 15px var(--font-kid-games),sans-serif;text-transform:uppercase;color:${INK};cursor:pointer}
.m5-pill.round{padding:0;width:44px}
.m5-card{position:absolute;left:14px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));height:96px;box-sizing:border-box;max-width:520px;margin:0 auto;background:#fff;border:${OUT}px solid ${INK};border-radius:24px;box-shadow:0 5px 0 rgba(8,23,50,.2);display:flex;align-items:center;gap:12px;padding:0 14px}
.m5.side .m5-card{left:auto;right:max(24px,calc((100% - 1920px)/2 + 24px));bottom:24px;width:380px;height:108px;margin:0}
.m5-thumb{flex:none;width:62px;height:62px;border-radius:16px;border:${OUT}px solid ${INK};display:grid;place-items:center;overflow:hidden}
.m5-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.m5-mid b{font:400 15px/1.05 var(--font-kid-games),sans-serif;text-transform:uppercase;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m5-mid span{font:400 12px/1.2 var(--font-poppins),sans-serif;color:#3d4a66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m5-pips{display:flex;gap:5px;margin-top:2px}.m5-pips i{width:11px;height:11px;border-radius:50%;border:${IN}px solid ${INK};background:#fff;box-sizing:border-box}
.m5-play{flex:none;width:88px;height:52px;border-radius:15px;background:#f16932;border:${OUT}px solid ${INK};box-shadow:0 4px 0 ${INK};font:400 20px var(--font-kid-games),sans-serif;color:#fff;-webkit-text-stroke:.6px ${INK};text-transform:uppercase;cursor:pointer;margin-bottom:4px}
.m5-play:disabled{background:#dcd9ce;cursor:default}
.m5-play:focus-visible,.m5-pill:focus-visible{outline:3px solid ${INK};outline-offset:3px}
.m5.flat .m5-scroll{overflow:visible;position:relative}.m5.flat{position:relative;overflow:visible}.m5.flat .m5-ui{display:none}
/* Ambient motion: add one of these classes to any group. Speed and offset: style="--d:3s;--o:-1s". Paused off screen by the engine. */
.m5 [class*="a-"]{transform-box:fill-box;transform-origin:50% 100%;animation-duration:var(--d,3s);animation-delay:var(--o,0s);animation-iteration-count:infinite;animation-timing-function:ease-in-out}
.m5 .a-bob{animation-name:m5bob;animation-direction:alternate}
.m5 .a-sway{animation-name:m5sway;animation-direction:alternate}
.m5 .a-twinkle{animation-name:m5twinkle;animation-direction:alternate;transform-origin:50% 50%}
.m5 .a-flicker{animation-name:m5flicker;animation-direction:alternate}
.m5 .a-drift{animation-name:m5drift;animation-direction:alternate}
.m5 .a-spin{animation-name:m5spin;animation-timing-function:linear;transform-origin:50% 50%}
.m5 .a-pulse{animation-name:m5pulse;transform-origin:50% 50%;animation-timing-function:ease-out}
.m5 .a-blink{animation-name:m5blink;transform-origin:50% 50%;animation-timing-function:linear}
.m5 .off{animation-play-state:paused!important}
@keyframes m5bob{to{transform:translateY(-5px)}}
@keyframes m5sway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes m5twinkle{from{opacity:.25;transform:scale(.7)}to{opacity:1;transform:scale(1.05)}}
@keyframes m5flicker{from{transform:scale(1,.94)}to{transform:scale(.97,1.06)}}
@keyframes m5drift{from{transform:translateX(-10px)}to{transform:translateX(10px)}}
@keyframes m5spin{to{transform:rotate(360deg)}}
@keyframes m5pulse{from{opacity:.95;transform:scale(1)}to{opacity:0;transform:scale(1.45)}}
@keyframes m5blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.m5.still [class*="a-"]{animation:none!important}
@media (prefers-reduced-motion:reduce){.m5 [class*="a-"]{animation:none!important}}
`;
let hasCss = false;
const SVGNS = "http://www.w3.org/2000/svg";
const el = (tag, cls, html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const svgLayer = (cls, W, H) => { const s = document.createElementNS(SVGNS, "svg"); s.setAttribute("class", cls); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.setAttribute("aria-hidden", "true"); return s; };
const lineFor = (h) => Math.round(2.2 * 300 / (3.2 * h) * 20) / 20;
const ellD = (x, y, rx, ry) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0z`;
/** A scalloped oval: the lair platform's own outline. */
function scallop(x, y, rx, ry, lobes = 14, depth = 0.07) {
	let d = "";
	for (let j = 0; j <= lobes; j++) { const a = j / lobes * Math.PI * 2, am = a - Math.PI / lobes, px = x + Math.cos(a) * rx * (1 - depth), py = y + Math.sin(a) * ry * (1 - depth); d += j ? `Q${n(x + Math.cos(am) * rx * (1 + depth * 1.3))} ${n(y + Math.sin(am) * ry * (1 + depth * 1.3))} ${n(px)} ${n(py)}` : `M${n(px)} ${n(py)}`; }
	return d + "z";
}
const LOCK = (x, y, k = 1, col = INK) => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})" opacity=".7"><rect x="-5" y="-1.5" width="10" height="7.5" rx="1.8" fill="${col}"/><path d="M-2.900 -1.500v-2.300a2.900 2.900 0 0 1 5.800 0v2.300" fill="none" stroke="${col}" stroke-width="1.900"/></g>`;
const CHECK = (x, y, k = 1, col = "#fff") => `<path d="M${n(x - 7 * k)} ${n(y)}l${n(5 * k)} ${n(4.5 * k)}l${n(9 * k)} ${n(-9.5 * k)}" fill="none" stroke="${INK}" stroke-width="${n(3.4 * k + 3)}"/><path d="M${n(x - 7 * k)} ${n(y)}l${n(5 * k)} ${n(4.5 * k)}l${n(9 * k)} ${n(-9.5 * k)}" fill="none" stroke="${col}" stroke-width="${n(3.4 * k)}"/>`;

/** A match stop: a coin on the ground. */
export function drawStop(x, y, [rx, ry], world, state, num) {
	const depth = 5, k = rx / 24;
	let s = "";
	if (state === "current") s += `<path class="a-pulse" style="--d:1.7s" d="${ellD(x, y, rx + 5, ry + 4)}" fill="none" stroke="#fff" stroke-width="3"/>`;
	s += `<path d="${ellD(x, y + depth, rx, ry)}" fill="${state === "locked" ? mix(world.dark, "#ffffff", 0.35) : world.deep}" stroke="${INK}" stroke-width="${OUT}"/>`;
	const face = state === "done" ? world.base : state === "locked" ? mix(world.pale, "#ffffff", 0.35) : "#fff";
	s += `<path d="${ellD(x, y, rx, ry)}" fill="${face}" stroke="${INK}" stroke-width="${OUT}"/>`;
	if (state === "current") s += `<path d="${ellD(x, y, rx - 4.5, ry - 3.5)}" fill="none" stroke="#f16932" stroke-width="3"/>`;
	if (state === "done") s += CHECK(x - 1, y, k);
	else if (state === "locked") s += LOCK(x, y - 1, k * 1.1);
	else s += `<text x="${n(x)}" y="${n(y + 5.5 * k)}" text-anchor="middle" font-family="var(--font-kid-games)" font-size="${n(16 * k)}" fill="${INK}">${num}</text>`;
	return s;
}
/** The lair platform: about twice a stop, scalloped rim in the world's colour, the world's symbol on its face. */
export function drawPlatform(x, y, [rx, ry], world, state) {
	const depth = 8, locked = state === "locked", wash = (c) => (locked ? mix(c, "#ffffff", 0.5) : c);
	const rim = scallop(x, y, rx, ry), side = scallop(x, y + depth, rx, ry);
	let s = "";
	if (state === "current") s += `<path class="a-pulse" style="--d:1.9s" d="${ellD(x, y + 2, rx + 6, ry + 5)}" fill="none" stroke="#fff" stroke-width="3.5"/>`;
	s += `<path d="${side}" fill="${wash(world.deep)}" stroke="${INK}" stroke-width="${OUT}"/>`;
	s += `<path d="${rim}" fill="${wash(world.base)}" stroke="${INK}" stroke-width="${OUT}"/>`;
	for (let j = 0; j < 14; j++) { const a = (j + 0.5) / 14 * Math.PI * 2; s += `<circle cx="${n(x + Math.cos(a) * rx * 0.87)}" cy="${n(y + Math.sin(a) * ry * 0.87)}" r="${n(rx * 0.035)}" fill="${wash(world.pale)}"/>`; }
	s += `<path d="${ellD(x, y, rx * 0.74, ry * 0.74)}" fill="${state === "done" ? "#fff7d6" : locked ? mix(world.pale, "#ffffff", 0.4) : state === "current" ? "#fff" : world.pale}" stroke="${INK}" stroke-width="${IN}"/>`;
	s += sym(world.sym, x, y - ry * 0.12, ry * 1.5, 0, locked ? 0.45 : 1);
	if (state === "done") s += `<circle cx="${n(x + rx * 0.72)}" cy="${n(y - ry * 0.72)}" r="10" fill="#017a71" stroke="${INK}" stroke-width="${OUT}"/>` + `<path d="M${n(x + rx * 0.72 - 4.5)} ${n(y - ry * 0.72)}l3.300 3l5.700 -6" fill="none" stroke="#fff" stroke-width="2.600"/>`;
	if (locked) s += `<g transform="translate(${n(x + rx * 0.72)} ${n(y - ry * 0.72)})"><circle r="10" fill="#fff" stroke="${INK}" stroke-width="${OUT}"/>${LOCK(0, -0.5, 1)}</g>`;
	return s;
}
/** World name on a pill. */
function drawLabel(x, y, world, locked, size) {
	const name = world.name.toUpperCase(), w = name.length * size * 0.72 + 22 + (locked ? 12 : 0), h = size + 11;
	return `<g class="m5-label" data-world="${world.index}"><rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(h / 2)}" fill="${locked ? mix(world.pale, "#ffffff", 0.5) : "#fff"}" stroke="${INK}" stroke-width="${IN}"/>${locked ? LOCK(x - w / 2 + 13, y - 1, 0.95) : ""}<text x="${n(x + (locked ? 6 : 0))}" y="${n(y + size * 0.36)}" text-anchor="middle" font-family="var(--font-kid-games)" font-size="${size}" fill="${INK}" textLength="${n(name.length * size * 0.72)}" lengthAdjust="spacingAndGlyphs">${name}</text></g>`;
}
/** Who lives here? Shown where the boss will stand, until the boss is beaten. */
const drawTease = (x, y, world) => `<g class="m5-tease" data-world="${world.index}"><g class="a-bob" style="--d:1.4s;--o:${-world.index * 0.3}s"><path d="M${n(x - 13)} ${n(y - 30)}a13 13 0 1 1 17 12.400l-4 7l-3 -6.300a13 13 0 0 1 -10 -13.100z" fill="#fff" stroke="${INK}" stroke-width="${OUT}"/><text x="${n(x)}" y="${n(y - 24)}" text-anchor="middle" font-family="var(--font-kid-games)" font-size="18" fill="${world.deep}">?</text></g></g>`;

const RIGS = Object.fromEntries(V1.worlds.map((w, i) => [w.key, BOSSES[i]]));
/** A stand-in for a boss that has no rig yet: a round figure in the world's colours, with the Actor calls the engine uses. */
function standIn(world, h) {
	const element = svgLayer("actor", h * 0.8, h), quiet = () => {};
	element.setAttribute("viewBox", "0 0 80 100"); element.style.cssText = `left:${-h * 0.4}px;top:${-h}px;overflow:visible`;
	element.innerHTML = `<path d="M12 98V44a28 28 0 0 1 56 0v54z" fill="${world.base}" stroke="${INK}" stroke-width="3.500"/><circle cx="31" cy="44" r="4" fill="${INK}"/><circle cx="49" cy="44" r="4" fill="${INK}"/><path d="M31 58q9 8 18 0" fill="none" stroke="${INK}" stroke-width="3"/>`;
	return { element, draw: quiet, update: quiet, play: quiet, destroy: quiet };
}

/** Resolve a map's layout at a size: everything the engine and check.mjs need, in canvas px. Pure. */
export function resolve(map, W, H, cfg = configFor(map)) {
	const { worlds: WORLDS } = cfg, last = WORLDS.length - 1, I = { ...info(W, H), config: cfg, worlds: WORLDS }, L = map.layout(W, H, I), faults = routeFaults(L.route, cfg);
	if (faults.length) throw new Error(`${map.id}: ${faults.join("; ")}`);
	const path = trace(L.route, undefined, undefined, cfg), size = { ...I.size, ...(L.size ?? {}) }, mods = lairsOf(map, cfg);
	const stops = path.stops.map((p, i) => ({ ...p, i, r: p.boss ? size.lair : size.stop }));
	// Bosses and labels find their own free spot (off the path, the stops, Slice and the screen edge) unless the route point gives one.
	const hw = size.path / 2 + OUT, gap = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
	const person = (x, y, h) => [x - h * 0.3, y - h * 0.95, x + h * 0.3, y + 2];
	const solid = [...stops.map((p) => [p.x - p.r[0], p.y - p.r[1], p.x + p.r[0], p.y + p.r[1] + 8]), ...stops.map((p) => person(p.x, p.y + 2, size.hero))];
	const onPath = (box, slack = 0, pts = path.pts) => pts.some((q) => !q[4] && q[0] > box[0] - hw + slack && q[0] < box[2] + hw - slack && q[1] > box[1] - hw + slack && q[1] < box[3] + hw - slack);
	const free = (box, pad, pts, near) => box[0] >= 10 && box[2] <= W - 10 && box[1] > 4 && !onPath(box, 0, pts) && near.every((o) => gap(box, o) >= pad);
	const lairs = stops.filter((p) => p.boss).map((p, w) => {
		const mod = mods[w], s = (p.s ?? L.lairScale ?? 1) * (size.k ?? 1), side = p.x < W / 2 ? 1 : -1, [rx, ry] = size.lair;
		const own = mod?.spots?.boss ?? mod?.bossSpot;
		let spot = p.boss?.length ? p.boss : own ? [(own[0] - mod.anchor[0]) * s, (own[1] - mod.anchor[1]) * s, own[0] < mod.anchor[0] ? 1 : -1] : null;
		if (!spot) for (const [dx, dy] of [[side, 6], [-side, 6], [side, -ry], [-side, -ry], [side, ry + 14], [-side, ry + 14]]) { const x = dx * (rx + size.boss * 0.36), box = person(p.x + x, p.y + dy, size.boss); if (box[0] >= 10 && box[2] <= W - 10 && !onPath(box, 8) && stops.every((o) => o === p || gap(box, [o.x - o.r[0], o.y - o.r[1], o.x + o.r[0], o.y + o.r[1]]) >= 0)) { spot = [x, dy, dx > 0 ? -1 : 1]; break; } }
		spot ??= [side * (rx + size.boss * 0.36), 6, -side];
		// Slice stands on the platform after the win: the boss keeps clear of him, however the art or the map placed it
		{ const clear = size.hero * 0.34 + size.boss * (w === last ? 0.5 : 0.42) + 6; if (Math.abs(spot[0]) < clear && spot[1] > -size.hero * 0.9 && spot[1] < size.boss * 0.9) { let dir = spot[0] ? Math.sign(spot[0]) : side; if (p.x + dir * (clear + size.boss * 0.4) > W - 10 || p.x + dir * (clear + size.boss * 0.4) < 10) dir = -dir; spot = [dir * clear, spot[1], -dir]; } }
		const bossAt = { x: p.x + spot[0], y: p.y + spot[1], flip: spot[2] ?? -side }, bossBox = person(bossAt.x, bossAt.y, size.boss);
		solid.push(bossBox, [bossAt.x - 14, bossAt.y - 54, bossAt.x + 14, bossAt.y - 6]);
		const lw = WORLDS[w].name.length * size.label * 0.72 + 36, lh = size.label + 11, below = ry + 12 + lh / 2 + 8, sx = rx + lw / 2 + 10;
		let at = p.label ?? null;
		if (!at) { const all = [], y0 = p.y - ry - 200, y1 = p.y + below + 230, pts = path.pts.filter((q) => q[1] > y0 && q[1] < y1), near = solid.filter((o) => o[3] > y0 && o[1] < y1); /* only what is within reach */ for (let dx = -200; dx <= 200; dx += 10) for (let dy = -ry - 40; dy <= below + 70; dy += 6) all.push([dx, dy, Math.hypot(dx, (dy - below) * 1.6)]); all.sort((a, b) => a[2] - b[2]); at = all.find(([dx, dy]) => free([p.x + dx - lw / 2, p.y + dy - lh / 2, p.x + dx + lw / 2, p.y + dy + lh / 2], 5, pts, near)) ?? null; }
		at ??= [0, below];
		const labelAt = { x: p.x + at[0], y: p.y + at[1] }; solid.push([labelAt.x - lw / 2, labelAt.y - lh / 2, labelAt.x + lw / 2, labelAt.y + lh / 2]);
		const labelBox = [labelAt.x - lw / 2, labelAt.y - lh / 2, labelAt.x + lw / 2, labelAt.y + lh / 2];
		return { ...p, labelBox, world: w, mod, s, box: mod ? [p.x - mod.anchor[0] * s, p.y - mod.anchor[1] * s, mod.size[0] * s, mod.size[1] * s] : null, bossAt, labelAt };
	});
	const items = [...stops.map((p) => [p.x - p.r[0], p.y - p.r[1], p.x + p.r[0], p.y + p.r[1] + 8]), ...lairs.map((l) => l.labelBox)];
	return { ...I, size, L, height: Math.round(L.height), path, stops, lairs, items, start: L.route[0] };
}

export function mount(host, map, { won = 0, flat = false, still = false, onPick = () => {}, onPlay = () => {}, stars = 0, config, lazy = true, bosses: rigs = {}, heroRig = HERO, heroFlip = 1, bossFlip = () => 1, isWon = () => true } = {}) {
	const cfg = configFor(map, config), { worlds: WORLDS, first: FIRST, total: TOTAL, beaten } = cfg, LAST = WORLDS.length - 1, stateOf = (i, won) => { const state = cfg.stateOf(i, won); return i === post ? "current" : state === "done" && !isWon(i) ? "open" : state; };
	/** Tiles: every world is its own set of small SVGs, drawn when it comes near and taken off the page when it is far. v1 maps and flat pictures are drawn whole, as before. */
	const tiled = lazy && cfg !== V1 && !flat;
	if (!hasCss) { document.head.append(el("style", "", CSS)); hasCss = true; }
	const noMotion = () => still || isStill();
	const root = el("div", "m5"), scroller = el("div", "m5-scroll"), canvas = el("div", "m5-canvas"), ui = el("div", "m5-ui");
	root.dataset.map = map.id;
	root.classList.toggle("flat", flat); root.classList.toggle("still", still);
	scroller.tabIndex = -1; scroller.setAttribute("role", "group"); scroller.setAttribute("aria-label", `${map.title ?? "Map"}: ${TOTAL} levels in ${WORLDS.length} worlds`);
	scroller.append(canvas); root.append(scroller, ui); host.append(root);
	let R, W = 0, H = 0, layers = [], zones = [], cssZones = [], contexts = [], mapContexts = [], bossActors = new Map(), selected = Math.min(won, TOTAL - 1), post = null, following = true, lastScroll = -1, walk = null, facing = 1, heroAt = { x: 0, y: 0 };
	let pills = [], cam = null, camT = 0;
	let dyn = {}, cast, taps, heroBox, hop, shade, hero, lairGroups = [];

	/* ---------- drawing ---------- */
	const ctxFor = (layerH, f = 1) => ({ W, H: layerH, viewH: H, bp: R.bp, size: R.size, col: R.col, cx: R.cx, x: R.x, pick: R.pick, stops: R.stops, lairs: R.lairs, path: R.path, worlds: WORLDS, config: cfg, mk, sym,
		/** Place a loose prop from a lair module (or any fn({ s, flip }) -> svg with its base at 0,0): prop(rink.props.skate, x, y, 1, { flip: true }). */
		prop: (fn, x, y, s = 1, opts = {}) => `<g transform="translate(${n(x)} ${n(y)})">${fn({ ...opts, s })}</g>`,
		/** Canvas y -> y in this (parallax) layer, lined up when that spot is mid-screen. */
		ly: (y) => (f === 1 ? y : H / 2 + f * (y - H / 2)),
		/** Top and bottom of world w on the canvas: from its lair's far side down to the lair before. */
		band: (w) => [w === LAST ? 0 : (R.lairs[w].y + R.lairs[w + 1].y) / 2, w === 0 ? R.height : (R.lairs[w].y + R.lairs[w - 1].y) / 2] });
	function pathSvg(under, only) {
		const { pts } = R.path, walkedLen = won >= TOTAL ? R.path.total : R.stops[won].len, width = R.size.path;
		const runs = []; let run = null;
		for (let i = 1; i < pts.length; i++) {
			// The path stops at the rim of a lair platform instead of running across its face
			// The road is always drawn BEHIND the lairs (platform, building, props), so it runs on under the stage and needs no cut at the rim
			if (pts[i][4] !== under || (only !== undefined && pts[i][3] !== only)) { run = null; continue; }
			const walked = pts[i][2] <= walkedLen + 0.01, key = `${pts[i][3]}${walked}`;
			if (!run || run.key !== key) runs.push(run = { key, world: WORLDS[pts[i][3]], walked, d: `M${n(pts[i - 1][0])} ${n(pts[i - 1][1])}` });
			run.d += `L${n(pts[i][0])} ${n(pts[i][1])}`;
		}
		let s = "";
		// Flat ends everywhere (a round end would show as an arc across the road where two pieces meet); all outlines first, then all fills
		for (const r of runs) s += `<path d="${r.d}" fill="none" stroke-linecap="butt" stroke="${r.walked ? INK : mix(INK, r.world.pale, 0.45)}" stroke-width="${width + OUT * 2}"/>`;
		for (const r of runs) s += `<path d="${r.d}" fill="none" stroke-linecap="butt" stroke="${r.walked ? r.world.base : r.world.pale}" stroke-width="${width}"/>`;
		for (const r of runs) s += r.walked ? `<path d="${r.d}" fill="none" stroke="${r.world.lite}" stroke-width="${n(width * 0.22)}" stroke-dasharray="1 ${n(width * 0.8)}"/>` : `<path d="${r.d}" fill="none" stroke="${r.world.base}" stroke-width="${n(width * 0.2)}" stroke-linecap="butt" stroke-dasharray="${n(width * 0.5)} ${n(width * 0.7)}" opacity=".75"/>`;
		return s;
	}
	/** A real lair module draws its own platform and its own tease. platform: "engine" / tease: true ask the engine for the stock ones. */
	const ownPlatform = (w) => R.lairs[w].mod && R.lairs[w].mod.platform !== "engine";
	/** While Slice sets off from a lair he has just beaten, that lair already shows as done: it opens and the boss steps out before he leaves. */
	let opening = -1;
	const lairState = (w) => (w === opening ? "done" : stateOf(FIRST[w + 1] - 1, won));
	function drawLair(w) {
		const lair = R.lairs[w], g = lairGroups[w], state = lairState(w);
		if (!g || !lair.mod || g.dataset.state === state) return;
		const before = g.dataset.state, moving = before && g.isConnected && !noMotion() && !flat;
		// The lair opens: the old picture fades off the new one, which pops a little
		let ghost = null; if (moving) { ghost = g.cloneNode(true); ghost.removeAttribute("class"); }
		contexts[w]?.revert(); zones = zones.filter((z) => z.owner !== w);
		g.dataset.state = state;
		g.innerHTML = uniq(lair.mod.draw({ t: 0, state, k: lair.s, s: lair.s, world: WORLDS[w] }));
		if (ghost) { g.after(ghost); gsap.to(ghost, { opacity: 0, duration: 0.55, ease: "power1.inOut", onComplete: () => ghost.remove() }); if (state === "done") { const pop = document.createElementNS(SVGNS, "g"); pop.append(...g.childNodes); g.append(pop); gsap.fromTo(pop, { scale: 0.94, svgOrigin: `${lair.mod.anchor[0]} ${lair.mod.anchor[1]}` }, { scale: 1, duration: 0.6, ease: "back.out(2.2)" }); } }
		if (lair.mod.animate && !noMotion() && !flat) { const c = gsap.context(() => lair.mod.animate(g, gsap, { state })); contexts[w] = c; enlist(c, w, lair.box[1], lair.box[1] + lair.box[3]); }
	}
	let opened = false;
	/** Stops, platforms, labels and teases of the given stops and lairs. */
	function overSvg(stops, lairs) {
		let s = "", teases = "", labels = "";
		for (const p of stops) {
			const world = WORLDS[p.world], state = stateOf(p.i, won);
			s += `<g data-stop="${p.i}" data-state="${state}">${!p.boss ? drawStop(p.x, p.y, p.r, world, state, p.j + 1) : ownPlatform(p.world) ? (state === "current" ? `<path class="a-pulse" style="--d:1.9s" d="${ellD(p.x, p.y + 2, p.r[0] + 6, p.r[1] + 5)}" fill="none" stroke="#fff" stroke-width="3.5"/>` : "") : drawPlatform(p.x, p.y, p.r, world, state)}</g>`;
		}
		for (const lair of lairs) {
			const world = WORLDS[lair.world], state = lairState(lair.world);
			labels += drawLabel(lair.labelAt.x, lair.labelAt.y, world, state === "locked", R.size.label);
			if (state !== "done" && (lair.tease ?? lair.mod?.tease ?? !lair.mod)) teases += drawTease(lair.bossAt.x, lair.bossAt.y - 4, world);
		}
		return s + labels + teases;
	}
	/** Beaten bosses step out and stand by their lair. Never before. On a tiled map only those of worlds that are near. */
	function drawBosses(fresh) {
		const out = Math.max(beaten(won), opening + 1), wanted = (w) => w < out && (w === opening || isWon(FIRST[w + 1] - 1)) && (!tiled || nearWorlds.has(w));
		for (const [w, a] of [...bossActors].reverse()) if (!wanted(w)) { bossActors.delete(w); a.element.closest(".m5-boss").remove(); a.destroy(); }
		for (let w = 0; w < out; w++) {
			if (bossActors.has(w) || !wanted(w)) continue;
			const { x, y, flip } = R.lairs[w].bossAt, h = R.size.boss, box = el("div", "m5-boss"), rig = rigs[WORLDS[w].key] ?? map.bosses?.[WORLDS[w].key] ?? RIGS[WORLDS[w].key];
			box.style.transform = `translate(${x}px,${y}px)`; box.dataset.world = w;
			box.append(Object.assign(el("div", "m5-shade"), { style: `width:${h * 0.52}px;height:${h * 0.16}px` }));
			const actor = rig ? new Actor(rig, { x: 0, y: 0, h, flip: flip * bossFlip(w) }) : standIn(WORLDS[w], h); actor.line = lineFor(h); actor.time = w * 0.37; actor.draw();
			const pop = el("div", "m5-hop"); pop.append(actor.element); box.append(pop); cast.insertBefore(box, heroBox); bossActors.set(w, actor);
			if (fresh && opened && !noMotion() && !flat) { actor.play("cheer"); // The boss steps out: grows from the feet with a light overshoot
				gsap.fromTo(pop, { opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.25, ease: "back.out(1.9)", clearProps: "opacity,transform" }); }
		}
	}
	/* ---------- tiles (v2) ---------- */
	/** Screens away: draw ahead of time, take off the page. The gap between them stops a world flickering in and out. */
	const NEAR = 1.5, FAR = 2.2;
	let tiles = [], nearWorlds = new Set(), greeted = new Set();
	/** Everything that can change in world w as levels are won, as one number. */
	const signOf = (w) => `${Math.max(FIRST[w] - 1, Math.min(FIRST[w + 1], won))}${opening === w ? "o" : ""}`;
	/** One world of one layer. y0..y1 are rows of that layer; make() returns its markup in the layer's own px. Worlds further up the map lie behind the ones below. */
	function addTile(box, name, w, f, y0, y1, make, live = false) {
		const mark = document.createComment(`${name} ${w}`); box.append(mark);
		tiles.push({ mark, name, w, f, y0, y1: Math.max(y0 + 1, y1), make, live, svg: null, css: [], isOn: false, isRead: false, sign: "" });
	}
	function paint(t) {
		t.sign = signOf(t.w);
		if (t.name === "lairs") { drawLair(t.w); return; }
		t.svg.innerHTML = t.live ? t.make() : uniq(t.make());
	}
	/** One step for a tile that is coming near: draw it, put it on the page, then find its moving parts. Each is its own frame, so a scroll never pays for all three. */
	function step(t) {
		if (!t.svg) {
			t.svg = svgLayer("", W, Math.ceil(t.y1 - t.y0)); t.svg.setAttribute("viewBox", `0 ${n(t.y0)} ${W} ${Math.ceil(t.y1 - t.y0)}`); t.svg.style.top = `${n(t.y0)}px`; t.svg.dataset.world = t.w;
			if (t.name === "lairs") { const g = lairGroup(R.lairs[t.w]); t.svg.append(g); lairGroups[t.w] = g; }
			else paint(t);
		} else if (!t.isOn) { t.mark.after(t.svg); t.isOn = true; if (t.live && t.sign !== signOf(t.w)) { paint(t); t.isRead = false; } } // on the page first: gsap measures a lair as it sets it moving
		else { read(t); greet(t.w); }
	}
	const isReady = (t) => t.isOn && t.isRead;
	/** The moving parts of a tile, in rows of its own layer. */
	function read(t) {
		const top = canvas.getBoundingClientRect().top + (t.f === 1 ? 0 : shiftOf(t.f, scroller.scrollTop));
		t.css = [...t.svg.querySelectorAll('[class*="a-"]')].map((e) => { const r = e.getBoundingClientRect(); return { e, f: t.f, top: r.top - top, bottom: r.bottom - top, rank: t.name === "over" ? 0 : t.name === "lairs" ? 1.5 : 2.5, on: !e.classList.contains("off") }; });
		t.isRead = true; gather();
	}
	const gather = () => { cssZones = tiles.flatMap((t) => (t.isOn ? t.css : [])); stale = true; };
	/** map.animateWorld runs once for each world, the first time all of it is on the page. */
	function greet(w) {
		if (greeted.has(w) || !map.animateWorld || noMotion() || tiles.some((t) => t.w === w && !isReady(t))) return;
		greeted.add(w);
		const all = (sel) => tiles.filter((t) => t.w === w).flatMap((t) => [...t.svg.querySelectorAll(sel)]);
		const c = gsap.context(() => map.animateWorld(w, all, gsap, { ...ctxFor(R.height), zone })); mapContexts.push(c); enlist(c, "map", R.lairs[w].y - H, R.lairs[w].y + H);
	}
	const awayBy = (t, S) => Math.max(0, t.y0 - (S * t.f + H), S * t.f - t.y1);
	/** Called every frame. What is (nearly) on screen is finished now; of the rest, the nearest tile gets one step. */
	function tend(S) {
		let next = null, best = Infinity, hasChanged = false;
		for (const t of tiles) {
			const away = awayBy(t, S);
			if (away > H * FAR) { if (t.isOn) { t.svg.remove(); t.isOn = false; hasChanged = true; } continue; }
			if (isReady(t) || away > H * NEAR) continue;
			if (away <= H * 0.12) { while (!isReady(t)) step(t); hasChanged = true; }
			else if (away < best) { best = away; next = t; }
		}
		if (next) { step(next); hasChanged = true; }
		if (hasChanged) {
			gather();
			const near = new Set(tiles.filter((t) => t.name === "lairs" && t.isOn).map((t) => t.w));
			if (near.size !== nearWorlds.size || [...near].some((w) => !nearWorlds.has(w))) { nearWorlds = near; drawBosses(false); }
		}
	}
	/** Levels were won: redraw the worlds on the page that changed. The others catch up when they come back. */
	function refresh() { for (const t of tiles) if (t.live && t.isOn && t.sign !== signOf(t.w)) { paint(t); read(t); } }
	function drawState() {
		if (tiled) refresh();
		else {
			dyn.under.innerHTML = pathSvg(true);
			dyn.road.innerHTML = pathSvg(false) + startFlag(R.start.x, R.start.y);
			dyn.over.innerHTML = overSvg(R.stops, R.lairs);
			R.lairs.forEach((_, w) => drawLair(w));
		}
		drawBosses(true);
		for (const b of taps.children) {
			const i = +b.dataset.stop, p = R.stops[i], state = stateOf(i, won), world = WORLDS[p.world];
			b.setAttribute("aria-label", `${world.name}, ${p.boss ? "boss lair" : `level ${p.j + 1}`}, ${state === "done" ? "won" : state === "current" ? "play next" : state === "open" ? (i < won ? "not won yet" : "not reached yet") : "locked"}`);
			b.setAttribute("aria-disabled", state === "locked" || state === "open" ? "true" : "false");
			if (state === "current") b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
		}
		drawCard(); if (!tiled) watchCss(); lastScroll = -1; opened = true;
	}
	function drawCard() {
		const done = won >= TOTAL, p = R.stops[selected], world = WORLDS[p.world], count = FIRST[p.world + 1] - FIRST[p.world], state = stateOf(p.i, won);
		const pips = Array.from({ length: count }, (_, j) => `<i style="background:${FIRST[p.world] + j < won ? "#f9d744" : j === p.j ? "#f16932" : "#fff"}"></i>`).join("");
		ui.querySelector(".m5-card").innerHTML = `<div class="m5-thumb" style="background:${world.lite}"><svg width="48" height="48" viewBox="-24 -24 48 48">${sym(world.sym, 0, 0, 44)}</svg></div><div class="m5-mid"><b>${world.name}</b><span>${done && selected === TOTAL - 1 ? `All ${["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][WORLDS.length] ?? WORLDS.length} worlds are yours` : p.boss ? "Boss lair" : `Level ${p.j + 1} of ${count}`}</span><div class="m5-pips">${pips}</div></div><button class="m5-play" ${state === "locked" || state === "open" ? "disabled" : ""}>${state === "done" ? "Again" : "Play"}</button>`;
		ui.querySelector(".m5-play").onclick = () => onPlay(selected);
	}
	/* ---------- animation scheduling: nothing runs off screen, nothing runs with reduced motion ---------- */
	function watchCss() {
		const top = canvas.getBoundingClientRect().top;
		cssZones = [...canvas.querySelectorAll('[class*="a-"]')].map((e) => { const r = e.getBoundingClientRect(); return { e, top: r.top - top, bottom: r.bottom - top, rank: e.closest(".m5-over") ? 0 : e.closest(".m5-lair") ? 1.5 : 2.5, on: !e.classList.contains("off") }; });
		lastScroll = -1;
	}
	/* The motion budget. Looping gsap animations become units with a place and a rank; one-shot tweens are left alone.
	   A lair keeps its first four loops (make the signature first): rank 0 the signature, 1 its ambient three; the rest are reverted.
	   On screen at most BUDGET units run: lowest rank first, then nearest the middle. Everything off screen is paused. */
	const BUDGET = 40, LAIR_LOOPS = 4;
	let stale = false;
	const loops = (a) => a.repeat?.() === -1 || Boolean(a.getChildren?.(true, true, true).some((c) => c.repeat() === -1));
	function enlist(c, owner, top, bottom) {
		const known = new Set(zones.map((z) => z.a)), ctop = canvas.getBoundingClientRect().top; let count = 0;
		for (const a of c.data) {
			if (!a.pause || a.parent !== gsap.globalTimeline || known.has(a) || !loops(a)) continue;
			if (typeof owner === "number") { if (++count > LAIR_LOOPS) { a.revert(); continue; } zones.push({ owner, a, top, bottom, rank: count === 1 ? 0 : 1, on: true }); continue; }
			let t = top, b = bottom;
			if (t === undefined) { const target = (a.targets?.() ?? a.getChildren(true, true, false)[0]?.targets?.() ?? [])[0], r = target?.getBoundingClientRect?.(); if (r && (r.width || r.height)) { t = r.top - ctop + scroller.scrollTop * 0 - 30; b = r.bottom - ctop + 30; } else { t = -1e9; b = 1e9; } }
			zones.push({ owner, a, top: t, bottom: b, rank: top === undefined ? 3 : 2, on: true });
		}
	}
	function schedule(S) {
		const a = S - 60, b = S + H + 60, mid = S + H / 2, seen = [];
		stale = false;
		for (const z of cssZones) if (z.f !== undefined && z.f !== 1 ? z.bottom > S * z.f - 60 && z.top < S * z.f + H + 60 : z.bottom > a && z.top < b) seen.push(z); else if (z.on) { z.on = false; z.e.classList.add("off"); }
		for (const z of zones) if (z.bottom > a && z.top < b) seen.push(z); else if (z.on) { z.on = false; z.a.pause(); }
		if (seen.length > BUDGET) seen.sort((p, q) => p.rank - q.rank || Math.abs((p.top + p.bottom) / 2 - mid) - Math.abs((q.top + q.bottom) / 2 - mid));
		seen.forEach((z, i) => { const on = i < BUDGET; if (on === z.on) return; z.on = on; if (z.e) z.e.classList.toggle("off", !on); else on ? z.a.resume() : z.a.pause(); });
	}
	/* ---------- hero ---------- */
	/** Where Slice stands for `won` levels won. With the King beaten the two stand either side of the open gate. */
	const standSpot = (i) => { const p = R.stops[Math.min(i, TOTAL - 1)]; if (i >= TOTAL) { const k = R.lairs[LAST].bossAt; return { x: p.x - Math.sign(k.x - p.x || 1) * Math.max(R.size.lair[0] * 0.62, Math.abs(k.x - p.x) * 0.72), y: p.y + 5 }; } return { x: p.x, y: p.y + (p.boss ? 3 : 1) }; };
	function placeHero(x, y, lift = 0, squash = 1) {
		heroAt = { x, y };
		heroBox.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
		hop.style.transform = `translateY(${(-lift).toFixed(1)}px) scale(${(2 - squash).toFixed(3)},${squash.toFixed(3)})`;
		shade.style.transform = `scale(${(1 - Math.min(0.5, lift / 90)).toFixed(3)})`;
	}
	const face = (dir) => { if (dir !== facing) { facing = dir; hero.put({ x: 0, y: 0, h: R.size.hero, flip: dir * heroFlip }); } };
	/** Where the view rests for a spot at canvas y: the spot about 60% down, nudged so that no stop, lair or label sits half under a header pill. */
	const restScroll = (y) => {
		const top = R.safe.top, room = H - top - R.safe.bottom, max = Math.max(0, R.height - H), base = Math.max(0, Math.min(max, y - top - room * 0.6));
		// Anything in the header row counts, not only what is right behind a pill: a stop between two pills reads as cut off too
		const bad = (S) => R.items.some((b) => b[3] - S > 6 && b[1] - S < top + 8 && (W < 600 || pills.some(([x0, x1]) => b[2] > x0 - 12 && b[0] < x1 + 12)));
		for (let d = 0; d <= 110; d += 10) for (const S of d ? [base - d, base + d] : [base]) if (S >= 0 && S <= max && y - S > top + R.size.hero + 16 && y - S < H - R.safe.bottom + 4 && !bad(S)) return S;
		return base;
	};
	const lairGroup = (lair) => { const g = document.createElementNS(SVGNS, "g"); g.setAttribute("class", "m5-lair"); g.dataset.world = lair.world; if (lair.box) g.setAttribute("transform", `translate(${n(lair.box[0])} ${n(lair.box[1])}) scale(${lair.s})`); return g; };
	const shiftOf = (f, S) => S * (1 - f);
	/** Animations made inside fn pause while canvas rows y0..y1 are off screen. */
	const zone = (y0, y1, fn) => { const c = gsap.context(fn); enlist(c, "map", y0, y1); mapContexts.push(c); };
	function build() {
		// The player was looking at some other part of the map: after a resize, look at the same stop again
		const seen = tiled && R && !following ? R.stops.reduce((a, p) => (Math.abs(p.y - scroller.scrollTop - H / 2) < Math.abs(a.y - scroller.scrollTop - H / 2) ? p : a)) : null, seenAt = seen && (seen.y - scroller.scrollTop) / H;
		W = host.clientWidth; H = flat ? (host.dataset.viewH ? +host.dataset.viewH : innerHeight) : host.clientHeight;
		R = resolve(map, W, H, cfg);
		for (const c of [...contexts, ...mapContexts]) c?.revert();
		for (const a of bossActors.values()) a.destroy(); hero?.destroy();
		contexts = []; mapContexts = []; zones = []; cssZones = []; bossActors = new Map(); tiles = []; nearWorlds = new Set(); greeted = new Set(); layers = []; lairGroups = []; opened = false;
		canvas.replaceChildren(); canvas.style.height = `${R.height}px`; canvas.style.background = map.sky ?? "#9fd0f0";
		root.classList.toggle("side", Boolean(R.safe.card)); root.style.setProperty("--head", `${R.size.head}px`);
		const sc = map.scenery ?? {}, order = WORLDS.map((_, w) => LAST - w);
		const scene = (name) => {
			const def = typeof sc[name] === "function" ? { draw: sc[name] } : sc[name]; if (!def) return;
			const f = flat ? 1 : def.parallax ?? 1, lh = Math.ceil(H + (R.height - H) * f), ctx = ctxFor(lh, f);
			const cls = `m5-${name}${f === 1 ? "" : " par"}`, whole = () => { const layer = svgLayer(cls, W, lh); layer.innerHTML = uniq(def.draw?.(ctx) ?? "") + (def.world ? order.map((w) => `<g data-world="${w}">${uniq(def.world(ctx, w) ?? "")}</g>`).join("") : ""); return layer; };
			if (!tiled) { const layer = whole(); canvas.append(layer); if (f !== 1) layers.push({ layer, f }); return; }
			const box = el("div", `m5-lay ${cls}`); canvas.append(box); if (f !== 1) layers.push({ layer: box, f });
			if (def.draw) { const layer = svgLayer("", W, lh); layer.style.top = 0; layer.innerHTML = uniq(def.draw(ctx) ?? ""); box.append(layer); const t = { f, name, css: [], svg: layer, isOn: true, isRead: true, y0: 0, y1: lh, w: -1 }; tiles.push(t); wholes.push(t); }
			if (def.world) for (const w of order) { const [top, bottom] = ctx.band(w); addTile(box, name, w, f, w === LAST ? 0 : ctx.ly(top), w === 0 ? lh : ctx.ly(bottom), () => def.world(ctx, w) ?? ""); }
		};
		const wholes = [];
		/** A layer the engine draws itself. On a tiled map one tile per world, as tall as everything that world puts in it. */
		const plain = (name, make) => {
			if (!tiled) { const layer = svgLayer(`m5-${name}`, W, R.height); canvas.append(layer); return layer; }
			const box = el("div", `m5-lay m5-${name}`); canvas.append(box);
			for (const w of order) { const l = R.lairs[w], from = w ? R.lairs[w - 1].y : R.height; addTile(box, name, w, 1, Math.max(0, Math.min(l.box ? l.box[1] : l.y, l.y - 120, l.labelBox[1], l.bossAt.y - R.size.boss * 1.2)), Math.max(from, l.y + 120), make && (() => make(w)), true); }
			return box;
		};
		scene("back"); scene("ground");
		dyn.under = plain("under", (w) => pathSvg(true, w));
		scene("props");
		dyn.road = plain("road", (w) => pathSvg(false, w) + (w ? "" : startFlag(R.start.x, R.start.y))); // the road: over the scenery, behind every lair
		const lairLayer = plain("lairs");
		if (!tiled) for (const lair of R.lairs) { const g = lairGroup(lair); lairLayer.append(g); lairGroups.push(g); }
		dyn.over = plain("over", (w) => overSvg(R.stops.filter((p) => p.world === w), [R.lairs[w]]));
		cast = el("div", "m5-cast"); canvas.append(cast);
		heroBox = el("div", "m5-hero"); hop = el("div", "m5-hop"); shade = el("div", "m5-shade"); shade.style.cssText = `width:${R.size.hero * 0.5}px;height:${R.size.hero * 0.15}px`;
		hero = new Actor(heroRig, { x: 0, y: 0, h: R.size.hero, flip: facing * heroFlip }); hero.line = lineFor(R.size.hero); hero.draw();
		hop.append(hero.element); heroBox.append(shade, hop); cast.append(heroBox);
		scene("front");
		taps = el("div", "m5-taps"); canvas.append(taps);
		taps.innerHTML = R.stops.map((p) => { const w = p.r[0] * 2, h = p.boss ? Math.max(84, p.r[1] * 2 + 16) : Math.max(44, w); return `<button type="button" data-stop="${p.i}" style="left:${p.x}px;top:${p.y + (p.boss ? 2 : 2)}px;width:${Math.max(p.boss ? 84 : 44, w)}px;height:${h}px"></button>`; }).join("");
		ui.innerHTML = `${map.headerFade === false ? "" : `<div class="m5-fade" style="background:linear-gradient(${map.sky ?? "#9fd0f0"},${map.sky ?? "#9fd0f0"}00)"></div>`}<div class="m5-head"><button class="m5-pill" data-do="speed" aria-label="Speed: easy. Change speed">Easy</button><div class="m5-pill" role="status" aria-label="${stars} stars"><svg width="18" height="18" viewBox="0 0 32 32"><path d="M16 3.500l3.900 8 8.800 1.200-6.400 6.100 1.600 8.700L16 23.300 8.100 27.500l1.600-8.700-6.400-6.100 8.800-1.200z" fill="#f9d744" stroke="${INK}" stroke-width="3"/></svg>${stars}</div><button class="m5-pill round" data-do="sound" aria-label="Sound on"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500h5l6.500-5.500v18l-6.500-5.500h-5z" fill="${INK}"/><path d="M21 11.500q3.500 4.500 0 9M24.500 8q6.500 8 0 16"/></svg></button></div><section class="m5-card" aria-live="polite"></section>`;
		const hb = root.getBoundingClientRect(); pills = [...ui.querySelectorAll(".m5-pill")].map((e) => { const r = e.getBoundingClientRect(); return [r.left - hb.left, r.right - hb.left]; });
		drawState();
		if (map.animate && !noMotion() && !flat) { const c = gsap.context(() => map.animate(canvas, gsap, { ...ctxFor(R.height), zone })); mapContexts.push(c); enlist(c, "map"); }
		const at = standSpot(post ?? won); placeHero(at.x, at.y); if (won >= TOTAL && post === null && !noMotion()) hero.play("cheer", { stay: true });
		if (walk) { walk.from = R.stops[walk.start ?? won].len; walk.len = R.stops[Math.min(walk.to, TOTAL - 1)].len; walk.a = walk.start === undefined ? at : standSpot(walk.start); walk.s1 = restScroll(standSpot(walk.to).y); }
		scroller.scrollTop = seen ? R.stops[seen.i].y - seenAt * H : restScroll(at.y); cam = null; lastScroll = -1; for (const t of wholes) read(t); frame(0);
	}
	/* ---------- the loop: camera, parallax, walking ---------- */
	function frame(seconds) {
		if (walk) {
			walk.t += seconds;
			const left = walk.t - 0.45;
			if (left < 0) placeHero(walk.a.x, walk.a.y, 0, 1 - 0.14 * Math.max(0, 1 + left / 0.2));
			else if (left >= walk.dur) { const done = walk; walk = null; opening = -1; if (done.start === undefined) won = done.to; selected = Math.min(done.to, TOTAL - 1); drawState(); const at = standSpot(done.to); placeHero(at.x, at.y); hero.play("cheer", { stay: done.to >= TOTAL }); done.resolve(); }
			else { const u = left / walk.dur, e = u * u * (3 - 2 * u), p = R.path.at(walk.from + (walk.len - walk.from) * e), beat = left / 0.3 % 1, air = 4 * beat * (1 - beat); if (Math.abs(p.dx) > 0.4) face(p.dx > 0 ? 1 : -1); placeHero(p.x, p.y + 1, air * 10, 0.93 + 0.12 * air); }
			following = true;
		}
		hero?.update(seconds); for (const [w, a] of bossActors) if (!tiled || Math.abs(R.lairs[w].bossAt.y - scroller.scrollTop - H / 2) < H / 2 + 90) a.update(seconds);
		if (flat) return;
		// The camera. One writer: `cam` is the only thing that sets scrollTop while following. A walk is one eased glide from rest to rest
		// that starts with the crouch and lands with Slice; otherwise the view eases to rest, never more than about 8 px a frame.
		if (following && !dragging) {
			if (cam === null) cam = scroller.scrollTop;
			let want;
			if (walk) { const u = Math.max(0, Math.min(1, walk.t / (0.45 + walk.dur))), e = u * u * u * (u * (u * 6 - 15) + 10); want = walk.s0 + (walk.s1 - walk.s0) * e; }
			else want = restScroll(heroAt.y);
			// Speed limit: 8 px per 60 fps frame (time-based, and a slow frame may take at most 1.25 frames' worth), eased in over the first 0.2 s of a move
			const gap = want - cam;
			camT = Math.abs(gap) < 0.3 ? 0 : camT + seconds;
			const ramp = Math.min(1, camT / 0.2), cap = 8 * (W < 600 ? 1 : 1.5) * Math.min(seconds * 60, 1.25) * ramp * ramp * (3 - 2 * ramp);
			if (noMotion() || !seconds) cam = want; else cam += Math.max(-cap, Math.min(cap, gap * (1 - Math.exp(-seconds * (walk ? 14 : 6)))));
			if (Math.abs(want - cam) < 0.3) cam = want;
			const px = Math.round(cam); if (px !== Math.round(scroller.scrollTop)) scroller.scrollTop = px;
		} else { cam = null; camT = 0; }
		const S = scroller.scrollTop;
		if (trip) { trip.idle = Math.abs(S - trip.last) < 0.5 ? trip.idle + seconds : 0; trip.last = S; if (Math.abs(S - trip.top) < 2 || trip.idle > 0.25) { const done = trip; trip = null; done.resolve(); } }
		if (tiled) tend(S);
		if (S !== lastScroll || stale) { lastScroll = S; for (const { layer, f } of layers) layer.style.transform = `translate3d(0,${(S * (1 - f)).toFixed(1)}px,0)`; schedule(S); }
	}
	/** Move the view to scroll position `top`. A long way on a tiled map is a quick fade, not a race past every world. Resolves on arrival. */
	let trip = null, gone = false;
	function travel(top) {
		trip?.resolve(); trip = null; top = Math.round(Math.max(0, Math.min(R.height - H, top)));
		const jump = () => { scroller.scrollTo({ top, behavior: "instant" }); cam = null; lastScroll = -1; frame(0); };
		if (noMotion() || flat) { jump(); return Promise.resolve(); }
		if (!tiled || Math.abs(top - scroller.scrollTop) <= H * 2.5) return new Promise((resolve) => { trip = { top, last: scroller.scrollTop, idle: 0, resolve }; scroller.scrollTo({ top, behavior: "smooth" }); });
		return new Promise((resolve) => {
			gsap.killTweensOf(scroller);
			const end = () => { scroller.style.opacity = ""; resolve(); };
			gsap.to(scroller, { opacity: 0, duration: 0.14, ease: "power1.in", onInterrupt: end, onComplete: () => { if (gone) return end(); jump(); gsap.to(scroller, { opacity: 1, duration: 0.22, ease: "power1.out", onInterrupt: end, onComplete: end }); } });
		});
	}
	const stopLoop = onFrame(frame);
	/* ---------- input: native scroll, mouse drag, keys ---------- */
	let dragging = false, dragged = false, grabY = 0, grabS = 0;
	const letGo = () => { following = false; };
	/** On a long map the camera does not glide home from many screens away: it is simply there. */
	const snapHome = () => { const top = restScroll(heroAt.y); if (tiled && Math.abs(top - scroller.scrollTop) > H * 2) { scroller.scrollTo({ top, behavior: "instant" }); cam = null; lastScroll = -1; frame(0); } };
	const down = (e) => { if (e.pointerType !== "mouse" || e.button) return; dragging = true; dragged = false; grabY = e.clientY; grabS = scroller.scrollTop; };
	const move = (e) => { if (!dragging) return; const d = e.clientY - grabY; if (!dragged && Math.abs(d) < 6) return; dragged = true; following = false; scroller.classList.add("drag"); scroller.scrollTop = grabS - d; };
	const up = () => { dragging = false; scroller.classList.remove("drag"); };
	const select = (i, focus) => { selected = i; drawCard(); onPick(i, stateOf(i, won)); if (focus) { following = false; const top = restScroll(R.stops[i].y); if (tiled) travel(top); else scroller.scrollTo({ top, behavior: noMotion() ? "auto" : "smooth" }); } };
	const click = (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); return; } const b = e.target.closest?.("[data-stop]"); if (!b) return; const i = +b.dataset.stop; if (b.getAttribute("aria-disabled") === "true") { select(i); return; } select(i); };
	const key = (e) => { const b = e.target.closest?.("[data-stop]"); if (!b) return; const i = +b.dataset.stop, to = e.key === "ArrowUp" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TOTAL - 1 : -1; if (to < 0 || to >= TOTAL) return; e.preventDefault(); taps.children[to].focus({ preventScroll: true }); select(to, true); };
	const focusIn = (e) => { const b = e.target.closest?.("[data-stop]"); if (b && b.matches(":focus-visible")) select(+b.dataset.stop, true); };
	scroller.addEventListener("wheel", letGo, { passive: true }); scroller.addEventListener("touchstart", letGo, { passive: true });
	scroller.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
	root.addEventListener("click", click, true); root.addEventListener("keydown", key); root.addEventListener("focusin", focusIn);
	const resize = new ResizeObserver(() => { if (host.clientWidth !== W || (!flat && host.clientHeight !== H)) build(); });
	build(); resize.observe(host);

	const api = {
		get won() { return won; }, get layout() { return R; },
		/** What this map runs with: { id, worlds, counts, first, total }. */
		config: cfg,
		/** Puts the hero at a level that was passed over. With `from` he walks there from that stop, once the view has got there. */
		visit(i, from) {
			post = i; selected = i; opening = -1; walk = null; drawState();
			const isWalk = from !== undefined && from < i && !noMotion() && !flat, a = standSpot(isWalk ? from : i); placeHero(a.x, a.y);
			if (!isWalk) { following = true; if (noMotion() || flat) scroller.scrollTop = restScroll(a.y); else snapHome(); if (tiled) frame(0); return Promise.resolve(); }
			following = false;
			return travel(restScroll(a.y)).then(() => new Promise((resolve) => {
				if (gone || post !== i) return resolve();
				cam = scroller.scrollTop; following = true; const len = R.stops[i].len;
				walk = { t: 0, start: from, from: R.stops[from].len, len, to: i, a: standSpot(from), dur: Math.max(0.8, Math.min(4.5, (len - R.stops[from].len) / 190)), s0: cam, s1: restScroll(standSpot(i).y), resolve };
			}));
		},
		/** Jump to a state with no walk. */
		setWon(next) { post = null; opening = -1; won = Math.max(0, Math.min(TOTAL, next)); selected = Math.min(won, TOTAL - 1); walk = null; drawState(); const at = standSpot(won); placeHero(at.x, at.y); following = true; if (noMotion() || flat) scroller.scrollTop = restScroll(at.y); else snapHome(); if (tiled) frame(0); },
		/** Show world `to` (index, key or id) and select its first level: the next level to play in the world Slice is in. Slice stays where he is. Resolves on arrival with the stop's index, or -1 when there is no such world. follow() goes back to Slice. */
		goTo(to, { smooth = true } = {}) {
			const w = cfg.find(to); if (w < 0) return Promise.resolve(-1);
			if (walk) { const cut = walk; api.setWon(cut.to); cut.resolve(); }
			const at = Math.min(won, TOTAL - 1), i = R.stops[at].world === w && won < TOTAL ? at : FIRST[w], top = restScroll(R.stops[i].y);
			select(i); following = false;
			if (!smooth) { scroller.scrollTo({ top, behavior: "instant" }); cam = null; lastScroll = -1; frame(0); return Promise.resolve(i); }
			return travel(top).then(() => i);
		},
		/** Slice walks the path to the next stop; the camera follows. Resolves when Slice lands. */
		walkTo(next) {
			next = Math.max(0, Math.min(TOTAL, next));
			if (noMotion() || next <= won || next >= TOTAL && won >= TOTAL - 1) { this.setWon(next); return Promise.resolve(); }
			const from = R.stops[won].len, len = R.stops[Math.min(next, TOTAL - 1)].len;
			return new Promise((resolve) => { // Stop any native smooth scroll first, so that nothing else moves the view during the walk
				scroller.scrollTo({ top: scroller.scrollTop, behavior: "instant" }); snapHome(); cam = scroller.scrollTop; following = true;
				const dur = Math.max(0.8, Math.min(4.5, (len - from) / 190)), s1 = restScroll(standSpot(next).y), far = Math.abs(s1 - cam);
				walk = { t: 0, from, len, to: next, a: standSpot(won), dur: Math.max(dur, far * 1.875 / (400 * (W < 600 ? 1 : 1.5)) - 0.45), s0: cam, s1, resolve };
				if (R.stops[won].boss) { opening = R.stops[won].world; walk.t = -1.3; drawState(); } });
		},
		scrollTo(y, smooth = true) { following = false; scroller.scrollTo({ top: y, behavior: smooth && !noMotion() ? "smooth" : "auto" }); },
		follow() { following = true; snapHome(); },
		/** Bring the page up to date now instead of on the next frame (tools only). */
		tend() { lastScroll = -1; frame(0); },
		/** Canvas-space boxes of everything that must not collide, for check.mjs. */
		geometry() {
			const top = canvas.getBoundingClientRect().top, left = canvas.getBoundingClientRect().left, rect = (e) => { const r = e.getBoundingClientRect(); return [r.left - left, r.top - top, r.right - left, r.bottom - top]; };
			const person = (x, y, h) => [x - h * 0.3, y - h * 0.95, x + h * 0.3, y + 2];
			return {
				id: map.id, W, H, bp: R.bp, height: R.height, size: R.size, safe: R.safe, won,
				scroll: { top: scroller.scrollTop, sideways: Math.max(scroller.scrollWidth - scroller.clientWidth, document.documentElement.scrollWidth - innerWidth), rest: R.stops.map((p) => restScroll(standSpot(p.i).y)) },
				stops: R.stops.map((p) => ({ i: p.i, world: p.world, boss: p.boss, x: p.x, y: p.y, box: [p.x - p.r[0], p.y - p.r[1], p.x + p.r[0], p.y + p.r[1] + (p.boss ? 8 : 5)], tap: rect(taps.children[p.i]), hero: person(p.x, p.y + 2, R.size.hero) })),
				lairs: R.lairs.map((l) => ({ world: l.world, key: WORLDS[l.world].key, x: l.x, y: l.y, art: l.box && [l.box[0], l.box[1], l.box[0] + l.box[2], l.box[1] + l.box[3]], boss: person(l.bossAt.x, l.bossAt.y, R.size.boss), tease: [l.bossAt.x - 14, l.bossAt.y - 50, l.bossAt.x + 14, l.bossAt.y - 6] })),
				pills, lairAnims: WORLDS.map((_, w) => [w, zones.filter((z) => z.owner === w).length]),
				labels: tiled ? R.lairs.map((l) => { const w = WORLDS[l.world].name.length * R.size.label * 0.72 + (lairState(l.world) === "locked" ? 34 : 22), h = R.size.label + 11; return { world: l.world, box: [l.labelAt.x - w / 2, l.labelAt.y - h / 2, l.labelAt.x + w / 2, l.labelAt.y + h / 2] }; }) : [...dyn.over.querySelectorAll(".m5-label")].map((e) => ({ world: +e.dataset.world, box: rect(e) })),
				path: R.path.pts.map((p) => [Math.round(p[0]), Math.round(p[1]), p[4] ? 1 : 0]), pathWidth: R.size.path + OUT * 2,
				card: flat ? null : (() => { const r = ui.querySelector(".m5-card").getBoundingClientRect(), h = root.getBoundingClientRect(); return [r.left - h.left, r.top - h.top, r.right - h.left, r.bottom - h.top]; })(),
				anims: { css: cssZones.length, cssOn: cssZones.filter((z) => z.on).length, gsap: zones.length, gsapOn: zones.filter((z) => z.on).length },
				tiles: { on: tiles.filter((t) => t.isOn).length, of: tiles.length, worlds: [...nearWorlds] }, bosses: beaten(won),
			};
		},
		destroy() { gone = true; stopLoop(); gsap.killTweensOf(scroller); trip?.resolve(); trip = null; resize.disconnect(); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); for (const c of [...contexts, ...mapContexts]) c?.revert(); hero.destroy(); for (const a of bossActors.values()) a.destroy(); tiles = []; root.remove(); },
	};
	return api;
}
