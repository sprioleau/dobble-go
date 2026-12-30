import { expect, type Page, test } from "@playwright/test";
import { clickSymbol, getDiskSymbols, getMatch, readNumber, startGame, winTimedGame } from "./helpers";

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

	test("no disk stays for more than two matches, even for somebody who always taps the same one", async ({ page }) => {
		await startGame(page);
		const seen: string[][] = [];
		for (let match = 0; match < 7; match++) {
			seen.push((await getDiskSymbols(page)).map((symbols) => [...symbols].sort((a, b) => a - b).join()));
			await clickSymbol(page, (await getMatch(page)).match, 1);
			await expect(page.getByTestId("score")).toHaveText(String(match + 1));
		}
		for (const [index, disks] of seen.entries()) {
			for (const disk of disks) expect(seen[index + 2] ?? []).not.toContain(disk);
		}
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
	await page.getByRole("button", { name: "Computer" }).click();
	await page.getByRole("button", { name: "Fox" }).click();
	await page.getByRole("button", { name: "Cool" }).click();
	await page.getByRole("button", { name: "2 v 2" }).click();
	await page.reload();
	await page.getByRole("button", { name: "Computer" }).click();
	for (const name of ["Fox", "Cool", "2 v 2"]) {
		await expect(page.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
	}
});

test("battle: somebody beaten in story mode can fight, and the others are locked shadows", async ({ page }) => {
	await page.addInitScript(() =>
		localStorage.setItem("dobble-go-story:2", JSON.stringify({ stars: [3, 3, 3], stop: 3, met: [0] })),
	);
	await page.goto("/play/battle/easy");
	await page.getByRole("button", { name: "Computer" }).click();
	const locked = page.getByRole("button", { name: /^Locked/ });
	await expect(locked.first()).toHaveAttribute("aria-disabled", "true");
	await locked.first().focus();
	await expect(locked.first()).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.getByText("Beat them in story mode to play as them")).toBeVisible();
	await expect(page.getByRole("button", { name: "Panda" })).toHaveAttribute("aria-pressed", "true");

	await page.getByRole("button", { name: "Dizzy" }).click();
	await page.getByRole("button", { name: "Roller derby" }).click();
	await page.getByRole("button", { name: "Battle!" }).click();
	const face = page.locator('[data-cast="dizzy"] img').first();
	await expect(face).toBeVisible();
	expect(await face.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

	await page.reload();
	await page.getByRole("button", { name: "Computer" }).click();
	for (const name of ["Dizzy", "Roller derby"])
		await expect(page.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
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

type Sounds = { contexts: AudioContext[]; started: number };
type SoundWindow = typeof window & { sounds: Sounds };

/** Keeps track of what the page plays, and can put its sound in the state an iPhone leaves it in after a call. */
async function trackSounds(page: Page) {
	await page.addInitScript(() => {
		const sounds: Sounds = { contexts: [], started: 0 };
		(window as unknown as SoundWindow).sounds = sounds;
		window.AudioContext = class extends AudioContext {
			readonly clock = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, "currentTime")?.get;
			frozenAt?: number;
			constructor(options?: AudioContextOptions) {
				super(options);
				sounds.contexts.push(this);
			}
			get currentTime() {
				return this.frozenAt ?? this.clock?.call(this) ?? 0;
			}
		};
		// Buffers have a start of their own, separate from oscillators
		for (const { prototype } of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
			const { start } = prototype;
			prototype.start = function (this: AudioScheduledSourceNode, ...when: number[]) {
				if (this.context instanceof AudioContext) sounds.started++;
				start.apply(this, when as [number]);
			};
		}
	});
	const read = () =>
		page.evaluate(() => {
			const { contexts, started } = (window as unknown as SoundWindow).sounds;
			return { opened: contexts.length, running: contexts.filter(({ state }) => state === "running").length, started };
		});
	return {
		read,
		freeze: () =>
			page.evaluate(() => {
				const context = (window as unknown as SoundWindow).sounds.contexts.at(-1);
				if (context) Object.assign(context, { frozenAt: context.currentTime });
			}),
		setHidden: (isHidden: boolean) =>
			page.evaluate((value) => {
				Object.defineProperty(document, "hidden", { value, configurable: true });
				document.dispatchEvent(new Event("visibilitychange"));
			}, isHidden),
	};
}

const getStarted = async (sounds: Awaited<ReturnType<typeof trackSounds>>) => (await sounds.read()).started;

test("battle music comes back after a phone leaves the sound dead", async ({ page }) => {
	const sounds = await trackSounds(page);
	await startGame(page, "battle/easy");
	await expect(page.getByTestId("count")).toBeHidden({ timeout: 8000 });
	await expect.poll(() => getStarted(sounds)).toBeGreaterThan(10);
	expect((await sounds.read()).running).toBe(1);

	await page.mouse.click(5, 300);
	await sounds.freeze();
	await page.mouse.click(5, 300);
	await page.waitForTimeout(1100);
	const { opened, started } = await sounds.read();
	await page.mouse.click(5, 300);
	await expect.poll(async () => (await sounds.read()).opened).toBe(opened + 1);
	await expect.poll(() => getStarted(sounds)).toBeGreaterThan(started + 10);
	expect((await sounds.read()).running).toBe(1);
});

test("menu music stops while nobody can see the page", async ({ page }) => {
	const sounds = await trackSounds(page);
	await page.goto("/");
	await page.mouse.click(5, 5);
	await expect.poll(() => getStarted(sounds)).toBeGreaterThan(0);
	expect((await sounds.read()).running).toBe(1);

	await sounds.setHidden(true);
	await expect.poll(async () => (await sounds.read()).running).toBe(0);
	const { started } = await sounds.read();

	await sounds.setHidden(false);
	await expect.poll(() => getStarted(sounds)).toBeGreaterThan(started);
	await expect.poll(async () => (await sounds.read()).running).toBe(1);
});
