"use client";

import { CloseIcon, ServiceIcon } from "@/components/icons";
import { AUTH_SERVICES, type AccountProvider } from "@/lib/auth/accountLinks";
import styles from "./SignInCard.module.scss";

interface Props {
	loading?: boolean;
	error?: string | null;
	onSignIn: () => void;
	onProviderSignIn?: (provider: AccountProvider) => void;
	loadingProvider?: AccountProvider | null;
	onClose?: () => void;
}

export default function SignInCard({
	loading,
	error,
	onSignIn,
	onProviderSignIn,
	loadingProvider,
	onClose,
}: Props) {
	const busy = Boolean(loading || loadingProvider);
	const services = onProviderSignIn
		? AUTH_SERVICES
		: AUTH_SERVICES.filter((service) => service.provider === "github");

	return (
		<div className={styles.cardLayout}>
			<div className={styles.artwork} aria-hidden="true" />
			{onClose && (
				<button
					type="button"
					className={styles.closeBtnLayout}
					onClick={onClose}
					aria-label="Close"
				>
					<CloseIcon width="16" height="16" viewBox="0 0 24 24" fill="none" />
				</button>
			)}
			<div className={styles.panel}>
				<h2 className={styles.title}>Sign in</h2>
				<div className={styles.copy}>
					{services.map((service) => {
						const redirecting =
							busy &&
							(loadingProvider
								? loadingProvider === service.provider
								: service.provider === "github");
						return (
							<button
								key={service.provider}
								type="button"
								className={styles.githubBtnLayout}
								onClick={() =>
									onProviderSignIn
										? onProviderSignIn(service.provider)
										: onSignIn()
								}
								disabled={busy}
								aria-busy={redirecting}
							>
								<ServiceIcon
									provider={service.provider}
									width={17}
									height={17}
								/>
								<span className={styles.providerLabel}>
									{redirecting
										? "Redirecting…"
										: `Continue with ${service.name}`}
								</span>
							</button>
						);
					})}
					{error && (
						<span className={styles.errorLayout} role="alert">
							{error}
						</span>
					)}
				</div>
			</div>
		</div>
	);
}
