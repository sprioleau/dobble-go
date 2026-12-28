import Link from "next/link";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

/** Titles with more letters than this don't fit on one line of a phone at full size. */
const LONG_TITLE = 16;

type Props = {
	title: string;
	children?: React.ReactNode;
	/** Buttons. They sit below the rest, or beside it on a phone held sideways. */
	actions?: React.ReactNode;
	onLeave?: () => void;
	/** Leaves "Main menu" out on short screens, where the header's back arrow has to do. */
	isLinkOptional?: boolean;
	/** Leaves the title to screen readers on short screens. */
	isTitleOptional?: boolean;
};

/** The card shown over the table while paused and when a game ends. */
export default function Sheet({
	title,
	children,
	actions,
	onLeave,
	isLinkOptional = false,
	isTitleOptional = false,
}: Props) {
	return (
		<div className={styles.sheet}>
			<div
				className={styles.card}
				data-has-actions={Boolean(actions)}
				data-is-link-optional={isLinkOptional}
			>
				<div className={styles.part}>
					<h2
						data-is-long={title.length > LONG_TITLE}
						data-is-optional={isTitleOptional}
					>
						<OutlinedText>{title}</OutlinedText>
					</h2>
					{children}
				</div>
				<div className={styles.part}>
					{actions}
					<Link
						href="/"
						onClick={onLeave}
						className={`text ${styles.link}`}
					>
						Main menu
					</Link>
				</div>
			</div>
		</div>
	);
}
