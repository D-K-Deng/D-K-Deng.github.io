import { type CollectionEntry, getCollection } from "astro:content";
import { PAGE_SIZE } from "@constants/constants";

import I18nKey from "@i18n/i18nKey";
import { normalizeLocale, type SiteLocale } from "@i18n/locale";
import { i18n } from "@i18n/translation";
import { taxonomySlug, type Taxonomy } from "@i18n/taxonomy";
import { getCategoryUrl } from "@utils/url-utils.ts";

import type { BlogPostData } from "../types/config";

// Retrieve posts and sort them by publication date
function postMatchesLocale(
	post: CollectionEntry<"posts">,
	locale: SiteLocale,
): boolean {
	// The locale directory is authoritative for translated content. This keeps
	// a newly added `posts/zh-cn/...` article out of the English feed even if its
	// author accidentally omits the optional frontmatter language field.
	const pathLocale = /^zh-cn[\\/]/i.test(post.id)
		? "zh-CN"
		: normalizeLocale(post.data.lang || "en");
	return pathLocale === locale;
}

async function getRawSortedPosts(locale: SiteLocale = "en") {
	const allBlogPosts = await getCollection("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	const sorted = allBlogPosts.filter((post) => postMatchesLocale(post, locale)).sort((a, b) => {
		const dateA = new Date(a.data.published);
		const dateB = new Date(b.data.published);
		return dateA > dateB ? -1 : 1;
	});
	return sorted;
}

export async function getSortedPosts(locale: SiteLocale = "en") {
	const sorted = await getRawSortedPosts(locale);

	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].slug;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].slug;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}

	return sorted;
}

export type PostForList = {
	slug: string;
	data: CollectionEntry<"posts">["data"];
};
export async function getSortedPostsList(
	locale: SiteLocale = "en",
): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts(locale);

	// delete post.body
	const sortedPostsList = sortedFullPosts.map((post) => ({
		slug: post.slug,
		data: post.data,
	}));

	return sortedPostsList;
}

