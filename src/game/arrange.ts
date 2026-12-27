const MAX_DISK_SIZE = 640;
/** Two columns look best with three or four disks, so use them unless it costs too much size. */
const TWO_COLUMN_MINIMUM = 0.75;

type Space = {
	width: number;
	height: number;
	count: number;
	/** Between disks. Their outlines and shadows are drawn inside it. */
	gap: number;
	/** Around the outside. */
	edge: number;
	isMini?: boolean;
};

/** Picks how many columns to lay the disks out in, and how large to make them. */
export function arrange({ width, height, count, gap, edge, isMini = false }: Space) {
	const getSize = (columns: number) => {
		const rows = Math.ceil(count / columns);
		const fit = (length: number, disks: number) => (length - 2 * edge - gap * (disks - 1)) / disks;
		return Math.min(fit(width, columns), fit(height, rows), MAX_DISK_SIZE);
	};
	let best = { columns: 1, size: 0 };
	// The rival's two disks always sit side by side
	for (let columns = isMini ? 2 : 1; columns <= Math.max(2, count); columns++) {
		const size = getSize(columns);
		if (size > best.size) best = { columns, size };
	}
	if (!isMini && count > 2 && getSize(2) >= best.size * TWO_COLUMN_MINIMUM) return { columns: 2, size: getSize(2) };
	return best;
}
