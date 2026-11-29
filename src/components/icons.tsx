import type { SVGProps } from "react";

export {
	AlertTriangle,
	ArrowLeft,
	Check,
	CheckCircle2,
	Clipboard,
	Clock,
	Download,
	ExternalLink,
	Heart,
	Info,
	Link,
	ListMusic,
	Loader,
	Maximize2,
	Music,
	Pause,
	Play,
	Plus,
	Search,
	Settings,
	Shield,
	ShieldCheck,
	TriangleAlert,
	UserRound,
	Volume2,
	VolumeX,
	X,
	Ban as BanIcon,
	Check as CheckIcon,
	Check as SelectCheckIcon,
	ChevronDown as SelectChevronIcon,
	ChevronLeft as ChevronLeftIcon,
	ChevronRight as ChevronRightIcon,
	ChevronRight as ManageChevronIcon,
	CircleAlert as ErrorIcon,
	ScanSearch as DetectorIcon,
	Download as DownloadArrowIcon,
	FileCode as ScriptIcon,
	Heart as HeartIcon,
	ListMusic as PlaylistIcon,
	ListMusic as TracksIcon,
	LoaderCircle as SpinnerIcon,
	LogOut as LogOutIcon,
	Pause as PauseIcon,
	Pencil as EditBioIcon,
	Pencil as EditIcon,
	Pin as PinIcon,
	Play as PlayIcon,
	Plus as PlusIcon,
	Star as StarIcon,
	Trash2 as TrashIcon,
	TriangleAlert as WarningIcon,
	UserRound as ProfileUserIcon,
	UserRound as UserIcon,
	Volume1 as VolumeLowIcon,
	Volume2 as VolumeHighIcon,
	VolumeX as VolumeMuteIcon,
	X as CloseIcon,
} from "lucide-react";

type IconProps = SVGProps<SVGSVGElement>;

export const packageIconSources = {
	appImage: "/icons/pkgs/appimage.svg",
	archLinux: "/icons/pkgs/archlinux.svg",
	debian: "/icons/pkgs/debian.svg",
	windows: "/icons/pkgs/windows.svg",
} as const;

export const headerIconSources = {
	condemned: "/icons/icon-256-condemned.png",
	default: "/icons/icon-256.png",
	gtavi: "/icons/GTAVI.png",
	ugcShare: "/icons/ugcShare.webp",
} as const;

const servicePaths = {
	github:
		"M12 .297C5.37.297 0 5.67 0 12.297c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.043-1.61-4.043-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.838 1.237 1.838 1.237 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.303-5.467-1.334-5.467-5.931 0-1.31.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23a11.52 11.52 0 0 1 3.003-.404c1.018.005 2.042.138 3.003.404 2.291-1.552 3.297-1.23 3.297-1.23.655 1.652.243 2.873.12 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.625-5.479 5.921.43.372.823 1.102.823 2.222 0 1.606-.015 2.898-.015 3.293 0 .322.216.694.825.576C20.565 22.092 24 17.595 24 12.297c0-6.627-5.373-12-12-12",
	discord:
		"M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515c-.211.375-.457.88-.627 1.281a18.27 18.27 0 0 0-5.416 0 12.64 12.64 0 0 0-.635-1.281A19.736 19.736 0 0 0 3.864 4.37C.773 8.944-.065 13.405.354 17.803a19.9 19.9 0 0 0 5.993 3.03c.483-.657.914-1.353 1.287-2.087a12.85 12.85 0 0 1-2.027-.983c.17-.124.337-.253.498-.385 3.908 1.829 8.154 1.829 12.016 0 .163.132.33.261.498.385a12.88 12.88 0 0 1-2.031.985c.374.733.804 1.43 1.287 2.085a19.84 19.84 0 0 0 6.002-3.03c.49-5.098-.838-9.518-3.56-13.433ZM8.02 15.115c-1.173 0-2.135-1.076-2.135-2.388 0-1.312.942-2.389 2.135-2.389 1.193 0 2.155 1.076 2.135 2.389 0 1.312-.942 2.388-2.135 2.388Zm7.96 0c-1.173 0-2.135-1.076-2.135-2.388 0-1.312.942-2.389 2.135-2.389 1.193 0 2.155 1.076 2.135 2.389 0 1.312-.942 2.388-2.135 2.388Z",
	spotify:
		"M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.503 17.305a.75.75 0 0 1-1.032.25c-2.826-1.727-6.384-2.117-10.574-1.16a.75.75 0 0 1-.334-1.462c4.586-1.048 8.522-.596 11.69 1.34a.75.75 0 0 1 .25 1.032Zm1.469-3.267a.937.937 0 0 1-1.29.308c-3.235-1.988-8.166-2.564-11.992-1.403a.938.938 0 0 1-.544-1.795c4.37-1.326 9.803-.684 13.518 1.599a.937.937 0 0 1 .308 1.291Zm.126-3.403C15.219 8.331 8.82 8.119 5.117 9.243a1.125 1.125 0 0 1-.654-2.153c4.25-1.29 11.316-1.041 15.785 1.612a1.125 1.125 0 0 1-1.15 1.933Z",
};

const serviceColors = {
	github: "inherit",
	discord: "#5865f2",
	spotify: "#1ed760",
};

export function GitHubIcon(props: IconProps) {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="currentColor"
			{...props}
		>
			<path d={servicePaths.github} />
		</svg>
	);
}

export function LogoIcon({
	size = 16,
	...rest
}: IconProps & { size?: number }) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			{...rest}
		>
			<path d="M13.78 5.58 13.88 6.09 13.68 6.09 11.78 4.55 9.05 2.34 8.71 2.53 10.28 4.53 11.87 6.52 12.28 7.11 4.94 4.66 4.68 5.02 5 5.24 11.17 8.75 6.67 9.19 2.25 9.55 2.06 9.67 2.06 10.12 2.48 10.13 11.32 11.11 10.31 12.1 9.23 12.98 3.7 17.56 3.7 17.84 4.01 18.03 10.27 14.63 13.17 13.03 13.02 14.32 12.75 15.6 11.53 21.65 11.53 21.95 12.02 21.89 13.75 17.81 15.48 13.73 15.64 13.58 17.76 20.06 18.17 19.83 17.77 16.78 17.35 13.73 17.25 13.2 17.43 13.27 20.56 16.83 20.78 16.88 20.9 16.61 18.38 11.98 18.89 12.03 21.52 13.01 21.94 13.13 21.94 12.75 18.76 10.45 20.25 9.99 21.75 9.64 21.75 9.28 21.33 9.19 18.52 8.7 19.27 7.5 20.3 6.1 20.07 5.88 17.43 7.12 17.45 5.55 17.62 3.98 17.62 3.58 17.35 3.48 15.7 6.28 14.66 4.17 13.73 2.06Z" />
		</svg>
	);
}

export function ServiceIcon({
	provider,
	style,
	...props
}: IconProps & { provider: keyof typeof servicePaths }) {
	return (
		<svg
			width={20}
			height={20}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
			{...props}
			style={{ color: serviceColors[provider], ...style }}
		>
			<path d={servicePaths[provider]} />
		</svg>
	);
}
