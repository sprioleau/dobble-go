"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createInitialBattleView, createOnlineBattle, type OnlineBattle, type OnlineMoves } from "@/game/battle";
import { preferences } from "@/game/preferences";
import type { Battle as BattleState } from "@/game/rules";
import { createInitialSharedView, createSharedOnlineBattle, type SharedOnlineBattle } from "@/game/sharedBattle";
import useGame from "@/hooks/useGame";
import { useCharacter, useDifficulty } from "@/hooks/usePreferences";
import { getErrorMessage, type Room, roomClient } from "@/lib/roomClient";
import { describeRoom } from "@/lib/waiting";
import BackLink from "../BackLink";
import Battle, { BattleResults } from "../Battle";
import Button from "../Button";
import DifficultyMeter from "../DifficultyMeter";
import GameFrame from "../GameFrame";
import OutlinedText from "../OutlinedText";
import { ClockButton, SharedResults, SharedTable, useSharedPlaces } from "../SharedBattle";
import sharedStyles from "../SharedBattle/index.module.scss";
import Sheet from "../Sheet";
import SheetArea from "../SheetArea";
import WaitingRoom from "../WaitingRoom";
import styles from "./index.module.scss";

/** The server gives everyone this long to get ready. */
const COUNTDOWN_MS = 3_000;
const CHECK_IN_MS = 5_000;
const ASK_AGAIN_MS = 1_000;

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

	if (room) {
		return (
			<JoinedRoom
				key={room.code}
				room={room}
			/>
		);
	}
	return (
		<GameFrame
			color="blue"
			isPlaying={false}
		>
			<SheetArea>
				{code && room === undefined ? (
					<Sheet title="Connecting…">
						<p className="text">Looking for battle {code}.</p>
					</Sheet>
				) : (
					<Lobby
						key={code}
						code={code}
					/>
				)}
			</SheetArea>
		</GameFrame>
	);
}

