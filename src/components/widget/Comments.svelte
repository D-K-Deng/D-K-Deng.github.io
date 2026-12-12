<script lang="ts">
  import { onMount } from "svelte";

  export let locale = "en";
  let comments: HTMLElement;
  let theme = "";

  onMount(() => {
    const root = document.documentElement;
    const scheme = () => (root.classList.contains("dark") ? "dark" : "light");
    const changes = new MutationObserver(() => {
      if (theme === scheme()) return;
      theme = scheme();
      comments.querySelector("iframe")?.contentWindow?.postMessage(
        { giscus: { setConfig: { theme } } },
        "https://giscus.app",
      );
    });
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      theme = scheme();
      changes.observe(root, { attributeFilter: ["class"] });
    }, { rootMargin: "800px 0px" });
    near.observe(comments);

    return () => {
      near.disconnect();
      changes.disconnect();
    };
  });
</script>

<section bind:this={comments}>
  {#if theme}
    <script
      src="https://giscus.app/client.js"
      data-repo="D-K-Deng/D-K-Deng.github.io"
      data-repo-id="R_kgDOKXcnhg"
      data-category="Announcements"
      data-category-id="DIC_kwDOKXcnhs4Cs-9E"
      data-mapping="pathname"
      data-strict="0"
      data-reactions-enabled="1"
      data-emit-metadata="0"
      data-input-position="top"
      data-theme={theme}
      data-lang={locale.toLowerCase().replace("_", "-").startsWith("zh") ? "zh-CN" : "en"}
      crossorigin="anonymous"
      async
    ></script>
  {/if}
</section>
