import { useEffect, useState } from "react";
import { getCastFace, getCastMember } from "@/game/cast";
import { type Character, getCharacterSvg, type Look, type Mood } from "@/game/characters";

type Props = { character: Character; mood?: Mood; size?: number; className?: string; label?: string };

const FACE = { display: "block", flex: "none", aspectRatio: "1" } as const;

/** A character's face. It is decoration unless it has a label. */
export default function Face({ character, mood = "calm", size, className, label }: Props) {
	const { cast, look } = character;
	/** Somebody whose picture didn't arrive. */
	const [missing, setMissing] = useState<string>();
	const role = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
	// Somebody from a newer version of the game is shown as an animal
	if (cast && cast !== missing && getCastMember(cast)) {
		return (
			<span
				{...role}
				className={className}
				style={{ ...FACE, width: size }}
				data-cast={cast}
			>
				<CastFace
					id={cast}
					look={look}
					mood={mood}
					onError={() => setMissing(cast)}
				/>
			</span>
		);
	}
	return (
		<span
			{...role}
			className={className}
			style={{ ...FACE, width: size }}
			// biome-ignore lint/security/noDangerouslySetInnerHtml: built only from constants in characters.ts
			dangerouslySetInnerHTML={{ __html: getCharacterSvg(character, mood) }}
		/>
	);
}

type CastProps = { id: string; look: Look; mood: Mood; onError: () => void };

function CastFace({ id, look, mood, onError }: CastProps) {
	useEffect(() => {
		// The other moods come and go within a second, so they have to be here already
		for (const other of ["hurt", "happy"] as const) new Image().src = getCastFace(id, look, other);
	}, [id, look]);
	return (
		<Portrait
			src={getCastFace(id, look, mood)}
			onError={onError}
		/>
	);
}

/** The cast's pictures end at the shoulders, so they are cut to a round badge. */
export const Portrait = ({ src, onError }: { src: string; onError?: () => void }) => (
	// biome-ignore lint/performance/noImgElement: a small SVG that is already optimized
	<img
		src={src}
		alt=""
		draggable={false}
		onError={onError}
		style={{
			display: "block",
			width: "100%",
			height: "100%",
			borderRadius: "50%",
			border: "max(2px, 0.14rem) solid var(--color-black)",
			background: "#d8ecff",
		}}
	/>
);
