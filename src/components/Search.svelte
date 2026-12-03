<script context="module" lang="ts">
  import { url } from "@utils/url-utils.ts";
  import type { SearchResult } from "@/global";

  type SearchIndex = {
    search: (query: string) => Promise<{
      results: Array<{ data: () => Promise<SearchResult> }>;
    }>;
  };
  const indexes = new Map<string, Promise<SearchIndex>>();

  function getIndex(language: string) {
    let index = indexes.get(language);
    if (!index) {
      // Pagefind keeps its first language for the lifetime of the module.
      const src = url("/pagefind/pagefind.js") + "?lang=" + language;
      index = import(/* @vite-ignore */ src).then(async (pagefind) => {
        await pagefind.options({ language, excerptLength: 20 });
        return pagefind as SearchIndex;
      });
      indexes.set(language, index);
    }
    return index;
  }
</script>

<script lang="ts">
  import I18nKey from "@i18n/i18nKey";
  import { i18n } from "@i18n/translation";
  import { localizePath } from "@i18n/locale";
  import Icon from "@iconify/svelte";
  import { onMount } from "svelte";

  export let locale: string = "en";
  const isZh = locale.toLowerCase().replace("_", "-").startsWith("zh");

  let keyword = "";
  let result: SearchResult[] = [];
  let searchRequestId = 0;

  const fakeResult: SearchResult[] = [
    {
      url: url(localizePath("/", locale)),
      meta: {
        title: isZh ? "这是开发环境中的模拟搜索结果" : "This Is a Fake Search Result",
      },
      excerpt: isZh
        ? "搜索索引不会在 <mark>dev</mark> 环境中生成。"
        : "Because the search cannot work in the <mark>dev</mark> environment.",
    },
    {
      url: url(localizePath("/", locale)),
      meta: {
        title: isZh ? "如需测试搜索" : "If You Want to Test the Search",
      },
      excerpt: isZh
        ? "请运行 <mark>npm build && npm preview</mark>。"
        : "Try running <mark>npm build && npm preview</mark> instead.",
    },
  ];

  const togglePanel = () => {
    const panel = document.getElementById("search-panel");
    panel?.classList.toggle("float-panel-closed");
  };

  const setPanelVisibility = (show: boolean, isDesktop: boolean): void => {
    const panel = document.getElementById("search-panel");
    if (!panel || !isDesktop) return;

    if (show) {
      panel.classList.remove("float-panel-closed");
    } else {
      panel.classList.add("float-panel-closed");
    }
  };

  const search = async (query: string, isDesktop: boolean): Promise<void> => {
    const requestId = ++searchRequestId;
    keyword = query;
    if (!query.trim()) {
      setPanelVisibility(false, isDesktop);
      result = [];
      return;
    }

    try {
      let searchResults = fakeResult;
      if (import.meta.env.PROD) {
        const index = await getIndex(locale.toLowerCase());
        const response = await index.search(query);
        searchResults = await Promise.all(
          response.results.map((item) => item.data()),
        );
      }

      if (requestId !== searchRequestId) return;
      result = searchResults;
      setPanelVisibility(result.length > 0, isDesktop);
    } catch (error) {
      if (requestId !== searchRequestId) return;
      console.error("Search error:", error);
      result = [];
      setPanelVisibility(false, isDesktop);
    }
  };

  onMount(() => {
    const reset = () => { void search("", true); };
    document.addEventListener("swup:visit:start", reset);
    return () => document.removeEventListener("swup:visit:start", reset);
  });
</script>

<!-- search bar for desktop view -->
<div
  id="search-bar"
  class="hidden lg:flex transition-all items-center h-11 mr-2 rounded-lg
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
"
>
  <Icon
    icon="material-symbols:search"
    class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"
  ></Icon>
  <input
    placeholder={i18n(I18nKey.search, locale)}
    value={keyword}
    on:input={(event) => search(event.currentTarget.value, true)}
    on:focus={() => search(keyword, true)}
    class="transition-all pl-10 text-sm bg-transparent outline-0
         h-full w-40 active:w-60 focus:w-60 text-black/50 dark:text-white/50"
  />
</div>

<!-- toggle btn for phone/tablet view -->
<button
  on:click={togglePanel}
  aria-label={i18n(I18nKey.search, locale)}
  id="search-switch"
  class="btn-plain scale-animation lg:!hidden rounded-lg w-11 h-11 active:scale-90"
>
  <Icon icon="material-symbols:search" class="text-[1.25rem]"></Icon>
</button>

<!-- search panel -->
<div
  id="search-panel"
  class="float-panel float-panel-closed search-panel absolute md:w-[30rem]
top-20 left-4 md:left-[unset] right-4 shadow-2xl rounded-2xl p-2"
>
  <!-- search bar inside panel for phone/tablet -->
  <div
    id="search-bar-inside"
    class="flex relative lg:hidden transition-all items-center h-11 rounded-xl
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
  "
  >
    <Icon
      icon="material-symbols:search"
      class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"
    ></Icon>
    <input
      placeholder={i18n(I18nKey.search, locale)}
      value={keyword}
      on:input={(event) => search(event.currentTarget.value, false)}
      class="pl-10 absolute inset-0 text-sm bg-transparent outline-0
               focus:w-60 text-black/50 dark:text-white/50"
    />
  </div>

  <!-- search results -->
  {#each result as item}
    <a
      href={item.url}
      class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]"
    >
      <div
        class="transition text-90 inline-flex font-bold group-hover:text-[var(--primary)]"
      >
        {item.meta.title}<Icon
          icon="fa6-solid:chevron-right"
          class="transition text-[0.75rem] translate-x-1 my-auto text-[var(--primary)]"
        ></Icon>
      </div>
      <div class="transition text-sm text-50">
        {@html item.excerpt}
      </div>
    </a>
  {/each}
</div>

<style>
  input:focus {
    outline: 0;
  }
  .search-panel {
    max-height: calc(100vh - 100px);
    overflow-y: auto;
  }
</style>
