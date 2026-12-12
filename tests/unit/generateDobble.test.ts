import { describe, expect, it } from "vitest";
import { DIFFICULTIES, GAME_OPTIONS } from "@/constants/gameOptions";
import generateDobble from "@/utils/generateDobble";
import getDuplicateItems from "@/utils/getDuplicateItems";

describe("generateDobble", () => {
	it.each(DIFFICULTIES)("builds a valid deck for %s", (difficulty) => {
		const symbolsPerCard = GAME_OPTIONS.DIFFICULTY[difficulty].SYMBOLS_PER_CARD;
		const { deck, totalSymbolCount } = generateDobble({ symbolsPerCard });
		const cards = Object.values(deck);

		// A Dobble deck with n symbols per card has n^2 - n + 1 cards
		expect(cards).toHaveLength(symbolsPerCard ** 2 - symbolsPerCard + 1);
		expect(totalSymbolCount).toBe(cards.length);

		for (const card of cards) {
			expect(card).toHaveLength(symbolsPerCard);
			expect(new Set(card).size).toBe(symbolsPerCard);
			for (const symbol of card) {
				// Symbols map to /images/symbols/1.svg ... 100.svg
				expect(symbol).toBeGreaterThanOrEqual(0);
				expect(symbol).toBeLessThan(100);
			}
		}

		// Every pair of cards shares exactly one symbol
		for (let i = 0; i < cards.length; i++) {
			for (let j = i + 1; j < cards.length; j++) {
				expect(getDuplicateItems([...cards[i], ...cards[j]])).toHaveLength(1);
			}
		}
	});

	it("has enough image transforms for every symbol on a card", () => {
		for (const difficulty of DIFFICULTIES) {
			const { SYMBOLS_PER_CARD, IMAGE_TRANSFORMS } = GAME_OPTIONS.DIFFICULTY[difficulty];
			expect(IMAGE_TRANSFORMS.length).toBeGreaterThanOrEqual(SYMBOLS_PER_CARD);
		}
	});
});

describe("getDuplicateItems", () => {
	it("returns the items that appear more than once", () => {
		expect(getDuplicateItems([1, 2, 3, 2])).toEqual([2]);
		expect(getDuplicateItems([1, 2, 3])).toEqual([]);
	});
});
