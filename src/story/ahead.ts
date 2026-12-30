/** Gets things ready before they are needed, one at a time and only while the page has nothing better to do. */
type Job = () => unknown;
let queue: Job[] = [],
	isBusy = false,
	timer = 0;

/** The player has asked for less data, or is on a very slow line, so nothing is fetched on a guess. */
export function savesData() {
	const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
	return Boolean(connection?.saveData) || /2g$/.test(connection?.effectiveType ?? "");
}
export const whenIdle = (run: () => void) =>
	"requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 150);

/** What is likely to come next, most likely first. A new list takes the place of whatever has not started. */
export function getAhead(jobs: Job[]) {
	queue = savesData() ? [] : jobs;
	clearTimeout(timer);
	// The new screen draws itself first
	timer = window.setTimeout(next, 700);
}
function next() {
	if (isBusy || !queue.length) return;
	isBusy = true;
	whenIdle(async () => {
		try {
			await queue.shift()?.();
		} catch {
			/* it is asked for again when it is needed */
		}
		isBusy = false;
		next();
	});
}
