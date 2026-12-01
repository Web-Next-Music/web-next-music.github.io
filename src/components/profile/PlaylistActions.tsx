"use client";

import { EditIcon, PinIcon, TrashIcon } from "@/components/icons";

import { useState, useEffect, useRef } from "react";
import { type Playlist } from "@/lib/supabase/playlists";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import IconButton from "@/components/ui/IconButton";
import { cx } from "@/lib/cx";
import styles from "./profile.module.scss";

export interface PlaylistManagementProps {
	isPinned: boolean;
	onDelete: (id: string) => Promise<void>;
	onRename: (id: string, name: string) => Promise<void>;
	onTogglePin: (id: string) => Promise<void>;
}

export default function PlaylistActions({
	playlist,
	isPinned,
	onDelete,
	onRename,
	onTogglePin,
	variant = "card",
}: PlaylistManagementProps & {
	playlist: Playlist;
	variant?: "card" | "header";
}) {
	const [editing, setEditing] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [renaming, setRenaming] = useState(false);
	const [renameError, setRenameError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [editName, setEditName] = useState(playlist.name);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (editing) inputRef.current?.focus();
	}, [editing]);

	const handleDelete = async () => {
		if (deleting) return;
		setDeleting(true);
		setDeleteError(null);
		try {
			await onDelete(playlist.id);
			setConfirmDelete(false);
		} catch {
			setDeleteError("Could not delete the playlist. Please try again.");
		} finally {
			setDeleting(false);
		}
	};

	const handleRename = async () => {
		if (renaming) return;
		const trimmed = editName.trim();
		if (!trimmed || trimmed === playlist.name) {
			setEditing(false);
			return;
		}
		setRenaming(true);
		setRenameError(null);
		try {
			await onRename(playlist.id, trimmed);
			setEditing(false);
		} catch {
			setRenameError("Could not rename the playlist. Please try again.");
		} finally {
			setRenaming(false);
		}
	};

	return (
		<>
			<Modal
				open={editing}
				onClose={() => {
					if (!renaming) setEditing(false);
				}}
				showClose={!renaming}
				closeOnEscape={!renaming}
				closeOnOverlay={!renaming}
				title="Rename playlist"
				size="sm"
			>
				<form
					className={styles.playlistRenameForm}
					onSubmit={(e) => {
						e.preventDefault();
						void handleRename();
					}}
				>
					<Card radius="sm">
						<Input
							ref={inputRef}
							size="lg"
							radius="lg"
							className={styles.playlistRenameInput}
							aria-label="Playlist name"
							value={editName}
							onChange={(e) => setEditName(e.target.value)}
							autoFocus
						/>
					</Card>
					{renameError && <p role="alert">{renameError}</p>}
					<div className={styles.bioBtnRow}>
						<Button
							type="submit"
							size="lg"
							loading={renaming}
							disabled={renaming || !editName.trim()}
						>
							Save
						</Button>
					</div>
				</form>
			</Modal>
			<Modal
				open={confirmDelete}
				onClose={() => {
					if (!deleting) setConfirmDelete(false);
				}}
				title="Delete playlist?"
				size="sm"
				showClose={!deleting}
				closeOnEscape={!deleting}
				closeOnOverlay={!deleting}
			>
				<div className={styles.playlistRenameForm}>
					<p>Delete “{playlist.name}”? This action cannot be undone.</p>
					{deleteError && <p role="alert">{deleteError}</p>}
					<div className={styles.bioBtnRow}>
						<Button
							size="lg"
							variant="secondary"
							disabled={deleting}
							onClick={() => setConfirmDelete(false)}
						>
							Cancel
						</Button>
						<Button
							size="lg"
							variant="danger"
							loading={deleting}
							onClick={() => void handleDelete()}
						>
							Delete
						</Button>
					</div>
				</div>
			</Modal>
			<div
				className={
					variant === "header"
						? styles.playlistHeaderActions
						: styles.playlistActions
				}
				onClick={(e) => e.stopPropagation()}
			>
				<IconButton
					className={cx(styles.iconBtn, isPinned && styles.iconBtnPinned)}
					onClick={() => onTogglePin(playlist.id)}
					label={
						isPinned ? "Unpin from public profile" : "Pin to public profile"
					}
				>
					<PinIcon
						width="17"
						height="17"
						viewBox="0 0 24 24"
						fill={isPinned ? "currentColor" : "none"}
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</IconButton>
				<IconButton
					className={styles.iconBtn}
					onClick={() => {
						setRenameError(null);
						setEditName(playlist.name);
						setEditing(true);
					}}
					label="Rename"
				>
					<EditIcon
						width="17"
						height="17"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
					/>
				</IconButton>
				<IconButton
					className={cx(styles.iconBtn, styles.iconBtnDanger)}
					variant="danger"
					onClick={() => {
						setDeleteError(null);
						setConfirmDelete(true);
					}}
					label="Delete playlist"
				>
					<TrashIcon
						width="17"
						height="17"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
					/>
				</IconButton>
			</div>
		</>
	);
}
