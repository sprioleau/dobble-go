import styles from "./index.module.scss";

type Props = {
	children: React.ReactNode;
	/** Defaults to the size of the text around it. */
	fontSize?: string;
};

export default function OutlinedText({ children, fontSize }: Props) {
	return (
		<span
			className={styles["outlined-text"]}
			style={fontSize ? ({ "--font-size": fontSize } as React.CSSProperties) : undefined}
		>
			{children}
		</span>
	);
}
