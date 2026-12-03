// The URL identifies a topic across languages; frontmatter keeps its localized display name.
const tagNames: Record<string, string> = {
	RL: "Reinforcement Learning",
	强化学习: "Reinforcement Learning",
	人机协作: "Human–AI interaction",
	设计思维: "Design Thinking",
	博客: "Blogging",
	演示: "Demo",
	示例: "Example",
	计算机网络: "Computer Network",
	伦理: "Ethics",
	安全: "Security",
	"Rev Eng": "Reverse Engineering",
	逆向工程: "Reverse Engineering",
	视频: "Video",
};

const categoryNames: Record<string, string> = {
	项目: "Projects",
	学术发表: "Publications",
	文章: "Articles",
	示例: "Examples",
	教程: "Tutorials",
	未分类: "Uncategorized",
};

export type Taxonomy = "tags" | "categories";

export function taxonomySlug(kind: Taxonomy, label: string) {
	const names = kind === "tags" ? tagNames : categoryNames;
	return (names[label.trim()] ?? label.trim())
		.normalize("NFKC")
		.toLowerCase()
		.replace(/#/g, "-sharp")
		.replace(/\+/g, "-plus")
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-|-$/g, "");
}
