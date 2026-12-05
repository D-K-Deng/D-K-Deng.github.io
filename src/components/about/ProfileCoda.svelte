<script lang="ts">
  import { tweened } from "svelte/motion";
  import { quintOut } from "svelte/easing";
  import { profilePlaces } from "./profilePlaces";

  export let zh: boolean;
  export let children: import("svelte").Snippet;
  const places = profilePlaces;
  const count = places.length;
  const themes = [
    ["#e3bda7", "#35221d"],
    ["#c3d7d4", "#153c40"],
    ["#c5cada", "#273352"],
    ["#d5c4df", "#3f294a"],
    ["#bfcebd", "#1b3a32"],
  ];
  let selected = count - 1;
  let target = selected;
  const position = tweened(target);
  export let turned = false;
  export let magnified = false;
  $: city = places[selected];
  $: art = "/image/studies/postcard-" + city.image + ".webp";
  let drag:
    | { x: number; y: number; value: number; span: number; moving: boolean }
    | undefined;
  let flipButton: HTMLButtonElement;
  $: lang = zh ? 0 : 1;

  function choose(index: number) {
    const distance = (index - selected + count) % count;
    target += distance > count / 2 ? distance - count : distance;
    selected = (index + count) % count;
    position.set(target, {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 680,
      easing: quintOut,
    });
  }

  function key(event: KeyboardEvent, index: number) {
    const choices: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in choices)) return;
    event.preventDefault();
    choose(choices[event.key]);
    flipButton.focus({ preventScroll: true });
  }

  function arrange(index: number, value: number) {
    // Interpolate along the five slots so a card travels behind the central one
    // when it crosses from one end of the fan to the other.
    const cursor = (((index - value) % count) + count) % count;
    const from = Math.floor(cursor);
    const to = (from + 1) % count;
    const mix = (slots: readonly number[]) =>
      slots[from] + (slots[to] - slots[from]) * (cursor - from);
    const depth = mix([0, 1, 2, 2, 1]);
    return [
      `--x:${mix([0, 0.564, 0.746, -0.746, -0.564])}`,
      `--mobile-x:${mix([0, 0.5, 1.5, -1.5, -0.5])}`,
      `--show:${Math.min(depth, 1)}`,
      `--shift:${mix([0, 17, 15, -15, -17])}%`,
      `--scale:${mix([1, 1, 0.87, 0.87, 1])}`,
      `--roll:${mix([0, 3, 7, -7, -3])}deg`,
      `z-index:${100 - Math.round(35 * depth)}`,
      `--wash:${themes[index][0]}`,
      `--ink:${themes[index][1]}`,
    ].join(";");
  }
  function startSwipe(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    const scene = event.currentTarget as HTMLElement;
    const width =
      scene.querySelector<HTMLElement>(".postcard-slot")!.offsetWidth;
    drag = {
      x: event.clientX,
      y: event.clientY,
      value: $position,
      span: Math.max(100, width * 0.7),
      moving: false,
    };
  }
  function moveSwipe(event: PointerEvent) {
    if (!drag || !event.isPrimary) return;
    const dx = event.clientX - drag.x;
    if (!drag.moving) {
      if (
        Math.abs(dx) < 8 ||
        Math.abs(dx) < Math.abs(event.clientY - drag.y) * 1.3
      )
        return;
      drag.moving = true;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      position.set(drag.value - Math.max(-1, Math.min(1, dx / drag.span)), {
        duration: 0,
      });
  }
  function endSwipe(event: PointerEvent) {
    if (drag?.moving) {
      const dx = event.clientX - drag.x;
      choose(
        Math.abs(dx) > 38 && event.type !== "pointercancel"
          ? selected - Math.sign(dx)
          : selected,
      );
    }
    drag = undefined;
  }
</script>

<div
  class="deck"
  style:--wash={themes[selected][0]}
  style:--ink={themes[selected][1]}
>
  <div
    class="wings"
    role="group"
    aria-label={zh ? "旅途明信片" : "Travel postcards"}
    on:pointerdown={startSwipe}
    on:pointermove={moveSwipe}
    on:pointerup={endSwipe}
    on:pointercancel={endSwipe}
  >
    {#each places as place, index (place.image)}
      <button
        type="button"
        class="postcard-slot"
        data-city={place.image}
        style={arrange(index, $position)}
        aria-label={place.name[lang]}
        aria-pressed={index === selected}
        tabindex={index === selected ? -1 : 0}
        on:click={(event) => {
          choose(index);
          if (event.detail === 0) flipButton.focus({ preventScroll: true });
        }}
        on:keydown={(event) => key(event, index)}
      >
        <img
          draggable="false"
          loading="lazy"
          src={"/image/studies/postcard-" + place.image + ".webp"}
          alt=""
        />
        <span>{place.name[lang]}</span>
      </button>
    {/each}
  </div>
  <div class="letter">
    <div id="postcard-faces" class="postcard" class:turned>
      <div class="face front" inert={turned} aria-hidden={turned}>
        {@render children()}
        <div class="print" class:faded={magnified}>
          {#key city.image}
            <div class="greeting" aria-live="polite">
              <span>{zh ? "寄自" : "From"}</span>
              <h2>{city.name[lang]}</h2>
            </div>
            <div class="postage">
              <div class="stamp">
                <img src={art} alt={city.landmark[lang]} />
              </div>
              {@render cancellation()}
            </div>
          {/key}
          <img
            class="autograph"
            src="/image/studies/studio-signature.webp"
            alt={zh ? "邓兆文的签名" : "Zhaowen Deng’s signature"}
            loading="lazy"
          />
        </div>
      </div>
      <div class="face back" inert={!turned} aria-hidden={!turned}>
        <div class="illustration">
          <img src={art} alt="" loading="lazy" />
          <strong>{city.landmark[lang]}</strong>
          <span>{city.name[lang]}</span>
        </div>
        <div class="address">
          <div class="postage">
            <div class="stamp octopus">
              <img
                src="/image/studies/postcard-octopus.webp"
                alt=""
                loading="lazy"
              />
            </div>
            {@render cancellation()}
          </div>
          <a href="mailto:d2862162699@gmail.com">
            {zh ? "写一封回信" : "Write back"} ↗
            <span>d2862162699@<wbr />gmail.com</span>
          </a>
          <img
            class="autograph"
            src="/image/studies/studio-signature.webp"
            alt={zh ? "邓兆文的签名" : "Zhaowen Deng’s signature"}
            loading="lazy"
          />
        </div>
      </div>
    </div>
    <button
      class="flip"
      bind:this={flipButton}
      on:keydown={(event) => key(event, selected)}
      class:overKeys={magnified && !turned}
      type="button"
      aria-pressed={turned}
      aria-controls="postcard-faces"
      on:click={() => (turned = !turned)}
    >
      <svg
        viewBox="0 0 24 20"
        fill="none"
        stroke="currentColor"
        stroke-width="1.35"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m5 5 13-1 1 9-13 1zM3 11c-3 4 4 7 11 6m-3-2 3 2-2 2" />
      </svg>
      {turned
        ? zh
          ? "回到钢琴"
          : "Back to piano"
        : zh
          ? "翻面回信"
          : "Flip to write back"}
    </button>
  </div>
</div>

{#snippet cancellation()}
  <svg
    class="postmark"
    viewBox="0 0 116 50"
    fill="none"
    stroke="currentColor"
    stroke-width="1.1"
    aria-hidden="true"
  >
    <circle cx="24" cy="25" r="19" /><circle
      cx="24"
      cy="25"
      r="15.5"
      stroke-dasharray="32 4 39 22"
    />
    {#each [0, 6, 12, 18] as y}
      <path
        d="M44 16C57 7 68 20 81 14S99 8 114 13"
        transform={"translate(0 " + y + ")"}
      />
    {/each}
  </svg>
{/snippet}

<style>
  .deck {
    --card-w: min(54vw, 105svh, 72rem);
    --card-h: min(calc(var(--card-w) * 0.64), 60svh);
    --stock: color-mix(in srgb, var(--profile-paper) 96%, #b89d65);
    --tint: color-mix(in srgb, var(--wash) 24%, var(--stock));
    width: var(--card-w);
    height: var(--card-h);
    margin-inline: auto;
    position: relative;
    isolation: isolate;
    container-type: inline-size;
  }
  button {
    border: 0;
    padding: 0;
    font: inherit;
    cursor: pointer;
    color: inherit;
    background: transparent;
  }
  .wings {
    position: absolute;
    inset: 0;
    touch-action: pan-y pinch-zoom;
    user-select: none;
    isolation: isolate;
  }
  .postcard-slot,
  .face {
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--profile-ink) 11%, transparent);
    border-radius: 3px;
    box-shadow:
      0 2px 4px #1f201817,
      0 16px 34px -18px #191e2340,
      0 40px 64px -42px #191e2338;
  }
  .postcard-slot {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 32%;
    height: 63%;
    transform: translate(-50%, -50%) translateX(calc(var(--x) * 312.5%))
      rotate(var(--roll)) scale(var(--scale));
    background: color-mix(in srgb, var(--wash) 64%, #fbf8ef);
    color: var(--ink);
    border: clamp(5px, 0.68cqw, 10px) solid var(--stock);
    outline: 1px solid color-mix(in srgb, var(--profile-ink) 10%, transparent);
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2cqw;
  }
  .postcard-slot img,
  .postcard-slot span {
    transform: translateX(var(--shift));
    width: 100%;
  }
  .postcard-slot img {
    height: 14cqw;
    object-fit: contain;
    box-sizing: border-box;
    padding-inline: 23%;
    transition: scale 0.32s;
  }
  .postcard-slot:hover img {
    scale: 1.05;
  }
  .postcard-slot span {
    font-size: clamp(14px, 2.05cqw, 23px);
    font-weight: 500;
  }
  .postcard-slot[aria-pressed="true"] {
    pointer-events: none;
  }
  .letter {
    position: absolute;
    inset: 0;
    perspective: 100rem;
    z-index: 1;
    pointer-events: none;
  }
  .postcard {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    transition: transform 0.72s cubic-bezier(0.42, 0.04, 0.16, 1);
  }
  .postcard.turned {
    transform: rotateY(180deg);
  }
  .face {
    position: absolute;
    inset: 0;
    overflow: hidden;
    backface-visibility: hidden;
    background: var(--stock);
    pointer-events: auto;
  }
  .face[inert] {
    pointer-events: none;
  }
  .front {
    background:
      radial-gradient(ellipse at 50% 35%, var(--stock), transparent 76%),
      var(--tint);
    border: clamp(6px, 1cqw, 12px) solid var(--stock);
    outline: 1px solid color-mix(in srgb, var(--profile-ink) 11%, transparent);
    transition: background-color 0.6s;
  }
  .face::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: url("./paper-grain.webp") repeat;
    background-size: 360px;
    mix-blend-mode: multiply;
    opacity: 0.085;
  }
  .print {
    position: absolute;
    inset: 0;
    pointer-events: none;
    transition: opacity 0.25s;
  }
  .print.faded {
    opacity: 0;
  }
  .greeting {
    position: absolute;
    top: 6%;
    left: 4%;
    animation: ink 0.44s ease-out;
  }
  .greeting span {
    font-size: clamp(14px, 1.9cqw, 22px);
  }
  :global(html.dark) .greeting,
  :global(html.dark) .flip:not(.overKeys) {
    text-shadow: 0 1px 3px #000b, 0 0 10px #0007;
  }
  h2 {
    margin: 0;
    font-size: clamp(26px, 4.6cqw, 55px);
    font-weight: 600;
    letter-spacing: -0.055em;
    line-height: 1.12;
  }
  h2:lang(zh-CN) {
    letter-spacing: -0.03em;
    margin-top: 0.14em;
  }
  .autograph {
    width: 19%;
    height: auto;
    display: block;
  }
  .print .autograph {
    position: absolute;
    bottom: 5%;
    left: 4%;
  }
  :global(html.dark) .autograph {
    content: url("/image/studies/studio-signature-dark.webp");
  }
  .postage {
    position: absolute;
    right: 4%;
    top: 6%;
    width: 10%;
    animation: ink 0.44s ease-out;
  }
  .stamp {
    padding: 9%;
    transform: rotate(6deg);
    background: #fdf9ec;
    mask:
      linear-gradient(#000 0 0) center / calc(100% - 5px) calc(100% - 5px)
        no-repeat,
      radial-gradient(
          circle at 2.5px 2.5px,
          transparent 1.65px,
          #000 2px
        ) -2.5px -2.5px /
        5px 5px;
  }
  .stamp img {
    display: block;
    box-sizing: border-box;
    width: 100%;
    aspect-ratio: 0.85;
    object-fit: contain;
    padding: 6%;
    border: 1px solid #24262630;
    background: var(--wash);
  }
  .octopus img {
    background: #e9dff0;
  }
  .postmark {
    position: absolute;
    width: 148%;
    right: 52%;
    top: 54%;
    transform: rotate(-11deg);
    color: var(--profile-muted);
    opacity: 0.76;
  }
  .flip {
    position: absolute;
    bottom: 4%;
    right: 4%;
    display: flex;
    align-items: center;
    gap: 0.5em;
    min-height: 44px;
    font-size: clamp(13px, 1.55cqw, 17px);
    pointer-events: auto;
  }
  .flip svg {
    width: 1.4em;
  }
  .flip.overKeys {
    padding-inline: 12px;
    border-radius: 24px;
    background: color-mix(in srgb, var(--profile-paper) 93%, transparent);
    box-shadow: 0 2px 15px #0002;
  }
  .flip:hover,
  .address a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .back {
    transform: rotateY(180deg);
    background:
      radial-gradient(
        ellipse at 24% 42%,
        color-mix(in srgb, var(--wash) 10%, transparent),
        transparent 78%
      ),
      var(--stock);
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 4%;
    gap: 4%;
  }
  .illustration {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 5%;
    text-align: center;
    min-height: 0;
  }
  .illustration img {
    width: 85%;
    height: 58%;
    object-fit: contain;
    margin-bottom: 6%;
  }
  .illustration strong {
    font-size: clamp(19px, 2.8cqw, 34px);
    line-height: 1.1;
    text-wrap: balance;
  }
  .illustration span {
    margin-top: 0.55rem;
    color: var(--profile-muted);
  }
  .address {
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 5%;
  }
  .address a {
    font-size: clamp(18px, 2.8cqw, 34px);
    color: inherit;
    text-decoration: none;
    width: fit-content;
    max-width: 100%;
  }
  .address a span {
    display: block;
    font-size: clamp(13px, 1.85cqw, 22px);
    color: var(--profile-muted);
    overflow-wrap: anywhere;
    padding: 0.4em 0;
    border-bottom: 1px solid var(--profile-rule);
  }
  .address .autograph {
    width: 48%;
  }
  .deck :is(a, button):focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  @keyframes ink {
    from {
      opacity: 0;
      translate: 0 6px;
    }
  }
  @media (max-width: 760px) {
    .deck {
      --card-w: min(91vw, 31rem);
      --card-h: clamp(300px, 48svh, 510px);
      height: calc(var(--card-h) + var(--card-w) * 0.29);
      margin-bottom: 0;
    }
    .letter {
      bottom: auto;
      height: var(--card-h);
    }
    .wings {
      top: calc(var(--card-h) + 12px);
      bottom: auto;
      height: 24cqw;
    }
    .postcard-slot {
      width: 23%;
      height: 100%;
      transform: translate(-50%, -50%) translateX(calc(var(--mobile-x) * 111%));
      gap: 0;
      border-width: 3px;
      opacity: var(--show);
    }
    .postcard-slot img,
    .postcard-slot span {
      transform: none;
    }
    .postcard-slot img {
      height: 15cqw;
      padding-inline: 10%;
    }
    .postcard-slot span {
      font-size: clamp(11px, 3cqw, 14px);
    }
    .postcard-slot[aria-pressed="true"] {
      visibility: hidden;
    }
    .postage {
      width: 15%;
      top: 4%;
      right: 5%;
    }
    .greeting {
      top: 4%;
      left: 5%;
      display: flex;
      align-items: baseline;
      gap: 0.4rem;
    }
    .greeting h2 {
      margin: 0;
      font-size: clamp(20px, 6cqw, 28px);
    }
    .print .autograph {
      width: 26%;
      bottom: 5%;
    }
    .flip {
      bottom: 2%;
      right: 5%;
    }
    .back {
      grid-template-columns: 1fr;
      grid-template-rows: 50% auto;
      gap: 0;
    }
    .illustration {
      align-items: flex-start;
      padding: 6%;
    }
    .illustration img {
      height: 64%;
      width: 55%;
      margin-bottom: 2%;
      object-position: left;
    }
    .illustration strong {
      font-size: 17px;
    }
    .illustration span {
      display: none;
    }
    .address {
      justify-content: flex-start;
      padding: 6% 4% 0;
      gap: 6%;
    }
    .address .autograph {
      width: 27%;
    }
    .address a span {
      font-size: 14px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .postcard,
    .print,
    .front,
    .postcard-slot img {
      transition: none;
    }
    .greeting,
    .postage {
      animation: none;
    }
  }
</style>
