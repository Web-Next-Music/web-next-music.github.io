"use client";

import {
	BanIcon,
	EditBioIcon,
	HeartIcon,
	LogoIcon,
	ManageChevronIcon,
	PlusIcon,
	ProfileUserIcon,
	SpinnerIcon,
	StarIcon,
	TracksIcon,
} from "@/components/icons";

import Image from "next/image";
import { Settings, UserRound, Heart, ListMusic } from "@/components/icons";
import { useSearchParams } from "next/navigation";
import { navigateProfile } from "@/lib/profile/navigation";

import styles from "./profile.module.scss";
import LoadingDots from "@/components/ui/LoadingDots";
import ProfileStatus from "./ProfileStatus";
import ProfileSettings from "./ProfileSettings";
import { PublicProfileConnections } from "./ProfileConnections";
import PlaylistCard from "./PlaylistCard";
import PlaylistTracks from "./PlaylistTracks";
import PlaylistActions, {
	type PlaylistManagementProps,
} from "./PlaylistActions";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { QuoteBlockContent } from "@/components/ui/QuoteBlock";

import { useState, useEffect } from "react";
import { config } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { getPreferredAvatarUrl } from "@/lib/auth/accountLinks";
import { useLikes } from "@/lib/supabase/likesContext";
import {
	ensureTracksLoaded,
	subscribeStore,
	getStoreSnapshot,
} from "@/lib/track/trackStore";
import { syncGithubStar } from "@/lib/supabase/publicProfile";
import { getPlaylistDetail, type Playlist } from "@/lib/supabase/playlists";
import TrackRow from "@/components/common/TrackRow";

import { useProfileBio } from "@/lib/profile/useProfileBio";
import { useProfileStatus } from "@/lib/profile/useProfileStatus";
import { useProfilePlaylists } from "@/lib/profile/useProfilePlaylists";
import {
	renderBio,
	formatJoinDate,
	resolveTrackMeta,
} from "@/lib/profile/profileHelpers";

function PlaylistSection({
	playlist,
	userId,
	readOnly,
	...management
}: PlaylistManagementProps & {
	playlist: Playlist;
	userId: string;
	readOnly?: boolean;
}) {
	return (
		<PlaylistCard
			playlist={playlist}
			userId={userId}
			variant={readOnly ? "compact" : "grid"}
		>
			{!readOnly && <PlaylistActions playlist={playlist} {...management} />}
		</PlaylistCard>
	);
}

