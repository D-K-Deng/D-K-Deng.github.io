<script lang="ts">
  import { onMount } from "svelte";
  import { musicPlayer, recordings } from "../../data/recordings";
  import { recordingWaves } from "./recordingWaves";
  import ProfileCoda from "./ProfileCoda.svelte";
  import type { createPianoScene } from "./pianoScene";

  export let zh: boolean;
  let section: HTMLElement;
  let canvas: HTMLCanvasElement;
  let scene: Awaited<ReturnType<typeof createPianoScene>> | undefined;
  let audio: HTMLAudioElement | undefined;
  let playing = false;
  let elapsed = 0;
  let preview = -1;
  let close = false;
  let turned = false;
  let magnified = false;
  let orbit = true;
  let tune = false;
  let unavailable = false;
  let inView = false;
  $: track = $musicPlayer?.track ?? 0;
  $: wave = recordingWaves[recordings[track].src];
  $: shortcut = zh
    ? "白键 A S D F G H J K，黑键 W E T Y U，可同时按下多个键"
    : "White keys A S D F G H J K · Black keys W E T Y U · Hold several for a chord";
  $: action = playing ? (zh ? "暂停" : "Pause") : zh ? "播放" : "Play";
  $: if (inView) $musicPlayer?.start();
  $: scene?.focusKeys(close);
  $: scene?.setOrbit(orbit);
  $: scene?.setFront(!turned);
  $: if (audio && scene) scene.follow(audio, recordings[track].src);

  function clock(seconds: number) {
    return (
      Math.floor(seconds / 60) +
      ":" +
      String(Math.floor(seconds % 60)).padStart(2, "0")
    );
  }

  function retryPlayback(event: Event) {
    if (
      event.target instanceof Element &&
      event.target.closest(".tracks, .transport")
    )
      return;
    if (inView) $musicPlayer?.start();
  }

  onMount(() => {
    tune = new URLSearchParams(location.search).get("camera") === "1";
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => (orbit = !tune && !motion.matches);
    preference();
    motion.addEventListener("change", preference);
    let disposed = false;
    let events: AbortController | undefined;
    const unsubscribe = musicPlayer.subscribe((player) => {
      events?.abort();
      if (!player) return;
      audio = player.audio;
      const update = () => {
        elapsed = player.audio.currentTime;
        playing = !player.audio.paused && !player.audio.ended;
      };
      events = new AbortController();
      for (const name of ["timeupdate", "play", "pause", "seeking", "emptied"])
        audio.addEventListener(name, update, { signal: events.signal });
      update();
    });
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
        if (!context) {
          unavailable = true;
          return;
        }
        try {
          const { createPianoScene } = await import("./pianoScene");
          if (disposed) return;
          const next = await createPianoScene(canvas, context, (value) => (magnified = value));
          if (disposed) next.dispose();
          else scene = next;
        } catch (error) {
          unavailable = true;
          console.error("Piano scene", error);
        }
      },
      { rootMargin: "1600px" },
    );
    near.observe(canvas);
    // Preload offscreen, but wait until the piano itself comes into view to play.
    const visible = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.4;
      },
      { threshold: 0.4 },
    );
    visible.observe(canvas);
    // Some browsers require a gesture before the first audible playback.
    section.addEventListener("click", retryPlayback);
    canvas.addEventListener("keydown", retryPlayback);
    return () => {
      disposed = true;
      motion.removeEventListener("change", preference);
      near.disconnect();
      visible.disconnect();
      section.removeEventListener("click", retryPlayback);
      canvas.removeEventListener("keydown", retryPlayback);
      events?.abort();
      unsubscribe();
      scene?.dispose();
    };
  });
</script>

<section
  bind:this={section}
  id="piano"
  aria-label={zh ? "钢琴与翻唱" : "Piano and covers"}
