"use client";

import { useEffect } from "react";
import { playLoop, stopLoop } from "@/game/audio";
import { useIsSoundOn } from "@/hooks/usePreferences";

const DELAY_MS = 400;

/** Music for the menus. It waits a moment, so tapping straight into a game never downloads it. */
export default function MenuMusic() {
	const isSoundOn = useIsSoundOn();

	useEffect(() => {
		if (!isSoundOn) return;
		let timer: ReturnType<typeof setTimeout>;
		function start() {
			clearTimeout(timer);
			timer = setTimeout(() => playLoop("menu"), DELAY_MS);
		}
		if (navigator.userActivation?.hasBeenActive) start();
		else addEventListener("click", start, { once: true });
		return () => {
			clearTimeout(timer);
			removeEventListener("click", start);
			stopLoop();
		};
	}, [isSoundOn]);

	return null;
}
