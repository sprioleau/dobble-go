/** Which maps there are, without anything that draws them. */
import { LEVELS } from "./rules";
import { type MapName, readSave } from "./save";

/** The maps show the same sixteen levels, so progress carries over from one to the other. */
export const MAPS: Record<MapName, { title: string; idea: string; load: () => Promise<{ default: object }> }> = {
	roadtrip: {
		title: "The Long Way Up",
		idea: "One winding road to the castle",
		load: () => import("./drawings/maps/maps/roadtrip.mjs"),
	},
	skyway: {
		title: "Skyway Islands",
		idea: "Hop from island to island",
		load: () => import("./drawings/maps/maps/skyway.mjs"),
	},
};
/** The ones that are here. */
export const drawings: Partial<Record<MapName, object>> = {};
/** Only the map in use is downloaded. Nothing to wait for when it is here. */
export const loadMap = (name: MapName) =>
	drawings[name]
		? undefined
		: MAPS[name].load().then((map) => {
				drawings[name] = map.default;
			});

/** Fetches the code and the map of a player who is on the way to story mode, side by side. */
export function warmStory() {
	loadMap(readSave(LEVELS.length).map)?.catch(() => {
		/* asked for again when it is shown */
	});
	return import("@/story");
}
