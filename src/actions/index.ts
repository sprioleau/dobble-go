"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { scores } from "@/db/schema";
import { scoreFormDataSchema } from "@/lib/zod/schemas";

export type CreateScoreState = { status: "idle" } | { status: "saved" } | { status: "error"; message: string };

export async function createScore(_previousState: CreateScoreState, formData: FormData): Promise<CreateScoreState> {
	const parsed = scoreFormDataSchema.safeParse(Object.fromEntries(formData));

	if (!parsed.success) {
		return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your name and try again." };
	}

	try {
		const { name, score } = parsed.data;
		await db.insert(scores).values({ name, score });
	} catch (caughtError) {
		console.error("Failed to save score", caughtError);
		return { status: "error", message: "We couldn't save your score. Please try again." };
	}

	revalidatePath("/leaderboard");
	return { status: "saved" };
}
