import { useSyncExternalStore } from "react";
import {
	DEFAULT_CHARACTER,
	DEFAULT_DIFFICULTY,
	DEFAULT_GUEST,
	preferences,
	subscribeToPreferences,
} from "@/game/preferences";
import type { Difficulty, Format, SharedFormat } from "@/game/settings";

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
export const useCharacter = () =>
	useSyncExternalStore(subscribeToPreferences, preferences.getCharacter, () => DEFAULT_CHARACTER);
export const useGuest = () => useSyncExternalStore(subscribeToPreferences, preferences.getGuest, () => DEFAULT_GUEST);
export const useFormat = (): Format =>
	useSyncExternalStore(subscribeToPreferences, preferences.getFormat, () => "duel" as const);
export const useSharedFormat = (): SharedFormat =>
	useSyncExternalStore(subscribeToPreferences, preferences.getSharedFormat, () => "against" as const);
