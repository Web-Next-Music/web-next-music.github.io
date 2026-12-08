"use client";

import styles from "./Header.module.scss";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { headerIconSources } from "@/components/icons";
import AuthButton from "@/components/common/AuthButton";
import Dropdown from "@/components/ui/Dropdown";
import NavItem from "@/components/ui/NavItem";
import dropdownStyles from "@/components/ui/Dropdown.module.scss";
import { config } from "@/lib/config";

const JUNE = 5;

export default function Header({
	isHiddenMode = false,
	backPage = false,
}: {
	isHiddenMode?: boolean;
	backPage?: boolean;
}) {
	const NAV_LINKS = [
		...(isHiddenMode
			? [
					{ href: "https://discord.gg/ky6bcdy7KA", label: "Discord" },
					{ href: "https://boosty.to/diramix", label: "Boosty" },
					{ href: "https://github.com/Diramix", label: "Github" },
				]
			: [
					{ href: "/", label: "Home" },
					{ href: "/fckcensor-next", label: "FckCensor Next" },
					{ href: "/experiments", label: "Experiments" },
				]),
	];

	const pathname = usePathname();
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [useGtaviLogo, setUseGtaviLogo] = useState(false);
	const [condemnedMode, setCondemnedMode] = useState<boolean>(
		config.condemnedMode,
	);
	const burgerRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		const now = new Date();
		setUseGtaviLogo(
			now.getMonth() === 10 && now.getDate() >= 19 && now.getDate() <= 26,
		);
		setCondemnedMode(config.condemnedMode || now.getUTCMonth() === JUNE);
	}, []);

	const closeMenu = () => setOpen(false);
	const isActiveLink = (href: string) =>
		href === "/"
			? pathname === "/"
			: pathname === href || pathname.startsWith(`${href}/`);

	return (
		<>
			<header className={styles.headerLayout}>
				<div className={styles.headerWrapLayout}>
					<button
						type="button"
						className={styles.logoLayout}
						disabled={isHiddenMode}
						onClick={() => (backPage ? router.back() : router.push("/"))}
						aria-label={backPage ? "Back to previous page" : "Next Music home"}
					>
						{backPage ? (
							<>
								<span className={styles.backPageArrow} aria-hidden="true">
									&lt;-
								</span>
								<span className={styles.logoText}>BACK</span>
							</>
						) : (
							<>
								<div className={styles.logoLayout}>
									<div
										className={styles.logoImg}
										style={{
											backgroundImage: `url("${isHiddenMode ? headerIconSources.ugcShare : condemnedMode ? headerIconSources.condemned : useGtaviLogo ? headerIconSources.gtavi : headerIconSources.default}")`,
										}}
									/>
								</div>
								<div className={styles.logoText}>
									{isHiddenMode ? "UGC Share" : "Next Music"}
								</div>
							</>
						)}
					</button>

					<div className={styles.navWrap}>
						<nav className={styles.navLayout} aria-label="Main navigation">
							{NAV_LINKS.map((l) => (
								<NavItem
									key={l.href}
									href={l.href}
									active={isActiveLink(l.href)}
								>
									{l.label}
								</NavItem>
							))}
						</nav>

						{!isHiddenMode && (
							<div className={styles.headerRight}>
								<AuthButton />
							</div>
						)}

						<div className={styles.burgerLayout}>
							<button
								ref={burgerRef}
								className={styles.burgerBtnLayout}
								onClick={() => setOpen((v) => !v)}
								aria-label="Toggle navigation menu"
								aria-expanded={open}
								aria-haspopup="dialog"
							>
								<span
									className={`${styles.burgerIconLayout} ${open ? styles.elementStyle : ""}`}
								>
									<span />

									<span />
									<span />
								</span>
							</button>

							<Dropdown
								open={open}
								onClose={closeMenu}
								anchorRef={burgerRef}
								align="end"
							>
								{NAV_LINKS.map((l) => (
									<Link
										key={l.href}
										href={l.href}
										className={dropdownStyles.item}
										aria-current={isActiveLink(l.href) ? "page" : undefined}
										onClick={closeMenu}
									>
										{l.label}
									</Link>
								))}
							</Dropdown>
						</div>
					</div>
				</div>
			</header>
			{condemnedMode && (
				<aside className={styles.seasonalNotice} lang="ru">
					«ЛГБТ признано экстремистской организацией и запрещено на территории
					РФ»
				</aside>
			)}
		</>
	);
}
