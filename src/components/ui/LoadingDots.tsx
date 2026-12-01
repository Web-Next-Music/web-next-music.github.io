import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import styles from "./LoadingDots.module.scss";

interface Props extends HTMLAttributes<HTMLSpanElement> {
	label?: string;
}

export default function LoadingDots({
	label = "Loading",
	className,
	...rest
}: Props) {
	return (
		<span
			role="status"
			aria-label={label}
			className={cx(styles.dots, className)}
			{...rest}
		>
			<span />
			<span />
			<span />
		</span>
	);
}
