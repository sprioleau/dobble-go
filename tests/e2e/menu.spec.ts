import { expect, test } from "@playwright/test";

test("home page shows the main menu", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveTitle(/Dobble Go/i);
	for (const item of ["Start", "Options", "How to Play", "Leaderboard"]) {
		await expect(page.getByRole("navigation").getByText(item, { exact: true })).toBeVisible();
	}
});

test("options carry the chosen difficulty and background into the game", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Options" }).click();

	const dialog = page.locator("dialog[open]");
	await expect(dialog).toBeVisible();
	await dialog.locator("label").nth(1).click(); // Intermediate
	await dialog.locator("label").nth(3).click(); // Blue

	// Both groups keep their own selection
	await expect(dialog.getByRole("radio").nth(1)).toBeChecked();
	await expect(dialog.getByRole("radio").nth(3)).toBeChecked();

	await dialog.getByRole("button", { name: "×" }).click();
	await expect(dialog).toBeHidden();

	await page.getByRole("link", { name: "Start" }).click();
	await expect(page).toHaveURL(/\/play\?difficulty=intermediate&background=blue/);
	await expect(page.locator("main")).toHaveAttribute("data-background", "blue");
	await expect(page.getByTestId("card").first().locator("button[data-symbol]")).toHaveCount(6);
});

test("how to play lists the rules", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("link", { name: "How to Play" }).click();
	await expect(page).toHaveURL(/\/how-to-play$/);
	await expect(page.getByText("Find the symbol that exists on both cards.", { exact: false })).toBeVisible();
});

test("leaderboard shows saved scores from highest to lowest", async ({ page }) => {
	await page.goto("/leaderboard");
	await expect(page.getByText("Leaderboard", { exact: true })).toBeVisible();
	const kira = page.getByText(/Kira/);
	const ada = page.getByText(/Ada/);
	await expect(kira).toBeVisible();
	await expect(ada).toBeVisible();
	const [kiraBox, adaBox] = await Promise.all([kira.boundingBox(), ada.boundingBox()]);
	expect(kiraBox?.y).toBeLessThan(adaBox?.y ?? 0);
});
