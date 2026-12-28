import { playEffect } from "@/game/audio";
import { ANIMAL_NAMES, ANIMALS, type Character, LOOK_NAMES, LOOKS } from "@/game/characters";
import Face from "../Face";
import styles from "./index.module.scss";

type Props = {
	character: Character;
	onChange: (character: Character) => void;
	/** Puts all the animals in one row, for half a screen. */
	isCompact?: boolean;
};

/** Pick an animal, then one of its looks. */
export default function CharacterPicker({ character, onChange, isCompact = false }: Props) {
	function choose(next: Partial<Character>) {
		playEffect("navigate");
		onChange({ ...character, ...next });
	}

	return (
		<div
			className={styles.picker}
			data-is-compact={isCompact}
		>
			<fieldset className={styles.animals}>
				<legend className="sr-only">Character</legend>
				{ANIMALS.map((animal) => (
					<button
						key={animal}
						type="button"
						aria-label={ANIMAL_NAMES[animal]}
						aria-pressed={animal === character.animal}
						onClick={() => choose({ animal })}
					>
						<Face
							character={{ animal, look: character.look }}
							mood={animal === character.animal ? "happy" : "calm"}
						/>
					</button>
				))}
			</fieldset>
			<fieldset className={styles.looks}>
				<legend className="sr-only">Look</legend>
				{LOOKS.map((look) => (
					<button
						key={look}
						type="button"
						className="text"
						aria-pressed={look === character.look}
						onClick={() => choose({ look })}
					>
						{LOOK_NAMES[look]}
					</button>
				))}
			</fieldset>
		</div>
	);
}
