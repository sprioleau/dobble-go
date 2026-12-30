/**
 * Draws the story's cast as small still faces for battles, so that those pages never load story mode: `pnpm faces`
 *
 * - public/images/cast/<id>-<outfit>-<mood>.svg, and <id>-shadow.svg for everybody who has to be beaten first
 * - src/game/castFaces.json: the version in their addresses, so a new drawing is never held back by a cache
 *
 * Run it after copying story art or adding somebody to HEROES in src/story/heroes.ts.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { HEROES } from "@/story/heroes";

// The drawings are made for a browser, and ask for this as they load
Object.assign(globalThis, {
	IntersectionObserver: class {
		observe() {}
	},
	matchMedia: () => ({ matches: false }),
});

const FOLDER = "public/images/cast";
/** Hats and hair need more room than a face alone. */
const ROOM = 0.13;

/** Leaves out what can't be seen: the clothes that are not worn, and digits too small to matter. */
function tidy(svg: string) {
	let art = svg;
	for (;;) {
		const start = /<g\b[^>]*\bopacity="0(?:\.0+)?"[^>]*>/.exec(art);
		if (!start) break;
		let depth = 0,
			end = art.length;
		for (const tag of art.slice(start.index).matchAll(/<g\b[^>]*?(\/?)>|<\/g>/g)) {
			if (tag[0] === "</g>") depth--;
			else if (!tag[1]) depth++;
			if (!depth) {
				end = start.index + tag.index + tag[0].length;
				break;
			}
		}
		art = art.slice(0, start.index) + art.slice(end);
	}
	return art
		.replace(/<(path|ellipse|circle|rect)\b[^>]*\sopacity="0(?:\.0+)?"[^>]*\/>/g, "")
		.replace(/-?\d+\.\d{2,}/g, (number) => String(Math.round(Number(number) * 10) / 10 || 0));
}

async function main() {
	const { FACE, RIGS, dress, uniq } = await import("@/story/cast");
	const { frame, pose } = await import("@/story/drawings/cast/engine.mjs");
	/** A blow or a cheer throws the whole body about. In a small picture only the face and arms should show it. */
	const getPose = (rig: object, mood: string) => {
		if (mood === "calm") return pose(rig, "idle", 0);
		const calm = pose(rig, "idle", 0),
			moved = { ...pose(rig, ...(mood === "happy" ? ["cheer", 0.34] : ["hitSpin", 0.95])) };
		for (const key of Object.keys(moved))
			if (/^(x|y|r|sx|sy|lean|tumble|tw|turn|spin|hop|bend|jx|jy|gy|hy|hr|hat|hatY)[AB]?$/.test(key))
				moved[key] = calm[key];
		return moved;
	};
	const draw = (rig: object, mood: string, view: string) =>
		`<svg viewBox="${view}">${uniq(frame(rig, getPose(rig, mood), 1.6), "f")}</svg>`;
	const { SHADOWS } = await import("@/story/shadow");
	mkdirSync(FOLDER, { recursive: true });
	const hash = createHash("sha256");
	let bytes = 0,
		count = 0;
	const save = (name: string, svg: string) => {
		const art = tidy(svg).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
		writeFileSync(`${FOLDER}/${name}.svg`, `${art}\n`);
		hash.update(name).update(art);
		bytes += art.length;
		count++;
	};
	for (const { id, outfits } of HEROES) {
		const [x = 0, y = 0, w = 0] = (FACE[id] ?? "").split(" ").map(Number);
		const view = [x - w * ROOM, y - w * ROOM * 2, w * (1 + 2 * ROOM), w * (1 + 2 * ROOM)].map(Math.round).join(" ");
		for (const outfit of outfits.keys())
			for (const mood of ["calm", "hurt", "happy"])
				save(`${id}-${outfit}-${mood}`, draw(dress(id, outfit), mood, view));
		const shadow = SHADOWS.find((each: { id: string }) => each.id === (RIGS as Record<string, { id: string }>)[id]?.id);
		if (shadow) save(`${id}-shadow`, draw(shadow, "calm", view));
	}
	writeFileSync("src/game/castFaces.json", `{ "VERSION": "${hash.digest("hex").slice(0, 10)}" }\n`);
	console.log(`${count} faces, ${Math.round(bytes / 1024)} KB, about ${Math.round(bytes / 1024 / count)} KB each`);
}

void main();
