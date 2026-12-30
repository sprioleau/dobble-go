import { ATTACKS, type AttackKind, getBadgeSvg } from "@/game/attacks";
import { getComboPitch, loadEffects, playEffect, playIncoming } from "@/game/audio";
import type { Point } from "@/game/deal";
import { setSymbolPool } from "@/game/deal";
import { preferences } from "@/game/preferences";
import { createPressure } from "@/game/pressure";
import { addSymbols, createSymbolImage, loadSymbols } from "@/game/symbols";
import { getAhead, whenIdle } from "./ahead";
import { type Actor, cost, forgetFrames, isStill, learnMoves, onFrame, uniq, warmUp } from "./anim";
import { BOSSES, dress, FACE, face, figure, LANDS, onMap, RIGS, sym, towards } from "./cast";
import CREDITS from "./credits.json";
import * as StageFx from "./drawings/cast/fx/stagefx.mjs";
import { BOSS_IDS, canPlay, getFirstPower, getHero, getRivalId, HEROES, type HeroId } from "./heroes";
import { BURST, ICONS, star } from "./icons";
import { mountMap } from "./map";
import { loadMap, MAPS } from "./maps";
import {
	duck,
	holdTune,
	loadStarts,
	music,
	playStart,
	preload,
	refreshSound,
	setTune,
	setTuneStrain,
	startMusic,
	type Tune,
} from "./music";
import {
	Board,
	boo,
	celebrate,
	cheer,
	clearEffects,
	cutIn,
	FILM_IDS,
	Film,
	loadFilms,
	loadLevel,
	REVEAL,
	revealFx,
	SCENES,
	SHADOWS,
	Stage,
	showPoints,
	TURN,
	warmWorld,
} from "./parts";
import { JUMPS, SIDES } from "./reach";
import { addWin, END, getPassed, getReached, isBeaten as isBeatenIn, type MapName, readSave, writeSave } from "./save";
import "./story.scss";
import { findMatch } from "@/game/deal";
import { getClockLevel } from "@/game/tension";
import { drawMeter, getRing } from "./meter";
import {
	createRound,
	ENDINGS,
	getKingPhases,
	isBoss,
	LEVELS,
	type Level,
	type Power,
	type Round,
	SHUFFLE_CALM,
	type Speed,
	WORLDS,
} from "./rules";
import { getMoment } from "./tension";

/** The badges can turn up on the disks. They come after the game's own 100 symbols. */
let badgeSymbols: number[] | undefined;

/**
 * Runs story mode inside `app` until the returned function is called. `onHome` leaves for the home screen.
 * Like the board, it draws outside React because it changes every frame.
 */
