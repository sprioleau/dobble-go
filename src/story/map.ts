/** The map screen: a long scrolling map that fills the window, with the story's own progress in its header and card. */
// @ts-nocheck the drawings are plain JavaScript
import { mount } from "./drawings/maps/engine.mjs";
import roadtrip from "./drawings/maps/maps/roadtrip.mjs";
import skyway from "./drawings/maps/maps/skyway.mjs";
import type { MapName } from "./save";

/** The maps show the same sixteen levels, so progress carries over from one to the other. */
export const MAPS: Record<MapName, { title: string; idea: string; drawing: object }> = {
	roadtrip: { title: "The Long Way Up", idea: "One winding road to the castle", drawing: roadtrip },
	skyway: { title: "Skyway Islands", idea: "Hop from island to island", drawing: skyway },
};
const TOTAL = 16;
export function mountMap(host: HTMLElement, name: MapName, { from, to, stars, header, card, onWorld, onLand }) {
	/** The level on the card. While Slice walks it is already the next one. */
	let picked = Math.min(to, TOTAL - 1),
		isGone = false,
		timer = 0;
	const map = mount(host, MAPS[name].drawing, {
		won: from,
		stars,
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
		picked = Math.min(to, TOTAL - 1);
		dress();
		onLand();
	};
	if (to > from)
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
		destroy() {
			isGone = true;
			clearTimeout(timer);
			watch.disconnect();
			map.destroy();
		},
	};
}
