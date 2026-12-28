import { useEffect, useRef } from "react";
import { Beam, type BeamShare } from "@/game/beam";
import styles from "./index.module.scss";

const LONGEST_FRAME_SECONDS = 0.05;

/** Beams from every side, meeting where the score puts them. */
export default function BeamBar({ shares, isMoving }: { shares: BeamShare[]; isMoving: boolean }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const beamRef = useRef<Beam>(undefined);

	useEffect(() => {
		if (!canvasRef.current) return;
		beamRef.current = new Beam(canvasRef.current);
		return () => beamRef.current?.destroy();
	}, []);

	useEffect(() => beamRef.current?.setShares(shares), [shares]);

	useEffect(() => {
		if (!isMoving) return;
		let last = performance.now();
		let frame = requestAnimationFrame(function run(now) {
			beamRef.current?.tick(Math.min(LONGEST_FRAME_SECONDS, Math.max(0, now - last) / 1000));
			last = now;
			frame = requestAnimationFrame(run);
		});
		return () => cancelAnimationFrame(frame);
	}, [isMoving]);

	return (
		<div
			className={styles.bar}
			aria-hidden="true"
		>
			<canvas ref={canvasRef} />
		</div>
	);
}
