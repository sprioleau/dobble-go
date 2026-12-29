import { describe, expect, it } from "vitest";
import { describeRoom } from "@/lib/waiting";

let screens = 0;
const person = (name: string, changes = {}) => ({
	name,
	character: { animal: "panda", look: "classic" } as const,
	team: 0,
	screen: ++screens,
	isReady: false,
	isAway: false,
	hasLeft: false,
	...changes,
});
const describeFor = (players: ReturnType<typeof person>[], me = 0, isTeamGame = false) =>
	describeRoom({ me, players, isTeamGame });
const ready = { isReady: true };

describe("what the waiting room says", () => {
	it("asks for a friend when nobody else is here", () => {
		const { text, button } = describeFor([person("Ada")]);
		expect(text).toContain("Share the code");
		expect(button).toBeUndefined();
	});

	it("tells the last person that their tap starts the battle", () => {
		expect(describeFor([person("Ada"), person("Femi", ready)])).toMatchObject({
			text: "Femi is ready. The battle starts when you press Start battle.",
			button: "Start battle",
		});
	});

	it("tells whoever is ready who they are waiting for", () => {
		expect(describeFor([person("Ada", ready), person("Femi")]).text).toBe(
			"You're ready! The battle starts when Femi presses start.",
		);
		expect(describeFor([person("Ada", ready), person("Femi"), person("Kira")]).text).toContain("Femi and Kira");
	});

	it("tells everybody when a team has nobody to play against", () => {
		expect(describeFor([person("Ada"), person("Femi")], 0, true).text).toContain("same team");
	});

	it("still asks for a friend when two people share this screen", () => {
		expect(describeFor([person("Ada", { screen: 0 }), person("Ada 2", { screen: 0 })], 0, true).text).toContain(
			"Share the code",
		);
	});

	it("explains why rivals at one screen need even teams", () => {
		const players = [person("Ada", { screen: 0 }), person("Ada 2", { screen: 0, team: 1 }), person("Femi")];
		expect(describeFor(players, 0, true).text).toContain("even teams");
		expect(describeFor([...players, person("Kira", { team: 1 })], 0, true).button).toBe("I'm ready");
	});

	it("offers to go on without somebody who is away", () => {
		expect(describeFor([person("Ada", ready), person("Femi", ready), person("Kira", { isAway: true })])).toMatchObject({
			text: "Kira is away. You can start without them.",
			button: "Start battle",
		});
	});
});
