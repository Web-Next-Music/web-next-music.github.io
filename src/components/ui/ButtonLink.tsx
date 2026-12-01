import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { ButtonSize, ButtonVariant } from "./Button";
import styles from "./Button.module.scss";

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	iconLeft?: ReactNode;
	iconRight?: ReactNode;
	fullWidth?: boolean;
}

const variants: Record<ButtonVariant, string> = {
	primary: styles.primaryStyle,
	secondary: styles.secondaryLayout,
	ghost: styles.ghostStyle,
	danger: styles.dangerLayout,
	pill: styles.pillLayout,
};

const sizes: Record<ButtonSize, string> = {
	sm: styles["size-smLayout"],
	md: styles["size-mdLayout"],
	lg: styles["size-lgLayout"],
};

const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(
	function ButtonLink(
		{
			variant = "secondary",
			size = "md",
			iconLeft,
			iconRight,
			fullWidth = false,
			className,
			children,
			...rest
		},
		ref,
	) {
		return (
			<a
				ref={ref}
				className={cx(
					styles.baseLayout,
					variants[variant],
					variant !== "pill" && sizes[size],
					fullWidth && styles.fullWidth,
					className,
				)}
				{...rest}
			>
				{iconLeft && <span className={styles.iconLayout}>{iconLeft}</span>}
				{children}
				{iconRight && <span className={styles.iconLayout}>{iconRight}</span>}
			</a>
		);
	},
);

export default ButtonLink;
