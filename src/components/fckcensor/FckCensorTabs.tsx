"use client";

import { useVirtualizer } from "@tanstack/react-virtual";

import styles from "./FckCensorTabs.module.scss";

import {
	useState,
	useEffect,
	useRef,
	useMemo,
	useLayoutEffect,
	useSyncExternalStore,
} from "react";
import { TRACK_META, type CatalogEntry, type TrackMeta } from "@/lib/fckcensor";
import {
	ensureTracksLoaded,
	retryTracksLoaded,
	subscribeStore,
	getStoreSnapshot,
	getServerSnapshot,
} from "@/lib/track/trackStore";
import TrackRow from "@/components/common/TrackRow";
import SearchInput from "@/components/ui/SearchInput";
import NavItem from "@/components/ui/NavItem";
import { useAuth } from "@/lib/auth";
import { getPlaylists, type Playlist } from "@/lib/supabase/playlists";
import type { LegacyListProps } from "@/types/ui";

export type { NowPlaying } from "@/types/player";

const TRACK_HEIGHT = 58;
const BUFFER_SIZE = 10;

function LegacyList({ tracks, query, playlists }: LegacyListProps) {
	const enriched = useMemo(
		() =>
			tracks.map((t) => ({
				...t,
				meta: (t.meta ?? TRACK_META[t.id] ?? null) as TrackMeta | null,
			})),
		[tracks],
	);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return enriched;
		return enriched.filter(
			(t) =>
				t.id.includes(q) ||
				t.meta?.title?.toLowerCase().includes(q) ||
				t.meta?.artist?.toLowerCase().includes(q),
		);
	}, [enriched, query]);

	const listRef = useRef<HTMLDivElement>(null);
	const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
	const [scrollMargin, setScrollMargin] = useState(0);

	useLayoutEffect(() => {
		const list = listRef.current;
		const scroller = list?.closest<HTMLElement>("[data-app-scroll]");
		if (!list || !scroller) return;
		setScrollElement(scroller);
		const measure = () => {
			setScrollMargin(
				list.getBoundingClientRect().top -
					scroller.getBoundingClientRect().top +
					scroller.scrollTop,
			);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(scroller);
		if (list.parentElement) observer.observe(list.parentElement);
		window.addEventListener("resize", measure);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, []);

	const virtualizer = useVirtualizer({
		count: filtered.length,
		getScrollElement: () => scrollElement,
		estimateSize: () => TRACK_HEIGHT,
		overscan: BUFFER_SIZE,
		scrollMargin,
		getItemKey: (index) => filtered[index].id,
	});
	const virtualTracks = virtualizer.getVirtualItems();

	return (
		<div ref={listRef} className={styles.list}>
			{filtered.length === 0 && (
				<div className={styles.empty}>
					{query.trim() ? "No results found" : "Failed to load track list"}
				</div>
			)}
			<div
				className={styles.spacer}
				style={{ height: virtualizer.getTotalSize() }}
			>
				<div
					className={styles.content}
					style={{
						transform: `translateY(${(virtualTracks[0]?.start ?? scrollMargin) - scrollMargin}px)`,
					}}
				>
					{virtualTracks.map((item) => {
						const globalIndex = item.index;
						const track = filtered[globalIndex];
						const meta = track.meta;
						return (
							<TrackRow
								key={track.id}
								trackId={track.id}
								index={globalIndex}
								title={
									<Highlight
										text={meta?.title ?? `Track #${track.id}`}
										query={query}
									/>
								}
								artist={
									meta?.artist ? (
										<Highlight text={meta.artist} query={query} />
									) : (
										<>ID: {track.id}</>
									)
								}
								titleText={meta?.title ?? `Track #${track.id}`}
								artistText={meta?.artist}
								cover={meta?.cover}
								dbMeta={{
									title: meta?.title,
									artist: meta?.artist,
									cover: meta?.cover,
									mp3_url: track.url,
								}}
								playlists={playlists}
								showLike
								href={meta ? `/track?id=${track.id}` : track.yandexUrl}
								external={!meta}
								style={{ height: TRACK_HEIGHT }}
							/>
						);
					})}
				</div>
			</div>
		</div>
	);
}

function CatalogList({
	entries,
	query,
	kind,
}: {
	entries: CatalogEntry[];
	query: string;
	kind: "albums" | "artists";
}) {
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return entries;
		return entries.filter((entry) =>
			[entry.title, entry.artist ?? "", entry.id, ...entry.trackIds].some(
				(value) => value.toLowerCase().includes(q),
			),
		);
	}, [entries, query]);

	return (
		<div className={styles.list}>
			{filtered.length === 0 && (
				<div className={styles.empty}>
					{query.trim() ? "No results found" : `No ${kind} available`}
				</div>
			)}
			{filtered.map((entry, index) => (
				<TrackRow
					key={entry.id}
					trackId={`catalog:${entry.id}`}
					index={index}
					title={<Highlight text={entry.title} query={query} />}
					artist={
						<>
							{entry.artist && (
								<>
									<Highlight text={entry.artist} query={query} /> ·{" "}
								</>
							)}
							{entry.trackIds.length}{" "}
							{entry.trackIds.length === 1 ? "track" : "tracks"}
						</>
					}
					titleText={entry.title}
					artistText={entry.artist}
					cover={entry.cover}
					href={entry.yandexUrl}
					external
					showPlay={false}
				/>
			))}
		</div>
	);
}

