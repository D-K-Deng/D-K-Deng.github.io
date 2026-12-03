import I18nKey from "@i18n/i18nKey";
import { localizePath, normalizeLocale } from "@i18n/locale";
import { i18n } from "@i18n/translation";
import { LinkPreset, type NavBarLink } from "@/types/config";

export function getLinkPresets(
	locale?: string,
): { [key in LinkPreset]: NavBarLink } {
	const language = normalizeLocale(locale);
	return {
		[LinkPreset.Home]: {
			id: "home",
			name: i18n(I18nKey.home, language),
			url: localizePath("/", language),
		},
		[LinkPreset.About]: {
			id: "about",
			name: i18n(I18nKey.about, language),
			url: localizePath("/about/", language),
		},
		[LinkPreset.Archive]: {
			id: "timeline",
			name: i18n(I18nKey.archive, language),
			url: localizePath("/Timeline/", language),
		},
		[LinkPreset.Series]: {
			id: "series",
			name: i18n(I18nKey.series, language),
			url: localizePath("/series/", language),
		},
	};
}

// Kept for integrations that still import the default-language presets.
export const LinkPresets = getLinkPresets("en");
