"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { GitHubIcon, ScriptIcon } from "@/components/icons";
import ButtonLink from "@/components/ui/ButtonLink";
import Card from "@/components/ui/Card";
import styles from "@/app/fckcensor-next/page.module.scss";

const FCKCENSOR_REPO = "Web-Next-Music/FckCensor-Next";
const RELEASES_URL = `https://github.com/${FCKCENSOR_REPO}/releases/latest`;

interface ReleaseAsset {
	name?: string;
	browser_download_url?: string;
}

interface Release {
	tag_name?: string;
	assets?: ReleaseAsset[];
}

async function fetchReleaseInfo(): Promise<{
	url: string;
	tag: string | null;
}> {
	try {
		const res = await fetch(
			`https://api.github.com/repos/${FCKCENSOR_REPO}/releases?per_page=1`,
		);
		if (res.ok) {
			const releases: unknown = await res.json();
			const release = Array.isArray(releases) ? (releases[0] as Release) : null;
			const asset = release?.assets?.find((asset) =>
				asset.name?.endsWith(".user.js"),
			);
			return {
				url: asset?.browser_download_url ?? RELEASES_URL,
				tag: release?.tag_name ?? null,
			};
		}
	} catch {}

	return { url: RELEASES_URL, tag: null };
}

export default function FckCensorHero() {
	const [userJsUrl, setUserJsUrl] = useState<string | null>(null);
	const [tag, setTag] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		fetchReleaseInfo()
			.then(({ url, tag }) => {
				setUserJsUrl(url);
				setTag(tag);
			})
			.finally(() => setLoading(false));
	}, []);

	return (
		<Card className={styles.fckCensorHero} padding="none" radius="sm">
			<Image
				className={styles.fckCensorIcon}
				src="https://raw.githubusercontent.com/Web-Next-Music/FckCensor-Next/refs/heads/main/src/icon.webp"
				width={48}
				height={48}
				alt="addon icon"
			/>
			<div className={styles.fckCensorInfo}>
				<h1 className={styles.fckCensorTitle}>FckCensor Next</h1>
				<p className={styles.fckCensorDesc}>
					This add-on allows bypassing censorship by replacing the MP3 file of
					the currently playing track
				</p>
			</div>
			<div className={styles.fckCensorActions}>
				<ButtonLink
					href="https://github.com/Web-Next-Music/FckCensor-Next/"
					target="_blank"
					rel="noopener noreferrer"
					className={styles.fckCensorBtn}
				>
					<GitHubIcon />
					GitHub
				</ButtonLink>
				<ButtonLink
					href={userJsUrl ?? RELEASES_URL}
					target="_blank"
					rel="noopener noreferrer"
					className={`${styles.fckCensorBtn} ${loading ? styles.fckCensorBtnLoading : ""}`}
					aria-disabled={loading}
				>
					<ScriptIcon width={17} height={15} />
					Install
				</ButtonLink>
			</div>
			{tag && <span className={styles.fckCensorVersion}>latest: {tag}</span>}
			<span className={styles.webBadge}>Now available for web</span>
		</Card>
	);
}
