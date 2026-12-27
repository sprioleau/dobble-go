"use client";

import { useRef, useState } from "react";
import { createComputerBattle, INITIAL_BATTLE_VIEW } from "@/game/battle";
import { BATTLE, type Difficulty } from "@/game/settings";
import useGame from "@/hooks/useGame";
import Battle, { BattleResults } from "../Battle";
import Button from "../Button";
import GameFrame from "../GameFrame";
import Sheet from "../Sheet";

type Props = { difficulty: Difficulty };

export default function ComputerBattle({ difficulty }: Props) {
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
	const rivalBoardRef = useRef<HTMLDivElement>(null);
	const { rival } = BATTLE[difficulty];
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () =>
			boardRef.current && rivalBoardRef.current
				? createComputerBattle({ stage: boardRef.current, rivalStage: rivalBoardRef.current }, difficulty)
				: undefined,
		initialView: INITIAL_BATTLE_VIEW,
		song: "arcade",
	});

	return (
		<GameFrame
			color="blue"
			isPlaying={isPlaying}
			isPaused={isPaused}
			onTogglePause={view.isOver ? undefined : togglePause}
		>
			<Battle
				view={view}
				rival={rival}
				boardRef={boardRef}
				rivalBoardRef={rivalBoardRef}
				isPlaying={isPlaying}
			>
				{isPaused && (
					<Sheet title="Paused">
						<Button onClick={togglePause}>Keep playing</Button>
						<Button
							color="pink"
							onClick={onRestart}
						>
							Restart
						</Button>
					</Sheet>
				)}
				{view.isOver && (
					<BattleResults
						view={view}
						rival={rival}
					>
						<Button onClick={onRestart}>Rematch</Button>
					</BattleResults>
				)}
			</Battle>
		</GameFrame>
	);
}
