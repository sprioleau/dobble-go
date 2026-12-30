import { expect, type Page, test } from "@playwright/test";
import { clickSymbol, getMatch } from "./helpers";

const readSave = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dobble-go-story:3") ?? "{}"));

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
	// "Go" itself is on screen for half a second, which a busy machine can miss
	await expect(page.getByTestId("card").first()).toBeVisible();
	await expect(page.locator(".countdown")).toHaveCount(0);

	for (let turn = 0; turn < 3; turn++) {
		await clickSymbol(page, (await getMatch(page)).match);
	}
	await expect(page.getByText("You did it", { exact: true }).last()).toBeVisible();
	await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
	expect((await readSave(page)).stars["donut-race"]).toBeGreaterThan(0);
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
	await expect(page.getByRole("button", { name: /Open every level|Lock levels/ })).toHaveCount(0);
	await page.getByRole("button", { name: "Change map" }).click();
	await expect(page.getByRole("button", { name: /The Long Way Up/ })).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: /Skyway Islands/ }).click();
	// The other map is downloaded first
	await expect(page.locator('[data-map="skyway"] .m5-taps')).toBeAttached();
	await expect(page.getByText("Level 1: First to 5")).toBeVisible();
	await page.reload();
	await expect(page.getByText("Level 1: First to 5")).toBeVisible();
	expect(await readSave(page)).toMatchObject({
		map: "skyway",
		stars: { "donut-race": 3, "donut-clock": 2, "donut-boss": 1 },
		reached: "flame-race",
		speed: "medium",
	});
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
	for (const artist of ["Jan125", "Matthew Pablo", "null-painter-error"])
		await expect(page.getByText(`by ${artist}`)).toBeVisible();
	await expect(page.getByRole("link", { name: "CC BY 4.0" }).first()).toBeVisible();
});

/** Wins the first boss battle, with one match left to make. Everything after it is the same for every player. */
async function winFirstBoss(page: Page) {
	await page.addInitScript(() => {
		localStorage.setItem("dobble-go:rotation", "off");
		if (!localStorage.getItem("dobble-go-story:2"))
			localStorage.setItem("dobble-go-story:2", JSON.stringify({ stars: [3, 3], stop: 2, met: [0] }));
	});
	await page.goto("/story");
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByRole("heading", { name: /Dizzy/ })).toBeVisible();
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.locator(".countdown")).toHaveCount(0);
	const skip = page.getByRole("button", { name: "Skip" });
	for (let turn = 0; turn < 40 && !(await page.locator(".cinema, .stage[data-over]").count()); turn++) {
		try {
			await clickSymbol(page, (await getMatch(page)).match);
		} catch {
			// The battle is over
			break;
		}
	}
	await expect(skip).toBeVisible({ timeout: 10_000 });
	const box = await skip.boundingBox();
	expect(box?.height).toBeGreaterThanOrEqual(43);
	expect(box?.width).toBeGreaterThanOrEqual(43);
	await expect(page.locator(".wipe")).toHaveCount(0);
}

test("a cutaway and a power-up can be skipped, by button or with Escape, and the win still counts", async ({
	page,
}) => {
	test.setTimeout(60_000);
	await winFirstBoss(page);
	const before = await readSave(page);
	await page.getByRole("button", { name: "Skip" }).click();
	await expect(page.locator(".reward")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByText("Flame camp", { exact: true }).first()).toBeVisible();
	const after = await readSave(page);
	expect(after.stars).toEqual(before.stars);
	expect(after).toMatchObject({ stop: "flame-race", met: ["donut"] });
});

test("a beaten boss can be the hero, in an outfit, and the choice is kept", async ({ page }) => {
	await page.addInitScript(() => {
		if (!localStorage.getItem("dobble-go-story:2"))
			localStorage.setItem("dobble-go-story:2", JSON.stringify({ stars: [3, 3, 3], stop: 3, met: [0] }));
	});
	await page.goto("/story");
	await page.getByRole("button", { name: /^Your hero: Slice/ }).click();
	await page
		.getByRole("button", { name: /^Locked/ })
		.first()
		.click();
	await expect(page.getByText("Beat the Flame camp boss to play as them")).toBeVisible();
	await page.getByRole("button", { name: "Dizzy", exact: true }).click();
	await page.getByRole("button", { name: "Roller derby" }).click();
	await expect(page.getByRole("button", { name: "Roller derby" })).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: "Let's go" }).click();
	await expect(page.getByRole("button", { name: /^Your hero: Dizzy/ })).toBeVisible();
	await page.reload();
	await expect(page.getByRole("button", { name: /^Your hero: Dizzy/ })).toBeVisible();
	expect(await readSave(page)).toMatchObject({ hero: "dizzy", outfits: { dizzy: 1 } });
});

