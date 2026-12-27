"use client";

import { useRef, useState } from "react";
import type { Difficulty } from "@/game/settings";
import { createUnlimitedGame, getInitialUnlimitedView } from "@/game/unlimited";
import useGame from "@/hooks/useGame";
import { useBest } from "@/hooks/usePreferences";
import AttackBadge from "../AttackBadge";
import Button from "../Button";
import GameFrame from "../GameFrame";
import OutlinedText from "../OutlinedText";
import PausedSheet from "../PausedSheet";
import Sheet from "../Sheet";
import StatBar from "../StatBar";
import stageStyles from "../TimedGame/index.module.scss";
import styles from "./index.module.scss";

const LOW_CLOCK = 27;

type Props = { difficulty: Difficulty };

export default function UnlimitedGame({ difficulty }: Props) {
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
	const best = useBest(difficulty);
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () => (boardRef.current ? createUnlimitedGame(boardRef.current, difficulty) : undefined),
		initialView: getInitialUnlimitedView(difficulty),
		song: "bounce",
	});
	const { stage, note, attacks, matches, score, clock, isBest, isOver } = view;

	return (
		<GameFrame
			color="pink"
			isPlaying={isPlaying}
			isPaused={isPaused}
			onTogglePause={isOver ? undefined : togglePause}
		>
			<div className={styles.status}>
				<div
					className={styles.clock}
					role="progressbar"
					aria-label="Time left"
					aria-valuenow={clock}
				>
					<div
						className={styles.time}
						data-is-low={clock < LOW_CLOCK}
						style={{ transform: `scaleX(${clock / 100})` }}
					/>
				</div>
				<div
					className={styles.strip}
					aria-live="polite"
				>
					<p
						key={stage}
						className={`text ${styles.note}`}
					>
						{attacks.map((kind) => (
							<AttackBadge
								key={kind}
								kind={kind}
								size={28}
							/>
						))}
						<span>
							<b>Stage {stage}:</b> {note}
						</span>
					</p>
				</div>
			</div>
			<div className={stageStyles.stage}>
				<div
					ref={boardRef}
					className={stageStyles.board}
				/>
				{isPaused && (
					<PausedSheet
						onResume={togglePause}
						onRestart={onRestart}
					/>
				)}
				{isOver && (
					<Sheet
						title={isBest ? "New best!" : "Out of time"}
						actions={<Button onClick={onRestart}>Play again</Button>}
					>
						<p
							className={stageStyles.score}
							data-testid="final-score"
						>
							<OutlinedText>{score}</OutlinedText>
						</p>
						<p className="text">
							{matches} {matches === 1 ? "match" : "matches"}, reached stage {stage}.
							{!isBest && best > 0 && ` Your best is ${best}.`}
						</p>
					</Sheet>
				)}
			</div>
			<StatBar
				stats={[
					{ id: "stage", label: "Stage", value: stage },
					{ id: "matches", label: "Matches", icon: "cards", value: matches },
					{ id: "score", label: "Score", icon: "star", value: score },
				]}
			/>
		</GameFrame>
	);
}
