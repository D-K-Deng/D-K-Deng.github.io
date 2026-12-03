import { siteConfig } from "../config";
import type I18nKey from "./i18nKey";
import { en } from "./languages/en";
import { es } from "./languages/es";
import { ja } from "./languages/ja";
import { ko } from "./languages/ko";
import { th } from "./languages/th";
import { zh_CN } from "./languages/zh_CN";
import { zh_TW } from "./languages/zh_TW";

export type Translation = {
	[K in I18nKey]: string;
};

const defaultTranslation = en;

const map: { [key: string]: Translation } = {
	es: es,
	en: en,
	en_us: en,
	en_gb: en,
	en_au: en,
	zh_cn: zh_CN,
	zh_tw: zh_TW,
	ja: ja,
	ja_jp: ja,
	ko: ko,
	ko_kr: ko,
	th: th,
	th_th: th,
};

export function getTranslation(lang: string): Translation {
	const normalizedLang = lang.trim().toLowerCase().replace(/-/g, "_");
	const directMatch = map[normalizedLang];
	if (directMatch) return directMatch;

	// Gracefully handle more specific browser-style language tags such as
	// `zh-Hans-CN` and `en-CA` when they are passed by runtime locale code.
	if (normalizedLang.startsWith("zh_")) {
		return /(?:^|_)(?:tw|hk|mo|hant)(?:_|$)/.test(normalizedLang)
			? zh_TW
			: zh_CN;
	}

	return map[normalizedLang.split("_")[0]] || defaultTranslation;
}

export function i18n(
	key: I18nKey,
	lang: string = siteConfig.lang || "en",
): string {
	return getTranslation(lang)[key];
}