test("Dot can be the hero from the start, and Dot's clue circles the match", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("dobble-go:rotation", "off"));
	await page.goto("/story");
	await page.getByRole("button", { name: /^Your hero: Slice/ }).click();
	await page.getByRole("button", { name: "Dot", exact: true }).click();
	await expect(page.getByText("Circles the match on one disk")).toBeVisible();
	await page.getByRole("button", { name: "Let's go" }).click();
	await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
	// The second half of a double tap is ignored on a new screen
	await page.waitForTimeout(300);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Find 3 matches before your rival does.")).toBeVisible();
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: /^Back/ }).click();
	await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
	await expect(page.getByRole("button", { name: /^Your hero: Dot/ })).toBeVisible();
	// The second level needs seven matches, so there is time for a power
	await page.evaluate(() => {
		const save = JSON.parse(localStorage.getItem("dobble-go-story:3") ?? "{}");
		localStorage.setItem(
			"dobble-go-story:3",
			JSON.stringify({ ...save, stars: { "donut-race": 3 }, reached: "donut-clock", stop: "donut-clock" }),
		);
	});
	await page.reload();
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Find 7 matches before time runs out.")).toBeVisible();
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.locator(".countdown")).toHaveCount(0);
	for (let turn = 0; turn < 3; turn++) await clickSymbol(page, (await getMatch(page)).match);
	await page.locator('[data-use="0"][data-state="ready"]').dispatchEvent("click");
	await expect(page.locator("[data-clue]")).toHaveCount(1);
	expect(Number(await page.locator("[data-clue]").getAttribute("data-symbol"))).toBe((await getMatch(page)).match);
});

test("a double tap presses one button, and a quick tap elsewhere still counts", async ({ page }) => {
	await page.goto("/story");
	const hero = page.getByRole("button", { name: /^Your hero: Slice/ });
	await hero.waitFor();
	const tap = (selector: string) =>
		page.evaluate((target) => {
			const element = document.querySelector<HTMLElement>(target)!;
			const box = element.getBoundingClientRect();
			const at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
			element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, ...at }));
		}, selector);
	await hero.click();
	await tap("[data-locked]");
	await expect(page.getByText("Beat the Donut Dash boss to play as them")).toBeVisible();
	const back = page.locator('[data-do="back"]');
	const box = (await back.boundingBox())!;
	await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
	// The map has its own button there, which would leave story mode
	await page.waitForTimeout(500);
	await expect(page).toHaveURL(/\/story$/);
	await expect(hero).toBeVisible();
});

test("the clock is a ring that follows the time, and the number never moves the line beside it", async ({ page }) => {
	test.setTimeout(60_000);
	await page.addInitScript(() =>
		localStorage.setItem("dobble-go-story:2", JSON.stringify({ stars: [3], stop: 1, met: [], speed: "medium" })),
	);
	await page.goto("/story");
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.getByText("Find 7 matches before time runs out.")).toBeVisible();
	await expect(page.locator(".wipe")).toHaveCount(0);
	await page.getByRole("button", { name: "Play", exact: true }).click();
	await expect(page.locator(".countdown")).toHaveCount(0);

	const read = () =>
		page.locator(".clock").evaluate((clock) => ({
			x: clock.getBoundingClientRect().x,
			share: Number(getComputedStyle(clock).getPropertyValue("--time")),
			seconds: Number(clock.querySelector(".time")?.textContent),
			fill: getComputedStyle(clock.querySelector(".ring") as Element).backgroundImage,
		}));
	const LIMIT = 19;
	const seen = [await read()];
	for (const seconds of [16, 13]) {
		await expect.poll(async () => (await read()).seconds, { timeout: 20_000 }).toBeLessThanOrEqual(seconds);
		seen.push(await read());
	}
	for (const [index, { x, share, seconds, fill }] of seen.entries()) {
		expect(x).toBe(seen[0]?.x);
		expect(Math.ceil(share * LIMIT - 0.01)).toBe(seconds);
		expect(fill).toContain("conic-gradient");
		if (index) {
			expect(share).toBeLessThan(seen[index - 1]?.share ?? 0);
			expect(fill).not.toBe(seen[index - 1]?.fill);
		}
	}

	// It waits while the game does
	await page.getByRole("button", { name: "Pause" }).click();
	const held = await read();
	await page.waitForTimeout(1200);
	expect(await read()).toEqual(held);
	// Every number there can be, from the widest to the narrowest
	const places = await page.locator(".clock").evaluate((clock) => {
		const time = clock.querySelector(".time") as HTMLElement;
		return Array.from({ length: 101 }, (_, number) => {
			time.textContent = String(number);
			return clock.getBoundingClientRect().x;
		});
	});
	expect(new Set(places)).toEqual(new Set([held.x]));
	await page.getByRole("button", { name: "Keep going" }).click();
	await expect.poll(async () => (await read()).share, { timeout: 10_000 }).toBeLessThan(held.share);
});
