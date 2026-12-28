import Image from "next/image";
import { ATTACKS, CLEAR_OUT } from "@/game/attacks";
import { type BattleView, getViewTeamScore, type PlayerView, type ShownAttack } from "@/game/battle";
import { SIDE_COLORS } from "@/game/beam";
import type { Character, Mood } from "@/game/characters";
import AttackBadge from "../AttackBadge";
import BeamBar from "../BeamBar";
import Face from "../Face";
import OutlinedText from "../OutlinedText";
import Sheet from "../Sheet";
import styles from "./index.module.scss";

export type Person = { name: string; character: Character };

type Props = {
	view: BattleView;
	/** Everyone in the battle, in the order of `view.players`. */
	people: Person[];
	/** Filled in with the element each player's disks go in. */
	stagesRef: React.RefObject<HTMLElement[]>;
	isPlaying: boolean;
	/** The paused or results sheet. */
	children?: React.ReactNode;
};

const getMood = ({ team, attacks, isOut }: PlayerView, winner: number | null): Mood => {
	if (winner !== null) return team === winner ? "happy" : "hurt";
	return isOut || attacks.length > 0 ? "hurt" : "calm";
};

/** Why the next match is worth what it is. */
function getValueReason({ me, players, value, isLastStand, isDouble }: BattleView) {
	if (players[me]?.attacks.length) return "fight back";
	if (isLastStand) return "last stand";
	if (isDouble) return "double";
	return value > 1 ? "outnumbered" : "next match";
}

export default function Battle({ view, people, stagesRef, isPlaying, children }: Props) {
	const { me, players, shares, count, seconds, isDouble, value } = view;
	const myTeam = players[me]?.team ?? 0;
	const others = players
		.map((player, index) => ({ player, index }))
		.filter(({ index }) => index !== me)
		// Teammates come first
		.sort((a, b) => Number(b.player.team === myTeam) - Number(a.player.team === myTeam));
	const setStage = (index: number) => (element: HTMLElement | null) => {
		if (element) stagesRef.current[index] = element;
	};
	const teams = [...new Set(players.map(({ team }) => team))];
	const leader = shares.reduce((best, each) => (each.share > best.share ? each : best), {
		color: myTeam,
		share: 0,
	}).color;
	const rivalTeam = teams.length === 2 ? teams.find((team) => team !== myTeam) : undefined;

	return (
		<div
			className={styles.battle}
			data-state={view.isOver ? "over" : isPlaying ? "playing" : "paused"}
			data-others={others.length}
			data-is-last-stand={isPlaying && view.isLastStand}
			style={{ "--rival": SIDE_COLORS[leader]?.light } as React.CSSProperties}
		>
			<div className={styles.rope}>
				<TeamScore
					view={view}
					people={people}
					team={myTeam}
				/>
				<BeamBar
					shares={shares}
					isMoving={isPlaying}
				/>
				{rivalTeam !== undefined && (
					<TeamScore
						view={view}
						people={people}
						team={rivalTeam}
						isRival
					/>
				)}
			</div>

			<div
				className={styles.strip}
				aria-live="polite"
			>
				{isPlaying && (
					<Message
						view={view}
						people={people}
					/>
				)}
			</div>

			<div className={styles.stage}>
				<div
					ref={setStage(me)}
					className={styles.board}
				/>
				{isPlaying && count > 0 && (
					<div
						key={count}
						className={styles.count}
					>
						<OutlinedText>{count}</OutlinedText>
					</div>
				)}
				{children}
			</div>

			<aside className={styles.others}>
				{others.map(({ player, index }) => (
					<div
						key={index}
						className={styles.seat}
						data-room
						data-is-out={player.isOut}
					>
						<div
							className={styles.panel}
							data-team={player.team}
							data-is-charging={player.combo > 1 && player.team !== myTeam}
						>
							<h2 className="text">
								{people[index] && (
									<Face
										character={people[index].character}
										mood={getMood(player, view.winner)}
										className={styles.face}
									/>
								)}
								<span className={styles.name}>{people[index]?.name}</span>
								{others.length > 1 && <b className={styles.score}>{player.score}</b>}
								<span className={styles.suffering}>
									{player.attacks.map(({ kind, level }) => (
										<AttackBadge
											key={kind}
											kind={kind}
											level={level}
										/>
									))}
								</span>
							</h2>
							<div
								ref={setStage(index)}
								className={styles.mini}
							/>
							{player.combo > 1 && player.team !== myTeam && (
								<span
									key={player.combo}
									className={styles.charge}
								>
									<OutlinedText>x{player.combo}</OutlinedText>
								</span>
							)}
						</div>
					</div>
				))}
			</aside>

			<footer className={styles.dock}>
				<div
					className={styles.clock}
					data-is-urgent={isDouble && isPlaying}
				>
					<Image
						src="/images/clock.svg"
						alt="Seconds left"
						width={40}
						height={40}
						loading="eager"
					/>
					<span data-testid="remaining-time">
						<OutlinedText>{seconds}</OutlinedText>
					</span>
				</div>
				<ComboMeter combo={view.combo} />
				<div
					className={styles.value}
					data-is-bonus={value > 1}
				>
					<OutlinedText>+{value}</OutlinedText>
					<small className="text">{getValueReason(view)}</small>
				</div>
			</footer>
		</div>
	);
}

