import type { Metadata } from "next";
import Link from "next/link";
import AttackList from "@/components/AttackList";
import { ButtonLink } from "@/components/Button";
import Logo from "@/components/Logo";
import OutlinedText from "@/components/OutlinedText";
import { POINTS_AHEAD_TO_WIN } from "@/game/rules";
import styles from "./page.module.scss";

export const metadata: Metadata = { title: "How to Play - Dobble Go" };

const MODES = [
	{
		name: "Timed",
		text: "Clear the whole deck before the clock runs out. Every second left over is a point. Win, and your score can go on the leaderboard.",
	},
	{
		name: "Unlimited",
		text: "There's no finish line. Every match winds the clock back up, and every six matches the table gets stranger: more disks, decoys that match nothing, then attacks.",
	},
	{
		name: "Battle",
		text: `Three fast matches launch an attack at your rival. Matches you make while under attack are worth extra. Get ${POINTS_AHEAD_TO_WIN} points ahead, or lead when the clock runs out.`,
	},
];

export default function HowToPlayPage() {
	return (
		<main
			className={styles.main}
			data-background="pink"
		>
			<Link href="/">
				<Logo className={styles.logo} />
			</Link>
			<section className={styles.card}>
				<h1>
					<OutlinedText>How to Play</OutlinedText>
				</h1>
				<p className="text">
					Two disks always share exactly one symbol. Find it, and tap it on either disk to get the next one. A wrong tap
					freezes your disks for a moment, and can cost you points or time.
				</p>
			</section>
			<section className={styles.card}>
				<h2>
					<OutlinedText>Modes</OutlinedText>
				</h2>
				<dl className="text">
					{MODES.map(({ name, text }) => (
						<div key={name}>
							<dt>{name}</dt>
							<dd>{text}</dd>
						</div>
					))}
				</dl>
			</section>
			<section className={styles.card}>
				<h2>
					<OutlinedText>Attacks</OutlinedText>
				</h2>
				<AttackList />
			</section>
			<ButtonLink href="/">Play</ButtonLink>
		</main>
	);
}
