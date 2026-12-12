import { expect, test } from "@playwright/test";
import { clickSymbol, getMatch, playToTheEnd, readNumber, startGame } from "./helpers";

test("beginner cards have 4 symbols and share exactly one", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	await expect(page.getByTestId("card").first().locator("button[data-symbol]")).toHaveCount(4);
	await getMatch(page);
	await expect(page.getByTestId("remaining-cards")).toHaveText("11");
	await expect(page.getByTestId("score")).toHaveText("0");
});

test("a correct pick scores a point and deals a new card", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	const { match } = await getMatch(page);
	await clickSymbol(page, match, 1);
	await expect(page.getByTestId("score")).toHaveText("1");
	await expect(page.getByTestId("remaining-cards")).toHaveText("10");
});

test("a wrong pick is free on beginner", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	const { match } = await getMatch(page);
	await clickSymbol(page, match);
	await expect(page.getByTestId("score")).toHaveText("1");

	const { miss } = await getMatch(page);
	await clickSymbol(page, miss);
	await expect(page.getByTestId("score")).toHaveText("1");
	await expect(page.getByTestId("remaining-cards")).toHaveText("10");
});

test("a wrong pick costs a point on intermediate", async ({ page }) => {
	await startGame(page, "difficulty=intermediate");
	const { match } = await getMatch(page);
	await clickSymbol(page, match);
	await expect(page.getByTestId("score")).toHaveText("1");

	const { miss } = await getMatch(page);
	await clickSymbol(page, miss);
	await expect(page.getByTestId("score")).toHaveText("0");
});

test("pause stops the timer and hides the cards", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	await expect(page.getByTestId("card")).toHaveCount(2);

	await page.getByRole("button", { name: "Pause" }).click();
	await expect(page.getByText("Paused")).toBeVisible();
	await expect(page.getByTestId("card")).toHaveCount(0);
	const pausedAt = await readNumber(page, "remaining-time");
	await page.waitForTimeout(2_000);
	expect(await readNumber(page, "remaining-time")).toBe(pausedAt);

	await page.getByRole("button", { name: "Play" }).click();
	await expect(page.getByTestId("card")).toHaveCount(2);
	await expect(page.getByTestId("remaining-time")).not.toHaveText(String(pausedAt), { timeout: 3_000 });
});

test("invalid query params fall back to defaults instead of crashing", async ({ page }) => {
	const response = await page.goto("/play?difficulty=expert&background=nope");
	expect(response?.status()).toBe(200);
	await expect(page.locator("main")).toHaveAttribute("data-background", "orange");
	await expect(page.getByTestId("card").first().locator("button[data-symbol]")).toHaveCount(4);
});

test("winning a game saves the score to the leaderboard", async ({ page }, testInfo) => {
	// Names are 3-8 characters; keep them unique across projects and repeats
	const name = `${testInfo.project.name.slice(0, 2)}${testInfo.repeatEachIndex}${testInfo.workerIndex}${Math.floor(Math.random() * 1000)}`;

	await startGame(page, "difficulty=beginner");
	await playToTheEnd(page);
	await expect(page.getByText(/You win! Score: \d+/)).toBeVisible();

	await page.getByPlaceholder("Name").fill(name);
	await page.getByRole("button", { name: "Save & Restart" }).click();

	// Restarting deals a fresh game
	await expect(page.getByTestId("remaining-cards")).toHaveText("11");
	await expect(page.getByTestId("score")).toHaveText("0");

	await page.goto("/leaderboard");
	await expect(page.getByText(new RegExp(name, "i"))).toBeVisible();
});

test("restart after a win deals a new game", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	await playToTheEnd(page);
	await page.getByRole("button", { name: "Restart", exact: true }).click();
	await expect(page.getByTestId("card")).toHaveCount(2);
	await expect(page.getByTestId("remaining-cards")).toHaveText("11");
	await expect(page.getByTestId("score")).toHaveText("0");
});

test("the server rejects a score that isn't possible", async ({ page }) => {
	await startGame(page, "difficulty=beginner");
	await playToTheEnd(page);

	// Simulate a player tampering with the hidden score field
	await page.locator('input[name="score"]').evaluate((input: HTMLInputElement) => {
		input.value = "9999";
	});
	await page.getByPlaceholder("Name").fill("Cheat");
	await page.getByRole("button", { name: "Save & Restart" }).click();

	await expect(page.getByRole("alert").filter({ hasText: "That score isn't possible." })).toBeVisible();
	await expect(page.getByText(/You win!/)).toBeVisible();

	await page.goto("/leaderboard");
	await expect(page.getByText(/Cheat/i)).toHaveCount(0);
});
