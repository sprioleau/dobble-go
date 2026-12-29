"use client";

import { useRef, useState } from "react";
import { playEffect } from "@/game/audio";
import { createComputerBattle, createInitialBattleView } from "@/game/battle";
import type { Character } from "@/game/characters";
import { preferences } from "@/game/preferences";
import { type Difficulty, FORMATS, type Format, getComputerPlayers } from "@/game/settings";
import useGame from "@/hooks/useGame";
import Battle, { BattleResults } from "../Battle";
import BattleSetup from "../BattleSetup";
import Button from "../Button";
import GameFrame from "../GameFrame";
import PausedSheet from "../PausedSheet";
import SheetArea from "../SheetArea";

type Props = { difficulty: Difficulty; onBack: () => void };
type Choices = { character: Character; format: Format };

export default function ComputerBattle({ difficulty, onBack }: Props) {
	const [round, setRound] = useState(0);
	const [choices, setChoices] = useState<Choices>();

	if (!choices) {
		return (
			<GameFrame
				color="blue"
				isPlaying={false}
				onBack={onBack}
			>
				<SheetArea>
					<BattleSetup
						onStart={() => {
							playEffect("select");
							setChoices({ character: preferences.getCharacter(), format: preferences.getFormat() });
						}}
					/>
				</SheetArea>
			</GameFrame>
		);
	}
	return (
		<Round
			key={round}
			difficulty={difficulty}
			choices={choices}
			onRestart={() => setRound(round + 1)}
			onChange={() => setChoices(undefined)}
		/>
	);
}

type RoundProps = { difficulty: Difficulty; choices: Choices; onRestart: () => void; onChange: () => void };

function Round({ difficulty, choices: { character, format }, onRestart, onChange }: RoundProps) {
	const stagesRef = useRef<HTMLElement[]>([]);
	const { teams } = FORMATS[format];
	const [rivals] = useState(() => getComputerPlayers(difficulty, teams.length - 1, [character]));
	const [initialView] = useState(() => createInitialBattleView(teams));
	const people = [{ name: "You", character }, ...rivals];
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () => createComputerBattle(stagesRef.current, { difficulty, teams, rivals }),
		initialView,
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
				people={people}
				stagesRef={stagesRef}
				isPlaying={isPlaying}
			>
				{isPaused && (
					<PausedSheet
						onResume={togglePause}
						onRestart={onRestart}
					/>
				)}
				{view.isOver && (
					<BattleResults
						view={view}
						people={people}
						actions={
							<>
								<Button onClick={onRestart}>Rematch</Button>
								<Button
									color="pink"
									onClick={onChange}
								>
									New setup
								</Button>
							</>
						}
					/>
				)}
			</Battle>
		</GameFrame>
	);
}
