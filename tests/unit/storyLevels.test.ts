/** Every level of story mode, its new goals, and what happens to progress from before there were ten worlds. */
import { describe, expect, it, vi } from "vitest";
import {
	BORROWED,
	createRound,
	ENDINGS,
	getKingPhases,
	getProgress,
	isBoss,
	LEVELS,
	type Level,
	type Power,
	WORLDS,
} from "@/story/rules";
import { addWin, END, getReached, isBeaten, OLD_LEVELS, parseSave, readSave } from "@/story/save";

/** The same numbers every time. */
const createRandom = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const find = (id: string) => LEVELS.find((level) => level.id === id) as Level;
const at = (id: string) => LEVELS.findIndex((level) => level.id === id);
const start = (id: string, squad: Power[] = []) => createRound(find(id), squad, { random: () => 0.5 });
const pass = (round: ReturnType<typeof start>, seconds: number) =>
	Array.from({ length: Math.round(seconds * 20) }, () => round.tick(0.05)).flat();

describe("levels", () => {
	it("has ten worlds with five different matches and then a boss", () => {
		expect(LEVELS.length).toBe(60);
		expect(new Set(LEVELS.map(({ id }) => id)).size).toBe(60);
		const sets = WORLDS.map(({ key, power }, world) => {
			const levels = LEVELS.slice(world * 6, world * 6 + 6);
			expect(levels.every((level) => level.world === world && level.id.startsWith(`${key}-`))).toBeTruthy();
			expect(levels.map(isBoss)).toEqual([false, false, false, false, false, true]);
			expect(levels[0]?.gust).toBe(power);
			const shapes = levels.map(({ goal, always }) => `${goal.type}${always ? "!" : ""}`);
			expect(new Set(shapes.slice(0, 5)).size, key).toBe(5);
			return shapes.slice(0, 5).sort().join();
		});
		expect(new Set(sets).size).toBe(10);
	});
	it("has short words", () => {
		for (const { id, name, text } of LEVELS) {
			expect(name.length <= 22, `${id} name`).toBeTruthy();
			expect(text.length <= 80, `${id} text ${text.length}`).toBeTruthy();
		}
	});
	it("always says something about progress", () => {
		for (const { id, goal } of LEVELS) {
			expect(getProgress(find(id), start(id).state)).toBeTruthy();
			if (["find", "hearts", "tug", "wave", "fire", "pile", "card", "ghost"].includes(goal.type))
				expect(ENDINGS[goal.type]).toBeTruthy();
		}
	});
});

