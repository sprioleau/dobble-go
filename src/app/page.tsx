import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import DifficultyPicker from "@/components/DifficultyPicker";
import Logo from "@/components/Logo";
import MenuMusic from "@/components/MenuMusic";
import ModeMenu from "@/components/ModeMenu";
import styles from "./page.module.scss";

export default function HomePage() {
	return (
		<main
			className={styles.main}
			data-background="yellow"
		>
			<MenuMusic />
			<h1 className="sr-only">Dobble Go</h1>
			<Logo className={styles.logo} />
			<DifficultyPicker />
			<ModeMenu />
			<div className={styles.links}>
				{process.env.NEXT_PUBLIC_CONVEX_URL && (
					<ButtonLink
						href="/battle"
						color="pink"
					>
						Battle a friend
					</ButtonLink>
				)}
				<Link href="/how-to-play">How to Play</Link>
				<Link
					href="/leaderboard"
					prefetch={false}
				>
					Leaderboard
				</Link>
			</div>
		</main>
	);
}
