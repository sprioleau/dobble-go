"use client";

import Link from "next/link";
import Pause from "@/components/Icons/Pause";
import Play from "@/components/Icons/Play";
import RotationOff from "@/components/Icons/RotationOff";
import RotationOn from "@/components/Icons/RotationOn";
import SoundOff from "@/components/Icons/SoundOff";
import SoundOn from "@/components/Icons/SoundOn";
import Logo from "@/components/Logo";
import { preferences } from "@/game/preferences";
import { useIsRotationOn, useIsSoundOn } from "@/hooks/usePreferences";
import Backdrop, { type BackdropColor } from "../Backdrop";
import styles from "./index.module.scss";

type Props = {
	color: BackdropColor;
	isPlaying: boolean;
	isPaused?: boolean;
	/** Left out when the game can't be paused, or is over. */
	onTogglePause?: () => void;
	onLeave?: () => void;
	children: React.ReactNode;
};

export default function GameFrame({ color, isPlaying, isPaused = false, onTogglePause, onLeave, children }: Props) {
	const isSoundOn = useIsSoundOn();
	const isRotationOn = useIsRotationOn();

	return (
		<main className={styles.frame}>
			<Backdrop
				start={color}
				isMoving={isPlaying}
			/>
			<header className={styles.header}>
				<Link
					href="/"
					onClick={onLeave}
					className={styles.back}
					aria-label="Main menu"
				>
					<svg
						aria-hidden="true"
						width="1em"
						height="1em"
						viewBox="0 0 48 48"
						fill="none"
						stroke="currentColor"
						strokeWidth="4"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<path d="M38 24H10M22 10L8 24l14 14" />
					</svg>
				</Link>
				<Logo className={styles.logo} />
				<div className={styles.tools}>
					{onTogglePause && (
						<button
							type="button"
							title={isPaused ? "Play" : "Pause"}
							className={styles.tool}
							onClick={onTogglePause}
						>
							{isPaused ? <Play /> : <Pause />}
						</button>
					)}
					<button
						type="button"
						title={isSoundOn ? "Mute" : "Unmute"}
						className={styles.tool}
						onClick={() => preferences.setSoundOn(!isSoundOn)}
					>
						{isSoundOn ? <SoundOn /> : <SoundOff />}
					</button>
					<button
						type="button"
						title={isRotationOn ? "Disable Rotation" : "Enable Rotation"}
						className={styles.tool}
						onClick={() => preferences.setRotationOn(!isRotationOn)}
					>
						{isRotationOn ? <RotationOn /> : <RotationOff />}
					</button>
				</div>
			</header>
			{children}
		</main>
	);
}
