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
	const [isPicking, setIsPicking] = useState(false);
	const [hasCopied, setHasCopied] = useState(false);
	const [error, setError] = useState("");
	const player = players[me];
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

	if (isPicking && player) {
		return (
			<Sheet
				title="Your fighter"
				isLinkOptional
				actions={<Button onClick={() => setIsPicking(false)}>Done</Button>}
			>
				<CharacterPicker
					character={player.character}
					onChange={(character) => {
						preferences.setCharacter(character);
						run(roomClient.choose(code, { character }));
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
										disabled={value && !isTeamGame && people.length < PLAYERS_FOR_TEAMS}
										onClick={() => run(roomClient.configure(code, { isTeamGame: value }))}
									>
										{value ? "Teams" : "Solo"}
										{value && people.length < PLAYERS_FOR_TEAMS && <small>Needs {PLAYERS_FOR_TEAMS} players</small>}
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
				{people.map(({ index, name, character, team, isReady: isTheyReady, isAway }) => (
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
						<b>{index === me ? "You" : name}</b>
						<span className={styles.state}>{isAway ? "Away" : isTheyReady ? "Ready" : "Not yet"}</span>
					</li>
				))}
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

			<div className={styles.mine}>
				<button
					type="button"
					className="text"
					onClick={() => setIsPicking(true)}
				>
					Change fighter
				</button>
				{isTeamGame && (
					<button
						type="button"
						className="text"
						onClick={() => run(roomClient.choose(code, { team: player?.team === 0 ? 1 : 0 }))}
					>
						Switch team
					</button>
				)}
			</div>
		</Sheet>
	);
}
