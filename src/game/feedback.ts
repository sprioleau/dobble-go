import { playEffect } from "./audio";
import type { Point } from "./deal";
import { blastConfetti, type PointsStyle, showPoints } from "./effects";

/** Everything that happens the moment a player taps the right symbol. */
export function cheer(point: Point, text: string, style: PointsStyle = "good", semitones = 0, turn = 0) {
	playEffect("correct", semitones);
	blastConfetti(point.x, point.y);
	showPoints(point.x, point.y, text, style, turn);
}

export function boo(point: Point, text: string, turn = 0) {
	playEffect("incorrect");
	showPoints(point.x, point.y, text, "bad", turn);
}
