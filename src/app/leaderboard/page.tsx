import { desc } from "drizzle-orm";
import Link from "next/link";
import LeaderboardTable from "@/components/LeaderboardTable";
import Logo from "@/components/Logo";
import MenuMusic from "@/components/MenuMusic";
import OutlinedText from "@/components/OutlinedText";
import { db } from "@/db";
import { scores } from "@/db/schema";
import styles from "./page.module.scss";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
	const leaderboardEntries = await db.select().from(scores).orderBy(desc(scores.score)).limit(10);

	return (
		<main
			className={styles.main}
			data-background="yellow"
		>
			<MenuMusic />
			<Link
				href="/"
				className={styles.logo}
			>
				<Logo width={260} />
			</Link>
			<section>
				<h1>
					<OutlinedText fontSize="clamp(1.875rem, 7vw, 2.75rem)">Leaderboard</OutlinedText>
				</h1>
				<LeaderboardTable leaderboardEntries={leaderboardEntries} />
			</section>
		</main>
	);
}
