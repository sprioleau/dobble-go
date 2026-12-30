import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import credits from "@/story/credits.json";
import { canPlay, getFirstPower, getRivalId, HEROES } from "@/story/heroes";
import versions from "@/story/music-versions.json";
import { createRound, LEVELS } from "@/story/rules";
import { parseSave } from "@/story/save";

const at = (id: string) => LEVELS.findIndex((level) => level.id === id);

describe("story heroes", () => {
	it("opens a boss once they are beaten, and gives them Slice as a rival in their own world", () => {
		expect(canPlay("slice", () => false)).toBe(true);
		expect(canPlay("iris", (world) => world < 5)).toBe(false);
		expect(canPlay("iris", (world) => world === 5)).toBe(true);
		expect(getRivalId(0, "dizzy")).toBe("slice");
		expect(getRivalId(1, "dizzy")).toBe("flick");
	});
});

describe("story hero powers", () => {
	const charged = (power: "clue" | "night" | "decree", level = "donut-race") => {
		const round = createRound(LEVELS[at(level)] as (typeof LEVELS)[number], [power], { random: () => 0.5 });
		round.match();
		round.match();
		(round.state.powers[0] as { charge: number }).charge = 3;
		return round;
	};
	const pass = (round: ReturnType<typeof charged>, seconds: number) => {
		for (let i = 0; i < seconds * 20; i++) round.tick(0.05);
	};

	it("starts with Slice, Dot and Hoot, each with a power instead of Slice's", () => {
		expect(HEROES.slice(0, 3).map(({ id }) => id)).toEqual(["slice", "dot", "hoot"]);
		for (const id of ["dot", "hoot"] as const) expect(canPlay(id, () => false)).toBe(true);
		expect((["slice", "dot", "hoot", "king", "dizzy"] as const).map(getFirstPower)).toEqual([
			"clear",
			"clue",
			"night",
			"decree",
			"clear",
		]);
		expect(new Set(HEROES.map(({ power }) => power)).size).toBe(HEROES.length);
		expect(parseSave('{"hero":"dot","squad":["clue"],"outfits":{"dot":2}}')).toMatchObject({
			hero: "dot",
			squad: ["clue"],
			outfits: { dot: 2 },
		});
	});

	it("Dot's clue shows for four seconds", () => {
		const round = charged("clue");
		round.use(0);
		expect(round.state.clue).toBe(4);
		pass(round, 4.1);
		expect(round.state.clue).toBe(0);
	});

	it("Hoot stops the clock for three seconds, and blocks a wind-up", () => {
		const clock = charged("night", "donut-clock"),
			{ time } = clock.state;
		clock.use(0);
		pass(clock, 2.9);
		expect(clock.state.time).toBe(time);
		pass(clock, 1);
		expect(clock.state.time).toBeLessThan(time);

		const battle = charged("night", "donut-boss");
		for (let i = 0; i < 200 && !battle.state.isWarned; i++) battle.tick(0.05);
		expect(battle.use(0)).toContainEqual({ type: "blocked", kinds: ["spin"] });
	});

	it("the King borrows a boss's power", () => {
		const round = charged("decree");
		round.use(0);
		expect(round.state.powers[0]).toMatchObject({ kind: "decree", as: "decoy" });
	});
});

describe("story boss battle", () => {
	const start = () => {
		const round = createRound(LEVELS[at("donut-boss")] as (typeof LEVELS)[number], [], { random: () => 0.5 });
		let events = round.tick(0);
		for (let i = 0; i < 200 && !events.some(({ type }) => type === "warn"); i++) events = round.tick(0.05);
		expect(events).toContainEqual({ type: "warn", kinds: ["spin"] });
		return round;
	};

	it("a match during the wind-up blocks the attack", () => {
		const round = start();
		expect(round.match()).toContainEqual({ type: "blocked", kinds: ["spin"] });
		expect(round.state.attack).toEqual([]);
	});

	it("without a match the attack lands, and matches count double", () => {
		const round = start();
		for (let i = 0; i < 30 && !round.state.attack.length; i++) round.tick(0.05);
		expect(round.state.attack).toEqual([{ kind: "spin", level: 1 }]);
		expect(round.getValue()).toBe(2);
	});
});

describe("story music", () => {
	it("asks for every file by what is in it", () => {
		const files = readdirSync("public/music").filter((name) => /\.(ogg|mp3)$/.test(name));
		expect(Object.keys(versions).sort()).toEqual(files.sort());
		for (const [name, version] of Object.entries(versions))
			expect(
				createHash("sha256")
					.update(readFileSync(`public/music/${name}`))
					.digest("hex")
					.slice(0, 10),
			).toBe(version);
	});

	it.each(Object.entries(credits))("%s has both files, and borrowed music has full credits", (tune, credit) => {
		for (const type of ["ogg", "mp3"]) expect(existsSync(`public/music/${tune}.${type}`)).toBe(true);
		if (credit.licence === "Original") return;
		expect(credit.source).toMatch(/^https:/);
		expect(credit.licence).toMatch(/^(CC BY [34]\.0|CC0)$/);
		const readme = readFileSync("README.md", "utf8");
		expect(readme).toContain(credit.title);
		expect(readme).toContain(credit.source);
	});
});
