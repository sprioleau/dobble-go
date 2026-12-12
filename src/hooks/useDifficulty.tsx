"use client";

import { useSearchParams } from "next/navigation";
import type { GAME_OPTIONS } from "@/constants/gameOptions";

export default function useDifficulty() {
	const searchParams = useSearchParams();
	const difficulty = (
		searchParams.get("difficulty") || "beginner"
	).toUpperCase() as keyof typeof GAME_OPTIONS.DIFFICULTY;

	return { difficulty };
}
