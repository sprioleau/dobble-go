import DifficultyMeter from "@/components/DifficultyMeter";
import Logo from "@/components/Logo";
import MenuMusic from "@/components/MenuMusic";
import ModeMenu, { MenuRow } from "@/components/ModeMenu";
import OutlinedText from "@/components/OutlinedText";
import styles from "./page.module.scss";

export default function HomePage() {
	return (
		<main
			className={styles.main}
			data-background="yellow"
		>
			<MenuMusic />
			<h1 className="sr-only">Dobble Go</h1>
			<div className={styles.top}>
				<Logo className={styles.logo} />
				<DifficultyMeter className={styles.meter} />
			</div>
			<div className={styles.menu}>
				<ModeMenu>
					{process.env.NEXT_PUBLIC_CONVEX_URL && (
						<MenuRow
							href="/battle"
							isWide
						>
							<OutlinedText>Battle a friend</OutlinedText>
						</MenuRow>
					)}
					<MenuRow href="/how-to-play">How to Play</MenuRow>
					<MenuRow href="/leaderboard">Leaderboard</MenuRow>
				</ModeMenu>
			</div>
		</main>
	);
}