export function startStory(app: HTMLElement, onHome: () => void) {
	const page = app.parentElement ?? document.body;
	const controller = new AbortController();
	const { signal } = controller;
	const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = app) =>
		root.querySelector<T>(selector)!;

	const $$ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = app) =>
		root.querySelector<T>(selector);

	/* What is remembered on this device */
	const save = readSave();
	const store = () => writeSave(save);
	const getStars = (level: number) => save.stars[LEVELS[level]!.id] ?? 0;
	const isDone = (level: number) => getStars(level) > 0;
	/** The level that comes next. It stays on the last one when everything has been played. */
	const current = () => Math.min(getReached(save), LEVELS.length - 1);
	const isOpen = (level: number) => level <= getReached(save);
	const KING = WORLDS.length - 1;
	const isBeaten = (world: number) => isBeatenIn(save, world);
	/**
	 * The tune of each world, one line for each. Dizzy's battle has another, and the King has one for before and one
	 * for the fight. The four newest worlds borrow a tune until theirs are in public/music.
	 */
	const TUNES: Record<string, Tune> = {
		donut: "rink",
		flame: "camp",
		noodle: "noodle",
		cherry: "orchard",
		studio: "studio",
		eye: "light",
		burger: "burger",
		trick: "trick",
		plant: "power",
		king: "castle",
	};
	const tuneOf = (world: number) => TUNES[WORLDS[world]!.key]!;
	const tuneBefore = (index: number): Tune => {
		const { world } = LEVELS[index]!;
		return world === KING ? "castle-arrive" : tuneOf(world);
	};
	const tuneFor = (index: number): Tune => {
		const level = LEVELS[index]!;
		return level.world === 0 && isBoss(level) ? "rink-boss" : tuneOf(level.world);
	};

	/* The symbols that are back. The King took most of them, and every level brings some home. */
	const DRINKS = [22, 23, 24];
	const ORDER = Array.from({ length: 100 }, (_, index) => (index * 37) % 100).filter(
		(symbol) => !DRINKS.includes(symbol),
	);
	/** Every match that is passed brings one back, so that all of them are there for the King. */
	const START = ORDER.length - LEVELS.filter((level) => !isBoss(level)).length;
	const BADGES = WORLDS.slice(0, KING).map(({ power }) => power as AttackKind);
	const countBack = () => START + LEVELS.slice(0, getReached(save)).filter((level) => !isBoss(level)).length;
	/** `squad`: whose buttons are on the screen. Their badges stay off the disks, so that "tap to match" never looks like "tap to use". */
	function updatePool(squad: Power[] = [], wanted: number[] = []) {
		badgeSymbols ??= addSymbols(
			BADGES.map((kind) =>
				getBadgeSvg(kind).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" '),
			),
		);
		const badges = BADGES.flatMap((kind, world) =>
			isBeaten(world) && !squad.includes(kind) ? (badgeSymbols?.[world] ?? []) : [],
		);
		setSymbolPool([...new Set([...ORDER.slice(0, countBack()), ...wanted, ...badges])]);
	}

	const getPowers = (): Power[] => [
		getFirstPower(save.hero),
		...WORLDS.slice(0, KING).flatMap(({ power }, world) => (isBeaten(world) ? [power] : [])),
	];
	const WHO = Object.fromEntries(HEROES.map(({ id, power }) => [power, id])) as Record<Power, HeroId>;
	const NAMES = Object.fromEntries(HEROES.map(({ name, power }) => [power, name])) as Record<Power, string>;
	const CAST: readonly string[] = BOSS_IDS;
	/** What each power does to whoever it lands on. */
	const CLIP = {
		spin: "hitSpin",
		blink: "hitBlink",
		wiggle: "hitSpin",
		swap: "hitSwap",
		decoy: "hitSwap",
		crowd: "hitSpotlight",
		shuffle: "hitSwap",
		spotlight: "hitSpotlight",
		jitter: "hitJitter",
	} as Record<string, string>;
	/** A boss stays a shadow until the battle with them, on every screen. */
	const isHidden = (world: number) => !isBeaten(world) && !save.met.includes(WORLDS[world]!.key);
	const getCast = (world: number) =>
		isHidden(world) ? `${CAST[world]!}-shadow` : (getRivalId(world, save.hero) as string);
	const getRival = (world: number) =>
		isHidden(world) ? "Your rival" : getRivalId(world, save.hero) === "slice" ? "Slice" : WORLDS[world]!.bossName;
	/** The hero, in what they wear. */
	const getOutfit = (id: HeroId = save.hero) => save.outfits[id] ?? 0;
	const getHeroRig = () => dress(save.hero, getOutfit());
	const heroFace = (mood = "calm") => face(save.hero, mood, getOutfit());
	/** A teammate's face. The hero looks the same everywhere. */
	const teamFace = (kind: Power, mood?: string) => (WHO[kind] === save.hero ? heroFace(mood) : face(WHO[kind]!, mood));
	/** The rival, who is Slice when the hero is this world's boss. */
	const isSwapped = (world: number) => getRivalId(world, save.hero) === "slice" && !isHidden(world);
	const getName = (level: (typeof LEVELS)[number]) =>
		isBoss(level) && isHidden(level.world)
			? "Boss battle"
			: isSwapped(level.world)
				? level.name.replace(WORLDS[level.world]!.bossName, "Slice")
				: level.name;
	/** Puts somebody else in the sentence, at the start of it as well. */
	const callThem = (text: string, bossName: string, name: string) =>
		text
			.replace(new RegExp(`(^|[.] )${bossName}`), `$1${name[0]!.toUpperCase()}${name.slice(1)}`)
			.replace(new RegExp(bossName, "i"), name)
			.replace("He keeps", "They keep");
	const getText = (level: (typeof LEVELS)[number]) => {
		const { bossName } = WORLDS[level.world]!;
		if (isSwapped(level.world)) return callThem(level.text, bossName, "Slice");
		if (!isHidden(level.world)) return level.text;
		if (isBoss(level))
			return level.slots
				? "This boss uses the powers you leave behind, so pick your three with care."
				: level.text.replace(/ to [^.]+\./, " to a mystery rival.");
		return callThem(level.text, bossName, "your rival");
	};
	const MYSTERY = '<i class="badge mystery" role="img" aria-label="a surprise">?</i>';
	const DOES = {
		clear: "Clears some wrong symbols",
		clue: "Circles the match on one disk",
		night: "Everybody else sleeps for 3 seconds",
		decree: "Borrows a surprise power",
		spin: "Spins a rival",
		blink: "Makes a rival blink",
		wiggle: "Makes a rival wiggle",
		swap: "Muddles a rival",
		decoy: "Gives a rival fakes",
		crowd: "Piles symbols on a rival",
		shuffle: "Shuffles a rival's disks",
		spotlight: "Dims a rival's lights",
		jitter: "Shakes a rival",
	} as Record<Power, string>;

	const TIPS = {
		clear: "Some wrong symbols go away.",
		clue: "The magnifier circles the match on one disk.",
		night: "Everybody else falls asleep for 3 seconds.",
		decree: "The King borrows a surprise power.",
	} as Record<Power, string>;

	const badge = (kind: Power, level = 1) => `<i class="badge">${getBadgeSvg(kind as AttackKind, level)}</i>`;
	/** The sign on a power button: a dark round button with a coloured ring, so it is never taken for a symbol on a disk. */
	const chip = (kind: Power) => {
		const art = getBadgeSvg(kind as AttackKind);
		return `<i class="chip" style="--tint:${/<polygon[^>]*fill="([^"]+)"/.exec(art)?.[1] ?? "#fff"}">${art.replace(/<polygon[^>]*>/, "")}</i>`;
	};
	const word = (text: string, extra = "") => `<span class="word ${extra}">${text}</span>`;
	const stars = (count: number) =>
		`<span class="stars" role="img" aria-label="${count} of 3 stars">${[0, 1, 2].map((n) => `<i>${star(n < count)}</i>`).join("")}</span>`;
	const soundButton = () =>
		`<button class="tool" data-do="sound" aria-label="Sound" aria-pressed="${preferences.isSoundOn()}">${ICONS.sound}</button>`;
	const header = (middle: string, tools = "") =>
		`<header><button class="tool round" data-do="map" aria-label="Back to the map">${ICONS.back}</button><div class="middle">${middle}</div><div class="tools">${tools}${soundButton()}</div></header>`;

	/** The screens are designed for a phone about 390 x 844. Smaller and bigger windows scale the whole thing. */
	/** `w` and `h`: the window. `col`: the part of it a phone would show. `play`: how wide the table is. */
	const size = { w: 390, h: 844, col: 390, play: 390 };
	const isWide = () => size.w > size.col + 1;
	let refit: (() => void) | undefined;
	function fitWindow() {
		// The map lays itself out for every screen, so it gets the whole window
		const isMap = Boolean(app.querySelector(":scope > .map"));
		const width = isMap ? innerWidth : Math.min(innerWidth, innerHeight * 0.62);
		const zoom = isMap ? 1 : Math.min(width / 380, innerHeight / 740);
		size.w = innerWidth / zoom;
		size.h = innerHeight / zoom;
		size.col = width / zoom;
		size.play = Math.max(size.col, Math.min(size.w, (app.querySelector('[data-goal="fake"]') ? 1330 : 900) / zoom));
		const side = (size.w - (app.querySelector(":scope > .play") ? size.play : size.col)) / 2;
		app.style.setProperty("--side", `${isMap || side < 0.5 ? 0 : side}px`);
		app.dataset.wide = String(!isMap && isWide());
		Object.assign(app.style, { zoom: String(zoom), width: `${size.w}px`, height: `${size.h}px` });
		page.dataset.sideways = String(innerHeight < 480 && innerWidth > innerHeight);
		refit?.();
	}
	addEventListener("resize", fitWindow, { signal });

	let round: Play | undefined;
	/** Whatever is moving on this screen. */
	let stop: (() => void) | undefined;
	let shown = "",
		lastTap = { at: 0, x: 0, y: 0, screen: "" };
	/** How many screens there have been, so that something that took a while never replaces a newer one. */
	let screens = 0;
	/** Goes on once what a screen needs has been downloaded, which is at once when it is here. */
	function when(need: Promise<unknown> | undefined, next: () => void) {
		if (!need) {
			next();
			return;
		}
		const from = screens;
		const wait = document.createElement("div");
		// Its style keeps it out of sight for the first 300 ms
		wait.className = "waiting";
		wait.innerHTML = word("Loading");
		app.append(wait);
		need.then(
			() => {
				if (from === screens && !signal.aborted) next();
			},
			() => {
				if (from !== screens || signal.aborted) return;
				wait.innerHTML = `<button class="go" type="button">${word("Try again")}</button>`;
				wait.classList.add("failed");
				$("button", wait).onclick = () => location.reload();
			},
		);
	}
	/** Everything for a cutaway or a power-up screen. */
	const getFilms = (ids: string[]) => loadLevel()?.then(() => loadFilms(ids)) ?? loadFilms(ids);
	// The second half of a double tap must not press whatever the next screen has in that place
	app.addEventListener(
		"click",
		(event) => {
			// Only a second tap on the same spot counts: a quick tap somewhere else is meant
			const isRepeat =
				event.timeStamp - lastTap.at < 350 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30;
			if (event.detail > 0 && !round && isRepeat && lastTap.screen !== shown) {
				event.stopPropagation();
				event.preventDefault();
				return;
			}
			lastTap = { at: event.timeStamp, x: event.clientX, y: event.clientY, screen: shown };
		},
		{ capture: true, signal },
	);
	function show(html: string) {
		screens++;
		round?.destroy();
		round = undefined;
		stop?.();
		stop = refit = undefined;
		clearEffects();
		app.innerHTML = html;
		const name = app.firstElementChild!.className;
		shown = name;
		fitWindow();
	}
	/** Puts a world behind this screen, with actors standing right under `.big`. */
	function setStage(world: number, cast: (stage: Stage) => void) {
		const stage = new Stage(world);
		app.prepend(stage.element);
		cast(stage);
		const big = $(".big");
		refit = () => {
			const bottom = big.offsetTop + big.offsetHeight;
			stage.fit(size.w, size.h, bottom - 16, size.col);
			const h = Math.min(270, (big.offsetHeight - 14) * 1.04) / stage.scale;
			for (const actor of stage.actors) {
				const place = (actor as unknown as { at: At }).at;
				const tall = h * (place.k ?? 1) * (TALL[(actor.rig as { id: string }).id] ?? 1);
				actor.put({
					x: place.edge
						? edgeX(stage, tall, place.edge, ["king", "twins"].includes((actor.rig as { id: string }).id) ? 0.56 : 0.55)
						: place.x,
					y: 306,
					h: tall,
					flip: place.flip,
				});
			}
		};
		refit();
		const end = onFrame((seconds) => stage.update(seconds));
		stop = () => {
			end();
			stage.destroy();
		};
		return stage;
	}
	type At = {
		x: number;
		k?: number;
		flip?: number /** Stands as near to this side as fits. */;
		edge?: "left" | "right";
	};
	/** Where somebody `h` tall has to stand to be wholly on the screen, arms and all. */
	const edgeX = (stage: Stage, h: number, edge: "left" | "right", wide = 0.47) => {
		const reach = (size.col / 2 - 6) / stage.scale - h * wide;
		return edge === "left" ? 195 - reach : 195 + reach;
	};
	/** Some are bigger than the rest in their own drawing. */
	const TALL: Record<string, number> = { king: 0.88, patty: 0.92, ace: 0.92 };
	/** The hero on a screen, looking to the right. */
	const placeHero = (stage: Stage, at: At) => {
		const actor = stage.add(getHeroRig(), { x: at.x, y: 306, h: 150 });
		return Object.assign(actor, { at: { ...at, flip: towards(save.hero, 1) } });
	};
	/** The rival, looking to the left. */
	const placeRival = (stage: Stage, world: number, at: At) =>
		place(stage, getCast(world), { ...at, flip: isSwapped(world) ? -1 : 1 });
	const place = (stage: Stage, id: string, at: At) => {
		const actor = stage.add((RIGS as Record<string, unknown>)[id], { x: at.x, y: 306, h: 150 });
		return Object.assign(actor, { at });
	};

	/* The map */
	let mapHops = 0;
	/** Writes the speed, the sound and the card again, without a new map. */
	let dressMap: (() => void) | undefined;
	/** Takes the hero to the levels that were added behind the player. */
	let catchUp: (() => void) | undefined;
	function showMap() {
		setTune("map");
		const at = getReached(save),
			passed = getPassed(save);
		if (passed === undefined) save.catchUp = undefined;
		/** The level that was passed over where the hero is now. */
		const getSide = () => (save.catchUp ? passed : undefined);
		const total = LEVELS.reduce((sum, _, index) => sum + getStars(index), 0);
		show(`<div class="screen map"></div>`);
		const map = mountMap($(".map"), save.map, {
			from:
				save.stop === END
					? at
					: Math.min(
							at,
							Math.max(
								0,
								LEVELS.findIndex(({ id }) => id === save.stop),
							),
						),
			to: at,
			side: getSide(),
			stars: total,
			heroRig: onMap(getHeroRig()),
			heroFlip: towards(save.hero, 1),
			isWon: isDone,
			bosses: Object.fromEntries(
				LANDS.map(({ key }: { key: string }, world: number) => [
					key,
					onMap((RIGS as Record<string, unknown>)[getRivalId(world, save.hero)]),
				]),
			),
			bossFlip: (world: number) => (getRivalId(world, save.hero) === "slice" ? -1 : 1),
			header(ui: HTMLElement) {
				const speed = $('[data-do="speed"]', ui),
					sound = $('[data-do="sound"]', ui);
				speed.textContent = { easy: "Easy", medium: "Medium", hard: "Hard" }[save.speed];
				speed.setAttribute("aria-label", `Speed: ${save.speed}. Tap to change`);
				sound.setAttribute("aria-label", "Sound");
				sound.setAttribute("aria-pressed", String(preferences.isSoundOn()));
				$('[role="status"]', ui).setAttribute("aria-label", `${total} of ${LEVELS.length * 3} stars`);
				if ($$(".more", ui)) return;
				const more = document.createElement("button"),
					pair = document.createElement("div");
				more.type = "button";
				more.className = "m5-pill round more";
				more.dataset.do = "look";
				more.setAttribute("aria-label", "More: the cast, the map, credits");
				more.innerHTML = "<i></i><i></i><i></i>";
				pair.className = "pair";
				sound.replaceWith(pair);
				pair.append(more, sound);
				const home = document.createElement("button"),
					start = document.createElement("div");
				home.type = "button";
				home.className = "m5-pill round";
				home.dataset.do = "home";
				home.setAttribute("aria-label", "Home");
				home.innerHTML = ICONS.home;
				start.className = "pair";
				speed.replaceWith(start);
				start.append(home, speed);
				const who = document.createElement("button");
				who.type = "button";
				who.className = "m5-pill hero";
				who.dataset.do = "heroes";
				who.setAttribute("aria-label", `Your hero: ${getHero(save.hero).name}. Tap to change`);
				who.innerHTML = heroFace();
				ui.append(who);
			},
			card(card: HTMLElement, index: number) {
				const level = LEVELS[index]!,
					land = LANDS[level.world]!,
					mine = LEVELS.flatMap((each, n) => (each.world === level.world ? [n] : []));
				const isEnd = at === LEVELS.length && index === LEVELS.length - 1,
					isAll = isEnd && passed === undefined,
					// The King is beaten, but there are levels that came later
					isMore = isEnd && passed !== undefined;
				const wins = level.world < KING ? (isHidden(level.world) ? MYSTERY : badge(WORLDS[level.world]!.power)) : "";
				card.innerHTML = `<div class="m5-thumb" style="background:${land.lite}"><svg width="48" height="48" viewBox="-24 -24 48 48" aria-hidden="true">${uniq(sym(land.sym, 0, 0, 44))}</svg></div><div class="m5-mid"><b>${isAll ? "The disk is whole" : isMore ? "Well done" : land.name}</b><span>${isAll ? "Every symbol is back" : isMore ? "New levels are waiting" : isBoss(level) ? getName(level) : `Level ${mine.indexOf(index) + 1}: ${level.name}`}</span><div class="m5-pips">${mine.map((n) => `<i data-state="${isDone(n) ? "done" : n === index ? "now" : ""}"></i>`).join("")}${wins ? `<small>wins</small>${wins}` : ""}</div></div>${isMore ? `<button class="m5-play more" type="button" data-do="catchup">New levels</button>` : `<button class="m5-play" type="button" data-level="${index}" ${isOpen(index) ? "" : "disabled"}>${isDone(index) ? "Again" : "Play"}</button>`}`;
				// The way to the new levels, and back to where the story goes on
				const ui = card.parentElement!,
					isBack = Boolean(save.catchUp) && at < LEVELS.length;
				let hint = $$<HTMLButtonElement>(".m5-hint", ui);
				if (!hint) {
					hint = document.createElement("button");
					hint.type = "button";
					hint.className = "m5-pill m5-hint";
					ui.append(hint);
				}
				hint.hidden = !isBack && (passed === undefined || isMore || Boolean(save.catchUp));
				hint.dataset.do = isBack ? "goback" : "catchup";
				hint.textContent = isBack ? `Back to ${LANDS[LEVELS[at]!.world]!.name}` : "New levels are waiting";
			},
			/** A lair, or any stop in a finished world, opens that world's levels. Other stops only show on the card. */
			onWorld(index: number) {
				const { world } = LEVELS[index]!;
				if (!isOpen(index) || !(isBoss(LEVELS[index]!) || isBeaten(world))) return;
				playEffect("select");
				const box = $(`.m5-taps [data-stop="${index}"]`).getBoundingClientRect();
				wipe(box.x + box.width / 2, box.y + box.height / 2, () => when(loadLevel(), () => showWorld(world)));
			},
			onLand() {
				mapHops++;
				playEffect("navigate", 4);
			},
		});
		save.stop = LEVELS[getSide() ?? at]?.id ?? END;
		store();
		dressMap = map.dress;
		catchUp = () => {
			if (passed === undefined) return;
			save.catchUp = true;
			save.stop = LEVELS[passed]!.id;
			store();
			map.visit(passed, passed - 1);
			getAhead([() => warmWorld(LEVELS[passed]!.world), () => preload(tuneFor(passed))]);
		};
		stop = () => {
			dressMap = catchUp = undefined;
			map.destroy();
		};
		const next = getSide() ?? Math.min(at, LEVELS.length - 1);
		getAhead([
			() => preload("map"),
			loadLevel,
			() => warmWorld(LEVELS[next]!.world),
			...learnMoves(getHeroRig()),
			...learnMoves(BOSSES[LEVELS[next]!.world]),
			loadStarts,
			() => preload(tuneBefore(next)),
			() => preload(tuneFor(next)),
		]);
	}
	/** The cast, the maps and the credits. */
	function showLook() {
		const sheet = document.createElement("div");
		sheet.className = "sheet";
		sheet.innerHTML = `<section class="card" role="dialog" aria-label="More">${word("More", "title")}<button class="go pink" data-do="gallery">${word("Meet the cast")}</button><button class="go green" data-do="maps">${word("Change map")}</button><button class="go blue" data-do="credits">${word("Credits")}</button><button class="link" data-do="close">Back to the map</button></section>`;
		app.append(sheet);
		$('[data-do="gallery"]', sheet).focus({ preventScroll: true });
	}

	/** The same levels on another map. The choice is remembered. */
	function showMaps() {
		const names = Object.keys(MAPS) as MapName[];
		$(".sheet").innerHTML =
			`<section class="card maps" role="dialog" aria-label="Change map">${word("Change map", "title")}${names.map((name) => `<button class="row" data-map="${name}" aria-pressed="${name === save.map}"><span>${MAPS[name].title}<small>${MAPS[name].idea}</small></span>${name === save.map ? ICONS.check : ""}</button>`).join("")}<button class="link" data-do="close">Back to the map</button></section>`;
		for (const button of app.querySelectorAll<HTMLElement>("[data-map]"))
			button.onclick = () => {
				const name = button.dataset.map as MapName;
				playEffect("select");
				if (name === save.map) {
					$(".sheet").remove();
					return;
				}
				when(loadMap(name), () => {
					save.map = name;
					store();
					showMap();
				});
			};
		$(`[data-map="${save.map}"]`).focus({ preventScroll: true });
	}

	/* Who made the music */
	type Credit = { title: string; artist: string; licence: string; source: string; changes?: string };
	const LICENCES: Record<string, string> = {
		"CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
		"CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
		CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
	};
	function showCredits() {
		const link = (url: string, text: string) =>
			`<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
		const list = Object.values(CREDITS as Record<string, Credit>),
			borrowed = list.filter(({ source }) => source.startsWith("https://"));
		show(
			`<div class="screen credits">${header(word("Credits", "title"))}<section class="card"><h2>Music by others</h2><ul>${borrowed.map(({ title, artist, licence, source, changes }) => `<li><b>${title}</b> by ${artist}<p>${link(source, "Source")} ${link(LICENCES[licence]!, licence)}</p>${changes ? `<small>Changed: ${changes}.</small>` : ""}</li>`).join("")}</ul><h2>Made for this game</h2><p>${list
				.filter((each) => !borrowed.includes(each))
				.map(({ title }) => title)
				.join(
					", ",
				)}, and the sounds that start a level.</p><h2>Art by others</h2><ul><li><b>Cute raccoon (Seymore)</b> by null-painter-error<p>${link("https://opengameart.org/content/cute-raccoon-2d-game-sprite-and-animations", "Source")} ${link(LICENCES["CC BY 4.0"]!, "CC BY 4.0")}</p><small>Changed: recoloured, outlined and rigged, to become Dot.</small></li></ul></section></div>`,
		);
	}

	/* A world's levels */
	function showWorld(world: number) {
		const { name } = WORLDS[world]!;
		const rows = LEVELS.map((level, index) =>
			level.world !== world
				? ""
				: `<button class="row" data-level="${index}" ${isOpen(index) ? "" : "disabled"}>${isOpen(index) ? `<b>${index + 1}</b>` : ICONS.lock}<span>${getName(level)}</span>${stars(getStars(index))}</button>`,
		).join("");
		show(
			`<div class="screen world">${header("")}<div class="big"></div><section class="card"><h2>${name}</h2>${rows}</section></div>`,
		);
		setStage(world, (stage) => {
			const boss = placeRival(stage, world, { x: 195 });
			if (isBeaten(world)) boss.play("cheer");
		});
	}

	/** Opens the choice of heroes from any screen. */
	const heroChip = () =>
		`<button class="tool hero" data-do="heroes" aria-label="Your hero: ${getHero(save.hero).name}. Tap to change">${heroFace()}</button>`;
	/** Who the player is, and what they wear. `back` shows the screen it was opened from. */
	function showHeroes(back: () => void = showMap, id: HeroId = save.hero, isMoving = false) {
		const isFree = (each: HeroId) => canPlay(each, isBeaten);
		const { name, outfits, world = 0 } = getHero(id),
			rig = dress(id, 1),
			hasOutfits = rig !== dress(id);
		show(
			`<div class="screen heroes">${header(word("Choose your hero", "title small"))}<div class="big"></div><section class="card"><h2>${name}</h2>${hasOutfits ? `<div class="wear" role="group" aria-label="Outfit">${outfits.map((outfit, n) => `<button data-wear="${n}" aria-pressed="${n === getOutfit(id)}">${figure(id, n)}<span>${outfit}</span></button>`).join("")}</div>` : ""}<div class="people">${HEROES.map(
				(each) =>
					isFree(each.id)
						? `<button data-hero="${each.id}" aria-label="${each.name}" aria-pressed="${each.id === id}">${face(each.id, "calm", getOutfit(each.id))}</button>`
						: `<button data-locked="${each.world}" aria-label="Locked. Beat them to play">${face(`${each.id}-shadow`)}</button>`,
			).join(
				"",
			)}</div><p class="hint" aria-live="polite">${DOES[getHero(id).power!]}</p><button class="go" data-do="ready">${word("Let's go")}</button></section></div>`,
		);
		$('header [data-do="map"]').dataset.do = "back";
		const leave = () => {
			playEffect("navigate");
			back();
		};
		$('[data-do="back"]').onclick = leave;
		$('[data-do="back"]').setAttribute("aria-label", "Back");
		$('[data-do="ready"]').onclick = leave;
		const stage = setStage(world, (each) => {
			placeHero(each, { x: 195, k: 0.76 });
		});
		if (isMoving) stage.actors[0]!.play("cheer", { force: true });
		const change = (next: HeroId, outfit: number, focus: string) => {
			if (next !== save.hero) {
				const { power } = getHero(next);
				// Their power comes along. It can still be left behind before a level
				if (power) save.squad = [power, ...save.squad.filter((each) => each !== power)].slice(0, 3);
			}
			save.hero = next;
			if (outfit) save.outfits[next] = outfit;
			else delete save.outfits[next];
			store();
			playEffect("select");
			showHeroes(back, next, true);
			$(focus).focus({ preventScroll: true });
		};
		for (const button of app.querySelectorAll<HTMLElement>("[data-hero]")) {
			const next = button.dataset.hero as HeroId;
			button.onclick = () => change(next, getOutfit(next), `[data-hero="${next}"]`);
		}
		for (const button of app.querySelectorAll<HTMLElement>("[data-wear]"))
			button.onclick = () => change(id, Number(button.dataset.wear), `[data-wear="${button.dataset.wear}"]`);
		for (const button of app.querySelectorAll<HTMLElement>("[data-locked]"))
			button.onclick = () => {
				playEffect("navigate", -5);
				$(".hint").textContent = `Beat the ${LANDS[Number(button.dataset.locked)]!.name} boss to play as them`;
				button.animate({ transform: ["none", "translateX(-4px)", "translateX(4px)", "none"] }, 200);
			};
	}

	/* Before a level: the goal, and who comes along */
	function showLevel(index: number) {
		setTune(tuneBefore(index));
		const level = LEVELS[index]!;
		getAhead([() => preload(tuneFor(index)), loadStarts, () => warmWorld(level.world)]);
		const { power } = WORLDS[level.world]!;
		const slots = level.slots ?? 2;
		const powers = getPowers();
		let squad = save.squad.filter((each) => powers.includes(each)).slice(0, slots);
		for (const each of [...powers].reverse())
			if (squad.length < Math.min(slots, powers.length) && !squad.includes(each)) squad.push(each);
		const draw = () => {
			const king = level.slots ? getKingPhases(squad) : undefined;
			const against: { kind: Power; level: number }[] = king
				? [...king[2]!.kinds.map((kind) => ({ kind, level: 1 }))]
				: isBoss(level)
					? [{ kind: power, level: level.goal.type === "boss" ? level.goal.phases[0]!.level : 1 }]
					: [
							...(level.always ?? []),
							...(level.gust && level.gust !== "decree" ? [{ kind: level.gust, level: 1 }] : []),
						];
			show(`<div class="screen ready">${header("", heroChip())}<div class="big"><span class="against">${against.map((each) => badge(each.kind, each.level)).join("")}</span></div>
		<section class="card"><h2>${getName(level)}</h2><p class="goal">${getText(level)}</p>
		${powers.length > 1 ? `<h3>${powers.length > slots ? `Pick ${slots} to come along` : "Your squad"}</h3><div class="squad" data-many="${powers.length > 6}">${powers.map((each) => `<button data-power="${each}" aria-pressed="${squad.includes(each)}" ${powers.length > slots ? "" : "disabled"}>${teamFace(each, squad.includes(each) ? "happy" : "calm")}${chip(each)}<span>${NAMES[each]}</span></button>`).join("")}</div>` : `<div class="tip">${teamFace(powers[0]!, "happy")}<p>Three matches charge ${NAMES[powers[0]!]} up. Then tap ${NAMES[powers[0]!]}. ${TIPS[powers[0]!]}</p></div>`}
		<button class="go" data-do="start">${word("Play")}</button></section></div>`);
			setStage(level.world, (stage) => {
				placeHero(stage, king ? { x: 58, k: 0.5, edge: "left" } : { x: 78, k: 0.56, edge: "left" });
				placeRival(stage, level.world, king ? { x: 250, k: 0.8, edge: "right" } : { x: 215, k: 0.94, edge: "right" });
			});
			$('.tools [data-do="heroes"]').onclick = (event) => {
				event.stopPropagation();
				playEffect("navigate");
				// The squad on the screen is kept
				save.squad = squad;
				showHeroes(() => showLevel(index));
			};
			$('[data-do="start"]').onclick = () => {
				save.squad = squad;
				store();
				playStart(isBoss(level));
				play(index, squad);
			};
			for (const button of app.querySelectorAll<HTMLElement>("[data-power]"))
				button.onclick = () => {
					const picked = button.dataset.power as Power;
					if (squad.includes(picked)) return;
					squad = [...squad, picked].slice(-slots);
					playEffect("navigate");
					draw();
					$(`[data-power="${picked}"]`).focus({ preventScroll: true });
				};
		};
		draw();
	}

	/* Playing */
	/** Three small Zs rise from whoever Hoot put to sleep. */
	const sleepFx = (time: number, { x, y, h }: { x: number; y: number; h: number }) =>
		[0, 1, 2]
			.map((n) => {
				const part = (time / 1.5 + n / 3) % 1,
					k = 0.6 + part,
					fade = Math.min(1, part * 5, (1 - part) * 4, (3 - time) * 4);
				return `<path d="M-6 -7H6L-6 7H6" transform="translate(${(x + h * 0.2 + part * 26).toFixed(1)} ${(y - h * 0.8 - part * 34).toFixed(1)}) scale(${k.toFixed(2)})" fill="none" stroke="#081732" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" opacity="${fade.toFixed(2)}"/><path d="M-6 -7H6L-6 7H6" transform="translate(${(x + h * 0.2 + part * 26).toFixed(1)} ${(y - h * 0.8 - part * 34).toFixed(1)}) scale(${k.toFixed(2)})" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity="${fade.toFixed(2)}"/>`;
			})
			.join("");
	/** One picture, two fighters: where they stand, in the backdrop's own units. */
	const SLICE_X = 56,
		HIT_STOP = 0.06;
	type Play = {
		destroy: () => void;
		round: Round;
		board: Board;
		index: number;
		stage: Stage;
		skipCut: () => void;
		readonly isCut: boolean;
	};
	function play(index: number, squad: Power[]) {
		setTune(tuneFor(index));
		const level = LEVELS[index]!;
		const { goal } = level;
		const isMystery = isHidden(level.world),
			isSlice = isSwapped(level.world),
			id = isSlice ? "slice" : CAST[level.world]!,
			isTwins = id === "twins";
		const rivalRig = isSlice ? RIGS.slice : BOSSES[level.world];
		const bossName = isSlice ? "Slice" : isMystery && !isBoss(level) ? "Your rival" : WORLDS[level.world]!.bossName,
			short = isMystery ? "Rival" : bossName,
			isPair = isTwins && bossName !== "Your rival";
		const game = createRound(level, squad, { speed: save.speed, help: save.losses[level.id] ?? 0 });
		const { state } = game;
		const pressure = createPressure(setTuneStrain);
		updatePool(squad, goal.type === "find" ? [goal.symbol] : []);
		const isBattle = goal.type === "boss";
		const wave = state.wave,
			firstRing = getRing(level, game, wave);
		show(`<div class="screen play" data-goal="${goal.type}">
	${header(`<img class="logo" src="/images/logo.svg" alt="Dobble Go">`, `<button class="tool" data-do="pause" aria-label="Pause">${ICONS.pause}</button>`)}
	${isBattle ? `<div class="beam">${heroFace()}<div class="bar" role="img" aria-label="The star"><i class="mine"></i><b class="burst">${BURST}</b></div>${face(getCast(level.world))}</div>` : `<div class="card goalcard">${word(level.name)}<div class="meter"></div></div>`}
	<div class="stage"></div>
	<footer><div class="squadbar">${squad.map((kind, slot) => `<button data-use="${slot}" aria-label="${NAMES[kind]}: ${DOES[kind]}">${teamFace(kind)}${chip(kind)}</button>`).join("")}</div><div class="say"><p aria-live="polite">${isBattle ? "Match to push the star" : getText(level).split(".")[0]}</p></div>${firstRing ? `<div class="clock"><div class="ring" role="timer" aria-label="${firstRing.label}" data-digits="${String(Math.ceil(firstRing.left)).length}">${word(String(Math.ceil(firstRing.left)), "time")}</div></div>` : ""}</footer></div>`);
		const isFake = goal.type === "fake";
		const table = $(".stage");
		const elements = {
			meter: app.querySelector(".meter"),
			burst: app.querySelector<HTMLElement>(".burst"),
			mine: app.querySelector<HTMLElement>(".mine"),
			time: app.querySelector(".time"),
			clock: app.querySelector<HTMLElement>(".clock"),
			title: app.querySelector<HTMLElement>(".goalcard .word"),
			panel: $(isBattle ? ".beam" : ".goalcard"),
			footer: $("footer"),
			say: $(".say p"),
		};
		let isPaused = false,
			isOver = false,
			countdown = 1.9,
			drawn = "";

		/* The two fighters, above the disks */
		const scene = new Stage(level.world);
		app.prepend(scene.element);
		const heroFlip = towards(save.hero, 1),
			heroWide = ["king", "twins"].includes(save.hero) ? 0.56 : 0.47;
		const slice = scene.add(getHeroRig(), { x: SLICE_X, y: 306, h: 90 });
		const boss = scene.add(isMystery ? SHADOWS[level.world] : rivalRig, { x: 200, y: 306, h: 170 });
		boss.element.after(slice.element);
		const spots = { slice: { x: SLICE_X, y: 306, h: 90 }, boss: { x: 200, y: 306, h: 170 } };
		refit = () => {
			const { title, panel, footer } = elements;
			if (title) {
				// On one line while that is large enough to read, because the hero stands under the card
				title.style.fontSize = "19px";
				title.style.whiteSpace = "nowrap";
				const fits = (19 * (size.play > size.col * 1.2 ? 300 : (size.col - 24) * 0.57 - 29)) / title.offsetWidth;
				title.style.fontSize = `${Math.max(13, Math.min(19, fits))}px`;
				title.style.whiteSpace = fits < 13 ? "" : "nowrap";
			}
			// Phones with a notch push everything down, so this is measured
			const top = panel.offsetTop + (isBattle ? panel.offsetHeight + 2 : -2),
				under = panel.offsetTop + panel.offsetHeight + 5;
			const { id: heroId, key = heroId } = slice.rig as { id: HeroId; key?: string };
			const jump = JUMPS[key] ?? 1.7;
			// About a fifth of the screen for the fight, and the rest for the disks. The hero jumps without touching the card
			const tall = isBattle
				? Math.max(128, size.h * 0.24 - 22)
				: Math.max(150, size.h * 0.235, under - top + 68 * jump);
			const bottom = scene.fit(size.w, size.h, top + tall, size.col);
			const { scale } = scene;
			const isRoomy = size.play > size.col * 1.2,
				half = (isRoomy ? size.play : size.col) / 2 / scale;
			// In the backdrop's own units
			const left = 195 - half + 4 / scale,
				right = 195 + half - 4 / scale;
			const bossSides = SIDES[id]!,
				room = bossSides.idle![isSlice ? 0 : 1] + 0.12;
			let large = (tall * (isTwins ? (isBattle ? 0.86 : 0.72) : 0.98) * (TALL[id] ?? 1)) / scale;
			// Beside the card, not behind it
			if (!isBattle && !isRoomy)
				large = Math.min(
					large,
					(right - (195 - half + (panel.offsetLeft + panel.offsetWidth) / scale)) / (room + 0.36),
				);
			spots.boss = {
				x: isRoomy
					? 195 + Math.min(half - large * 0.55, isBattle ? 62 : 250)
					: Math.min(isBattle ? (isTwins ? 236 : 226) : 298, right - large * room),
				y: 306,
				h: large,
			};
			const small =
				(isBattle
					? tall * 0.62 * (save.hero === "twins" ? 1.15 : save.hero === "king" ? 0.88 : 1)
					: Math.min(88, (top + tall - under) / jump)) / scale;
			spots.slice = {
				x: isRoomy
					? 195 - Math.min(half - small * 0.5, isBattle ? 160 : 260)
					: edgeX(scene, small, "left", save.hero === "king" && !isBattle ? 0.66 : heroWide),
				y: 306,
				h: small,
			};
			/** Whoever swings an arm past the edge steps aside for as long as it takes. */
			const keepIn =
				(sides: (typeof SIDES)[string], { x, h }: { x: number; h: number }, isFlipped: boolean) =>
				(clip: string) => {
					const reach = sides[clip.startsWith("hit") ? "hit" : clip] ?? sides.idle!,
						[back, front] = isFlipped ? [reach[1], reach[0]] : reach;
					const over = Math.min(0, right - x - front * h);
					return over || Math.max(0, Math.min(left - x + back * h, right - x - front * h));
				};
			boss.aside = keepIn(bossSides, spots.boss, isSlice);
			slice.aside = keepIn(SIDES[heroId]!, spots.slice, heroFlip < 0);
			boss.put({ ...spots.boss, flip: isSlice ? -1 : 1 });
			slice.put({ ...spots.slice, flip: heroFlip });
			// His glove has to arrive where the star lands
			slice.reach = Math.max(
				0,
				spots.boss.x - spots.boss.h * 0.29 - spots.slice.x - slice.aside("strike") - small * 0.68,
			);
			table.style.top = `${bottom}px`;
			table.style.bottom = `${footer.offsetHeight + 2}px`;
		};
		refit();
		const mine = squad.flatMap((kind) => (kind === "night" ? "hitBlink" : (CLIP[kind] ?? []))),
			theirs = game.phases.flatMap(({ kinds }) => kinds.map((kind) => CLIP[kind] ?? "hitJitter"));
		const lit = isBattle && isMystery ? ({ rig: rivalRig, line: boss.line } as unknown as Actor) : boss;
		// Winning a battle for the first time brings a cutaway and a power-up, so they are fetched while it is fought
		const isFirstWin = isBoss(level) && !isDone(index);
		getAhead([
			loadStarts,
			...(isFirstWin ? [() => loadFilms(filmsAfter(level.world)), () => preload(tuneAfter(level.world))] : []),
			// The way back, and what the map offers next
			() => preload("map"),
			() => {
				const { world } = LEVELS[Math.min(index + 1, LEVELS.length - 1)]!;
				if (world !== level.world) warmWorld(world);
			},
		]);
		const endWarmUp = warmUp(
			[
				...((lit === boss
					? []
					: [
							[boss, ["idle"]],
							[lit, ["cheer", "talk"]],
						]) as [Actor, string[]][]),
				[lit, ["idle", "hit", ...(isBattle ? ["windup", "attack"] : [])]],
				[slice, ["idle", "strike", "cheer"]],
				[slice, [...new Set(theirs)]],
				...(game.phases.length > 1 ? [[lit, ["rage", "windupTwo", "attackTwo"]] as [Actor, string[]]] : []),
				[lit, ["cheer", ...mine]],
				[slice, ["hit"]],
			],
			() => countdown <= 0,
		);
		let stopFor = 0;
		let endWarn: (() => void) | undefined;
		const wait: { left: number; run: () => void; keep?: boolean }[] = [];
		const later = (left: number, run: () => void, keep = false) => {
			wait.push({ left, run, keep });
		};
		const calm = () => {
			endWarn?.();
			endWarn = undefined;
		};
		/** A match throws Slice at the boss: two frames wound up, a lunge, and the star lands when his arm is out. */
		const strike = (isBlock = false) => {
			const land = () => {
				boss.play("hit", { force: isBlock });
				// The star starts almost full size: it lands, it does not grow
				scene.hit("match", spots.boss, 0.035);
				if (!isStill()) stopFor = HIT_STOP;
				scene.bump();
			};
			if (slice.rank <= 3) {
				slice.play("strike", { force: true });
				slice.draw();
			}
			if (isStill()) {
				land();
				return;
			}
			later(0.09, land, true);
			later(0.41, () => {
				if (slice.clip === "strike" && slice.time > 0.38) slice.play("cheer", { force: true });
			});
		};

		/* A teammate's power crosses the screen first. The game waits, and a tap skips it */
		let cut: { film: Film; layer: HTMLElement; done: () => void } | undefined;
		function startCut(kind: Power, done: () => void) {
			pressure.rest();
			const layer = document.createElement("div");
			layer.className = "cut";
			const id = WHO[kind] as HeroId,
				film = cutIn(kind, onMap(id === save.hero ? getHeroRig() : dress(id)), towards(id, 1));
			film.element.setAttribute("preserveAspectRatio", isWide() ? "xMidYMid meet" : "xMidYMid slice");
			if (isWide()) {
				film.half = size.w / 2 / (size.h / 844);
				film.show();
			}
			layer.append(film.element);
			layer.onpointerdown = (event) => {
				event.stopPropagation();
				event.preventDefault();
				endCut();
			};
			app.append(layer);
			cut = { film, layer, done };
		}
		function endCut() {
			const now = cut;
			if (!now) return;
			cut = undefined;
			now.layer.remove();
			now.done();
		}

		/** Tables dealt so far, because only some of them hold the symbol to find. */
		let deals = 0;
		const board: Board = new Board(table, {
			symbolsPerDisk: level.symbols,
			shuffleCalm: SHUFFLE_CALM[save.speed],
			...(isFake ? { realDisks: 3, decoys: 1 } : {}),
			...(goal.type === "find" ? { getWanted: () => ({ match: game.getWanted(deals++), without: goal.symbol }) } : {}),
			onMatch(point) {
				if (!isFake) right(point);
			},
			onMiss(point) {
				if (!isFake) wrong(point);
			},
		});
		/** Wrong taps in a row. Each one freezes the disks for longer, so tapping at random never beats looking. */
		let slips = 0;
		function right(point: Point) {
			slips = 0;
			const value = game.getValue(),
				before = state.mine;
			const events = game.match();
			const isBlock = events.some(({ type }) => type === "blocked");
			cheer(
				point,
				goal.type === "spark" || (goal.type === "find" && state.mine > before)
					? "Got it"
					: goal.type === "find"
						? "Next"
						: goal.type === "fire"
							? "Brighter"
							: `+${value}`,
				value > 1 ? "bonus" : "good",
				getComboPitch(state.row),
			);
			strike(isBlock);
			handle(events);
		}
		function wrong(point: Point) {
			const events = game.miss();
			slips += 1;
			(board as unknown as { lockedFor: number }).lockedFor = Math.min(5, 0.6 * 2 ** (slips - 1));
			if (slips > 1) say("Look first, then tap");
			boo(
				point,
				goal.type === "row"
					? "Start over"
					: goal.type === "basket"
						? `-${goal.tip}`
						: goal.type === "boss" || goal.type === "tug"
							? "-1"
							: "Nope",
			);
			slice.play("hit");
			handle(events);
		}
		// "Find the fake" is about whole disks, so it answers before the board does
		const chooseDisk = (event: Event) => {
			if (!isFake || isPaused || isOver || cut || countdown > 0 || !(event.target instanceof Element)) return;
			if (event instanceof MouseEvent && event.type === "click" && event.detail > 0) return;
			const disk = board.disks.find(({ element }) => element.contains(event.target as Element));
			if (!disk) return;
			event.stopPropagation();
			if (board.isLocked) return;
			const box = disk.element.getBoundingClientRect();
			const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
			if (disk.isReal) {
				wrong(point);
				board.shake(false);
				return;
			}
			board.playMatch();
			right(point);
		};
		table.addEventListener("pointerdown", chooseDisk, true);
		table.addEventListener("click", chooseDisk, true);

		function say(text: string) {
			elements.say.textContent = text;
		}

		/** Big words over the disks for a moment. */
		function shout(text: string) {
			const box = table.getBoundingClientRect(),
				label = document.createElement("div");
			label.className = "blocked shout";
			label.innerHTML = word(text);
			Object.assign(label.style, { left: `${box.left + box.width / 2}px`, top: `${box.top + box.height / 2}px` });
			page.append(label);
			label.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 1500).onfinish = () =>
				label.remove();
		}
		let lastTheirs = 0;
		function handle(events: ReturnType<Round["match"]>) {
			for (const event of events) {
				if (event.type === "rival") {
					// In a hunt most of the rival's matches bring them nothing either
					const hasGained = state.theirs > lastTheirs;
					lastTheirs = state.theirs;
					if (goal.type === "find" && !hasGained) continue;
					boss.play("cheer");
					const box = boss.element.getBoundingClientRect();
					showPoints(
						box.x + box.width / 2,
						box.y + box.height * 0.45,
						goal.type === "spark" ? "Mine" : isBattle || goal.type === "tug" ? "-1" : "+1",
						"bad",
					);
					playEffect("navigate", -5);
					say(goal.type === "spark" ? `${bossName} ${isPair ? "have" : "has"} it now` : `${bossName} found one`);
				}
				if (event.type === "warn") {
					playIncoming(1);
					boss.play(event.kinds.length > 1 ? "windupTwo" : "windup", { stay: true });
					calm();
					endWarn = scene.warn(event.kinds, { ...spots.boss, y: 292, h: spots.boss.h * 0.76 });
					say(
						event.kinds.length > 1 ? "Match to block both" : `${ATTACKS[event.kinds[0]!].name} coming. Match to block`,
					);
				}
				if (event.type === "blocked") {
					calm();
					const box = boss.element.getBoundingClientRect();
					const label = document.createElement("div");
					label.className = "blocked";
					label.innerHTML = word("Blocked");
					Object.assign(label.style, { left: `${box.x + box.width / 2}px`, top: `${box.y + box.height * 0.3}px` });
					page.append(label);
					label.animate(
						isStill()
							? [{ opacity: 1 }, { opacity: 1 }]
							: [
									{ transform: "translate(-50%, -50%) scale(0.6)" },
									{ transform: "translate(-50%, -50%) scale(1.12)", offset: 0.1 },
									{ transform: "translate(-50%, -50%)", offset: 0.18 },
									{ transform: "translate(-50%, -50%)", opacity: 1, offset: 0.8 },
									{ transform: "translate(-50%, -70%)", opacity: 0 },
								],
						1100,
					).onfinish = () => label.remove();
					say("Blocked. No attack this time");
				}
				if (event.type === "attack") {
					calm();
					boss.play(event.kinds.length > 1 ? "attackTwo" : "attack", { force: true });
					later(0.22, () => {
						const kind = event.kinds[0]!;
						slice.play(CLIP[kind] ?? "hitJitter", { force: true });
						for (const each of event.kinds) scene.hit(each, spots.slice);
						scene.bump();
					});
					say("Matches count double");
				}
				if (event.type === "gust") {
					playIncoming(1);
					boss.play("attack", { force: true });
					say(`${ATTACKS[event.kinds[0]!].name} for a moment`);
				}
				if (event.type === "gustEnds") say("Phew. That is over");
				if (event.type === "wave") {
					board.redeal();
					playEffect("incorrect");
					boss.play("cheer", { force: true });
					slice.play("hit", { force: true });
					scene.bump();
					say("Too late. Here are new disks");
				}
				if (event.type === "lap") {
					playEffect("levelUp", 4);
					shout("Beat your ghost");
					say("Now be faster than you were");
				}
				if (event.type === "attackEnds") say("Match to push the star");
				if (event.type === "phase" && game.phases.length > 1) {
					calm();
					if (state.won === null) boss.play("rage", { force: true });
					say(event.phase === 1 ? "The King is getting cross" : "The King uses two at once");
				}
				if (event.type === "end") finish();
			}
		}
		function finish() {
			if (isOver) return;
			isOver = true;
			pressure.end();
			board.setStopped(true);
			// The table stays laid until the ring closes
			table.dataset.over = "true";
			calm();
			// The last blow still lands
			for (const task of wait.splice(0)) if (task.keep) wait.push(task);
			const { won } = state;
			say(
				won
					? (ENDINGS[goal.type]?.win ?? "You did it")
					: (getLoss(level, game) ?? `${bossName} ${isPair ? "win" : "wins"} this one`),
			);
			duck();
			if (won) {
				playEffect("levelUp");
				later(0.35, () => stickers(scene.floor));
			} else playEffect("incorrect");
			if (won) {
				later(wait.length ? 0.2 : 0, () => boss.play("defeat", { force: true }));
				later(wait.length > 1 ? 0.42 : 0, () => slice.play("cheer", { force: true, stay: true }));
			} else {
				boss.play("cheer", { force: true, stay: true });
				slice.play("defeat", { force: true });
			}
			draw();
			const leave = () => showResult(index, game, squad);
			// The ring closes on whoever just fell, or on the boss who won
			later(won ? (isBattle ? 2.2 : 1.5) : 0.9, () =>
				wipe(size.w / 2 + (spots.boss.x - 195) * scene.scale, scene.floor - spots.boss.h * 0.3 * scene.scale, () =>
					when(won && isFirstWin ? loadFilms(filmsAfter(level.world)) : undefined, leave),
				),
			);
		}
		function use(slot: number) {
			const kind = squad[slot];
			if (!kind || isPaused || isOver || cut || countdown > 0) return;
			const events = game.use(slot);
			const button = $(`[data-use="${slot}"]`);
			if (!events) {
				button.animate({ transform: ["none", "translateX(-4px)", "translateX(4px)", "none"] }, 200);
				say(`${game.perCharge} matches charge ${NAMES[kind]}`);
				return;
			}
			playEffect("select");
			draw();
			startCut(kind, () => {
				const borrowed = state.powers[slot]!.as;
				if (kind === "clear" || kind === "clue") {
					say(kind === "clear" ? "Wrong symbols cleared" : "Find the one in the circle on the other disk");
					slice.play("attack", { force: true });
				} else if (kind === "night") {
					say(
						level.pace
							? `Shh. ${bossName} ${isPair ? "are" : "is"} asleep`
							: level.seconds
								? "Shh. The clock is asleep"
								: "Shh. Everything is asleep",
					);
					slice.play("attack", { force: true });
					boss.play("hitBlink", { force: events.some(({ type }) => type === "blocked") });
					if (!isStill()) scene.effect((time) => sleepFx(time, spots.boss), 3);
				} else {
					say(
						kind === "decree"
							? `The King borrows ${ATTACKS[borrowed as AttackKind].name}`
							: level.seconds
								? "The clock stops for 4 seconds"
								: !level.pace
									? goal.type === "ghost"
										? "The clock waits a moment"
										: "Everything waits for 4 seconds"
									: `${bossName} ${isPair ? "slow" : "slows"} down`,
					);
					if (WHO[kind] === save.hero) slice.play("attack", { force: true });
					// It lands even in the middle of a wind-up, which it blocks
					boss.play(CLIP[borrowed]!, { force: events.some(({ type }) => type === "blocked") });
					scene.hit(borrowed, spots.boss);
					scene.bump();
				}
				handle(events);
			});
		}
		for (const button of app.querySelectorAll<HTMLElement>("[data-use]"))
			button.onclick = () => use(Number(button.dataset.use));

		let ring = "";
		function drawRing() {
			const { clock, time: number } = elements,
				now = getRing(level, game, wave);
			if (!clock || !number || !now) return;
			const { left, limit, isAlarm } = now,
				// Without motion it goes in steps of a second, like the number
				share = (limit ? (isStill() ? Math.ceil(left) : left) / limit : 1).toFixed(4),
				isFrozen = state.freeze > 0 || state.night > 0,
				level_ = isAlarm ? getClockLevel({ left, limit }) : 0;
			const key = `${share}${isFrozen}${level_}${Math.ceil(left)}`;
			if (key === ring) return;
			ring = key;
			clock.style.setProperty("--time", share);
			clock.dataset.level = String(level_);
			clock.dataset.state = isFrozen ? "frozen" : "";
			number.textContent = String(Math.ceil(left));
			number.parentElement!.dataset.digits = String(Math.ceil(left)).length > 2 ? "3" : "2";
		}
		function draw() {
			drawRing();
			const { push, time } = state;
			const meter = isBattle ? "" : drawMeter(level, game, short);
			const key = `${meter}${Math.ceil(time)}${push}${state.freeze > 0 || state.night > 0}${state.powers.map(({ charge, left }) => `${charge}${left > 0}`)}`;
			if (key === drawn) return;
			drawn = key;
			if (elements.meter) elements.meter.innerHTML = meter;
			if (goal.type === "boss" && elements.burst && elements.mine) {
				const share = Math.max(0.04, Math.min(0.96, 0.5 + push / goal.lead / 2)) * 100;
				elements.burst.style.left = `${share}%`;
				elements.mine.style.width = `${share}%`;
			}
			state.powers.forEach(({ charge, left }, slot) => {
				const button = app.querySelector<HTMLElement>(`[data-use="${slot}"]`);
				if (!button) return;
				button.dataset.state = left > 0 ? "on" : charge >= game.perCharge ? "ready" : "";
				button.style.setProperty("--charge", String(charge / game.perCharge));
			});
		}
		/** "Remember the card": the next match on a card in front of the disks, until it turns over. */
		const card = document.createElement("div");
		card.className = "peek";
		if (goal.type === "card") {
			table.dataset.peek = "true";
			table.append(card);
		}
		function showCard() {
			if (goal.type !== "card") return;
			const symbol = state.card > 0 ? findMatch(board.disks) : undefined,
				next = String(symbol ?? "");
			if (card.dataset.symbol === next) return;
			card.dataset.symbol = next;
			table.dataset.peek = String(symbol !== undefined);
			board.setStopped(symbol !== undefined);
			card.replaceChildren();
			if (symbol === undefined) return;
			const label = document.createElement("b");
			label.textContent = "Remember this";
			card.append(createSymbolImage(symbol), label);
		}
		const count = document.createElement("div");
		count.className = "countdown";
		table.append(count);
		board.setStopped(true);
		draw();
		// The card is as tall as what it counts
		refit();

		/* The first battle with a boss opens on their shadow. A lamp finds them, they step into the light, and a tap skips it */
		let reveal = isBattle && isMystery ? 0 : REVEAL;
		let endReveal: (() => void) | undefined;
		const skip = document.createElement("button");
		const unveil = () => {
			if (save.met.includes(WORLDS[level.world]!.key)) return;
			save.met.push(WORLDS[level.world]!.key);
			store();
			boss.recast(BOSSES[level.world]);
			boss.put(spots.boss);
			boss.play(id === "dizzy" ? "talk" : "cheer", { force: true }); // her cheer starts with her back to you
			const [, avatar] = app.querySelectorAll(".beam > .face");
			if (avatar) avatar.outerHTML = face(id);
			const box = boss.element.getBoundingClientRect(),
				label = document.createElement("div");
			label.className = "blocked";
			label.innerHTML = word(bossName);
			Object.assign(label.style, {
				left: `${box.left + box.width / 2}px`,
				top: `${table.getBoundingClientRect().top + 30}px`,
			});
			page.append(label);
			label.animate(
				isStill()
					? [{ opacity: 1 }, { opacity: 1 }]
					: [
							{ transform: "translate(-50%, -50%) scale(0.6)" },
							{ transform: "translate(-50%, -50%) scale(1.1)", offset: 0.12 },
							{ transform: "translate(-50%, -50%)", offset: 0.2 },
							{ transform: "translate(-50%, -50%)", opacity: 1, offset: 0.85 },
							{ transform: "translate(-50%, -50%)", opacity: 0 },
						],
				1000,
			).onfinish = () => label.remove();
		};
		const present = () => {
			unveil();
			endReveal?.();
			endReveal = undefined;
			skip.remove();
			reveal = REVEAL;
		};
		if (reveal < REVEAL) {
			skip.type = "button";
			skip.className = "unveil";
			skip.setAttribute("aria-label", "Skip");
			skip.onclick = () => {
				if (!isPaused) present();
			};
			table.append(skip);
			if (!isStill())
				endReveal = scene.effect((time) => revealFx(time, level.world, spots.boss), REVEAL, { behind: true });
		}

		const endLoop = onFrame((seconds) => {
			if (isPaused) return;
			if (cut) {
				cut.film.update(seconds);
				// The disks wait while a power is on its way
				if (cut.film.isOver) endCut();
				return;
			}
			// Everybody holds still for a moment when a match lands
			if (stopFor > 0) {
				stopFor -= seconds;
				return;
			}
			scene.update(seconds);
			for (const task of [...wait]) {
				task.left -= seconds;
				if (task.left <= 0) {
					wait.splice(wait.indexOf(task), 1);
					task.run();
					if (round?.round !== game) return;
				}
			}
			if (isOver) return;
			if (reveal < REVEAL) {
				reveal += seconds;
				if (reveal >= TURN) unveil();
				if (reveal >= REVEAL) present();
				return;
			}
			if (countdown > 0) {
				countdown -= seconds;
				const text = countdown > 0.5 ? "Ready" : "Go";
				if (count.textContent !== text) count.innerHTML = word(text);
				if (countdown <= 0) {
					count.remove();
					board.setStopped(state.card > 0);
					showCard();
				}
				return;
			}
			board.setSize(game.getSize());
			board.setClue(state.clue > 0);
			board.setAttacks([...(level.always ?? []), ...state.attack]);
			board.tick(seconds);
			table.dataset.frozen = String(slips > 1 && board.isLocked);
			handle(game.tick(seconds));
			if (isOver) return;
			showCard();
			if (goal.type === "ghost" && state.lap === 2 && state.theirs > lastTheirs) {
				lastTheirs = state.theirs;
				playEffect("navigate", -5);
			}
			pressure.update(getMoment(game, goal), seconds);
			draw();
		});

		function pause(next = !isPaused) {
			if (isOver || isPaused === next) return;
			isPaused = next;
			if (countdown <= 0) board.setStopped(next || state.card > 0);
			holdTune(next);
			if (next) {
				pressure.rest();
				const sheet = document.createElement("div");
				sheet.className = "sheet";
				sheet.innerHTML = `<section class="card" role="dialog" aria-label="Paused">${word("Paused", "title")}<button class="go" data-do="resume">${word("Keep going")}</button><button class="go pink" data-level="${index}">${word("Start over")}</button><button class="link" data-do="map">Back to the map</button></section>`;
				app.append(sheet);
				$('[data-do="resume"]').onclick = () => pause(false);
				$('[data-do="resume"]').focus({ preventScroll: true });
			} else {
				$(".sheet")?.remove();
			}
		}
		$('[data-do="pause"]').onclick = () => pause();
		const hide = () => {
			if (document.hidden) pause(true);
		};
		const press = ({ key, repeat }: KeyboardEvent) => {
			if (!repeat && (key === "Escape" || key === "p")) pause();
		};
		document.addEventListener("visibilitychange", hide);
		addEventListener("keydown", press);
		round = {
			round: game,
			board,
			index,
			stage: scene,
			skipCut: endCut,
			get isCut() {
				return Boolean(cut);
			},
			destroy() {
				endLoop();
				pressure.end();
				endWarmUp();
				scene.destroy();
				cut = undefined;
				board.destroy();
				holdTune(false);
				document.removeEventListener("visibilitychange", hide);
				removeEventListener("keydown", press);
			},
		};
	}

	/** What the third star is for, where it is not about time. */
	const BEST: Partial<Record<Level["goal"]["type"], string>> = {
		tug: "Time to spare",
		wave: "Nothing got past you",
		fire: "Never burned low",
		pile: "Kept the stack low",
		ghost: "Well ahead",
	};
	/** Why the player lost, when it was not just a quicker rival. */
	const getLoss = ({ goal }: Level, { state, limit }: Round) =>
		limit && state.time <= 0 && goal.type !== "tug" ? "Time is up" : ENDINGS[goal.type]?.loss;
	function showResult(index: number, game: Round, squad: Power[]) {
		const level = LEVELS[index]!;
		const result = game.getStars();
		const isFirst = result.won && !isDone(index),
			before = countBack();
		if (result.won) {
			addWin(save, index, result.count);
		} else save.losses[level.id] = (save.losses[level.id] ?? 0) + 1;
		const bossName = getRival(level.world);
		store();
		updatePool();
		forgetFrames();
		if (isFirst && isBoss(level)) {
			showAfterBoss(level.world);
			return;
		}
		const why = (text: string, on: boolean) => `<li data-on="${on}">${on ? ICONS.check : "<i></i>"}${text}</li>`;
		const { win = "You did it" } = ENDINGS[level.goal.type] ?? {},
			loss = getLoss(level, game) ?? `${bossName} ${bossName === "The twins" ? "win" : "wins"} this one`,
			best = BEST[level.goal.type] ?? (level.pace && !isBoss(level) ? "Well ahead" : "Time to spare");
		show(`<div class="screen result">${header("")}<div class="big"></div><section class="card"><h2>${result.won ? win : loss}</h2>
	${result.won ? `${stars(result.count)}<ul>${why("Finished", true)}${why("One wrong tap or none", result.careful)}${why(best, result.fast)}</ul>${countBack() > before ? `<p class="goal">One more symbol is back on the disk.</p>` : ""}` : `<p class="goal">${game.state.wrong > 3 ? "Take a good look before you tap. Wrong taps cost time." : squad.length && game.state.used === 0 ? "Your squad can help. Tap a teammate when they glow." : "So close. It gets a little easier each time you try."}</p>`}
	${result.won ? `<button class="go" data-do="map">${word("Next")}</button><button class="link" data-level="${index}">Play again</button>` : `<button class="go" data-level="${index}">${word("Try again")}</button><button class="link" data-do="map">Back to the map</button>`}</section></div>`);
		setStage(level.world, (stage) => {
			if (result.won) {
				placeHero(stage, { x: 150, k: 0.8, edge: "left" }).play("cheer", { stay: true });
				placeRival(stage, level.world, { x: 300, k: 0.62, edge: "right" });
			} else {
				placeHero(stage, { x: 66, k: 0.5, edge: "left" });
				placeRival(stage, level.world, { x: 250, k: 0.94, edge: "right" }).play("cheer", { stay: true });
			}
		});
		if (result.won) stickers($(".big").offsetTop + $(".big").offsetHeight - 6);
	}

	/** A ring of ink closes on one spot, the next screen comes, and the ring opens again. */
	let isWiping = false;
	const SHUT = 0.32,
		OPEN = 0.3;
	function wipe(x: number, y: number, next: () => void) {
		if (isWiping) return;
		if (isStill()) {
			next();
			return;
		}
		isWiping = true;
		const layer = document.createElement("div");
		layer.className = "cut wipe";
		// The next screen can have another size
		const paint = (part: number, way: "in" | "out") => {
			const { w, h } = size;
			layer.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" aria-hidden="true">${StageFx.iris(part, way, way === "out" ? x : w / 2, way === "out" ? y : h * 0.36, { w, h, hold: 40 }) ?? ""}</svg>`;
		};
		let time = 0,
			isOpening = false,
			isHeld = false;
		paint(0, "out");
		app.append(layer);
		const end = onFrame((seconds) => {
			time += seconds;
			if (!isOpening) {
				// Something else has already changed the screen
				if (!layer.isConnected) {
					end();
					isWiping = false;
					return;
				}
				paint(Math.min(1, time / SHUT), "out");
				if (time < SHUT) return;
				isOpening = true;
				time = 0;
				layer.style.pointerEvents = "none";
				next();
				// Still downloading: the ring stays shut until the next screen is there
				if (layer.isConnected) {
					isHeld = true;
					return;
				}
				paint(0, "in");
				app.append(layer);
				return;
			}
			if (isHeld) {
				if (layer.isConnected) return;
				isHeld = false;
				time = 0;
				paint(0, "in");
				app.append(layer);
				return;
			}
			if (time >= OPEN || !layer.isConnected) {
				end();
				layer.remove();
				isWiping = false;
				return;
			}
			paint(time / OPEN, "in");
		});
	}
	/** Symbols pop up in the picture above `floor`, never over a face, a card or a button. */
	function stickers(floor: number) {
		if (isStill() || !(round || $(".result"))) return;
		const layer = document.createElement("div");
		layer.className = "stickers";
		const screen = $(".screen");
		const base = app.getBoundingClientRect(),
			zoom = base.width / size.w;
		const boxes = [...app.querySelectorAll("header button, header .logo, .goalcard, .beam, .result .card")].map(
			(each) => {
				const q = each.getBoundingClientRect();
				return [q.left - base.left, q.top - base.top, q.right - base.left, q.bottom - base.top].map((n) => n / zoom);
			},
		);
		for (const element of app.querySelectorAll(".backdrop .actor")) {
			const { actor } = element as unknown as { actor: Actor },
				q = element.getBoundingClientRect(),
				k = q.width / 400;
			const id = actor.rig.id;
			const [x, y, w, h] = (FACE as Record<string, string>)[id]!.split(" ").map(Number) as [
				number,
				number,
				number,
				number,
			];
			// They jump and fall, so the space kept free is taller than the face
			const wide = id === "twins" ? 330 : w;
			boxes.push([
				(q.left + x * k - base.left) / zoom,
				(q.top + (y - 70) * k - base.top) / zoom,
				(q.left + (x + wide) * k - base.left) / zoom,
				(q.top + (y + h + 50) * k - base.top) / zoom,
			]);
		}
		const spots: [number, number, number][] = [];
		for (let i = 0; i < 400 && spots.length < 16; i++) {
			const s = 22 + Math.random() * 18,
				x = 8 + Math.random() * (size.w - s - 16),
				y = 60 + Math.random() * (floor - 12 - s - 60);
			if (
				boxes.some(([l, t, r, b]) => x < r! + 9 && x + s > l! - 9 && y < b! + 9 && y + s > t! - 9) ||
				spots.some(([a, b, c]) => Math.hypot(a + c / 2 - x - s / 2, b + c / 2 - y - s / 2) < (c + s) / 2 + 5)
			)
				continue;
			spots.push([x, y, s]);
		}
		for (const [index, [x, y, s]] of spots.entries()) {
			const image = createSymbolImage(ORDER[Math.floor(Math.random() * ORDER.length)]!),
				turn = Math.random() * 40 - 20;
			image.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${s}px`;
			layer.append(image);
			image.animate(
				[
					{ transform: `scale(0) rotate(${turn - 40}deg)`, easing: "ease-out" },
					{ transform: `scale(1.25) rotate(${turn + 6}deg)`, offset: 0.1 },
					{ transform: `scale(1) rotate(${turn}deg)`, offset: 0.17 },
					{ transform: `translateY(4px) scale(1) rotate(${turn + 4}deg)`, offset: 0.88 },
					{ transform: `translateY(6px) scale(0) rotate(${turn + 20}deg)` },
				],
				{ duration: 1500, delay: index * 45, fill: "both" },
			);
		}
		screen.append(layer);
		setTimeout(() => layer.remove(), 1600 + spots.length * 45);
	}

	/* After a boss: a short film where there is one, then the power-up */
	const worldOf = (key: string) => WORLDS.findIndex((world) => world.key === key);
	const FILMS: Record<number, string> = {
		[worldOf("donut")]: "dizzy-joins",
		[worldOf("cherry")]: "king-looms",
		[KING]: "king-plays",
	};
	/** The pictures that follow a boss, and their tune. */
	const filmsAfter = (world: number) => [
		...(FILMS[world] ? [FILMS[world]!] : []),
		...(world < KING ? [`power-${WORLDS[world]!.power}`] : []),
	];
	const tuneAfter = (world: number): Tune =>
		world === KING ? "ending" : FILMS[world] === "king-looms" ? "castle-arrive" : tuneOf(world);
	function showAfterBoss(world: number) {
		const next = world === KING ? showEnding : () => showReward(world);
		setTune(tuneAfter(world));
		if (FILMS[world]) showFilm(FILMS[world]!, next);
		else next();
	}
	let lastFilm: Film | undefined;
	function mountFilm(id: string, isDone_?: () => void) {
		const film = new Film(SCENES[id]!);
		lastFilm = film;
		$(".cinema").prepend(film.element);
		refit = () => {
			// The film keeps its shape. A little sky and floor may be cut off so that small phones are filled better
			const scale = Math.min(size.col / 390, size.h / 760),
				height = 844 * scale;
			Object.assign(film.element.style, {
				width: `${390 * scale}px`,
				height: `${height}px`,
				left: `${(size.w - 390 * scale) / 2}px`,
				top: `${(size.h - height) * (id.startsWith("power-") ? 0.12 : 0.5)}px`,
			});
			const half = isWide() ? size.w / 2 / scale : 0;
			if (half !== film.half) {
				film.half = half;
				film.show();
			}
			app.style.setProperty("--film", `${(size.w - 390 * scale) / 2}px`);
		};
		refit();
		let held = 0;
		const end = onFrame((seconds) => {
			film.update(seconds);
			if (film.isOver && isDone_ && film.scene.loopFrom === undefined) {
				held += seconds;
				if (held > 1.2) isDone_();
			}
		});
		stop = end;
		return film;
	}
	const skipButton = (action: string) =>
		`<button class="skip" type="button" data-do="${action}">Skip<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg></button>`;
	/** Escape does what the Skip button does, or the only button there is. */
	addEventListener(
		"keydown",
		({ key, repeat }) => {
			if (key === "Escape" && !repeat) $$(".cinema .skip")?.click();
		},
		{ signal },
	);
	function showFilm(id: string, next: () => void) {
		show(`<div class="screen cinema">${skipButton("skip")}</div>`);
		let isLeft = false;
		const leave = () => {
			if (isLeft) return;
			isLeft = true;
			next();
		};
		$('[data-do="skip"]').onclick = leave;
		mountFilm(id, leave);
	}
	/** The new power-up. It plays once and then keeps moving until the player goes on. */
	function showReward(world: number) {
		const { power } = WORLDS[world]!;
		setTune(tuneOf(world));
		show(
			`<div class="screen cinema reward">${skipButton("map")}<button class="go" data-do="map">${word("On we go")}</button></div>`,
		);
		const film = mountFilm(`power-${power}`);
		// The map comes next, with the road to the next world
		getAhead([() => preload("map"), () => warmWorld(Math.min(world + 1, KING)), () => preload(tuneBefore(current()))]);
		const button = $(".go");
		const ready = film.scene.loopFrom ?? film.scene.dur * 0.6;
		const show_ = onFrame(() => {
			if (film.time >= Math.min(ready, 4)) button.dataset.on = "true";
		});
		const end = stop!;
		stop = () => {
			end();
			show_();
		};
	}
	function showEnding() {
		setTune("ending");
		show(
			`<div class="screen cinema ending">${skipButton("map")}<button class="go" data-do="map" data-on="true">${word("See the map")}</button></div>`,
		);
		const film = mountFilm("king-plays");
		film.time = film.scene.dur;
		film.show();
		celebrate();
	}

	/* The cast, up close */
	const CLIP_NAMES: Record<string, string> = {
		idle: "Idle",
		talk: "Talk",
		windup: "Wind-up",
		attack: "Attack",
		windupTwo: "Wind-up, two",
		attackTwo: "Attack, two",
		hit: "Hit",
		hitSpin: "Hit by spin",
		hitBlink: "Hit by blink",
		hitSwap: "Hit by swap",
		hitSpotlight: "Hit by spotlight",
		hitJitter: "Hit by jitter",
		rage: "Rage",
		defeat: "Defeat",
		cheer: "Cheer",
		sulk: "Sulk",
		strike: "Strike",
		offered: "Offered",
	};
	const CAST_NAMES: Record<string, string> = Object.fromEntries(HEROES.map(({ id, name }) => [id, name]));
	const FILM_NAMES: Record<string, string> = {
		"dizzy-joins": "Dizzy joins",
		"king-looms": "The King looms",
		"king-plays": "The King plays",
		...Object.fromEntries(BADGES.map((kind) => [`power-${kind}`, `Power: ${ATTACKS[kind].name.toLowerCase()}`])),
	};
	function showGallery(id = "slice", clip = "idle") {
		const isLocked = (each: string) => CAST.includes(each) && isHidden(CAST.indexOf(each));
		const isSecret = isLocked(id),
			body = isSecret ? `${id}-shadow` : id;
		const needs = (film: string) => Object.keys(FILMS).find((world) => FILMS[Number(world)] === film);
		const hasSeen = (film: string) =>
			isBeaten(Number(needs(film) ?? WORLDS.findIndex(({ power }) => film === `power-${power}`)));
		const rig = (RIGS as Record<string, { clips: Record<string, { dur: number; hold?: boolean }> }>)[id]!;
		const world = Math.max(0, CAST.indexOf(id));
		show(
			`<div class="screen gallery">${header(word(isSecret ? "Who is it?" : CAST_NAMES[id]!, "title"))}<div class="big"></div><section class="card"><div class="people">${["slice", "dot", "hoot", ...CAST].map((each) => (isLocked(each) ? `<button disabled aria-label="Somebody you have not met yet">${face(`${each}-shadow`)}</button>` : `<button data-who="${each}" aria-label="${CAST_NAMES[each]}" aria-pressed="${each === id}">${face(each)}</button>`)).join("")}</div><div class="clips">${Object.keys(
				rig.clips,
			)
				.map((each) => `<button data-clip="${each}">${CLIP_NAMES[each] ?? each}</button>`)
				.join("")}</div><div class="clips films">${FILM_IDS.filter(hasSeen)
				.map((each) => `<button data-film="${each}">${FILM_NAMES[each]}</button>`)
				.join("")}</div></section></div>`,
		);
		const stage = setStage(world, (each) => {
			place(each, body, { x: 195, k: 0.96 });
		});
		const [actor] = stage.actors;
		let endWarn: (() => void) | undefined;
		const start = (name: string) => {
			endWarn?.();
			endWarn = undefined;
			for (const button of app.querySelectorAll<HTMLElement>("[data-clip]"))
				button.setAttribute("aria-pressed", String(button.dataset.clip === name));
			actor!.play(name, { force: true, stay: name === "idle" || name === "talk" || name === "cheer" });
			const spot = { x: 195, y: 306, h: Number.parseFloat(actor!.element.style.width) * 0.75 };
			const kind = Object.keys(CLIP).find((each) => CLIP[each] === name);
			if (kind || name === "hit") stage.hit(kind ?? "match", spot);
			if (name.startsWith("windup") && CAST.includes(id))
				endWarn = stage.warn(
					name === "windupTwo" ? ["spin", "jitter"] : [id === "king" ? "spin" : WORLDS[world]!.power],
					spot,
				);
		};
		for (const button of app.querySelectorAll<HTMLElement>("[data-clip]"))
			button.onclick = () => start(button.dataset.clip!);
		for (const button of app.querySelectorAll<HTMLElement>("[data-who]"))
			button.onclick = () => {
				playEffect("navigate");
				showGallery(button.dataset.who!);
				$(`[data-who="${button.dataset.who}"]`).focus({ preventScroll: true });
			};
		for (const button of app.querySelectorAll<HTMLElement>("[data-film]"))
			button.onclick = () =>
				when(loadFilms([button.dataset.film!]), () => showFilm(button.dataset.film!, () => showGallery(id)));
		start(clip);
	}

	const SPEEDS: Speed[] = ["easy", "medium", "hard"];
	app.addEventListener(
		"click",
		({ target }) => {
			const button = (target as Element).closest<HTMLElement>("button");
			if (!button) return;
			const { do: action, level, world } = button.dataset;
			const box = button.getBoundingClientRect(),
				base = app.getBoundingClientRect(),
				zoom = base.width / size.w;
			const go = (next: () => void) =>
				wipe((box.x + box.width / 2 - base.x) / zoom, (box.y + box.height / 2 - base.y) / zoom, next);
			if (level !== undefined) {
				playEffect("select");
				go(() => when(loadLevel(), () => showLevel(Number(level))));
			} else if (world !== undefined) {
				playEffect("select");
				go(() => when(loadLevel(), () => showWorld(Number(world))));
			} else if (action === "map") {
				playEffect("navigate");
				go(showMap);
			} else if (action === "speed") {
				save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % 3]!;
				store();
				playEffect("navigate");
				dressMap?.();
			} else if (action === "catchup") {
				playEffect("select");
				catchUp?.();
			} else if (action === "goback") {
				playEffect("select");
				save.catchUp = undefined;
				showMap();
			} else if (action === "look") showLook();
			else if (action === "close") $(".sheet")?.remove();
			else if (action === "gallery") when(loadLevel(), () => showGallery());
			else if (action === "heroes") {
				playEffect("navigate");
				when(loadLevel(), () => showHeroes());
			} else if (action === "credits") showCredits();
			else if (action === "sound") {
				preferences.setSoundOn(!preferences.isSoundOn());
				button.setAttribute("aria-pressed", String(preferences.isSoundOn()));
				refreshSound();
			} else if (action === "maps") showMaps();
			else if (action === "home") {
				playEffect("navigate");
				onHome();
			}
		},
		{ signal },
	);
	const endMusic = startMusic();
	when(loadMap(save.map), () => {
		showMap();
		// The map is on the screen, so now the sounds and symbols that every page has
		whenIdle(() => {
			void loadEffects();
			loadLevel()?.catch(() => {});
			void loadSymbols();
		});
	});
	if (process.env.NODE_ENV !== "production") {
		/** For the robot players that test this. */
		(globalThis as Record<string, unknown>).story = {
			get round() {
				return round;
			},
			save,
			showLevel: (index: number) => when(loadLevel(), () => showLevel(index)),
			showReward: (world: number) => when(getFilms(filmsAfter(world)), () => showReward(world)),
			showAfterBoss: (world: number) => when(getFilms(filmsAfter(world)), () => showAfterBoss(world)),
			showFilm: (id: string, next: () => void) => when(getFilms([id]), () => showFilm(id, next)),
			showEnding: () => when(getFilms(filmsAfter(KING)), showEnding),
			showGallery: (id?: string, clip?: string) => when(loadLevel(), () => showGallery(id, clip)),
			showHeroes: () => when(loadLevel(), () => showHeroes()),
			showMap,
			showWorld: (world: number) => when(loadLevel(), () => showWorld(world)),
			showCredits,
			music,
			get film() {
				return lastFilm;
			},
			play: (index: number, squad: Power[]) => when(loadLevel(), () => play(index, squad)),
			updatePool,
			dress,
			LEVELS,
			get SCENES() {
				return SCENES;
			},
			cost,
			get mapHops() {
				return mapHops;
			},
		};
	}
	return () => {
		controller.abort();
		round?.destroy();
		stop?.();
		endMusic();
		clearEffects();
		setSymbolPool();
		getAhead([]);
		app.replaceChildren();
	};
}
