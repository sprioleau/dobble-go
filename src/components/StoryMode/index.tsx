"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { startStory } from "@/story";

export default function StoryMode() {
	const ref = useRef<HTMLDivElement>(null);
	const router = useRouter();
	const goHome = useEffectEvent(() => router.push("/"));

	useEffect(() => {
		if (ref.current) return startStory(ref.current, goHome);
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
