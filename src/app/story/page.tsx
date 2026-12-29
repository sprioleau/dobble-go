import type { Metadata } from "next";
import StoryMode from "@/components/StoryMode";

export const metadata: Metadata = {
	title: "Story - Dobble Go",
	description: "Win back the symbols, one boss at a time.",
};

export default function StoryPage() {
	return <StoryMode />;
}
