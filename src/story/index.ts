import { ATTACKS, type AttackKind, getBadgeSvg } from "@/game/attacks";
import { getComboPitch, playEffect, playIncoming, playSong, stopSong } from "@/game/audio";
import { Board } from "@/game/board";
import type { Point } from "@/game/deal";
import { setSymbolPool } from "@/game/deal";
import { celebrate, clearEffects, flyBadge, showPoints } from "@/game/effects";
import { boo, cheer } from "@/game/feedback";
import { preferences } from "@/game/preferences";
import { addSymbols } from "@/game/symbols";
import { ART } from "./art";
import "./story.scss";
import { createRound, getKingPhases, isBoss, LEVELS, type Power, type Round, type Speed, WORLDS } from "./rules";

/** The story's own symbols come after the game's 100. */
let badgeSymbols: number[] | undefined;

/**
 * Runs story mode inside `app` until the returned function is called. `onHome` leaves for the home screen.
 * Like the board, it draws outside React because it changes every frame.
 */
export function startStory(app: HTMLElement, onHome: () => void) {
	const controller = new AbortController();
	const { signal } = controller;
	const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = app) =>
		root.querySelector<T>(selector)!;

	/* What is remembered on this device */
	type Save = { stars: number[]; speed: Speed; squad: Power[]; losses: Record<number, number> };
	const KEY = "dobble-go-story:1";
	// `/story?open` unlocks every level, for looking around
	const save: Save = { stars: [], speed: "easy", squad: ["clear"], losses: {} };
	const isUnlocked = new URLSearchParams(location.search).has("open");
	try {
		Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? "{}"));
	} catch {
		/* storage is blocked, so start fresh */
	}
	const store = () => {
		try {
			localStorage.setItem(KEY, JSON.stringify(save));
		} catch {
			/* lasts until the page closes */
		}
	};
	const isDone = (level: number) => (save.stars[level] ?? 0) > 0;
	const current = () => {
		const next = LEVELS.findIndex((_, index) => !isDone(index));
		return next < 0 ? LEVELS.length - 1 : next;
	};
	const isOpen = (level: number) => isUnlocked || level <= current();
	const worldsDone = () => {
		const n = WORLDS.findIndex((_, world) => !LEVELS.every((level, index) => level.world !== world || isDone(index)));
		return n < 0 ? 6 : n;
	};
	/** Each world has its own tune, and it speeds up a little for the boss. */
	function playWorldSong(index: number) {
		const level = LEVELS[index]!;
		playSong(WORLDS[level.world]!.song, isBoss(level) ? 1.08 : 1);
	}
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
	function updatePool() {
		const badges = BADGES.flatMap((_, world) => (isBeaten(world) ? (badgeSymbols?.[world] ?? []) : []));
		setSymbolPool([...ORDER.slice(0, countBack()), ...badges]);
	}

	const getPowers = (): Power[] => [
		"clear",
		...WORLDS.slice(0, 5).flatMap(({ power }, world) => (isBeaten(world) || isUnlocked ? [power] : [])),
	];
	const HERO: Record<Power, string> = {
		clear: "pizza",
		spin: "donut",
		blink: "flame",
		swap: "cherries",
		spotlight: "eyeball",
		jitter: "bolt",
	} as Record<Power, string>;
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
	const face = (name: string, mood = "calm") => `<i class="face">${ART.faces[name][mood]}</i>`;
	const cast = (name: string, mood = "calm") => `<i class="cast" data-name="${name}">${ART.cast[name][mood]}</i>`;
	const word = (text: string, extra = "") => `<span class="word ${extra}">${text}</span>`;
	const stars = (count: number) =>
		`<span class="stars">${[0, 1, 2].map((n) => `<i>${ART.star[Number(n < count)]}</i>`).join("")}</span>`;
	const backdrop = (html: string) => `<div class="bg"><div>${html}</div></div>`;
	const header = (middle: string, tools = "") =>
		`<header><button class="round" data-do="map" aria-label="Back to the map">${ART.icons.back}</button><div class="middle">${middle}</div><div class="tools">${tools}<button data-do="sound" aria-label="Sound" aria-pressed="${preferences.isSoundOn()}">${ART.icons.sound}</button></div></header>`;

	/** The screens are designed for a phone about 390 x 844. Smaller and bigger windows scale the whole thing. */
	function fitBackdrop() {
		const width = Math.min(innerWidth, innerHeight * 0.62);
		const zoom = Math.min(width / 380, innerHeight / 740);
		const [w, h] = [width / zoom, innerHeight / zoom];
		Object.assign(app.style, { zoom: String(zoom), width: `${w}px`, height: `${h}px` });
		app.style.setProperty("--k", String(Math.max(w / 390, h / 844)));
		// The whole disk has to show between the counter and the card
		const map = Math.min(w / 390, (h - 62 - 158) / 530);
		app.style.setProperty("--map", String(map));
		app.style.setProperty("--map-top", `${62 + (h - 62 - 158 - 530 * map) / 2 - 122 * map}px`);
		app.dataset.sideways = String(innerHeight < 480 && innerWidth > innerHeight);
	}
	addEventListener("resize", fitBackdrop, { signal });

	let round: Play | undefined;
	function show(html: string) {
		round?.destroy();
		round = undefined;
		clearEffects();
		app.innerHTML = html;
		fitBackdrop();
	}

	/* The map */
	const PLACES = [
		[118, 560],
		[308, 520],
		[74, 430],
		[72, 285],
		[322, 280],
		[195, 225],
	] as const;
	const TAGS = [
		[118, 632],
		[308, 598],
		[76, 493],
		[76, 340],
		[306, 340],
		[195, 283],
	] as const;
	function showMap() {
		stopSong();
		const done = worldsDone();
		const level = current();
		const here = Math.min(5, LEVELS[level]!.world);
		const spots = WORLDS.map(({ name }, world) => {
			const [x, y] = PLACES[world]!;
			const [tx, ty] = TAGS[world]!;
			const first = LEVELS.findIndex((each) => each.world === world);
			const open = isOpen(first);
			return `<button class="place" data-world="${world}" style="left:${x}px;top:${y}px" ${open ? "" : "disabled"} aria-label="${name}${open ? "" : ", locked"}"></button><span class="tag" data-state="${world < done ? "done" : open ? "open" : "locked"}" style="left:${tx}px;top:${ty}px">${open ? "" : ART.icons.lock}${word(name)}</span>`;
		}).join("");
		const friends = WORLDS.slice(0, 5)
			.map(({ boss }, world) =>
				isBeaten(world)
					? `<div class="friend" style="left:${[150, 236, 118, 148, 322][world]}px;top:${[566, 548, 424, 388, 392][world]}px">${cast(boss, "happy")}</div>`
					: "",
			)
			.join("");
		const [hx, hy] = [
			[196, 480],
			[212, 470],
			[168, 384],
			[172, 388],
			[226, 388],
			[226, 388],
		][here]!;
		show(`${backdrop(ART.bg.map)}<div class="screen map"><div class="disk-map"><div class="art">${ART.maps[done]}${spots}${friends}<div class="hero" style="left:${hx}px;top:${hy}px">${cast("pizza", done === 6 ? "happy" : "calm")}</div></div></div>
	<header><div class="start"><button class="round" data-do="home" aria-label="Home">${ART.icons.back}</button><button class="pill" data-do="speed">${word({ easy: "Easy", medium: "Medium", hard: "Hard" }[save.speed])}</button></div><div class="count" aria-label="${countBack()} of 97 symbols are back">${countBack()} of 97</div><div class="tools"><button data-do="sound" aria-label="Sound" aria-pressed="${preferences.isSoundOn()}">${ART.icons.sound}</button></div></header>
	<section class="card next">${done === 6 ? `${face("king", "happy")}<div><h2>The disk is whole</h2><p>Every symbol is back. Play any level again for more stars.</p></div>` : `${face(WORLDS[here]!.boss, "attack")}<div><h2>${WORLDS[here]!.name}</h2><p>${LEVELS[level]!.name}</p></div><button class="go" data-level="${level}">${word("Play")}</button>`}</section></div>`);
	}

	/* A world's levels */
	function showWorld(world: number) {
		const { name, boss, key } = WORLDS[world]!;
		const rows = LEVELS.map((level, index) =>
			level.world !== world
				? ""
				: `<button class="row" data-level="${index}" ${isOpen(index) ? "" : "disabled"}>${isOpen(index) ? `<b>${index + 1}</b>` : ART.icons.lock}<span>${level.name}</span>${stars(save.stars[index] ?? 0)}</button>`,
		).join("");
		show(
			`${backdrop(ART.bg[key])}<div class="screen world">${header("")}${word(name, "title")}<div class="big">${cast(boss, isBeaten(world) ? "happy" : "attack")}</div><section class="card">${rows}</section></div>`,
		);
	}

	/* Before a level: the goal, and who comes along */
	function showLevel(index: number) {
		const level = LEVELS[index]!;
		const { key, boss, power } = WORLDS[level.world]!;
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
			show(`${backdrop(ART.bg[key])}<div class="screen ready">${header("")}${word(level.name, "title")}<div class="big">${cast(boss, isBoss(level) ? "attack" : "calm")}${against.map((each) => badge(each.kind, each.level)).join("")}</div>
		<section class="card"><p class="goal">${level.text}</p>
		${powers.length > 1 ? `<h3>${powers.length > slots ? `Pick ${slots} to come along` : "Your squad"}</h3><div class="squad">${powers.map((each) => `<button data-power="${each}" aria-pressed="${squad.includes(each)}" ${powers.length > slots ? "" : "disabled"}>${face(HERO[each]!, squad.includes(each) ? "happy" : "calm")}${badge(each)}<span>${NAMES[each]}</span></button>`).join("")}</div>` : `<div class="tip">${face("pizza", "happy")}<p>Three matches charge Slice up. Then tap Slice to clear away some wrong symbols.</p></div>`}
		<button class="go" data-do="start">${word("Play")}</button></section></div>`);
			$('[data-do="start"]').onclick = () => {
				save.squad = squad;
				store();
				playEffect("start");
				play(index, squad);
			};
			for (const button of app.querySelectorAll<HTMLElement>("[data-power]"))
				button.onclick = () => {
					const picked = button.dataset.power as Power;
					if (squad.includes(picked)) return;
					squad = [...squad, picked].slice(-slots);
					playEffect("navigate");
					draw();
				};
		};
		draw();
	}

	/* Playing */
	type Play = { destroy: () => void; round: Round; board: Board; index: number };
	function play(index: number, squad: Power[]) {
		const level = LEVELS[index]!;
		const { goal } = level;
		const { key, boss, bossName } = WORLDS[level.world]!;
		const game = createRound(level, squad, { speed: save.speed, help: save.losses[index] ?? 0 });
		const { state } = game;
		const isBattle = goal.type === "boss";
		const hasRival = level.pace !== undefined;
		show(`${backdrop(ART.bg[key])}<div class="screen play" data-goal="${goal.type}">
	${header("<i class='logo'>" + ART.LOGO + "</i>", `<button data-do="pause" aria-label="Pause">${ART.icons.pause}</button>`)}
	${isBattle ? `<div class="beam">${face("pizza")}<div class="bar"><i class="mine"></i><b class="burst"></b></div>${face(boss, "attack")}</div><div class="boss">${cast(boss, "attack")}<div class="warn"></div></div>` : `<div class="card goalcard"><div>${word(level.name)}<div class="meter"></div></div>${hasRival ? `<div class="rival">${cast(boss)}</div>` : ""}</div>`}
	<div class="stage"></div>
	<footer><div class="squadbar">${squad.map((kind, slot) => `<button data-use="${slot}" aria-label="${NAMES[kind]}: ${DOES[kind]}">${face(HERO[kind]!)}${badge(kind)}<u></u></button>`).join("")}</div><div class="say"><p>${isBattle ? "Match to push the star" : level.text.split(".")[0]}</p></div>${game.limit ? `<div class="clock">${ART.icons.clock}${word("", "time")}</div>` : ""}</footer></div>`);
		const isFake = goal.type === "fake";
		const stage = $(".stage");
		const elements = {
			meter: app.querySelector(".meter"),
			burst: app.querySelector<HTMLElement>(".burst"),
			mine: app.querySelector<HTMLElement>(".mine"),
			time: app.querySelector(".time"),
			clock: app.querySelector<HTMLElement>(".clock"),
			warn: app.querySelector<HTMLElement>(".warn"),
			say: $(".say p"),
			rival: app.querySelector<HTMLElement>(".boss .cast, .rival .cast"),
		};
		const faces = [...app.querySelectorAll<HTMLElement>(".beam .face")];
		if (elements.burst)
			elements.burst.innerHTML = `<svg viewBox="0 0 70 70"><path d="M35 5l6 16 16-10-8 16 17 8-17 8 8 16-16-10-6 16-6-16-16 10 8-16-17-8 17-8-8-16 16 10z" fill="#f9d744" stroke="#081732" stroke-width="5" stroke-linejoin="round"/><circle cx="35" cy="35" r="7" fill="#fff"/></svg>`;
		let isPaused = false,
			isOver = false,
			countdown = 1.9,
			drawn = "",
			mood = "",
			moodLeft = 0;

		const board: Board = new Board(stage, {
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
			cheer(
				point,
				goal.type === "spark" ? "Got it" : `+${value}`,
				value > 1 ? "bonus" : "good",
				getComboPitch(state.row),
			);
			react("hurt", 0.7);
			handle(events);
		}
		function wrong(point: Point) {
			const events = game.miss();
			slips += 1;
			board.lock(Math.min(5, 0.6 * 2 ** (slips - 1)));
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
			handle(events);
		}
		// "Find the fake" is about whole disks, so it answers before the board does
		const chooseDisk = (event: Event) => {
			if (!isFake || isPaused || isOver || countdown > 0 || !(event.target instanceof Element)) return;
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
		stage.addEventListener("pointerdown", chooseDisk, true);
		stage.addEventListener("click", chooseDisk, true);

		const setMood = (next: string) => {
			if (mood === next || !elements.rival) return;
			mood = next;
			elements.rival.innerHTML = ART.cast[boss][next];
			if (faces[1]) faces[1].innerHTML = ART.faces[boss][next];
			if (faces[0]) faces[0].innerHTML = ART.faces.pizza[next === "hurt" ? "happy" : "calm"];
		};
		const react = (next: string, seconds: number) => {
			setMood(next);
			moodLeft = seconds;
		};
		function say(text: string) {
			elements.say.textContent = text;
		}
		const bounce = () => elements.rival?.animate({ transform: ["none", "translateY(-14px) scale(1.06)", "none"] }, 350);

		function handle(events: ReturnType<Round["match"]>) {
			for (const event of events) {
				if (event.type === "rival") {
					react("happy", 0.9);
					bounce();
					const box = elements.rival?.getBoundingClientRect();
					if (box)
						showPoints(
							box.x + box.width / 2,
							box.y + box.height / 2,
							goal.type === "spark" ? "Mine" : isBattle ? "-1" : "+1",
							"bad",
						);
					playEffect("navigate", -5);
					say(
						goal.type === "spark"
							? `${bossName} ${boss === "cherries" ? "have" : "has"} the spark`
							: `${bossName} found one`,
					);
				}
				if (event.type === "warn") {
					playIncoming(1);
					bounce();
					if (elements.warn) {
						elements.warn.innerHTML = event.kinds.map((kind) => badge(kind, game.phases[state.phase]!.level)).join("");
						elements.warn.dataset.on = "true";
					}
					say(`${event.kinds.map((kind) => ATTACKS[kind].name).join(" and ")} coming`);
				}
				if (event.type === "attack") {
					say("Matches count double now");
				}
				if (event.type === "attackEnds") {
					if (elements.warn) elements.warn.dataset.on = "false";
					say("Match to push the star");
				}
				if (event.type === "phase" && game.phases.length > 1) {
					bounce();
					say(event.phase === 1 ? "The King is getting cross" : "The King uses two at once");
				}
				if (event.type === "end") finish();
			}
		}
		function finish() {
			if (isOver) return;
			isOver = true;
			board.setStopped(true);
			stopSong();
			const { won } = state;
			if (won) {
				playEffect("levelUp");
				celebrate();
			} else playEffect("incorrect");
			setMood(won ? "hurt" : "happy");
			draw();
			setTimeout(() => {
				if (round?.round === game) showResult(index, game, squad);
			}, 700);
		}
		function use(slot: number) {
			const kind = squad[slot];
			if (!kind || isPaused || isOver || countdown > 0) return;
			const events = game.use(slot);
			const button = $(`[data-use="${slot}"]`);
			if (!events) {
				button.animate({ transform: ["none", "translateX(-4px)", "translateX(4px)", "none"] }, 200);
				say(`${game.perCharge} matches charge ${NAMES[kind]}`);
				return;
			}
			playEffect("select");
			say(
				kind === "clear"
					? "Wrong symbols cleared"
					: level.seconds
						? "The clock stops for 4 seconds"
						: `${bossName} ${boss === "cherries" ? "slow" : "slows"} down`,
			);
			if (kind !== "clear" && !level.seconds && elements.rival) {
				flyBadge(getBadgeSvg(kind as AttackKind), {
					level: 1,
					size: 0.8,
					from: button.getBoundingClientRect(),
					to: elements.rival.getBoundingClientRect(),
					duration: 550,
					elapsed: 0,
				});
				setTimeout(() => react("hurt", 3), 500);
			}
			handle(events);
		}
		for (const button of app.querySelectorAll<HTMLElement>("[data-use]"))
			button.onclick = () => use(Number(button.dataset.use));

		const dots = (done: number, total: number, kind = "") =>
			`<span class="dots ${kind}" data-many="${total > 8}">${Array.from({ length: total }, (_, n) => `<i data-on="${n < done}"></i>`).join("")}</span>`;
		function draw() {
			const { mine, theirs, row, used, push, time, holder } = state;
			let meter = "";
			if (goal.type === "race")
				meter = `<div class="two"><b>You</b>${dots(mine, goal.to)}<b>${bossName}</b>${dots(theirs, goal.to, "red")}</div>`;
			if (goal.type === "clock" || goal.type === "fake") meter = dots(mine, goal.to);
			if (goal.type === "basket") meter = dots(mine, goal.to, "cherry");
			if (goal.type === "row") meter = dots(row, goal.to);
			if (goal.type === "powers")
				meter = `<div class="two"><b>Powers</b>${dots(used, goal.to)}<b>${bossName}</b>${dots(theirs, goal.rivalTo, "red small")}</div>`;
			if (goal.type === "spark")
				meter = `<div class="hold" data-holder="${holder}"><b>You</b><span><i style="width:${(mine / goal.to) * 100}%"></i></span><b>${bossName}</b><span class="red"><i style="width:${(theirs / goal.to) * 100}%"></i></span></div>`;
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
		app.append(count);
		board.setStopped(true);
		draw();

		let last = performance.now();
		let frame = requestAnimationFrame(function run(now) {
			const seconds = Math.min(0.1, Math.max(0, now - last) / 1000);
			last = now;
			frame = requestAnimationFrame(run);
			if (isPaused || isOver) return;
			if (countdown > 0) {
				countdown -= seconds;
				const text = countdown > 0.5 ? "Ready" : "Go";
				if (count.textContent !== text) count.innerHTML = word(text);
				if (countdown <= 0) {
					count.remove();
					board.setStopped(false);
					if (preferences.isSoundOn()) playWorldSong(index);
				}
				return;
			}
			board.setSize(state.clear > 0 ? Math.max(3, level.symbols - (level.symbols > 5 ? 2 : 1)) : level.symbols);
			board.setAttacks([...(level.always ?? []), ...state.attack]);
			board.tick(seconds);
			stage.dataset.frozen = String(slips > 1 && board.isLocked);
			handle(game.tick(seconds));
			if (isOver) return;
			if (moodLeft > 0) {
				moodLeft -= seconds;
				if (moodLeft <= 0) setMood(isBattle ? "attack" : "calm");
			}
			draw();
		});

		function pause(next = !isPaused) {
			if (isOver || isPaused === next) return;
			isPaused = next;
			if (countdown <= 0) board.setStopped(next);
			if (next) {
				stopSong();
				const sheet = document.createElement("div");
				sheet.className = "sheet";
				sheet.innerHTML = `<section class="card">${word("Paused", "title")}<button class="go" data-do="resume">${word("Keep going")}</button><button class="go pink" data-level="${index}">${word("Start over")}</button><button class="link" data-do="map">Back to the map</button></section>`;
				app.append(sheet);
				$('[data-do="resume"]').onclick = () => pause(false);
			} else {
				$(".sheet")?.remove();
				if (countdown <= 0 && preferences.isSoundOn()) playWorldSong(index);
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
			destroy() {
				cancelAnimationFrame(frame);
				board.destroy();
				stopSong();
				document.removeEventListener("visibilitychange", hide);
				removeEventListener("keydown", press);
			},
		};
	}

	function showResult(index: number, game: Round, squad: Power[]) {
		const level = LEVELS[index]!;
		const { key, boss, bossName } = WORLDS[level.world]!;
		const result = game.getStars();
		const isFirst = result.won && !isDone(index);
		if (result.won) {
			save.stars[index] = Math.max(save.stars[index] ?? 0, result.count);
			delete save.losses[index];
		} else save.losses[index] = (save.losses[index] ?? 0) + 1;
		store();
		updatePool();
		if (isFirst && isBoss(level)) {
			if (level.slots) showEnding();
			else showReward(level.world, index);
			return;
		}
		const why = (text: string, on: boolean) => `<li data-on="${on}">${on ? ART.icons.check : "<i></i>"}${text}</li>`;
		const wins = level.pace
			? `${bossName} ${level.slots ? "wins" : boss === "cherries" ? "win" : "wins"} this one`
			: "Time is up";
		const next = Math.min(LEVELS.length - 1, index + 1);
		show(`${backdrop(ART.bg[key])}<div class="screen result">${header("")}${word(result.won ? "You did it" : wins, "title")}<div class="big">${cast(result.won ? "pizza" : boss, "happy")}</div><section class="card">
	${result.won ? `${stars(result.count)}<ul>${why("Finished", true)}${why("One wrong tap or none", result.careful)}${why(level.pace && !isBoss(level) ? "Well ahead" : "Time to spare", result.fast)}</ul>${isFirst ? `<p class="goal">3 more symbols are back on the disk.</p>` : ""}` : `<p class="goal">${game.state.wrong > 3 ? "Take a good look before you tap. Wrong taps cost time." : squad.length && game.state.used === 0 ? "Your squad can help. Tap a teammate when they glow." : "So close. It gets a little easier each time you try."}</p>`}
	${result.won ? `<button class="go" data-level="${next}">${word("Next")}</button><button class="link" data-level="${index}">Play again</button>` : `<button class="go" data-level="${index}">${word("Try again")}</button><button class="link" data-do="map">Back to the map</button>`}</section></div>`);
		if (result.won) celebrate();
	}

	/* A boss changes sides */
	function showReward(world: number, index: number) {
		const { boss, bossName, power, teaches } = WORLDS[world]!;
		const team = ["pizza", ...WORLDS.slice(0, world).map((each) => each.boss)].slice(-2);
		show(`${backdrop("")}<div class="screen reward"><div class="raysbg"></div>${header("")}${word(`${bossName} ${boss === "cherries" ? "switch" : "switches"} sides`, "title")}
	<div class="photo"><div class="sky">${team.map((name) => cast(name, "happy")).join("")}${cast(boss, "happy")}</div>${word("The new squad")}</div>
	<div class="gifts"><section class="card">${badge(power)}<h3>${ATTACKS[power].name}</h3><p>${teaches}</p></section><section class="card"><i class="mini">${getBadgeSvg(power)}</i><h3>New symbol</h3><p>This badge can turn up on your disks.</p></section></div>
	<button class="go" data-level="${Math.min(LEVELS.length - 1, index + 1)}">${word("On we go")}</button><button class="link" data-do="map">See the map</button></div>`);
		celebrate();
	}
	function showEnding() {
		show(`${backdrop("")}<div class="screen reward"><div class="raysbg"></div>${header("")}${word("The disk is whole", "title")}<div class="photo end"><div class="sky">${["donut", "flame", "pizza", "cherries", "bolt", "eyeball"].map((name) => cast(name, "happy")).join("")}${cast("king", "happy")}</div>${word("Friends at last")}</div>
	<section class="card"><p class="goal">The King only took the symbols because nobody asked him to play. All 97 are back.</p><button class="go" data-do="map">${word("See the map")}</button></section></div>`);
		celebrate();
	}

	const SPEEDS: Speed[] = ["easy", "medium", "hard"];
	app.addEventListener(
		"click",
		({ target }) => {
			const button = (target as Element).closest<HTMLElement>("button");
			if (!button) return;
			const { do: action, level, world } = button.dataset;
			if (level !== undefined) {
				playEffect("select");
				showLevel(Number(level));
			} else if (world !== undefined) {
				playEffect("select");
				showWorld(Number(world));
			} else if (action === "map") {
				playEffect("navigate");
				showMap();
			} else if (action === "speed") {
				save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % 3]!;
				store();
				playEffect("navigate");
				showMap();
			} else if (action === "home") {
				playEffect("navigate");
				onHome();
			} else if (action === "sound") {
				preferences.setSoundOn(!preferences.isSoundOn());
				button.setAttribute("aria-pressed", String(preferences.isSoundOn()));
				if (!preferences.isSoundOn()) stopSong();
				else if (round) playWorldSong(round.index);
			}
		},
		{ signal },
	);
	badgeSymbols ??= addSymbols(
		BADGES.map((kind) =>
			getBadgeSvg(kind).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" '),
		),
	);
	updatePool();
	showMap();

	return () => {
		controller.abort();
		round?.destroy();
		clearEffects();
		setSymbolPool();
		app.replaceChildren();
	};
}
