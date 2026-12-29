import { expect, test } from "@playwright/test";
import { clickSymbol, getMatch, startGame } from "./helpers";

test("one tap on a mode starts it", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveTitle(/Dobble Go/i);
	await page.getByRole("link", { name: /^Timed/ }).click();
	await expect(page).toHaveURL(/\/play\/timed\/easy$/);
	await expect(page.getByTestId("card")).toHaveCount(2);
});

test("the chosen difficulty applies to every mode and is remembered", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("radio")).toHaveCount(4);
	await page.getByRole("radio", { name: "Hard" }).check();
	for (const mode of ["Timed", "Battle", "Unlimited"]) {
		await expect(page.getByRole("link", { name: new RegExp(`^${mode}`) })).toHaveAttribute(
			"href",
			`/play/${mode.toLowerCase()}/hard`,
		);
	}
	await page.reload();
	await expect(page.getByRole("radio", { name: "Hard" })).toBeChecked();
	await page.getByRole("link", { name: /^Timed/ }).click();
	await expect(page.getByTestId("card").first().locator("button[data-symbol]")).toHaveCount(6);
});

test("links from the first version of the game still work", async ({ page }) => {
	await page.goto("/play?difficulty=intermediate&background=blue");
	await expect(page).toHaveURL(/\/play\/timed\/medium/);
	await page.goto("/play?difficulty=beginner");
	await expect(page).toHaveURL(/\/play\/timed\/easy/);
	expect((await page.goto("/play/timed/impossible"))?.status()).toBe(404);
});

test("how to play explains the modes and every attack", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("link", { name: "How to Play" }).click();
	await expect(page).toHaveURL(/\/how-to-play$/);
	await expect(page.getByText("Two disks always share exactly one symbol.", { exact: false })).toBeVisible();
	await expect(page.getByRole("listitem")).toHaveCount(10);
});

test("leaderboard shows saved scores from highest to lowest", async ({ page }) => {
	await page.goto("/leaderboard");
	await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
	const [kira, ada] = await Promise.all([page.getByText(/Kira/).boundingBox(), page.getByText(/Ada/).boundingBox()]);
	expect(kira?.y).toBeLessThan(ada?.y ?? 0);
});

test("nothing in the game can be selected like text, except what people type", async ({ page }) => {
	const selectAll = () =>
		page.evaluate(() => {
			getSelection()?.selectAllChildren(document.body);
			return getSelection()?.toString().trim();
		});
	await page.goto("/");
	await expect(page.getByRole("radio").first()).toBeVisible();
	expect(await selectAll()).toBe("");
	await startGame(page);
	const { miss } = await getMatch(page);
	await clickSymbol(page, miss);
	expect(await selectAll()).toBe("");
	const userSelect = await page.evaluate(() => {
		const input = document.body.appendChild(document.createElement("input"));
		return getComputedStyle(input).userSelect;
	});
	expect(userSelect).toBe("text");
});

test("the How to Play page scrolls", async ({ page, isMobile }) => {
	test.skip(isMobile, "Playwright has no wheel on mobile browsers");
	await page.goto("/how-to-play");
	await page.mouse.move(400, 300);
	await page.mouse.wheel(0, 400);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
});
