import { expect, type Page, test } from "@playwright/test";
import { getMatch } from "./helpers";

/** Taps through the page itself, since the disks keep turning. */
async function tapMatch(page: Page) {
	const { match } = await getMatch(page);
	await page.locator(`button[data-symbol="${match}"]`).first().dispatchEvent("pointerdown", { clientX: 5, clientY: 5 });
}
const getSymbols = (page: Page, selector: string) =>
	page.evaluate(
		(disks) =>
			[...document.querySelectorAll(disks)].map((disk) =>
				[...disk.querySelectorAll<HTMLElement>("[data-symbol]")].map(({ dataset }) => dataset.symbol).join(),
			),
		selector,
	);

test("two people can battle, see each other's disks and have a rematch", async ({ browser }) => {
	const [ada, femi] = await Promise.all([browser.newPage(), browser.newPage()]);
	await ada.goto("/play/battle/easy");
	await expect(ada.getByRole("button", { name: "Computer" })).toBeVisible();
	const invite = ada.getByRole("link", { name: "Online" });
	test.skip((await invite.count()) === 0, "Needs a Convex deployment: set NEXT_PUBLIC_CONVEX_URL");

	await invite.click();
	await ada.getByLabel("Your name").fill("Ada");
	await ada.getByRole("button", { name: "Open a room" }).click();
	const code = await ada.getByTestId("room-code").textContent();

	await femi.goto(`/battle?room=${code}`);
	await femi.getByLabel("Your name").fill("Femi");
	await femi.getByRole("button", { name: `Join ${code}` }).click();
	await expect(ada.getByText("Femi", { exact: true })).toBeVisible();
	await ada.getByRole("button", { name: "I'm ready" }).click();
	await expect(ada.getByText("The battle starts when Femi presses start.")).toBeVisible();
	await expect(femi.getByText("Ada is ready. The battle starts when you press Start battle.")).toBeVisible();
	await femi.getByRole("button", { name: "Start battle" }).click();
	for (const page of [ada, femi]) await expect(page.getByTestId("card").first()).toBeVisible({ timeout: 10_000 });

	for (let turn = 0; turn < 3; turn++) {
		await tapMatch(ada);
		await ada.waitForTimeout(250);
	}
	await expect(femi.getByText("Incoming")).toBeVisible();
	await expect(femi.getByTestId("rival-score")).toHaveText("4");
	await expect
		.poll(async () => getSymbols(femi, "aside li"))
		.toEqual(await getSymbols(ada, "li:has([data-testid=card])"));

	const victory = ada.getByRole("heading", { name: "You win!" });
	await expect(async () => {
		if (!(await victory.isVisible())) await tapMatch(ada);
		await expect(victory).toBeVisible({ timeout: 250 });
	}).toPass({ timeout: 15_000, intervals: [50] });
	await expect(femi.getByRole("heading", { name: "Ada wins" })).toBeVisible();

	await ada.getByRole("button", { name: "I'm ready" }).click();
	await expect(femi.getByText("Ada is ready. The rematch starts when you press Start rematch.")).toBeVisible();
	await femi.getByRole("button", { name: "Start rematch" }).click();
	await expect(ada.getByTestId("card").first()).toBeVisible({ timeout: 10_000 });
	await expect(ada.getByTestId("score")).toHaveText("0");

	await femi.getByRole("link", { name: "Main menu" }).click();
	await expect(ada.getByRole("heading", { name: "You win!" })).toBeVisible();
});
