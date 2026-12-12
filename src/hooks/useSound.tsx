import { useEffect } from "react";
import { type AudioLoadOptions, useAudioPlayer } from "react-use-audio-player";

export default function useSound(src: string, options?: AudioLoadOptions) {
	const audioPlayer = useAudioPlayer();

	// biome-ignore lint/correctness/useExhaustiveDependencies: load the sound once on mount
	useEffect(() => {
		function handleUserInteraction() {
			audioPlayer.load(src, {
				html5: true,
				initialVolume: 0.5,
				onload: () => {
					window.removeEventListener("click", handleUserInteraction);
				},
				...options,
			});
		}

		window.addEventListener("click", handleUserInteraction);

		return () => {
			window.removeEventListener("click", handleUserInteraction);
			audioPlayer.cleanup();
		};
	}, []);

	return audioPlayer;
}
