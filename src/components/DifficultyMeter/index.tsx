"use client";

import { playEffect } from "@/game/audio";
import { preferences } from "@/game/preferences";
import { DIFFICULTIES, type Difficulty } from "@/game/settings";
import { useDifficulty } from "@/hooks/usePreferences";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

/** The symbol that stands for each level. */
const FACES: Record<Difficulty, number> = { easy: 17, medium: 15, hard: 4, extreme: 48 };
const CENTER = { x: 150, y: 150 };
const RADIUS = 140;
const FACE_RADIUS = 102;
const SWEEP = 180 / DIFFICULTIES.length;

/** Degrees clockwise from the left end of the meter. */
const getMiddle = (index: number) => SWEEP * (index + 0.5);

function toPoint(radius: number, degrees: number) {
	const radians = Math.PI * (1 + degrees / 180);
	return { x: CENTER.x + radius * Math.cos(radians), y: CENTER.y + radius * Math.sin(radians) };
}

/** A slice of the half circle, reaching all the way in to the needle's hub. */
function getSegmentPath(index: number) {
	const [from, to] = [index, index + 1].map((edge) => {
		const { x, y } = toPoint(RADIUS, SWEEP * edge);
		return `${x.toFixed(1)} ${y.toFixed(1)}`;
	});
	return `M${CENTER.x} ${CENTER.y}L${from}A${RADIUS} ${RADIUS} 0 0 1 ${to}Z`;
}

function choose(value: Difficulty) {
	if (value === preferences.getDifficulty()) return;
	playEffect("select");
	preferences.setDifficulty(value);
}

/** Tap a level, or drag the needle around the meter. */
export default function DifficultyMeter({ className = "" }: { className?: string }) {
	const difficulty = useDifficulty();

	function handlePointer(event: React.PointerEvent<HTMLElement>) {
		// Only the main button, or a finger
		if (event.buttons !== 1) return;
		// Keep following a drag that slips off the meter
		if (event.type === "pointermove") event.currentTarget.setPointerCapture(event.pointerId);
		const { x, y, width } = event.currentTarget.getBoundingClientRect();
		const scale = width / 300;
		const degrees =
			180 + (Math.atan2(event.clientY - y - CENTER.y * scale, event.clientX - x - CENTER.x * scale) * 180) / Math.PI;
		// Just below the meter the angle wraps around, so go by the nearer end
		const isBelow = degrees > 180;
		const angle = isBelow ? (degrees > 270 ? 0 : 179) : degrees;
		const value = DIFFICULTIES[Math.min(DIFFICULTIES.length - 1, Math.floor(angle / SWEEP))];
		if (value) choose(value);
	}

	return (
		<fieldset className={`${styles.meter} ${className}`}>
			<legend className="sr-only">Difficulty</legend>
			<div
				className={styles.dial}
				onPointerDown={handlePointer}
				onPointerMove={handlePointer}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 300 180"
				>
					{DIFFICULTIES.map((value, index) => {
						const { x, y } = toPoint(FACE_RADIUS, getMiddle(index));
						return (
							<g
								key={value}
								className={styles.segment}
								data-difficulty={value}
								data-is-on={value === difficulty}
							>
								<path d={getSegmentPath(index)} />
								<image
									href={`/images/symbols/${FACES[value]}.svg`}
									x={x - 36}
									y={y - 36}
									width={72}
									height={72}
								/>
							</g>
						);
					})}
					<g
						className={styles.needle}
						style={{ rotate: `${getMiddle(DIFFICULTIES.indexOf(difficulty)) - 90}deg` }}
					>
						<path d="M137 150 150 78 163 150Z" />
						<circle
							cx={CENTER.x}
							cy={CENTER.y}
							r={20}
						/>
					</g>
				</svg>
				{DIFFICULTIES.map((value, index) => {
					const { x, y } = toPoint(FACE_RADIUS, getMiddle(index));
					return (
						<input
							key={value}
							type="radio"
							name="difficulty"
							aria-label={value}
							value={value}
							checked={value === difficulty}
							onChange={() => choose(value)}
							style={{ left: `${x / 3}%`, top: `${y / 1.8}%` }}
						/>
					);
				})}
			</div>
			<span
				key={difficulty}
				className={styles.name}
				aria-hidden="true"
			>
				<OutlinedText>{difficulty}</OutlinedText>
			</span>
		</fieldset>
	);
}
