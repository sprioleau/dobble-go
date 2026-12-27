"use client";

import { playEffect } from "@/game/audio";
import { preferences } from "@/game/preferences";
import { DIFFICULTIES } from "@/game/settings";
import { useDifficulty } from "@/hooks/usePreferences";
import styles from "./index.module.scss";

export default function DifficultyPicker() {
	const difficulty = useDifficulty();

	return (
		<fieldset className={styles.picker}>
			<legend className="sr-only">Difficulty</legend>
			{DIFFICULTIES.map((value) => (
				<label
					key={value}
					className={styles.option}
				>
					<input
						type="radio"
						name="difficulty"
						value={value}
						checked={value === difficulty}
						onChange={() => {
							playEffect("select");
							preferences.setDifficulty(value);
						}}
					/>
					<span>{value}</span>
				</label>
			))}
		</fieldset>
	);
}
