import { expect, type Page, test } from "@playwright/test";
import { startSharedBattle, tapMatch } from "./helpers";

const getScore = (page: Page, seat: number) => page.getByTestId(`score-${seat}`);

test.beforeEach(async ({ page }) => {
	await page.clock.install();
	await startSharedBattle(page);
	await page.clock.runFor(4_000);
});

test("the first tap scores, and a later one doesn't count", async ({ page }) => {
	await tapMatch(page, 1);
	await tapMatch(page, 0);
	await page.clock.runFor(100);
	await expect(getScore(page, 1)).toHaveText("1");
	await expect(getScore(page, 0)).toHaveText("0");

	// Both get new disks, and the other player can win the next one
	await page.clock.runFor(1_000);
	await tapMatch(page, 0);
	await page.clock.runFor(100);
	await expect(getScore(page, 0)).toHaveText("1");
});

test("a wrong tap costs a point and freezes only that player", async ({ page }) => {
	await tapMatch(page, 0);
	await page.clock.runFor(1_000);
	await tapMatch(page, 0, true);
	await page.clock.runFor(100);
	await expect(getScore(page, 0)).toHaveText("0");
	await tapMatch(page, 0);
	await page.clock.runFor(100);
	await expect(getScore(page, 0)).toHaveText("0");
	await tapMatch(page, 1);
	await page.clock.runFor(100);
	await expect(getScore(page, 1)).toHaveText("1");
});

test("three matches in a row attack the rival, and a big lead wins", async ({ page }) => {
	for (let match = 0; match < 3; match++) {
		await tapMatch(page, 0);
		await page.clock.runFor(1_000);
	}
	await page.clock.runFor(1_000);
	await expect(page.locator('[data-seat="1"] [data-attacks]')).toHaveAttribute(
		"data-attacks",
		/spin|jitter|wiggle|swap/,
	);
	for (let match = 0; match < 14 && !(await page.getByText("You win!").count()); match++) {
		await tapMatch(page, 0);
		await page.clock.runFor(1_000);
	}
	await expect(page.getByRole("region", { name: "Player 1" }).getByRole("heading")).toHaveText("You win!");
	await expect(page.getByRole("region", { name: "Player 2" }).getByRole("heading")).toHaveText("Next time!");
	// The buttons ignore taps at first, because fingers are still busy
	await page.clock.runFor(1_000);
	await page.getByRole("button", { name: "Rematch" }).first().click();
	await expect(getScore(page, 0)).toHaveText("0");
});

test("each player has keys at a computer", async ({ page, isMobile }) => {
	test.skip(isMobile, "Phones have no keyboard");
	const press = (seat: number, keys: string) =>
		page
			.locator(`[data-seat="${seat}"] button[data-symbol]`)
			.evaluateAll(
				(symbols, rival) => symbols.findIndex((symbol) => rival.includes(symbol.getAttribute("data-symbol"))),
				rivals[seat],
			)
			.then((index) => page.keyboard.press(keys[index] as string));
	const rivals = await Promise.all(
		[1, 0].map((seat) =>
			page
				.locator(`[data-seat="${seat}"] button[data-symbol]`)
				.evaluateAll((symbols) => symbols.map((symbol) => symbol.getAttribute("data-symbol"))),
		),
	);
	await press(1, "yuiohjkl");
	await page.clock.runFor(100);
	await expect(getScore(page, 1)).toHaveText("1");
});
