/** Windows wider than a phone: the same pictures, carried on to both sides. Phones never come through here. */
// @ts-nocheck the drawings are plain JavaScript

import { CREAM, E, LW, lerp, n, POWER, seg } from "./drawings/cast/fx/_fx.mjs";
import * as L from "./drawings/cast/maps/_lib.mjs";

const { put, INK } = L,
	O = L.OUT,
	I = L.IN;
const FAR = -1500,
	WIDE = 3390;

/** Full-width floors, walls and lines run on. */
export const widen = (art: string) =>
	art
		.replace(
			/<rect (?:x="-\d+" )?(y="-?[\d.]+" )?width="(?:390|398|406|410|430)" height="([\d.]+)"/g,
			(_, y = "", h) => `<rect x="${FAR}" ${y}width="${WIDE}" height="${h}"`,
		)
		.replace(/M-4 (\d+)h398/g, `M${FAR} $1h${WIDE}`)
		// Hills go on as their own mirror image, so the edges meet
		.replace(
			/<path d="M-10 [^"]*h-410z"[^>]*\/>/g,
			(hill) =>
				`${hill}<g transform="translate(-20 0) scale(-1 1)">${hill}</g><g transform="translate(800 0) scale(-1 1)">${hill}</g><g transform="translate(-820 0)">${hill}</g><g transform="translate(820 0)">${hill}</g>`,
		);

const sides = (draw: (side: -1 | 1, i: number) => string, from = 0, to = 2) => {
	let s = "";
	for (let i = from; i < to; i++) s += draw(-1, i) + draw(1, i);
	return s;
};
/** x counted outwards from the edge of the phone picture. */
const out = (side: number, d: number) => (side < 0 ? -d : 390 + d);
const bunting = (dy = 0, deep = 34) =>
	sides((side, i) => {
		const sw = (x) => 14 + dy + deep * Math.sin(((x + 10) / 410) * Math.PI);
		let s = "";
		for (let x = 4, j = 0; x < 390; x += 27, j++) {
			const y = sw(x),
				y2 = sw(x + 20);
			s += `<path d="M${x} ${n(y)}L${x + 20} ${n(y2)}L${x + 10} ${n((y + y2) / 2 + 22)}z" fill="${[L.BLUE, L.YELLOW, "#fff", "#017a71"][j % 4]}" stroke="${INK}" stroke-width="${I}"/>`;
		}
		return `<g transform="translate(${side * 410 * (i + 1)} 0)">${s}<path d="M-10 ${sw(-10)}${Array.from({ length: 41 }, (_, k) => `L${k * 10} ${n(sw(k * 10))}`).join("")}" fill="none" stroke="${INK}" stroke-width="${O}"/></g>`;
	});
const swags = (fill: string, shade: string, dy = 0, drops = false) =>
	sides((side, i) => {
		const c = L.mk(1),
			y = 40 + dy;
		return `<g transform="translate(${side * 402 * (i + 1)} 0)">${c.S(`M-6 -6h402v${y}q-50 44 -100 8q-50 40 -101 6q-51 34 -101 -6q-50 36 -100 -8z`, fill, shade, { off: 6 })}<path d="M-6 ${y - 6}q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${L.YELLOW}" stroke-width="4"/><path d="M-6 ${y - 3}q50 44 100 8q50 40 101 6q51 34 101 -6q50 36 100 -8" fill="none" stroke="${INK}" stroke-width="${I}"/>${
			drops
				? [
						[94, 44],
						[195, 52],
						[296, 44],
					]
						.map(([x, z]) => c.S(L.circ(x, z + dy, 6), L.YELLOW, "#e39a12", { off: 2 }))
						.join("")
				: ""
		}</g>`;
	});
const far = (tint) => ({ far: true, tint, amt: 0.86 }),
	pale = (a) => ({ far: true, a, b: a });
const lamp = (r, col) => (x, y) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}" opacity=".55"/>`;

