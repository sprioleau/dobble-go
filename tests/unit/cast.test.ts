import { existsSync, readdirSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CAST, getCastFace, getCastMember, getShadowFace } from "@/game/cast";
import { type Character, isCastName, isSamePerson, LOOKS } from "@/game/characters";
import { getComputerPlayers } from "@/game/settings";

const getFile = (url: string) => `public${url.split("?")[0]}`;

describe("the story cast in battles", () => {
	it("has a picture for every outfit and mood, and a shadow for everybody who has to be beaten", () => {
		for (const { id, world, outfits } of CAST) {
			expect(isCastName(id), id).toBe(true);
			expect(outfits, id).toHaveLength(LOOKS.length);
			for (const look of LOOKS)
				for (const mood of ["calm", "hurt", "happy"] as const)
					expect(existsSync(getFile(getCastFace(id, look, mood))), `Run pnpm faces: ${id} ${look} ${mood}`).toBe(true);
			if (world !== undefined) expect(existsSync(getFile(getShadowFace(id))), id).toBe(true);
		}
		expect(readdirSync("public/images/cast").length).toBeGreaterThanOrEqual(CAST.length * 9);
	});

	it("knows nobody from a newer version, and tells people apart by who is shown", () => {
		expect(getCastMember("burger9")).toBeUndefined();
		expect(isCastName("<svg>")).toBe(false);
		const slice: Character = { animal: "panda", look: "classic", cast: "slice" };
		expect(isSamePerson(slice, { animal: "fox", look: "cool", cast: "slice" })).toBe(true);
		expect(isSamePerson(slice, { animal: "panda", look: "classic" })).toBe(false);
		// The panda behind Slice is only for older versions, so a computer panda may still play
		expect(getComputerPlayers("easy", 4, [slice]).map(({ name }) => name)).toContain("Bamboo");
	});
});

describe("the saved fighter", () => {
	let saved: Record<string, string>;
	beforeEach(() => {
		saved = {};
		vi.resetModules();
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => saved[key] ?? null,
			setItem: (key: string, value: string) => {
				saved[key] = value;
			},
		});
	});

	it("remembers somebody from the cast, and still reads what older versions saved", async () => {
		const { preferences } = await import("@/game/preferences");
		saved["dobble-go:character"] = "fox-cool";
		expect(preferences.getCharacter()).toEqual({ animal: "fox", look: "cool" });
		preferences.setCharacter({ animal: "fox", look: "battle", cast: "hoot" });
		expect(saved["dobble-go:character"]).toBe("fox-battle-hoot");
		expect(preferences.getCharacter()).toEqual({ animal: "fox", look: "battle", cast: "hoot" });
	});
});
