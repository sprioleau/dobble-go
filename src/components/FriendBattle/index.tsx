"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createOnlineBattle, INITIAL_BATTLE_VIEW, type OnlineBattle } from "@/game/battle";
import { preferences } from "@/game/preferences";
import type { Battle as BattleState } from "@/game/rules";
import useGame from "@/hooks/useGame";
import { useDifficulty } from "@/hooks/usePreferences";
import { getErrorMessage, type Room, roomClient } from "@/lib/roomClient";
import Battle, { BattleResults } from "../Battle";
import Button from "../Button";
import DifficultyMeter from "../DifficultyMeter";
import GameFrame from "../GameFrame";
import OutlinedText from "../OutlinedText";
import Sheet from "../Sheet";
import styles from "./index.module.scss";

/** The server gives both players this long to get ready. */
const COUNTDOWN_MS = 3_000;
const CHECK_IN_MS = 5_000;
const ASK_AGAIN_MS = 1_000;
const FRIEND_FACE = 16;

const openRoom = (code: string) => window.history.replaceState(null, "", `/battle?room=${code}`);

export default function FriendBattle() {
	const code = useSearchParams().get("room")?.trim().toUpperCase() ?? "";
	// `null` means the room doesn't exist, or this player hasn't joined it
	const [found, setFound] = useState<{ code: string; room: Room | null }>();
	const room = found?.code === code ? found.room : undefined;

	useEffect(() => {
		if (!code) return;
		return roomClient.watchRoom(code, (next) => setFound({ code, room: next }));
	}, [code]);

	if (room?.battle) {
		return (
			<SyncedRound
				key={room.round}
				room={room}
				battle={room.battle}
			/>
		);
	}

	return (
		<GameFrame
			color="blue"
			isPlaying={false}
		>
			<div className={styles.lobby}>
				{room ? (
					<Waiting code={room.code} />
				) : code && room === undefined ? (
					<Sheet title="Connecting…">
						<p className="text">Looking for battle {code}.</p>
					</Sheet>
				) : (
					<Lobby
						key={code}
						code={code}
					/>
				)}
			</div>
		</GameFrame>
	);
}

/** Start a new battle, or join one. Arriving from an invite link only asks for a name. */
function Lobby({ code }: { code: string }) {
	const difficulty = useDifficulty();
	const [error, setError] = useState("");
	const [isBusy, setIsBusy] = useState(false);

	async function run(name: string, action: () => Promise<{ code: string }>) {
		preferences.setName(name);
		setError("");
		setIsBusy(true);
		try {
			openRoom((await action()).code);
		} catch (caughtError) {
			setError(getErrorMessage(caughtError));
		}
		setIsBusy(false);
	}

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const name = String(data.get("name") ?? "");
		const invite = code || String(data.get("code") ?? "").trim();
		const isJoining = code !== "" || (event.nativeEvent.submitter as HTMLButtonElement | null)?.value === "join";
		if (isJoining && !invite) {
			setError("Type the 4-letter code your friend sent you.");
			return;
		}
		void run(name, () => (isJoining ? roomClient.join(invite, name) : roomClient.create(name, difficulty)));
	}

	return (
		<Sheet
			title={code ? "Join the battle" : "Battle a friend"}
			isLinkOptional
		>
			<form
				className={styles.form}
				onSubmit={handleSubmit}
			>
				<label className={`text ${styles.field}`}>
					Your name
					<input
						name="name"
						defaultValue={preferences.getName()}
						maxLength={8}
						autoComplete="off"
						placeholder="Name"
					/>
				</label>
				{code ? (
					<Button
						type="submit"
						disabled={isBusy}
					>
						Join {code}
					</Button>
				) : (
					<>
						<div className={styles.part}>
							<DifficultyMeter className={styles.meter} />
							<Button
								type="submit"
								value="create"
								disabled={isBusy}
							>
								Get an invite
							</Button>
						</div>
						<div className={styles.part}>
							<label
								htmlFor="code"
								className="text"
							>
								<b>Got a code?</b>
							</label>
							<div className={styles.field}>
								<input
									id="code"
									name="code"
									maxLength={4}
									autoComplete="off"
									autoCapitalize="characters"
									placeholder="ABCD"
								/>
								<Button
									type="submit"
									value="join"
									color="pink"
									disabled={isBusy}
								>
									Join
								</Button>
							</div>
						</div>
					</>
				)}
				{error && (
					<p
						role="alert"
						className={`text ${styles.error}`}
					>
						{error}
					</p>
				)}
			</form>
		</Sheet>
	);
}

function Waiting({ code }: { code: string }) {
	const [hasCopied, setHasCopied] = useState(false);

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

	return (
		<Sheet
			title="Invite a friend"
			actions={<Button onClick={handleShare}>{hasCopied ? "Link copied" : "Share the link"}</Button>}
		>
			<p
				className={styles.code}
				data-testid="room-code"
			>
				<OutlinedText>{code}</OutlinedText>
			</p>
			<p className="text">Send them the link or the code. The battle starts as soon as they join.</p>
		</Sheet>
	);
}

