<script lang="ts">
  import { onMount } from "svelte";

  import I18nKey from "../i18n/i18nKey";
  import { i18n } from "../i18n/translation";
  import { localizePath } from "../i18n/locale";
  import { taxonomySlug, type Taxonomy } from "../i18n/taxonomy";
  import { formatDateToYYYYMMDD } from "../utils/date-utils";
  import { getPostUrlBySlug, url } from "../utils/url-utils";

  export let sortedPosts: Post[] = [];
  export let locale: string = "en";
  export let name = "";
  export let kind: Taxonomy = "tags";

  let params = new URLSearchParams();
  onMount(() => {
    const read = () => { params = new URLSearchParams(window.location.search); };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  });

  interface Post {
    slug: string;
    data: {
      title: string;
      tags: string[];
      category?: string | null;
      published: Date;
    };
  }

  interface Group {
    year: number;
    posts: Post[];
  }

  function formatTag(tagList: string[]) {
    return tagList.map((t) => `#${t}`).join(" ");
  }

  // Saved Timeline URLs can contain more than one tag or category.
  $: tags = params.getAll("tag").map(t => taxonomySlug("tags", t));
  $: categories = params.getAll("category").map(c => taxonomySlug("categories", c));
  $: uncategorized = params.get("uncategorized") === "true";
  $: filtered = sortedPosts.filter(({ data }) =>
    (!tags.length || data.tags.some(tag => tags.includes(taxonomySlug("tags", tag)))) &&
    (!categories.length || categories.includes(taxonomySlug("categories", data.category ?? ""))) &&
    (!uncategorized || !data.category?.trim()));
  $: title = name || [...params.getAll("tag"), ...params.getAll("category"),
    ...(uncategorized ? [i18n(I18nKey.uncategorized, locale)] : [])].join(" · ");
  $: categoryHeading = name ? kind === "categories" : categories.length > 0 || uncategorized;
  $: groups = byYear(filtered);

  function byYear(posts: Post[]): Group[] {
    const result: Group[] = [];
    for (const post of posts) {
      const year = post.data.published.getUTCFullYear();
      let group = result[result.length - 1];
      if (group?.year !== year) {
        group = { year, posts: [] };
        result.push(group);
      }
      group.posts.push(post);
    }
    return result;
  }
</script>

<div class="card-base px-8 py-6" class:filtered-list={!!title}>
  {#if title}
    <header class="mb-3 border-b border-black/10 pb-5 dark:border-white/10">
      <div class="text-sm font-medium text-50">{i18n(categoryHeading ? I18nKey.categories : I18nKey.tags, locale)}</div>
      <h1 class="my-1 break-words text-3xl font-bold text-90">{title}</h1>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span class="text-50">{filtered.length} {i18n(filtered.length === 1 ? I18nKey.postCount : I18nKey.postsCount, locale)}</span>
        <a class="link-lg font-medium text-[var(--primary)]" href={url(localizePath("/Timeline/", locale))}>{locale === "zh-CN" ? "查看全部文章" : "View all posts"}</a>
      </div>
    </header>
  {/if}
  {#each groups as group}
    <div>
      <div class="flex flex-row w-full items-center h-[3.75rem]">
        <div
          class="w-[15%] md:w-[10%] transition text-2xl font-bold text-right text-75"
        >
          {group.year}
        </div>
        <div class="w-[15%] md:w-[10%]">
          <div
            class="h-3 w-3 bg-none rounded-full outline outline-[var(--primary)] mx-auto
                  -outline-offset-[2px] z-50 outline-3"
          ></div>
        </div>
        <div class="w-[70%] md:w-[80%] transition text-left text-50">
          {group.posts.length}
          {i18n(
            group.posts.length === 1 ? I18nKey.postCount : I18nKey.postsCount,
            locale,
          )}
        </div>
      </div>

      {#each group.posts as post}
        <a
          href={getPostUrlBySlug(post.slug, locale)}
          aria-label={post.data.title}
          class="post-row group btn-plain !block h-10 w-full rounded-lg hover:text-[initial]"
        >
          <div class="flex flex-row justify-start items-center h-full">
            <!-- date -->
            <div
              class="w-[15%] md:w-[10%] transition text-sm text-right text-50"
            >
              {formatDateToYYYYMMDD(post.data.published).slice(5)}
            </div>

            <!-- dot and line -->
            <div
              class="w-[15%] md:w-[10%] relative dash-line h-full flex items-center"
            >
              <div
                class="transition-all mx-auto w-1 h-1 rounded group-hover:h-5
                       bg-[oklch(0.5_0.05_var(--hue))] group-hover:bg-[var(--primary)]
                       outline outline-4 z-50
                       outline-[var(--card-bg)]
                       group-hover:outline-[var(--btn-plain-bg-hover)]
                       group-active:outline-[var(--btn-plain-bg-active)]"
              ></div>
            </div>

            <!-- post title -->
            <div
              class="post-title w-[70%] md:max-w-[65%] md:w-[65%] text-left font-bold
                     group-hover:translate-x-1 transition-all group-hover:text-[var(--primary)]
                     text-75 pr-8 whitespace-nowrap overflow-ellipsis overflow-hidden"
            >
              {post.data.title}
            </div>

            <!-- tag list -->
            <div
              class="hidden md:block md:w-[15%] text-left text-sm transition
                     whitespace-nowrap overflow-ellipsis overflow-hidden text-30"
            >
              {formatTag(post.data.tags)}
            </div>
          </div>
        </a>
      {/each}
    </div>
  {/each}
</div>

<style>
  .filtered-list .post-row,
  .filtered-list .post-row > div {
    min-height: 2.75rem;
    height: auto;
  }
  .filtered-list .post-title {
    padding-block: .6rem;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.4;
  }
  .filtered-list .dash-line {
    height: auto;
    align-self: stretch;
  }
</style>
