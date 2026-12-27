import Image from "next/image";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

type Props = {
	stats: { id: string; label: string; icon?: "clock" | "cards" | "star"; value: number; isUrgent?: boolean }[];
};

export default function StatBar({ stats }: Props) {
	return (
		<footer className={styles.bar}>
			{stats.map(({ id, label, icon, value, isUrgent = false }) => (
				<section
					key={id}
					className={styles.stat}
					data-is-urgent={isUrgent}
					aria-label={label}
				>
					{icon ? (
						<Image
							src={`/images/${icon}.svg`}
							alt=""
							width={46}
							height={46}
							loading="eager"
						/>
					) : (
						<span className={styles.word}>
							<OutlinedText>{label}</OutlinedText>
						</span>
					)}
					<span data-testid={id}>
						<OutlinedText>{value}</OutlinedText>
					</span>
				</section>
			))}
		</footer>
	);
}
