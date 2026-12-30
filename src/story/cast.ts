/** The cast: who they are, their faces, and what they wear when they are the hero. */
// @ts-nocheck the drawings are plain JavaScript

import { still, uniq } from "./anim";
import { WORLDS as LANDS, mapRig, sym } from "./drawings/cast/maps/_lib.mjs";
import dizzy from "./drawings/cast/rigs/dizzy.mjs";
import dot from "./drawings/cast/rigs/dot.mjs";
import flick from "./drawings/cast/rigs/flick.mjs";
import hoot from "./drawings/cast/rigs/hoot.mjs";
import iris from "./drawings/cast/rigs/iris.mjs";
import king from "./drawings/cast/rigs/king.mjs";
import HERO from "./drawings/cast/rigs/slice.mjs";
import twins from "./drawings/cast/rigs/twins.mjs";
import zap from "./drawings/cast/rigs/zap.mjs";
import { BOSS_IDS, type HeroId } from "./heroes";

/* The full-size cast. The map draws its own small copies with wider limbs (mapRig). */
const BOSSES = [dizzy, flick, twins, iris, zap, king];

export { BOSSES, HERO, LANDS, sym, uniq };

/** Heroes who are not bosses. A new one is added here and to HEROES in heroes.ts. */
const STARTERS = { slice: HERO, dot, hoot };
export const RIGS = { ...STARTERS, ...Object.fromEntries(BOSS_IDS.map((id, world) => [id, BOSSES[world]])) };
/** Which part of the drawing is the face. */
export const FACE = {
	slice: "104 74 192 192",
	dot: "90 60 220 220",
	hoot: "90 60 220 220",
	dizzy: "105 78 180 180",
	flick: "105 130 190 190",
	twins: "36 150 170 170",
	iris: "85 95 230 230",
	zap: "100 55 200 200",
	king: "76 66 248 248",
};
const MOODS = { calm: ["idle", 0], happy: ["talk", 0.3], hurt: ["hit", 0.17] };
/* Played by posed() in anim.ts. Anybody can be the hero, so everybody has it */
for (const rig of Object.values(RIGS)) rig.clips.strike ??= { dur: 0.43, keys: {} };

const dressed = new Map();
/** Somebody in one of their outfits. A drawing without outfits stays as it is. */
export function dress(id: HeroId, outfit = 0) {
	const rig = RIGS[id] ?? HERO;
	if (!outfit || rig.rest.outfit === undefined) return rig;
	const key = `${id}-${outfit}`;
	if (!dressed.has(key)) dressed.set(key, { ...rig, key, rest: { ...rig.rest, outfit } });
	return dressed.get(key);
}
/** Bosses are drawn facing left and starters facing right. A hero faces right, a rival left. */
export const towards = (id: HeroId, side: 1 | -1) => (BOSS_IDS.includes(id) ? -side : side);
const small = new Map();
/** The same person, drawn for the map. */
export function onMap(rig) {
	const key = `${rig.key ?? rig.id}-map`;
	if (!small.has(key)) small.set(key, { ...mapRig(rig), key });
	return small.get(key);
}

const faces = new Map<string, string>();
export function face(id: string, mood = "calm", outfit = 0) {
	const key = `${id}/${mood}/${outfit}`;
	if (!faces.has(key))
		faces.set(key, still(outfit ? dress(id, outfit) : RIGS[id], ...(MOODS[mood] ?? MOODS.calm), FACE[id], 1.6));
	return `<i class="face">${uniq(faces.get(key))}</i>`;
}
/** Head to toe, to show an outfit. */
export const figure = (id: HeroId, outfit: number) => {
	const key = `${id}/figure/${outfit}`;
	if (!faces.has(key)) faces.set(key, still(dress(id, outfit), "idle", 0, "20 0 360 370", 1.4));
	return `<i class="figure">${uniq(faces.get(key))}</i>`;
};
