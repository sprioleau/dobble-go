/**
 * Brings the story's artwork into src/story/drawings from the workspace where it is drawn:
 * `node scripts/copy-story-art.mjs <workspace>`
 *
 * The workspace has the cast, backdrops and films in v2/ and the scrolling maps in maps5/. Only files the
 * game uses are copied, with their imports pointed at this project. Copies are never edited by hand.
 * With `--music`, the recorded music comes along too: <workspace>/music/game goes to public/music.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const [source, ...flags] = process.argv.slice(2);
if (!source || !existsSync(join(source, "maps5/engine.mjs"))) {
	console.error("Usage: node scripts/copy-story-art.mjs <workspace> [--music]");
	process.exit(1);
}

const STORY = resolve(import.meta.dirname, "../src/story");
const FOLDERS = { v2: "drawings/cast", maps5: "drawings/maps" };
const START = [
	"v2/engine.mjs",
	"v2/fx/cutin.mjs",
	"v2/fx/hit.mjs",
	"v2/fx/stagefx.mjs",
	"v2/maps/backdrops.mjs",
	...["noodle-studio", "burger-trick"].flatMap((pair) => [`v2/maps/backdrops-${pair}.mjs`, `v2/fx/${pair}.mjs`]),
	...["dizzy-joins", "king-looms", "king-plays"].map((name) => `v2/scenes/${name}.mjs`),
	...["spin", "blink", "wiggle", "swap", "decoy", "spotlight", "crowd", "shuffle", "jitter"].map(
		(name) => `v2/scenes/power-${name}.mjs`,
	),
	"v2/rigs/dot.mjs",
	"v2/rigs/hoot.mjs",
	...["noodle", "snap", "patty", "ace"].map((name) => `v2/rigs/${name}.mjs`),
	"maps5/engine.mjs",
	"maps5/maps/roadtrip10.mjs",
	"maps5/maps/skyway10.mjs",
];
/** Files the drawings import that this project has its own version of. */
const OWN = [
	[/kit\/kit\.mjs$/, join(STORY, "kit")],
	[/play\d\/src\/anim\.ts$/, join(STORY, "anim")],
];
const SPECIFIER = /((?:^|[;\s])(?:import|export)\b[^;"'`]*?\bfrom\s*|(?:^|[;\s])import\s*)"([^"]+)"/g;

const getTarget = (path) => {
	const [folder, ...rest] = path.split("/");
	return join(STORY, FOLDERS[folder], ...rest);
};
const toSpecifier = (from, to) => {
	const path = relative(dirname(from), to);
	return path.startsWith(".") ? path : `./${path}`;
};

/**
 * The workspace works out every clip of every character as it loads, which took a phone over ten seconds. Here a
 * loose part's movement is worked out when its clip first plays, from only the parts that drive it. The numbers are the same.
 */
const CHANGES = {
	"v2/anim.mjs": [
		[
			"const at = (t) => { const p = { ...rest }; for (const k in keys) p[k] = sample(keys[k], t); return p; };",
			"const raw = { ...keys }, body = { ...rest }; let now = 0; for (const k in raw) Object.defineProperty(body, k, { get: () => sample(raw[k], now) }); const at = (t) => { now = t; return body; };",
		],
		["	const out = {};\n	for (const k in spring) {", "	const settle = (k) => {"],
		["(keys[k] ? sample(keys[k], t) : rest[k])", "(raw[k] ? sample(raw[k], t) : rest[k])"],
		[
			"		out[k] = track;\n	}\n	Object.assign(keys, out);",
			"		return track;\n	};\n	for (const k in spring) { let track; Object.defineProperty(keys, k, { get: () => (track ??= settle(k)), set: (next) => { track = next; }, enumerable: true, configurable: true }); }",
		],
	],
};

/**
 * The story's map shows the hero the player chose, and Slice in a lair whose boss is that hero. `isWon` is for levels
 * that are newer than the player's progress: the road goes past them, but they are still to be played.
 */
CHANGES["maps5/engine.mjs"] = [
	[
		"bosses: rigs = {} } = {}) {",
		"bosses: rigs = {}, heroRig = HERO, heroFlip = 1, bossFlip = () => 1, isWon = () => true } = {}) {",
	],
	[
		"{ worlds: WORLDS, first: FIRST, total: TOTAL, stateOf, beaten } = cfg, LAST = WORLDS.length - 1;",
		'{ worlds: WORLDS, first: FIRST, total: TOTAL, beaten } = cfg, LAST = WORLDS.length - 1, stateOf = (i, won) => { const state = cfg.stateOf(i, won); return i === post ? "current" : state === "done" && !isWon(i) ? "open" : state; };',
	],
	['state === "open" ? "not reached yet"', 'state === "open" ? (i < won ? "not won yet" : "not reached yet")'],
	["wanted = (w) => w < out && (", "wanted = (w) => w < out && (w === opening || isWon(FIRST[w + 1] - 1)) && ("],
	[
		"new Actor(HERO, { x: 0, y: 0, h: R.size.hero, flip: facing })",
		"new Actor(heroRig, { x: 0, y: 0, h: R.size.hero, flip: facing * heroFlip })",
	],
	["h: R.size.hero, flip: dir });", "h: R.size.hero, flip: dir * heroFlip });"],
	["new Actor(rig, { x: 0, y: 0, h, flip })", "new Actor(rig, { x: 0, y: 0, h, flip: flip * bossFlip(w) })"],
	// The hero can stand at a level that was passed over (`post`), while the progress stays what it is
	[
		"selected = Math.min(won, TOTAL - 1), following = true,",
		"selected = Math.min(won, TOTAL - 1), post = null, following = true,",
	],
	[
		"const at = standSpot(won); placeHero(at.x, at.y); if (won >= TOTAL && !noMotion())",
		"const at = standSpot(post ?? won); placeHero(at.x, at.y); if (won >= TOTAL && post === null && !noMotion())",
	],
	["walk.from = R.stops[won].len;", "walk.from = R.stops[walk.start ?? won].len;"],
	["walk.a = at;", "walk.a = walk.start === undefined ? at : standSpot(walk.start);"],
	[
		"won = done.to; selected = Math.min(won, TOTAL - 1); drawState(); const at = standSpot(won);",
		"if (done.start === undefined) won = done.to; selected = Math.min(done.to, TOTAL - 1); drawState(); const at = standSpot(done.to);",
	],
	['hero.play("cheer", { stay: won >= TOTAL });', 'hero.play("cheer", { stay: done.to >= TOTAL });'],
	["setWon(next) { opening = -1;", `setWon(next) { post = null; opening = -1;`],
	[
		"		/** Jump to a state with no walk. */",
		`		/** Puts the hero at a level that was passed over. With \`from\` he walks there from that stop, once the view has got there. */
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
		/** Jump to a state with no walk. */`,
	],
];

const queue = [...START];
const seen = new Set(queue);
for (const path of queue) {
	const target = getTarget(path);
	let art = readFileSync(join(source, path), "utf8");
	for (const [before, after] of CHANGES[path] ?? []) {
		if (!art.includes(before)) throw new Error(`${path} has changed, so update CHANGES: ${before}`);
		art = art.replace(before, () => after);
	}
	const code = art
		.replace(SPECIFIER, (all, before, name) => {
			if (name.includes("node_modules/gsap/")) return `${before}"gsap"`;
			if (!name.startsWith(".")) return all;
			const own = OWN.find(([pattern]) => pattern.test(name));
			if (own) return `${before}"${toSpecifier(target, own[1])}"`;
			const next = join(dirname(path), name);
			// An example in a comment
			if (!existsSync(join(source, next))) return all;
			if (!seen.has(next)) {
				seen.add(next);
				queue.push(next);
			}
			return `${before}"${toSpecifier(target, getTarget(next))}"`;
		})
		// The app loads its fonts under names of its own
		.replace(/(font-family="|px(?:\/[\d.]+)? |font-family:)KG\b(,KidGames\b)?/g, "$1var(--font-kid-games)")
		.replace(/(font-family="|px(?:\/[\d.]+)? |font-family:)PP\b(,Poppins\b)?/g, "$1var(--font-poppins)");
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, code);
}
console.log(`${queue.length} drawings copied`);

if (flags.includes("--music")) {
	const target = resolve(import.meta.dirname, "../public/music");
	mkdirSync(target, { recursive: true });
	const credits = JSON.parse(readFileSync(join(source, "music/game/credits.json"), "utf8"));
	for (const tune of Object.keys(credits))
		for (const type of ["ogg", "mp3"])
			copyFileSync(join(source, `music/game/${tune}.${type}`), join(target, `${tune}.${type}`));
	for (const name of ["level-start-a", "boss-start-a"])
		for (const type of ["ogg", "mp3"])
			copyFileSync(join(source, `music/out/sfx/${name}.${type}`), join(target, `${name}.${type}`));
	console.log(`${Object.keys(credits).length} tunes copied`);
}

/** Each music file's address has a piece of its hash, so browsers can keep it for good. */
const music = resolve(import.meta.dirname, "../public/music");
const versions = Object.fromEntries(
	readdirSync(music)
		.filter((name) => /\.(ogg|mp3)$/.test(name))
		.sort()
		.map((name) => [
			name,
			createHash("sha256")
				.update(readFileSync(join(music, name)))
				.digest("hex")
				.slice(0, 10),
		]),
);
writeFileSync(join(STORY, "music-versions.json"), `${JSON.stringify(versions, null, "\t")}\n`);
