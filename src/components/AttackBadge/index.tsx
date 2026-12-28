import { type AttackKind, getBadgeSvg } from "@/game/attacks";

type Props = { kind: AttackKind | "clear"; level?: number; size?: number };

export default function AttackBadge({ kind, level, size = 32 }: Props) {
	return (
		<span
			style={{ display: "block", flex: "none", width: size, height: size }}
			// biome-ignore lint/security/noDangerouslySetInnerHtml: built only from constants in attacks.ts
			dangerouslySetInnerHTML={{ __html: getBadgeSvg(kind, level) }}
		/>
	);
}
