<script lang="ts">
  import { profilePlaces } from "./profilePlaces";
  export let zh: boolean;
  export let staged: boolean;
  export let current: number;
  export let opacity: number;
  export let selectPlace: (index: number) => void;
  $: lang = zh ? 0 : 1;
</script>

<div class="route-page" class:staged>
  <h2 id="places-title">{zh ? "从成都到汉诺威" : "From Chengdu to Hanover"}</h2>
  <ol class="route-notes">
    {#each profilePlaces as place, index}
      <li
        class:current={index === current}
        aria-hidden={staged && index !== current}
        style:--arrival={staged ? opacity : 1}
      >
        {#if !staged}<figure>
            <img
              src={"/image/studies/studio-" + place.image + ".webp"}
              alt=""
              width="1024"
              height="1024"
              loading="lazy"
            />
            <figcaption>{place.landmark[lang]}</figcaption>
          </figure>{/if}
        <div class="coordinates">{place.coordinates[lang]}</div>
        <h3>{place.name[lang]}</h3>
        <div class="school">{place.school[lang]}</div>
        <p>{place.story[lang]}</p>
      </li>
    {/each}
  </ol>
  {#if staged}
    <nav aria-label={zh ? "选择地点" : "Choose a place"}>
      {#each profilePlaces as place, index}
        <button
          type="button"
          aria-label={place.name[lang]}
          title={place.name[lang]}
          aria-current={index === current ? "step" : undefined}
          onclick={() => selectPlace(index)}><span></span></button
        >
      {/each}
    </nav>
  {/if}
</div>

<style>
  .route-page {
    color: var(--profile-ink);
  }
  figure {
    margin: 0 0 1.1rem;
  }
  figure img {
    width: min(16rem, 90%);
    height: auto;
  }
  figcaption {
    color: var(--profile-muted);
    font-size: 0.75rem;
  }
  .route-page.staged {
    position: sticky;
    top: 30svh;
  }
  h2 {
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.35;
    margin: 0 0 1.55rem;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    padding: 0.9rem 0 1.6rem;
    border-top: 1px solid var(--profile-rule);
  }
  .staged ol {
    display: grid;
  }
  .staged li {
    grid-area: 1/1;
    visibility: hidden;
    opacity: 0;
  }
  .staged li.current {
    visibility: visible;
    opacity: var(--arrival);
    transform: translateY(calc((1 - var(--arrival)) * 5px));
  }
  .coordinates {
    color: var(--profile-muted);
    font-size: 0.7rem;
    font-weight: 500;
    line-height: 1.5;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.06em;
    margin-bottom: 1.2rem;
  }
  h3 {
    font-size: clamp(3rem, 4.8vw, 6rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.035em;
    margin: 0;
  }
  h3:lang(zh-CN) {
    font-size: clamp(2.6rem, 4.6vw, 5.7rem);
    line-height: 1.15;
  }
  .school {
    margin-top: 1rem;
    font-weight: 500;
    font-size: clamp(1rem, 1.13vw, 1.3rem);
  }
  p {
    font-size: clamp(0.98rem, 1.02vw, 1.14rem);
    line-height: 1.8;
    max-width: 30em;
    margin: 0.6rem 0 0;
    color: var(--profile-muted);
    text-wrap: pretty;
  }
  nav {
    position: relative;
    display: flex;
    width: max-content;
  }
  nav::after {
    content: "";
    position: absolute;
    inset: calc(50% - 1px) auto auto 0;
    width: 20%;
    height: 2px;
    background: var(--profile-route-current, #272e2a);
    clip-path: inset(0 3px);
    transform: translateX(calc(var(--station) * 100%));
    pointer-events: none;
  }
  nav button {
    background: none;
    border: 0;
    width: 2.25rem;
    height: 2rem;
    padding: 0 3px;
    cursor: pointer;
  }
  nav button span {
    display: block;
    height: 2px;
    background: var(--profile-route-mark, #d2d6d2);
  }
  nav button:hover span {
    background: var(--profile-route-current, #272e2a);
  }
  nav button:focus-visible {
    outline: 1px solid currentColor;
  }
  @media (max-width: 760px) {
    nav button {
      width: 2.75rem;
      height: 2.75rem;
    }
    .route-page.staged {
      top: 43svh;
    }
    h2 {
      font-size: 0.81rem;
      margin-bottom: 0.85rem;
    }
    .coordinates {
      margin-bottom: 0.65rem;
      font-size: 0.63rem;
    }
    h3,
    h3:lang(zh-CN) {
      font-size: clamp(2.7rem, 11vw, 4rem);
    }
    .school {
      margin-top: 0.65rem;
    }
    p {
      margin-top: 0.45rem;
    }
    .staged li {
      padding-bottom: 0.55rem;
    }
  }
  @media (max-height: 650px) and (min-width: 761px) {
    .route-page.staged {
      top: 22svh;
    }
  }
</style>
