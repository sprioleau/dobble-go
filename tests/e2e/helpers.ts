import { expect, type Page } from "@playwright/test";

/** Reads the symbol ids shown on the two cards currently in play. */
export async function getCardSymbols(page: Page) {
	const cards = page.getByTestId("card");
	await expect(cards).toHaveCount(2);

	return Promise.all(
		[0, 1].map((index) =>
			cards
				.nth(index)
				.locator("button[data-symbol]")
				.evaluateAll((buttons) => buttons.map((button) => Number(button.getAttribute("data-symbol")))),
		),
	);
}

/** Returns the one symbol both cards share and one symbol that is only on the first card. */
export async function getMatch(page: Page) {
	const [first, second] = await getCardSymbols(page);
	const match = first.find((symbol) => second.includes(symbol));
	const miss = first.find((symbol) => !second.includes(symbol));
	if (match === undefined || miss === undefined) throw new Error("Cards are not a valid Dobble pair");
	return { match, miss };
}

export async function clickSymbol(page: Page, symbol: number, cardIndex = 0) {
	await page.getByTestId("card").nth(cardIndex).locator(`button[data-symbol="${symbol}"]`).click();
}

/** Opens /play with card rotation turned off, so symbols hold still for real pointer clicks. */
export async function startGame(page: Page, query = "difficulty=beginner") {
	await page.goto(`/play?${query}`);
	await page.getByRole("button", { name: "Disable Rotation" }).click();
	await expect(page.getByRole("button", { name: "Enable Rotation" })).toBeVisible();
}

export function readNumber(page: Page, testId: "score" | "remaining-cards" | "remaining-time") {
	return page
		.getByTestId(testId)
		.textContent()
		.then((text) => Number(text?.trim()));
}

/** Plays every card by always picking the matching symbol, alternating between the two cards. */
export async function playToTheEnd(page: Page) {
	let remaining = await readNumber(page, "remaining-cards");
	for (let round = 0; remaining > 0; round++) {
		const { match } = await getMatch(page);
		await clickSymbol(page, match, round % 2);
		remaining -= 1;
		await expect(page.getByTestId("remaining-cards")).toHaveText(String(remaining));
	}
	await expect(page.getByText(/You win!|Time's up!/)).toBeVisible();
}
