"use client";

import Image from "next/image";

import { useEffect, useState, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import LikeButton from "@/components/common/LikeButton";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { usePlayer } from "@/lib/miniplayer";
import {
	ensureTracksLoaded,
	subscribeStore,
	getStoreSnapshot,
	findTrackById,
} from "@/lib/track/trackStore";
import {
	decodeTrackKey,
	encodeTrackKey,
	stableTrackKey,
} from "@/lib/track/trackKey";
import { fetchLyrics, type LrcResult } from "@/lib/track/lyrics";
import {
	ArrowLeft as ArrowLeftIcon,
	Music as MusicNoteIcon,
	Pause as PauseIcon,
	Play as PlayIcon,
	Info as InfoCircleIcon,
	Download as DownloadTrackIcon,
	Clipboard as ClipboardIcon,
	ExternalLink as ExternalLinkIcon,
	Clock as ClockIcon,
} from "@/components/icons";
import styles from "./TrackPageClient.module.scss";

function downloadDirect(audioUrl: string) {
	window.open(audioUrl, "_blank");
}

function isSafeProxyUrl(value: string): boolean {
	try {
		const url = new URL(value);
		const host = url.hostname.toLowerCase();
		return (
			url.protocol === "https:" &&
			!url.username &&
			!url.password &&
			!host.endsWith(".localhost") &&
			host !== "localhost" &&
			host !== "::1" &&
			!/^127\./.test(host) &&
			!/^10\./.test(host) &&
			!/^192\.168\./.test(host) &&
			!/^172\.(1[6-9]|2\d|3[01])\./.test(host)
		);
	} catch {
		return false;
	}
}

async function handleDownload(
	audioUrl: string,
	artist: string,
	title: string,
	cover?: string,
) {
	if (!isSafeProxyUrl(audioUrl)) throw new Error("Unsupported audio URL");
	const audioRes = await fetch(
		`https://proxy.nm.diram1x.ru/?url=${encodeURIComponent(audioUrl)}`,
	);
	if (!audioRes.ok) throw new Error(`Audio HTTP ${audioRes.status}`);
	const arrayBuffer = await audioRes.arrayBuffer();
	const { ID3Writer } = await import("browser-id3-writer");

	const writer = new ID3Writer(arrayBuffer);

	if (cover) {
		const coverRes = await fetch(cover);
		if (!coverRes.ok) throw new Error(`Cover HTTP ${coverRes.status}`);
		const coverBuffer = await coverRes.arrayBuffer();

		writer.setFrame("APIC", {
			type: 3,
			data: coverBuffer,
			description: "Cover",
		});
	}

	writer.setFrame("TIT2", title);
	writer.setFrame("TPE1", [artist]);

	writer.addTag();

	const blob = writer.getBlob();

	const objectUrl = URL.createObjectURL(blob);

	const a = document.createElement("a");
	a.href = objectUrl;
	a.download = `${artist} - ${title}.mp3`;
	a.click();

	URL.revokeObjectURL(objectUrl);
}

function TrackPageContent({
	isHiddenMode,
	idOverride,
}: {
	isHiddenMode: boolean;
	idOverride?: string;
}) {
	const searchParams = useSearchParams();
	const pathname = usePathname();

	const resolvedId =
		idOverride ??
		searchParams.get("id") ??
		pathname?.match(/^\/track\/([^/]+)\/?$/)?.[1] ??
		"";
	const id = resolvedId;
	const rawKey = searchParams.get("key") ?? "";
	const isExclusive = rawKey.endsWith("-e");
	const keyParam = isExclusive ? rawKey.slice(0, -2) : rawKey;
	const keyData = keyParam ? decodeTrackKey(keyParam) : null;

	const directUrl = keyData?.url ?? searchParams.get("url") ?? "";
	const paramCover = keyData?.cover ?? searchParams.get("cover") ?? undefined;
	const paramArtist =
		keyData?.artist ?? searchParams.get("artist") ?? "Unknown Artist";
	const paramTitle =
		keyData?.title ?? searchParams.get("title") ?? "Unknown Title";
	const paramToken = keyData?.token ?? searchParams.get("token") ?? "";

	const router = useRouter();

	useEffect(() => {
		if (!id || idOverride || rawKey || directUrl) return;
		if (pathname !== "/track") return;
		router.replace(`/track/${id}`);
	}, [directUrl, id, idOverride, pathname, rawKey, router]);

	const [storeReady, setStoreReady] = useState(() => getStoreSnapshot().loaded);
	const track = storeReady && id ? findTrackById(id) : null;

	const urlTrack =
		directUrl && !id
			? {
					id: "",
					url: directUrl,
					title: paramTitle ?? "Unknown",
					artist: paramArtist ?? "",
					cover: paramCover ?? undefined,
					yandexUrl: "",
				}
			: null;

	const displayTrack = track ?? urlTrack;
	const notFound = storeReady && !displayTrack;

	const [lyrics, setLyrics] = useState<LrcResult | null>(null);
	const [lyricsLoading, setLyricsLoading] = useState(false);
	const [showLyrics, setShowLyrics] = useState(true);

	const player = usePlayer();
	const [activeLine, setActiveLine] = useState(-1);

	const [exclusiveBlobUrl, setExclusiveBlobUrl] = useState<string | null>(null);
	const [exclusiveLoading, setExclusiveLoading] = useState(false);
	const blobUrlRef = useRef<string | null>(null);
	const requestRef = useRef<{
		source: string;
		controller: AbortController;
		promise: Promise<string>;
	} | null>(null);
	const sourceRef = useRef(directUrl);
	sourceRef.current = directUrl;
	const playerRef = useRef(player);
	playerRef.current = player;
	const seekCleanup = useRef<(() => void) | null>(null);
	const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

	const [showDownloadError, setShowDownloadError] = useState(false);
	const [isDownloading, setIsDownloading] = useState(false);
	const [copyKeyFeedback, setCopyKeyFeedback] = useState<"idle" | "copied">(
		"idle",
	);

	const lyricsContainerRef = useRef<HTMLDivElement>(null);
	const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
	const userScrolling = useRef(false);
	const scrollTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		if (getStoreSnapshot().loaded) {
			setStoreReady(true);
			return;
		}
		const unsub = subscribeStore(() => {
			if (getStoreSnapshot().loaded) {
				setStoreReady(true);
				unsub();
			}
		});
		ensureTracksLoaded();
		return unsub;
	}, []);

	const getExclusivePlaybackUrl = useCallback(() => {
		if (!isExclusive) return Promise.resolve(directUrl);
		if (requestRef.current?.source === directUrl) {
			if (
				!blobUrlRef.current ||
				playerRef.current?.nowPlaying?.url === blobUrlRef.current
			)
				return requestRef.current.promise;
			URL.revokeObjectURL(blobUrlRef.current);
			blobUrlRef.current = null;
			requestRef.current = null;
		}
		const controller = new AbortController();
		setExclusiveLoading(true);
		const promise = (async () => {
			try {
				if (!isSafeProxyUrl(directUrl))
					throw new Error("Unsupported audio URL");
				const res = await fetch(
					`https://proxy.nm.diram1x.ru/?url=${encodeURIComponent(directUrl)}`,
					{ signal: controller.signal },
				);
				if (!res.ok) throw new Error(`Audio HTTP ${res.status}`);
				const blob = await res.blob();
				if (controller.signal.aborted || sourceRef.current !== directUrl)
					throw new DOMException("Aborted", "AbortError");
				const url = URL.createObjectURL(blob);
				blobUrlRef.current = url;
				setExclusiveBlobUrl(url);
				return url;
			} catch (error) {
				if (requestRef.current?.controller === controller)
					requestRef.current = null;
				throw error;
			} finally {
				if (!controller.signal.aborted && sourceRef.current === directUrl)
					setExclusiveLoading(false);
			}
		})();
		requestRef.current = { source: directUrl, controller, promise };
		return promise;
	}, [directUrl, isExclusive]);
	useEffect(() => {
		setExclusiveBlobUrl(null);
		setExclusiveLoading(false);
		return () => {
			requestRef.current?.controller.abort();
			requestRef.current = null;
			const url = blobUrlRef.current;
			if (url && playerRef.current?.nowPlaying?.url !== url)
				URL.revokeObjectURL(url);
			blobUrlRef.current = null;
			seekCleanup.current?.();
			if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
			if (copyTimeout.current) clearTimeout(copyTimeout.current);
		};
	}, [directUrl, isExclusive, id]);

	useEffect(() => {
		const controller = new AbortController();
		if (!displayTrack?.title) {
			setLyrics(null);
			setLyricsLoading(false);
			return;
		}
		setLyrics(null);
		setLyricsLoading(true);
		setShowLyrics(true);
		setActiveLine(-1);
		if (lyricsContainerRef.current) {
			lyricsContainerRef.current.scrollTop = 0;
		}
		fetchLyrics(
			displayTrack.title,
			displayTrack.artist,
			controller.signal,
		).then((res) => {
			if (controller.signal.aborted) return;
			setLyrics(res);
			setLyricsLoading(false);
			if (!res.found) setShowLyrics(false);
		});
		return () => controller.abort();
	}, [displayTrack?.title, displayTrack?.artist, directUrl, id]);

	const isThisLoaded = id
		? player?.nowPlaying?.id === id
		: isExclusive
			? player?.nowPlaying?.id === rawKey ||
				player?.nowPlaying?.url === exclusiveBlobUrl
			: player?.nowPlaying?.url === directUrl;

	useEffect(() => {
		if (!lyrics?.synced) return;
		if (!isThisLoaded) {
			setActiveLine(-1);
			return;
		}

		const lines = lyrics.synced;
		let rafId = 0;
		let lastIdx = -1;

		const tick = () => {
			const audio = player?.audioRef.current;
			const t = audio?.currentTime ?? 0;

			let idx = -1;
			for (let i = 0; i < lines.length; i++) {
				if (lines[i].time <= t) idx = i;
			}

			if (idx !== lastIdx) {
				lastIdx = idx;
				setActiveLine(idx);
			}

			if (player?.isPlaying) rafId = requestAnimationFrame(tick);
		};

		tick();
		const audio = player?.audioRef.current;
		const onSeek = () => {
			cancelAnimationFrame(rafId);
			tick();
		};
		audio?.addEventListener("seeked", onSeek);
		return () => {
			cancelAnimationFrame(rafId);
			audio?.removeEventListener("seeked", onSeek);
		};
	}, [lyrics?.synced, isThisLoaded, player?.audioRef, player?.isPlaying]);

	useEffect(() => {
		if (!isThisLoaded) {
			setActiveLine(-1);
		}
	}, [isThisLoaded]);

	useEffect(() => {
		if (activeLine < 0 || userScrolling.current) return;
		const container = lyricsContainerRef.current;
		const el = lineRefs.current[activeLine];
		if (!container || !el) return;

		const containerRect = container.getBoundingClientRect();
		const elRect = el.getBoundingClientRect();
		const elOffsetInContainer =
			elRect.top - containerRect.top + container.scrollTop;

		if (activeLine === 0) {
			container.scrollTo({ top: 0, behavior: "smooth" });
		} else {
			const targetScrollTop =
				elOffsetInContainer - container.clientHeight / 2 + el.clientHeight / 2;
			container.scrollTo({ top: targetScrollTop, behavior: "smooth" });
		}
	}, [activeLine]);

	const handleLyricsScroll = useCallback(() => {
		userScrolling.current = true;
		if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
		scrollTimeout.current = setTimeout(() => {
			userScrolling.current = false;
		}, 3000);
	}, []);

	const handlePlay = useCallback(
		async (seekTime?: number) => {
			if (!displayTrack || !player) return;
			let playbackUrl = displayTrack.url;
			if (isExclusive) {
				try {
					playbackUrl = await getExclusivePlaybackUrl();
				} catch (error) {
					console.error("Failed to prepare playback:", error);
					return;
				}
			}

			if (directUrl && sourceRef.current !== directUrl) return;
			seekCleanup.current?.();
			if (seekTime !== undefined) {
				const audio = player.audioRef.current;
				if (audio) {
					const cleanup = () => {
						audio.removeEventListener("loadedmetadata", ready);
						audio.removeEventListener("error", cleanup);
						audio.removeEventListener("emptied", onEmpty);
					};
					const ready = () => {
						if (
							audio.getAttribute("src") !== playbackUrl ||
							audio.readyState < 1
						)
							return;
						player.seek(seekTime);
						cleanup();
					};
					const onEmpty = () => {
						if (audio.getAttribute("src") !== playbackUrl) cleanup();
					};
					seekCleanup.current = cleanup;
					audio.addEventListener("loadedmetadata", ready);
					audio.addEventListener("error", cleanup);
					audio.addEventListener("emptied", onEmpty);
					ready();
				}
			}
			player.play({
				id: isExclusive
					? rawKey
					: displayTrack.id ||
						stableTrackKey(
							displayTrack.url,
							displayTrack.title,
							displayTrack.artist,
							displayTrack.cover,
						),
				url: playbackUrl,
				directUrl: directUrl ? displayTrack.url : undefined,
				title: displayTrack.title,
				artist: displayTrack.artist,
				cover: displayTrack.cover,
				yandexUrl: displayTrack.yandexUrl,
			});
		},
		[
			displayTrack,
			player,
			getExclusivePlaybackUrl,
			isExclusive,
			rawKey,
			directUrl,
		],
	);

	const handleCopyKey = useCallback(async () => {
		if (!displayTrack) return;
		const key = encodeTrackKey({
			url: displayTrack.url,
			title: displayTrack.title,
			artist: displayTrack.artist,
			cover: displayTrack.cover,
			token: paramToken || undefined,
		});
		const copiedKey = isExclusive ? `${key}-e` : key;
		try {
			await navigator.clipboard.writeText(copiedKey);
			setCopyKeyFeedback("copied");
			if (copyTimeout.current) clearTimeout(copyTimeout.current);
			copyTimeout.current = setTimeout(() => setCopyKeyFeedback("idle"), 2000);
		} catch (error) {
			console.error("Failed to copy key:", error);
		}
	}, [displayTrack, isExclusive, paramToken]);

	const isThisPlaying = isThisLoaded && player?.isPlaying;

	if (!storeReady) {
		return (
			<div className={styles.loadingState}>
				<div className={styles.loadingDots}>
					<span />
					<span />
					<span />
				</div>
			</div>
		);
	}

	if (notFound) {
		return (
			<div className={styles.loadingState}>
				<div className={styles.errorIcon}>
					<InfoCircleIcon width={48} height={48} />
				</div>
				<h2 className={styles.errorTitle}>Track not found</h2>

				<p className={styles.loadingText}>
					{id ? `Track with ID ${id} was not found` : "Track not found"}
				</p>
				<button className={styles.backButton} onClick={() => router.back()}>
					Back
				</button>
			</div>
		);
	}

	if (!displayTrack) {
		return (
			<div className={styles.loadingState}>
				<div className={styles.loadingDots}>
					<span />
					<span />
					<span />
				</div>
			</div>
		);
	}

	const hasLyrics = lyrics?.found;
	const isSynced = !!lyrics?.synced;
	const directTrackId = isExclusive
		? rawKey
		: stableTrackKey(directUrl, paramTitle, paramArtist, paramCover);

	return (
		<div className={styles.page}>
			<div
				className={`${styles.trackLayout} ${!showLyrics ? styles.centeredLayout : ""}`}
			>
				<button
					className={styles.backIconButton}
					onClick={() => router.back()}
					style={{
						display: isHiddenMode ? "none" : "auto",
					}}
				>
					<ArrowLeftIcon />
				</button>
				<div
					className={`${styles.trackGrid} ${!showLyrics ? styles.singleColumnGrid : ""}`}
				>
					<Card className={styles.trackCard} padding="lg" radius="sm">
						<div className={styles.cover}>
							{displayTrack?.cover ? (
								<Image
									src={displayTrack?.cover}
									alt={displayTrack?.title}
									fill
									sizes="(max-width: 720px) 90px, 300px"
									className={styles.coverImage}
								/>
							) : (
								<div className={styles.coverPlaceholder}>
									<MusicNoteIcon width={48} height={48} />
								</div>
							)}

							<button
								className={styles.coverPlayButton}
								onClick={
									isThisPlaying
										? player?.pause
										: isThisLoaded
											? player?.resume
											: () => void handlePlay()
								}
								disabled={exclusiveLoading}
								aria-label={isThisPlaying ? "Pause" : "Play"}
							>
								{exclusiveLoading ? (
									<div className={styles.playLoadingDots}>
										<span />
										<span />

										<span />
									</div>
								) : isThisPlaying ? (
									<PauseIcon width={28} height={28} />
								) : (
									<PlayIcon width={28} height={28} />
								)}
							</button>

							{isThisPlaying && (
								<div className={styles.playingBars}>
									<span />
									<span />

									<span />
								</div>
							)}
						</div>

						<div className={styles.trackInfo}>
							<div className={styles.titleRow}>
								<div>
									<div className={styles.titleRow}>
										<h1 className={styles.title}>{displayTrack?.title}</h1>
									</div>
									<p className={styles.artist}>
										{displayTrack?.artist || "Unknown artist"}
									</p>
								</div>
								{(displayTrack?.id || directUrl) && (
									<LikeButton
										compact
										className={styles.likeButton}
										target={{
											type: "track",

											trackId: displayTrack?.id || directTrackId,
											meta:
												!displayTrack?.id && directUrl
													? {
															title: displayTrack?.title,
															artist: displayTrack?.artist,
															cover: displayTrack?.cover,
															mp3_url: isExclusive ? undefined : directUrl,
														}
													: undefined,
										}}
									/>
								)}
							</div>
							{displayTrack?.id && (
								<p className={styles.trackId}>ID: {displayTrack?.id}</p>
							)}
						</div>

						<div className={styles.trackActions}>
							{directUrl && !id && !isExclusive && (
								<Button
									onClick={async () => {
										setIsDownloading(true);
										try {
											await handleDownload(
												directUrl,
												paramArtist,
												paramTitle,
												paramCover,
											);
										} catch {
											setShowDownloadError(true);
										} finally {
											setIsDownloading(false);
										}
									}}
									disabled={isDownloading}
									fullWidth
								>
									<DownloadTrackIcon size={15} />

									{isDownloading ? "Downloading..." : "Download"}
								</Button>
							)}

							{directUrl && !id && (
								<Button onClick={handleCopyKey} fullWidth>
									<ClipboardIcon size={15} />

									{copyKeyFeedback === "copied" ? "Copied!" : "Copy key"}
								</Button>
							)}

							{displayTrack?.yandexUrl && (
								<ButtonLink
									href={displayTrack?.yandexUrl}
									target="_blank"
									rel="noopener noreferrer"
									fullWidth
								>
									<ExternalLinkIcon size={14} />
									Yandex Music
								</ButtonLink>
							)}

							{lyricsLoading}

							{lyrics !== null && !hasLyrics && !lyricsLoading}
						</div>
					</Card>

					{showLyrics && (
						<Card className={styles.lyricsPanel} padding="none" radius="sm">
							<div className={styles.lyricsHeader}>
								<span className={styles.lyricsStatus}>
									{lyricsLoading ? (
										<>
											<span className={styles.playLoadingDots}>
												<span />
												<span />

												<span />
											</span>
											Searching…
										</>
									) : isSynced ? (
										<>
											<ClockIcon size={11} color="var(--accent)" />
											Synchronized
										</>
									) : hasLyrics ? (
										"Plain lyrics"
									) : (
										"No lyrics found"
									)}
								</span>
								{hasLyrics && !lyricsLoading && (
									<a
										href="https://lrclib.net/"
										target="_blank"
										rel="noopener noreferrer"
										className={styles.lyricsSource}
									>
										via lrclib.net
									</a>
								)}
							</div>

							{lyricsLoading && (
								<div className={styles.lyricsSkeleton}>
									{[80, 55, 90, 45, 70, 60, 85, 50, 75, 40].map((w, i) => (
										<div
											key={i}
											className={styles.lyricsSkeletonLine}
											style={{
												width: `${w}%`,

												animationDelay: `${i * 0.05}s`,
											}}
										/>
									))}
								</div>
							)}

							{!lyricsLoading && isSynced && (
								<div
									className={styles.syncedLyrics}
									ref={lyricsContainerRef}
									onScroll={handleLyricsScroll}
								>
									{lyrics!.synced!.map((line, i) => (
										<div
											key={i}
											ref={(el) => {
												lineRefs.current[i] = el;
											}}
											className={[
												styles.lyricLine,
												i === activeLine ? styles.activeLyricLine : "",
												i < activeLine ? styles.pastLyricLine : "",
											].join(" ")}
											onClick={() => {
												const audio = player?.audioRef.current;
												if (!isThisLoaded) {
													void handlePlay(line.time);
													return;
												}
												if (!audio) return;
												audio.currentTime = line.time;
												if (!player?.isPlaying) player?.resume();
											}}
										>
											<span className={styles.lyricText}>{line.text}</span>
										</div>
									))}
									<div className={styles.lyricsSpacer} />
								</div>
							)}

							{!lyricsLoading && !isSynced && hasLyrics && (
								<div className={styles.plainLyrics}>
									{lyrics!.plain!.split("\n").map((line, i) => (
										<p
											key={i}
											className={styles.plainLyricLine}
											style={{
												animationDelay: `${Math.min(i * 0.02, 0.5)}s`,
											}}
										>
											{line || <br />}
										</p>
									))}
								</div>
							)}

							{!lyricsLoading && lyrics !== null && !hasLyrics && (
								<div className={styles.emptyLyrics}>
									<p>No lyrics found for this track.</p>
								</div>
							)}
						</Card>
					)}
				</div>
			</div>
			<Modal
				open={showDownloadError}
				onClose={() => setShowDownloadError(false)}
				size="sm"
				title="Download Error"
				footer={
					<>
						<Button
							variant="secondary"
							size="sm"
							onClick={() => setShowDownloadError(false)}
						>
							Cancel
						</Button>
						<Button
							size="sm"
							disabled={isDownloading}
							onClick={() => {
								downloadDirect(directUrl);
								setShowDownloadError(false);
							}}
						>
							Download without metadata
						</Button>
					</>
				}
			>
				Failed to download track with metadata. Would you like to download the
				track directly without metadata instead?
			</Modal>
		</div>
	);
}

export default function TrackPage({
	idOverride,
}: { idOverride?: string } = {}) {
	const searchParams = useSearchParams();

	const keyToken = (() => {
		const k = searchParams.get("key");
		if (!k) return "";
		const keyParam = k.endsWith("-e") ? k.slice(0, -2) : k;
		return decodeTrackKey(keyParam)?.token ?? "";
	})();
	const paramToken = keyToken || searchParams.get("token") || "";
	const isHiddenMode = paramToken === process.env.NEXT_PUBLIC_HIDDEN_MODE_TOKEN;

	return (
		<>
			<Header isHiddenMode={isHiddenMode} />
			<main>
				<Suspense fallback={<div>Loading...</div>}>
					<TrackPageContent
						isHiddenMode={isHiddenMode}
						idOverride={idOverride}
					/>
				</Suspense>
			</main>
			<Footer isHiddenMode={isHiddenMode} />
		</>
	);
}
