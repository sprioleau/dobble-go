export type Random = () => number;

export const between = (min: number, max: number, random: Random = Math.random) => min + random() * (max - min);

export const pick = <T>(items: readonly T[], random: Random = Math.random): T =>
	items[Math.floor(random() * items.length)] as T;

export function shuffled<T>(items: readonly T[], random: Random = Math.random): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j] as T, result[i] as T];
	}
	return result;
}
