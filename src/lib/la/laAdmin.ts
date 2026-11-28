export interface LaSettingsView {
	name: string;
	description: string;
	serverCoverUrl: string;
	minClientVersion: string;
	maxClientVersion: string;
	devMode: boolean;
	port: number;
	noTLS: boolean;
	cert: string;
	key: string;
	adminGithubUserIds: number[];
}

export type LaSettingsPatch = Partial<
	Omit<LaSettingsView, "adminGithubUserIds">
>;

export interface LaPublicInfo {
	name: string;
	description: string;
	cover: string;
	version: string;
}

export type LaScheme = "https" | "http";

export interface LaResult<T> {
	data: T;
	scheme: LaScheme;
}

async function fetchJson<T>(
	url: string,
	init?: RequestInit,
): Promise<T | null> {
	try {
		const res = await fetch(url, init);
		if (!res.ok) return null;
		return (await res.json()) as T;
	} catch {
		return null;
	}
}

function serverOrigin(
	scheme: LaScheme,
	server: string,
	port?: string | number,
): string | null {
	const hostname = server.trim();
	if (!hostname || /[/?#@\\]/.test(hostname)) return null;
	const portValue = port === undefined || port === "" ? "" : String(port);
	if (portValue && (!/^\d+$/.test(portValue) || Number(portValue) > 65535))
		return null;
	try {
		const url = new URL(
			`${scheme}://${hostname.includes(":") && !hostname.startsWith("[") ? `[${hostname}]` : hostname}${portValue ? `:${portValue}` : ""}`,
		);
		return url.origin;
	} catch {
		return null;
	}
}

async function withSchemeFallback<T>(
	server: string,
	port: string | number | undefined,
	path: string,
	init: RequestInit | undefined,
	preferred?: LaScheme,
	allowFallback = true,
): Promise<LaResult<T> | null> {
	const primary = preferred ?? "https";
	const order: LaScheme[] = allowFallback
		? [primary, primary === "https" ? "http" : "https"]
		: [primary];

	for (const scheme of order) {
		const origin = serverOrigin(scheme, server, port);
		if (!origin) return null;
		const data = await fetchJson<T>(`${origin}${path}`, init);
		if (data) return { data, scheme };
	}
	return null;
}

export function fetchLaPublicInfo(
	server: string,
	port: string | number | undefined,
	preferred?: LaScheme,
): Promise<LaResult<LaPublicInfo> | null> {
	return withSchemeFallback<LaPublicInfo>(
		server,
		port,
		"/api/info",
		undefined,
		preferred,
	);
}

export function fetchLaSettings(
	server: string,
	port: string | number | undefined,
	token: string,
	_preferred?: LaScheme,
): Promise<LaResult<LaSettingsView> | null> {
	return withSchemeFallback<LaSettingsView>(
		server,
		port,
		"/api/settings",
		{ headers: { Authorization: `Bearer ${token}` } },
		"https",
		false,
	);
}

export function updateLaSettings(
	server: string,
	port: string | number | undefined,
	token: string,
	patch: LaSettingsPatch,
	_preferred?: LaScheme,
): Promise<LaResult<LaSettingsView> | null> {
	return withSchemeFallback<LaSettingsView>(
		server,
		port,
		"/api/settings",
		{
			method: "PATCH",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(patch),
		},
		"https",
		false,
	);
}
