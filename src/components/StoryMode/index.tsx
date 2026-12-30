"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { warmStory } from "@/story/maps";
import styles from "./index.module.scss";

// It is large and only runs in a browser. It is asked for right away, before the page comes to life
if (typeof window !== "undefined") warmStory().catch(() => {});

export default function StoryMode() {
	const ref = useRef<HTMLDivElement>(null);
	const router = useRouter();
	const goHome = useEffectEvent(() => router.push("/"));

	useEffect(() => {
		const element = ref.current;
		let isGone = false;
		let stop: (() => void) | undefined;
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
			>
				{/* Out of sight for the first 300 ms, and gone as soon as the map is drawn */}
				<p className={styles.loading}>Loading the map</p>
			</div>
		</main>
	);
}
