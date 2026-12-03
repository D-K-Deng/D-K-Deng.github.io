/// <reference types="mdast" />
import { h } from "hastscript";

/**
 * Creates a GitHub Card component.
 *
 * @param {Object} properties - The properties of the component.
 * @param {string} properties.repo - The GitHub repository in the format "owner/repo".
 * @param {import('mdast').RootContent[]} children - The children elements of the component.
 * @returns {import('mdast').Parent} The created GitHub Card component.
 */
export function GithubCardComponent(properties, children) {
	if (Array.isArray(children) && children.length !== 0)
		return h("div", { class: "hidden" }, [
			'Invalid directive. ("github" directive must be leaf type "::github{repo="owner/repo"}")',
		]);

	if (!properties.repo || !properties.repo.includes("/"))
		return h(
			"div",
			{ class: "hidden" },
			'Invalid repository. ("repo" attributte must be in the format "owner/repo")',
		);

	const repo = properties.repo;
	const [owner, name] = repo.split("/");
	return h("a.card-github.no-styling", {
		href: `https://github.com/${repo}`,
		target: "_blank",
	}, [
		h("div.gc-titlebar", [
			h("div.gc-titlebar-left", [
				h("div.gc-owner", [h("div.gc-avatar"), h("div.gc-user", owner)]),
				h("div.gc-divider", "/"),
				h("div.gc-repo", name),
			]),
			h("div.github-logo"),
		]),
		h("div.gc-description"),
		h("div.gc-infobar", [
			h("div.gc-stars"), h("div.gc-forks"), h("div.gc-license"), h("span.gc-language"),
		]),
		h("script", `
			(async (card) => {
				try {
					const response = await fetch("https://api.github.com/repos" + card.pathname, { referrerPolicy: "no-referrer" });
					if (!response.ok) return;
					const data = await response.json();
					if (!card.isConnected) return;

					const zh = document.documentElement.lang.startsWith("zh");
					const numbers = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
					card.querySelector(".gc-description").textContent = data.description?.replace(/:[a-zA-Z0-9_]+:/g, "") || (zh ? "暂无项目简介" : "Description not set");
					card.querySelector(".gc-language").textContent = data.language;
					card.querySelector(".gc-forks").textContent = numbers.format(data.forks_count);
					card.querySelector(".gc-stars").textContent = numbers.format(data.stargazers_count);
					card.querySelector(".gc-license").textContent = data.license?.spdx_id || (zh ? "未声明许可" : "no license");
					card.querySelector(".gc-avatar").style.backgroundImage = "url(" + data.owner.avatar_url + ")";
					card.classList.add("has-metadata");
				} catch {
					// The repository link remains available when GitHub is offline.
				}
			})(document.currentScript.parentElement);
		`),
	]);
}
