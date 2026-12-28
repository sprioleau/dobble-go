import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Format } from "@/game/settings";
import { startGame, winTimedGame } from "./helpers";

async function getBox(locator: Locator) {
	const box = await locator.boundingBox();
	if (!box) throw new Error("Not visible");
	return box;
}

/** Every disk sits fully on screen, below the header, clear of the bottom bar, and none overlap. */
async function expectDisksInTheClear(page: Page, { width, height, notch }: Size) {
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
	const side = notch?.side ?? 0;
	for (const [index, disk] of disks.entries()) {
		expect(disk.y).toBeGreaterThanOrEqual(header.y + header.height);
		expect(disk.y + disk.height).toBeLessThanOrEqual(height - (notch?.bottom ?? 0));
		expect(disk.x).toBeGreaterThanOrEqual(side);
		expect(disk.x + disk.width).toBeLessThanOrEqual(width - side);
		// On a phone held sideways the bar is at the top or the side instead
		const isBeside = footer.x + footer.width <= disk.x || footer.y + footer.height <= disk.y;
		expect(isBeside || disk.y + disk.height <= footer.y, "clear of the bar").toBe(true);
		for (const other of disks.slice(index + 1)) {
			const distance = Math.hypot(disk.x - other.x, disk.y - other.y);
			expect(distance).toBeGreaterThan(disk.width);
		}
	}
}

type Size = { name: string; width: number; height: number; notch?: { top: number; bottom: number; side: number } };
/** What's left of each screen once the browser has taken its share. "app" fills the whole phone, notch and all. */
const SIZES: Size[] = [
	{ name: "iPhone in Safari", width: 402, height: 695 },
	{ name: "iPhone as an app", width: 402, height: 874, notch: { top: 62, bottom: 34, side: 0 } },
	{ name: "small iPhone", width: 375, height: 548 },
	{ name: "iPhone sideways", width: 874, height: 353, notch: { top: 0, bottom: 21, side: 62 } },
	{ name: "small Android", width: 360, height: 640 },
	{ name: "iPad", width: 820, height: 1106 },
	{ name: "iPad sideways", width: 1180, height: 746 },
	{ name: "short laptop", width: 1024, height: 600 },
	{ name: "laptop", width: 1440, height: 789 },
	{ name: "desktop", width: 1920, height: 970 },
];

async function setNotch(page: Page, { notch }: Size) {
	if (!notch) return;
	const { top, bottom, side } = notch;
	const devtools = await page.context().newCDPSession(page);
	await devtools.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, bottom, left: side, right: side } });
}

/** Every link, button and field is on screen, clear of the notch and home bar, without scrolling. */
async function expectControlsInTheClear(page: Page, { width, height, notch }: Size) {
	const { top, bottom, side } = notch ?? { top: 0, bottom: 0, side: 0 };
	const controls = page.locator("main").locator("a, button:not([data-symbol]), input:not([type=hidden])");
	for (const control of await controls.filter({ visible: true }).all()) {
		const box = await getBox(control);
		const name = await control.evaluate((element) => element.textContent || element.getAttribute("name"));
		expect(box.x, `${name} left`).toBeGreaterThanOrEqual(side);
		expect(box.y, `${name} top`).toBeGreaterThanOrEqual(top);
		expect(box.x + box.width, `${name} right`).toBeLessThanOrEqual(width - side);
		expect(box.y + box.height, `${name} bottom`).toBeLessThanOrEqual(height - bottom);
	}
}

const GAMES: [string, Format?][] = [
	["timed/extreme"],
	["unlimited/extreme"],
	["battle/extreme", "duel"],
	["battle/extreme", "four"],
	["battle/extreme", "outnumbered"],
];

for (const size of SIZES) {
	test.describe(size.name, () => {
		test.use({ viewport: { width: size.width, height: size.height } });
		test.beforeEach(({ page }) => setNotch(page, size));

		for (const [game, format] of GAMES) {
			test(`${game} ${format ?? ""} fits`, async ({ page }) => {
				await startGame(page, game, format);
				await expectDisksInTheClear(page, size);
				await expectControlsInTheClear(page, size);
			});
		}

		test("the home screen fits, and no page scrolls sideways", async ({ page }) => {
			for (const path of ["/", "/how-to-play", "/leaderboard"]) {
				await page.goto(path);
				const overflow = await page.evaluate(() => document.body.scrollWidth - document.documentElement.clientWidth);
				expect(overflow, path).toBeLessThanOrEqual(0);
			}
			await page.goto("/");
			await expectControlsInTheClear(page, size);
		});

		test("the results and paused screens fit without scrolling", async ({ page }) => {
			await startGame(page);
			await page.keyboard.press("p");
			await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
			await expectControlsInTheClear(page, size);
			await page.keyboard.press("p");
			await winTimedGame(page);
			await expectControlsInTheClear(page, size);
		});

		test("choosing a fighter fits without scrolling", async ({ page }) => {
			await page.goto("/play/battle/easy");
			await expect(page.getByRole("button", { name: "Battle!" })).toBeVisible();
			await expectControlsInTheClear(page, size);
		});

		test("the end of a battle fits without scrolling", async ({ page }) => {
			await page.clock.install();
			await startGame(page, "battle/extreme", "pairs");
			await page.clock.runFor(100_000);
			await expect(page.getByRole("button", { name: "Rematch" })).toBeVisible();
			await expectControlsInTheClear(page, size);
		});
	});
}

test("the rival's disks have the same space on every side", async ({ page }) => {
	for (const viewport of [
		{ width: 402, height: 695 },
		{ width: 820, height: 1106 },
		{ width: 1440, height: 789 },
	]) {
		await page.setViewportSize(viewport);
		await startGame(page, "battle/easy");
		const gaps = await page.locator("aside ul").evaluate((well) => {
			const outer = well.getBoundingClientRect();
			const [first, second] = [...well.children].map((disk) => disk.getBoundingClientRect());
			if (!first || !second) throw new Error("No disks");
			return [
				first.left - outer.left,
				first.top - outer.top,
				outer.bottom - first.bottom,
				second.left - first.right,
				outer.right - second.right,
			];
		});
		expect(Math.max(...gaps) - Math.min(...gaps), `${gaps}`).toBeLessThan(2);
		expect(Math.min(...gaps)).toBeGreaterThan(8);
	}
});
