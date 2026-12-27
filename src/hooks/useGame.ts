import { useEffect, useEffectEvent, useRef, useState } from "react";
import { playLoop, playSong, stopLoop, stopSong } from "@/game/audio";
import { clearEffects } from "@/game/effects";
import type { Game, GameView } from "@/game/game";
import type { SongName } from "@/game/songs";
import { useIsSoundOn } from "./usePreferences";

const LONGEST_FRAME_SECONDS = 0.1;

type Options<View extends GameView> = {
	/** Called once the page is on screen. */
	create: () => Game<View> | undefined;
	initialView: View;
	song: SongName;
	/** Online battles can't be paused. */
	canPause?: boolean;
};

/** Runs a game while its screen is open, and gives React a snapshot whenever something on screen changes. */
export default function useGame<View extends GameView>({ create, initialView, song, canPause = true }: Options<View>) {
	const gameRef = useRef<Game<View>>(undefined);
	const [view, setView] = useState(initialView);
	const [isPaused, setIsPaused] = useState(false);
	const isSoundOn = useIsSoundOn();
	const isPlaying = !isPaused && !view.isOver;
	const isCounting = (view.count ?? 0) > 0;
	const tempo = view.tempo ?? 1;

	const createGame = useEffectEvent(create);
	useEffect(() => {
		gameRef.current = createGame();
		return () => {
			gameRef.current?.destroy();
			clearEffects();
		};
	}, []);

	useEffect(() => {
		const game = gameRef.current;
		if (!game) return;
		game.setStopped(!isPlaying);
		if (!isPlaying) return;

		let shown = "";
		let last = performance.now();
		let frame = requestAnimationFrame(function run(now) {
			game.tick(Math.min(LONGEST_FRAME_SECONDS, Math.max(0, now - last) / 1000));
			last = now;
			const next = game.getView();
			const key = JSON.stringify(next);
			if (key !== shown) setView(next);
			shown = key;
			frame = requestAnimationFrame(run);
		});
		return () => cancelAnimationFrame(frame);
	}, [isPlaying]);

	useEffect(() => {
		if (!isSoundOn || !isPlaying || isCounting) {
			stopSong();
			return;
		}
		playSong(song, tempo);
	}, [song, tempo, isSoundOn, isPlaying, isCounting]);
	useEffect(() => stopSong, []);

	useEffect(() => {
		if (!view.isOver || !isSoundOn) return;
		playLoop("ended");
		return stopLoop;
	}, [view.isOver, isSoundOn]);

	useEffect(() => {
		if (!canPause || view.isOver) return;
		function handleKeyDown({ key, repeat }: KeyboardEvent) {
			if (!repeat && (key === "Escape" || key.toLowerCase() === "p")) setIsPaused((value) => !value);
		}
		function handleVisibility() {
			if (document.hidden) setIsPaused(true);
		}
		addEventListener("keydown", handleKeyDown);
		document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			removeEventListener("keydown", handleKeyDown);
			document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, [canPause, view.isOver]);

	return { view, isPaused, isPlaying, togglePause: () => setIsPaused((value) => !value) };
}
