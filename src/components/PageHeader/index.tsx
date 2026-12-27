import BackLink from "../BackLink";
import Logo from "../Logo";
import styles from "./index.module.scss";

/** The top of pages that aren't games: a way back, and the logo. */
export default function PageHeader() {
	return (
		<header className={styles.header}>
			<BackLink />
			<Logo className={styles.logo} />
		</header>
	);
}