describe("new goals", () => {
	it("find: exactly one in every three deals, and at most five deals apart", () => {
		for (let seed = 0; seed < 3000; seed++) {
			const round = createRound(find("eye-find"), [], { random: createRandom(seed) });
			const eyes = Array.from({ length: 30 }, (_, deal) => deal).filter((deal) => round.getWanted(deal) === 7);
			expect(eyes.map((deal) => Math.floor(deal / 3))).toEqual([0, 1, 2]);
			expect(eyes.every((deal, n) => deal - (eyes[n - 1] ?? -1) <= 5)).toBeTruthy();
			for (let deal = 0; deal <= (eyes[2] as number); deal++) round.match();
			expect(round.state.won).toBe(true);
			expect(round.state.mine).toBe(3);
		}
	});
	it("find: the rival needs exactly as many matches as the player", () => {
		for (let seed = 0; seed < 300; seed++) {
			const round = createRound(find("eye-find"), [], { random: createRandom(seed) });
			const last = Math.max(...Array.from({ length: 9 }, (_, deal) => deal).filter((deal) => round.getWanted(deal)));
			let rivals = 0;
			while (round.state.won === null) rivals += round.tick(0.05).filter(({ type }) => type === "rival").length;
			expect(rivals).toBe(last + 1);
		}
	});
	it("hearts: the last wrong tap ends it", () => {
		const round = start("flame-hearts");
		round.miss();
		round.miss();
		expect(round.state.won).toBe(null);
		round.miss();
		expect(round.state.won).toBe(false);
	});
	it("tug: matches pull, wrong taps and the rival pull back", () => {
		const round = start("donut-tug");
		round.match();
		round.miss();
		expect(round.state.push).toBe(0);
		for (let i = 0; i < 3; i++) round.match();
		expect(round.state.won).toBe(true);
	});
	it("wave: three missed waves lose, and a match starts the wait again", () => {
		const round = start("noodle-wave");
		const every = round.state.wave;
		pass(round, every - 0.5);
		round.match();
		expect(round.state.wave).toBe(every);
		const events = pass(round, every * 3 + 1);
		expect(events.filter(({ type }) => type === "wave").length).toBe(3);
		expect(round.state.won).toBe(false);
	});
	it("fire: goes out without matches and wins when time is up", () => {
		const cold = start("flame-fire");
		pass(cold, 30);
		expect(cold.state.won).toBe(false);
		const warm = start("flame-fire");
		for (let i = 0; i < 50 && warm.state.won === null; i++) {
			pass(warm, 1);
			warm.match();
		}
		expect(warm.state.won).toBe(true);
		expect(warm.state.elapsed >= 39.9).toBeTruthy();
	});
	it("pile: grows while you wait, shrinks with a match, topples in the end", () => {
		const round = start("burger-pile"),
			{ symbols } = find("burger-pile");
		while (round.state.stack < 3) round.tick(0.05);
		expect(round.getSize()).toBe(symbols + 3);
		round.match();
		expect(round.state.stack).toBe(1);
		pass(round, 60);
		expect(round.state.won).toBe(false);
	});
	it("card: nothing counts while the card shows, and a wrong tap shows it again", () => {
		const round = start("trick-card"),
			{ time } = round.state;
		round.match();
		expect(round.state.mine).toBe(0);
		pass(round, 1.5);
		expect(round.state.time).toBe(time);
		round.miss();
		expect(round.state.card > 0).toBeTruthy();
		pass(round, 1.6);
		round.match();
		expect(round.state.mine).toBe(1);
	});
	it("ghost: the second lap races the first, and dawdling does not help", () => {
		const run = (first: number, second: number) => {
			const round = start("cherry-twin");
			for (const wait of [first, second])
				for (let i = 0; i < 5; i++) {
					pass(round, wait);
					round.match();
				}
			return round.state.won;
		};
		expect(run(3, 2.4)).toBe(true);
		expect(run(3, 5)).toBe(false);
		expect(run(20, 9)).toBe(false);
	});
	it("a first look comes and goes, and the King's is a different one each time", () => {
		const seen = new Set<string>();
		for (let seed = 0; seed < 80; seed++) {
			const round = createRound(find("king-race"), [], { random: createRandom(seed) });
			for (const event of pass(round, 5)) if (event.type === "gust") seen.add(event.kinds[0] as string);
		}
		expect(seen.size).toBe(BORROWED.length);
		const events = pass(start("donut-race"), 10).map(({ type }) => type);
		expect(events.indexOf("gustEnds") > events.indexOf("gust")).toBeTruthy();
	});
	it("Pile on adds symbols, and Clear out takes some away", () => {
		const round = start("burger-clock", ["clear"]);
		expect(round.getSize()).toBe(find("burger-clock").symbols + 2);
		for (let i = 0; i < 3; i++) round.match();
		round.use(0);
		expect(round.getSize()).toBe(find("burger-clock").symbols);
	});
	it("the King only uses powers that stayed at home, one that hides and one that moves", () => {
		const all: Power[] = ["clear", "clue", "night", ...BORROWED];
		for (const a of all)
			for (const b of all)
				for (const c of all) {
					const squad = [a, b, c];
					const phases = getKingPhases(squad);
					expect(phases.length).toBe(3);
					for (const { kinds } of phases) for (const kind of kinds) expect(!squad.includes(kind)).toBeTruthy();
					expect(new Set(phases[2]?.kinds).size).toBe(2);
				}
	});
	it("a stuck player gets more help each time", () => {
		const level = find("noodle-wave");
		const waits = [0, 1, 4, 9].map((help) => createRound(level, [], { help }).state.wave);
		expect((waits[0] as number) < (waits[1] as number) && (waits[1] as number) < (waits[2] as number)).toBeTruthy();
		expect(waits[2]).toBe(waits[3]);
	});
});

