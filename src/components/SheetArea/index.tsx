import styles from "./index.module.scss";

/** The space below the header, for a sheet that has no table behind it. */
export default function SheetArea({ children }: { children?: React.ReactNode }) {
	return <div className={styles.area}>{children}</div>;
}
