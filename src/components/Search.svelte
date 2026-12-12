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
  import Icon, { type IconifyIcon } from "@iconify/svelte/dist/OfflineIcon.svelte";
  import { onMount, tick } from "svelte";

  export let locale: string = "en";
  export let searchIcon: IconifyIcon;
  const isZh = locale.toLowerCase().replace("_", "-").startsWith("zh");

  let keyword = "";
  let result: SearchResult[] = [];
  let searchRequestId = 0;
  let panel: HTMLDivElement;
  let desktop: HTMLInputElement;
  let mobile: HTMLInputElement;
  let trigger: HTMLButtonElement;
  let opened = false;
  let notice = "";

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

  async function togglePanel() {
    opened = !opened;
    await tick();
    if (opened) mobile.focus();
  }

  const search = async (query: string, isDesktop: boolean): Promise<void> => {
    const requestId = ++searchRequestId;
    keyword = query;
    result = [];
    notice = "";
    if (!query.trim()) {
      if (isDesktop) opened = false;
      return;
    }

    opened = true;
    notice = isZh ? "正在搜索…" : "Searching…";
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
      notice = result.length ? "" : isZh ? "没找到相关文章，换个关键词试试。" : "No matches. Try another keyword.";
    } catch (error) {
      if (requestId !== searchRequestId) return;
      console.error("Search error:", error);
      notice = isZh ? "搜索暂时不可用，请稍后再试。" : "Search is unavailable. Please try again later.";
    }
  };

  function navigate(event: KeyboardEvent) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (
      event.key === "/" &&
      !target.closest("input, textarea, select, [contenteditable], [role=application]") &&
      desktop.offsetWidth
    ) {
      event.preventDefault();
      desktop.focus();
      desktop.select();
      return;
    }
    if (!opened) return;
    if (event.key === "Escape") {
      event.preventDefault();
      opened = false;
      if (desktop.offsetWidth) target.blur();
      else trigger.focus();
      return;
    }
    if (!result.length) return;
    const links = Array.from(panel.querySelectorAll("a"));
    if (event.key === "Enter" && (target === desktop || target === mobile)) {
      event.preventDefault();
      links[0].click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const index = links.findIndex((link) => link === target);
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      (links[next] ?? (desktop.offsetWidth ? desktop : mobile)).focus();
    }
  }

  onMount(() => {
    const reset = () => { void search("", true); };
    function dismiss(event: Event) {
      if (opened && !(event.target as Element).closest("#search-bar, #search-switch, #search-panel"))
        opened = false;
    }
    const events = new AbortController();
    const options = { signal: events.signal };
    document.addEventListener("swup:visit:start", reset, options);
    document.addEventListener("keydown", navigate, options);
    document.addEventListener("focusin", dismiss, options);
    document.addEventListener("click", dismiss, options);
    return () => events.abort();
  });
</script>

<!-- search bar for desktop view -->
<div
  id="search-bar"
  class="relative hidden lg:flex transition-all items-center h-11 mr-2 rounded-lg
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
"
>
  <Icon
    icon={searchIcon}
    class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"
  ></Icon>
  <input
    bind:this={desktop}
    aria-label={i18n(I18nKey.search, locale)}
    aria-keyshortcuts="/"
    aria-controls="search-panel"
    placeholder={i18n(I18nKey.search, locale)}
    value={keyword}
    on:input={(event) => search(event.currentTarget.value, true)}
    on:focus={() => !opened && search(keyword, true)}
    class="transition-all pl-10 text-sm bg-transparent outline-0
         h-full w-40 active:w-60 focus:w-60 text-90"
  />
  <kbd aria-hidden="true">/</kbd>
</div>

<!-- toggle btn for phone/tablet view -->
<button
  bind:this={trigger}
  aria-expanded={opened}
  aria-controls="search-panel"
  on:click={togglePanel}
  aria-label={i18n(I18nKey.search, locale)}
  id="search-switch"
  class="btn-plain scale-animation lg:!hidden rounded-lg w-11 h-11 active:scale-90"
>
  <Icon icon={searchIcon} class="text-[1.25rem]"></Icon>
</button>

<!-- search panel -->
<div
  bind:this={panel}
  id="search-panel"
  class:float-panel-closed={!opened}
  class="float-panel search-panel absolute md:w-[30rem]
top-20 left-4 md:left-[unset] right-4 shadow-2xl rounded-2xl p-2"
>
  <!-- search bar inside panel for phone/tablet -->
  <div
    id="search-bar-inside"
    class="flex relative lg:hidden transition items-center h-11 rounded-xl
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
  "
  >
    <Icon
      icon={searchIcon}
      class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"
    ></Icon>
    <input
      bind:this={mobile}
      aria-label={i18n(I18nKey.search, locale)}
      enterkeyhint="search"
      placeholder={i18n(I18nKey.search, locale)}
      value={keyword}
      on:input={(event) => search(event.currentTarget.value, false)}
      class="pl-10 absolute inset-0 text-sm bg-transparent outline-0 text-90"
    />
  </div>

  <!-- search results -->
  {#if notice}
    <p class="py-3 px-4 text-sm text-75" role="status">{notice}</p>
  {/if}
  {#each result as item}
    <a
      href={item.url}
      class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]"
    >
      <div
        class="transition text-90 inline-flex items-center font-bold group-hover:text-[var(--primary)]"
      >
        {item.meta.title}
        <svg class="shrink-0 ml-1 text-[var(--primary)]" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <div class="transition text-sm text-75">
        {@html item.excerpt}
      </div>
    </a>
  {/each}
</div>

<style>
  input:focus {
    outline: 0;
  }
  #search-bar:focus-within,
  #search-bar-inside:focus-within {
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 60%, transparent);
  }
  input::placeholder {
    color: inherit;
    opacity: .66;
  }
  kbd {
    display: none;
    position: absolute;
    right: .7rem;
    border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
    border-radius: .32rem;
    padding: 0 .35rem;
    font-family: inherit;
    font-size: .75rem;
    line-height: 1.5;
    opacity: .6;
    pointer-events: none;
  }
  input:placeholder-shown:not(:focus) + kbd {
    display: block;
  }
  .search-panel a:focus-visible {
    background: var(--btn-plain-bg-hover);
    outline: 2px solid var(--primary);
    outline-offset: -2px;
  }
  .search-panel {
    max-height: calc(100vh - 100px);
    overflow-y: auto;
  }
</style>