const read = (data: unknown) => parseSave(JSON.stringify(data));
describe("saves", () => {
	it("starts fresh from anything broken", () => {
		const fresh = parseSave(null);
		expect(fresh).toMatchObject({
			stars: {},
			reached: "donut-race",
			stop: "donut-race",
			speed: "easy",
			squad: ["clear"],
		});
		for (const text of [
			"",
			"{",
			"null",
			"[]",
			"7",
			'"x"',
			"[[3,3]]",
			'{"stars":"x","squad":4,"losses":[],"met":{},"map":"moon","stop":{}}',
			'{"stars":[]}',
			'{"stars":null}',
			'{"stars":{"nobody":3,"__proto__":3,"donut-race":"3"}}',
			'{"stars":[null,"3",-1,4,1.5]}',
			'{"reached":7}',
		])
			expect(parseSave(text), text).toEqual(fresh);
	});
	it("moves every old save without anybody going backwards, and gives nobody what they did not win", () => {
		for (let done = 0; done <= 16; done++) {
			const old = {
				stars: Array.from({ length: done }, (_, n) => (n % 3) + 1),
				stop: done,
				met: [0, 1, 2, 3, 4, 5].slice(0, Math.ceil(done / 3)),
				losses: { [done]: 2 },
				speed: "hard",
				squad: ["spin", "clear"],
				map: "skyway",
				open: true,
			};
			const save = read(old),
				next = OLD_LEVELS[done] ?? END;
			// Every star, and not one more
			expect(save.stars).toEqual(Object.fromEntries(old.stars.map((stars, n) => [OLD_LEVELS[n], stars])));
			// The same place on the map, and the same level comes next
			expect(save).toMatchObject({ reached: next, stop: next, speed: "hard", map: "skyway" });
			expect(save.losses).toEqual(done < 16 ? { [OLD_LEVELS[done] as string]: 2 } : {});
			for (const [world, { key }] of WORLDS.entries()) {
				const before = ["donut", "flame", "cherry", "eye", "plant", "king"].indexOf(key);
				// The four new bosses are still to be beaten
				expect(isBeaten(save, world), `${done} ${key}`).toBe(
					before >= 0 && (key === "king" ? done === 16 : done >= before * 3 + 3),
				);
			}
			expect("open" in save).toBe(false);
			expect(read(save)).toEqual(save);
		}
	});
	it("keeps new worlds open behind an old player, and a win there moves nobody", () => {
		const save = read({ stars: Array(9).fill(2), stop: 9 }),
			boss = at("noodle-boss");
		expect(save.reached).toBe("eye-race");
		expect(boss).toBeLessThan(getReached(save));
		addWin(save, boss, 3);
		expect(save).toMatchObject({ reached: "eye-race", stop: "eye-race" });
		expect(isBeaten(save, 2)).toBe(true);
		addWin(save, at("eye-race"), 1);
		expect(save.reached).toBe("eye-find");
		addWin(save, at("king-boss"), 1);
		expect(save.reached).toBe(END);
	});
	it("copes with random old saves", () => {
		const random = createRandom(5);
		const junk = [null, "2", -1, 9, 1.5, {}, [], true, 0, 1, 2, 3, 3, 2, 1];
		const any = () => junk[Math.floor(random() * junk.length)];
		for (let i = 0; i < 3000; i++) {
			const stars = Array.from({ length: Math.floor(random() * 20) }, any);
			const save = read({
				stars,
				met: [any(), any()],
				losses: { 2: any(), x: 1 },
				stop: any(),
				hero: "king",
				squad: any(),
			});
			for (const [n, id] of OLD_LEVELS.entries())
				expect(save.stars[id] ?? 0).toBe([1, 2, 3].includes(stars[n] as number) ? stars[n] : 0);
			expect(save.stop === END || at(save.stop) <= getReached(save)).toBe(true);
			expect(save.hero).toBe(isBeaten(save, 9) ? "king" : "slice");
			expect(read(save)).toEqual(save);
		}
	});
	it("keeps a hero and their outfits, but only a hero this player can choose", () => {
		const outfits = { slice: 1, dizzy: 2, zap: 3, king: "1", nobody: 1, twirl: 2 };
		expect(read({ stars: [3, 3, 1], hero: "dizzy", outfits })).toMatchObject({
			hero: "dizzy",
			outfits: { slice: 1, dizzy: 2, twirl: 2 },
		});
		expect(read({ stars: [3, 3], hero: "dizzy" }).hero).toBe("slice");
		// Passing by a new boss is not beating them
		expect(read({ stars: Array(16).fill(3), hero: "twirl" }).hero).toBe("slice");
		expect(read({ stars: { "noodle-boss": 1 }, hero: "twirl" }).hero).toBe("twirl");
	});
	it("a level that is added later stays open, without stars", () => {
		const { stars } = read({ stars: [3, 3, 3, 3] });
		expect(read({ stars })).toMatchObject({ reached: "flame-row" });
		expect(read({ stars }).stars["donut-tug"]).toBeUndefined();
	});
	it("reads the newest save, and an older one when that is damaged", () => {
		const store: Record<string, string> = {};
		vi.stubGlobal("localStorage", { getItem: (key: string) => store[key] ?? null });
		expect(readSave()).toEqual(parseSave(null));
		store["dobble-go-story:1"] = '{"stars":[1]}';
		expect(readSave().stars["donut-race"]).toBe(1);
		store["dobble-go-story:2"] = '{"stars":[2]}';
		expect(readSave().stars["donut-race"]).toBe(2);
		store["dobble-go-story:3"] = '{"stars":{"donut-r';
		expect(readSave().stars["donut-race"]).toBe(2);
		store["dobble-go-story:3"] = '{"stars":{"donut-race":3}}';
		expect(readSave().stars["donut-race"]).toBe(3);
		vi.unstubAllGlobals();
	});
});
