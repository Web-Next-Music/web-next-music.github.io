"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

import { useEffect, useState } from "react";
import Image from "next/image";
import ButtonLink from "@/components/ui/ButtonLink";
import type { Stargazer } from "@/types/github";
import { fetchStargazers } from "@/lib/github";
import styles from "./StarsSection.module.scss";

const PAGE_SIZE = 12;
const MAX_VISIBLE_PAGES = 7;

type PaginationItem = number | "start-ellipsis" | "end-ellipsis";

function getPaginationItems(
	totalPages: number,
	currentPage: number,
): PaginationItem[] {
	if (totalPages <= MAX_VISIBLE_PAGES) {
		return Array.from({ length: totalPages }, (_, index) => index + 1);
	}

	if (currentPage <= 4) {
		return [1, 2, 3, 4, 5, "end-ellipsis", totalPages];
	}

	if (currentPage >= totalPages - 3) {
		return [
			1,
			"start-ellipsis",
			totalPages - 4,
			totalPages - 3,
			totalPages - 2,
			totalPages - 1,
			totalPages,
		];
	}

	return [
		1,
		"start-ellipsis",
		currentPage - 1,
		currentPage,
		currentPage + 1,
		"end-ellipsis",
		totalPages,
	];
}

export default function StarsSection() {
	const [stargazers, setStargazers] = useState<Stargazer[]>([]);
	const [loading, setLoading] = useState(true);
	const [failed, setFailed] = useState(false);
	const [page, setPage] = useState(1);

	useEffect(() => {
		fetchStargazers()
			.then(setStargazers)
			.catch(() => setFailed(true))
			.finally(() => setLoading(false));
	}, []);

	const totalPages = Math.ceil(stargazers.length / PAGE_SIZE);
	const pageItems = stargazers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

	return (
		<section className={styles.sectionLayout}>
			<div className={styles.sectionWrap}>
				<div className={styles.sectionTitle}>Stargazers</div>
				<p className={styles.sectionSub}>
					{loading
						? "Loading stargazers…"
						: stargazers.length > 0
							? `${stargazers.length} people gave this project a star on GitHub - thank you!`
							: "Everyone who gave the project a star on GitHub - thank you!"}
				</p>
				<div className={styles.gridLayout}>
					{loading && <p className={styles.empty}>Loading…</p>}

					{!loading && failed && (
						<p className={styles.empty}>
							Unable to load stargazers. Please try again later.
						</p>
					)}

					{!loading && !failed && stargazers.length === 0 && (
						<p className={styles.empty}>No stars yet</p>
					)}

					{!loading &&
						pageItems.map((user) => {
							return (
								<ButtonLink
									key={user.login}
									href={user.html_url}
									target="_blank"
									rel="noopener noreferrer"
									className={styles.cardLayout}
								>
									<Image
										src={user.avatar_url}
										alt={user.login}
										width={44}
										height={44}
										className={styles.avatarImg}
										loading="lazy"
									/>
									<div className={styles.name}>{user.login}</div>
								</ButtonLink>
							);
						})}
				</div>

				{!loading && totalPages > 1 && (
					<div className={styles.pagination}>
						<button
							className={styles.pageBtnLayout}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
							disabled={page === 1}
						>
							<ChevronLeftIcon width="16" height="16" />
						</button>

						<div className={styles.pageNumbers}>
							{getPaginationItems(totalPages, page).map((item) =>
								typeof item === "number" ? (
									<button
										key={item}
										className={`${styles.pageBtnLayout} ${item === page ? styles.pageBtnActiveLayout : ""}`}
										onClick={() => setPage(item)}
									>
										{item}
									</button>
								) : (
									<span key={item} className={styles.ellipsis}>
										…
									</span>
								),
							)}
						</div>

						<button
							className={styles.pageBtnLayout}
							onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
							disabled={page === totalPages}
						>
							<ChevronRightIcon width="16" height="16" />
						</button>
					</div>
				)}
			</div>
		</section>
	);
}
