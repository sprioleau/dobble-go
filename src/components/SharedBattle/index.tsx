"use client";

import { useEffect, useRef, useState } from "react";
import { playEffect } from "@/game/audio";
import type { Character } from "@/game/characters";
import { preferences } from "@/game/preferences";
import type { Difficulty } from "@/game/settings";
import { createSharedBattle, INITIAL_SHARED_VIEW, type SeatView, type SharedView } from "@/game/sharedBattle";
import useGame from "@/hooks/useGame";
import { useCharacter, useGuest, useIsSoundOn } from "@/hooks/usePreferences";
import { useSeating } from "@/hooks/useSeating";
import AttackBadge from "../AttackBadge";
import Backdrop from "../Backdrop";
import BackLink from "../BackLink";
import BeamBar from "../BeamBar";
import Button from "../Button";
import CharacterPicker from "../CharacterPicker";
import Face from "../Face";
import Pause from "../Icons/Pause";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

type Props = { difficulty: Difficulty; onBack: () => void };

/** The seat across the table comes first, so reading order matches the screen from top to bottom. */
const SEATS = [1, 0] as const;

/** Battle for two people at one screen: they choose their fighters, and then play from opposite ends. */
export default function SharedBattle({ difficulty, onBack }: Props) {
	const [round, setRound] = useState(0);
	const fighters = [useCharacter(), useGuest()] as const;

	if (round === 0) {
		return (
			<Setup
				fighters={fighters}
				onStart={() => setRound(1)}
				onBack={onBack}
			/>
		);
	}
	return (
		<Round
			key={round}
			difficulty={difficulty}
			fighters={fighters}
			onRestart={() => setRound(round + 1)}
			onChange={() => setRound(0)}
		/>
	);
}

type ArenaProps = { state: "setup" | "playing" | "paused" | "over"; children: React.ReactNode };

/** The whole screen, turned so its two halves always face the two players. */
function Arena({ state, children }: ArenaProps) {
	const { isFacing, turn } = useSeating();
	return (
		<main
			className={styles.frame}
			data-turn={turn}
		>
			<Backdrop
				start="blue"
				isMoving={false}
			/>
			<div
				className={styles.arena}
				data-seating={isFacing ? "facing" : "beside"}
				data-state={state}
			>
				{children}
			</div>
		</main>
	);
}

type SetupProps = { fighters: readonly [Character, Character]; onStart: () => void; onBack: () => void };

function Setup({ fighters, onStart, onBack }: SetupProps) {
	const [ready, setReady] = useState([false, false]);

	function getReady(seat: number) {
		const next = ready.map((value, index) => (index === seat ? !value : value));
		playEffect(next[seat] ? "select" : "navigate");
		setReady(next);
		if (next.every(Boolean)) onStart();
	}

	return (
		<Arena state="setup">
			{SEATS.map((seat) => (
				<Panel
					key={seat}
					seat={seat}
				>
					<h2>
						<OutlinedText>Player {seat + 1}</OutlinedText>
					</h2>
					<CharacterPicker
						character={fighters[seat]}
						isCompact
						onChange={seat === 0 ? preferences.setCharacter : preferences.setGuest}
					/>
					<Button
						aria-pressed={ready[seat]}
						color={ready[seat] ? "pink" : "red"}
						onClick={() => getReady(seat)}
					>
						{ready[seat] ? "Waiting…" : "Ready"}
					</Button>
				</Panel>
			))}
			<div className={styles.middle}>
				<BackLink onBack={onBack} />
			</div>
		</Arena>
	);
}

type RoundProps = {
	difficulty: Difficulty;
	fighters: readonly [Character, Character];
	onRestart: () => void;
	onChange: () => void;
};

