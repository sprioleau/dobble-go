import { describe, expect, it } from "vitest";
import { parseNotes, SONGS } from "@/game/songs";
import { WORLDS } from "@/story/rules";

describe("songs", () => {
	it.each(Object.entries(SONGS))("%s fills every bar with notes that can be played", (_, song) => {
		const bars = song.chords.length;
		for (const row of [song.bass, song.melody]) {
			expect(row.split("|")).toHaveLength(bars);
			expect(parseNotes(row)).toHaveLength(bars * 8);
			for (const note of parseNotes(row)) expect(note).toMatch(/^([A-G]#?[1-6]|[-.])$/);
		}
		for (const chord of song.chords) for (const note of chord.split(" ")) expect(note).toMatch(/^[A-G]#?[1-6]$/);
		for (const drum of [song.kick, song.snare, song.hat]) expect(drum).toMatch(/^[x.]{16}$/);
	});

	it("gives each story world its own tune", () => {
		expect(new Set(WORLDS.map(({ song }) => song)).size).toBe(WORLDS.length);
	});
});
