import "./globals.scss";

import localFont from "next/font/local";
import GameLoader from "@/components/GameLoader";
import { homepageMetadata, homepageViewport } from "@/seo";

export const metadata = homepageMetadata;
export const viewport = homepageViewport;

const kidGames = localFont({
	src: "../assets/fonts/kid-games.woff2",
	variable: "--font-kid-games",
});
const poppins = localFont({
	src: [
		{ path: "../assets/fonts/poppins-latin-regular.woff2", weight: "400" },
		{ path: "../assets/fonts/poppins-latin-700.woff2", weight: "700" },
	],
	variable: "--font-poppins",
});

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang="en"
			className={`${kidGames.variable} ${poppins.variable}`}
		>
			<body>
				<GameLoader />
				{children}
			</body>
		</html>
	);
}
