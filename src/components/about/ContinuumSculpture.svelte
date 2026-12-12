<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { startProjectStudio } from "./projectStudio";
  import { studioPoster } from "./studioSequence";
  import { profilePlaces } from "./profilePlaces";
  export let zh: boolean;
  export let phase = 0;
  export let routePosition = 0;
  let canvas: HTMLCanvasElement;
  let studio: ReturnType<typeof startProjectStudio> | undefined;
  let painted = false;
  let staticHero = false;
  let preparing = true;
  $: subject = staticHero ? "signature" : studioPoster(phase, profilePlaces[Math.round(routePosition)].image, zh);
  $: signature = subject === "signature";
  $: cloud = signature && preparing && phase < 0.1;
  $: poster = "/image/studies/studio-" + subject + ".webp";
  $: studio?.setPhase(phase, routePosition);

  onMount(() => {
    let active: AbortController;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      visible.disconnect();
      void start();
    });
    async function change() {
      visible.disconnect();
      active?.abort();
      studio?.dispose();
      studio = undefined;
      painted = false;
      staticHero = preference.matches;
      preparing = !preference.matches;
      if (preference.matches) return;
      // A link to the piano opens with the main studio hidden.
      await tick();
      if (canvas) visible.observe(canvas);
    }
    async function start() {
      const context = canvas.getContext("webgl2", {
        alpha: true, antialias: true, powerPreference: "low-power",
      });
      if (!context) {
        preparing = false;
        return;
      }
      const attempt = new AbortController();
      active = attempt;
      try {
        const { startProjectStudio } = await import("./projectStudio");
        if (attempt.signal.aborted) return;
        studio = startProjectStudio(canvas, context, zh, attempt.signal, (ready) => {
          painted = ready;
          preparing = false;
        });
        studio.setPhase(phase, routePosition);
      } catch {
        if (!attempt.signal.aborted) preparing = false;
      }
    }
    void change();
    preference.addEventListener("change", change);
    return () => {
      visible.disconnect();
      active?.abort();
      preference.removeEventListener("change", change);
      studio?.dispose();
    };
  });
</script>

<div class="sculpture">
  {#if !painted}
    <picture class:signature class:cloud>
      {#if cloud}
        <source media="(scripting: enabled) and (prefers-reduced-motion: no-preference) and (max-width: 760px)" srcset="/image/studies/studio-signature-cloud-compact.webp" />
        <source media="(scripting: enabled) and (prefers-reduced-motion: no-preference)" srcset="/image/studies/studio-signature-cloud.webp" />
      {/if}
      {#if signature}<source
          media="(max-width: 760px)"
          srcset="/image/studies/studio-signature-compact.webp"
        />{/if}
      <img src={poster} alt="" />
    </picture>
  {/if}
  {#if !staticHero}
    <canvas bind:this={canvas} class:painted aria-hidden="true"></canvas>
    {#if painted && phase > 1.79 && phase < 2.4}
      <button
        class="greet"
        type="button"
        aria-label={zh ? "轻触 EmoPus，让它挥手" : "Tap EmoPus to make it wave"}
        on:click={() => studio?.tap()}
      ></button>
    {/if}
  {/if}
</div>

<style>
  .sculpture {
    container-type: size;
    width: 100%;
    height: 100%;
    position: relative;
    pointer-events: none;
  }
  .greet {
    position: absolute;
    left: 50%;
    top: 42%;
    transform: translate(-50%, -50%);
    width: min(40cqw, 53cqh);
    height: min(35cqw, 48cqh);
    border: 0;
    border-radius: 25%;
    background: transparent;
    cursor: pointer;
    pointer-events: auto;
    touch-action: pan-y pinch-zoom;
    -webkit-tap-highlight-color: transparent;
  }
  .greet:focus-visible {
    outline: 2px solid var(--profile-muted);
    outline-offset: 5px;
  }
  img,
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  img {
    width: min(100cqw, 132.15cqh);
    height: auto;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
  .signature img {
    width: 96%;
    height: auto;
  }
  :global(html.dark) .signature img {
    content: url("/image/studies/studio-signature-dark.webp");
  }
  @media (max-width: 760px) {
    :global(html.dark) .signature img {
      content: url("/image/studies/studio-signature-compact-dark.webp");
    }
  }
  @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
    .cloud img { width: 100%; }
    :global(html.dark) .cloud img {
      content: url("/image/studies/studio-signature-cloud-dark.webp");
    }
  }
  @media (scripting: enabled) and (prefers-reduced-motion: no-preference) and (max-width: 760px) {
    :global(html.dark) .cloud img {
      content: url("/image/studies/studio-signature-cloud-compact-dark.webp");
    }
  }
  canvas {
    opacity: 0;
    mask-image: linear-gradient(
      to right,
      transparent,
      black 5%,
      black 95%,
      transparent
    );
  }
  canvas.painted {
    opacity: 1;
  }
</style>
