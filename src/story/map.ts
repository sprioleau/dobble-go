/** The map screen: a long scrolling map that fills the window, with the story's own progress in its header and card. */
// @ts-nocheck the drawings are plain JavaScript
import { mount } from "./drawings/maps/engine.mjs";
import { drawings } from "./maps";
import { LEVELS } from "./rules";
import type { MapName } from "./save";

const TOTAL = LEVELS.length;
export function mountMap(
	host: HTMLElement,
	name: MapName,
	{ from, to, side, stars, header, card, onWorld, onLand, ...cast },
) {
	/** Where the hero is going, and the level on the card. While he walks it is already the next one. */
	let target = side ?? Math.min(to, TOTAL - 1),
		picked = target,
		isGone = false,
		timer = 0;
	const map = mount(host, drawings[name], {
		won: side === undefined ? from : to,
		stars,
		...cast,
		onPick: (index) => {
			picked = index;
			dress();
		},
	});
	const ui = host.querySelector(".m5-ui");
	// The engine draws its card and header again on every change, so they are dressed again each time
	const watch = new MutationObserver(() => dress());
	function dress() {
		watch.disconnect();
		header(ui);
		card(ui.querySelector(".m5-card"), picked);
		watch.observe(ui, { childList: true, subtree: true });
	}
	dress();
	// After the engine's own handler, which swallows the tap at the end of a drag
	host.addEventListener("click", (event) => {
		const stop = event.target.closest?.(".m5-taps [data-stop]");
		if (stop) onWorld(Number(stop.dataset.stop));
	});
	const land = () => {
		if (isGone) return;
		picked = target;
		dress();
		onLand();
	};
	/** The hero goes to a level that was passed over: along the road when he is near, or else from the stop before it. */
	const visit = (index, stand) => {
		clearTimeout(timer);
		target = picked = index;
		map.visit(index, stand < index && index - stand <= 3 ? stand : Math.max(0, index - 1)).then(land);
	};
	if (side !== undefined) {
		map.visit(from < side ? from : side);
		picked = side;
		dress();
		if (from < side) timer = setTimeout(() => visit(side, from), 450);
	} else if (to > from)
		timer = setTimeout(() => {
			if (to - from > 3) {
				map.setWon(to);
				land();
			} else map.walkTo(to).then(land);
		}, 450);
	else if (to < from) map.setWon(to);
	return {
		map,
		dress,
		visit,
		destroy() {
			isGone = true;
			clearTimeout(timer);
			watch.disconnect();
			map.destroy();
		},
	};
}
