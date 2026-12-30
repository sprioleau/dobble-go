/**
 * Brings the story's artwork into src/story/drawings from the workspace where it is drawn:
 * `node scripts/copy-story-art.mjs <workspace>`
 *
 * The workspace has the cast, backdrops and films in v2/ and the scrolling maps in maps5/. Only files the
 * game uses are copied, with their imports pointed at this project. Copies are never edited by hand.
 * With `--music`, the recorded music comes along too: <workspace>/music/game goes to public/music.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
	...["dizzy-joins", "king-looms", "king-plays"].map((name) => `v2/scenes/${name}.mjs`),
	...["spin", "blink", "swap", "spotlight", "jitter"].map((name) => `v2/scenes/power-${name}.mjs`),
	"maps5/engine.mjs",
	"maps5/maps/roadtrip.mjs",
	"maps5/maps/skyway.mjs",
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

const queue = [...START];
const seen = new Set(queue);
for (const path of queue) {
	const target = getTarget(path);
	const code = readFileSync(join(source, path), "utf8")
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