/** What stands further out in each world: `back` behind the ledge, `front` on it, `top` hanging. */
const WORLDS = [
	{
		back() {
			const r = L.rng(4);
			let s = "";
			for (let i = 0; i < 60; i++)
				s += lamp(3 + r() * 7, ["#ffe4f1", "#fff3a6", "#c9d9ff"][i % 3])(
					out(i % 2 ? 1 : -1, 20 + r() * 850),
					30 + r() * 240,
				);
			return (
				s +
				sides(
					(v, i) => {
						const x = out(v, 120 + i * 260);
						return `<path d="M${x - 70} 312V${226 + i * 8}a70 70 0 0 1 140 0v90z" fill="#ff9ccb"/><path d="M${x - 52} 312V${228 + i * 8}a52 52 0 0 1 104 0v88z" fill="#ffb5d8"/>`;
					},
					0,
					3,
				)
			);
		},
		front: () =>
			sides(
				(v, i) => {
					const x = out(v, 240 + i * 280);
					return (
						L.shadow(x, 303, 24, 4, 0.16) +
						put(x, 302, 0.95, L.skate, { flip: v > 0 }) +
						L.sym(31, x + v * 62, 286, 26, 12 * v) +
						L.shadow(x + v * 140, 303, 42, 6, 0.16) +
						put(x + v * 140, 300, 1.15, L.donutArch)
					);
				},
				0,
				3,
			) + L.sym(26, 500, 284, 22, -10),
		top: () => bunting(),
	},
	{
		back: () =>
			sides(
				(v, i) => {
					const x = out(v, 90 + i * 330);
					return (
						put(x, 300, 1.7 - i * 0.2, L.mesa, { ...far("#ffc57a"), flip: v > 0 }) +
						put(x + v * 120, 300, 0.8, L.pine, far("#ffc57a")) +
						put(x + v * 160, 300, 1.05, L.pine, far("#ffc57a")) +
						L.sparkle(x, 60 + i * 24, 7, "#fff7d6") +
						L.sparkle(x + v * 130, 110 - i * 20, 5, "#fff7d6")
					);
				},
				0,
				3,
			),
		front: () =>
			sides(
				(v, i) => {
					const x = out(v, 70 + i * 350);
					return (
						put(x, 306, 1.6, L.pine, { a: "#2aa37a", b: "#1f8f6a" }) +
						put(x + v * 86, 305, 1.05, L.tent, { flip: v > 0 }) +
						put(x + v * 150, 307, 0.85, L.rock) +
						put(x + v * 215, 306, 2.4, L.pine) +
						put(x + v * 262, 306, 1.4, L.pine, { a: "#2aa37a", b: "#1f8f6a" })
					);
				},
				0,
				3,
			),
		top: () => "",
	},
	{
		back: () =>
			widen(
				`<path d="M-10 262q70 -44 150 -14t130 -10t130 -8v90h-410z" fill="#93dba6"/><path d="M-10 284q90 -30 190 -8t220 -12v60h-410z" fill="#84d38f"/>`,
			) +
			sides(
				(v, i) => {
					const x = out(v, 80 + i * 330);
					return (
						put(x, 290, 0.9, L.cherryTree, far("#8fd89c")) +
						put(x + v * 110, 286, 0.65, L.cherryTree, far("#8fd89c")) +
						put(x + v * 40, 92 + i * 20, 0.8, L.cloud, pale("#e8fbf0")) +
						put(x + v * 210, 70, 0.6, L.cloud, pale("#e8fbf0"))
					);
				},
				0,
				3,
			),
		front: () =>
			sides(
				(v, i) => {
					const x = out(v, 95 + i * 340);
					return (
						put(x, 302, 1, L.fence, { w: 90 }) +
						put(x + v * 170, 302, 1, L.fence, { w: 90 }) +
						put(x + v * 86, 306, 1.7 + i * 0.3, L.cherryTree, { flip: v < 0 }) +
						L.shadow(x + v * 20, 306, 20, 4, 0.18) +
						put(x + v * 20, 306, 0.9, L.basket) +
						put(x + v * 215, 306, 0.95, L.bush) +
						L.sym(1, x + v * 150, 292, 18)
					);
				},
				0,
				3,
			),
		top: () =>
			`<path d="M-8 9q-90 -26 -210 -32M398 5q90 -14 190 -30" stroke="${INK}" stroke-width="${8 + O * 2}" fill="none"/><path d="M-6 9q-90 -26 -210 -32M396 5q90 -14 190 -30" stroke="#a8631f" stroke-width="8" fill="none"/>`,
	},
	{
		back() {
			const r = L.rng(8);
			let s = "",
				b = "",
				w = "";
			for (let i = 0; i < 110; i++) {
				const x = out(i % 2 ? 1 : -1, r() * 900),
					y = r() * 230;
				s +=
					i % 7 === 0
						? L.sparkle(x, y, 4 + r() * 4, "#fff3a6")
						: `<circle cx="${n(x)}" cy="${n(y)}" r="${n(1 + r() * 1.3)}" fill="#fff" opacity="${n(0.5 + r() * 0.5)}"/>`;
			}
			sides(
				(v, i) => {
					const wd = 30 + r() * 16,
						h = 60 + r() * 70,
						x = out(v, 14 + i * 38) - (v < 0 ? wd : 0);
					b += `<rect x="${n(x)}" y="${n(300 - h)}" width="${n(wd)}" height="${n(h)}" fill="#3644ad"/>`;
					for (let yy = 310 - h; yy < 286; yy += 16)
						for (let xx = x + 6; xx < x + wd - 8; xx += 12)
							if (r() < 0.4) w += `<rect x="${n(xx)}" y="${n(yy)}" width="5" height="7" fill="#fff3a6" opacity=".7"/>`;
					return "";
				},
				0,
				23,
			);
			return s + b + w + sides((v, i) => put(out(v, 120 + i * 300), 50 + i * 26, 1.3, L.cloud, pale("#1f2a80")), 0, 3);
		},
		front: () =>
			sides(
				(v, i) => {
					const x = out(v, 70 + i * 330);
					return (
						put(x, 304, 0.95, L.house, { a: "#8fb0fa", flip: v > 0 }) +
						put(x + v * 66, 304, 1.4, L.house) +
						(i % 2
							? ""
							: L.shadow(x + v * 170, 305, 26, 5, 0.25) + put(x + v * 170, 304, v < 0 ? 1.05 : 0.9, L.eyeTower)) +
						put(x + v * 246, 304, 1.1, L.house, { a: "#8fb0fa" })
					);
				},
				0,
				3,
			),
		top: () => "",
	},
	{
		back: () =>
			sides(
				(v, i) => {
					const x = out(v, 90 + i * 320);
					return (
						put(x, 300, 1, L.plant, far("#9fe3da")) +
						put(x + v * 120, 300, 0.9, L.pylon, far("#9fe3da")) +
						put(x + v * 60, 44 + i * 18, 1.3, L.cloud, pale("#e9faf7")) +
						put(x + v * 190, 90, 0.9, L.cloud, pale("#dcf6f2"))
					);
				},
				0,
				3,
			) +
			`<path d="M-10 60Q-90 30 -190 132M-10 112Q-90 90 -190 132M420 176Q470 176 580 146M-190 132Q-420 220 -700 60M580 146Q800 230 1000 60" fill="none" stroke="#0a5f63" stroke-width="${I}"/>`,
		front: () =>
			sides(
				(v, i) => {
					const x = out(v, 190 + i * 370);
					return (
						L.shadow(x, 305, 30, 5, 0.16) +
						put(x, 304, 1.7, L.pylon) +
						put(x - v * 78, 304, 0.7, L.bolt) +
						L.shadow(x + v * 130, 305, 50, 6, 0.16) +
						put(x + v * 130, 304, 1.3, L.plant, { flip: v > 0 }) +
						put(x + v * 118, 180, 0.9, L.cloud) +
						L.sym(46, x + v * 56, 286, 18, 8 * v)
					);
				},
				0,
				3,
			),
		top: () => "",
	},
	{
		back: () =>
			sides(
				(v, i) => {
					const x = v < 0 ? -207 - 402 * i : 597 + 402 * i,
						c = L.mk(1);
					const col = (x) =>
						c.S(`M${x - 17} 294V96h34v198z`, "#f6c93a", "#e39a12", { off: 8 }) +
						`<path d="M${x - 6} 100v190M${x + 5} 100v190" stroke="#e39a12" stroke-width="${I}" fill="none"/>` +
						c.S(`M${x - 24} 96q0 -14 8 -14h32q8 0 8 14z`, "#fbe07a", "#e39a12", { off: 3 }) +
						c.S(`M${x - 25} 294q0 -14 8 -14h34q8 0 8 14z`, "#fbe07a", "#e39a12", { off: 3 });
					const ban = (x) =>
						c.S(`M${x - 15} 132h30v66l-15 -12l-15 12z`, "#2d76ff", "#1b4fc9", { off: 4 }) + L.sym(42, x, 158, 22);
					return (
						`<path d="M${x - 84} 312V188a84 84 0 0 1 168 0v124z" fill="#f07a58"/><path d="M${x - 68} 312V190a68 68 0 0 1 136 0v122z" fill="#ffb37f"/><path d="M${x - 52} 312V192a52 52 0 0 1 104 0v120z" fill="#ffd9a0"/><path d="M${x} 142v170M${x - 52} 206h104" stroke="#ffb37f" stroke-width="5" fill="none"/>` +
						ban(x - 112) +
						ban(x + 112) +
						col(x - 155) +
						col(x + 155)
					);
				},
				0,
				3,
			),
		front: () => sides((v, i) => L.sym(54, out(v, 150 + i * 300), 286, 20, 8 * v), 0, 3),
		top: () => swags("#b3331f", "#8a2112", 0, true),
	},
];
/** Repeats the pattern on the front of the ledge. */
const PERIOD = [392, 390, 392, 420, 440, 414];
export function wideBackdrop(art: string, world: number) {
	const extra = WORLDS[world];
	let s = art.replace(/<svg /, '<svg style="overflow:visible" ');
	// The rays reach the corners of a wide window
	s = s.replace(
		/<path d="M195 212L([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)z"/g,
		(_, ...p) =>
			`<path d="M195 212${[0, 2].map((i) => `L${n(195 + (p[i] - 195) * 3)} ${n(212 + (p[i + 1] - 212) * 3)}`).join("")}z"`,
	);
	const ledge = s.indexOf('<rect x="-4" y="294"');
	const face = /<g clip-path="url\(#lf\)">.*?<\/g>/s.exec(s)?.[0] ?? "";
	const end = s.indexOf("/>", s.indexOf("M-4 310h398M-4 324h398")) + 2;
	const tiles = sides(
		(v, i) =>
			`<g transform="translate(${v * PERIOD[world] * (i + 1)} 0)">${face.replace(' clip-path="url(#lf)"', "")}</g>`,
		0,
		3,
	);
	const scallops =
		world === 2 ? sides((v, i) => `<circle cx="${out(v, 8 + i * 15)}" cy="309" r="6" fill="#7fcf62"/>`, 0, 60) : "";
	s =
		s.slice(0, ledge) +
		extra.back() +
		s.slice(ledge, end).replace(face, () => scallops + `<g clip-path="url(#lf)">${tiles}</g>` + face) +
		extra.front() +
		s.slice(end);
	const ground = s.lastIndexOf("<defs><pattern");
	return widen(s.slice(0, ground) + extra.top() + s.slice(ground));
}

