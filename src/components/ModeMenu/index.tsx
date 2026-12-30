"use client";

import Link from "next/link";
import { playEffect } from "@/game/audio";
import type { Mode } from "@/game/settings";
import { useDifficulty } from "@/hooks/usePreferences";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

const MODE_DETAILS: { mode: Mode; name: string; text: string }[] = [
	{ mode: "battle", name: "Battle", text: "Match fast to attack your rival" },
	{ mode: "timed", name: "Timed", text: "Beat the clock" },
	{ mode: "unlimited", name: "Unlimited", text: "It gets stranger" },
];

/** One tap on a tile starts that mode at the chosen difficulty. */
export default function ModeMenu({ children }: { children: React.ReactNode }) {
	const difficulty = useDifficulty();

	return (
		<nav
			className={styles.menu}
			aria-label="Main menu"
		>
			{MODE_DETAILS.map(({ mode, name, text }) => (
				<Link
					key={mode}
					href={`/play/${mode}/${difficulty}`}
					className={styles.tile}
					data-mode={mode}
					onClick={() => playEffect(mode === "battle" ? "select" : "start")}
				>
					<span className={styles.disk}>
						{/* biome-ignore lint/performance/noImgElement: a small SVG that is already optimized */}
						<img
							src={`/images/tiles/${mode}.svg`}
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
			{children}
		</nav>
	);
}

type RowProps = {
	href: string;
	/** Fills the width of the menu, in color. */
	isFeatured?: boolean;
	/** Starts downloading the page's code, called when a finger, a pointer or the keyboard reaches the button. */
	onWarm?: () => void;
	children: React.ReactNode;
};

/** A plain button under the tiles. */
export function MenuRow({ href, isFeatured = false, onWarm, children }: RowProps) {
	return (
		<Link
			href={href}
			prefetch={href === "/leaderboard" ? false : undefined}
			className={styles.row}
			data-featured={isFeatured}
			onPointerEnter={onWarm}
			onPointerDown={onWarm}
			onFocus={onWarm}
		>
			<span>{isFeatured ? <OutlinedText>{children}</OutlinedText> : children}</span>
		</Link>
	);
}
