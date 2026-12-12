"use client";

import { useSearchParams } from "next/navigation";
import { parsePlaySearchParams } from "@/lib/zod/schemas";

export default function useDifficulty() {
	const searchParams = useSearchParams();
	const { difficulty } = parsePlaySearchParams(Object.fromEntries(searchParams));

	return { difficulty };
}