type TeamScoreProps = { view: BattleView; people: Person[]; team: number; isRival?: boolean };
function TeamScore({ view, people, team, isRival = false }: TeamScoreProps) {
	return (
		<div
			className={styles.player}
			data-is-rival={isRival}
		>
			<span className={styles.faces}>
				{view.players.map((player, index) => {
					const person = people[index];
					if (player.team !== team || !person) return null;
					return (
						<Face
							// biome-ignore lint/suspicious/noArrayIndexKey: players never change places during a battle
							key={index}
							character={person.character}
							mood={getMood(player, view.winner)}
							label={index === view.me ? "You" : person.name}
						/>
					);
				})}
			</span>
			<span data-testid={isRival ? "rival-score" : "score"}>
				<OutlinedText>{getViewTeamScore(view, team)}</OutlinedText>
			</span>
		</div>
	);
}

/** Lit rings count towards the next attack, and drain until the combo runs out. */
function ComboMeter({ combo: { count, perAttack, lastAt, ms } }: { combo: BattleView["combo"] }) {
	const lit = count % perAttack;
	const level = Math.min(3, Math.floor(count / perAttack) + 1);
	return (
		<div
			className={styles.quick}
			data-level={count > 0 ? level : 1}
		>
			<div className={styles.pips}>
				{Array.from({ length: perAttack }, (_, index) => (
					<div
						key={index < lit ? `${lastAt}-${index}` : `empty-${index}`}
						className={styles.pip}
						data-is-lit={index < lit}
						style={{ animationDuration: `${ms}ms` }}
					/>
				))}
			</div>
			<small className="text">
				{count === 0 ? `Match ${perAttack} fast to attack` : `Combo ${count}: level ${level} next`}
			</small>
		</div>
	);
}

function Message({ view, people }: { view: BattleView; people: Person[] }) {
	const { incoming, players, me, sent, isSuddenDeath, isDouble, isLastStand } = view;
	const active = players[me]?.attacks ?? [];
	const isCrowded = players.length > 2;

	const [first] = incoming;
	if (first) {
		return (
			<Bubble
				key={`incoming-${first.endsAt}`}
				isBad
			>
				{isCrowded ? `${people[first.from]?.name} sent` : "Incoming"} <Names attacks={incoming.slice(0, 1)} />
			</Bubble>
		);
	}
	if (players[me]?.isCleared) {
		return (
			<Bubble key="clear">
				<AttackBadge
					kind="clear"
					size={30}
				/>
				<b>{CLEAR_OUT.name}!</b> Fewer wrong symbols
			</Bubble>
		);
	}
	const last = active.reduce<ShownAttack | undefined>(
		(latest, attack) => (latest && latest.endsAt > attack.endsAt ? latest : attack),
		undefined,
	);
	if (last) {
		return (
			<Bubble
				key={`active-${last.endsAt}`}
				isBad
			>
				<Names attacks={active} />
				{active.length === 1 && (
					<span className={styles.remaining}>
						<i style={{ animationDuration: `${last.duration}ms` }} />
					</span>
				)}
			</Bubble>
		);
	}
	const [launched] = sent;
	if (launched) {
		const isForEveryone = sent.length > 1;
		return (
			<Bubble key={`sent-${launched.endsAt}`}>
				{isForEveryone ? (
					<>
						<b>Team attack!</b> <Names attacks={sent} />
					</>
				) : (
					<>
						{launched.from === me ? "You" : people[launched.from]?.name} sent <Names attacks={sent} />
						{isCrowded && ` to ${people[launched.target]?.name}`}
					</>
				)}
			</Bubble>
		);
	}
	if (isSuddenDeath) {
		return (
			<Bubble key="sudden-death">
				<b>Sudden death:</b> next point wins
			</Bubble>
		);
	}
	if (isLastStand) {
		return (
			<Bubble
				key="last-stand"
				isBad
			>
				<b>Last stand!</b> Matches count double
			</Bubble>
		);
	}
	if (isDouble) {
		return (
			<Bubble key="double">
				<b>Double points</b> to the end
			</Bubble>
		);
	}
	return null;
}

