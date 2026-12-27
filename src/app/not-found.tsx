import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import OutlinedText from "@/components/OutlinedText";
import PageHeader from "@/components/PageHeader";
import pageStyles from "./how-to-play/page.module.scss";
import styles from "./not-found.module.scss";

export const metadata: Metadata = { title: "Page not found - Dobble Go" };

export default function NotFound() {
	return (
		<main
			className={pageStyles.main}
			data-background="pink"
		>
			<PageHeader />
			<div className={styles.message}>
				<section className={pageStyles.card}>
					<h1>
						<OutlinedText>No match!</OutlinedText>
					</h1>
					<p className="text">There&apos;s no page here. Head back to the menu to start a game.</p>
				</section>
				<ButtonLink href="/">Main menu</ButtonLink>
			</div>
		</main>
	);
}
