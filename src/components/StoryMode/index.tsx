"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";

export default function StoryMode() {
	const ref = useRef<HTMLDivElement>(null);
	const router = useRouter();
	const goHome = useEffectEvent(() => router.push("/"));

	useEffect(() => {
		const element = ref.current;
		let isGone = false;
		let stop: (() => void) | undefined;
		// It only runs in a browser, and it is large, so it is downloaded once somebody opens it
		import("@/story").then(({ startStory }) => {
			if (element && !isGone) stop = startStory(element, goHome);
		});
		return () => {
			isGone = true;
			stop?.();
		};
	}, []);

	return (
		<main className="story-page">
			<h1 className="sr-only">Dobble Go story</h1>
			<div
				ref={ref}
				className="story"
			/>
		</main>
	);
}
