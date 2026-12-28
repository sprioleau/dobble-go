"use client";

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
import BackLink from "../BackLink";
import styles from "./index.module.scss";

type Props = {
	color: BackdropColor;
	isPlaying: boolean;
	isPaused?: boolean;
	/** Left out when the game can't be paused, or is over. */
	onTogglePause?: () => void;
	onLeave?: () => void;
	/** Where the arrow goes when it isn't the main menu. */
	onBack?: () => void;
	children: React.ReactNode;
};

export default function GameFrame({
	color,
	isPlaying,
	isPaused = false,
	onTogglePause,
	onLeave,
	onBack,
	children,
}: Props) {
	const isSoundOn = useIsSoundOn();
	const isRotationOn = useIsRotationOn();

	return (
		<main className={styles.frame}>
			<Backdrop
				start={color}
				isMoving={isPlaying}
			/>
			<header className={styles.header}>
				<BackLink
					onLeave={onLeave}
					onBack={onBack}
				/>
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
