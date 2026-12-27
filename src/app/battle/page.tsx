import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import FriendBattle from "@/components/FriendBattle";
import { CONVEX_URL } from "@/lib/roomClient";

export const metadata: Metadata = {
	title: "Battle a friend - Dobble Go",
	description: "You've been challenged to a Dobble Go battle.",
};

export default function BattlePage() {
	if (!CONVEX_URL) notFound();

	return (
		<Suspense>
			<FriendBattle />
		</Suspense>
	);
}