function Bubble({ isBad = false, children }: { isBad?: boolean; children: React.ReactNode }) {
	return (
		<div
			className={`text ${styles.message}`}
			data-is-bad={isBad}
		>
			{children}
		</div>
	);
}

/** Three names only fit without their badges. */
const MOST_BADGES = 2;

function Names({ attacks }: { attacks: ShownAttack[] }) {
	return attacks.map(({ kind, level, endsAt }, index) => (
		<span
			key={`${kind}-${endsAt}`}
			className={styles.attack}
		>
			{index > 0 && "+"}
			{attacks.length <= MOST_BADGES && (
				<AttackBadge
					kind={kind}
					level={level}
					size={30}
				/>
			)}
			<b>
				{ATTACKS[kind].name}
				{level > 1 && ` ${level}`}
			</b>
		</span>
	));
}

type ResultsProps = {
	view: BattleView;
	people: Person[];
	actions: React.ReactNode;
	onLeave?: () => void;
};

const STATS = [
	["Points", "score"],
	["Best streak", "bestStreak"],
	["Attacks sent", "attacksSent"],
	["Fought back", "foughtBack"],
	["Wrong taps", "wrong"],
] as const satisfies [string, keyof PlayerView][];

const PLACES = ["first", "second", "third", "last"];

export function BattleResults({ view, people, actions, onLeave }: ResultsProps) {
	const { players, me, hasWon, winner } = view;
	const winners = players.flatMap(({ team }, index) => (team === winner ? [people[index]?.name] : []));
	const isTeam = new Set(players.map(({ team }) => team)).size < players.length;
	// The player first, then their teammates, then everyone else
	const order = players
		.map((_, index) => index)
		.sort((a, b) => {
			const rank = (index: number) => (index === me ? 2 : Number(players[index]?.team === players[me]?.team));
			return rank(b) - rank(a);
		});
	const teams = [...new Set(players.map(({ team }) => team))];
	const myTeam = players[me]?.team ?? 0;
	const myScore = getViewTeamScore(view, myTeam);
	const place = teams.filter((team) => team === winner || getViewTeamScore(view, team) > myScore).length;
	const title = hasWon
		? isTeam && winners.length > 1
			? "Your team wins!"
			: "You win!"
		: `${winners.join(" & ")} ${winners.length > 1 ? "win" : "wins"}`;

	return (
		<Sheet
			title={title}
			isLinkOptional
			actions={actions}
			onLeave={onLeave}
		>
			{!hasWon && teams.length > 2 && <p className={`text ${styles.place}`}>You came {PLACES[place]}</p>}
			<table
				className={`text ${styles.results}`}
				data-players={players.length}
			>
				<thead>
					<tr>
						<td />
						{order.map((index) => (
							<th
								key={index}
								scope="col"
								data-is-winner={players[index]?.team === winner}
							>
								{people[index] && (
									<Face
										character={people[index].character}
										mood={players[index]?.team === winner ? "happy" : "hurt"}
										label={index === me ? "You" : people[index].name}
									/>
								)}
								<span>{index === me ? "You" : people[index]?.name}</span>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{STATS.map(([label, stat]) => (
						<tr
							key={stat}
							data-is-optional={stat === "foughtBack"}
							data-is-spare={stat === "wrong"}
						>
							<th scope="row">{label}</th>
							{order.map((index) => (
								<td
									key={index}
									data-is-winner={players[index]?.team === winner}
								>
									{players[index]?.[stat]}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</Sheet>
	);
}
