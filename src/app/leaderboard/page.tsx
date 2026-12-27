import { desc } from "drizzle-orm";
import LeaderboardTable from "@/components/LeaderboardTable";
import MenuMusic from "@/components/MenuMusic";
import OutlinedText from "@/components/OutlinedText";
import PageHeader from "@/components/PageHeader";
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
			<PageHeader />
			<section>
				<h1>
					<OutlinedText fontSize="clamp(1.75rem, min(8vw, 5vh), 2.75rem)">Leaderboard</OutlinedText>
				</h1>
				<LeaderboardTable leaderboardEntries={leaderboardEntries} />
			</section>
		</main>
	);
}
