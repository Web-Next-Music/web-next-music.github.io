"use client";

import styles from "./Hero.module.scss";

import { useEffect, useState } from "react";
import Image from "next/image";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import { ChevronRightIcon } from "@/components/icons";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import QuoteBlock from "@/components/ui/QuoteBlock";
import FeatureVideoPlayer from "./FeatureVideoPlayer";
import DownloadButtons from "./DownloadButtons";

interface Feature {
	title: string;
	content: string;
	videos: string[];
}

const FEATURE_CONTENT_PATTERN =
	/(<div data-feature-video="\d+"><\/div>|<blockquote(?:\s[^>]*)?>[\s\S]*?<\/blockquote>)/;
const FEATURE_QUOTE_PATTERN =
	/^<blockquote(?:\s[^>]*)?>([\s\S]*)<\/blockquote>$/;

export default function Hero() {
	const [features, setFeatures] = useState<Feature[]>([]);
	const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);

	useEffect(() => {
		const controller = new AbortController();

		fetch("/features.md", { signal: controller.signal })
			.then((response) => {
				if (!response.ok) throw new Error("Failed to load features");
				return response.text();
			})
			.then((markdown) => {
				const html = DOMPurify.sanitize(marked.parse(markdown) as string, {
					ALLOWED_TAGS: [
						"a",
						"blockquote",
						"br",
						"code",
						"del",
						"details",
						"div",
						"em",
						"h1",
						"h2",
						"h3",
						"h4",
						"h5",
						"h6",
						"hr",
						"img",
						"li",
						"ol",
						"p",
						"pre",
						"strong",
						"summary",
						"ul",
					],
					ALLOWED_ATTR: ["alt", "href", "src", "title"],
					ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
				});
				const document = new DOMParser().parseFromString(html, "text/html");
				const parsedFeatures = Array.from(
					document.querySelectorAll("details"),
				).map((details) => {
					const summary = details.querySelector("summary");
					const content = details.cloneNode(true) as HTMLElement;
					const videos: string[] = [];
					content.querySelector("summary")?.remove();
					content
						.querySelectorAll<HTMLAnchorElement>("a[href]")
						.forEach((link) => {
							const href = link.href;
							if (
								!href.startsWith("https://github.com/user-attachments/") ||
								link.textContent?.trim() !== href
							)
								return;

							const marker = document.createElement("div");
							marker.dataset.featureVideo = String(videos.length);
							videos.push(href);
							const parent = link.parentElement;
							if (
								parent?.tagName === "P" &&
								parent.textContent?.trim() === href
							) {
								parent.replaceWith(marker);
							} else {
								link.replaceWith(marker);
							}
						});

					return {
						title: summary?.textContent?.trim() ?? "Feature",
						content: content.innerHTML,
						videos,
					};
				});
				setFeatures(parsedFeatures);
			})
			.catch((error: unknown) => {
				if (error instanceof DOMException && error.name === "AbortError")
					return;
				setFeatures([]);
			});

		return () => controller.abort();
	}, []);

	return (
		<section className={styles.hero}>
			<div className={styles.heroTop}>
				<div className={styles.heroLeft}>
					<h1 className={styles.title}>Next Music</h1>
					<p className={styles.desc}>
						Web client for Yandex Music with support for themes, addons, Discord
						Rich Presence (RPC) and OBS widget
					</p>
					<DownloadButtons />
				</div>
				<div className={styles.heroRight}>
					<div className={styles.previewWrapper}>
						<Image
							src="/preview.webp"
							alt="Next Music Client preview"
							width={1486}
							height={921}
							className={styles.previewImg}
						/>
					</div>
				</div>
			</div>
			{features.length > 0 && (
				<div className={styles.featuresSection}>
					<h2 className={styles.featuresTitle}>Feature&apos;s</h2>
					<div className={styles.featuresContent}>
						{features.map((feature) => (
							<Button
								key={feature.title}
								variant="secondary"
								className={styles.featureCard}
								onClick={() => setSelectedFeature(feature)}
							>
								<span className={styles.featureLabel}>{feature.title}</span>
								<ChevronRightIcon
									className={styles.featureArrow}
									aria-hidden="true"
								/>
							</Button>
						))}
					</div>
				</div>
			)}
			<Modal
				open={selectedFeature !== null}
				onClose={() => setSelectedFeature(null)}
				title={selectedFeature?.title}
				size="lg"
				bodyClassName={styles.featureModalContent}
			>
				{selectedFeature &&
					selectedFeature.content
						.split(FEATURE_CONTENT_PATTERN)
						.map((part, index) => {
							const videoIndex = part.match(
								/^<div data-feature-video="(\d+)"><\/div>$/,
							)?.[1];
							if (videoIndex !== undefined) {
								return (
									<FeatureVideoPlayer
										key={`${selectedFeature.title}-video-${videoIndex}`}
										src={selectedFeature.videos[Number(videoIndex)]}
									/>
								);
							}
							const quoteContent = part.match(FEATURE_QUOTE_PATTERN)?.[1];
							if (quoteContent !== undefined) {
								return (
									<QuoteBlock
										key={`${selectedFeature.title}-quote-${index}`}
										dangerouslySetInnerHTML={{ __html: quoteContent }}
									/>
								);
							}
							if (!part.trim()) return null;
							return (
								<div
									key={`${selectedFeature.title}-content-${index}`}
									onErrorCapture={(event) => {
										const image = event.target;
										if (!(image instanceof HTMLImageElement)) return;
										const message = document.createElement("p");
										message.textContent = "Image unavailable";
										image.replaceWith(message);
									}}
									dangerouslySetInnerHTML={{ __html: part }}
								/>
							);
						})}
			</Modal>
		</section>
	);
}
