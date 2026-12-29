"use client";

import { useEffect, useRef, useState } from "react";
import { playEffect } from "@/game/audio";
import type { Character, Mood } from "@/game/characters";
import { preferences } from "@/game/preferences";
import {
	type Difficulty,
	getComputerPlayers,
	type Rival,
	SHARED_FORMAT_KEYS,
	SHARED_FORMATS,
	type SharedFormat,
} from "@/game/settings";
import {
	createInitialSharedView,
	createSharedBattle,
	getSharedTeamScore,
	type SharedPlayer,
	type SharedView,
} from "@/game/sharedBattle";
import useGame from "@/hooks/useGame";
import { useCharacter, useGuest, useIsSoundOn, useSharedFormat } from "@/hooks/usePreferences";
import { useSeating } from "@/hooks/useSeating";
import AttackBadge from "../AttackBadge";
import BackLink from "../BackLink";
import type { Person } from "../Battle";
import BeamBar from "../BeamBar";
import Button from "../Button";
import CharacterPicker from "../CharacterPicker";
import Face from "../Face";
import GameFrame from "../GameFrame";
import Pause from "../Icons/Pause";
import OutlinedText from "../OutlinedText";
import Sheet from "../Sheet";
import SheetArea from "../SheetArea";
import styles from "./index.module.scss";

type Props = { difficulty: Difficulty; onBack: () => void };

/** The seat across the table comes first, so reading order matches the screen from top to bottom. */
const SEATS = [1, 0] as const;

/** Battle for two people at one screen: who is with whom, then their fighters, and then they play from opposite ends. */
export default function SharedBattle({ difficulty, onBack }: Props) {
	const [step, setStep] = useState<"sides" | "fighters" | "round">("sides");
	const [round, setRound] = useState(0);
	const format = useSharedFormat();
	const fighters = [useCharacter(), useGuest()] as const;
	const { teams } = SHARED_FORMATS[format];

	if (step === "sides") {
		return (
			<Sides
				difficulty={difficulty}
				fighters={fighters}
				onChoose={(next) => {
					playEffect("select");
					preferences.setSharedFormat(next);
					setStep("fighters");
				}}
				onBack={onBack}
			/>
		);
	}
	if (step === "fighters") {
		return (
			<Setup
				fighters={fighters}
				isTogether={teams[0] === teams[1]}
				onStart={() => {
					setRound(round + 1);
					setStep("round");
				}}
				onBack={() => setStep("sides")}
			/>
		);
	}
	return (
		<Round
			key={round}
			difficulty={difficulty}
			format={format}
			fighters={fighters}
			onRestart={() => setRound(round + 1)}
			onChange={() => setStep("sides")}
		/>
	);
}

type SidesProps = {
	difficulty: Difficulty;
	fighters: readonly [Character, Character];
	onChoose: (format: SharedFormat) => void;
	onBack: () => void;
};

/** The ways two people can play, each with the faces on both sides. */
function Sides({ difficulty, fighters, onChoose, onBack }: SidesProps) {
	const computers = getComputerPlayers(difficulty, 2, [...fighters]);
	const people = [...fighters, ...computers.map(({ character }) => character)];
	return (
		<GameFrame
			color="blue"
			isPlaying={false}
			onBack={onBack}
		>
			<SheetArea>
				<Sheet
					title="Pick sides"
					isLinkOptional
				>
					<div className={styles.formats}>
						{SHARED_FORMAT_KEYS.map((key) => {
							const { name, text, teams } = SHARED_FORMATS[key];
							return (
								<button
									key={key}
									type="button"
									onClick={() => onChoose(key)}
								>
									<span className={styles.sides}>
										{[0, 1].map((side) => (
											<span
												key={side}
												data-team={side}
											>
												{teams.map((team, player) => {
													const character = people[player];
													if (team !== side || !character) return null;
													return (
														<span
															// biome-ignore lint/suspicious/noArrayIndexKey: players never change places
															key={player}
															className={styles.member}
														>
															<Face character={character} />
															<i className="text">{player < 2 ? `P${player + 1}` : "Bot"}</i>
														</span>
													);
												})}
											</span>
										))}
									</span>
									<b className="text">{name}</b>
									<small className="text">{text}</small>
								</button>
							);
						})}
					</div>
				</Sheet>
			</SheetArea>
		</GameFrame>
	);
}

/** One for each team, a little stronger than its beam. */
const FLOORS = ["#3a7dff", "#ff7a45"];

type ArenaProps = {
	state: "setup" | "playing" | "paused" | "over";
	isTogether: boolean;
	/** The team at each seat, for the color of its half. */
	teams?: readonly number[];
	children: React.ReactNode;
};

/** The whole screen, turned so its two halves always face the two players. */
export function Arena({ state, isTogether, teams = isTogether ? [0, 0] : [0, 1], children }: ArenaProps) {
	const { isFacing, turn } = useSeating();
	return (
		<main
			className={styles.frame}
			data-turn={turn}
		>
			<div
				className={styles.arena}
				data-seating={isFacing ? "facing" : "beside"}
				data-sides={isTogether ? "together" : "against"}
				data-state={state}
				style={Object.fromEntries(teams.map((team, seat) => [`--half-${seat}`, FLOORS[team]]))}
			>
				<div className={styles.floor} />
				{children}
			</div>
		</main>
	);
}

