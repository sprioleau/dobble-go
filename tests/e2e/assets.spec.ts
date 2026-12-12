import { expect, test } from "@playwright/test";
import { clickSymbol, getMatch, startGame } from "./helpers";

const SYMBOL_URL = /\/images\/symbols\/\d+\.svg$/;

test("static assets are cached by the browser", async ({ request }) => {
	for (const path of ["/images/symbols/1.svg", "/images/logo.svg", "/fonts/kid-games.woff2"]) {
		const response = await request.get(path);
		expect(response.ok()).toBe(true);
		expect(response.headers()["cache-control"]).toBe("public, max-age=2592000, stale-while-revalidate=31536000");
	}
});

test("the deck's symbols are preloaded in the page head", async ({ page }) => {
	await page.goto("/play?difficulty=beginner");
	// A 4-symbol deck uses 13 different symbols
	await expect(page.locator('head link[rel="preload"][as="image"][href^="/images/symbols/"]')).toHaveCount(13);
});

test("new cards never wait on a symbol download", async ({ page }) => {
	await startGame(page);
	// Let the idle-time preload of the full symbol set finish
	await expect
		.poll(() =>
			page.evaluate(
				() =>
					performance.getEntriesByType("resource").filter((entry) => /\/images\/symbols\/\d+\.svg$/.test(entry.name))
						.length,
			),
		)
		.toBe(100);

	const requestedDuringPlay: string[] = [];
	page.on("request", (request) => {
		if (SYMBOL_URL.test(new URL(request.url()).pathname)) requestedDuringPlay.push(request.url());
	});

	for (let round = 0; round < 5; round++) {
		const { match } = await getMatch(page);
		await clickSymbol(page, match, round % 2);
		await expect(page.getByTestId("remaining-cards")).toHaveText(String(10 - round));
	}

	expect(requestedDuringPlay).toEqual([]);
});
