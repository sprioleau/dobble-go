import { expect, type Page, test } from "@playwright/test";
import { clickSymbol, getMatch, readNumber, startGame, winTimedGame } from "./helpers";

test.describe("timed", () => {
	test("a correct pick scores a point, blasts confetti and deals a new disk", async ({ page }) => {
		await startGame(page);
		await expect(page.getByTestId("card").first().locator("button[data-symbol]")).toHaveCount(4);
		await expect(page.getByTestId("remaining-cards")).toHaveText("11");
		await clickSymbol(page, (await getMatch(page)).match, 1);
		await expect(page.locator("canvas")).toBeAttached();
		await expect(page.getByTestId("score")).toHaveText("1");
		await expect(page.getByTestId("remaining-cards")).toHaveText("10");
	});

	for (const [difficulty, scoreAfterMiss] of [
		["easy", "1"],
		["medium", "0"],
	] as const) {
		test(`a wrong pick leaves the score at ${scoreAfterMiss} on ${difficulty}`, async ({ page }) => {
			await startGame(page, `timed/${difficulty}`);
			await clickSymbol(page, (await getMatch(page)).match);
			await expect(page.getByTestId("score")).toHaveText("1");
			await clickSymbol(page, (await getMatch(page)).miss);
			await expect(page.getByText(/^(Nope|-1)$/)).toBeAttached();
			await expect(page.getByTestId("score")).toHaveText(scoreAfterMiss);
		});
	}

	test("pause stops the clock and hides the disks", async ({ page }) => {
		await startGame(page);
		await page.getByRole("button", { name: "Pause" }).click();
		await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
		await expect(page.getByTestId("card").first()).toBeHidden();
		const pausedAt = await readNumber(page, "remaining-time");
		await page.waitForTimeout(1_500);
		expect(await readNumber(page, "remaining-time")).toBe(pausedAt);

		await page.keyboard.press("p");
		await expect(page.getByTestId("card").first()).toBeVisible();
		await expect(page.getByTestId("remaining-time")).not.toHaveText(String(pausedAt), { timeout: 3_000 });
	});

	test("winning saves the score to the leaderboard, and play again deals a new game", async ({ page }, testInfo) => {
		const name = `${testInfo.project.name.slice(0, 2)}${testInfo.repeatEachIndex}${Math.floor(Math.random() * 10_000)}`;
		await startGame(page);
		await winTimedGame(page);
		await page.getByPlaceholder("Name").fill(name);
		await page.getByRole("button", { name: "Save", exact: true }).click();
		await expect(page.getByText("Saved to the")).toBeVisible();

		await page.getByRole("button", { name: "Play again" }).click();
		await expect(page.getByTestId("remaining-cards")).toHaveText("11");
		await expect(page.getByTestId("score")).toHaveText("0");

		await page.goto("/leaderboard");
		await expect(page.getByText(new RegExp(name, "i"))).toBeVisible();
	});

	test("the server rejects a score that isn't possible", async ({ page }) => {
		await startGame(page);
		await winTimedGame(page);
		await page.locator('input[name="score"]').evaluate((input: HTMLInputElement) => {
			input.value = "9999";
		});
		await page.getByPlaceholder("Name").fill("Cheat");
		await page.getByRole("button", { name: "Save", exact: true }).click();
		await expect(page.getByRole("alert").filter({ hasText: "That score isn't possible." })).toBeVisible();
	});
});

/** Taps matches through the page itself, faster than a real pointer can travel. Returns taps that landed on the next match. */
const playFast = (page: Page, turns: number, delay = 0) =>
	page.evaluate(
		async ([count, wait]) => {
			let repeats = 0;
			for (let turn = 0; turn < (count ?? 0); turn++) {
				const buttons = [...document.querySelectorAll<HTMLElement>("button[data-symbol]")];
				const pair = buttons.filter(
					(button) => buttons.filter((other) => other.dataset.symbol === button.dataset.symbol).length > 1,
				);
				const target = pair[turn % 2];
				if (!target) return repeats;
				const { x, y, width, height } = target.getBoundingClientRect();
				const point = { clientX: x + width / 2, clientY: y + height / 2 };
				target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, ...point }));
				const under = document.elementFromPoint(point.clientX, point.clientY)?.closest<HTMLElement>("[data-symbol]");
				if (under && document.querySelectorAll(`button[data-symbol="${under.dataset.symbol}"]`).length > 1) repeats++;
				await new Promise((resolve) => setTimeout(resolve, wait));
			}
			return repeats;
		},
		[turns, delay],
	);

test("the next match is never where the last tap was", async ({ page }) => {
	await startGame(page, "timed/extreme");
	expect(await playFast(page, 45)).toBe(0);
});

test("unlimited goes from two disks to three to four, and ends when the clock empties", async ({ page }) => {
	await startGame(page, "unlimited/easy");
	await expect(page.getByTestId("card")).toHaveCount(2);
	expect(await playFast(page, 18)).toBe(0);
	await expect(page.getByTestId("stage")).toHaveText("4");
	await expect(page.getByTestId("card")).toHaveCount(3);
	expect(await playFast(page, 12)).toBe(0);
	await expect(page.getByTestId("card")).toHaveCount(4);

	await expect(page.getByRole("heading", { name: "New best!" })).toBeVisible({ timeout: 28_000 });
	expect(await readNumber(page, "final-score")).toBeGreaterThan(300);
});

test("battle: fast matches attack the rival and win the round", async ({ page }) => {
	await startGame(page, "battle/easy");
	await expect(page.getByTestId("score")).toHaveText("0");
	await playFast(page, 3, 150);
	await expect(page.getByText("You sent")).toBeVisible();
	await playFast(page, 14, 300);
	await expect(page.getByRole("heading", { name: "You win!" })).toBeVisible();
	await page.getByRole("button", { name: "Rematch" }).click();
	await expect(page.getByTestId("score")).toHaveText("0");
});

test("battle: a stronger attack follows a longer combo, and four can play", async ({ page }) => {
	await startGame(page, "battle/easy", "four");
	await expect(page.locator("aside h2")).toHaveCount(3);
	await playFast(page, 6, 120);
	await expect(page.locator("b", { hasText: /^[A-Z].* 2$/ })).toBeVisible();
});

test("battle: the fighter and format are remembered", async ({ page }) => {
	await page.goto("/play/battle/easy");
	await page.getByRole("button", { name: "Fox" }).click();
	await page.getByRole("button", { name: "Cool" }).click();
	await page.getByRole("button", { name: "2 v 2" }).click();
	await page.reload();
	for (const name of ["Fox", "Cool", "2 v 2"]) {
		await expect(page.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
	}
});

test("game sounds ignore an iPhone's silent switch, unless sound is off", async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "audioSession", { value: { type: "auto" } });
	});
	const getSessionType = () =>
		page.evaluate(() => (navigator as Navigator & { audioSession?: { type: string } }).audioSession?.type);
	await startGame(page, "battle/easy");
	await page.mouse.click(5, 300);
	expect(await getSessionType()).toBe("playback");

	await page.getByRole("button", { name: "Mute" }).click();
	await page.mouse.click(5, 300);
	expect(await getSessionType()).toBe("auto");
});
