export const SUPPORTED_LOCALES = ["en", "zh-CN"] as const;

export type SiteLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SiteLocale = "en";
export const CHINESE_LOCALE: SiteLocale = "zh-CN";
export const CHINESE_PATH_PREFIX = "zh-cn";
export const LOCALE_STORAGE_KEY = "site-language";

function normalizeBasePath(basePath: string): string {
	const cleanBase = `/${basePath || "/"}`.replace(/\/{2,}/g, "/");
	return cleanBase === "/" ? "/" : `${cleanBase.replace(/^\/+|\/+$/g, "")}/`.replace(/^/, "/");
}

function splitPathSuffix(value: string): { pathname: string; suffix: string } {
	const queryIndex = value.indexOf("?");
	const hashIndex = value.indexOf("#");
	const suffixIndex = [queryIndex, hashIndex]
		.filter((index) => index >= 0)
		.reduce((first, index) => Math.min(first, index), Number.POSITIVE_INFINITY);

	if (!Number.isFinite(suffixIndex)) {
		return { pathname: value, suffix: "" };
	}

	return {
		pathname: value.slice(0, suffixIndex),
		suffix: value.slice(suffixIndex),
	};
}

function ensureLeadingSlash(pathname: string): string {
	if (!pathname) return "/";
	return `/${pathname}`.replace(/\/{2,}/g, "/");
}

/**
 * Return a route relative to the configured Astro base path.
 * Both `/about/` and `/portfolio/about/` are accepted when the base is
 * `/portfolio/`, which keeps the helpers convenient in route components.
 */
function routeWithinBase(pathname: string, basePath: string): string {
	const path = ensureLeadingSlash(pathname);
	const base = normalizeBasePath(basePath);
	if (base === "/") return path;

	const baseWithoutTrailingSlash = base.slice(0, -1);
	if (path.toLowerCase() === baseWithoutTrailingSlash.toLowerCase()) return "/";
	if (path.toLowerCase().startsWith(base.toLowerCase())) {
		return ensureLeadingSlash(path.slice(base.length));
	}

	return path;
}

function removeLocalePrefixes(route: string): string {
	let cleanRoute = ensureLeadingSlash(route);
	const prefixPattern = new RegExp(`^/${CHINESE_PATH_PREFIX}(?:/|$)`, "i");

	// Be defensive about already malformed URLs such as
	// `/zh-cn/zh-cn/about/`: localizing them always produces one prefix.
	while (prefixPattern.test(cleanRoute)) {
		cleanRoute = ensureLeadingSlash(cleanRoute.replace(prefixPattern, "/"));
	}

	return cleanRoute;
}

function joinBaseAndRoute(basePath: string, route: string): string {
	const base = normalizeBasePath(basePath);
	const cleanRoute = ensureLeadingSlash(route);
	if (base === "/") return cleanRoute;
	if (cleanRoute === "/") return base;
	return `${base}${cleanRoute.slice(1)}`;
}

export function normalizeLocale(locale?: string | null): SiteLocale {
	const normalized = locale?.trim().replace(/_/g, "-").toLowerCase();
	return normalized?.startsWith("zh") ? CHINESE_LOCALE : DEFAULT_LOCALE;
}

export function localeFromPath(path: string, basePath = "/"): SiteLocale {
	const { pathname } = splitPathSuffix(path || "/");
	const route = routeWithinBase(pathname, basePath);
	return new RegExp(`^/${CHINESE_PATH_PREFIX}(?:/|$)`, "i").test(route)
		? CHINESE_LOCALE
		: DEFAULT_LOCALE;
}

/** Remove the locale segment while preserving the configured base, query and hash. */
export function stripLocalePrefix(path: string, basePath = "/"): string {
	const { pathname, suffix } = splitPathSuffix(path || "/");
	const route = removeLocalePrefixes(routeWithinBase(pathname, basePath));
	return `${joinBaseAndRoute(basePath, route)}${suffix}`;
}

/**
 * Convert an internal URL to its equivalent locale route.
 * English keeps the canonical URL; Simplified Chinese lives below `/zh-cn/`.
 */
export function localizePath(
	path: string,
	locale: SiteLocale | string,
	basePath = "/",
): string {
	const { pathname, suffix } = splitPathSuffix(path || "/");
	const route = removeLocalePrefixes(routeWithinBase(pathname, basePath));
	const localizedRoute =
		normalizeLocale(locale) === CHINESE_LOCALE
			? route === "/"
				? `/${CHINESE_PATH_PREFIX}/`
				: `/${CHINESE_PATH_PREFIX}${route}`
			: route;

	return `${joinBaseAndRoute(basePath, localizedRoute)}${suffix}`;
}