/** A film for a wide window. */
export function wideFilm(id: string, art: string, time: number) {
	let s = widen(art);
	// Once they have skated off, they wait far outside
	if (id === "dizzy-joins" && time > 7.6)
		s = s.replace(/<g transform="translate\(([\d.]+) /g, (all, x) =>
			Number(x) > 410 ? `<g transform="translate(${Number(x) + 2000} ` : all,
		);
	if (id === "dizzy-joins" && art.includes('y="546" width="398"'))
		s = s
			.replace(
				'<rect x="-1500" y="546"',
				() =>
					`${sides(
						(v, i) => {
							const x = out(v, 150 + i * 300);
							return `<path d="M${x - 70} 560V400a70 70 0 0 1 140 0v160z" fill="#ff9ccb"/><path d="M${x - 52} 560V402a52 52 0 0 1 104 0v158z" fill="#ffb5d8"/>`;
						},
						0,
						3,
					)}${bunting(48, 38)}<rect x="-1500" y="546"`,
			)
			.replace(
				'<path d="M-1500 546h',
				(line) =>
					`${Array.from({ length: 110 }, (_, j) => {
						const x = j < 55 ? -16 - j * 14 : 390 + (j - 55) * 14;
						return `<rect x="${x}" y="${Math.abs(Math.round((x + 2) / 14)) % 2 ? 546 : 553}" width="14" height="7" fill="${L.BLUE}"/>`;
					}).join("")}${line}`,
			);
	const orchard = art.indexOf('<rect y="556" width="390"');
	if (id === "king-looms" && orchard >= 0) {
		const at = s.lastIndexOf('<path d="M-10 8q100');
		if (at > 0)
			s =
				s.slice(0, at) +
				sides(
					(v, i) => {
						const x = out(v, 110 + i * 300);
						return (
							put(x, 566, 1, L.fence, { w: 96 }) +
							L.shadow(x + v * 120, 574, 56, 8, 0.14) +
							put(x + v * 120, 572, 2.2, L.cherryTree, { flip: v < 0 }) +
							put(x + v * 210, 572, 1.2, L.bush)
						);
					},
					0,
					3,
				) +
				WORLDS[2].top() +
				s.slice(at);
	}
	if (id.startsWith("power-"))
		s = s.replace(
			/<path d="M-105 418h50v50h-50z[^>]*\/>/,
			(checks) =>
				`${checks}<g transform="translate(-600 0)">${checks}</g><g transform="translate(600 0)">${checks}</g><path d="M${FAR} 418h${WIDE}" stroke="${INK}" stroke-width="${O}"/>`,
		);
	// Who hides behind the pillar must not show on its far side: a curtain hangs there
	const pillar = /M(-?[\d.]+) 860V86h/.exec(art);
	if (pillar) {
		const x = Number(pillar[1]);
		s += `<path d="M${FAR} -40H${n(x - 1)}V900H${FAR}z" fill="#a52c1b" stroke="${INK}" stroke-width="${O}"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${n(x - 26 - i * 52)} -40q-9 470 0 940h-17q-9 -470 0 -940z" fill="#8a2112"/>`).join("")}<path d="M${n(x - 9)} -40V900" stroke="${L.YELLOW}" stroke-width="5" fill="none"/>`;
	}
	const drape = /<path d="M-6 -6h402v(\d+)[^"]*" fill="(#\w+)"/.exec(art);
	if (drape) s += swags(drape[2], L.mix(drape[2], INK, 0.25), Number(drape[1]) - 40);
	return s;
}

/** A teammate's band across the whole window. The film's own band sits in the middle of it. */
const SL = -0.098;
export function wideCut(kind: string, t: number, art: string, half: number) {
	const W = POWER[kind];
	if (!W || !art) return art;
	const w = W.world,
		a = 195 - half - 120,
		b = 195 + half + 120;
	const inX = lerp(a, b, E.out(seg(t, 0, 0.13))),
		outX = lerp(a, b, E.in(seg(t, 0.76, 0.9))),
		grow = 1 + 0.1 * Math.sin(seg(t, 0.06, 0.24) * Math.PI) - 0.5 * E.in(seg(t, 0.8, 0.9));
	const at = (x: number, d: number) => `${n(x)} ${n(425 + (x - 195) * SL + d)}`,
		h = 94 * grow,
		slab = (d1: number, d2: number, col: string, op = 1) =>
			`<path d="M${at(outX, d1)}L${at(inX, d1)}L${at(inX, d2)}L${at(outX, d2)}z" fill="${col}" opacity="${op}"/>`;
	const line = (d: number, col: string, wd: number) =>
		`<path d="M${at(outX, d)}L${at(inX, d)}" stroke="${col}" stroke-width="${wd}" fill="none"/>`;
	const first = art.indexOf("/>") + 2,
		last = art.lastIndexOf("<path ");
	const r = L.rng(5);
	let streaks = "";
	for (let i = 0; i < 26; i++) {
		const len = 60 + r() * 120,
			sp = 900 + r() * 700,
			span = b - a + 200,
			x = b - ((t * sp + r() * span) % span),
			d = i % 2 ? -84 + r() * 28 : 62 + r() * 18;
		if (x > outX && x + len < inX && (x + len < -20 || x > 410))
			streaks += `<path d="M${at(x, d)}L${at(x + len, d)}" stroke="${i % 3 ? w.pale : "#fff"}" stroke-width="${n(3 + r() * 6)}" opacity=".7"/>`;
	}
	const body = art.slice(first, last).replace(/<rect x="-20" y="200" width="430"/, '<rect x="-20" y="200" width="430"');
	return `<rect x="${FAR}" y="-400" width="${WIDE}" height="1700" fill="${INK}" opacity="${n(0.34 * E.out(seg(t, 0, 0.1)) * (1 - seg(t, 0.78, 0.9)))}"/>${slab(-h, h, w.base)}${slab(-h, -h + 46, w.lite, 0.75)}${slab(h - 40, h, w.dark, 0.8)}${streaks}${body}${line(-h + 7, CREAM, 2.4)}${line(h - 7, CREAM, 2.4)}${line(-h, INK, LW)}${line(h, INK, LW)}`;
}
