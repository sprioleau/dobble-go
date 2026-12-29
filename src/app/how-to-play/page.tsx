import type { Metadata } from "next";
import AttackList from "@/components/AttackList";
import { ButtonLink } from "@/components/Button";
import OutlinedText from "@/components/OutlinedText";
import PageHeader from "@/components/PageHeader";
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
		text: "Two to four players, solo or in teams. Three fast matches launch an attack, and longer combos launch stronger ones. Matches you make while under attack are worth extra. Teammates share points and combos, and an attack they build together hits every rival. Push your beam all the way across, or lead when the clock runs out. About to lose? Matches in your last stand count double.",
	},
	{
		name: "Battle on the same screen",
		text: "Put a phone or tablet between two people. You each have a disk facing you. Find the symbol that's on both, and tap it on your own disk before your rival does. A wrong tap costs a point and freezes your disk. Three matches launch an attack, and the further behind you are, the more your next match is worth. At a computer you sit side by side, and every symbol has a key.",
	},
	{
		name: "Team up on the same screen",
		text: "Two people play together against the computer, or against friends online. The same symbol is on both your disks. When one of you finds it, it lights up so your teammate knows what to look for. You each score, and new disks come once you both have it. In a waiting room, tap “Player on this screen” to sit down together, and tap a player to switch their team.",
	},
];

export default function HowToPlayPage() {
	return (
		<main
			className={styles.main}
			data-background="pink"
		>
			<PageHeader />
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
				<p className="text">
					While you&apos;re under attack, your disks have a ring in the attack&apos;s color. Several attacks share the
					ring.
				</p>
				<AttackList />
			</section>
			<ButtonLink href="/">Play</ButtonLink>
		</main>
	);
}
