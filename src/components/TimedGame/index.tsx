"use client";

import { useRef, useState } from "react";
import type { Difficulty } from "@/game/settings";
import { createTimedGame, getInitialTimedView } from "@/game/timed";
import useGame from "@/hooks/useGame";
import Button from "../Button";
import GameFrame from "../GameFrame";
import OutlinedText from "../OutlinedText";
import PausedSheet from "../PausedSheet";
import SaveScore from "../SaveScore";
import Sheet from "../Sheet";
import StatBar from "../StatBar";
import styles from "./index.module.scss";

const FINAL_SECONDS = 10;

type Props = { difficulty: Difficulty };

export default function TimedGame({ difficulty }: Props) {
	const [round, setRound] = useState(0);
	return (
		<Round
			key={round}
			difficulty={difficulty}
			onRestart={() => setRound(round + 1)}
		/>
	);
}

function Round({ difficulty, onRestart }: Props & { onRestart: () => void }) {
	const boardRef = useRef<HTMLDivElement>(null);
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () => (boardRef.current ? createTimedGame(boardRef.current, difficulty) : undefined),
		initialView: getInitialTimedView(difficulty),
		song: "bounce",
	});
	const { seconds, remaining, score, hasWon, isOver } = view;

	return (
		<GameFrame
			color="orange"
			isPlaying={isPlaying}
			isPaused={isPaused}
			onTogglePause={isOver ? undefined : togglePause}
		>
			<div className={styles.stage}>
				<div
					ref={boardRef}
					className={styles.board}
				/>
				{isPaused && (
					<PausedSheet
						onResume={togglePause}
						onRestart={onRestart}
					/>
				)}
				{isOver && (
					<Sheet
						title={hasWon ? "You win!" : "Time's up!"}
						actions={
							<>
								{hasWon && (
									<SaveScore
										score={score}
										difficulty={difficulty}
									/>
								)}
								<Button onClick={onRestart}>Play again</Button>
							</>
						}
					>
						{hasWon ? (
							<>
								<p
									className={styles.score}
									data-testid="final-score"
								>
									<OutlinedText>{score}</OutlinedText>
								</p>
								<p className="text">
									Including {seconds} for the {seconds === 1 ? "second" : "seconds"} you had left.
								</p>
							</>
						) : (
							<p className="text">
								{remaining} {remaining === 1 ? "disk" : "disks"} to go. So close!
							</p>
						)}
					</Sheet>
				)}
			</div>
			<StatBar
				stats={[
					{
						id: "remaining-time",
						label: "Seconds left",
						icon: "clock",
						value: seconds,
						digits: String(getInitialTimedView(difficulty).seconds).length,
						isUrgent: isPlaying && seconds <= FINAL_SECONDS,
					},
					{ id: "remaining-cards", label: "Disks left", icon: "cards", value: remaining, digits: 2 },
					{ id: "score", label: "Score", icon: "star", value: score },
				]}
			/>
		</GameFrame>
	);
}
