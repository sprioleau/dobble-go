import Image from "next/image";
import { ATTACKS } from "@/game/attacks";
import type { BattleView, ShownAttack } from "@/game/battle";
import { POINTS_AHEAD_TO_WIN } from "@/game/rules";
import AttackBadge from "../AttackBadge";
import OutlinedText from "../OutlinedText";
import Sheet from "../Sheet";
import styles from "./index.module.scss";

const MY_FACE = 0;
export type RivalInfo = { name: string; face: number };

export function Face({ face, size = 44, alt = "" }: { face: number; size?: number; alt?: string }) {
	return (
		<Image
			src={`/images/symbols/${face + 1}.svg`}
			alt={alt}
			width={size}
			height={size}
			loading="eager"
		/>
	);
}

type Props = {
	view: BattleView;
	rival: RivalInfo;
	boardRef: React.Ref<HTMLDivElement>;
	rivalBoardRef: React.Ref<HTMLDivElement>;
	isPlaying: boolean;
	/** The paused or results sheet. */
	children?: React.ReactNode;
};

export default function Battle({ view, rival, boardRef, rivalBoardRef, isPlaying, children }: Props) {
	const { me, count, seconds, isDouble, value, quickMatches, quickMs, onRival } = view;
	const lead = (me.score - view.rival.score) / POINTS_AHEAD_TO_WIN;
	const flag = Math.min(100, Math.max(0, 50 + lead * 50));

	return (
		<div
			className={styles.battle}
			data-state={view.isOver ? "over" : isPlaying ? "playing" : "paused"}
		>
			<div className={styles.rope}>
				<div className={styles.player}>
					<Face
						face={MY_FACE}
						alt="You"
					/>
					<span data-testid="score">
						<OutlinedText>{me.score}</OutlinedText>
					</span>
				</div>
				<div className={styles.track}>
					<div
						className={styles.lead}
						style={{ transform: `scaleX(${flag / 100})` }}
					/>
					<div
						className={styles.flag}
						style={{ left: `${flag}%` }}
					>
						<Face
							face={59}
							size={46}
						/>
					</div>
				</div>
				<div className={styles.player}>
					<span data-testid="rival-score">
						<OutlinedText>{view.rival.score}</OutlinedText>
					</span>
					<Face
						face={rival.face}
						alt={rival.name}
					/>
				</div>
			</div>

			<div
				className={styles.strip}
				aria-live="polite"
			>
				{isPlaying && <Message view={view} />}
			</div>

			<div className={styles.stage}>
				<div
					ref={boardRef}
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

			<aside className={styles.rival}>
				<div className={styles.panel}>
					<h2 className="text">
						<Face
							face={rival.face}
							size={40}
						/>
						<span className={styles.name}>{rival.name}</span>
						<span className={styles.suffering}>
							{onRival.map(({ kind }) => (
								<AttackBadge
									key={kind}
									kind={kind}
								/>
							))}
						</span>
					</h2>
					<div
						ref={rivalBoardRef}
						className={styles.mini}
					/>
				</div>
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
				<div className={styles.quick}>
					<div className={styles.pips}>
						{[0, 1, 2].map((index) => {
							const time = quickMatches[index];
							return (
								<div
									key={time ?? `empty-${index}`}
									className={styles.pip}
									data-is-lit={time !== undefined}
									style={{ animationDuration: `${quickMs}ms` }}
								/>
							);
						})}
					</div>
					<small className="text">3 fast matches attack</small>
				</div>
				<div
					className={styles.value}
					data-is-bonus={value > 1}
				>
					<OutlinedText>+{value}</OutlinedText>
					<small className="text">next match</small>
				</div>
			</footer>
		</div>
	);
}

function Message({ view }: { view: BattleView }) {
	const { incoming, active, sent, isSuddenDeath, isDouble } = view;

	if (incoming.length > 0) {
		return (
			<Bubble
				key={`incoming-${incoming[0]?.endsAt}`}
				isBad
			>
				Incoming <Names attacks={incoming} />
			</Bubble>
		);
	}
	const last = active.at(-1);
	if (last) {
		return (
			<Bubble
				key={`active-${last.endsAt}`}
				isBad
			>
				<Names attacks={active} />
				<span className={styles.remaining}>
					<i style={{ animationDuration: `${last.duration}ms` }} />
				</span>
			</Bubble>
		);
	}
	if (sent.length > 0) {
		return (
			<Bubble key={`sent-${sent[0]?.endsAt}`}>
				You sent <Names attacks={sent} />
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

function Names({ attacks }: { attacks: ShownAttack[] }) {
	return attacks.map(({ kind, isMega, endsAt }) => (
		<span
			key={`${kind}-${endsAt}`}
			style={{ display: "flex", alignItems: "center", gap: 6 }}
		>
			<AttackBadge
				kind={kind}
				size={28}
			/>
			<b>
				{isMega && "Mega "}
				{ATTACKS[kind].name}
			</b>
		</span>
	));
}

type ResultsProps = {
	view: BattleView;
	rival: RivalInfo;
	note?: string;
	actions: React.ReactNode;
	onLeave?: () => void;
};

export function BattleResults({ view: { me, rival: them, hasWon }, rival, note, actions, onLeave }: ResultsProps) {
	const rows = [
		["Points", me.score, them.score],
		["Best streak", me.bestStreak, them.bestStreak],
		["Attacks sent", me.attacksSent, them.attacksSent],
		["Fought back", me.foughtBack, them.foughtBack],
		["Wrong taps", me.wrong, them.wrong],
	] as const;

	return (
		<Sheet
			title={hasWon ? "You win!" : `${rival.name} wins`}
			actions={actions}
			onLeave={onLeave}
		>
			{note && <p className="text">{note}</p>}
			<table className={`text ${styles.results}`}>
				<thead>
					<tr>
						<th scope="col">
							<Face
								face={MY_FACE}
								alt="You"
							/>
						</th>
						<td />
						<th scope="col">
							<Face
								face={rival.face}
								alt={rival.name}
							/>
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(([label, mine, theirs]) => (
						<tr key={label}>
							<td>{mine}</td>
							<th scope="row">{label}</th>
							<td>{theirs}</td>
						</tr>
					))}
				</tbody>
			</table>
		</Sheet>
	);
}
