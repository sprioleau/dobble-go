import { useSyncExternalStore } from "react";
import { DEFAULT_DIFFICULTY, preferences, subscribeToPreferences } from "@/game/preferences";
import type { Difficulty } from "@/game/settings";

export const useDifficulty = () =>
	useSyncExternalStore(subscribeToPreferences, preferences.getDifficulty, () => DEFAULT_DIFFICULTY);
export const useIsSoundOn = () =>
	useSyncExternalStore(
		subscribeToPreferences,
		() => preferences.isSoundOn(),
		() => true,
	);
export const useIsRotationOn = () =>
	useSyncExternalStore(
		subscribeToPreferences,
		() => preferences.isRotationOn(),
		() => true,
	);
export const useBest = (difficulty: Difficulty) =>
	useSyncExternalStore(
		subscribeToPreferences,
		() => preferences.getBest(difficulty),
		() => 0,
	);