export async function hasTranslatedPage(
	{ slug, taxonomy, term, page }: Record<string, string | undefined>,
	targetLocale: SiteLocale,
): Promise<boolean> {
	if (taxonomy) {
		const paths = await getTaxonomyPaths(targetLocale);
		return paths.some(({ params }) => params.taxonomy === taxonomy && params.term === term);
	}
	if (slug || page) {
		const posts = await getSortedPostsList(targetLocale);
		if (slug) return posts.some((post) => post.slug.replace(/^zh-cn\//i, "") === slug);
		return Number(page) <= Math.ceil(posts.length / PAGE_SIZE);
	}
	return true;
}

export type Tag = {
	name: string;
	count: number;
};

export async function getTaxonomyPaths(locale: SiteLocale) {
	const posts = await getSortedPostsList(locale);
	const paths = new Map<string, {
		params: { taxonomy: Taxonomy; term: string };
		props: { kind: Taxonomy; name: string; posts: PostForList[] };
	}>();
	function include(kind: Taxonomy, label: string, post: PostForList) {
		const name = label.trim(), term = taxonomySlug(kind, name);
		const key = `${kind}/${term}`;
		let page = paths.get(key);
		if (!page) {
			page = { params: { taxonomy: kind, term }, props: { kind, name, posts: [] } };
			paths.set(key, page);
		}
		page.props.posts.push(post);
	}
	for (const post of posts) {
		for (const tag of new Set(post.data.tags)) include("tags", tag, post);
		include("categories", post.data.category?.trim() || i18n(I18nKey.uncategorized, locale), post);
	}
	return [...paths.values()];
}

export async function getTagList(locale: SiteLocale = "en"): Promise<Tag[]> {
	const allBlogPosts = await getCollection<"posts">("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});

	const countMap: { [key: string]: number } = {};
	allBlogPosts
		.filter((post) => postMatchesLocale(post, locale))
		.map((post: { data: { tags: string[] } }) => {
		post.data.tags.map((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
		});

	// sort tags
	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type Category = {
	name: string;
	count: number;
	url: string;
};

export async function getCategoryList(
	locale: SiteLocale = "en",
): Promise<Category[]> {
	const allBlogPosts = await getCollection<"posts">("posts", ({ data }) => {
		return import.meta.env.PROD ? data.draft !== true : true;
	});
	const count: { [key: string]: number } = {};
	allBlogPosts
		.filter((post) => postMatchesLocale(post, locale))
		.map((post: { data: { category: string | null } }) => {
		if (!post.data.category) {
			const ucKey = i18n(I18nKey.uncategorized, locale);
			count[ucKey] = count[ucKey] ? count[ucKey] + 1 : 1;
			return;
		}

		const categoryName =
			typeof post.data.category === "string"
				? post.data.category.trim()
				: String(post.data.category).trim();

		count[categoryName] = count[categoryName] ? count[categoryName] + 1 : 1;
		});

	const lst = Object.keys(count).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	const ret: Category[] = [];
	for (const c of lst) {
		ret.push({
			name: c,
			count: count[c],
			url: getCategoryUrl(c, locale),
		});
	}
	return ret;
}

export async function getPostSeries(
	seriesName: string,
	locale: SiteLocale = "en",
): Promise<{ body: string; data: BlogPostData; slug: string }[]> {
	const posts = (await getCollection("posts", ({ data }) => {
		return (
			(import.meta.env.PROD ? data.draft !== true : true) &&
			data.series === seriesName
		);
	})).filter((post) => postMatchesLocale(post, locale)) as unknown as {
		body: string;
		data: BlogPostData;
		slug: string;
	}[];

	posts.sort((a, b) => {
		const dateA = new Date(a.data.published);
		const dateB = new Date(b.data.published);
		return dateA > dateB ? 1 : -1;
	});

	return posts;
}

/**
 * 获取所有文章的 系列（series）分组
 * 返回结构：
 * [
 *   {
 *     name: 一级分类名,
 *     description: 一级分类简介,
 *     seriesList: [
 *       { name: 系列名, description: 系列简介, posts: [ ...文章列表 ] }
 *     ]
 *   }
 * ]
 */
export async function getAllSeriesGroups(
	locale: SiteLocale = "en",
): Promise<
	{
		name: string;
		description: string;
		seriesList: Array<{
			name: string;
			description: string;
			posts: { body: string; data: BlogPostData; slug: string }[];
		}>;
	}[]
> {
	// 1. 获取所有文章
	const all = (await getCollection("posts", ({ data }) => {
		return (
			(import.meta.env.PROD ? data.draft !== true : true) &&
			data.series && // 先做一次过滤
			data.seriesCategory
		);
	})).filter((post) => postMatchesLocale(post, locale)) as unknown as {
		body: string;
		data: BlogPostData;
		slug: string;
	}[];

	// 2. 两层分组：一级分类 → 系列
	const catMap = new Map<
		string,
		{
			description: string;
			seriesMap: Map<
				string,
				{
					description: string;
					posts: { body: string; data: BlogPostData; slug: string }[];
				}
			>;
		}
	>();

	for (const p of all) {
		// 再次类型保护，断言不是 undefined
		if (!p.data.seriesCategory || !p.data.series) continue;
		const cat = p.data.seriesCategory; // string
		const catDesc = p.data.seriesCategoryDescription ?? "";
		const s = p.data.series; // string
		const sDesc = p.data.seriesDescription ?? "";

		// 如果一级分类还没创建，就先 set
		if (!catMap.has(cat)) {
			catMap.set(cat, { description: catDesc, seriesMap: new Map() });
		}
		const cm = catMap.get(cat)!;

		// 如果该分类下的这个系列还没创建，就先 set
		if (!cm.seriesMap.has(s)) {
			cm.seriesMap.set(s, { description: sDesc, posts: [] });
		}
		// push 文章
		cm.seriesMap.get(s)!.posts.push(p);
	}

	// 3. 转成数组并返回
	return Array.from(catMap.entries()).map(
		([catName, { description, seriesMap }]) => ({
			name: catName,
			description,
			seriesList: Array.from(seriesMap.entries()).map(
				([sName, { description: sDesc, posts }]) => ({
					name: sName,
					description: sDesc,
					posts,
				}),
			),
		}),
	);
}
