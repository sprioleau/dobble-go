import { ATTACKS, type AttackKind, getBadgeSvg } from "@/game/attacks";
import { getComboPitch, playEffect, playIncoming } from "@/game/audio";
import { Board } from "@/game/board";
import type { Point } from "@/game/deal";
import { setSymbolPool } from "@/game/deal";
import { celebrate, clearEffects, showPoints } from "@/game/effects";
import { boo, cheer } from "@/game/feedback";
import { preferences } from "@/game/preferences";
import { addSymbols, createSymbolImage } from "@/game/symbols";
import { type Actor, cost, forgetFrames, isStill, onFrame, uniq, warmUp } from "./anim";
import { BOSSES, BURST, FACE, face, HERO, ICONS, LANDS, RIGS, Stage, StageFx, star, sym } from "./art";
import CREDITS from "./credits.json";
import { cutIn, Film, SCENES } from "./films";
import { MAPS, mountMap } from "./map";
import { duck, holdTune, music, playStart, preload, refreshSound, setTune, startMusic, type Tune } from "./music";
import { type MapName, readSave, writeSave } from "./save";
import { REVEAL, revealFx, SHADOWS, TURN } from "./shadow";
import "./story.scss";
import { createRound, getKingPhases, isBoss, LEVELS, type Power, type Round, type Speed, WORLDS } from "./rules";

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

	const $$ = (selector: string, root: ParentNode = app) => root.querySelector<HTMLElement>(selector);

	/* What is remembered on this device */
	const save = readSave(LEVELS.length);
	const store = () => writeSave(save);
	const isDone = (level: number) => (save.stars[level] ?? 0) > 0;
	const current = () => {
		const next = LEVELS.findIndex((_, index) => !isDone(index));
		return next < 0 ? LEVELS.length - 1 : next;
	};
	const isOpen = (level: number) => save.open || level <= current();
	const worldsDone = () => {
		const n = WORLDS.findIndex((_, world) => !LEVELS.every((level, index) => level.world !== world || isDone(index)));
		return n < 0 ? 6 : n;
	};
	/** Each world has its own tune. Dizzy's battle has another, and the King has one for before and one for the fight. */
	const TUNES: Tune[] = ["rink", "camp", "orchard", "light", "power", "castle"];
	const tuneBefore = (index: number): Tune => {
		const { world } = LEVELS[index]!;
		return world === 5 ? "castle-arrive" : TUNES[world]!;
	};
	const tuneFor = (index: number): Tune => {
		const level = LEVELS[index]!;
		return level.world === 0 && isBoss(level) ? "rink-boss" : TUNES[level.world]!;
	};
	const isBeaten = (world: number) =>
		LEVELS.every((level, index) => level.world !== world || !isBoss(level) || isDone(index));

	/* The symbols that are back. The King took most of them, and every level brings some home. */
	const DRINKS = [22, 23, 24];
	const ORDER = Array.from({ length: 100 }, (_, index) => (index * 37) % 100).filter(
		(symbol) => !DRINKS.includes(symbol),
	);
	const START = 49;
	const PER_LEVEL = 3;
	const BADGES: AttackKind[] = ["spin", "blink", "swap", "spotlight", "jitter"];
	const countBack = () => START + LEVELS.filter((_, index) => isDone(index)).length * PER_LEVEL;
	/** `squad`: whose buttons are on the screen. Their badges stay off the disks, so that "tap to match" never looks like "tap to use". */
	function updatePool(squad: Power[] = []) {
		const badges = BADGES.flatMap((kind, world) =>
			isBeaten(world) && !squad.includes(kind) ? (badgeSymbols?.[world] ?? []) : [],
		);
		setSymbolPool([...ORDER.slice(0, countBack()), ...badges]);
	}

	const getPowers = (): Power[] => [
		"clear",
		...WORLDS.slice(0, 5).flatMap(({ power }, world) => (isBeaten(world) || save.open ? [power] : [])),
	];
	const WHO = {
		clear: "slice",
		spin: "dizzy",
		blink: "flick",
		swap: "twins",
		spotlight: "iris",
		jitter: "zap",
	} as Record<Power, string>;
	const CAST = ["dizzy", "flick", "twins", "iris", "zap", "king"];
	/** What each power does to whoever it lands on. */
	const CLIP = {
		spin: "hitSpin",
		blink: "hitBlink",
		swap: "hitSwap",
		spotlight: "hitSpotlight",
		jitter: "hitJitter",
	} as Record<string, string>;
	/** A boss stays a shadow until the battle with them, on every screen. */
	const isHidden = (world: number) => !isBeaten(world) && !save.met.includes(world);
	const getCast = (world: number) => `${CAST[world]!}${isHidden(world) ? "-shadow" : ""}`;
	const getRival = (world: number) => (isHidden(world) ? "Your rival" : WORLDS[world]!.bossName);
	const getName = (level: (typeof LEVELS)[number]) =>
		isBoss(level) && isHidden(level.world) ? "Boss battle" : level.name;
	const getText = (level: (typeof LEVELS)[number]) => {
		if (!isHidden(level.world)) return level.text;
		if (isBoss(level))
			return level.slots
				? "This boss uses the powers you leave behind, so pick your three with care."
				: level.text.replace(/ to [^.]+\./, " to a mystery rival.");
		return level.text.replace(new RegExp(WORLDS[level.world]!.bossName, "i"), "your rival");
	};
	const MYSTERY = '<i class="badge mystery" role="img" aria-label="a surprise">?</i>';
	const NAMES = {
		clear: "Slice",
		spin: "Dizzy",
		blink: "Flick",
		swap: "The twins",
		spotlight: "Iris",
		jitter: "Zap",
	} as Record<Power, string>;
	const DOES = {
		clear: "Clears some wrong symbols",
		spin: "Spins a rival",
		blink: "Makes a rival blink",
		swap: "Muddles a rival",
		spotlight: "Dims a rival's lights",
		jitter: "Shakes a rival",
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
		shownAt = 0;
	// The second half of a double tap must not press whatever the next screen has in that place
	app.addEventListener(
		"click",
		(event) => {
			if (event.detail > 0 && !round && performance.now() - shownAt < 250) {
				event.stopPropagation();
				event.preventDefault();
			}
		},
		{ capture: true, signal },
	);
	function show(html: string) {
		round?.destroy();
		round = undefined;
		stop?.();
		stop = refit = undefined;
		clearEffects();
		app.innerHTML = html;
		const name = app.firstElementChild!.className;
		if (name !== shown) {
			// Nothing can have been tapped before the first screen
			if (shown) shownAt = performance.now();
			shown = name;
		}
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
	const TALL: Record<string, number> = { king: 0.88 };
	const place = (stage: Stage, id: string, at: At) => {
		const actor = stage.add((RIGS as Record<string, unknown>)[id], { x: at.x, y: 306, h: 150 });
		return Object.assign(actor, { at });
	};

	/* The map */
	let mapHops = 0;
	/** Writes the speed, the sound and the card again, without a new map. */
	let dressMap: (() => void) | undefined;
	function showMap() {
		setTune("map");
		const at = worldsDone() === 6 ? LEVELS.length : current();
		const total = save.stars.reduce((sum, count) => sum + (count ?? 0), 0);
		show(`<div class="screen map"></div>`);
		const map = mountMap($(".map"), save.map, {
			from: Math.min(save.stop, at),
			to: at,
			stars: total,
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
				more.setAttribute("aria-label", "More: open every level, the cast, the map, credits");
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
			},
			card(card: HTMLElement, index: number) {
				const level = LEVELS[index]!,
					land = LANDS[level.world]!,
					mine = LEVELS.flatMap((each, n) => (each.world === level.world ? [n] : []));
				const isAll = at === LEVELS.length && index === LEVELS.length - 1;
				const wins = level.world < 5 ? (isHidden(level.world) ? MYSTERY : badge(WORLDS[level.world]!.power)) : "";
				card.innerHTML = `<div class="m5-thumb" style="background:${land.lite}"><svg width="48" height="48" viewBox="-24 -24 48 48" aria-hidden="true">${uniq(sym(land.sym, 0, 0, 44))}</svg></div><div class="m5-mid"><b>${isAll ? "The disk is whole" : land.name}</b><span>${isAll ? "Every symbol is back" : isBoss(level) ? getName(level) : `Level ${mine.indexOf(index) + 1}: ${level.name}`}</span><div class="m5-pips">${mine.map((n) => `<i data-state="${isDone(n) ? "done" : n === index ? "now" : ""}"></i>`).join("")}${wins ? `<small>wins</small>${wins}` : ""}</div></div><button class="m5-play" type="button" data-level="${index}" ${isOpen(index) ? "" : "disabled"}>${isDone(index) ? "Again" : "Play"}</button>`;
			},
			/** A lair, or any stop in a finished world, opens that world's levels. Other stops only show on the card. */
			onWorld(index: number) {
				const { world } = LEVELS[index]!;
				if (!isOpen(index) || !(isBoss(LEVELS[index]!) || isBeaten(world) || save.open)) return;
				playEffect("select");
				const box = $(`.m5-taps [data-stop="${index}"]`).getBoundingClientRect();
				wipe(box.x + box.width / 2, box.y + box.height / 2, () => showWorld(world));
			},
			onLand() {
				mapHops++;
				playEffect("navigate", 4);
			},
		});
		save.stop = at;
		store();
		dressMap = map.dress;
		stop = () => {
			dressMap = undefined;
			map.destroy();
		};
		preload(at === LEVELS.length ? "map" : tuneBefore(at));
	}
	/** For people who want to see everything without playing it all. */
	function showLook() {
		const sheet = document.createElement("div");
		sheet.className = "sheet";
		sheet.innerHTML = `<section class="card" role="dialog" aria-label="Just looking">${word("Just looking?", "title")}<button class="go" data-do="open">${word(save.open ? "Lock levels again" : "Open every level")}</button><button class="go pink" data-do="gallery">${word("Meet the cast")}</button><button class="go green" data-do="maps">${word("Change map")}</button><button class="go blue" data-do="credits">${word("Credits")}</button><button class="link" data-do="close">Back to the map</button></section>`;
		app.append(sheet);
		$('[data-do="open"]', sheet).focus({ preventScroll: true });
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
				save.map = name;
				store();
				showMap();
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
				.join(", ")}, and the sounds that start a level.</p></section></div>`,
		);
	}

	/* A world's levels */
	function showWorld(world: number) {
		const { name } = WORLDS[world]!;
		const rows = LEVELS.map((level, index) =>
			level.world !== world
				? ""
				: `<button class="row" data-level="${index}" ${isOpen(index) ? "" : "disabled"}>${isOpen(index) ? `<b>${index + 1}</b>` : ICONS.lock}<span>${getName(level)}</span>${stars(save.stars[index] ?? 0)}</button>`,
		).join("");
		show(
			`<div class="screen world">${header("")}<div class="big"></div><section class="card"><h2>${name}</h2>${rows}</section></div>`,
		);
		setStage(world, (stage) => {
			const boss = place(stage, getCast(world), { x: 195 });
			if (isBeaten(world)) boss.play("cheer");
		});
	}

	/* Before a level: the goal, and who comes along */
	function showLevel(index: number) {
		setTune(tuneBefore(index));
		preload(tuneFor(index));
		const level = LEVELS[index]!;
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
					: (level.always ?? []);
			show(`<div class="screen ready">${header("")}<div class="big"><span class="against">${against.map((each) => badge(each.kind, each.level)).join("")}</span></div>
		<section class="card"><h2>${getName(level)}</h2><p class="goal">${getText(level)}</p>
		${powers.length > 1 ? `<h3>${powers.length > slots ? `Pick ${slots} to come along` : "Your squad"}</h3><div class="squad">${powers.map((each) => `<button data-power="${each}" aria-pressed="${squad.includes(each)}" ${powers.length > slots ? "" : "disabled"}>${face(WHO[each]!, squad.includes(each) ? "happy" : "calm")}${chip(each)}<span>${NAMES[each]}</span></button>`).join("")}</div>` : `<div class="tip">${face("slice", "happy")}<p>Three matches charge Slice up. Then tap Slice to clear away some wrong symbols.</p></div>`}
		<button class="go" data-do="start">${word("Play")}</button></section></div>`);
			setStage(level.world, (stage) => {
				place(stage, "slice", king ? { x: 58, k: 0.5, edge: "left" } : { x: 78, k: 0.56, edge: "left" });
				place(
					stage,
					getCast(level.world),
					king ? { x: 250, k: 0.8, edge: "right" } : { x: 215, k: 0.94, edge: "right" },
				);
			});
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
			id = CAST[level.world]!,
			isTwins = id === "twins";
		const bossName = isMystery && !isBoss(level) ? "Your rival" : WORLDS[level.world]!.bossName,
			short = isMystery ? "Rival" : bossName,
			isPair = isTwins && bossName !== "Your rival";
		const game = createRound(level, squad, { speed: save.speed, help: save.losses[index] ?? 0 });
		const { state } = game;
		updatePool(squad);
		const isBattle = goal.type === "boss";
		const hasRival = level.pace !== undefined;
		show(`<div class="screen play" data-goal="${goal.type}">
	${header(`<img class="logo" src="/images/logo.svg" alt="Dobble Go">`, `<button class="tool" data-do="pause" aria-label="Pause">${ICONS.pause}</button>`)}
	${isBattle ? `<div class="beam">${face("slice")}<div class="bar" role="img" aria-label="The star"><i class="mine"></i><b class="burst">${BURST}</b></div>${face(getCast(level.world))}</div>` : `<div class="card goalcard">${word(level.name)}<div class="meter"></div></div>`}
	<div class="stage"></div>
	<footer><div class="squadbar">${squad.map((kind, slot) => `<button data-use="${slot}" aria-label="${NAMES[kind]}: ${DOES[kind]}">${face(WHO[kind]!)}${chip(kind)}</button>`).join("")}</div><div class="say"><p aria-live="polite">${isBattle ? "Match to push the star" : getText(level).split(".")[0]}</p></div>${game.limit ? `<div class="clock">${ICONS.clock}${word("", "time")}</div>` : ""}</footer></div>`);
		const isFake = goal.type === "fake";
		const table = $(".stage");
		const elements = {
			meter: app.querySelector(".meter"),
			burst: app.querySelector<HTMLElement>(".burst"),
			mine: app.querySelector<HTMLElement>(".mine"),
			time: app.querySelector(".time"),
			clock: app.querySelector<HTMLElement>(".clock"),
			say: $(".say p"),
		};
		let isPaused = false,
			isOver = false,
			countdown = 1.9,
			drawn = "";

		/* The two fighters, above the disks */
		const scene = new Stage(level.world);
		app.prepend(scene.element);
		const slice = scene.add(HERO, { x: SLICE_X, y: 306, h: 90 });
		const boss = scene.add(isMystery ? SHADOWS[level.world] : BOSSES[level.world], { x: 200, y: 306, h: 170 });
		boss.element.after(slice.element);
		const spots = { slice: { x: SLICE_X, y: 306, h: 90 }, boss: { x: 200, y: 306, h: 170 } };
		refit = () => {
			const top = isBattle ? 110 : 62;
			// About a fifth of the screen for the fight, and the rest for the disks
			const tall = isBattle ? Math.max(128, size.h * 0.24 - 22) : Math.max(150, size.h * 0.235);
			const bottom = scene.fit(size.w, size.h, top + tall, size.col);
			const { scale } = scene;
			spots.boss = {
				x: isBattle ? 206 : isTwins ? 292 : 298,
				y: 306,
				h: (tall * (isTwins ? (isBattle ? 1 : 0.72) : 0.98) * (TALL[id] ?? 1)) / scale,
			};
			const small = (isBattle ? tall * 0.62 : Math.min(88, tall - 78)) / scale;
			spots.slice = { x: edgeX(scene, small, "left"), y: 306, h: small };
			boss.put(spots.boss);
			slice.put(spots.slice);
			if (size.play > size.col * 1.2) {
				// A wide window has room for a wide fight
				const half = size.play / 2 / scale;
				spots.slice.x = 195 - Math.min(half - small * 0.5, isBattle ? 160 : 260);
				spots.boss.x = 195 + Math.min(half - spots.boss.h * 0.55, isBattle ? 62 : 250);
			}
			boss.put(spots.boss);
			slice.put(spots.slice);
			// His glove has to arrive where the star lands
			slice.reach = Math.max(0, spots.boss.x - spots.boss.h * 0.29 - spots.slice.x - small * 0.68);
			table.style.top = `${bottom}px`;
		};
		refit();
		const mine = squad.flatMap((kind) => CLIP[kind] ?? []),
			theirs = game.phases.flatMap(({ kinds }) => kinds.map((kind) => CLIP[kind] ?? "hitJitter"));
		const lit = isBattle && isMystery ? ({ rig: BOSSES[level.world], line: boss.line } as unknown as Actor) : boss;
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
			const layer = document.createElement("div");
			layer.className = "cut";
			const film = cutIn(kind);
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

		const board: Board = new Board(table, {
			symbolsPerDisk: level.symbols,
			...(isFake ? { realDisks: 3, decoys: 1 } : {}),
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
			const value = game.getValue();
			const events = game.match();
			const isBlock = events.some(({ type }) => type === "blocked");
			cheer(
				point,
				goal.type === "spark" ? "Got it" : `+${value}`,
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
						: goal.type === "boss"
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

		function handle(events: ReturnType<Round["match"]>) {
			for (const event of events) {
				if (event.type === "rival") {
					boss.play("cheer");
					const box = boss.element.getBoundingClientRect();
					showPoints(
						box.x + box.width / 2,
						box.y + box.height * 0.45,
						goal.type === "spark" ? "Mine" : isBattle ? "-1" : "+1",
						"bad",
					);
					playEffect("navigate", -5);
					say(goal.type === "spark" ? `${bossName} ${isPair ? "have" : "has"} the spark` : `${bossName} found one`);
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
			board.setStopped(true);
			calm();
			// The last blow still lands
			for (const task of wait.splice(0)) if (task.keep) wait.push(task);
			const { won } = state;
			say(
				won
					? "You did it"
					: state.time <= 0 && game.limit
						? "Time is up"
						: `${bossName} ${isPair ? "win" : "wins"} this one`,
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
				wipe(size.w / 2 + (spots.boss.x - 195) * scene.scale, scene.floor - spots.boss.h * 0.3 * scene.scale, leave),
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
				say(
					kind === "clear"
						? "Wrong symbols cleared"
						: level.seconds
							? "The clock stops for 4 seconds"
							: `${bossName} ${isPair ? "slow" : "slows"} down`,
				);
				if (kind === "clear") slice.play("attack", { force: true });
				else {
					// It lands even in the middle of a wind-up, which it blocks
					boss.play(CLIP[kind]!, { force: events.some(({ type }) => type === "blocked") });
					scene.hit(kind, spots.boss);
					scene.bump();
				}
				handle(events);
			});
		}
		for (const button of app.querySelectorAll<HTMLElement>("[data-use]"))
			button.onclick = () => use(Number(button.dataset.use));

		const dots = (done: number, total: number, kind = "") =>
			`<span class="dots ${kind}" data-many="${total > 5}">${Array.from({ length: total }, (_, n) => `<i data-on="${n < done}"></i>`).join("")}</span>`;
		function draw() {
			const { mine, theirs, row, used, push, time, holder } = state;
			let meter = "";
			if (goal.type === "race")
				meter = `<div class="two"><b>You</b>${dots(mine, goal.to)}<b>${short}</b>${dots(theirs, goal.to, "red")}</div>`;
			if (goal.type === "clock" || goal.type === "fake") meter = dots(mine, goal.to);
			if (goal.type === "basket") meter = dots(mine, goal.to, "cherry");
			if (goal.type === "row") meter = dots(row, goal.to);
			if (goal.type === "powers")
				meter = `<div class="two"><b>Powers</b>${dots(used, goal.to)}<b>${short}</b>${dots(theirs, goal.rivalTo, "red")}</div>`;
			if (goal.type === "spark")
				meter = `<div class="hold" data-holder="${holder}"><b>You</b><span><i style="width:${(mine / goal.to) * 100}%"></i></span><b>${short}</b><span class="red"><i style="width:${(theirs / goal.to) * 100}%"></i></span></div>`;
			const key = `${meter}${Math.ceil(time)}${push}${state.freeze > 0}${state.powers.map(({ charge, left }) => `${charge}${left > 0}`)}`;
			if (key === drawn) return;
			drawn = key;
			if (elements.meter) elements.meter.innerHTML = meter;
			if (goal.type === "boss" && elements.burst && elements.mine) {
				const share = Math.max(0.04, Math.min(0.96, 0.5 + push / goal.lead / 2)) * 100;
				elements.burst.style.left = `${share}%`;
				elements.mine.style.width = `${share}%`;
			}
			if (elements.time && elements.clock) {
				elements.time.textContent = String(Math.ceil(time));
				elements.clock.dataset.state = state.freeze > 0 ? "frozen" : time <= 8 ? "urgent" : "";
			}
			state.powers.forEach(({ charge, left }, slot) => {
				const button = app.querySelector<HTMLElement>(`[data-use="${slot}"]`);
				if (!button) return;
				button.dataset.state = left > 0 ? "on" : charge >= game.perCharge ? "ready" : "";
				button.style.setProperty("--charge", String(charge / game.perCharge));
			});
		}
		const count = document.createElement("div");
		count.className = "countdown";
		table.append(count);
		board.setStopped(true);
		draw();

		/* The first battle with a boss opens on their shadow. A lamp finds them, they step into the light, and a tap skips it */
		let reveal = isBattle && isMystery ? 0 : REVEAL;
		let endReveal: (() => void) | undefined;
		const skip = document.createElement("button");
		const unveil = () => {
			if (save.met.includes(level.world)) return;
			save.met.push(level.world);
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
					board.setStopped(false);
				}
				return;
			}
			board.setSize(state.clear > 0 ? Math.max(3, level.symbols - (level.symbols > 5 ? 2 : 1)) : level.symbols);
			board.setAttacks([...(level.always ?? []), ...state.attack]);
			board.tick(seconds);
			table.dataset.frozen = String(slips > 1 && board.isLocked);
			handle(game.tick(seconds));
			if (!isOver) draw();
		});

		function pause(next = !isPaused) {
			if (isOver || isPaused === next) return;
			isPaused = next;
			if (countdown <= 0) board.setStopped(next);
			holdTune(next);
			if (next) {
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

	function showResult(index: number, game: Round, squad: Power[]) {
		const level = LEVELS[index]!;
		const result = game.getStars();
		const isFirst = result.won && !isDone(index);
		if (result.won) {
			save.stars[index] = Math.max(save.stars[index] ?? 0, result.count);
			delete save.losses[index];
		} else save.losses[index] = (save.losses[index] ?? 0) + 1;
		const bossName = getRival(level.world),
			id = getCast(level.world);
		store();
		updatePool();
		forgetFrames();
		if (isFirst && isBoss(level)) {
			showAfterBoss(level.world);
			return;
		}
		const why = (text: string, on: boolean) => `<li data-on="${on}">${on ? ICONS.check : "<i></i>"}${text}</li>`;
		const wins = level.pace ? `${bossName} ${bossName === "The twins" ? "win" : "wins"} this one` : "Time is up";
		show(`<div class="screen result">${header("")}<div class="big"></div><section class="card"><h2>${result.won ? "You did it" : wins}</h2>
	${result.won ? `${stars(result.count)}<ul>${why("Finished", true)}${why("One wrong tap or none", result.careful)}${why(level.pace && !isBoss(level) ? "Well ahead" : "Time to spare", result.fast)}</ul>${isFirst ? `<p class="goal">3 more symbols are back on the disk.</p>` : ""}` : `<p class="goal">${game.state.wrong > 3 ? "Take a good look before you tap. Wrong taps cost time." : squad.length && game.state.used === 0 ? "Your squad can help. Tap a teammate when they glow." : "So close. It gets a little easier each time you try."}</p>`}
	${result.won ? `<button class="go" data-do="map">${word("Next")}</button><button class="link" data-level="${index}">Play again</button>` : `<button class="go" data-level="${index}">${word("Try again")}</button><button class="link" data-do="map">Back to the map</button>`}</section></div>`);
		setStage(level.world, (stage) => {
			if (result.won) {
				place(stage, "slice", { x: 150, k: 0.8, edge: "left" }).play("cheer", { stay: true });
				place(stage, id, { x: 300, k: 0.62, edge: "right" });
			} else {
				place(stage, "slice", { x: 66, k: 0.5, edge: "left" });
				place(stage, id, { x: 250, k: 0.94, edge: "right" }).play("cheer", { stay: true });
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
			isOpening = false;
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
	const FILMS: Record<number, string> = { 0: "dizzy-joins", 2: "king-looms", 5: "king-plays" };
	function showAfterBoss(world: number) {
		const next = world === 5 ? showEnding : () => showReward(world);
		setTune(world === 5 ? "ending" : world === 2 ? "castle-arrive" : TUNES[world]!);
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
	function showFilm(id: string, next: () => void) {
		show(`<div class="screen cinema"><button class="skip" data-do="skip">Skip</button></div>`);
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
		setTune(TUNES[world]!);
		show(
			`<div class="screen cinema reward"><button class="skip" data-do="map">Skip</button><button class="go" data-do="map">${word("On we go")}</button></div>`,
		);
		const film = mountFilm(`power-${power}`);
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
			`<div class="screen cinema ending"><button class="go" data-do="map" data-on="true">${word("See the map")}</button></div>`,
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
	const CAST_NAMES: Record<string, string> = {
		slice: "Slice",
		dizzy: "Dizzy",
		flick: "Flick",
		twins: "The twins",
		iris: "Iris",
		zap: "Zap",
		king: "The King",
	};
	const FILM_NAMES: Record<string, string> = {
		"dizzy-joins": "Dizzy joins",
		"king-looms": "The King looms",
		"king-plays": "The King plays",
		"power-spin": "Power: spin",
		"power-blink": "Power: blink",
		"power-swap": "Power: swap",
		"power-spotlight": "Power: spotlight",
		"power-jitter": "Power: jitter",
	};
	function showGallery(id = "slice", clip = "idle") {
		const isLocked = (each: string) => CAST.includes(each) && isHidden(CAST.indexOf(each)) && !save.open;
		const isSecret = isLocked(id),
			body = isSecret ? `${id}-shadow` : id;
		const NEEDS: Record<string, number> = { "dizzy-joins": 0, "king-looms": 2, "king-plays": 5 };
		const hasSeen = (film: string) =>
			save.open || isBeaten(NEEDS[film] ?? WORLDS.findIndex(({ power }) => film === `power-${power}`));
		const rig = (RIGS as Record<string, { clips: Record<string, { dur: number; hold?: boolean }> }>)[id]!;
		const world = Math.max(0, CAST.indexOf(id));
		show(
			`<div class="screen gallery">${header(word(isSecret ? "Who is it?" : CAST_NAMES[id]!, "title"))}<div class="big"></div><section class="card"><div class="people">${["slice", ...CAST].map((each) => (isLocked(each) ? `<button disabled aria-label="Somebody you have not met yet">${face(`${each}-shadow`)}</button>` : `<button data-who="${each}" aria-label="${CAST_NAMES[each]}" aria-pressed="${each === id}">${face(each)}</button>`)).join("")}</div><div class="clips">${Object.keys(
				rig.clips,
			)
				.map((each) => `<button data-clip="${each}">${CLIP_NAMES[each] ?? each}</button>`)
				.join("")}</div><div class="clips films">${Object.keys(SCENES)
				.filter(hasSeen)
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
			if (name.startsWith("windup") && world >= 0 && id !== "slice")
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
			button.onclick = () => showFilm(button.dataset.film!, () => showGallery(id));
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
				go(() => showLevel(Number(level)));
			} else if (world !== undefined) {
				playEffect("select");
				go(() => showWorld(Number(world)));
			} else if (action === "map") {
				playEffect("navigate");
				go(showMap);
			} else if (action === "speed") {
				save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % 3]!;
				store();
				playEffect("navigate");
				dressMap?.();
			} else if (action === "open") {
				save.open = !save.open;
				store();
				updatePool();
				showMap();
			} else if (action === "look") showLook();
			else if (action === "close") $(".sheet")?.remove();
			else if (action === "gallery") showGallery();
			else if (action === "credits") showCredits();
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
	badgeSymbols ??= addSymbols(
		BADGES.map((kind) =>
			getBadgeSvg(kind).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" '),
		),
	);
	const endMusic = startMusic();
	updatePool();
	showMap();
	if (process.env.NODE_ENV !== "production") {
		/** For the robot players that test this. */
		(globalThis as Record<string, unknown>).story = {
			get round() {
				return round;
			},
			save,
			showLevel,
			showReward,
			showAfterBoss,
			showFilm,
			showEnding,
			showGallery,
			showMap,
			showWorld,
			showCredits,
			music,
			get film() {
				return lastFilm;
			},
			play,
			updatePool,
			LEVELS,
			SCENES,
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
		app.replaceChildren();
	};
}
