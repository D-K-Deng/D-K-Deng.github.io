<script lang="ts">
  import { onMount } from "svelte";
  import { musicPlayer, recordings } from "../data/recordings";

  export let zh: boolean;
  let audio: HTMLAudioElement;
  let control: HTMLDivElement;
  let volumeButton: HTMLButtonElement;
  let volumeOpen = false;
  let reading = false;
  let volume = 25;
  let pausedByListener = false;
  let playing = false;
  let track = 0;
  $: language = zh ? "zh" : "en";

  function startSound() {
    if (!pausedByListener && audio.paused) void audio.play().catch(() => {}); // Some browsers require an initial gesture.
  }

  function toggleSound() {
    pausedByListener = !audio.paused;
    localStorage.setItem("music-paused", String(pausedByListener));
    if (pausedByListener) audio.pause();
    else startSound();
  }

  function applyVolume() {
    audio.volume = (volume / 100) * recordings[track].gain;
  }

  function changeVolume(event: Event) {
    volume = (event.currentTarget as HTMLInputElement).valueAsNumber;
    localStorage.setItem("music-volume", String(volume));
    applyVolume();
  }

  function choose(index: number) {
    if (index === track) return toggleSound();
    pausedByListener = false;
    localStorage.setItem("music-paused", "false");
    selectRecording(index, 0, true);
  }

  function selectRecording(index: number, time = 0, resume = !audio.paused || audio.ended) {
    track = (index + recordings.length) % recordings.length;
    audio.src = recordings[track].src;
    audio.load();
    if (time > 0) audio.currentTime = time;
    applyVolume();
    musicPlayer.set({ audio, track, choose, start: startSound, toggle: toggleSound });
    if (resume) startSound();
  }

  function restore() {
    volume = Number(localStorage.getItem("music-volume") ?? 25);
    pausedByListener = localStorage.getItem("music-paused") === "true";
    const saved = sessionStorage.getItem("music-track");
    const index = recordings.findIndex((song) => song.src === saved);
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    selectRecording(
      Math.max(0, index),
      index < 0 ? 0 : Number(sessionStorage.getItem("music-time")),
      navigation.type !== "reload" && sessionStorage.getItem("music-playing") === "true",
    );
  }

  onMount(() => {
    // Carry the old About pause preference over to the site-wide control.
    if (sessionStorage.getItem("about-sound-off") === "1") {
      if (localStorage.getItem("music-paused") === null)
        localStorage.setItem("music-paused", "true");
      sessionStorage.removeItem("about-sound-off");
    }
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !control.contains(event.target)) {
        volumeOpen = false;
      }
    }
    document.addEventListener("click", closeOutside, options);
    document.addEventListener("keydown", closeOutside, options);
    document.addEventListener("keydown", closeOnEscape, options);
    // Make room for the text on phones. Leave play/pause at hand and
    // restore the full deck near the piano or on a small upward scroll.
    const phone = matchMedia("(max-width: 760px)");
    let lastY = scrollY;
    window.addEventListener("scroll", () => {
      if (!phone.matches || volumeOpen) return;
      const y = scrollY;
      const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 80;
      if (!atEnd && Math.abs(y - lastY) < 32) return;
      reading = y > 120 && y > lastY && !atEnd;
      lastY = y;
    }, { ...options, passive: true });
    // The same element keeps playing through Swup visits. Save only when
    // the browser actually leaves the document (reload or hard navigation).
    window.addEventListener(
      "pagehide",
      () => {
        sessionStorage.setItem("music-track", recordings[track].src);
        sessionStorage.setItem("music-time", String(audio.currentTime));
        sessionStorage.setItem("music-playing", String(!audio.paused));
        audio.pause();
      },
      options,
    );
    window.addEventListener(
      "pageshow",
      (event) => {
        if (event.persisted) restore();
      },
      options,
    );

    const locale = new MutationObserver(() => {
      zh = document.documentElement.lang.startsWith("zh");
      volumeOpen = false;
    });
    locale.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    restore();
    return () => {
      listeners.abort();
      locale.disconnect();
      musicPlayer.set(null);
      audio.pause();
    };
  });

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape" && volumeOpen) {
      volumeOpen = false;
      volumeButton.focus();
    }
  }
</script>

<div
  class="sound-dock controls"
  class:reading
  role="group"
  aria-label={zh ? "背景音乐" : "Background music"}
  bind:this={control}
