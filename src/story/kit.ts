// @ts-nocheck shared by the drawings, which are plain JavaScript
/** Colours, lettering and badges for the drawings, from the game itself. */
import { ATTACK_KINDS, ATTACKS, getBadgeSvg } from "@/game/attacks";
import { SYMBOL_ART } from "@/game/symbolArt";

export { ATTACK_KINDS, ATTACKS, getBadgeSvg, SYMBOL_ART };
export const INK = "#081732",
	CREAM = "#f4f2eb",
	GRAY = "#e8e5db",
	RED = "#f16932",
	YELLOW = "#f9d744",
	PINK = "#ffbcdd",
	BLUE = "#2d76ff",
	ORANGE = "#f8ae05",
	GREEN = "#017a71";
export const W = 390,
	H = 844,
	CSS = "";
let uid = 0;
export const id = (p = "u") => p + ++uid;
export const rng = (s) => () => {
	s |= 0;
	s = (s + 0x6d2b79f5) | 0;
	let t = Math.imul(s ^ (s >>> 15), 1 | s);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const word = (t, { size = 30, color = CREAM, stroke, align = "center", lh = 1.02, wrap = true } = {}) =>
	`<span class="ot" style="${wrap ? "" : "white-space:nowrap;"}font-size:${size}px;color:${color};line-height:${lh};text-align:${align};display:block;${stroke ? `-webkit-text-stroke-width:${stroke}px;` : ""}">${t}</span>`;
export const kid = (t, size = 20, color = INK, align = "center") =>
	`<span style="font:400 ${size}px var(--font-kid-games);color:${color};display:block;line-height:1.05;letter-spacing:-.02em;text-transform:uppercase;text-align:${align}">${t}</span>`;
export const text = (t, { size = 15, bold = false, color = INK, align = "center", lh = 1.4 } = {}) =>
	`<span style="font:${bold ? 700 : 400} ${size}px/${lh} var(--font-poppins);color:${color};display:block;text-align:${align};text-wrap:balance">${t}</span>`;
export const badge = (kind, size = 60, level = 1, style = "") =>
	`<span class="bdg" style="display:block;flex:none;width:${size}px;height:${size}px;${style}">${getBadgeSvg(kind, level)}</span>`;
export const symbol = (s, size = 60, rot = 0) =>
	`<span style="display:block;width:${size}px;height:${size}px;rotate:${rot}deg">${SYMBOL_ART[s].replace(/width="108" height="108"/, 'width="100%" height="100%"')}</span>`;
