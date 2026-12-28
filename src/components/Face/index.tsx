import { type Character, getCharacterSvg, type Mood } from "@/game/characters";

type Props = { character: Character; mood?: Mood; size?: number; className?: string; label?: string };

/** A character's face. It is decoration unless it has a label. */
export default function Face({ character, mood, size, className, label }: Props) {
	return (
		<span
			{...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
			className={className}
			style={{ display: "block", flex: "none", width: size, aspectRatio: "1" }}
			// biome-ignore lint/security/noDangerouslySetInnerHtml: built only from constants in characters.ts
			dangerouslySetInnerHTML={{ __html: getCharacterSvg(character, mood) }}
		/>
	);
}
