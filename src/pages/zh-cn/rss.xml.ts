import rss from "@astrojs/rss";
import { getSortedPosts } from "@utils/content-utils";
import { getPostUrlBySlug } from "@utils/url-utils";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";

const parser = new MarkdownIt();

function stripInvalidXmlChars(value: string): string {
	return Array.from(value)
		.filter((character) => {
			const code = character.codePointAt(0) ?? 0;
			return (
				code === 0x09 ||
				code === 0x0a ||
				code === 0x0d ||
				(code >= 0x20 && code <= 0xd7ff) ||
				(code >= 0xe000 && code <= 0xfffd) ||
				(code >= 0x10000 && code <= 0x10ffff)
			);
		})
		.join("");
}

export async function GET(context: APIContext) {
	const blog = await getSortedPosts("zh-CN");

	return rss({
		title: siteConfig.title,
		description: "邓兆文的个人网站",
		site: context.site ?? "https://d-k-deng.github.io/",
		items: blog.map((post) => {
			const content =
				typeof post.body === "string" ? post.body : String(post.body || "");
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: getPostUrlBySlug(post.slug, "zh-CN"),
				content: sanitizeHtml(parser.render(stripInvalidXmlChars(content)), {
					allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
				}),
			};
		}),
		customData: "<language>zh-CN</language>",
	});
}
