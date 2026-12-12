<script lang="ts">
  import { onMount } from "svelte";
  import "./about/folio-dark.css";
  import ContinuumSculpture from "./about/ContinuumSculpture.svelte";
  import TravelJournal from "./about/TravelJournal.svelte";
  import { profilePlaces } from "./about/profilePlaces";
  import { musicPhase } from "./about/studioSequence";
  import ProfileNotes from "./about/ProfileNotes.svelte";
  import PianoCoda from "./about/PianoCoda.svelte";
  import PlayTally from "./about/PlayTally.svelte";

  export let locale = "en";
  $: zh = locale.startsWith("zh");
  let reading: HTMLElement;
  let places: HTMLElement;
  let research: HTMLElement;
  let music: HTMLElement;
  let contact: HTMLElement;
  let phase = 0;
  let journey = 0;
  let staged = false;
  let routeStart = 0;
  let legLength = 560;
  const lastPhase = musicPhase + 0.36;
  $: leg = Math.max(0, Math.min(4, Math.floor(journey)));
  $: routePosition = Math.min(4, leg + easeBetween(journey - leg, 0.26, 0.93));
  $: routeIndex = Math.min(4, Math.max(0, Math.floor(journey + 0.1)));
  $: arrival =
    easeBetween(journey - routeIndex, -0.1, 0.035) *
    (routeIndex === 4 ? 1 : 1 - easeBetween(journey - routeIndex, 0.21, 0.35)) *
    easeBetween(phase, 0.88, 0.95) *
    (1 - easeBetween(phase, 1.15, 1.42));

  const unit = (n: number) => Math.max(0, Math.min(1, n));
  function easeBetween(n: number, start: number, end: number) {
    const t = unit((n - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  $: toRoute = easeBetween(phase, 0, 0.9);
  $: dock = easeBetween(phase, 0, 0.34);
  $: studyView = easeBetween(phase, 1.32, 1.85);
  $: toMusic = easeBetween(phase, musicPhase - 0.7, musicPhase - 0.12);
  $: crossing = 4 * toMusic * (1 - toMusic);
  $: closing = easeBetween(phase, musicPhase, lastPhase);

  function selectPlace(index: number) {
    window.scrollTo({
      top: routeStart + (index + 0.14) * legLength,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  onMount(() => {
    const viewport = window.visualViewport;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let anchors: [number, number][] = [];

    let raf = 0;
    let target = 0;
    let stationTarget = 0;
    let previousTime = 0;

    function updateFrame(time: number) {
      const interval = previousTime ? time - previousTime : 16;
      previousTime = time;
      const difference = target - phase;
      if (
        reduce.matches ||
        (Math.abs(difference) < 0.0006 &&
          Math.abs(stationTarget - journey) < 0.001)
      ) {
        phase = target;
        journey = stationTarget;
        raf = 0;
        return;
      }
      const blend = 1 - Math.exp(-interval / 74);
      phase += difference * blend;
      journey += (stationTarget - journey) * blend;
      raf = requestAnimationFrame(updateFrame);
    }

    function readScroll() {
      const y = window.scrollY;
      const next = anchors.findIndex(([scroll]) => scroll > y);
      if (next <= 0) target = next === 0 ? 0 : lastPhase;
      else {
        const [a, start] = anchors[next - 1],
          [b, end] = anchors[next];
        target = start + (end - start) * unit((y - a) / (b - a));
      }
      stationTarget = Math.max(
        -0.2,
        Math.min(4.6, (y - routeStart) / legLength),
      );
      if (!raf && (target !== phase || stationTarget !== journey)) {
        previousTime = 0;
        raf = requestAnimationFrame(updateFrame);
      }
    }

    function measure() {
      const h = window.innerHeight;
      const top = (e: Element) =>
        e.getBoundingClientRect().top + window.scrollY;
      const last = top(contact) + contact.offsetHeight - h;
      const compact = window.innerWidth < 761;
      legLength = Math.max(365, h * (compact ? 0.7 : 0.64));
      places.style.setProperty("--leg-length", legLength + "px");
      const page = places.querySelector(".route-page")!;
      routeStart =
        top(places) - (parseFloat(getComputedStyle(page).top) || h * 0.3);
      const projectLine = h * (compact ? 0.49 : 0.415);
      const projectAnchors: [number, number][] = Array.from(
        research.querySelectorAll("article"),
        (article, index) => [top(article) - projectLine, 2 + index],
      );
      anchors = [
        [0, 0],
        [routeStart, 0.95],
        [
          staged
            ? routeStart + legLength * 4.46
            : top(places) + places.offsetHeight - projectLine,
          1.09,
        ],
        ...projectAnchors,
        [top(music) - projectLine, musicPhase],
        [last, lastPhase],
      ];
      readScroll();
    }
    const observer = new ResizeObserver(measure);
    function preference() {
      staged = !reduce.matches;
      requestAnimationFrame(measure);
    }
    preference();
    observer.observe(reading);
    measure();
    // The staged travel section gains its scroll distance during hydration.
    if (location.hash === "#piano" || location.hash === "#contact") {
      target = lastPhase;
      stationTarget = profilePlaces.length - 1;
      requestAnimationFrame(() => {
        contact.scrollIntoView({ behavior: "instant" });
        readScroll();
      });
    }
    phase = target;
    journey = stationTarget;
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", measure);
    viewport?.addEventListener("resize", measure);
    reduce.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", measure);
      viewport?.removeEventListener("resize", measure);
      reduce.removeEventListener("change", preference);
    };
  });
</script>

<div
  class="continuum"
  lang={zh ? "zh-CN" : "en"}
  style:--journey={toRoute}
  style:--dock={dock}
  style:--study={studyView}
  style:--station={routePosition}
  style:--music={toMusic}
  style:--crossing={crossing}
  style:--close={closing}
>
  <div class="studio" class:offstage={closing >= 0.9} style:opacity={1 - easeBetween(closing, 0.25, 0.9)}>
    <div class="surface"></div>
    <div class="sculpture" class:wide-signature={phase < 0.88}>
      <ContinuumSculpture {zh} {phase} {routePosition} />
    </div>
    {#if staged && phase > 0.88 && phase < 1.42}
      <span class="landmark-caption" aria-hidden="true" style:opacity={arrival}
        >{profilePlaces[routeIndex].landmark[zh ? 0 : 1]}</span
      >
    {/if}
  </div>

  <div class="reading" bind:this={reading}>
    <header class="intro" id="profile" tabindex="-1">
      <h1 class="sr-only">{zh ? "关于邓兆文" : "About Zhaowen Deng"}</h1>
    </header>

    <section
      class="notes route-notebook"
      class:staged
      id="places"
      bind:this={places}
      aria-labelledby="places-title"
    >
      <TravelJournal
        {zh}
        {staged}
        current={routeIndex}
        opacity={arrival}
        {selectPlace}
      />
    </section>

    <section
      class="notes research-notebook"
      id="studies"
      bind:this={research}
      aria-labelledby="research-title"
    >
      <h2 id="research-title">{zh ? "项目" : "Selected work"}</h2>
      <ProfileNotes {zh} stills={!staged} />
    </section>

    <section
      class="listening"
      id="recordings"
      bind:this={music}
      aria-labelledby="music-title"
    >
      <h2 id="music-title">{zh ? "爱好" : "Recordings"}</h2>
      <p>
        {zh
          ? "平时爱玩游戏，唱歌。"
          : "I record covers in my spare time and share them on Tencent Music."}
      </p>
      <PlayTally {zh} />
    </section>
    <footer bind:this={contact} id="contact">
      <PianoCoda {zh} />
    </footer>
  </div>
</div>

<style>
  :global(html.about-page-active) {
    --profile-paper: #fff;
    --profile-ink: #171818;
    --profile-muted: #565a59;
    --profile-rule: #dcddda;
    color-scheme: light;
    background: var(--profile-paper);
    scroll-behavior: auto;
  }
  :global(html.about-page-active body) {
    background: var(--profile-paper);
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(html.about-page-active) {
      scroll-behavior: smooth;
    }
  }
  :global(html.about-page-active #banner-wrapper),
  :global(html.about-page-active #main-grid > :not(main)),
  :global(html.about-page-active #content-wrapper > .footer),
  :global(html.about-page-active #toc-wrapper),
  :global(html.about-page-active #back-to-top-btn) {
    display: none !important;
  }
  :global(html.about-page-active .absolute:has(> div > #main-grid)) {
    position: relative !important;
    top: 0 !important;
  }
  :global(html.about-page-active div:has(> #main-grid)) {
    max-width: none !important;
  }
  :global(html.about-page-active #main-grid),
  :global(html.about-page-active #swup-container),
  :global(html.about-page-active #content-wrapper) {
    display: block;
    overflow: visible;
    padding: 0;
    width: 100%;
    max-width: none;
    transform: none !important;
    animation: none !important;
  }
  :global(html.about-page-active #content-wrapper) {
    opacity: 1;
  }
  :global(html.about-page-active #top-row) {
    position: fixed !important;
    z-index: 90;
    inset: 0 0 auto;
    height: 3.75rem !important;
    width: 100%;
    max-width: none;
    padding: 0;
    background: var(--profile-paper);
  }
  :global(html.about-page-active:not(.dark) #top-row) {
    --primary: var(--profile-ink);
  }
  :global(html.about-page-active #navbar > .absolute) {
    display: none;
  }
  :global(html.about-page-active #navbar > .card-base) {
    background: transparent;
    box-shadow: none;
    border-radius: 0;
    border-bottom: 1px solid var(--profile-rule);
    max-width: none;
    height: 3.75rem;
    margin-inline: auto;
    width: calc(100% - 7vw);
    padding-inline: 0;
  }
  :global(html.about-page-active #navbar > .card-base .btn-plain) {
    color: var(--profile-ink);
  }
  :global(html.about-page-active #navbar a[data-nav-id="home"]:first-child) {
    padding-left: 0;
  }
  :global(
    html.about-page-active #navbar a[data-nav-id="home"]:first-child > div > svg
  ) {
    display: none;
  }
  :global(html.about-page-active #navbar a[data-nav-id="about"] > div) {
    text-decoration: underline;
    text-underline-offset: 0.38em;
  }
  :global(html.about-page-active #navbar-wrapper.navbar-hidden) {
    opacity: 1;
    transform: none;
  }

  .continuum {
    --gutter: clamp(25px, 4.25vw, 96px);
    color: var(--profile-ink);
    background: var(--profile-paper);
    font-size: 1rem;
    line-height: 1.55;
    position: relative;
    isolation: isolate;
  }
  .studio {
    z-index: 0;
    position: sticky;
    top: 0;
    height: 100svh;
    margin-bottom: -100svh;
    pointer-events: none;
    overflow: clip;
  }
  .sculpture {
    position: absolute;
    left: calc(
      50% + var(--journey) * 19% - var(--music) * 42% + var(--close) * 4%
    );
    top: calc(
      52% - var(--journey) * 2% - var(--crossing) * 9% + var(--close) * 1%
    );
    width: min(62vw, 1360px);
    height: min(76svh, 920px);
    transform: translate(-50%, -50%) scale(calc(1 - var(--crossing) * 0.13));
  }
  .studio.offstage .sculpture {
    display: none;
  }
  @media (min-width: 761px) {
    .sculpture.wide-signature {
      width: min(91vw, 2000px);
    }
  }
  .landmark-caption {
    position: absolute;
    left: 69%;
    top: 84%;
    transform: translateX(-50%);
    font-size: 0.78rem;
    line-height: 1.45;
    color: var(--profile-muted);
  }
  .reading {
    position: relative;
    z-index: 1;
    pointer-events: none;
  }
  .notes,
  .listening,
  footer {
    pointer-events: auto;
  }
  .intro {
    min-height: 96svh;
    outline: none;
  }
  .notes {
    width: min(35vw, 590px);
    margin-left: clamp(45px, 9vw, 205px);
  }
  .notes,
  .listening {
    scroll-margin-top: clamp(85px, 17svh, 190px);
  }
  .notes h2,
  .listening h2 {
    margin: 0;
    font-size: clamp(44px, 4.5vw, 88px);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.035em;
  }
  .continuum:lang(zh-CN) :is(.notes h2, .listening h2) {
    font-size: clamp(33px, 3.1vw, 64px);
    line-height: 1.2;
    letter-spacing: -0.05em;
  }
  .notes h2 {
    margin: 0 0 clamp(2rem, 4.6vw, 5rem);
  }
  .route-notebook {
    margin-top: 8svh;
  }
  .route-notebook.staged {
    min-height: calc(var(--leg-length, 64svh) * 4 + 83svh);
  }
  .research-notebook {
    margin-top: clamp(90px, 21svh, 230px);
  }
  .listening {
    width: min(38vw, 650px);
    margin: clamp(120px, 44svh, 480px) var(--gutter) 0 auto;
  }
  .listening p {
    max-width: 26em;
    margin: 1.2rem 0 2.2rem;
    line-height: 1.85;
    color: var(--profile-muted);
    font-size: clamp(16px, 1.1vw, 20px);
  }
  footer {
    display: grid;
    scroll-margin-top: 3.75rem;
    min-width: 0;
    align-items: center;
    min-height: calc(100svh - 3.75rem);
    margin-top: clamp(6rem, 20svh, 16rem);
    background: var(--profile-paper);
  }
  @media (min-width: 761px) and (max-height: 640px) {
    .intro {
      min-height: max(580px, 100svh);
    }
    .sculpture {
      top: 50%;
      height: 86svh;
    }
  }
  @media (max-width: 760px) {
    .continuum {
      --gutter: clamp(22px, 6vw, 44px);
    }
    .studio {
      z-index: 2;
    }
    .surface {
      position: absolute;
      inset: 0 0 auto;
      height: calc(3.75rem + min(30svh, 248px) + 14px);
      opacity: var(--dock);
      background: linear-gradient(
        to bottom,
        var(--profile-paper) 92%,
        transparent
      );
    }
    .sculpture {
      width: 98vw;
      height: min(47svh, 102vw);
      left: 50%;
      top: calc(50% - var(--dock) * 28%);
      transform: translate(-50%, -50%)
        scale(calc(1 - var(--dock) * 0.08 - var(--study) * 0.15));
    }
    .landmark-caption {
      left: 50%;
      top: 38svh;
      font-size: 0.68rem;
    }
    .intro {
      min-height: max(630px, 100svh);
    }
    .reading {
      z-index: 1;
    }
    .notes,
    .listening {
      width: auto;
      margin-inline: var(--gutter);
      scroll-margin-top: calc(3.75rem + min(27svh, 210px));
    }
    .route-notebook {
      margin-top: 4svh;
    }
    .research-notebook {
      margin-top: 6rem;
    }
    .listening {
      margin-top: 6rem;
    }
    .notes h2 {
      margin-bottom: 2rem;
    }
    .continuum:lang(zh-CN) .notes h2,
    .continuum:lang(zh-CN) .listening h2 {
      font-size: 37px;
    }
  }
  @media (prefers-reduced-motion: reduce), (scripting: none) {
    .studio {
      position: absolute;
      inset: 0 0 auto;
      margin: 0;
    }
    .studio .surface {
      display: none;
    }
    .studio .sculpture {
      left: 50%;
      top: 52%;
      transform: translate(-50%, -50%);
    }
  }
  @media (prefers-reduced-motion: reduce) and (min-width: 761px),
         (scripting: none) and (min-width: 761px) {
    .notes,
    .listening {
      width: min(82%, 680px);
      margin-inline: auto;
    }
  }
  @media (prefers-reduced-motion: reduce) and (max-width: 760px),
         (scripting: none) and (max-width: 760px) {
    .studio .sculpture {
      left: 50%;
      top: 50%;
    }
  }
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .notes :global(figure) {
        animation: resolve-photo linear both;
        animation-timeline: view();
        animation-range: entry 0% entry 100%;
      }
      @keyframes resolve-photo {
        from {
          opacity: 0.68;
          transform: translateY(9px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    }
  }
</style>
