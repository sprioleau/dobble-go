"use client";

import { useEffect } from "react";
import LeaderboardTable from "@/components/LeaderboardTable";
import type { Score } from "@/db/types";
import useSound from "@/hooks/useSound";

type Props = {
	leaderboardEntries: Score[];
};

export default function LeaderboardScreen({ leaderboardEntries }: Props) {
	const { play: playMenuMusic, stop: stopMenuMusic } = useSound("/sounds/menu-music.mp3");

	useEffect(() => {
		playMenuMusic();
		return () => stopMenuMusic();
	}, [playMenuMusic, stopMenuMusic]);

	return (
		<section>
			<LeaderboardTable leaderboardEntries={leaderboardEntries} />
		</section>
	);
}