function Round({ difficulty, fighters, onRestart, onChange }: RoundProps) {
	const stagesRef = useRef<HTMLElement[]>([]);
	const { isFacing, turn } = useSeating();
	const turnsRef = useRef([0, 0]);
	useEffect(() => {
		turnsRef.current = [turn, isFacing ? turn + 180 : turn];
	}, [isFacing, turn]);
	const isSoundOn = useIsSoundOn();
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () => createSharedBattle(stagesRef.current, { difficulty, getTurn: (seat) => turnsRef.current[seat] ?? 0 }),
		initialView: INITIAL_SHARED_VIEW,
		song: "arcade",
	});

	return (
		<Arena state={view.isOver ? "over" : isPaused ? "paused" : "playing"}>
			{SEATS.map((seat) => (
				<div
					key={seat}
					ref={(element) => {
						if (element) stagesRef.current[seat] = element;
					}}
					className={styles.stage}
					data-seat={seat}
				/>
			))}
			{SEATS.map((seat) => (
				<Player
					key={seat}
					seat={seat}
					view={view}
					character={fighters[seat]}
				/>
			))}
			<div
				className={styles.beam}
				data-beam
			>
				<BeamBar
					shares={view.shares}
					isMoving={isPlaying}
				/>
			</div>
			{isPlaying && (
				<div className={styles.middle}>
					<PauseButton
						view={view}
						onPause={togglePause}
					/>
				</div>
			)}

			{SEATS.map((seat) => {
				if (isPlaying && view.count > 0) {
					return (
						<div
							key={seat}
							className={styles.count}
							data-seat={seat}
						>
							<span
								key={view.count}
								className={styles.number}
							>
								<OutlinedText>{view.count}</OutlinedText>
							</span>
							<p className="text">
								Find the symbol on both disks.
								<br />
								Tap it on <b>your</b> disk first!
							</p>
						</div>
					);
				}
				if (view.isOver) {
					return (
						<Panel
							key={seat}
							seat={seat}
						>
							<Results
								seat={seat}
								view={view}
							/>
							<div className={styles.actions}>
								<Button onClick={onRestart}>Rematch</Button>
								<Button
									color="pink"
									onClick={onChange}
								>
									Fighters
								</Button>
							</div>
						</Panel>
					);
				}
				if (!isPaused) return null;
				return (
					<Panel
						key={seat}
						seat={seat}
					>
						<h2>
							<OutlinedText>Paused</OutlinedText>
						</h2>
						<Button onClick={togglePause}>Keep playing</Button>
						<div className={`text ${styles.links}`}>
							<button
								type="button"
								onClick={onRestart}
							>
								Restart
							</button>
							<button
								type="button"
								onClick={() => preferences.setSoundOn(!isSoundOn)}
							>
								{isSoundOn ? "Sound off" : "Sound on"}
							</button>
						</div>
					</Panel>
				);
			})}
			{!isPlaying && (
				<div className={styles.middle}>
					<BackLink />
				</div>
			)}
		</Arena>
	);
}

/** One player's card on their own half, the right way up for them. */
function Panel({ seat, children }: { seat: number; children: React.ReactNode }) {
	return (
		<section
			className={styles.panel}
			data-seat={seat}
			aria-label={`Player ${seat + 1}`}
		>
			<div className={styles.card}>{children}</div>
		</section>
	);
}

type PlayerProps = { seat: 0 | 1; view: SharedView; character: Character };

/** A player's face, score, and what they are building or suffering, at their end of the beam. */
function Player({ seat, view, character }: PlayerProps) {
	const { score, attacks, charge, level, value } = view.seats[seat];
	const mood = view.winner !== null ? (view.winner === seat ? "happy" : "hurt") : attacks.length > 0 ? "hurt" : "calm";
	return (
		<div
			className={styles.player}
			data-seat={seat}
		>
			<div className={styles.attacks}>
				{attacks.map(({ kind, level: strength }) => (
					<AttackBadge
						key={kind}
						kind={kind}
						level={strength}
						size={40}
					/>
				))}
			</div>
			<span
				className={styles.value}
				data-is-shown={value > 1}
			>
				<OutlinedText>+{value}</OutlinedText>
			</span>
			<div
				className={styles.pips}
				data-level={level}
			>
				{Array.from({ length: view.perAttack }, (_, index) => (
					<i
						// biome-ignore lint/suspicious/noArrayIndexKey: the rings never change places
						key={index}
						data-is-lit={index < charge}
					/>
				))}
			</div>
			<span
				className={styles.score}
				data-testid={`score-${seat}`}
			>
				<OutlinedText>{score}</OutlinedText>
			</span>
			<Face
				character={character}
				mood={mood}
				label={`Player ${seat + 1}`}
				className={styles.face}
			/>
		</div>
	);
}

/** Pauses the battle. The ring around it is the clock, which reads the same from both ends. */
function PauseButton({ view: { timeLeft, isDouble }, onPause }: { view: SharedView; onPause: () => void }) {
	return (
		<button
			type="button"
			title="Pause"
			className={styles.pause}
			data-is-urgent={isDouble}
			style={{ "--time": timeLeft } as React.CSSProperties}
			onClick={onPause}
		>
			<Pause />
		</button>
	);
}

function getTitle(isWinner: boolean, mine: number, theirs: number) {
	if (isWinner) return "You win!";
	return theirs - mine <= 3 ? "So close!" : "Next time!";
}

const STATS = [
	["Best streak", "bestStreak"],
	["Attacks", "attacksSent"],
	["Wrong taps", "wrong"],
] as const satisfies [string, keyof SeatView][];

function Results({ seat, view }: { seat: 0 | 1; view: SharedView }) {
	const [mine, theirs] = [view.seats[seat], view.seats[seat === 0 ? 1 : 0]];
	return (
		<>
			<h2>
				<OutlinedText>{getTitle(view.winner === seat, mine.score, theirs.score)}</OutlinedText>
			</h2>
			<dl className={`text ${styles.stats}`}>
				<div data-is-main>
					<dt>Points</dt>
					<dd>{mine.score}</dd>
				</div>
				{STATS.map(([label, stat]) => (
					<div key={stat}>
						<dt>{label}</dt>
						<dd>{mine[stat]}</dd>
					</div>
				))}
			</dl>
		</>
	);
}
