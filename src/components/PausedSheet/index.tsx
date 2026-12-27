import Button from "../Button";
import Sheet from "../Sheet";

type Props = { onResume: () => void; onRestart: () => void };

export default function PausedSheet({ onResume, onRestart }: Props) {
	return (
		<Sheet
			title="Paused"
			actions={
				<>
					<Button onClick={onResume}>Keep playing</Button>
					<Button
						color="pink"
						onClick={onRestart}
					>
						Restart
					</Button>
				</>
			}
		/>
	);
}