>
  <ProfileCoda {zh} {magnified} bind:turned>
    <div class="stage" role={scene ? "application" : "img"} aria-label={zh ? "钢琴" : "Piano"}>
      {#if !scene}
        <img class="stage-print" src="/image/studies/piano-stage.webp"
          alt={zh ? "三角钢琴上的歌手与狐狸" : "The singer and fox on the grand piano"}
          loading="lazy" width="1230" height="832" />
      {/if}
      <canvas
        bind:this={canvas}
        tabindex={scene ? 0 : -1}
        aria-hidden={!scene}
        aria-label={zh
          ? "88 键钢琴，左右方向键选音，空格弹奏。" + shortcut
          : "88-key piano. Choose a note with the arrow keys and play with Space. " + shortcut}
      ></canvas>
      {#if scene}<span class="shortcuts" aria-hidden="true">{shortcut}</span>{/if}
    </div>
  </ProfileCoda>
  <div class="player">
    <div class="tracks" role="group" aria-label={zh ? "翻唱曲目" : "Covers"}>
      {#each recordings as song, i}
        {@const title = zh ? song.zh : song.en}
        {@const pause = track === i && playing}
        <button
          type="button"
          class:active={track === i}
          aria-current={track === i ? "true" : undefined}
          aria-label={(pause
            ? zh
              ? "暂停"
              : "Pause "
            : zh
              ? "播放"
              : "Play ") + title}
          on:click={() => $musicPlayer?.choose(i)}
        >
          {title}
        </button>
      {/each}
    </div>
    <div class="timeline">
      <button
        class="transport"
        type="button"
        aria-label={action}
        title={action}
        on:click={() => $musicPlayer?.toggle()}
      >
        <span class="symbol" class:pause={playing} aria-hidden="true"></span>
      </button>
      <span>{clock(elapsed)}</span>
      <div class="wave">
        {#each wave.peaks as peak, i}
          <i
            style:height={Math.max(2, peak * 0.26) + "px"}
            class:heard={i / wave.peaks.length < elapsed / wave.duration}
          ></i>
        {/each}
        {#if preview >= 0}
          <span class="seek-time" aria-hidden="true" style:left={preview * 100 + "%"}>
            {clock(preview * wave.duration)}
          </span>
        {/if}
        <input
          type="range"
          min="0"
          max={wave.duration}
          step="0.01"
          value={elapsed}
          aria-label={zh ? "播放进度" : "Playback position"}
          aria-valuetext={clock(elapsed)}
          on:pointermove={(event) => preview = Math.min(1, Math.max(0, event.offsetX / event.currentTarget.clientWidth))}
          on:pointerleave={() => preview = -1}
          on:pointercancel={() => preview = -1}
          on:input={(event) => {
            elapsed = event.currentTarget.valueAsNumber;
            const player = audio;
            if (player) player.currentTime = elapsed;
          }}
        />
      </div>
      <span>{clock(wave.duration)}</span>
    </div>
    <div class="hint">
      {#if scene}
        <div
          class="camera"
          class:hiddenView={turned}
          inert={turned}
          role="group"
          aria-label={zh ? "钢琴视角" : "Piano view"}
        >
          <button
            type="button"
            aria-label={zh ? "恢复正面视角" : "Reset view"}
            title={zh ? "恢复正面视角" : "Reset view"}
            on:click={() => {
              close = false;
              scene?.resetView();
            }}
          >
            <svg viewBox="0 0 24 24"
              ><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" /><circle
                cx="12"
                cy="12"
                r="3"
              /></svg
            >
          </button>
          <button
            type="button"
            class="orbit"
            disabled={close}
            aria-pressed={orbit && !close}
            title={orbit && !close
              ? zh
                ? "暂停旋转"
                : "Pause rotation"
              : zh
                ? "自动旋转"
                : "Auto-rotate"}
            on:click={() => (orbit = !orbit)}
          >
            <svg viewBox="0 0 24 24"
              ><path
                d="M8 16c-4-.7-6-2.1-6-4.1C2 9.2 6.5 7 12 7s10 2.2 10 4.9c0 2.3-3.3 4.1-8 4.6m3-3.5-3.6 3.6L17 20"
              /></svg
            >
            {zh ? "自动旋转" : "Auto-rotate"}
          </button>
          <button
            type="button"
            class="keys"
            aria-pressed={close}
            on:click={() => (close = !close)}
          >
            <svg viewBox="0 0 24 24"
              ><rect x="2" y="5" width="20" height="14" rx="1.5" /><path
                d="M9 5v14m6-14v14"
              /><path stroke-width="3.5" d="M9 6v6m6-6v6" /></svg
            >
            {close
              ? zh
                ? "查看全琴"
                : "Full piano"
              : zh
                ? "放大琴键"
                : "Play close up"}
          </button>
        </div>
      {:else if unavailable && !turned}
        <span>{zh ? "此浏览器不支持 3D 钢琴，仍可听歌。" : "3D piano unavailable. You can still play the songs."}</span>
      {/if}
      <a data-no-swup href="#profile">{zh ? "回到开头" : "Back to top"} ↑</a>
    </div>
  </div>
  {#if tune && scene}
    {#await import("./PianoCameraTuner.svelte") then panel}
      <svelte:component
        this={panel.default}
        {scene}
        {zh}
        bind:orbit
        hidden={turned || close}
      />
    {/await}
  {/if}
</section>

<style>
  section {
    pointer-events: auto;
    position: relative;
    display: grid;
    align-content: center;
    gap: clamp(18px, 3svh, 36px);
    min-height: calc(100svh - 3.75rem);
    padding: clamp(32px, 5svh, 64px) 0 max(80px, 8svh);
    box-sizing: border-box;
    overflow: clip;
    scroll-margin-top: 3.75rem;
    background: var(--profile-paper);
    color: var(--profile-ink);
  }
  .stage {
    position: absolute;
    inset: 0;
  }
  .stage-print {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .shortcuts {
    display: none;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    bottom: 3%;
    padding: .4rem .8rem;
    font-size: .75rem;
    background: var(--profile-paper);
    color: var(--profile-ink);
    border-radius: 1rem;
    pointer-events: none;
    box-shadow: 0 3px 12px #15141b14;
  }
  @media (min-width: 1180px) {
    canvas:focus-visible + .shortcuts {
      display: block;
    }
  }
  @media (max-width: 760px) {
    .stage-print {
      object-fit: cover;
    }
  }
  canvas[aria-hidden="true"] {
    pointer-events: none;
  }
  canvas {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: pan-y;
    outline-offset: -2px;
  }
  canvas:active {
    cursor: grabbing;
  }
  .player {
    justify-self: center;
    width: min(89vw, 36rem);
  }
  .tracks,
  .timeline,
  .hint {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  button {
    font: inherit;
    color: inherit;
    background: transparent;
    cursor: pointer;
    border: none;
    padding: 0;
  }
  .tracks {
    gap: clamp(18px, 2.5vw, 42px);
  }
  .tracks button {
    position: relative;
    min-height: 42px;
    font-size: clamp(14px, 1.16vw, 19px);
    color: var(--profile-muted);
    line-height: 1.25;
  }
  .tracks .active {
    color: var(--profile-ink);
    font-weight: 600;
  }
  button:hover {
    color: var(--profile-ink);
  }
  .timeline .transport {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    color: var(--profile-paper);
    background: var(--profile-ink);
  }
  .transport:focus-visible {
    outline: 2px solid var(--profile-ink);
    outline-offset: 3px;
  }
  .symbol {
    width: 0;
    height: 0;
    margin-left: 3px;
    border: 7px solid transparent;
    border-left: 11px solid currentColor;
    border-right: 0;
  }
  .symbol.pause {
    margin-left: 0;
    width: 11px;
    height: 14px;
    border: solid currentColor;
    border-width: 0 4px;
  }
  .timeline {
    gap: 14px;
    color: var(--profile-muted);
    font-variant-numeric: tabular-nums;
    font-size: 12px;
  }
  .wave {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 2px;
    height: 44px;
    position: relative;
  }
  .wave i {
    flex: 1;
    background: color-mix(in srgb, currentColor 48%, transparent);
    border-radius: 2px;
  }
  .wave i.heard {
    background: var(--profile-ink);
  }
  .seek-time {
    position: absolute;
    bottom: 100%;
    transform: translateX(-50%);
    color: var(--profile-paper);
    background: var(--profile-ink);
    border-radius: .32rem;
    padding: .2rem .48rem;
    pointer-events: none;
  }
  .seek-time::after {
    content: "";
    position: absolute;
    top: 100%;
    left: 50%;
    width: 1px;
    height: 38px;
    background: var(--profile-ink);
  }
  .wave input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    margin: 0;
    cursor: pointer;
  }
  .wave:has(input:focus-visible) {
    outline: 1px solid currentColor;
  }
  .hint {
    min-height: 44px;
    gap: 18px;
    color: var(--profile-muted);
    font-size: 13px;
    margin-top: 6px;
  }
  .hint a {
    color: inherit;
    text-decoration: none;
    white-space: nowrap;
  }
  .hint a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .camera {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .hiddenView {
    visibility: hidden;
  }
  .camera button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 36px;
    min-height: 40px;
    padding-inline: 6px;
    border-radius: 8px;
  }
  .camera button:hover {
    background: color-mix(in srgb, var(--profile-ink) 5%, transparent);
  }
  .camera svg {
    width: 19px;
    height: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.55;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .camera button[aria-pressed="true"] {
    color: var(--profile-ink);
  }
  .orbit[aria-pressed="true"] svg {
    color: #34806a;
  }
  :global(html.dark) .orbit[aria-pressed="true"] svg {
    color: #87d9b8;
  }
  .orbit[aria-pressed="false"] {
    text-decoration: line-through;
  }
  .camera button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  @media (max-width: 760px) {
    section {
      padding: 24px 0 max(80px, 10svh);
      gap: 12px;
    }
    .hint {
      flex-wrap: wrap;
      gap: 2px 12px;
    }
    .camera button {
      min-height: 44px;
      min-width: 38px;
    }
    .hint a {
      line-height: 36px;
    }
    .tracks {
      gap: 14px;
    }
    .tracks button {
      max-width: 38%;
    }
    .timeline {
      gap: 9px;
    }
    .timeline .transport {
      width: 44px;
      height: 44px;
    }
    .wave {
      gap: 1px;
    }
    .hint {
      font-size: 12px;
    }
  }
</style>
