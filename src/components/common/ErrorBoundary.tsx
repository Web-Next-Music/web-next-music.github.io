"use client";

import { ErrorIcon } from "@/components/icons";

import { Component, type ReactNode } from "react";
import styles from "./ErrorBoundary.module.scss";

interface Props {
	children: ReactNode;
	fallback?: ReactNode;
}

interface State {
	error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null };

	static getDerivedStateFromError(error: Error): State {
		return { error };
	}

	render() {
		if (this.state.error) {
			if (this.props.fallback) return this.props.fallback;
			return (
				<div className={styles.page}>
					<div className={styles.header}>
						<ErrorIcon
							className={styles.icon}
							width="72"
							height="72"
							viewBox="0 0 72 72"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						/>
						<span className={styles.title}>Something went wrong</span>
						<button
							type="button"
							className={styles.retryButton}
							onClick={() => this.setState({ error: null })}
						>
							Try again
						</button>
					</div>
				</div>
			);
		}
		return this.props.children;
	}
}