type RoundProps = { room: Room; battle: BattleState };

/** Lines this device's clock up with the server before drawing anything that depends on it. */
function SyncedRound({ room, battle }: RoundProps) {
	const { code, round } = room;
	const [clockOffset, setClockOffset] = useState<number>();
	const isOver = battle.winner !== null;

	useEffect(() => {
		let isCurrent = true;
		let fastest = Number.POSITIVE_INFINITY;
		async function checkIn() {
			const sentAt = Date.now();
			try {
				const { now } = await roomClient.checkIn({ code, round });
				const roundTrip = Date.now() - sentAt;
				// The quickest reply gives the most accurate clock
				if (!isCurrent || roundTrip >= fastest) return;
				fastest = roundTrip;
				setClockOffset(now - (sentAt + roundTrip / 2));
			} catch {
				// Offline for a moment. The next one will get through
			}
		}
		void checkIn();
		if (isOver) return;
		const timer = setInterval(checkIn, CHECK_IN_MS);
		return () => {
			isCurrent = false;
			clearInterval(timer);
		};
	}, [code, round, isOver]);

	if (clockOffset === undefined) {
		return (
			<GameFrame
				color="blue"
				isPlaying={false}
			>
				{null}
			</GameFrame>
		);
	}
	return (
		<Round
			room={room}
			battle={battle}
			clockOffset={clockOffset}
		/>
	);
}

function Round({ room, battle, clockOffset }: RoundProps & { clockOffset: number }) {
	const { code, round, difficulty, player, players } = room;
	const boardRef = useRef<HTMLDivElement>(null);
	const rivalBoardRef = useRef<HTMLDivElement>(null);
	const onlineRef = useRef<OnlineBattle>(undefined);
	const offsetRef = useRef(clockOffset);
	const [isRematchSent, setIsRematchSent] = useState(false);
	const rival = players[player === 0 ? 1 : 0];
	const rivalInfo = { name: rival?.name ?? "Rival", face: FRIEND_FACE };
	const seat = { code, round };

	useEffect(() => {
		offsetRef.current = clockOffset;
	}, [clockOffset]);

	const { view, isPlaying } = useGame({
		create() {
			if (!boardRef.current || !rivalBoardRef.current) return undefined;
			let askedAt = 0;
			onlineRef.current = createOnlineBattle(
				{ stage: boardRef.current, rivalStage: rivalBoardRef.current },
				{
					difficulty,
					player,
					battle,
					countdownMs: COUNTDOWN_MS,
					moves: {
						getNow: () => Date.now() + offsetRef.current,
						sendMatch: (symbol, disks) => roomClient.match(seat, symbol, disks),
						sendMiss: () => roomClient.miss(seat),
						sendDeal: (disks) => roomClient.deal(seat, disks),
						askIfOver() {
							if (Date.now() - askedAt < ASK_AGAIN_MS) return;
							askedAt = Date.now();
							roomClient.checkIn(seat).catch(() => undefined);
						},
					},
				},
			);
			return onlineRef.current;
		},
		initialView: INITIAL_BATTLE_VIEW,
		song: "arcade",
		canPause: false,
	});

	useEffect(() => {
		onlineRef.current?.setBattle(battle);
	}, [battle]);
	useEffect(
		() =>
			roomClient.watchRivalDisks(code, (disks) => {
				if (disks) onlineRef.current?.showRivalDisks(disks);
			}),
		[code],
	);

	const handleLeave = () => {
		roomClient.leave(seat).catch(() => undefined);
	};
	function handleRematch() {
		setIsRematchSent(true);
		roomClient.rematch(seat).catch(() => setIsRematchSent(false));
	}

	return (
		<GameFrame
			color="blue"
			isPlaying={isPlaying}
			onLeave={handleLeave}
		>
			<Battle
				view={view}
				rival={rivalInfo}
				boardRef={boardRef}
				rivalBoardRef={rivalBoardRef}
				isPlaying={isPlaying}
			>
				{view.isOver && (
					<BattleResults
						view={view}
						rival={rivalInfo}
						onLeave={handleLeave}
						note={
							rival?.hasLeft
								? `${rivalInfo.name} left the battle.`
								: rival?.wantsRematch
									? `${rivalInfo.name} wants a rematch!`
									: undefined
						}
						actions={
							!rival?.hasLeft && (
								<Button
									onClick={handleRematch}
									disabled={isRematchSent}
								>
									{isRematchSent ? `Waiting for ${rivalInfo.name}` : "Rematch"}
								</Button>
							)
						}
					/>
				)}
			</Battle>
		</GameFrame>
	);
}
