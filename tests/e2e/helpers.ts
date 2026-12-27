import { expect, type Page } from "@playwright/test";

const getDiskSymbols = (page: Page) =>
	page
		.getByTestId("card")
		.evaluateAll((disks) =>
			disks.map((disk) =>
				[...disk.querySelectorAll("button[data-symbol]")].map((button) => Number(button.getAttribute("data-symbol"))),
			),
		);

/** Returns the one symbol that is on two disks, and one that isn't. */
export async function getMatch(page: Page) {
	await expect(page.getByTestId("card").first()).toBeVisible();
	const symbols = (await getDiskSymbols(page)).flat();
	const matches = [...new Set(symbols.filter((symbol, index) => symbols.indexOf(symbol) !== index))];
	const miss = symbols.find((symbol) => !matches.includes(symbol));
	const [match] = matches;
	if (match === undefined || matches.length !== 1 || miss === undefined)
		throw new Error("The disks don't have one match");
	return { match, miss };
}

export async function clickSymbol(page: Page, symbol: number, copy = 0) {
	await page.locator(`button[data-symbol="${symbol}"]`).nth(copy).click();
}

/** Opens a game with rotation turned off, so symbols hold still for real pointer clicks. */
export async function startGame(page: Page, path = "timed/easy") {
	await page.addInitScript(() => localStorage.setItem("dobble-go:rotation", "off"));
	await page.goto(`/play/${path}`);
	await expect(page.getByTestId("card").first()).toBeVisible();
}

export const readNumber = async (page: Page, testId: string) => Number(await page.getByTestId(testId).textContent());

/** Plays a Timed game to the end by always picking the matching symbol. */
export async function winTimedGame(page: Page) {
	let remaining = await readNumber(page, "remaining-cards");
	for (let turn = 0; remaining > 0; turn++) {
		await clickSymbol(page, (await getMatch(page)).match, turn % 2);
		remaining -= 1;
		await expect(page.getByTestId("remaining-cards")).toHaveText(String(remaining));
	}
	await expect(page.getByRole("heading", { name: "You win!" })).toBeVisible();
}
