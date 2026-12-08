"use client";

import {
	CloseIcon,
	LogoIcon,
	PauseIcon,
	PlayIcon,
	VolumeHighIcon,
	VolumeLowIcon,
	VolumeMuteIcon,
} from "@/components/icons";

import Image from "next/image";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { usePlayer } from "@/lib/miniplayer/context";
import {
	useDesktopRpcEnabled,
	setDesktopRpcEnabled,
} from "@/lib/miniplayer/hooks";
import { encodeTrackKey, decodeTrackKey } from "@/lib/track/trackKey";
import LikeButton from "@/components/common/LikeButton";
import styles from "./MiniPlayer.module.scss";

export function MiniPlayerInner({ isHiddenMode }: { isHiddenMode: boolean }) {
	const player = usePlayer();
	const router = useRouter();
	const nowPlaying = player?.nowPlaying ?? null;
	const audioRef = player?.audioRef;
	const [progress, setProgress] = useState(0);
	const [duration, setDuration] = useState(0);
	const [volume, setVolume] = useState(1);
	const [muted, setMuted] = useState(false);
	const barRef = useRef<HTMLDivElement>(null);
	const rpcEnabled = useDesktopRpcEnabled();

	const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const val = parseFloat(e.target.value);
		setVolume(val);
		player?.setVolume(val);
		player?.setMuted(val === 0);
		setMuted(val === 0);
	};

	const toggleMute = () => {
		const next = !muted;
		setMuted(next);
		player?.setMuted(next);
	};

	const effectiveVolume = muted ? 0 : volume;

	useEffect(() => {
		const audio = audioRef?.current;
		if (!audio) return;
		const onTime = () => setProgress(audio.currentTime);
		const onDur = () =>
			setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
		const onEmpty = () => {
			setProgress(0);
			setDuration(0);
		};
		audio.addEventListener("emptied", onEmpty);
		audio.addEventListener("timeupdate", onTime);
		audio.addEventListener("durationchange", onDur);
		return () => {
			audio.removeEventListener("emptied", onEmpty);
			audio.removeEventListener("timeupdate", onTime);
			audio.removeEventListener("durationchange", onDur);
		};
	}, [audioRef]);

	const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
		player?.seek(Number(e.target.value));
	};

	const fmt = (s: number) => {
		if (!isFinite(s)) return "0:00";
		const m = Math.floor(s / 60);
		const sec = Math.floor(s % 60);
		return `${m}:${sec.toString().padStart(2, "0")}`;
	};

	useEffect(() => {
		const root = document.documentElement;
		if (!nowPlaying) {
			document.body.classList.remove("has-mini-player");
			root.style.setProperty("--mini-player-h", "0px");
			return;
		}

		document.body.classList.add("has-mini-player");
		const bar = barRef.current;
		const updateHeight = () => {
			if (bar) {
				root.style.setProperty(
					"--mini-player-h",
					`${Math.ceil(bar.getBoundingClientRect().height)}px`,
				);
			}
		};
		updateHeight();
		const observer = bar ? new ResizeObserver(updateHeight) : null;
		if (bar && observer) observer.observe(bar);

		return () => {
			observer?.disconnect();
			document.body.classList.remove("has-mini-player");
			root.style.setProperty("--mini-player-h", "0px");
		};
	}, [nowPlaying]);

	if (!player || !nowPlaying) return null;
	const { isPlaying, pause, resume, close } = player;

	const trackId = nowPlaying.id;

	return (
		<div ref={barRef} className={styles.bar}>
			<div className={styles.innerLayout}>
				<div className={styles.trackControlsLayout}>
					<div className={styles.leftLayout}>
						<button
							type="button"
							className={styles.leftClickableLayout}
							disabled={isHiddenMode}
							onClick={() => {
								if (trackId?.endsWith("-e")) {
									router.push(`/track?key=${trackId}`);
								} else if (nowPlaying.directUrl) {
									const key = encodeTrackKey({
										url: nowPlaying.directUrl,
										title: nowPlaying.title,
										artist: nowPlaying.artist,
										cover: nowPlaying.cover,
									});
									router.push(`/track?key=${key}`);
								} else if (trackId?.endsWith("-e")) {
									router.push(`/track?key=${trackId}`);
								} else if (
									trackId &&
									!trackId.startsWith("http") &&
									decodeTrackKey(trackId)?.url
								) {
									router.push(`/track?key=${trackId}`);
								} else if (trackId) {
									router.push(`/track?id=${trackId}`);
								}
							}}
						>
							{nowPlaying.cover ? (
								<Image
									src={nowPlaying.cover}
									alt=""
									width={30}
									height={30}
									className={styles.coverLayout}
								/>
							) : (
								<div className={styles.coverPlaceholderLayout} />
							)}
							<div className={styles.infoLayout}>
								<span className={styles.title}>{nowPlaying.title}</span>
								<span className={styles.artist}>{nowPlaying.artist}</span>
							</div>
						</button>
						{trackId && (
							<LikeButton
								compact
								className={styles.likeBtnLayout}
								target={{
									type: "track",
									trackId,
									meta: {
										title: nowPlaying.title,
										artist: nowPlaying.artist,
										cover: nowPlaying.cover,
										mp3_url: nowPlaying.id?.endsWith("-e")
											? undefined
											: (nowPlaying.directUrl ?? nowPlaying.url),
									},
								}}
							/>
						)}
					</div>
				</div>
				<div className={styles.timelineLayout}>
					<span className={styles.timeSingle}>{fmt(progress)}</span>
					<input
						type="range"
						className={styles.progressRangeLayout}
						min={0}
						max={duration || 0}
						step={0.1}
						value={Math.min(progress, duration || 0)}
						onChange={handleSeek}
						aria-label="Playback position"
						aria-valuetext={`${fmt(progress)} of ${fmt(duration)}`}
						style={
							{
								"--progress": `${duration ? (progress / duration) * 100 : 0}%`,
							} as React.CSSProperties
						}
					/>
					<span className={styles.timeSingle}>{fmt(duration)}</span>
				</div>

				<div className={styles.rightControlsLayout}>
					<button
						className={styles.btnLayout}
						onClick={isPlaying ? pause : resume}
						aria-label={isPlaying ? "Pause" : "Play"}
					>
						{isPlaying ? (
							<PauseIcon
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
						) : (
							<PlayIcon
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
						)}
					</button>

					<div className={styles.volumeWrapLayout}>
						<button
							className={styles.btnLayout}
							onClick={toggleMute}
							aria-label={muted ? "Unmute" : "Mute"}
						>
							{effectiveVolume === 0 ? (
								<VolumeMuteIcon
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
							) : effectiveVolume < 0.5 ? (
								<VolumeLowIcon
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
							) : (
								<VolumeHighIcon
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
							)}
						</button>
						<div className={styles.volumeSliderWrapLayout}>
							<input
								type="range"
								min="0"
								max="1"
								step="0.02"
								value={muted ? 0 : volume}
								onChange={handleVolumeChange}
								className={styles.volumeSliderLayout}
								aria-label="Volume"
								style={
									{
										"--vol": `${effectiveVolume * 100}%`,
									} as React.CSSProperties
								}
							/>
						</div>
					</div>

					<button
						className={`${styles.btnLayout} ${styles.elementStyle}`}
						onClick={() => setDesktopRpcEnabled(!rpcEnabled)}
						aria-label={
							rpcEnabled
								? "Disable desktop Discord status"
								: "Enable desktop Discord status"
						}
						title={
							rpcEnabled
								? "Desktop Discord status: on"
								: "Desktop Discord status: off (opens the Next Music app)"
						}
						style={{ opacity: rpcEnabled ? 1 : 0.4 }}
					>
						<LogoIcon size={18} />
					</button>

					<button
						className={styles.btnLayout}
						onClick={close}
						aria-label="Close player"
					>
						<CloseIcon
							xmlns="http://www.w3.org/2000/svg"
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</button>
				</div>
			</div>
		</div>
	);
}
