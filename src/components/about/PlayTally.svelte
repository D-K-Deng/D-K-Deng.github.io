<script lang="ts">
  import { onMount } from "svelte";

  export let zh: boolean;
  const total = 376000;
  let tally: HTMLElement;
  let displayed = total;
  $: label = zh ? "腾讯音乐累计播放" : "Plays on Tencent Music";
  $: formatted = displayed.toLocaleString(zh ? "zh-CN" : "en-US");

  onMount(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    displayed = 0;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        function update(now: number) {
          const t = Math.max(0, Math.min(1, (now - start) / 2100));
          displayed = total - Math.round(total * (1 - t) ** 3);
          if (t < 1) frame = requestAnimationFrame(update);
        }
        frame = requestAnimationFrame(update);
      },
      { threshold: 0.2 },
    );
    function finish() {
      if (!motion.matches) return;
      observer.disconnect();
      cancelAnimationFrame(frame);
      displayed = total;
    }
    observer.observe(tally);
    motion.addEventListener("change", finish);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
    };
  });
</script>

<div class="play-tally" bind:this={tally}>
  <span class="spoken"
    >{total.toLocaleString(zh ? "zh-CN" : "en-US")}+ {label}</span
  >
  <div class="number" aria-hidden="true">
    {formatted}<sup class:finished={displayed === total}>+</sup>
  </div>
  <p aria-hidden="true">{label}</p>
</div>

<style>
  .play-tally {
    container-type: inline-size;
    color: inherit;
  }
  .number {
    font-size: clamp(3rem, 21cqi, 8.5rem);
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    line-height: 1;
    white-space: nowrap;
  }
  sup {
    position: relative;
    top: -0.75em;
    margin-left: 0.13em;
    font-size: 0.43em;
    letter-spacing: normal;
    vertical-align: baseline;
    visibility: hidden;
  }
  sup.finished {
    visibility: visible;
  }
  p {
    margin: 0.75rem 0 0;
    color: inherit;
    font: inherit;
    font-size: 13px;
  }
  .spoken {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
