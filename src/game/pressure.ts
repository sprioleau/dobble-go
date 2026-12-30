import { playHeartbeat, playTick, stopPulse } from "./audio";
import { CALM, getHeartGap, getTension, type Moment, RATES } from "./tension";

/** Turns the state of one match into sound, frame by frame. `setMusic` is for whichever music is playing. */
export function createPressure(setMusic: (rate: number, isMuffled: boolean) => void) {
	let tension = CALM;
	let lastBeat = Number.POSITIVE_INFINITY;
	let untilHeartbeat = 0;
	setMusic(1, false);

	/** Ticks and heartbeats stop at once. The next frame of play carries on. */
	function rest() {
		stopPulse();
		untilHeartbeat = 0;
	}
	return {
		update(moment: Moment, seconds: number) {
			const before = tension;
			tension = getTension(moment, before);
			const { level, beat, isFast, heartbeat, isMuffled } = tension;
			if (level !== before.level || isMuffled !== before.isMuffled) setMusic(RATES[level], isMuffled);
			if ((before.beat && !beat) || (before.heartbeat && !heartbeat)) rest();
			if (beat !== undefined && beat < lastBeat) {
				lastBeat = beat;
				playTick(isFast);
			}
			if (!heartbeat) return;
			untilHeartbeat -= seconds;
			if (untilHeartbeat > 0) return;
			untilHeartbeat = getHeartGap(heartbeat);
			playHeartbeat(heartbeat);
		},
		rest,
		/** The match is over, and the next screen starts calm. */
		end() {
			rest();
			tension = CALM;
			setMusic(1, false);
		},
	};
}
