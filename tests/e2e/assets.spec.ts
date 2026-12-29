import { expect, test } from "@playwright/test";
import { clickSymbol, getMatch, startGame } from "./helpers";

test("images are cached for a month, and fingerprinted files forever", async ({ page, request }) => {
	for (const path of ["/images/logo.svg", "/images/tiles/timed.svg"]) {
		const response = await request.get(path);
		expect(response.headers()["cache-control"]).toBe("public, max-age=2592000, stale-while-revalidate=31536000");
	}

	const sounds: string[] = [];
	page.on("response", (response) => {
		if (response.url().endsWith(".mp3")) sounds.push(response.headers()["cache-control"] ?? "");
	});
	await page.goto("/");
	await expect.poll(() => sounds.length).toBeGreaterThanOrEqual(6);
	expect(new Set(sounds)).toEqual(new Set(["public, max-age=31536000, immutable"]));
});

test("nothing is downloaded while playing", async ({ page }) => {
	await startGame(page, "timed/hard");
	await page.waitForLoadState("networkidle");

	const requested: string[] = [];
	page.on("request", (request) => {
		// Symbols are already in memory, and drawing one from there still counts as a request
		const isInMemory = request.url().startsWith("blob:");
		// The browser fetches the tab icon whenever it likes
		if (!isInMemory && !request.url().endsWith("/favicon.svg")) requested.push(request.url());
	});
	for (let turn = 0; turn < 8; turn++) {
		await clickSymbol(page, (await getMatch(page)).match, turn % 2);
		await expect(page.getByTestId("score")).toHaveText(String(turn + 1));
	}
	expect(requested).toEqual([]);
});

test("a new disk is on screen, fully drawn, right after the tap", async ({ page }) => {
	await startGame(page, "timed/hard");
	const wasReady = await page.evaluate(async () => {
		const getMatch = () => {
			const seen = new Map<string, HTMLElement>();
			for (const button of document.querySelectorAll<HTMLElement>("button[data-symbol]")) {
				const id = button.dataset.symbol ?? "";
				if (seen.has(id)) return button;
				seen.set(id, button);
			}
			throw new Error("No match");
		};
		const results: boolean[] = [];
		for (let turn = 0; turn < 10; turn++) {
			const before = [...document.querySelectorAll('[data-testid="card"]')];
			getMatch().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
			// No waiting at all: the next disk has to be there already, with its images decoded
			const images = [...document.querySelectorAll<HTMLImageElement>("button[data-symbol] img")];
			await new Promise(requestAnimationFrame);
			const isDealt = before.filter((disk) => disk.isConnected).length === before.length - 1;
			results.push(isDealt && images.every((image) => image.complete && image.naturalWidth > 0));
		}
		return results;
	});
	expect(wasReady).toEqual(Array(10).fill(true));
});

test("search engines find every page in the sitemap", async ({ page, request }) => {
	const site = "https://dobblego.sprioleau.dev";
	expect(await (await request.get("/robots.txt")).text()).toContain(`Sitemap: ${site}/sitemap.xml`);

	const sitemap = await (await request.get("/sitemap.xml")).text();
	const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
	expect(urls).toContain(`${site}/`);
	for (const url of urls) {
		expect(url.startsWith(`${site}/`)).toBe(true);
		// Battles need a server, which tests run without
		if (url.endsWith("/battle")) continue;
		expect((await request.get(new URL(url).pathname)).status()).toBe(200);
	}

	await page.goto("/");
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${site}/images/social-card.png`);
});