export default function ProfileClient({ playlistId }: { playlistId?: string }) {
	const searchParams = useSearchParams();
	const { user, loading, banChecking, openAuthModal, isBanned } = useAuth();
	const { likedTrackIds, likedMeta } = useLikes();

	const requestedTab = searchParams.get("tab");
	const initialTab =
		requestedTab === "likes" || requestedTab === "liked"
			? "liked"
			: requestedTab === "playlists" || requestedTab === "settings"
				? requestedTab
				: "bio";
	const [tab, setActiveTab] = useState<
		"bio" | "liked" | "playlists" | "settings" | "playlist"
	>(playlistId ? "playlist" : initialTab);
	const setTab = (nextTab: "bio" | "liked" | "playlists" | "settings") => {
		if (user) {
			navigateProfile(`/profile/${encodeURIComponent(user.id)}?tab=${nextTab}`);
		} else {
			setActiveTab(nextTab);
		}
	};
	useEffect(() => {
		setActiveTab(playlistId ? "playlist" : initialTab);
	}, [playlistId, initialTab]);
	const [, setStoreReady] = useState(() => getStoreSnapshot().loaded);
	const [githubStarred, setGithubStarred] = useState<boolean | null>(null);
	const [starLoading, setStarLoading] = useState(false);
	const [exactDate, setExactDate] = useState(false);
	const status = useProfileStatus(user?.id);

	const {
		bio,
		bioLoading,
		editingBio,
		setEditingBio,
		bioInput,
		setBioInput,
		bioSaving,
		bioError,
		handleSaveBio,
	} = useProfileBio(user?.id);

	const {
		playlists,
		playlistsLoading,
		playlistsError,
		playlistsSaving,
		creating,
		setCreating,
		newName,
		setNewName,
		pinnedIds,
		handleCreatePlaylist,
		handleDeletePlaylist,
		handleRenamePlaylist,
		handleTogglePin,
	} = useProfilePlaylists(user?.id);

	const deleteManagedPlaylist = async (id: string) => {
		if (!user || isBanned)
			throw new Error("Playlist management is unavailable");
		await handleDeletePlaylist(id);
		if (await getPlaylistDetail(user.id, id))
			throw new Error("Playlist was not deleted");
	};
	const renameManagedPlaylist = async (id: string, name: string) => {
		if (!user || isBanned)
			throw new Error("Playlist management is unavailable");
		await handleRenamePlaylist(id, name);
		const updated = await getPlaylistDetail(user.id, id);
		if (updated?.playlist.name !== name)
			throw new Error("Playlist was not renamed");
	};

	useEffect(() => {
		if (getStoreSnapshot().loaded) return;
		const unsub = subscribeStore(() => {
			if (getStoreSnapshot().loaded) setStoreReady(true);
		});
		ensureTracksLoaded();
		return unsub;
	}, []);

	const likedIds = Array.from(likedTrackIds).filter((id) => {
		if (id.startsWith("http://") || id.startsWith("https://")) {
			const m = likedMeta.get(id);
			return !!(m?.title || m?.artist);
		}
		return true;
	});

	const userId = user?.id;

	useEffect(() => {
		if (!userId) return;
		setStarLoading(true);
		syncGithubStar().then((starred) => {
			setStarLoading(false);
			if (starred !== null) setGithubStarred(starred);
		});
	}, [userId]);

	if (loading || banChecking) {
		return (
			<div className={styles.centered}>
				<LoadingDots />
			</div>
		);
	}

	if (!user) {
		return (
			<div className={styles.centered}>
				<p className={styles.centeredText}>Sign in to view your profile</p>
				<button className={styles.signInBtn} onClick={openAuthModal}>
					Sign In
				</button>
			</div>
		);
	}

	const avatarUrl = getPreferredAvatarUrl(user);
	const username = (user.user_metadata?.user_name ??
		user.user_metadata?.preferred_username) as string | undefined;
	const displayName = (user.user_metadata?.full_name ??
		user.user_metadata?.name ??
		"Music listener") as string;
	const githubIdentity = user.identities?.find(
		(identity) => identity.provider === "github",
	);
	const githubId = (githubIdentity?.identity_data?.provider_id ??
		githubIdentity?.identity_data?.sub) as string | undefined;

	if (isBanned) {
		return (
			<div className={`${styles.page} ${styles.publicPage}`}>
				<div className={styles.layout}>
					<aside className={styles.sidebar}>
						<Card radius="sm" className={styles.userCard} padding="none">
							<Image
								src="/avatars/avatar-fallback.png"
								alt="Banned"
								width={88}
								height={88}
								className={styles.avatar}
							/>
							<h1 className={styles.username}>{githubId ?? "?"}</h1>
						</Card>
					</aside>
					<div className={styles.content}>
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
							Your account has been banned
						</div>
					</div>
				</div>
			</div>
		);
	}

	const pinnedPlaylists = playlists.filter((pl) => pinnedIds.has(pl.id));
	const orderedPlaylists = [
		...pinnedPlaylists,
		...playlists.filter((pl) => !pinnedIds.has(pl.id)),
	];

	return (
		<div className={`${styles.page} ${styles.profilePage}`}>
			<div className={styles.layout}>
				<aside className={styles.sidebar}>
					<Card radius="sm" className={styles.userCard} padding="none">
						<div className={styles.avatarWrap}>
							{avatarUrl ? (
								<Image
									src={avatarUrl ?? ""}
									alt={username ?? ""}
									width={88}
									height={88}
									className={styles.avatar}
								/>
							) : (
								<div className={styles.avatarPlaceholder}>
									{(username ?? "?")[0].toUpperCase()}
								</div>
							)}
						</div>
						<div className={styles.nameRow}>
							<h1 className={styles.username}>
								{displayName || username}
								{(starLoading || githubStarred !== null) && (
									<span className={styles.starBadge} aria-hidden="true">
										{starLoading ? (
											<SpinnerIcon
												width="17"
												height="15"
												viewBox="0 0 24 24"
												fill="none"
												className={styles.starSpinner}
											/>
										) : githubStarred ? (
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
										) : (
											<a
												href={config.github.client.url}
												target="_blank"
												rel="noopener noreferrer"
												title="Star Web-Next-Music/Next-Music-Client on GitHub"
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
										)}
									</span>
								)}
							</h1>
							{user.created_at && (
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
										{formatJoinDate(user.created_at, exactDate)}
									</Button>
								</>
							)}
						</div>

						<ProfileStatus text={status.status} editor={status} />
						<div className={styles.headerStats}>
							<div>
								<HeartIcon
									aria-hidden="true"
									width="17"
									height="15"
									viewBox="0 0 24 24"
									fill="currentColor"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
								<strong>{likedIds.length}</strong>
								<span>Liked tracks</span>
							</div>
							<div>
								<TracksIcon
									aria-hidden="true"
									width="17"
									height="15"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
								<strong>{playlists.length}</strong>
								<span>Playlists</span>
							</div>
						</div>
					</Card>

					<Card radius="sm" className={styles.statsCard} padding="none">
						<button
							className={`${styles.statItem} ${styles.statTab} ${tab === "bio" ? styles.statItemActive : ""}`}
							onClick={() => setTab("bio")}
						>
							<ProfileUserIcon
								xmlns="http://www.w3.org/2000/svg"
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
							<span className={`${styles.statLabel} ${styles.statLabelGrow}`}>
								Bio
							</span>
						</button>
						<button
							className={`${styles.statItem} ${styles.statTab} ${tab === "liked" ? styles.statItemActive : ""}`}
							onClick={() => setTab("liked")}
						>
							<HeartIcon
								xmlns="http://www.w3.org/2000/svg"
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill={tab === "liked" ? "currentColor" : "none"}
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
							<span className={styles.statLabel}>Liked tracks</span>
						</button>
						<button
							className={`${styles.statItem} ${styles.statTab} ${tab === "playlists" ? styles.statItemActive : ""}`}
							onClick={() => setTab("playlists")}
						>
							<TracksIcon
								xmlns="http://www.w3.org/2000/svg"
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
							<span className={styles.statLabel}>Playlists</span>
						</button>
					</Card>
				</aside>

				<div className={`${styles.pinnedSection} ${styles.profileRightColumn}`}>
					<Card
						radius="sm"
						as="section"
						variant="modal"
						heading="Pinned Playlists"
						headerActions={
							<button
								className={styles.managePlaylistsBtn}
								onClick={() => setTab("playlists")}
							>
								Manage
								<ManageChevronIcon
									width="11"
									height="11"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2.5"
									strokeLinecap="round"
									strokeLinejoin="round"
									className={styles.chevronInline}
								/>
							</button>
						}
					>
						{pinnedPlaylists.length === 0 ? (
							<div className={styles.empty}>No pinned playlists</div>
						) : (
							<div className={styles.playlistList}>
								{pinnedPlaylists.map((pl) => (
									<PlaylistSection
										key={pl.id}
										playlist={pl}
										userId={user.id}
										isPinned={true}
										readOnly
										onDelete={deleteManagedPlaylist}
										onRename={renameManagedPlaylist}
										onTogglePin={handleTogglePin}
									/>
								))}
							</div>
						)}
					</Card>
					<PublicProfileConnections userId={user.id} user={user} />
					<Card radius="sm" className={styles.statsCard} padding="none">
						<button
							type="button"
							className={`${styles.statItem} ${styles.statTab} ${tab === "settings" ? styles.statItemActive : ""}`}
							aria-pressed={tab === "settings"}
							onClick={() => setTab("settings")}
						>
							<Settings size={16} aria-hidden="true" />
							<span className={styles.settingsLabel}>Profile settings</span>
						</button>
					</Card>
				</div>
				<div className={styles.content}>
					{tab === "playlist" && playlistId && (
						<PlaylistTracks
							key={playlistId}
							userId={user.id}
							playlistId={playlistId}
							management={
								!isBanned
									? {
											isPinned: pinnedIds.has(playlistId),
											onRename: renameManagedPlaylist,
											onDelete: async (id) => {
												await deleteManagedPlaylist(id);
												navigateProfile(
													`/profile/${encodeURIComponent(user.id)}?tab=playlists`,
												);
											},
											onTogglePin: handleTogglePin,
										}
									: undefined
							}
						/>
					)}
					{tab === "settings" && (
						<ProfileSettings
							key={user.id}
							userId={user.id}
							disabled={isBanned}
						/>
					)}
					{tab === "bio" &&
						(() => {
							return (
								<>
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
										headerActions={
											<>
												{" "}
												{!editingBio && !isBanned && (
													<button
														className={styles.newPlaylistBtn}
														onClick={() => {
															setBioInput(bio);
															setEditingBio(true);
														}}
													>
														<EditBioIcon
															xmlns="http://www.w3.org/2000/svg"
															width="12"
															height="12"
															viewBox="0 0 24 24"
															fill="none"
															stroke="currentColor"
															strokeWidth="2"
															strokeLinecap="round"
															strokeLinejoin="round"
														/>
														{bio ? "Edit bio" : "Add bio"}
													</button>
												)}
											</>
										}
									>
										{bioError && (
											<p role="alert" className={styles.statusError}>
												{bioError}
											</p>
										)}
										{editingBio ? (
											<div className={styles.bioEditArea}>
												<textarea
													className={styles.bioTextarea}
													maxLength={10000}
													value={bioInput}
													onChange={(e) => setBioInput(e.target.value)}
													placeholder="Write something about yourself… (Markdown supported)"
													rows={6}
													autoFocus
												/>
												<div className={styles.bioBtnRow}>
													<button
														className={styles.bioCancel}
														onClick={() => setEditingBio(false)}
														disabled={bioSaving}
													>
														Cancel
													</button>
													<button
														className={styles.bioSave}
														onClick={handleSaveBio}
														disabled={bioSaving}
													>
														{bioSaving ? "Saving…" : "Save"}
													</button>
												</div>
											</div>
										) : bioLoading ? (
											<div className={styles.bioSkeleton}>
												<span
													className={`${styles.skeletonLine} ${styles.skeletonLine72}`}
												/>
												<span
													className={`${styles.skeletonLine} ${styles.skeletonLine55}`}
												/>
												<span
													className={`${styles.skeletonLine} ${styles.skeletonLine64}`}
												/>
											</div>
										) : bio ? (
											<QuoteBlockContent
												className={styles.bioRendered}
												html={renderBio(bio)}
											/>
										) : (
											<div className={styles.empty}>
												No bio yet. Click <strong>Add bio</strong> to write
												something
											</div>
										)}
									</Card>
								</>
							);
						})()}

					{tab === "liked" && (
						<Card
							radius="sm"
							as="section"
							variant="modal"
							heading={
								<span className={styles.privacyLabel}>
									<Heart size={18} aria-hidden="true" />
									<span>Liked Tracks</span>
									{likedIds.length > 0 && (
										<span className={styles.sectionCount}>
											{likedIds.length}
										</span>
									)}
								</span>
							}
							className={styles.profileContentCard}
						>
							{likedIds.length === 0 ? (
								<div className={styles.empty}>No liked tracks yet</div>
							) : (
								<div className={styles.trackList}>
									{likedIds.map((id, i) => {
										const meta = resolveTrackMeta(id, likedMeta);
										const dbMeta = likedMeta.get(id);
										return (
											<TrackRow
												key={id}
												trackId={id}
												index={i}
												title={meta?.title ?? `Track #${id}`}
												artist={meta?.artist}
												cover={meta?.cover}
												dbMeta={dbMeta}
												playlists={playlists}
												showLike
											/>
										);
									})}
								</div>
							)}
						</Card>
					)}

					{tab === "playlists" && (
						<Card
							radius="sm"
							as="section"
							variant="modal"
							heading={
								<span className={styles.privacyLabel}>
									<ListMusic size={18} aria-hidden="true" />
									<span>Playlists</span>
									{playlists.length > 0 && (
										<span className={styles.sectionCount}>
											{playlists.length}
										</span>
									)}
								</span>
							}
							className={styles.profileContentCard}
							headerActions={
								<>
									<button
										className={styles.newPlaylistBtn}
										onClick={() => !isBanned && setCreating(true)}
										disabled={isBanned}
										title={isBanned ? "Your account is banned" : undefined}
										style={
											isBanned
												? { opacity: 0.4, cursor: "not-allowed" }
												: undefined
										}
									>
										<PlusIcon
											xmlns="http://www.w3.org/2000/svg"
											width="17"
											height="17"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
										New Playlist
									</button>
								</>
							}
						>
							<Modal
								open={creating}
								title="New Playlist"
								size="sm"
								bodyClassName={styles.createModalBody}
								showBodyFades={false}
								closeOnEscape={!playlistsSaving}
								closeOnOverlay={!playlistsSaving}
								onClose={() => {
									if (playlistsSaving) return;
									setCreating(false);
									setNewName("");
								}}
							>
								<form
									className={styles.createModalForm}
									onSubmit={(event) => {
										event.preventDefault();
										if (!playlistsSaving && !isBanned)
											void handleCreatePlaylist().catch(() => {});
									}}
								>
									<Card
										radius="sm"
										className={styles.createInputBlock}
										padding="none"
									>
										<Input
											aria-label="Playlist name"
											disabled={playlistsSaving}
											required
											size="lg"
											radius="lg"
											placeholder="Playlist name…"
											value={newName}
											onChange={(e) => setNewName(e.target.value)}
										/>
									</Card>
									{playlistsError && (
										<p className={styles.statusError} role="alert">
											Could not create playlist. Please try again.
										</p>
									)}
									<div className={styles.createModalActions}>
										<Button
											size="lg"
											variant="secondary"
											type="button"
											disabled={playlistsSaving}
											onClick={() => {
												setCreating(false);
												setNewName("");
											}}
										>
											Cancel
										</Button>
										<Button
											type="submit"
											size="lg"
											variant="danger"
											loading={playlistsSaving}
											disabled={isBanned || !newName.trim()}
										>
											Create
										</Button>
									</div>
								</form>
							</Modal>

							{playlistsError && (
								<p className={styles.statusError} role="alert">
									Could not load or update playlists. Please try again.
								</p>
							)}
							{playlistsLoading ? (
								<div className={styles.playlistSkeleton}>
									{[72, 58, 65].map((w, i) => (
										<div key={i} className={styles.playlistSkeletonRow}>
											<span
												className={styles.skeletonLine}
												style={{ width: `${w}%` }}
											/>
										</div>
									))}
								</div>
							) : playlists.length === 0 ? (
								<div className={styles.empty}>No playlists yet</div>
							) : (
								<div className={styles.playlistGrid}>
									{orderedPlaylists.map((pl) => (
										<PlaylistSection
											key={pl.id}
											playlist={pl}
											userId={user.id}
											isPinned={pinnedIds.has(pl.id)}
											readOnly={isBanned}
											onDelete={deleteManagedPlaylist}
											onRename={renameManagedPlaylist}
											onTogglePin={handleTogglePin}
										/>
									))}
								</div>
							)}
						</Card>
					)}
				</div>
			</div>
		</div>
	);
}
