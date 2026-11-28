import { getSupabase } from ".";

type LikeTable = "track_likes" | "account_likes";

export async function getLikeCount(
	table: LikeTable,
	id: string,
): Promise<number> {
	const sb = getSupabase();
	if (!sb) throw new Error("Like service is unavailable");
	const query =
		table === "track_likes"
			? sb
					.from("track_likes")
					.select("*", { count: "exact", head: true })
					.eq("track_id", id)
			: sb
					.from("account_likes")
					.select("*", { count: "exact", head: true })
					.eq("github_login", id);
	const { count, error } = await query;
	if (error) throw error;
	return count ?? 0;
}

export async function getUserLiked(
	table: LikeTable,
	id: string,
	userId: string,
): Promise<boolean> {
	const sb = getSupabase();
	if (!sb) throw new Error("Like service is unavailable");
	const query =
		table === "track_likes"
			? sb
					.from("track_likes")
					.select("id")
					.eq("track_id", id)
					.eq("user_id", userId)
			: sb
					.from("account_likes")
					.select("id")
					.eq("github_login", id)
					.eq("user_id", userId);
	const { data, error } = await query.maybeSingle();
	if (error) throw error;
	return data !== null;
}

export async function addLike(
	table: LikeTable,
	id: string,
	userId: string,
): Promise<boolean> {
	const sb = getSupabase();
	if (!sb) return false;
	const { error } =
		table === "track_likes"
			? await sb.from("track_likes").insert({ track_id: id, user_id: userId })
			: await sb
					.from("account_likes")
					.insert({ github_login: id, user_id: userId });
	if (error) console.error("[likes] addLike error:", error.message, error.code);
	return !error;
}

export async function removeLike(
	table: LikeTable,
	id: string,
	userId: string,
): Promise<boolean> {
	const sb = getSupabase();
	if (!sb) return false;
	const { error } =
		table === "track_likes"
			? await sb
					.from("track_likes")
					.delete()
					.eq("track_id", id)
					.eq("user_id", userId)
			: await sb
					.from("account_likes")
					.delete()
					.eq("github_login", id)
					.eq("user_id", userId);
	if (error)
		console.error("[likes] removeLike error:", error.message, error.code);
	return !error;
}