function Highlight({ text, query }: { text: string; query: string }) {
	const q = query.trim();
	if (!q) return <>{text}</>;
	const idx = text.toLowerCase().indexOf(q.toLowerCase());
	if (idx === -1) return <>{text}</>;
	return (
		<>
			{text.slice(0, idx)}
			<mark className={styles.highlight}>
				{text.slice(idx, idx + q.length)}
			</mark>
			{text.slice(idx + q.length)}
		</>
	);
}

function Skeleton() {
	return (
		<div className={styles.list}>
			{Array.from({ length: 8 }).map((_, i) => (
				<div
					key={i}
					className={`${styles.trackRowLayout} ${styles.skeletonRow}`}
				>
					<span className={styles.numLayout}>{i + 1}</span>
					<div className={styles.coverPlaceholderLayout} />
					<div className={styles.info}>
						<div
							className={styles.title}
							style={{
								background: "var(--color-border-tertiary)",
								borderRadius: 4,
								width: `${120 + (i % 3) * 40}px`,
								height: 14,
							}}
						/>
						<div
							className={`${styles.artist} ${styles.skeletonArtistLine}`}
							style={{
								background: "var(--color-border-tertiary)",
								borderRadius: 4,
								width: `${60 + (i % 4) * 20}px`,
								height: 12,
							}}
						/>
					</div>
				</div>
			))}
		</div>
	);
}

export default function FckCensorTabs() {
	const [query, setQuery] = useState("");
	const [activeTab, setActiveTab] = useState<"tracks" | "albums" | "artists">(
		"tracks",
	);
	const [playlistError, setPlaylistError] = useState<string | null>(null);
	const [playlistReload, setPlaylistReload] = useState(0);
	const [playlists, setPlaylists] = useState<Playlist[]>([]);
	const { user } = useAuth();
	const userId = user?.id;

	const { legacy, albums, artists, loaded, error } = useSyncExternalStore(
		subscribeStore,
		getStoreSnapshot,
		getServerSnapshot,
	);
	const loading = !loaded && !error;

	useEffect(() => {
		ensureTracksLoaded();
	}, []);

	useEffect(() => {
		let active = true;
		setPlaylists([]);
		setPlaylistError(null);
		if (userId) {
			getPlaylists(userId).then(
				(result) => {
					if (active) setPlaylists(result);
				},
				() => {
					if (active) setPlaylistError("Failed to load playlists");
				},
			);
		}
		return () => {
			active = false;
		};
	}, [userId, playlistReload]);

	return (
		<div>
			<div className={styles.toolbar}>
				<nav className={styles.tabs} aria-label="Catalog categories">
					{(
						[
							["tracks", "Tracks", legacy.length],
							["albums", "Albums", albums.length],
							["artists", "Artists", artists.length],
						] as const
					).map(([tab, label, count]) => (
						<NavItem
							key={tab}
							active={activeTab === tab}
							count={count}
							onClick={() => setActiveTab(tab)}
						>
							{label}
						</NavItem>
					))}
				</nav>
				<SearchInput
					wrapperClassName={styles.searchWrap}
					placeholder="Search by title, artist or ID..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					onClear={() => setQuery("")}
					spellCheck={false}
				/>
			</div>
			{playlistError && (
				<div role="alert" className={styles.playlistMenuEmpty}>
					{playlistError}{" "}
					<button onClick={() => setPlaylistReload((value) => value + 1)}>
						Retry
					</button>
				</div>
			)}
			{error ? (
				<div role="alert" className={styles.empty}>
					{error}{" "}
					<button onClick={() => void retryTracksLoaded()}>Retry</button>
				</div>
			) : loading ? (
				<Skeleton />
			) : activeTab === "tracks" ? (
				<LegacyList
					key={activeTab}
					tracks={legacy}
					query={query}
					playlists={playlists}
				/>
			) : (
				<CatalogList
					key={activeTab}
					entries={activeTab === "albums" ? albums : artists}
					query={query}
					kind={activeTab}
				/>
			)}
		</div>
	);
}
