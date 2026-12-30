import { useEffect, useState } from "react";
import { playEffect } from "@/game/audio";
import { getCastMember, getShadowFace } from "@/game/cast";
import { ANIMAL_NAMES, ANIMALS, type Character, LOOK_NAMES, LOOKS } from "@/game/characters";
import useStoryCast from "@/hooks/useStoryCast";
import Face, { Portrait } from "../Face";
import styles from "./index.module.scss";

type Props = {
	character: Character;
	onChange: (character: Character) => void;
	/** Uses fewer rows, for half a screen. */
	isCompact?: boolean;
};

const HINT_MS = 2_600;

/** Pick an animal or somebody from story mode, then one of their looks. */
export default function CharacterPicker({ character, onChange, isCompact = false }: Props) {
	const cast = useStoryCast();
	const { animal, look } = character;
	const member = getCastMember(character.cast);
	/** Counts the taps on somebody locked, so that each one shows the hint for its full time. */
	const [hint, setHint] = useState(0);

	useEffect(() => {
		if (!hint) return;
		const timer = setTimeout(() => setHint(0), HINT_MS);
		return () => clearTimeout(timer);
	}, [hint]);

	function choose(next: Character) {
		playEffect("navigate");
		setHint(0);
		onChange(next);
	}

	return (
		<div
			className={styles.picker}
			data-is-compact={isCompact}
		>
			<fieldset className={styles.people}>
				<legend className="sr-only">Character</legend>
				{ANIMALS.map((each) => {
					const isChosen = !member && each === animal;
					return (
						<button
							key={each}
							type="button"
							aria-label={ANIMAL_NAMES[each]}
							aria-pressed={isChosen}
							onClick={() => choose({ animal: each, look })}
						>
							<Face
								character={{ animal: each, look }}
								mood={isChosen ? "happy" : "calm"}
							/>
						</button>
					);
				})}
				{cast.map(({ id, name, isLocked }) =>
					isLocked ? (
						<button
							key={id}
							type="button"
							aria-label="Locked. Beat them in story mode to play as them"
							aria-disabled="true"
							onClick={() => {
								playEffect("navigate", -5);
								setHint(hint + 1);
							}}
						>
							<span aria-hidden="true">
								<Portrait src={getShadowFace(id)} />
							</span>
						</button>
					) : (
						<button
							key={id}
							type="button"
							aria-label={name}
							aria-pressed={id === member?.id}
							onClick={() => choose({ animal, look, cast: id })}
						>
							<Face
								character={{ animal, look, cast: id }}
								mood={id === member?.id ? "happy" : "calm"}
							/>
						</button>
					),
				)}
			</fieldset>
			<div className={styles.bottom}>
				<fieldset className={styles.looks}>
					<legend className="sr-only">Look</legend>
					{LOOKS.map((each, index) => (
						<button
							key={each}
							type="button"
							className="text"
							aria-pressed={each === look}
							onClick={() => choose({ ...character, look: each })}
						>
							{member?.outfits[index] ?? LOOK_NAMES[each]}
						</button>
					))}
				</fieldset>
				<p
					className={`text ${styles.hint}`}
					data-is-shown={hint > 0}
					aria-live="polite"
				>
					{hint > 0 && "Beat them in story mode to play as them"}
				</p>
			</div>
		</div>
	);
}
