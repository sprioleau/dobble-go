import { useSyncExternalStore } from "react";
import { CAST } from "@/game/cast";
import { LEVELS } from "@/story/rules";
import { isBossBeaten, readSave } from "@/story/save";

const subscribe = (onChange: () => void) => {
	addEventListener("storage", onChange);
	return () => removeEventListener("storage", onChange);
};
/** The ids, joined, so that React can compare them. */
function getUnlocked() {
	const { stars } = readSave(LEVELS.length);
	return CAST.filter(({ world }) => world === undefined || isBossBeaten(stars, world))
		.map(({ id }) => id)
		.join();
}
const getStarters = () =>
	CAST.filter(({ world }) => world === undefined)
		.map(({ id }) => id)
		.join();

/** Everybody from story mode, and whether they can be chosen on this device: from the start, or once they are beaten. */
export default function useStoryCast() {
	const unlocked = useSyncExternalStore(subscribe, getUnlocked, getStarters).split(",");
	return CAST.map((member) => ({ ...member, isLocked: !unlocked.includes(member.id) }));
}
