"use client";

import Link from "next/link";
import styles from "./index.module.scss";

type Props = {
	onLeave?: () => void;
	/** Goes back a step on the same page instead of to the main menu. */
	onBack?: () => void;
};

export default function BackLink({ onLeave, onBack }: Props) {
	return (
		<Link
			href="/"
			onClick={(event) => {
				if (onBack) event.preventDefault();
				onBack?.();
				onLeave?.();
			}}
			className={styles.back}
			aria-label={onBack ? "Back" : "Main menu"}
		>
			<svg
				aria-hidden="true"
				width="1em"
				height="1em"
				viewBox="0 0 48 48"
				fill="none"
				stroke="currentColor"
				strokeWidth="4"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<path d="M38 24H10M22 10L8 24l14 14" />
			</svg>
		</Link>
	);
}
