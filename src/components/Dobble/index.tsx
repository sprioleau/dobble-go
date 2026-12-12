// biome-ignore-all lint/correctness/useExhaustiveDependencies: game effects intentionally run only when the game mode or card count changes
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Card from "@/components/Card";
import GameActionButtons from "@/components/GameActionButtons";
import GameEndedScreen from "@/components/GameEndedScreen";
import GameInfoBar from "@/components/GameInfoBar";
import Logo from "@/components/Logo";
import OutlinedText from "@/components/OutlinedText";
import { GAME_OPTIONS } from "@/constants/gameOptions";
import useGameTimer from "@/hooks/useGameTimer";
import useSound from "@/hooks/useSound";
import useSymbolPreloader from "@/hooks/useSymbolPreloader";
import generateDobble from "@/utils/generateDobble";
import getDuplicateItems from "@/utils/getDuplicateItems";
import styles from "./index.module.scss";

type GameMode = "PLAYING" | "PAUSED" | "ENDED";

type Props = {
	dobble: ReturnType<typeof generateDobble>;
	difficulty: keyof typeof GAME_OPTIONS.DIFFICULTY;
};

export default function Dobble({ dobble: { deck: initialDeck, symbolsPerCard }, difficulty }: Props) {
	const [deck, setDeck] = useState<ReturnType<typeof generateDobble>["deck"]>(initialDeck);
	useSymbolPreloader(deck);
	const [card1Index, setCard1Index] = useState(0);
	const [card2Index, setCard2Index] = useState(1);
	const [userPrefersSoundOn, setUserPrefersSoundOn] = useState(true);
	const [score, setScore] = useState(0);
	const [shouldRotateCards, setShouldRotateCards] = useState(true);
	const [gameMode, setGameMode] = useState<GameMode>("PLAYING");

	// Sounds
	const {
		play: playGameMusic,
		stop: stopGameMusic,
		isPlaying: isGameMusicPlaying,
	} = useSound("/sounds/game-music.mp3", {
		initialVolume: 0.5,
		loop: true,
		autoplay: userPrefersSoundOn,
	});
	const {
		play: playGameEndedMusic,
		stop: stopGameEndedMusic,
		isPlaying: isGameEndedMusicPlaying,
	} = useSound("/sounds/game-ended.mp3", {
		initialVolume: 0.5,
		loop: true,
		autoplay: false,
	});
	const { play: playCorrectSound } = useSound("/sounds/correct.mp3");
	const { play: playIncorrectSound } = useSound("/sounds/incorrect.mp3");

	// Game Timer
	const {
		totalSeconds,
		isRunning: isTimerRunning,
		isInFinalSeconds,
		start: startTimer,
		pause: pauseTimer,
		restart: restartTimer,
	} = useGameTimer({
		secondsToExpire: GAME_OPTIONS.DIFFICULTY[difficulty].DURATION_SECONDS,
		onExpire: handleEndGame,
	});

	// Game Mode Listener
	useEffect(() => {
		if (gameMode === "PLAYING") {
			// TODO: Track when player selects mute music button and use their preference
			if (!isGameMusicPlaying && userPrefersSoundOn) playGameMusic();
			if (isGameEndedMusicPlaying) stopGameEndedMusic();
			if (!isTimerRunning) startTimer();
		}

		if (gameMode === "PAUSED") {
			if (isGameMusicPlaying) stopGameMusic();
			if (!isGameMusicPlaying && userPrefersSoundOn) playGameMusic();
			if (isTimerRunning) pauseTimer();
		}

		if (gameMode === "ENDED") {
			if (isGameMusicPlaying) stopGameMusic();
			if (!isGameEndedMusicPlaying && userPrefersSoundOn) playGameEndedMusic();
			if (isTimerRunning) pauseTimer();
		}

		return () => {
			stopGameMusic();
			stopGameEndedMusic();
		};
	}, [gameMode]);

	const displayedCardIndeces = [card1Index, card2Index];
	const remainingCards = Object.keys(deck).length - displayedCardIndeces.length;
	const isSoundOn = isGameMusicPlaying || isGameEndedMusicPlaying;

	useEffect(() => {
		if (remainingCards === 0) {
			setGameMode("ENDED");
			handleEndGame();
		}
	}, [remainingCards]);

	function handleClick({
		selectedCardIndex,
		selectedImageIndex,
	}: {
		selectedCardIndex: number;
		selectedImageIndex: number;
	}) {
		if (gameMode === "ENDED") return;

		const [correctImageIndex] = getDuplicateItems([...deck[card1Index], ...deck[card2Index]]);

		if (selectedImageIndex !== correctImageIndex) {
			if (userPrefersSoundOn) playIncorrectSound();

			if (GAME_OPTIONS.DIFFICULTY[difficulty].PENALIZE_INCORRECT) {
				setScore((s) => Math.max(0, s - 1));
			}

			return;
		}

		// If past this point, the user has found a match
		setScore((s) => s + 1);
		if (userPrefersSoundOn) playCorrectSound();

		// Once match is found, discard the card that was clicked and deal the next one in its place.
		// Build a new deck object instead of mutating state, so React always sees the change.
		const nextDeck = { ...deck };
		delete nextDeck[selectedCardIndex];

		const nextAvailableCardIndex = Object.keys(nextDeck)
			.map(Number)
			.find((cardIndex) => cardIndex !== card1Index && cardIndex !== card2Index);

		setDeck(nextDeck);
		if (nextAvailableCardIndex === undefined) return;

		if (selectedCardIndex === card1Index) {
			setCard1Index(nextAvailableCardIndex);
		} else if (selectedCardIndex === card2Index) {
			setCard2Index(nextAvailableCardIndex);
		}
	}

	function handleEndGame() {
		setGameMode("ENDED");
	}

	function handleRestartGame() {
		restartTimer();
		setDeck(generateDobble({ symbolsPerCard }).deck);
		setCard1Index(0);
		setCard2Index(1);
		setGameMode("PLAYING");
		stopGameEndedMusic();
		if (userPrefersSoundOn) playGameMusic();
		setScore(0);
	}

	function handleTogglePlayPause() {
		setGameMode((previousGameMode) => (previousGameMode === "PLAYING" ? "PAUSED" : "PLAYING"));
	}

	function handleToggleSoundOnOff() {
		if (isSoundOn) {
			// Mute all music
			stopGameMusic();
			stopGameEndedMusic();
			setUserPrefersSoundOn(false);
			return;
		} else {
			// Unmute all music
			setUserPrefersSoundOn(true);

			if (!isGameMusicPlaying && gameMode === "PLAYING") {
				playGameMusic();
				return;
			}

			if (!isGameEndedMusicPlaying && gameMode === "ENDED") {
				playGameEndedMusic();
				return;
			}
		}
	}

	function handleToggleShouldRotateCards() {
		setShouldRotateCards((previousShouldRotateCards) => !previousShouldRotateCards);
	}

	return (
		<div className={styles.dobble}>
			<header className={styles.header}>
				<Link
					href="/"
					className={styles["back-to-menu-link"]}
				>
					<Logo
						width={350}
						className={styles.logo}
					/>
				</Link>
			</header>
			{gameMode === "PLAYING" && (
				<ul className={styles.cards}>
					{displayedCardIndeces.map((cardIndex) => (
						<li key={cardIndex}>
							<Card
								cardIndex={cardIndex}
								card={deck[cardIndex]}
								onSelectSymbol={handleClick}
								shouldRotate={shouldRotateCards}
							/>
						</li>
					))}
				</ul>
			)}
			{gameMode === "PAUSED" && <OutlinedText>Paused</OutlinedText>}
			{gameMode === "ENDED" && (
				<GameEndedScreen
					hasWon={totalSeconds > 0}
					score={score + totalSeconds}
					difficulty={difficulty}
					restart={handleRestartGame}
				/>
			)}
			<aside className={styles["game-action-buttons"]}>
				<GameActionButtons
					isPaused={!isTimerRunning}
					isSoundOn={isSoundOn}
					isCardRotationOn={shouldRotateCards}
					onTogglePlayPause={handleTogglePlayPause}
					onToggleSoundOnOff={handleToggleSoundOnOff}
					onToggleCardRotationOnOff={handleToggleShouldRotateCards}
				/>
			</aside>
			<footer className={styles["game-info-bar"]}>
				<GameInfoBar
					remainingTime={{
						totalSeconds,
						isRunning: isTimerRunning,
						isInFinalSeconds,
					}}
					remainingCards={remainingCards}
					score={score}
				/>
			</footer>
		</div>
	);
}
