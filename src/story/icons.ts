/** The small icons around the drawings. */
const icon = (art: string, fill = "none") =>
	`<svg viewBox="0 0 32 32" width="24" height="24" fill="${fill}" stroke="#081732" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
export const ICONS = {
	home: icon('<path d="M5 15.500L16 6l11 9.500M8.500 14v12h15V14M13.500 26v-7h5v7"/>'),
	back: icon('<path d="M19 7L10 16l9 9M11 16h14"/>'),
	pause: icon('<path d="M11.500 8v16M20.500 8v16"/>'),
	sound: icon(
		'<path d="M5 12.500h5l6.500-5.500v18l-6.500-5.500h-5z" fill="#081732"/><path d="M21 11.500q3.500 4.500 0 9M24.500 8q6.500 8 0 16"/>',
	),
	lock: icon('<rect x="7" y="14" width="18" height="13" rx="4" fill="#081732"/><path d="M11 14v-4q0-5 5-5t5 5v4"/>'),
	clock: icon('<circle cx="16" cy="16" r="11.500" fill="#fff"/><path d="M16 9.500v6.500l4.500 3"/>'),
	check: icon('<path d="M7 17l6 6L25 9.500"/>'),
};
export const star = (on: boolean) =>
	`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.500l3.900 8 8.800 1.200-6.400 6.100 1.600 8.700L16 23.300 8.100 27.500l1.600-8.700-6.400-6.100 8.800-1.200z" fill="${on ? "#f9d744" : "#dcd9ce"}" stroke="#081732" stroke-width="2.600" stroke-linejoin="round"/></svg>`;
export const BURST = `<svg viewBox="0 0 70 70"><path d="M35 5l6 16 16-10-8 16 17 8-17 8 8 16-16-10-6 16-6-16-16 10 8-16-17-8 17-8-8-16 16 10z" fill="#f9d744" stroke="#081732" stroke-width="3" stroke-linejoin="round"/><circle cx="35" cy="35" r="7" fill="#fff"/></svg>`;
export const HEART =
	'<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 15 1.500 11 1.500 7A5.200 5.200 0 0112 5a5.200 5.200 0 0110.500 2c0 4-3.500 8-10.500 13z" fill="#f16932" stroke="#081732" stroke-width="2.200" stroke-linejoin="round"/></svg>';
