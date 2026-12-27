"use client";

import Link from "next/link";
import { playEffect } from "@/game/audio";
import type { Mode } from "@/game/settings";
import { useDifficulty } from "@/hooks/usePreferences";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

const MODE_DETAILS: { mode: Mode; name: string; text: string }[] = [
	{ mode: "timed", name: "Timed", text: "Clear the deck before the clock runs out" },
	{ mode: "battle", name: "Battle", text: "Match fast to wreck your rival's disks" },
	{ mode: "unlimited", name: "Unlimited", text: "Keep going while it gets stranger" },
];

/** One tap on a disk starts that mode at the chosen difficulty. */
export default function ModeMenu() {
	const difficulty = useDifficulty();

	return (
		<nav
			className={styles.modes}
			aria-label="Play"
		>
			{MODE_DETAILS.map(({ mode, name, text }) => (
				<Link
					key={mode}
					href={`/play/${mode}/${difficulty}`}
					className={styles.mode}
					onClick={() => playEffect(mode === "battle" ? "select" : "start")}
				>
					<span className={styles.disk}>
						{/* biome-ignore lint/performance/noImgElement: a small SVG that is already optimized */}
						<img
							src={`/images/disks/${mode}.svg`}
							alt=""
							width={250}
							height={250}
						/>
					</span>
					<span className={styles.name}>
						<OutlinedText>{name}</OutlinedText>
					</span>
					<span className={`text ${styles.text}`}>{text}</span>
				</Link>
			))}
		</nav>
	);
}