/** Tells the server this screen is still here, and lines its clock up with the server's. */
function useServerClock(code: string) {
	const [clockOffset, setClockOffset] = useState<number>();

	useEffect(() => {
		let isCurrent = true;
		let fastest = Number.POSITIVE_INFINITY;
		async function checkIn() {
			const sentAt = Date.now();
			try {
				const { now } = await roomClient.checkIn(code);
				const roundTrip = Date.now() - sentAt;
				// The quickest reply gives the most accurate clock
				if (!isCurrent || roundTrip >= fastest) return;
				fastest = roundTrip;
				setClockOffset(now - (sentAt + roundTrip / 2));
			} catch {
				// Offline for a moment. The next one will get through
			}
		}
		// Phones pause pages in the background, so check in again as soon as the player is back
		const handleVisibility = () => {
			if (!document.hidden) void checkIn();
		};
		void checkIn();
		const timer = setInterval(checkIn, CHECK_IN_MS);
		document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			isCurrent = false;
			clearInterval(timer);
			document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, [code]);

	return clockOffset;
}

/** The waiting room, then a round, then its results, and back again. */
function JoinedRoom({ room }: { room: Room }) {
	const { code, round, battle, me } = room;
	const clockOffset = useServerClock(code);
	const [closedRound, setClosedRound] = useState(0);
	const isInRound = battle !== null && me < battle.sides.length && round !== closedRound;

	const player = room.players[me];
	const [hadLeft] = useState(player?.hasLeft);
	useEffect(() => {
		// They left earlier, and opened the link again
		if (!hadLeft) return;
		roomClient.join(code, preferences.getName(), preferences.getCharacter()).catch(() => undefined);
	}, [code, hadLeft]);

	const handleLeave = () => {
		roomClient.leave(code).catch(() => undefined);
	};

	if (battle && isInRound && battle.winner === null && battle.sides[me]?.isOut) {
		return (
			<GameFrame
				color="blue"
				isPlaying={false}
				onLeave={handleLeave}
			>
				<SheetArea>
					<Sheet
						title="Hang on!"
						isLinkOptional
						onLeave={handleLeave}
					>
						<p className="text">The battle went on while you were away. You're back in as soon as it ends.</p>
					</Sheet>
				</SheetArea>
			</GameFrame>
		);
	}
	if (battle && isInRound && clockOffset !== undefined) {
		const { screen } = battle.sides[me] ?? {};
		const partner = battle.sides.findIndex(
			(side, player) => player !== me && screen !== undefined && side.screen === screen,
		);
		if (partner >= 0) {
			return (
				<SharedRound
					key={round}
					room={room}
					partner={partner}
					battle={battle}
					clockOffset={clockOffset}
					onLeave={handleLeave}
					onClose={() => setClosedRound(round)}
				/>
			);
		}
		return (
			<Round
				key={round}
				room={room}
				battle={battle}
				clockOffset={clockOffset}
				onLeave={handleLeave}
				onClose={() => setClosedRound(round)}
			/>
		);
	}
	return (
		<GameFrame
			color="blue"
			isPlaying={false}
			onLeave={handleLeave}
		>
			{!isInRound && (
				<SheetArea>
					<WaitingRoom
						room={room}
						onLeave={handleLeave}
					/>
				</SheetArea>
			)}
		</GameFrame>
	);
}

/** Start a new battle, or join one. Arriving from an invite link only asks for a name. */
function Lobby({ code }: { code: string }) {
	const difficulty = useDifficulty();
	const character = useCharacter();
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
		void run(name, () =>
			isJoining ? roomClient.join(invite, name, character) : roomClient.create(name, character, difficulty),
		);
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
								Open a room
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

type RoundProps = {
	room: Room;
	battle: BattleState;
	clockOffset: number;
	onLeave: () => void;
	/** Goes from the results to the waiting room. */
	onClose: () => void;
};

/** Sends moves to the server for one of the seats at this screen, on the server's clock. */
function useMoves({ code, round, clockOffset }: { code: string; round: number; clockOffset: number }) {
	const offsetRef = useRef(clockOffset);
	useEffect(() => {
		offsetRef.current = clockOffset;
	}, [clockOffset]);

	return (seat = 0): OnlineMoves => {
		const place = { code, round, seat };
		let askedAt = 0;
		return {
			getNow: () => Date.now() + offsetRef.current,
			sendMatch: (symbol, disks) => roomClient.match(place, symbol, disks),
			sendMiss: () => roomClient.miss(place),
			sendDeal: (disks) => roomClient.deal(place, disks),
			askIfOver() {
				if (Date.now() - askedAt < ASK_AGAIN_MS) return;
				askedAt = Date.now();
				roomClient.checkIn(code).catch(() => undefined);
			},
		};
	};
}

function Round({ room, battle, clockOffset, onLeave, onClose }: RoundProps) {
	const { code, round, difficulty, me, players } = room;
	const stagesRef = useRef<HTMLElement[]>([]);
	const onlineRef = useRef<OnlineBattle>(undefined);
	const [initialView] = useState(() =>
		createInitialBattleView(
			battle.sides.map(({ team }) => team),
			me,
		),
	);
	const count = battle.sides.length;
	const createMoves = useMoves({ code, round, clockOffset });

	const { view, isPlaying } = useGame({
		create() {
			onlineRef.current = createOnlineBattle(stagesRef.current, {
				difficulty,
				me,
				battle,
				countdownMs: COUNTDOWN_MS,
				moves: createMoves(),
			});
			return onlineRef.current;
		},
		initialView,
		song: "arcade",
		canPause: false,
	});

	useEffect(() => {
		onlineRef.current?.setBattle(battle);
	}, [battle]);
	useEffect(() => {
		const stops = Array.from({ length: count }, (_, player) =>
			player === me
				? undefined
				: roomClient.watchDisks(code, player, (disks) => {
						if (disks) onlineRef.current?.showDisks(player, disks);
					}),
		);
		return () => {
			for (const stop of stops) stop?.();
		};
	}, [code, me, count]);

	const { text, button, isReady } = describeRoom(room, "rematch");
	function handleReady() {
		if (!isReady) roomClient.setReady(code, true).catch(() => undefined);
		onClose();
	}

	return (
		<GameFrame
			color="blue"
			isPlaying={isPlaying}
			onLeave={onLeave}
		>
			<Battle
				view={view}
				people={players}
				stagesRef={stagesRef}
				isPlaying={isPlaying}
			>
				{view.isOver && (
					<BattleResults
						view={view}
						people={players}
						onLeave={onLeave}
						actions={
							<>
								<p className={`text ${styles.note}`}>{text}</p>
								{button && <Button onClick={handleReady}>{button}</Button>}
								<Button
									color="pink"
									onClick={onClose}
								>
									See room
								</Button>
							</>
						}
					/>
				)}
			</Battle>
		</GameFrame>
	);
}

/** A round for two people at this screen. */
function SharedRound({ room, partner, battle, clockOffset, onLeave, onClose }: RoundProps & { partner: number }) {
	const { code, round, difficulty, me, players } = room;
	const router = useRouter();
	const { stagesRef, facesRef, getTurn, getFace } = useSharedPlaces();
	const onlineRef = useRef<SharedOnlineBattle>(undefined);
	const createMoves = useMoves({ code, round, clockOffset });
	const [isLeaving, setIsLeaving] = useState(false);
	const [initialView] = useState(() =>
		createInitialSharedView(
			battle.sides.map(({ team }) => team),
			[me, partner],
		),
	);
	const { view, isPlaying } = useGame({
		create() {
			onlineRef.current = createSharedOnlineBattle(stagesRef.current, {
				difficulty,
				seats: [me, partner],
				battle,
				countdownMs: COUNTDOWN_MS,
				getFace,
				getTurn,
				moves: [createMoves(0), createMoves(1)],
			});
			return onlineRef.current;
		},
		initialView,
		song: "arcade",
		canPause: false,
	});
	useEffect(() => {
		onlineRef.current?.setBattle(battle);
	}, [battle]);

	const { text, button, isReady } = describeRoom(room, "rematch");
	function handleReady() {
		if (!isReady) roomClient.setReady(code, true).catch(() => undefined);
		onClose();
	}

	return (
		<SharedTable
			view={view}
			people={players}
			stagesRef={stagesRef}
			facesRef={facesRef}
			state={view.isOver ? "over" : "playing"}
			middle={
				isPlaying ? (
					<ClockButton
						view={view}
						title="Leave"
						onClick={() => setIsLeaving(!isLeaving)}
					/>
				) : (
					<BackLink onLeave={onLeave} />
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
							<p className={`text ${styles.note}`}>{text}</p>
							<div className={sharedStyles.actions}>
								{button && <Button onClick={handleReady}>{button}</Button>}
								<Button
									color="pink"
									onClick={onClose}
								>
									Room
								</Button>
							</div>
						</>
					);
				}
				if (!isLeaving) return null;
				return (
					<>
						<h2>
							<OutlinedText>Leave?</OutlinedText>
						</h2>
						<p className="text">The battle goes on without you both.</p>
						<div className={sharedStyles.actions}>
							<Button onClick={() => setIsLeaving(false)}>Stay</Button>
							<Button
								color="pink"
								onClick={() => {
									onLeave();
									router.push("/");
								}}
							>
								Leave
							</Button>
						</div>
					</>
				);
			}}
		/>
	);
}
