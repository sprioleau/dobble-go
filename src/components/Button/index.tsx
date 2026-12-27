import Link from "next/link";
import OutlinedText from "../OutlinedText";
import styles from "./index.module.scss";

type Props = { color?: "red" | "pink" } & React.ComponentProps<"button">;

export default function Button({ color = "red", type = "button", children, ...props }: Props) {
	return (
		<button
			{...props}
			type={type}
			data-color={color}
			className={styles.button}
		>
			<OutlinedText>{children}</OutlinedText>
		</button>
	);
}

type LinkProps = { color?: "red" | "pink"; children: React.ReactNode } & React.ComponentProps<typeof Link>;

export function ButtonLink({ color = "red", children, ...props }: LinkProps) {
	return (
		<Link
			{...props}
			data-color={color}
			className={styles.button}
		>
			<OutlinedText>{children}</OutlinedText>
		</Link>
	);
}
