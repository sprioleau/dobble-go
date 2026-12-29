import { useState } from "react";
import { playEffect } from "@/game/audio";
import { preferences } from "@/game/preferences";
import { MAX_PLAYERS } from "@/game/rules";
import { DIFFICULTIES } from "@/game/settings";
import { getErrorMessage, type Room, roomClient } from "@/lib/roomClient";
import { describeRoom } from "@/lib/waiting";
import Button from "../Button";
import CharacterPicker from "../CharacterPicker";
import Face from "../Face";
import OutlinedText from "../OutlinedText";
import Sheet from "../Sheet";
import styles from "./index.module.scss";

const PLAYERS_FOR_TEAMS = 3;

type Props = { room: Room; onLeave: () => void };

/** Everyone who joined with the code, until all of them are ready. */
export default function WaitingRoom({ room, onLeave }: Props) {
	const { code, players, me, host, difficulty, isTeamGame } = room;
	/** The seat at this screen that is choosing a fighter. */
	const [picking, setPicking] = useState<number>();
	const [hasCopied, setHasCopied] = useState(false);
	const [error, setError] = useState("");
	const myScreen = players[me]?.screen;
	const partner = players.findIndex(({ screen, hasLeft }, index) => index !== me && screen === myScreen && !hasLeft);
	const hasSharedScreen = players.some(
		({ screen, hasLeft }, index) =>
			!hasLeft && players.some((other, at) => at !== index && !other.hasLeft && other.screen === screen),
	);
	const picker = players[picking === 1 ? partner : me];
	const people = players.map((each, index) => ({ ...each, index })).filter(({ hasLeft }) => !hasLeft);
	if (isTeamGame) people.sort((a, b) => a.team - b.team);
	const isHost = host === me;
	const { text, button, isReady } = describeRoom(room);

	function run(action: Promise<unknown>) {
		setError("");
		action.catch((caughtError) => setError(getErrorMessage(caughtError)));
	}

	async function handleShare() {
		const url = `${window.location.origin}/battle?room=${code}`;
		// The share sheet is best on phones. Everywhere else, copy the link
		if (navigator.share && matchMedia("(pointer: coarse)").matches) {
			await navigator.share({ title: "Dobble Go", text: "Battle me in Dobble Go!", url }).catch(() => undefined);
			return;
		}
		await navigator.clipboard.writeText(url);
		setHasCopied(true);
	}

	if (picking !== undefined && picker) {
		return (
			<Sheet
				title={picking === 1 ? "Player 2" : "Your fighter"}
				isLinkOptional
				actions={<Button onClick={() => setPicking(undefined)}>Done</Button>}
			>
				<CharacterPicker
					character={picker.character}
					onChange={(character) => {
						if (picking === 1) preferences.setGuest(character);
						else preferences.setCharacter(character);
						run(roomClient.choose(code, { character, ...(picking === 1 ? { seat: 1 } : {}) }));
					}}
				/>
			</Sheet>
		);
	}

	return (
		<Sheet
			title="Waiting room"
			isTitleOptional
			isLinkOptional
			onLeave={onLeave}
			actions={
				<>
					{isHost ? (
						<>
							<fieldset className={styles.choices}>
								<legend className="sr-only">Sides</legend>
								{[false, true].map((value) => (
									<button
										key={String(value)}
										type="button"
										className="text"
										aria-pressed={value === isTeamGame}
										disabled={value ? !isTeamGame && people.length < PLAYERS_FOR_TEAMS : hasSharedScreen}
										onClick={() => run(roomClient.configure(code, { isTeamGame: value }))}
									>
										{value ? "Teams" : "Solo"}
										{value && !isTeamGame && people.length < PLAYERS_FOR_TEAMS && (
											<small>Needs {PLAYERS_FOR_TEAMS} players</small>
										)}
									</button>
								))}
							</fieldset>
							<fieldset className={styles.choices}>
								<legend className="sr-only">Difficulty</legend>
								{DIFFICULTIES.map((value) => (
									<button
										key={value}
										type="button"
										className="text"
										aria-pressed={value === difficulty}
										onClick={() => run(roomClient.configure(code, { difficulty: value }))}
									>
										{value}
									</button>
								))}
							</fieldset>
						</>
					) : (
						<p className="text">
							<b>
								{isTeamGame ? "Teams" : "Solo"}, {difficulty}.
							</b>{" "}
							{players[host]?.name} picks the settings.
						</p>
					)}
					<p
						className={`text ${styles.status}`}
						role="status"
						data-is-ready={isReady}
					>
						{error || text}
					</p>
					{button ? (
						<Button
							onClick={() => {
								playEffect("select");
								run(roomClient.setReady(code, true));
							}}
						>
							{button}
						</Button>
					) : (
						isReady && (
							<Button
								color="pink"
								onClick={() => run(roomClient.setReady(code, false))}
							>
								Wait, not yet
							</Button>
						)
					)}
				</>
			}
		>
			<div className={styles.invite}>
				<span className="text">Code</span>
				<span
					className={styles.code}
					data-testid="room-code"
				>
					<OutlinedText>{code}</OutlinedText>
				</span>
				<button
					type="button"
					className="text"
					onClick={handleShare}
				>
					{hasCopied ? "Link copied" : "Share link"}
				</button>
			</div>

			<ul className={`text ${styles.people}`}>
				{people.map(({ index, name, character, team, screen, isReady: isTheyReady, isAway }) => {
					const canMove = isTeamGame && (isHost || screen === myScreen);
					const isPaired = people.some((other) => other.index !== index && other.screen === screen);
					const label = index === me ? "You" : name;
					return (
						<li
							key={index}
							data-team={isTeamGame ? team : undefined}
							data-is-ready={isTheyReady}
							data-is-away={isAway}
						>
							<Face
								character={character}
								mood={isTheyReady ? "happy" : "calm"}
							/>
							<b>{label}</b>
							<span className={styles.state}>{isAway ? "Away" : isTheyReady ? "Ready" : "Not yet"}</span>
							{isPaired && (
								<span
									className={styles.shared}
									title="Two players at one screen"
								>
									<SharedScreen />
									<span className="sr-only">Shares a screen</span>
								</span>
							)}
							{canMove && (
								<button
									type="button"
									aria-label={`Move ${label} to the other team`}
									onClick={() => {
										playEffect("navigate");
										run(roomClient.switchTeam(code, index, team === 0 ? 1 : 0));
									}}
								/>
							)}
						</li>
					);
				})}
				{Array.from({ length: Math.max(0, MAX_PLAYERS - people.length) }, (_, index) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: empty seats are all the same
						key={`empty-${index}`}
						className={styles.empty}
					>
						Open
					</li>
				))}
			</ul>

			{isTeamGame && <p className={`text ${styles.tip}`}>Tap a player to switch their team</p>}

			<div className={styles.mine}>
				<button
					type="button"
					className="text"
					onClick={() => setPicking(0)}
				>
					{partner >= 0 ? "Your fighter" : "Change fighter"}
				</button>
				{partner >= 0 ? (
					<>
						<button
							type="button"
							className="text"
							onClick={() => setPicking(1)}
						>
							Player 2
						</button>
						<button
							type="button"
							className="text"
							onClick={() => run(roomClient.removePartner(code))}
						>
							Remove
						</button>
					</>
				) : (
					people.length < MAX_PLAYERS && (
						<button
							type="button"
							className="text"
							onClick={() => {
								playEffect("select");
								run(roomClient.addPartner(code, "", preferences.getGuest()));
							}}
						>
							+ Player on this screen
						</button>
					)
				)}
			</div>
		</Sheet>
	);
}

function SharedScreen() {
	return (
		<svg
			viewBox="0 0 48 48"
			width="16"
			height="16"
			aria-hidden="true"
			fill="none"
			stroke="currentColor"
			strokeWidth="6"
			strokeLinejoin="round"
		>
			<rect
				x="10"
				y="4"
				width="28"
				height="40"
				rx="6"
			/>
			<path d="M10 24h28" />
		</svg>
	);
}