>
  <button
    class="ambient-sound"
    type="button"
    on:click={toggleSound}
    aria-label={zh ? "背景音乐" : "Background music"}
    aria-pressed={playing}
    title={playing
      ? zh
        ? "暂停音乐"
        : "Pause music"
      : zh
        ? "播放音乐"
        : "Play music"}
  >
    {#if playing}
      <span class="levels playing" aria-hidden="true"
        ><i></i><i></i><i></i><i></i><i></i></span
      >
    {:else}
      <svg viewBox="0 0 16 16" aria-hidden="true"
        ><path d="M4 2.5 13 8l-9 5.5z" /></svg
      >
    {/if}
  </button>
  <label class="track-picker" title={recordings[track][language]}>
    <span class="song-name" aria-hidden="true"
      >{recordings[track][language]}</span
    >
    <span class="song-number" aria-hidden="true"
      >{track + 1} / {recordings.length}</span
    >
    <svg class="caret" viewBox="0 0 10 8" aria-hidden="true"
      ><path d="m1 2 4 4 4-4" /></svg
    >
    <select
      value={track}
      aria-label={zh ? "选择曲目" : "Choose track"}
      on:change={(event) => selectRecording(event.currentTarget.selectedIndex)}
    >
      {#each recordings as song, index}<option value={index}
          >{song[language]}</option
        >{/each}
    </select>
  </label>
  <button
    type="button"
    aria-label={zh ? "上一首" : "Previous track"}
    title={zh ? "上一首" : "Previous track"}
    on:click={() => selectRecording(track - 1)}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true"
      ><path d="M3 3h1.6v10H3zM12.5 3v10L5 8z" /></svg
    >
  </button>
  <button
    type="button"
    aria-label={zh ? "下一首" : "Next track"}
    title={zh ? "下一首" : "Next track"}
    on:click={() => selectRecording(track + 1)}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true"
      ><path d="M11.4 3H13v10h-1.6zM3.5 3l7.5 5-7.5 5z" /></svg
    >
  </button>
  <div
    class="volume-control"
    role="group"
    aria-label={zh ? "音量" : "Volume"}
  >
    <button
      type="button"
      bind:this={volumeButton}
      aria-expanded={volumeOpen}
      aria-controls="music-volume-control"
      aria-label={zh ? "调整音量" : "Adjust volume"}
      title={zh ? "调整音量" : "Adjust volume"}
      on:click={() => (volumeOpen = !volumeOpen)}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M2 7h3l5-4v14l-5-4H2z" />
        {#if volume === 0}<path class="stroke" d="m13 7.5 5 5m0-5-5 5" />
        {:else}<path
            class="stroke"
            d="M13 6.5a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12"
          />{/if}
      </svg>
    </button>
    <label class="volume-panel" id="music-volume-control" hidden={!volumeOpen}>
      <span>{zh ? "音量" : "Volume"}</span><output>{volume}%</output>
      <input
        type="range"
        min="0"
        max="100"
        value={volume}
        on:input={changeVolume}
        aria-label={zh ? "音量" : "Volume"}
      />
    </label>
  </div>
  <button
    class="expand-player"
    type="button"
    aria-label={zh ? "展开音乐播放器" : "Show music controls"}
    on:click={() => (reading = false)}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="2.5" cy="8" r="1.35" /><circle cx="8" cy="8" r="1.35" /><circle cx="13.5" cy="8" r="1.35" />
    </svg>
  </button>
  <audio
    bind:this={audio}
    preload="none"
    on:play={() => (playing = true)}
    on:pause={() => (playing = false)}
    on:ended={() => selectRecording(track + 1)}
  ></audio>
</div>

<style>
  .sound-dock {
    position: fixed;
    z-index: 45;
    right: clamp(1.5rem, 4vw, 6rem);
    bottom: max(18px, 3.3svh, env(safe-area-inset-bottom));
    border-radius: 6px;
    background: var(--profile-paper, var(--card-bg));
    color: var(--profile-ink, #202122);
  }
  :global(html.dark) .sound-dock {
    color: var(--profile-ink, #ededed);
  }
  .volume-control {
    position: relative;
  }
  .volume-control svg .stroke {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .volume-panel {
    position: absolute;
    bottom: calc(100% + 0.4rem);
    right: 0;
    width: 9rem;
    padding: 0.8rem;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.55rem;
    border-radius: 0.55rem;
    background: var(--profile-paper, var(--card-bg));
    border: 1px solid var(--profile-rule, var(--line-divider));
    box-shadow: 0 4px 14px #0001;
  }
  .volume-panel[hidden] {
    display: none;
  }
  .volume-panel input {
    grid-column: span 2;
    width: 100%;
    accent-color: currentColor;
  }
  .volume-panel output {
    font-variant-numeric: tabular-nums;
  }
  .controls {
    display: inline-flex;
    align-items: center;
    font: inherit;
    font-size: 12px;
    line-height: 1.2;
  }
  button,
  .track-picker {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    font: inherit;
    white-space: nowrap;
  }
  button {
    width: 32px;
    padding: 0;
  }
  button svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
  }
  .track-picker {
    position: relative;
    gap: 7px;
    padding: 0 8px 0 4px;
  }
  .track-picker select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  .track-picker .caret {
    width: 8px;
    height: 6px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
  }
  .song-number {
    display: none;
  }
  .expand-player {
    display: none;
  }
  button:focus-visible,
  .track-picker:focus-within {
    outline: 1px solid currentColor;
    outline-offset: -3px;
    border-radius: 4px;
  }
  @media (max-width: 760px) {
    .sound-dock {
      right: clamp(.8rem, 4vw, 1.6rem);
      bottom: max(15px, env(safe-area-inset-bottom));
      padding-inline: .25rem;
      border-radius: 1.6rem;
      box-shadow: 0 2px 16px #16112614, 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent);
    }
    .reading > :not(.ambient-sound, .expand-player) {
      display: none;
    }
    .reading .expand-player {
      display: inline-flex;
    }
    .song-name {
      display: none;
    }
    .song-number {
      display: inline;
      font-variant-numeric: tabular-nums;
    }
    button {
      width: 40px;
    }
  }
  .levels {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    height: 16px;
  }
  .levels i {
    display: block;
    width: 2px;
    height: 2px;
    background: currentColor;
  }
  .levels.playing i {
    height: 60%;
  }
  .levels.playing i:nth-child(even) {
    height: 95%;
  }
  .levels.playing i:last-child {
    height: 34%;
  }
  @media (prefers-reduced-motion: no-preference) {
    .levels.playing i {
      animation: sound-level 1s ease-in-out alternate infinite;
    }
    .levels.playing i:nth-child(2) {
      animation-delay: -0.65s;
    }
    .levels.playing i:nth-child(3) {
      animation-duration: 0.68s;
    }
    .levels.playing i:nth-child(4) {
      animation-delay: -0.32s;
    }
    @keyframes sound-level {
      from {
        transform: scaleY(0.35);
      }
      to {
        transform: scaleY(1);
      }
    }
  }
</style>
