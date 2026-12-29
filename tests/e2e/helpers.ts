import { expect, type Page } from "@playwright/test";
import { type Format, SHARED_FORMATS, type SharedFormat } from "@/game/settings";

export const getDiskSymbols = (page: Page) =>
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
export async function startGame(page: Page, path = "timed/easy", format: Format = "duel") {
	await page.addInitScript((value) => {
		localStorage.setItem("dobble-go:rotation", "off");
		localStorage.setItem("dobble-go:format", value);
	}, format);
	await page.goto(`/play/${path}`);
	if (path.startsWith("battle")) {
		await page.getByRole("button", { name: "Computer" }).click();
		await page.getByRole("button", { name: "Battle!" }).click();
	}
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

/** Opens a battle for two people at this screen. `onStep` runs on each screen on the way. */
export async function startSharedBattle(
	page: Page,
	difficulty = "easy",
	onStep = async () => {},
	format: SharedFormat = "against",
) {
	await page.goto(`/play/battle/${difficulty}`);
	await page.getByRole("button", { name: "Same screen" }).click();
	const choice = page.getByRole("button", { name: SHARED_FORMATS[format].name });
	await expect(choice).toBeVisible();
	await onStep();
	await choice.click();
	const ready = page.getByRole("button", { name: "Ready" });
	await expect(ready).toHaveCount(2);
	await onStep();
	await ready.first().click();
	await ready.click();
	await expect(page.getByTitle("Pause")).toBeVisible();
}

/** Player `seat` taps the symbol that is on both disks, or one that isn't. Attacks keep symbols moving, so this doesn't aim. */
export const tapMatch = (page: Page, seat: number, isWrong = false) =>
	page.evaluate(
		([player, isMiss]) => {
			const getSymbols = (owner: number) =>
				[...document.querySelectorAll<HTMLElement>(`[data-seat="${owner}"] button[data-symbol]`)].filter(
					({ dataset }) => dataset.symbol,
				);
			const rival = getSymbols(player === 0 ? 1 : 0).map(({ dataset }) => dataset.symbol);
			const target = getSymbols(player as number).find(({ dataset }) => rival.includes(dataset.symbol) !== isMiss);
			const { x, y, width, height } = (target as HTMLElement).getBoundingClientRect();
			target?.dispatchEvent(
				new PointerEvent("pointerdown", { bubbles: true, clientX: x + width / 2, clientY: y + height / 2 }),
			);
		},
		[seat, isWrong] as const,
	);