type SetupProps = {
	fighters: readonly [Character, Character];
	isTogether: boolean;
	onStart: () => void;
	onBack: () => void;
};

function Setup({ fighters, isTogether, onStart, onBack }: SetupProps) {
	const [ready, setReady] = useState([false, false]);

	function getReady(seat: number) {
		const next = ready.map((value, index) => (index === seat ? !value : value));
		playEffect(next[seat] ? "select" : "navigate");
		setReady(next);
		if (next.every(Boolean)) onStart();
	}

	return (
		<Arena
			state="setup"
			isTogether={isTogether}
		>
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
	format: SharedFormat;
	fighters: readonly [Character, Character];
	onRestart: () => void;
	onChange: () => void;
};

function Round({ difficulty, format, fighters, onRestart, onChange }: RoundProps) {
	const { stagesRef, facesRef, getTurn, getFace } = useSharedPlaces();
	const { teams } = SHARED_FORMATS[format];
	const [rivals] = useState<Rival[]>(() => getComputerPlayers(difficulty, teams.length - 2, [...fighters]));
	const [initialView] = useState(() => createInitialSharedView(teams));
	const isSoundOn = useIsSoundOn();
	const { view, isPaused, isPlaying, togglePause } = useGame({
		create: () => createSharedBattle(stagesRef.current, { difficulty, teams, rivals, getFace, getTurn }),
		initialView,
		song: "arcade",
	});
	const people = [...fighters.map((character, seat) => ({ name: `Player ${seat + 1}`, character })), ...rivals];

	return (
		<SharedTable
			view={view}
			people={people}
			stagesRef={stagesRef}
			facesRef={facesRef}
			state={view.isOver ? "over" : isPaused ? "paused" : "playing"}
			middle={
				isPlaying ? (
					<ClockButton
						view={view}
						title="Pause"
						onClick={togglePause}
					/>
				) : (
					<BackLink />
				)
			}
			renderCard={(seat) => {
				if (view.isOver) {
					return (
						<>
							<SharedResults
								seat={seat}
								view={view}
							/>
							<div className={styles.actions}>
								<Button onClick={onRestart}>Rematch</Button>
								<Button
									color="pink"
									onClick={onChange}
								>
									Change
								</Button>
							</div>
						</>
					);
				}
				if (!isPaused) return null;
				return (
					<>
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
					</>
				);
			}}
		/>
	);
}

/** The ring around the button is the clock, which reads the same from both ends. */
export function ClockButton({ view, title, onClick }: { view: SharedView; title: string; onClick: () => void }) {
	return (
		<button
			type="button"
			title={title}
			className={styles.clock}
			data-is-urgent={view.isDouble}
			style={{ "--time": view.timeLeft } as React.CSSProperties}
			onClick={onClick}
		>
			{title === "Pause" ? (
				<Pause />
			) : (
				<svg
					aria-hidden="true"
					width="0.8em"
					height="0.8em"
					viewBox="0 0 48 48"
					stroke="currentColor"
					strokeWidth="9"
					strokeLinecap="round"
				>
					<path d="M10 10l28 28M38 10L10 38" />
				</svg>
			)}
		</button>
	);
}

/** Where the disks and everyone else's faces are on the screen, and how far each seat is turned. */
export function useSharedPlaces() {
	const stagesRef = useRef<HTMLElement[]>([]);
	const facesRef = useRef<HTMLElement[]>([]);
	const { isFacing, turn } = useSeating();
	const turnsRef = useRef([0, 0]);
	useEffect(() => {
		turnsRef.current = [turn, isFacing ? turn + 180 : turn];
	}, [isFacing, turn]);
	return {
		stagesRef,
		facesRef,
		getTurn: (seat: number) => turnsRef.current[seat] ?? 0,
		getFace: (player: number) => facesRef.current[player],
	};
}

type TableProps = {
	view: SharedView;
	/** Everyone in the battle, in the order of `view.players`. */
	people: Person[];
	stagesRef: React.RefObject<HTMLElement[]>;
	facesRef: React.RefObject<HTMLElement[]>;
	state: "playing" | "paused" | "over";
	/** The button between the players. */
	middle: React.ReactNode;
	/** What covers a player's half, if anything. */
	renderCard: (seat: number) => React.ReactNode;
};

/** The battle as two people at one screen see it. Teammates have it all on their side, with their rivals on the line. */
export function SharedTable({ view, people, stagesRef, facesRef, state, middle, renderCard }: TableProps) {
	const { isTogether, seats, players } = view;
	const isPlaying = state === "playing";
	const teams = seats.map((player) => players[player]?.team ?? 0);
	const others = players.flatMap((player, index) => (seats.includes(index) ? [] : [{ player, index }]));

	const renderOther = ({ player, index }: (typeof others)[number]) => {
		const person = people[index];
		if (!person) return null;
		return (
			<span
				key={index}
				ref={(element) => {
					if (element) facesRef.current[index] = element;
				}}
				className={styles.other}
				data-is-out={player.isOut}
			>
				{/* Hops with every point */}
				<span
					key={player.score}
					className={styles.hop}
				>
					<Face
						character={person.character}
						mood={getMood(player, view.winner)}
						label={person.name}
					/>
				</span>
				<Badges attacks={player.attacks} />
			</span>
		);
	};

	return (
		<Arena
			state={state}
			isTogether={isTogether}
			teams={teams}
		>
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
					character={people[seats[seat]]?.character}
				>
					{!isTogether && others.filter(({ player }) => player.team === teams[seat]).map(renderOther)}
				</Player>
			))}
			<div
				className={styles.beam}
				data-beam
				style={{ "--others": others.length } as React.CSSProperties}
			>
				<BeamBar
					shares={view.shares}
					isMoving={isPlaying}
				/>
			</div>
			{isTogether && (
				<div className={styles.rivals}>
					{others.filter(({ player }) => player.team !== teams[0]).map(renderOther)}
					<span
						className={styles.score}
						data-testid="score-rivals"
					>
						<OutlinedText>
							{getSharedTeamScore(view, others.find(({ player }) => player.team !== teams[0])?.player.team ?? 1)}
						</OutlinedText>
					</span>
				</div>
			)}
			<div className={styles.middle}>{middle}</div>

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
								{isTogether ? (
									<>
										You <b>both</b> tap it. Help each other!
									</>
								) : (
									<>
										Tap it on <b>your</b> disk first!
									</>
								)}
							</p>
						</div>
					);
				}
				const card = renderCard(seat);
				if (!card) return null;
				return (
					<Panel
						key={seat}
						seat={seat}
					>
						{card}
					</Panel>
				);
			})}
		</Arena>
	);
}

