import { playEffect } from "@/game/audio";
import { preferences } from "@/game/preferences";
import { FORMAT_KEYS, FORMATS } from "@/game/settings";
import { useCharacter, useFormat } from "@/hooks/usePreferences";
import Button from "../Button";
import CharacterPicker from "../CharacterPicker";
import Sheet from "../Sheet";
import styles from "./index.module.scss";

/** Before a battle with the computer: who you are, and who is fighting whom. */
export default function BattleSetup({ onStart }: { onStart: () => void }) {
	const character = useCharacter();
	const format = useFormat();

	return (
		<Sheet
			title="Your fighter"
			isLinkOptional
			actions={
				<>
					<fieldset className={styles.formats}>
						<legend className="sr-only">Battle size</legend>
						{FORMAT_KEYS.map((value) => (
							<button
								key={value}
								type="button"
								className="text"
								aria-pressed={value === format}
								onClick={() => {
									playEffect("navigate");
									preferences.setFormat(value);
								}}
							>
								{FORMATS[value].name}
							</button>
						))}
					</fieldset>
					<p className="text">{FORMATS[format].text}</p>
					<Button onClick={onStart}>Battle!</Button>
				</>
			}
		>
			<CharacterPicker
				character={character}
				onChange={preferences.setCharacter}
			/>
		</Sheet>
	);
}
