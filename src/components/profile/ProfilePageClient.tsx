"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import NotFoundView from "@/components/not-found/NotFoundView";
import LoadingDots from "@/components/ui/LoadingDots";
import ProfileClient from "./ProfileClient";
import PublicProfileClient from "./PublicProfileClient";
import styles from "./profile.module.scss";

function ProfileShell({ children }: { children: React.ReactNode }) {
	return (
		<>
			<Header />
			<main>{children}</main>
			<Footer />
		</>
	);
}

export default function ProfilePageClient({
	idOverride,
	playlistIdOverride,
}: {
	idOverride?: string;
	playlistIdOverride?: string;
}) {
	const searchParams = useSearchParams();
	const pathname = usePathname();
	const { user, loading, banChecking } = useAuth();
	const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
	const playlistMatch = pathname?.match(
		new RegExp(`^/(?:profile/)?(${uuid})/(${uuid})/?$`, "i"),
	);
	const profileMatch = pathname?.match(/^\/profile\/([^/]+)\/?$/);
	const id = (
		playlistMatch?.[1] ??
		(profileMatch
			? decodeURIComponent(profileMatch[1])
			: pathname === "/profile"
				? (searchParams.get("id") ?? idOverride ?? user?.id ?? "")
				: (idOverride ?? ""))
	).toLowerCase();
	const playlistId = playlistMatch
		? playlistMatch[2].toLowerCase()
		: profileMatch || pathname === "/profile"
			? undefined
			: playlistIdOverride?.toLowerCase();

	useEffect(() => {
		if (!id || pathname !== "/profile") return;
		const query = searchParams.toString();
		window.history.replaceState(
			null,
			"",
			`/profile/${encodeURIComponent(id)}${query ? `?${query}` : ""}${window.location.hash}`,
		);
	}, [id, pathname, searchParams]);

	if (!id && pathname === "/profile" && (loading || banChecking)) {
		return (
			<ProfileShell>
				<div className={styles.centered}>
					<LoadingDots />
				</div>
			</ProfileShell>
		);
	}

	if (!id) return <NotFoundView />;

	return (
		<ProfileShell>
			{loading || banChecking ? (
				<div className={styles.centered}>
					<LoadingDots />
				</div>
			) : user && id === user.id.toLowerCase() ? (
				<ProfileClient playlistId={playlistId} />
			) : (
				<PublicProfileClient key={id} userId={id} playlistId={playlistId} />
			)}
		</ProfileShell>
	);
}
