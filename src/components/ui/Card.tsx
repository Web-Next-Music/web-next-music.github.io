import {
	useId,
	type ElementType,
	type HTMLAttributes,
	type Ref,
	type ReactNode,
} from "react";
import { cx } from "@/lib/cx";
import styles from "./Card.module.scss";
import modalStyles from "./Modal.module.scss";

export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardRadius = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
export type CardTone = "surface" | "raised";

interface Props extends HTMLAttributes<HTMLDivElement> {
	as?: "div" | "section" | "article" | "aside" | "nav" | "li";
	padding?: CardPadding;
	radius?: CardRadius;
	tone?: CardTone;
	interactive?: boolean;
	variant?: "default" | "modal";
	heading?: ReactNode;
	headerActions?: ReactNode;
	ref?: Ref<HTMLDivElement>;
}

const paddingClasses: Record<CardPadding, string> = {
	none: styles.paddingNone,
	sm: styles.paddingSm,
	md: styles.paddingMd,
	lg: styles.paddingLg,
};

const radiusClasses: Record<CardRadius, string> = {
	sm: styles.radiusSm,
	md: styles.radiusMd,
	lg: styles.radiusLg,
	xl: styles.radiusXl,
	"2xl": styles.radius2xl,
	"3xl": styles.radius3xl,
};

export default function Card({
	as = "div",
	padding,
	radius = "2xl",
	tone = "surface",
	interactive = false,
	variant = "default",
	heading,
	headerActions,
	className,
	children,
	...rest
}: Props) {
	const headingId = useId();
	const Tag = as as ElementType;
	const resolvedPadding = padding ?? (variant === "modal" ? "none" : "md");

	return (
		<Tag
			className={cx(
				styles.card,
				paddingClasses[resolvedPadding],
				radiusClasses[radius],
				tone === "raised" && styles.raised,
				interactive && styles.interactive,
				variant === "modal" && styles.modal,
				className,
			)}
			aria-labelledby={variant === "modal" && heading ? headingId : undefined}
			{...rest}
		>
			{variant === "modal" ? (
				<>
					{(heading || headerActions) && (
						<div className={cx(modalStyles.head, styles.modalHead)}>
							{heading && (
								<h2
									id={headingId}
									className={cx(modalStyles.title, styles.modalHeading)}
								>
									{heading}
								</h2>
							)}
							{headerActions}
						</div>
					)}
					<div className={styles.modalBody}>{children}</div>
				</>
			) : (
				children
			)}
		</Tag>
	);
}

export function CardHeader({
	className,
	...rest
}: HTMLAttributes<HTMLDivElement>) {
	return <div className={cx(styles.header, className)} {...rest} />;
}

export function CardTitle({
	className,
	...rest
}: HTMLAttributes<HTMLDivElement>) {
	return <div className={cx(styles.title, className)} {...rest} />;
}

export function CardBody({
	className,
	...rest
}: HTMLAttributes<HTMLDivElement>) {
	return <div className={cx(styles.body, className)} {...rest} />;
}

export function CardFooter({
	className,
	...rest
}: HTMLAttributes<HTMLDivElement>) {
	return <div className={cx(styles.footer, className)} {...rest} />;
}
