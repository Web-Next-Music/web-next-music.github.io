"use client";

import ServiceButton from "@/components/common/ServiceButton";
import { usePublicQuery } from "@/lib/query";
import type { User } from "@supabase/supabase-js";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import {
	AUTH_SERVICES,
	getLinkedAccounts,
	getPublicAccountLinks,
} from "@/lib/auth/accountLinks";
import styles from "./ProfileConnections.module.scss";

type Accounts = ReturnType<typeof getLinkedAccounts>;

function safeAccountUrl(value: string | null | undefined): string | null {
	if (!value) return null;
	try {
		const url = new URL(value);
		return url.protocol === "https:" ? url.href : null;
	} catch {
		return null;
	}
}

export default function ProfileConnections({
	accounts,
	className,
}: {
	accounts: Accounts;
	className?: string;
}) {
	if (!accounts.length) return null;

	return (
		<Card
			radius="sm"
			className={`${styles.connections} ${className ?? ""}`}
			padding="none"
			aria-label="Connected accounts"
		>
			{AUTH_SERVICES.flatMap(({ provider, name }) => {
				const account = accounts.find((item) => item.provider === provider);
				if (!account) return [];
				const url = safeAccountUrl(account.url);
				return [
					<ServiceButton
						key={provider}
						provider={provider}
						name={name}
						label={account.label}
						href={url}
					/>,
				];
			})}
		</Card>
	);
}

export function PublicProfileConnections({
	userId,
	className,
}: {
	userId: string;
	user?: User;
	className?: string;
}) {
	const query = usePublicQuery(userId, "connections", () =>
		getPublicAccountLinks(userId),
	);
	if (query.isError) {
		return (
			<div className={`${styles.unavailable} ${className ?? ""}`}>
				<span role="status">Connections unavailable</span>
				<Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
					Retry
				</Button>
			</div>
		);
	}

	if (!query.data) return null;
	return <ProfileConnections accounts={query.data} className={className} />;
}