const getMood = ({ team, attacks, isOut }: SharedPlayer, winner: number | null): Mood => {
	if (winner !== null) return team === winner ? "happy" : "hurt";
	return isOut || attacks.length > 0 ? "hurt" : "calm";
};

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

function Badges({ attacks }: Pick<SharedPlayer, "attacks">) {
	return (
		<span className={styles.attacks}>
			{attacks.map(({ kind, level }) => (
				<AttackBadge
					key={kind}
					kind={kind}
					level={level}
					size={40}
				/>
			))}
		</span>
	);
}

type PlayerProps = { seat: 0 | 1; view: SharedView; character?: Character; children?: React.ReactNode };

/** A player's face, their team's score, and what they are building or suffering. A teammate elsewhere is the child. */
function Player({ seat, view, character, children }: PlayerProps) {
	const player = view.players[view.seats[seat]];
	if (!player || !character) return null;
	const { attacks, charge, level, value, perAttack, team } = player;
	return (
		<div
			className={styles.player}
			data-seat={seat}
		>
			<Badges attacks={attacks} />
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
				{Array.from({ length: perAttack }, (_, index) => (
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
				<OutlinedText>{getSharedTeamScore(view, team)}</OutlinedText>
			</span>
			<span className={styles.faces}>
				{children}
				<Face
					character={character}
					mood={getMood(player, view.winner)}
					label={`Player ${seat + 1}`}
					className={styles.face}
				/>
			</span>
		</div>
	);
}

const STATS = [
	["Best streak", "bestStreak"],
	["Attacks", "attacksSent"],
	["Wrong taps", "wrong"],
] as const satisfies [string, keyof SharedPlayer][];

function getTitle(isWinner: boolean, isTeam: boolean, behind: number) {
	if (isWinner) return isTeam ? "Your team wins!" : "You win!";
	return behind <= 3 ? "So close!" : "Next time!";
}

export function SharedResults({ seat, view }: { seat: number; view: SharedView }) {
	const { players, seats, winner } = view;
	const player = players[seats[seat] ?? 0];
	if (!player) return null;
	const isTeam = players.some((other) => other !== player && other.team === player.team);
	const mine = getSharedTeamScore(view, player.team);
	const best = Math.max(
		...players.filter(({ team }) => team !== player.team).map(({ team }) => getSharedTeamScore(view, team)),
	);
	return (
		<>
			<h2>
				<OutlinedText>{getTitle(winner === player.team, isTeam, best - mine)}</OutlinedText>
			</h2>
			{isTeam && (
				<p className="text">
					<b>
						{mine} to {best}
					</b>
				</p>
			)}
			<dl className={`text ${styles.stats}`}>
				<div data-is-main>
					<dt>{isTeam ? "Your points" : "Points"}</dt>
					<dd>{player.score}</dd>
				</div>
				{STATS.map(([label, stat]) => (
					<div key={stat}>
						<dt>{label}</dt>
						<dd>{player[stat]}</dd>
					</div>
				))}
			</dl>
		</>
	);
}
