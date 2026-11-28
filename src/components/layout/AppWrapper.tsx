"use client";

import styles from "./AppWrapper.module.scss";

export function AppWrapper({ children }: { children: React.ReactNode }) {
	return (
		<div data-app-scroll className={styles.wrapper}>
			{children}
		</div>
	);
}
