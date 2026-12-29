import { expect, type Page, test } from "@playwright/test";
import { clickSymbol, getMatch } from "./helpers";

const readSave = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dobble-go-story:1") ?? "{}"));

test("the first level can be won, and the map remembers it", async ({ page }) => {
	// Symbols hold still for real pointer clicks
	await page.addInitScript(() => localStorage.setItem("dobble-go:rotation", "off"));
	await page.goto("/");
	await page.getByRole("link", { name: "Story Mode" }).click();
	await expect(page).toHaveURL(/\/story$/);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Go", { exact: true })).toBeVisible();
	await expect(page.locator(".countdown")).toHaveCount(0);

	for (let turn = 0; turn < 3; turn++) {
		await clickSymbol(page, (await getMatch(page)).match);
	}
	await expect(page.getByText("You did it")).toBeVisible();
	expect((await readSave(page)).stars[0]).toBeGreaterThan(0);

	await page.getByRole("button", { name: "Back to the map" }).click();
	await expect(page.getByText("52 of 97")).toBeVisible();
	await page.getByRole("button", { name: "Home" }).click();
	await expect(page.getByRole("link", { name: "Story Mode" })).toBeVisible();
});

test("later worlds stay locked until the ones before are won", async ({ page }) => {
	await page.goto("/story");
	await expect(page.getByRole("button", { name: "Donut dash" })).toBeEnabled();
	await expect(page.getByRole("button", { name: "Crown castle, locked" })).toBeDisabled();
});
