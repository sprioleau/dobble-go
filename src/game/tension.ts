/**
 * How tense a match is, worked out from its state and nothing else. The music climbs in clear steps, a semitone
 * or so each, because a slow glide only sounds out of tune. Times are in seconds.
 */
export type Moment = {
	/** Seconds played. */
	elapsed: number;
	/** Only for matches with a clock. */
	clock?: { left: number; limit: number };
	/** The clock stands still for now. */
	isFrozen?: boolean;
	/** Either side needs one more to win. */
	isMatchPoint?: boolean;
	/** The last part of a battle, when matches count double. */
	isFinal?: boolean;
	/** How close the player is to losing: 1 is lost, and below 0 they are ahead. */
	danger?: number;
	/** In a boss fight the music follows the danger too. */
	isBoss?: boolean;
};
export type Level = 0 | 1 | 2 | 3;
export type Tension = {
	/** The higher of the next two. */
	level: Level;
	/** What the clock or the time played has added. It never goes down. */
	timeLevel: Level;
	/** What the danger has added. It goes once the player is clearly ahead again. */
	dangerLevel: Level;
	/** The part of the last ten seconds this is, counted in seconds left. A new one means a tick. */
	beat?: number;
	isFast: boolean;
	/** 0 is silent, 1 is loudest. */
	heartbeat: number;
	/** Something softer has to be heard over the music. */
	isMuffled: boolean;
};
export const CALM: Tension = { level: 0, timeLevel: 0, dangerLevel: 0, isFast: false, heartbeat: 0, isMuffled: false };

/** Speed and pitch together, for each level. */
export const RATES = [1, 1.06, 1.12, 1.19] as const;
/** Long enough not to click, short enough to hear as a step. */
export const RAMP_SECONDS = 0.4;
const CLOCK_STEPS = [0.5, 0.3, 0.15],
	DANGER_STEPS = [0.34, 0.6, 0.8],
	STEP_SECONDS = 30,
	TICK_SECONDS = 10,
	FAST_SECONDS = 3,
	/** The heartbeat starts at one and stops at the other, and a boss's steps go once the player is clearly ahead. */
	HEART_ON = 0.5,
	HEART_OFF = 0.3,
	RECOVERED = -0.15;

const toLevel = (steps: number) => Math.min(3, Math.max(0, steps)) as Level;

/** How far a clock has run down: the music and the colour of a story level's ring change together. */
export const getClockLevel = ({ left, limit }: { left: number; limit: number }) =>
	toLevel(CLOCK_STEPS.filter((share) => left <= limit * share).length);

export function getTension(moment: Moment, before: Tension = CALM): Tension {
	const { elapsed, clock, isFrozen = false, danger = 0, isBoss = false } = moment;
	let steps: number = clock ? getClockLevel(clock) : Math.floor(elapsed / STEP_SECONDS);
	if (moment.isMatchPoint) steps += 1;
	if (moment.isFinal) steps = 3;

	let dangerLevel: Level = 0;
	if (isBoss && danger > RECOVERED)
		dangerLevel = toLevel(Math.max(before.dangerLevel, DANGER_STEPS.filter((step) => danger >= step).length));
	const timeLevel = toLevel(Math.max(before.timeLevel, steps));

	const isTicking = !isFrozen && clock !== undefined && clock.left > 0 && clock.left <= TICK_SECONDS;
	const isFast = isTicking && clock.left <= FAST_SECONDS;
	const isClose = !isFrozen && danger >= (before.heartbeat > 0 ? HEART_OFF : HEART_ON);
	return {
		level: toLevel(Math.max(timeLevel, dangerLevel)),
		timeLevel,
		dangerLevel,
		...(isTicking ? { beat: isFast ? Math.ceil(clock.left * 2) / 2 : Math.ceil(clock.left) } : {}),
		isFast,
		heartbeat: isClose ? Math.min(1, 0.3 + 0.7 * Math.max(0, (danger - HEART_ON) / (1 - HEART_ON))) : 0,
		isMuffled: isClose || (isTicking && danger >= 0),
	};
}

/** Seconds between heartbeats. */
export const getHeartGap = (heartbeat: number) => 1.05 - 0.4 * heartbeat;

/** The rate of a tune this long after it was told to change. */
export const getRate = (seconds: number, from: number, to: number) =>
	from + (to - from) * Math.min(1, Math.max(0, seconds / RAMP_SECONDS));
/** How much of a tune has gone by since then, in the tune's own seconds. */
export function getTravel(seconds: number, from: number, to: number) {
	const ramp = Math.min(seconds, RAMP_SECONDS);
	return ((from + getRate(ramp, from, to)) / 2) * ramp + Math.max(0, seconds - RAMP_SECONDS) * to;
}
