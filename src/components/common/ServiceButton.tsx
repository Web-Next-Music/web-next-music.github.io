import { ServiceIcon } from "@/components/icons";
import type { AccountProvider } from "@/lib/auth/accountLinks";
import styles from "./ServiceButton.module.scss";

interface Props {
	provider: AccountProvider;
	name: string;
	label?: string | null;
	href?: string | null;
	onClick?: () => void;
	disabled?: boolean;
	busy?: boolean;
	className?: string;
}

export default function ServiceButton({
	provider,
	name,
	label,
	href,
	onClick,
	disabled,
	busy,
	className,
}: Props) {
	const content = (
		<>
			<ServiceIcon provider={provider} width={18} height={18} />
			<span className={styles.name}>{name}</span>
			{label && <span className={styles.label}>{label}</span>}
		</>
	);
	const classes = [styles.service, className].filter(Boolean).join(" ");

	if (onClick) {
		return (
			<button
				type="button"
				className={classes}
				onClick={onClick}
				disabled={disabled}
				aria-busy={busy}
			>
				{content}
			</button>
		);
	}
	if (href) {
		return (
			<a
				className={classes}
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				title={label || name}
				aria-label={`${name}${label ? `: ${label}` : ""} (opens in a new tab)`}
			>
				{content}
			</a>
		);
	}
	return (
		<span className={classes} title={label || name}>
			{content}
		</span>
	);
}
