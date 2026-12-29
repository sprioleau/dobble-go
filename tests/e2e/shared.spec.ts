import { expect, type Page, test } from "@playwright/test";
import type { SharedFormat } from "@/game/settings";
import { startSharedBattle, tapMatch } from "./helpers";

const getScore = (page: Page, seat: number) => page.getByTestId(`score-${seat}`);

const start = async (page: Page, format: SharedFormat) => {
	await page.clock.install();
	await startSharedBattle(page, "easy", undefined, format);
	await page.clock.runFor(4_000);
};
const getDisks = (page: Page) =>
	page
		.locator("button[data-symbol]")
		.evaluateAll((symbols) => symbols.map((symbol) => symbol.getAttribute("data-symbol")).join());

test.describe("teammates", () => {
	test("both find the match before new disks come", async ({ page }) => {
		await start(page, "duoTwo");
		const disks = await getDisks(page);
		await tapMatch(page, 0);
		await page.clock.runFor(1_000);
		await expect(getScore(page, 0)).toHaveText("1");
		await expect(getScore(page, 1)).toHaveText("1");
		expect(await getDisks(page)).toBe(disks);
		// Tapping the same disk again does nothing
		await tapMatch(page, 0);
		await tapMatch(page, 1);
		await page.clock.runFor(100);
		await expect(getScore(page, 0)).toHaveText("2");
		await page.clock.runFor(400);
		expect(await getDisks(page)).not.toBe(disks);
	});

	test("both tapping at the same moment both count", async ({ page }) => {
		await start(page, "duoOne");
		await Promise.all([tapMatch(page, 0), tapMatch(page, 1)]);
		await page.clock.runFor(100);
		await expect(getScore(page, 0)).toHaveText("2");
	});

	test("nobody can freeze the team by walking off", async ({ page }) => {
		await start(page, "duoTwo");
		const disks = await getDisks(page);
		await tapMatch(page, 1);
		await page.clock.runFor(9_000);
		expect(await getDisks(page)).not.toBe(disks);
		await tapMatch(page, 1);
		await page.clock.runFor(100);
		await expect(getScore(page, 1)).toHaveText(/[2-9]/);
	});

	test("win or lose together", async ({ page }) => {
		await start(page, "duoOne");
		for (let turn = 0; turn < 20 && !(await page.getByRole("button", { name: "Rematch" }).count()); turn++) {
			await tapMatch(page, 0);
			await tapMatch(page, 1);
			await page.clock.runFor(500);
		}
		await expect(page.getByRole("heading", { name: "Your team wins!" })).toHaveCount(2);
	});
});

test("rivals with a computer teammate each still race for the point", async ({ page }) => {
	await start(page, "mixed");
	await tapMatch(page, 1);
	await tapMatch(page, 0);
	await page.clock.runFor(100);
	await expect(getScore(page, 1)).toHaveText(/[1-9]/);
	await page.clock.runFor(90_000);
	await expect(page.getByRole("button", { name: "Rematch" })).toHaveCount(2);
});

test.describe("face off", () => {
	test.beforeEach(({ page }) => start(page, "against"));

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
		// A ring and a badge for the attack, on the rival's disk only
		await expect(page.locator('[data-seat="1"] [data-ring]')).toHaveCount(1);
		await expect(page.locator('[data-seat="1"] [data-badge]')).toHaveCount(1);
		await expect(page.locator('[data-seat="0"] [data-ring]')).toHaveCount(0);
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
});
