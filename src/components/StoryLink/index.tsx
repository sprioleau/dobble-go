"use client";

import { warmStory } from "@/story/maps";
import { MenuRow } from "../ModeMenu";

const warm = () => void warmStory().catch(() => {});

/** Story mode is large, so the home screen only fetches it once somebody reaches for the button. */
export default function StoryLink() {
	return (
		<MenuRow
			href="/story"
			isFeatured
			onWarm={warm}
		>
			Story Mode
		</MenuRow>
	);
}
