"use client";

import {
	DetectorIcon,
	LogOutIcon,
	StarIcon,
	UserIcon,
} from "@/components/icons";

import Image from "next/image";

import { useCallback, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { getPreferredAvatarUrl } from "@/lib/auth/accountLinks";
import { syncGithubStar } from "@/lib/supabase/publicProfile";
import { cx } from "@/lib/cx";
import Dropdown from "@/components/ui/Dropdown";
import dropdownStyles from "@/components/ui/Dropdown.module.scss";

import styles from "./AuthButton.module.scss";

const starredCache = new Map<string, boolean>();

export default function AuthButton() {
	const { user, loading, signOut, openAuthModal, isBanned } = useAuth();
	const userId = user?.id;
	const router = useRouter();
	const [dropdownOpen, setDropdownOpen] = useState(false);
	const [githubStarred, setGithubStarred] = useState(() =>
		user?.id ? (starredCache.get(user.id) ?? false) : false,
	);
	const anchorRef = useRef<HTMLButtonElement>(null);

	const closeDropdown = useCallback(() => setDropdownOpen(false), []);

	useEffect(() => {
		if (!userId) return;
		syncGithubStar().then((starred) => {
			if (starred !== null) {
				starredCache.set(userId, starred);
				setGithubStarred(starred);
			}
		});
	}, [userId]);

	if (loading) return <div className={styles.avatarSkeletonLayout} />;

	if (!user) {
		return (
			<button className={styles.signInBtnLayout} onClick={openAuthModal}>
				Sign In
			</button>
		);
	}

	const avatarUrl = isBanned
		? "/avatars/avatar-fallback.png"
		: getPreferredAvatarUrl(user);
	const initial = (user.user_metadata?.user_name ??
		user.email ??
		"?")[0].toUpperCase();

	return (
		<div className={styles.wrap}>
			<button
				ref={anchorRef}
				className={cx(
					styles.avatarBtnLayout,
					githubStarred && !isBanned && styles.avatarBtnStarred,
				)}
				onClick={() => setDropdownOpen((v) => !v)}
				aria-label="Account menu"
				aria-expanded={dropdownOpen}
				aria-haspopup="dialog"
				title={user.user_metadata?.user_name ?? user.email}
			>
				{avatarUrl ? (
					<Image
						src={avatarUrl}
						alt={initial}
						width={32}
						height={32}
						className={styles.avatarImg}
					/>
				) : (
					initial
				)}
			</button>
			{githubStarred && !isBanned && (
				<span className={styles.avatarStar} aria-hidden="true">
					<StarIcon
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="currentColor"
					/>
				</span>
			)}

			<Dropdown
				open={dropdownOpen}
				onClose={closeDropdown}
				anchorRef={anchorRef}
				align="end"
			>
				<p className={dropdownStyles.header}>
					{user.user_metadata?.user_name ?? user.email}
				</p>
				<Link
					href={`/profile/${user.id}`}
					className={dropdownStyles.item}
					onClick={(e) => {
						setDropdownOpen(false);
						if (
							e.button !== 0 ||
							e.metaKey ||
							e.ctrlKey ||
							e.shiftKey ||
							e.altKey
						)
							return;
						e.preventDefault();
						if (window.location.pathname === `/profile/${user.id}`) return;
						router.push(`/profile?id=${user.id}`);
					}}
				>
					<UserIcon
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
					Profile
				</Link>
				<Link
					href="/ddetector"
					className={dropdownStyles.item}
					onClick={closeDropdown}
				>
					<DetectorIcon
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
					DDetector
				</Link>
				<button
					type="button"
					className={cx(dropdownStyles.item, dropdownStyles.danger)}
					onClick={async () => {
						setDropdownOpen(false);
						await signOut();
					}}
				>
					<LogOutIcon width="16" height="16" viewBox="0 0 24 24" fill="none" />
					Sign Out
				</button>
			</Dropdown>
		</div>
	);
}
