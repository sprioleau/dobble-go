/** Which maps there are, without anything that draws them. */
import { type MapName, readSave } from "./save";

/** The maps show the same levels, so progress carries over from one to the other. */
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
		: MAPS[name].load().then(async ({ default: map }) => {
				// A map with only the first six worlds would lead nowhere, so ten plain ones take its place until it is drawn
				const isWhole = (map as { config?: string }).config === "v2";
				drawings[name] = isWhole ? map : { ...(await import("./drawings/maps/maps/_ten.mjs")).default, id: name };
			});

/** Fetches the code and the map of a player who is on the way to story mode, side by side. */
export function warmStory() {
	loadMap(readSave().map)?.catch(() => {
		/* asked for again when it is shown */
	});
	return import("@/story");
}
