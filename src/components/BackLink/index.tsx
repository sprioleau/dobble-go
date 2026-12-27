import Link from "next/link";
import styles from "./index.module.scss";

export default function BackLink({ onLeave }: { onLeave?: () => void }) {
	return (
		<Link
			href="/"
			onClick={onLeave}
			className={styles.back}
			aria-label="Main menu"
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
