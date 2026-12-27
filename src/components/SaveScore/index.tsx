import Link from "next/link";
import { useActionState } from "react";
import { type CreateScoreState, createScore } from "@/actions";
import { preferences } from "@/game/preferences";
import type { Difficulty } from "@/game/settings";
import Button from "../Button";
import styles from "./index.module.scss";

type Props = { score: number; difficulty: Difficulty };

const initialState: CreateScoreState = { status: "idle" };

export default function SaveScore({ score, difficulty }: Props) {
	const [state, saveScore, isSaving] = useActionState((previous: CreateScoreState, formData: FormData) => {
		preferences.setName(String(formData.get("name") ?? ""));
		return createScore(previous, formData);
	}, initialState);

	if (state.status === "saved") {
		return (
			<p className="text">
				Saved to the{" "}
				<Link
					href="/leaderboard"
					style={{ textDecoration: "underline" }}
				>
					leaderboard
				</Link>
				.
			</p>
		);
	}

	return (
		<form
			action={saveScore}
			className={styles.form}
		>
			<input
				type="text"
				name="name"
				placeholder="Name"
				aria-label="Name"
				className={styles.input}
				defaultValue={preferences.getName()}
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
			<Button
				type="submit"
				color="pink"
				disabled={isSaving}
			>
				{isSaving ? "Saving…" : "Save"}
			</Button>
			{state.status === "error" && (
				<p
					role="alert"
					className={`text ${styles.error}`}
				>
					{state.message}
				</p>
			)}
		</form>
	);
}
