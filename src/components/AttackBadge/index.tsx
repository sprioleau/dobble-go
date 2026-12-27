import { type AttackKind, getBadgeSvg } from "@/game/attacks";

export default function AttackBadge({ kind, size = 32 }: { kind: AttackKind; size?: number }) {
	return (
		<span
			style={{ display: "block", flex: "none", width: size, height: size }}
			// biome-ignore lint/security/noDangerouslySetInnerHtml: built only from constants in attacks.ts
			dangerouslySetInnerHTML={{ __html: getBadgeSvg(kind) }}
		/>
	);
}
