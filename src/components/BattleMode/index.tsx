"use client";

import Link from "next/link";
import { useState } from "react";
import { playEffect } from "@/game/audio";
import type { Difficulty } from "@/game/settings";
import ComputerBattle from "../ComputerBattle";
import GameFrame from "../GameFrame";
import OutlinedText from "../OutlinedText";
import SharedBattle from "../SharedBattle";
import Sheet from "../Sheet";
import SheetArea from "../SheetArea";
import styles from "./index.module.scss";

type Rival = "computer" | "shared";

/** The first screen of Battle: who, and where, is the rival? */
export default function BattleMode({ difficulty }: { difficulty: Difficulty }) {
	const [rival, setRival] = useState<Rival>();
	const goBack = () => setRival(undefined);

	if (rival === "computer") {
		return (
			<ComputerBattle
				difficulty={difficulty}
				onBack={goBack}
			/>
		);
	}
	if (rival === "shared") {
		return (
			<SharedBattle
				difficulty={difficulty}
				onBack={goBack}
			/>
		);
	}

	function choose(next: Rival) {
		playEffect("select");
		setRival(next);
	}
	return (
		<GameFrame
			color="blue"
			isPlaying={false}
		>
			<SheetArea>
				<Sheet
					title="Battle"
					isLinkOptional
				>
					<div className={styles.choices}>
						<button
							type="button"
							onClick={() => choose("computer")}
						>
							<Choice
								name="Computer"
								text="Up to three rivals, solo or in teams"
								art='<rect x="9" y="14" width="30" height="25" rx="7"/><path d="M24 14V7M18 25v3M30 25v3M18 34h12M5 23v8M43 23v8"/>'
							/>
						</button>
						<button
							type="button"
							onClick={() => choose("shared")}
						>
							<Choice
								name="Same screen"
								text="Two players, face to face"
								art='<rect x="11" y="4" width="26" height="40" rx="6"/><path d="M11 24h26"/><circle cx="24" cy="14" r="4.5"/><circle cx="24" cy="34" r="4.5"/>'
							/>
						</button>
						{process.env.NEXT_PUBLIC_CONVEX_URL && (
							<Link
								href="/battle"
								onClick={() => playEffect("select")}
							>
								<Choice
									name="Online"
									text="Send friends a link, up to four players"
									art='<rect x="4" y="10" width="15" height="28" rx="4"/><rect x="29" y="10" width="15" height="28" rx="4"/><path d="M21 20c2-2 4-2 6 0M21 28c2 2 4 2 6 0"/>'
								/>
							</Link>
						)}
					</div>
				</Sheet>
			</SheetArea>
		</GameFrame>
	);
}

/** `art` is line art, 48 x 48. */
function Choice({ name, text, art }: { name: string; text: string; art: string }) {
	return (
		<>
			<svg
				viewBox="0 0 48 48"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				strokeWidth="4"
				strokeLinecap="round"
				strokeLinejoin="round"
				// biome-ignore lint/security/noDangerouslySetInnerHtml: built only from the constants above
				dangerouslySetInnerHTML={{ __html: art }}
			/>
			<span>
				<OutlinedText>{name}</OutlinedText>
				<small className="text">{text}</small>
			</span>
		</>
	);
}
