import Dobble from "@/components/Dobble";
import { GAME_OPTIONS } from "@/constants/gameOptions";
import { parsePlaySearchParams } from "@/lib/zod/schemas";
import generateDobble from "@/utils/generateDobble";
import styles from "./page.module.scss";

export const dynamic = "force-dynamic";

type Props = {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PlayPage(props: Props) {
	const { difficulty, background } = parsePlaySearchParams(await props.searchParams);
	const symbolsPerCard = GAME_OPTIONS.DIFFICULTY[difficulty].SYMBOLS_PER_CARD;

	const dobble = generateDobble({ symbolsPerCard });

	return (
		<main
			className={styles.main}
			data-background={background}
		>
			<Dobble
				dobble={dobble}
				difficulty={difficulty}
			/>
		</main>
	);
}
