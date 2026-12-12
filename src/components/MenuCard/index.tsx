"use client";

import useSound from "@/hooks/useSound";
import useSymbolPreloader from "@/hooks/useSymbolPreloader";
import Card from "../Card";

const MENU_CARD = [1, 2, 6, 9, 18, 37];

export default function MenuCard() {
	// Also warms the rest of the symbols while the player is on the menu
	useSymbolPreloader({ 0: MENU_CARD });
	const { play: playLevelUpSound } = useSound("/sounds/level-up.mp3");

	return (
		<Card
			cardIndex={0}
			card={MENU_CARD}
			onSelectSymbol={() => playLevelUpSound()}
			isMenuCard
		/>
	);
}
