<script lang="ts">
  import { onMount } from "svelte";
  import type { mountTapeStudio } from "./tapeStudio";

  export let progress = 0;
  export let playing = false;
  let canvas: HTMLCanvasElement;
  let renderer: ReturnType<typeof mountTapeStudio> | undefined;
  let ready = false;
  $: renderer?.setProgress(progress);
  $: renderer?.setPlaying(playing);

  onMount(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let alive = true;
    let near = false;
    let starting = false;
    async function update() {
      if (preference.matches) {
        ready = false;
        renderer?.dispose();
        renderer = undefined;
        return;
      }
      if (!near || renderer || starting) return;
      starting = true;
      try {
        const { mountTapeStudio } = await import("./tapeStudio");
        if (!alive || preference.matches) return;
        renderer = mountTapeStudio(canvas);
        renderer.setProgress(progress);
        ready = true;
      } catch (error) {
        console.warn("Using the cassette photograph.", error);
      } finally {
        starting = false;
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near) void update();
      },
      { rootMargin: "250px" },
    );
    observer.observe(canvas);
    preference.addEventListener("change", update);
    return () => {
      alive = false;
      observer.disconnect();
      preference.removeEventListener("change", update);
      renderer?.dispose();
    };
  });
</script>

<div class="tape-product" aria-hidden="true">
  {#if !ready}
    <img
      src={progress < 0.5
        ? "/image/tape-poster.webp"
        : "/image/tape-side-b.webp"}
      alt=""
      width="1400"
      height="960"
      decoding="async"
    />
  {/if}
  <canvas bind:this={canvas} class:ready></canvas>
</div>

<style>
  .tape-product {
    width: 100%;
    height: 100%;
    position: relative;
    isolation: isolate;
    pointer-events: none;
  }
  .tape-product > canvas,
  .tape-product > img {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .tape-product > canvas {
    opacity: 0;
  }
  .tape-product > canvas.ready {
    opacity: 1;
  }
</style>
