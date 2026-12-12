import { useActionState } from "react";
import { type CreateScoreState, createScore } from "@/actions";
import type { Difficulty } from "@/constants/gameOptions";
import Button from "../Button";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

type Props = {
	hasWon: boolean;
	score: number;
	difficulty: Difficulty;
	restart: () => void;
};

const initialState: CreateScoreState = { status: "idle" };

export default function GameEndedScreen({ hasWon, score, difficulty, restart }: Props) {
	const [state, saveScore, isSaving] = useActionState(async (previousState: CreateScoreState, formData: FormData) => {
		const result = await createScore(previousState, formData);
		if (result.status === "saved") restart();
		return result;
	}, initialState);

	return (
		<div className={styles["game-ended-screen"]}>
			<p className={styles.heading}>
				<OutlinedText>{!hasWon ? "Time's up!" : `You win! Score: ${score}`}</OutlinedText>
			</p>
			{hasWon && (
				<form
					action={saveScore}
					className={styles["name-form"]}
				>
					<input
						type="text"
						name="name"
						placeholder="Name"
						aria-label="Name"
						className={styles["name-input"]}
						minLength={3}
						maxLength={8}
						required
					/>
					<input
						type="hidden"
						name="score"
						value={score}
					/>
					<input
						type="hidden"
						name="difficulty"
						value={difficulty}
					/>
					{state.status === "error" && (
						<p
							role="alert"
							className={styles.error}
						>
							{state.message}
						</p>
					)}
					<Button
						type="submit"
						disabled={isSaving}
					>
						{isSaving ? "Saving…" : "Save & Restart"}
					</Button>
				</form>
			)}
			<Button onClick={restart}>Restart</Button>
		</div>
	);
}
