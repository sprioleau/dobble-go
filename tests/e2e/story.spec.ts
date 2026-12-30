import { expect, type Page, test } from "@playwright/test";
import { clickSymbol, getMatch } from "./helpers";

const readSave = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dobble-go-story:2") ?? "{}"));

test("the first level can be won, and the map remembers it", async ({ page }) => {
	// Symbols hold still for real pointer clicks
	await page.addInitScript(() => localStorage.setItem("dobble-go:rotation", "off"));
	await page.goto("/");
	await page.getByRole("link", { name: "Story Mode" }).click();
	await expect(page).toHaveURL(/\/story$/);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Find 3 matches before your rival does.")).toBeVisible();
	// The ring between two screens has opened
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Go", { exact: true })).toBeVisible();
	await expect(page.locator(".countdown")).toHaveCount(0);

	for (let turn = 0; turn < 3; turn++) {
		await clickSymbol(page, (await getMatch(page)).match);
	}
	await expect(page.getByText("You did it", { exact: true }).last()).toBeVisible();
	await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
	expect((await readSave(page)).stars[0]).toBeGreaterThan(0);
	await expect(page.locator(".wipe")).toHaveCount(0);

	await page.getByRole("button", { name: "Next" }).click();
	await expect(page.getByText("Level 2: Beat the clock")).toBeVisible();
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: "Home" }).click();
	await expect(page.getByRole("link", { name: "Story Mode" })).toBeVisible();
});

test("progress from the first story mode carries over, and the map can be changed", async ({ page }) => {
	await page.addInitScript(() =>
		localStorage.setItem("dobble-go-story:1", JSON.stringify({ stars: [3, 2, 1], speed: "medium", squad: ["spin"] })),
	);
	await page.goto("/story");
	await expect(page.getByText("Level 1: First to 5")).toBeVisible();
	await page.getByRole("button", { name: /^More/ }).click();
	await page.getByRole("button", { name: "Change map" }).click();
	await expect(page.getByRole("button", { name: /The Long Way Up/ })).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: /Skyway Islands/ }).click();
	await expect(page.getByText("Level 1: First to 5")).toBeVisible();
	await page.reload();
	await expect(page.getByText("Level 1: First to 5")).toBeVisible();
	expect(await readSave(page)).toMatchObject({ map: "skyway", stars: [3, 2, 1], speed: "medium" });
});

test("the home screen downloads nothing for story mode, and credits name the musicians", async ({ page }) => {
	const music: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("/music/")) music.push(request.url());
	});
	await page.goto("/");
	await page.waitForLoadState("networkidle");
	expect(music).toEqual([]);
	await page.goto("/story");
	await page.getByRole("button", { name: /^More/ }).click();
	await page.getByRole("button", { name: "Credits", exact: true }).click();
	for (const artist of ["Jan125", "Matthew Pablo"]) await expect(page.getByText(`by ${artist}`)).toBeVisible();
	await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
});
