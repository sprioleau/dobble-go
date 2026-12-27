import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ComputerBattle from "@/components/ComputerBattle";
import TimedGame from "@/components/TimedGame";
import UnlimitedGame from "@/components/UnlimitedGame";
import { DIFFICULTIES, isDifficulty, isMode, MODES } from "@/game/settings";

/** Every mode and difficulty is built ahead of time, so starting a game never waits on the server. */
export const dynamicParams = false;
export const generateStaticParams = () =>
	MODES.flatMap((mode) => DIFFICULTIES.map((difficulty) => ({ mode, difficulty })));

const SCREENS = { timed: TimedGame, battle: ComputerBattle, unlimited: UnlimitedGame };

type Props = { params: Promise<{ mode: string; difficulty: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { mode } = await params;
	return { title: `${mode.charAt(0).toUpperCase()}${mode.slice(1)} - Dobble Go` };
}

export default async function PlayPage({ params }: Props) {
	const { mode, difficulty } = await params;
	if (!isMode(mode) || !isDifficulty(difficulty)) notFound();

	const Screen = SCREENS[mode];
	return <Screen difficulty={difficulty} />;
}
