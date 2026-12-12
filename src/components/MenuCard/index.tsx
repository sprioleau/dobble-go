"use client";

import useSound from "@/hooks/useSound";
import Card from "../Card";

export default function MenuCard() {
	const { play: playLevelUpSound } = useSound("/sounds/level-up.mp3");

	return (
		<Card
			cardIndex={0}
			card={[1, 2, 6, 9, 18, 37]}
			onSelectSymbol={() => playLevelUpSound()}
			isMenuCard
		/>
	);
}
