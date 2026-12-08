"use client";

import Link from "next/link";

export default function TrackLink({
	href,
	className,
	style,
	children,
}: {
	href: string;
	className?: string;
	style?: React.CSSProperties;
	children: React.ReactNode;
}) {
	return (
		<Link href={href} className={className} style={style}>
			{children}
		</Link>
	);
}
