"use client";

import {
	BanIcon,
	HeartIcon,
	LogoIcon,
	StarIcon,
	TracksIcon,
} from "@/components/icons";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { navigateProfile } from "@/lib/profile/navigation";
import { UserRound, Heart, ListMusic } from "@/components/icons";

import { usePublicQuery } from "@/lib/query";
import { useState, useEffect } from "react";
import { config } from "@/lib/config";
import {
	getPublicProfileByUserId,
	getUserPinnedPlaylists,
	getUserStats,
	getProfileLikesVisibility,
	getProfilePlaylistsVisibility,
	syncGithubStarForProfile,
} from "@/lib/supabase/publicProfile";
import { getPlaylists } from "@/lib/supabase/playlists";
import PlaylistCard from "./PlaylistCard";
import Card from "@/components/ui/Card";
import PlaylistTracks from "./PlaylistTracks";
import PublicLikedTracks from "./PublicLikedTracks";
import likesStyles from "./publicLikes.module.scss";
import styles from "./profile.module.scss";
import Button from "@/components/ui/Button";
import LoadingDots from "@/components/ui/LoadingDots";
import { QuoteBlockContent } from "@/components/ui/QuoteBlock";
import ProfileStatus from "./ProfileStatus";
import { PublicProfileConnections } from "./ProfileConnections";
import { renderBio, formatJoinDate } from "@/lib/profile/profileHelpers";

