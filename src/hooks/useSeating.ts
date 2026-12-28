import { useSyncExternalStore } from "react";

/**
 * How two people sit at one screen. Around a phone or tablet they face each other from its short ends, however
 * it is turned. At a computer they sit side by side.
 */
export type Seating = { isFacing: boolean; turn: 0 | 90 | -90 };

const SIDE_BY_SIDE: Seating = { isFacing: false, turn: 0 };
const FACING: Seating = { isFacing: true, turn: 0 };
const FACING_LEFT: Seating = { isFacing: true, turn: 90 };
const FACING_RIGHT: Seating = { isFacing: true, turn: -90 };

function getSeating() {
	if (matchMedia("(orientation: portrait)").matches) return FACING;
	if (!matchMedia("(pointer: coarse)").matches) return SIDE_BY_SIDE;
	// Whichever way the device was turned, everybody keeps their own end of it
	return screen.orientation?.angle === 270 ? FACING_LEFT : FACING_RIGHT;
}

function subscribe(listener: () => void) {
	addEventListener("resize", listener);
	screen.orientation?.addEventListener("change", listener);
	return () => {
		removeEventListener("resize", listener);
		screen.orientation?.removeEventListener("change", listener);
	};
}

export const useSeating = () => useSyncExternalStore(subscribe, getSeating, () => FACING);
