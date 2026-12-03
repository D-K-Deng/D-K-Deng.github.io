import I18nKey from "@i18n/i18nKey";
import { localizePath, normalizeLocale, type SiteLocale } from "@i18n/locale";
import { i18n } from "@i18n/translation";
import { taxonomySlug } from "@i18n/taxonomy";

export function pathsEqual(path1: string, path2: string) {
	const normalizedPath1 = path1.replace(/^\/|\/$/g, "").toLowerCase();
	const normalizedPath2 = path2.replace(/^\/|\/$/g, "").toLowerCase();
	return normalizedPath1 === normalizedPath2;
}

function joinUrl(...parts: string[]): string {
	const joined = parts.join("/");
	return joined.replace(/\/+/g, "/");
}

function publicPostSlug(slug: string): string {
	return slug.replace(/^zh-cn\//i, "");
}

export function getPostUrlBySlug(
	slug: string,
	locale: SiteLocale | string = "en",
): string {
	return url(localizePath(`/posts/${publicPostSlug(slug)}/`, locale));
}

export function getTagUrl(
	tag: string,
	locale: SiteLocale | string = "en",
): string {
	const language = normalizeLocale(locale);
	if (!tag) return url(localizePath("/Timeline/", language));
	return url(
		localizePath(`/tags/${taxonomySlug("tags", tag)}/`, language),
	);
}

export function getCategoryUrl(
	category: string | null,
	locale: SiteLocale | string = "en",
): string {
	const language = normalizeLocale(locale);
	const name = category?.trim() || i18n(I18nKey.uncategorized, language);
	return url(localizePath(`/categories/${taxonomySlug("categories", name)}/`, language));
}

export function getDir(path: string): string {
	const lastSlashIndex = path.lastIndexOf("/");
	if (lastSlashIndex < 0) {
		return "/";
	}
	return path.substring(0, lastSlashIndex + 1);
}

export function url(path: string) {
	return joinUrl("", import.meta.env.BASE_URL, path);
}
