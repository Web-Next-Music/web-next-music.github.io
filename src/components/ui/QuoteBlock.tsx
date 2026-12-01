import type { BlockquoteHTMLAttributes, HTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import styles from "./QuoteBlock.module.scss";

const QUOTE_BLOCK_PATTERN = /(<blockquote(?:\s[^>]*)?>[\s\S]*?<\/blockquote>)/;
const QUOTE_CONTENT_PATTERN =
	/^<blockquote(?:\s[^>]*)?>([\s\S]*)<\/blockquote>$/;

export default function QuoteBlock({
	className,
	...rest
}: BlockquoteHTMLAttributes<HTMLQuoteElement>) {
	return <blockquote className={cx(styles.quote, className)} {...rest} />;
}

interface QuoteBlockContentProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	"children" | "dangerouslySetInnerHTML"
> {
	html: string;
}

export function QuoteBlockContent({
	html,
	className,
	...rest
}: QuoteBlockContentProps) {
	return (
		<div className={cx(styles.content, className)} {...rest}>
			{html.split(QUOTE_BLOCK_PATTERN).map((part, index) => {
				const quoteContent = part.match(QUOTE_CONTENT_PATTERN)?.[1];
				if (quoteContent !== undefined) {
					return (
						<QuoteBlock
							key={`quote-${index}`}
							dangerouslySetInnerHTML={{ __html: quoteContent }}
						/>
					);
				}
				if (!part.trim()) return null;
				return (
					<div
						key={`content-${index}`}
						dangerouslySetInnerHTML={{ __html: part }}
					/>
				);
			})}
		</div>
	);
}
