import { expect, type Page, test } from "@playwright/test";
import { playToTheEnd, startGame } from "./helpers";

type Box = { x: number; y: number; width: number; height: number };

function overlaps(a: Box, b: Box) {
	return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

async function boxOf(page: Page, selector: string) {
	const box = await page.locator(selector).first().boundingBox();
	if (!box) throw new Error(`${selector} is not visible`);
	return box;
}

async function expectNothingCovered(page: Page, selectors: string[]) {
	const buttons = await boxOf(page, "aside");
	for (const selector of selectors) {
		const elements = page.locator(selector);
		for (let index = 0; index < (await elements.count()); index++) {
			const box = await elements.nth(index).boundingBox();
			if (box) expect(overlaps(buttons, box), `game buttons cover ${selector}`).toBe(false);
		}
	}
}

async function expectInfoBarOnScreen(page: Page) {
	const viewport = page.viewportSize();
	const bar = await boxOf(page, "footer");
	expect(bar.y + bar.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 12);
}

async function expectWithinViewportWidth(page: Page, selector: string) {
	const viewport = page.viewportSize();
	const box = await boxOf(page, selector);
	expect(box.x).toBeGreaterThanOrEqual(-1);
	expect(box.x + box.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);
}

test("the game buttons never cover the cards", async ({ page }) => {
	await page.goto("/play?difficulty=intermediate");
	// The card's circle is its container; the spinning list inside has a larger box
	await expectNothingCovered(page, ['[data-testid="card"] >> xpath=..']);
	await expectInfoBarOnScreen(page);
});

test("the game over screen fits and the game buttons leave its buttons clear", async ({ page }) => {
	await startGame(page);
	await playToTheEnd(page);

	// The game buttons stay at the side and may overlap the name field a little, but never a button
	await expectNothingCovered(page, ["form button", "main > div > button"]);
	await expectWithinViewportWidth(page, "main p");
	await expectWithinViewportWidth(page, 'input[name="name"]');
	await expectInfoBarOnScreen(page);
});

test.describe("short screens", () => {
	test.use({ viewport: { width: 360, height: 640 } });

	test("both cards and the info bar fit without scrolling", async ({ page }) => {
		await page.goto("/play?difficulty=intermediate");
		const cards = page.locator('[data-testid="card"] >> xpath=..');
		await expect(cards).toHaveCount(2);
		const lastCard = await cards.nth(1).boundingBox();
		const bar = await boxOf(page, "footer");
		expect((lastCard?.y ?? 0) + (lastCard?.height ?? 0)).toBeLessThanOrEqual(bar.y);
		await expectInfoBarOnScreen(page);
	});
});

test.describe("narrow phones", () => {
	test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

	test("the game buttons never cover the cards", async ({ page }) => {
		await page.goto("/play?difficulty=intermediate");
		await expectNothingCovered(page, ['[data-testid="card"] >> xpath=..']);
	});
});
