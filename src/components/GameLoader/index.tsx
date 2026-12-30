"use client";

import { useEffect } from "react";
import { handleVisibility, loadEffects, unlockAudio } from "@/game/audio";

/** Gets sounds and symbols ready on whichever page the player lands on, so a game never waits for them. */
export default function GameLoader() {
	useEffect(() => {
		// Story mode does this itself, once its map is on the screen
		if (location.pathname !== "/story") {
			void loadEffects();
			void import("@/game/symbols").then(({ loadSymbols }) => loadSymbols());
		}

		// Phones only allow sound once a finger lifts, everything else as soon as it presses
		const events = ["pointerdown", "pointerup", "click", "keydown"] as const;
		for (const event of events) addEventListener(event, unlockAudio, { capture: true, passive: true });
		document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			for (const event of events) removeEventListener(event, unlockAudio, { capture: true });
			document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, []);

	return null;
}
