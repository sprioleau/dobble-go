"use client";

import { useEffect, useState } from "react";
import styles from "./index.module.scss";

export type BackdropColor = "orange" | "pink" | "blue";

const COLORS = ["orange", "pink", "blue"] as const;
/** Always by way of pink, because orange fading straight into blue turns muddy. */
const CYCLE: BackdropColor[] = ["orange", "pink", "blue", "pink"];
const SECONDS_PER_COLOR = 11;

type Props = { start: BackdropColor; isMoving: boolean };

/** The checkered background, slowly changing color while a game is on. */
export default function Backdrop({ start, isMoving }: Props) {
	const [step, setStep] = useState(CYCLE.indexOf(start));

	useEffect(() => {
		if (!isMoving) return;
		const timer = setInterval(() => setStep((current) => current + 1), SECONDS_PER_COLOR * 1000);
		return () => clearInterval(timer);
	}, [isMoving]);

	return (
		<div
			className={styles.backdrop}
			aria-hidden="true"
		>
			{COLORS.map((color) => (
				<div
					key={color}
					className={styles.layer}
					data-color={color}
					data-is-shown={CYCLE[step % CYCLE.length] === color}
				/>
			))}
		</div>
	);
}