export default function PublicProfileClient({
	userId,
	playlistId,
}: {
	userId: string;
	playlistId?: string;
}) {
	const searchParams = useSearchParams();
	const requestedTab = searchParams.get("tab");
	const openTab = (nextTab: "bio" | "likes" | "playlists") => {
		navigateProfile(`/profile/${encodeURIComponent(userId)}?tab=${nextTab}`);
	};
	const profileQuery = usePublicQuery(userId, "profile", () =>
		getPublicProfileByUserId(userId),
	);
	const profile = profileQuery.isPending
		? "loading"
		: (profileQuery.data?.profile ?? null);
	const banned = profileQuery.data?.banned ?? false;
	const allowed = Boolean(profileQuery.data) && !banned;
	const details = usePublicQuery(
		userId,
		"details",
		async () => {
			const [likes, visible] = await Promise.all([
				getProfileLikesVisibility(userId),
				getProfilePlaylistsVisibility(userId),
			]);
			const [stats, playlists] = await Promise.all([
				likes || visible ? getUserStats(userId) : Promise.resolve(null),
				getUserPinnedPlaylists(userId),
			]);
			return { stats, playlists, likes, visible };
		},
		allowed,
	);
	const playlists = details.data?.playlists ?? [];
	const stats = details.data?.stats ?? null;
	const likesVisibility = details.data
		? { userId, enabled: details.data.likes }
		: null;
	const playlistsVisibility = details.data
		? { userId, enabled: details.data.visible }
		: null;
	const listQuery = usePublicQuery(
		userId,
		"playlists",
		() => getPlaylists(userId),
		allowed && details.data?.visible === true,
	);
	const allPlaylists = listQuery.data
		? { userId, items: listQuery.data }
		: null;
	const starQuery = usePublicQuery(
		userId,
		"star",
		() => syncGithubStarForProfile(profileQuery.data!.profile.github_id!),
		allowed && Boolean(profileQuery.data?.profile.github_id),
	);
	const starred =
		starQuery.data ?? profileQuery.data?.profile.github_starred ?? false;
	const [exactDate, setExactDate] = useState(false);
	const profileError = profileQuery.isError;
	const setReload = (_: unknown) => {
		void profileQuery.refetch();
		void details.refetch();
		void listQuery.refetch();
	};
	const [tab, setTab] = useState<"bio" | "likes" | "playlists">("bio");
	useEffect(() => {
		setTab(
			requestedTab === "likes" || requestedTab === "playlists"
				? requestedTab
				: "bio",
		);
	}, [requestedTab, userId, playlistId]);
	const showLikes =
		!banned && likesVisibility?.userId === userId && likesVisibility.enabled;

	const showPlaylists =
		!banned &&
		playlistsVisibility?.userId === userId &&
		playlistsVisibility.enabled;
	const visiblePlaylistId = showPlaylists ? playlistId : undefined;
	const visibleTab =
		(tab === "likes" && !showLikes) || (tab === "playlists" && !showPlaylists)
			? "bio"
			: tab;

	useEffect(() => {
		if (profileQuery.data) {
			const { profile, banned } = profileQuery.data;
			document.title = `${banned ? userId : (profile.display_name ?? profile.github_login ?? userId)} - Next Music`;
		}
		return () => {
			document.title = "Next Music";
		};
	}, [userId, profileQuery.data]);

	if (profile === "loading") {
		return (
			<div className={styles.centered}>
				<LoadingDots />
			</div>
		);
	}

	if (!profile) {
		return (
			<div className={styles.centered}>
				{profileError ? (
					<>
						<p className={styles.statusError} role="alert">
							Could not load this profile. Please retry.
						</p>
						<button type="button" onClick={() => setReload(null)}>
							Retry
						</button>
					</>
				) : (
					<p className={styles.centeredText}>User not found</p>
				)}
			</div>
		);
	}

	const displayName = banned
		? userId
		: (profile.display_name ?? profile.github_login ?? userId);

	return (
		<div className={`${styles.page} ${styles.publicPage}`}>
			<div className={styles.layout}>
				<aside className={styles.sidebar}>
					<Card radius="sm" className={styles.userCard} padding="none">
						<div className={styles.avatarWrap}>
							{banned ? (
								<Image
									src="/avatars/avatar-fallback.png"
									alt="Banned"
									width={88}
									height={88}
									className={styles.avatar}
								/>
							) : profile.avatar_url ? (
								<Image
									src={profile.avatar_url}
									alt={displayName}
									width={88}
									height={88}
									className={styles.avatar}
								/>
							) : (
								<div className={styles.avatarPlaceholder}>
									{displayName[0].toUpperCase()}
								</div>
							)}
						</div>
						<div className={styles.nameRow}>
							<h1 className={styles.username}>
								{displayName}
								{!banned &&
									(starred ? (
										<span
											className={styles.starBadge}
											title="Starred Next Music"
										>
											<StarIcon
												width="17"
												height="17"
												viewBox="0 0 24 24"
												fill="currentColor"
												stroke="currentColor"
												strokeWidth="1.5"
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</span>
									) : (
										<a
											href={config.github.client.url}
											target="_blank"
											rel="noopener noreferrer"
											className={styles.starBadge}
											title="Star Web-Next-Music/Next-Music-Client on GitHub"
											data-inactive
										>
											<StarIcon
												width="17"
												height="17"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												strokeWidth="1.5"
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</a>
									))}
							</h1>
							{!banned && profile.created_at && (
								<>
									<span className={styles.nameSeparator} aria-hidden="true">
										·
									</span>
									<Button
										size="sm"
										type="button"
										className={styles.joinDate}
										onClick={() => setExactDate((v) => !v)}
									>
										<LogoIcon size={14} aria-hidden="true" />
										{formatJoinDate(profile.created_at, exactDate)}
									</Button>
								</>
							)}
						</div>

						{!banned && <ProfileStatus text={profile.status ?? ""} />}
						{stats && (
							<div className={styles.headerStats}>
								{showLikes && (
									<div>
										<HeartIcon
											xmlns="http://www.w3.org/2000/svg"
											width="17"
											height="15"
											viewBox="0 0 24 24"
											fill="currentColor"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
										<strong>{stats.likes}</strong>
										<span>Liked tracks</span>
									</div>
								)}
								{showPlaylists && (
									<div>
										<TracksIcon
											xmlns="http://www.w3.org/2000/svg"
											width="17"
											height="15"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
										<strong>{stats.playlists}</strong>
										<span>Playlists</span>
									</div>
								)}
							</div>
						)}
					</Card>
				</aside>

				<div className={styles.content}>
					{(details.isError || listQuery.isError) && (
						<p className={styles.statusError} role="alert">
							Could not load profile data.{" "}
							<button onClick={() => setReload(null)}>Retry</button>
						</p>
					)}
					{banned && (
						<div className={styles.banNotice}>
							<BanIcon
								width="17"
								height="15"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
							This user has been banned.
						</div>
					)}
					{!banned && (
						<div className={likesStyles.main}>
							{(showLikes || showPlaylists) && (
								<Card
									radius="sm"
									as="nav"
									className={likesStyles.tabs}
									padding="none"
									aria-label="Profile sections"
								>
									<button
										type="button"
										aria-pressed={!visiblePlaylistId && visibleTab === "bio"}
										onClick={() => openTab("bio")}
									>
										<UserRound size={16} aria-hidden="true" />
										<span>Bio</span>
									</button>
									{showLikes && (
										<button
											type="button"
											aria-pressed={
												!visiblePlaylistId && visibleTab === "likes"
											}
											onClick={() => openTab("likes")}
										>
											<Heart
												size={16}
												aria-hidden="true"
												fill={
													!visiblePlaylistId && visibleTab === "likes"
														? "currentColor"
														: "none"
												}
											/>
											<span>Liked tracks</span>
										</button>
									)}
									{showPlaylists && (
										<button
											type="button"
											aria-pressed={
												Boolean(visiblePlaylistId) || visibleTab === "playlists"
											}
											onClick={() => openTab("playlists")}
										>
											<ListMusic size={16} aria-hidden="true" />
											<span>Playlists</span>
										</button>
									)}
								</Card>
							)}
							{visiblePlaylistId && (
								<PlaylistTracks
									key={`${userId}/${visiblePlaylistId}`}
									userId={userId}
									playlistId={visiblePlaylistId}
								/>
							)}
							{!visiblePlaylistId && visibleTab === "likes" && (
								<PublicLikedTracks key={userId} userId={profile.user_id} />
							)}
							{!visiblePlaylistId && visibleTab === "playlists" && (
								<Card
									radius="sm"
									as="section"
									variant="modal"
									heading={
										<span className={styles.privacyLabel}>
											<ListMusic size={18} aria-hidden="true" />
											<span>Playlists</span>
										</span>
									}
									className={styles.profileContentCard}
								>
									{allPlaylists?.userId !== userId ? (
										<div className={styles.loadingSmall}>Loading…</div>
									) : allPlaylists.items.length === 0 ? (
										<div className={styles.empty}>No playlists</div>
									) : (
										<div className={styles.playlistGrid}>
											{allPlaylists.items.map((playlist) => (
												<PlaylistCard
													key={playlist.id}
													playlist={playlist}
													userId={userId}
													variant="grid"
												/>
											))}
										</div>
									)}
								</Card>
							)}
							{!visiblePlaylistId && visibleTab === "bio" && (
								<Card
									radius="sm"
									as="section"
									variant="modal"
									heading={
										<span className={styles.privacyLabel}>
											<UserRound size={18} aria-hidden="true" />
											<span>Bio</span>
										</span>
									}
									className={styles.profileContentCard}
								>
									{profile.bio?.trim() ? (
										<QuoteBlockContent
											className={styles.bioRendered}
											html={renderBio(profile.bio)}
										/>
									) : (
										<div className={styles.empty}>No bio</div>
									)}
								</Card>
							)}
						</div>
					)}

					{!banned && (
						<div
							className={`${styles.pinnedSection} ${styles.profileRightColumn}`}
						>
							{showPlaylists && (
								<Card
									radius="sm"
									as="section"
									variant="modal"
									heading="Pinned Playlists"
								>
									{playlists.length === 0 ? (
										<div className={styles.empty}>No pinned playlists</div>
									) : (
										<div className={styles.playlistList}>
											{playlists.map((pl) => (
												<PlaylistCard
													key={pl.id}
													playlist={pl}
													userId={userId}
												/>
											))}
										</div>
									)}
								</Card>
							)}
							<PublicProfileConnections
								key={profile.user_id}
								userId={profile.user_id}
							/>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
