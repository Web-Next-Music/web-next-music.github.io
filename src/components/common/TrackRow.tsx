"use client";

import Image from "next/image";

import { useState, type CSSProperties, type ReactNode } from "react";
import TrackLink from "./TrackLink";
import {
	Loader as LoaderIcon,
	Pause as PauseIcon,
	Play as PlayIcon,
	TrashIcon,
	Music as MusicIcon,
} from "@/components/icons";
import { usePlayer } from "@/lib/miniplayer/context";
import { encodeTrackKey, decodeTrackKey } from "@/lib/track/trackKey";
import type { Playlist } from "@/lib/supabase/playlists";
import type { TrackLikeMeta } from "@/lib/supabase/likesContext";
import { cx } from "@/lib/cx";
import IconButton from "@/components/ui/IconButton";
import AddToPlaylistMenu from "./AddToPlaylistMenu";
import LikeButton from "./LikeButton";
import styles from "./TrackRow.module.scss";

function buildHref(trackId: string, dbMeta?: TrackLikeMeta): string {
	if (trackId.endsWith("-e")) return `/track?key=${trackId}`;

	const mp3_url = dbMeta?.mp3_url;
	if (mp3_url) {
		return `/track?key=${encodeTrackKey({
			url: mp3_url,
			title: dbMeta?.title,
			artist: dbMeta?.artist,
			cover: dbMeta?.cover,
		})}`;
	}
	if (!trackId.startsWith("http")) {
		const decoded = decodeTrackKey(trackId);
		if (decoded?.url) return `/track?key=${trackId}`;
	}
	return `/track?id=${trackId}`;
}

function PlayBtn({
	trackId,
	title,
	artist,
	cover,
	dbMeta,
}: {
	trackId: string;
	title: string;
	artist?: string;
	cover?: string;
	dbMeta?: TrackLikeMeta;
}) {
	const player = usePlayer();
	const [loading, setLoading] = useState(false);
	if (!player) return null;

	const { nowPlaying, isPlaying, play, pause, resume } = player;
	const isThis = nowPlaying?.id === trackId || nowPlaying?.url === trackId;
	const active = isThis && isPlaying;

	const handleClick = async (e: React.MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();
		if (isThis) {
			if (isPlaying) pause();
			else resume();
			return;
		}
		const decoded = !trackId.startsWith("http")
			? decodeTrackKey(trackId)
			: null;
		const playUrl = dbMeta?.mp3_url ?? decoded?.url;
		if (playUrl) {
			play({
				id: trackId,
				url: playUrl,
				title: dbMeta?.title ?? title ?? decoded?.title ?? "Unknown",
				artist: dbMeta?.artist ?? artist ?? decoded?.artist ?? "",
				cover: dbMeta?.cover ?? cover ?? decoded?.cover,
			});
			return;
		}
		setLoading(true);
		const { ensureTracksLoaded, findTrackById } =
			await import("@/lib/track/trackStore");
		await ensureTracksLoaded();
		const track = findTrackById(trackId);
		if (track)
			play({
				id: track.id,
				url: track.url,
				title: track.title,
				artist: track.artist,
				cover: track.cover,
				yandexUrl: track.yandexUrl,
			});
		setLoading(false);
	};

	return (
		<IconButton
			label={active ? "Pause" : "Play"}
			variant="surface"
			active={isThis}
			className={cx(
				styles.elementStyle,
				isThis ? styles.textStyle : styles.textStyle2,
			)}
			onClick={handleClick}
		>
			{loading ? (
				<LoaderIcon size={14} />
			) : active ? (
				<PauseIcon size={14} />
			) : (
				<PlayIcon size={14} />
			)}
		</IconButton>
	);
}

export interface TrackRowProps {
	trackId: string;
	index: number;
	title: ReactNode;
	artist?: ReactNode;
	titleText?: string;
	artistText?: string;
	cover?: string;
	dbMeta?: TrackLikeMeta;
	playlists?: Playlist[];
	showLike?: boolean;
	showPlay?: boolean;
	onRemove?: (e: React.MouseEvent) => void;
	href?: string;
	external?: boolean;
	className?: string;
	style?: CSSProperties;
}

export default function TrackRow({
	trackId,
	index,
	title,
	artist,
	titleText,
	artistText,
	cover,
	dbMeta,
	playlists,
	showLike,
	showPlay = true,
	onRemove,
	href,
	external = false,
	className,
	style,
}: TrackRowProps) {
	const player = usePlayer();
	const isThis =
		player?.nowPlaying?.id === trackId || player?.nowPlaying?.url === trackId;
	const linkHref = href ?? buildHref(trackId, dbMeta);
	const displayTitle =
		titleText ?? (typeof title === "string" ? title : "Unknown");
	const displayArtist =
		artistText ?? (typeof artist === "string" ? artist : undefined);
	const hasActions = Boolean(playlists || showLike || onRemove || showPlay);
	const trackContent = (
		<>
			<span className={styles.num}>{index + 1}</span>
			<div className={styles.cover}>
				{cover ? (
					<Image
						src={cover}
						alt=""
						width={40}
						height={40}
						className={styles.coverImg}
						loading="lazy"
					/>
				) : (
					<div className={styles.coverPlaceholder}>
						<MusicIcon size={14} color="var(--muted)" />
					</div>
				)}
			</div>
			<div className={styles.info}>
				<span className={styles.title}>{title}</span>
				{artist && <span className={styles.artist}>{artist}</span>}
			</div>
		</>
	);

	return (
		<div
			className={cx(styles.row, isThis && styles.rowActive, className)}
			style={style}
		>
			{external ? (
				<a
					href={linkHref}
					target="_blank"
					rel="noopener noreferrer"
					className={styles.trackLinkLayout}
				>
					{trackContent}
				</a>
			) : (
				<TrackLink href={linkHref} className={styles.trackLinkLayout}>
					{trackContent}
				</TrackLink>
			)}
			{hasActions && (
				<div
					className={styles.actions}
					onClick={(e) => {
						e.preventDefault();
						e.stopPropagation();
					}}
				>
					{playlists && (
						<AddToPlaylistMenu trackId={trackId} playlists={playlists} />
					)}
					{showLike && (
						<LikeButton
							compact
							target={{
								type: "track",
								trackId,
								meta: {
									title: displayTitle,
									artist: displayArtist,
									cover,
									mp3_url: dbMeta?.mp3_url,
								},
							}}
						/>
					)}
					{onRemove && (
						<IconButton
							label="Remove"
							variant="danger"
							onClick={(e) => {
								e.preventDefault();
								e.stopPropagation();
								onRemove(e);
							}}
						>
							<TrashIcon size={14} />
						</IconButton>
					)}
					{showPlay && (
						<PlayBtn
							trackId={trackId}
							title={displayTitle}
							artist={displayArtist}
							cover={cover}
							dbMeta={dbMeta}
						/>
					)}
				</div>
			)}
		</div>
	);
}
