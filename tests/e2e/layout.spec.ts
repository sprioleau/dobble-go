import { expect, type Locator, type Page, test } from "@playwright/test";
import { startGame, winTimedGame } from "./helpers";

async function getBox(locator: Locator) {
	const box = await locator.boundingBox();
	if (!box) throw new Error("Not visible");
	return box;
}

/** Every disk sits fully between the header and the bottom bar, and none overlap. */
async function expectDisksInTheClear(page: Page) {
	const header = await getBox(page.locator("header"));
	const footer = await getBox(page.locator("footer"));
	const disks = await Promise.all(
		// The disk is the list item. The spinning face inside it has a larger box
		(
			await page
				.getByRole("listitem")
				.filter({ has: page.getByTestId("card") })
				.all()
		).map(getBox),
	);
	const viewport = page.viewportSize() ?? { width: 0, height: 0 };
	expect(footer.y + footer.height).toBeLessThanOrEqual(viewport.height + 1);
	for (const [index, disk] of disks.entries()) {
		expect(disk.y).toBeGreaterThanOrEqual(header.y + header.height);
		expect(disk.y + disk.height).toBeLessThanOrEqual(footer.y);
		expect(disk.x).toBeGreaterThanOrEqual(0);
		expect(disk.x + disk.width).toBeLessThanOrEqual(viewport.width);
		for (const other of disks.slice(index + 1)) {
			const distance = Math.hypot(disk.x - other.x, disk.y - other.y);
			expect(distance).toBeGreaterThan(disk.width);
		}
	}
}

const SIZES = [
	{ width: 1280, height: 800 },
	{ width: 1024, height: 600 },
	{ width: 390, height: 844 },
	{ width: 390, height: 664 },
	{ width: 360, height: 640 },
];

for (const viewport of SIZES) {
	test.describe(`${viewport.width} x ${viewport.height}`, () => {
		test.use({ viewport });

		for (const game of ["timed/extreme", "unlimited/extreme", "battle/extreme"]) {
			test(`${game} fits`, async ({ page }) => {
				await startGame(page, game);
				await expectDisksInTheClear(page);
			});
		}

		test("no page scrolls sideways, and the home screen fits", async ({ page }) => {
			for (const path of ["/", "/how-to-play", "/leaderboard"]) {
				await page.goto(path);
				const overflow = await page.evaluate(() => document.body.scrollWidth - document.documentElement.clientWidth);
				expect(overflow, path).toBeLessThanOrEqual(0);
			}
			await page.goto("/");
			const last = await getBox(page.getByRole("link", { name: "Leaderboard" }));
			expect(last.y + last.height).toBeLessThanOrEqual(viewport.height);
		});
	});
}

test("the winning screen fits with its form", async ({ page }) => {
	await startGame(page);
	await winTimedGame(page);
	const footer = await getBox(page.locator("footer"));
	const again = await getBox(page.getByRole("button", { name: "Play again" }));
	expect(again.y + again.height).toBeLessThanOrEqual(footer.y);
});
