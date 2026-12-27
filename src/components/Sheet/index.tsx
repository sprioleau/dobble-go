import Link from "next/link";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

type Props = { title: string; children: React.ReactNode; onLeave?: () => void };

/** The card shown over the table while paused and when a game ends. */
export default function Sheet({ title, children, onLeave }: Props) {
	return (
		<div className={styles.sheet}>
			<div className={styles.card}>
				<h2>
					<OutlinedText>{title}</OutlinedText>
				</h2>
				{children}
				<Link
					href="/"
					onClick={onLeave}
					className={`text ${styles.link}`}
				>
					Main menu
				</Link>
			</div>
		</div>
	);
}
