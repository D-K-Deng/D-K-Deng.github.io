import { normalizeLocale, type SiteLocale } from "./locale";

const copy = {
	en: {
		menu: "Menu",
		searchPanel: "Search",
		displaySettings: "Display settings",
		lightDarkMode: "Light and dark mode",
		resetToDefault: "Reset to default",
		previousPage: "Previous page",
		nextPage: "Next page",
		page: "Page",
		backToTop: "Back to top",
		aboutLink: "Go to the About page",
		profileImage: "Portrait of Zhaowen Deng",
		profileBio:
			'Computer Science student at <span style="color:#00693e; font-weight:bold;">Dartmouth</span>',
		bannerImage: "Website banner",
		bannerSource: "Visit image source",
		postCover: "Post cover",
		viewCategory: (name: string) => `View all posts in ${name}`,
		viewTag: (name: string) => `View all posts tagged ${name}`,
		seriesIntro:
			"Browse work by series to follow connected ideas and projects in depth.",
		articleCount: (count: number) =>
			count === 1 ? "1 article" : `${count} articles`,
		englishOriginal:
			"This article is currently available in English. The surrounding interface remains in Chinese.",
		allRightsReserved: "All rights reserved.",
		poweredBy: "Powered by",
		sitemap: "Sitemap",
		loadingInitial: "Getting everything ready",
		loadingAbout: "Setting the About story in motion",
		loadingNext: "Preparing the next page",
		pauseTrack: "Pause track",
		playTrack: "Play track",
		previousTrack: "Previous track",
		playPause: "Play or pause",
		nextTrack: "Next track",
	},
	"zh-CN": {
		menu: "菜单",
		searchPanel: "搜索",
		displaySettings: "显示设置",
		lightDarkMode: "明暗模式",
		resetToDefault: "恢复默认",
		previousPage: "上一页",
		nextPage: "下一页",
		page: "第",
		backToTop: "返回顶部",
		aboutLink: "了解我",
		profileImage: "邓兆文的头像",
		profileBio:
			'<span style="color:#00693e; font-weight:bold;">达特茅斯学院</span> 计算机科学硕士',
		bannerImage: "网站横幅",
		bannerSource: "查看图片来源",
		postCover: "文章封面",
		viewCategory: (name: string) => `查看“${name}”分类下的全部文章`,
		viewTag: (name: string) => `查看带有“${name}”标签的全部文章`,
		seriesIntro: "按系列浏览相互关联的内容，深入了解每个主题与项目。",
		articleCount: (count: number) => `${count} 篇文章`,
		englishOriginal: "这篇文章目前保留英文原文，其他界面已切换为中文。",
		allRightsReserved: "保留所有权利。",
		poweredBy: "由以下技术驱动",
		sitemap: "网站地图",
		loadingInitial: "正在准备页面",
		loadingAbout: "正在打开关于我",
		loadingNext: "正在前往下一页",
		pauseTrack: "暂停音乐",
		playTrack: "播放音乐",
		previousTrack: "上一首",
		playPause: "播放或暂停",
		nextTrack: "下一首",
	},
} as const;

export type SiteCopy = (typeof copy)[SiteLocale];

export function getSiteCopy(locale?: string | null): SiteCopy {
	return copy[normalizeLocale(locale)] as SiteCopy;
}
