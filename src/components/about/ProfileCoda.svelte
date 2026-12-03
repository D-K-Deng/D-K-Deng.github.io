<script lang="ts">
  import { tweened } from "svelte/motion";
  import { quintOut } from "svelte/easing";
  import { profilePlaces } from "./profilePlaces";

  export let zh: boolean;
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
  let turned = false;
  let drag:
    | { x: number; y: number; value: number; span: number; moving: boolean }
    | undefined;
  const cardButtons: HTMLButtonElement[] = [];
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
    cardButtons[selected].focus({ preventScroll: true });
  }

  function arrange(index: number, value: number) {
    // Interpolate along the five slots so a card travels behind the central one
    // when it crosses from one end of the fan to the other.
    const cursor = (((index - value) % count) + count) % count;
    const from = Math.floor(cursor);
    const to = (from + 1) % count;
    const mix = (slots: readonly number[]) =>
      slots[from] + (slots[to] - slots[from]) * (cursor - from);
    const x = mix([0, 0.68, 1.09, -1.09, -0.68]);
    const depth = mix([0, 1, 2, 2, 1]);
    const side = mix([0, 1, 1, -1, -1]);
    // On a narrow screen, two real cards sit above the selected one and two below.
    const mobileX = mix([0, -0.28, 0.28, -0.28, 0.28]);
    const mobileY = mix([0, 0.83, 0.83, -0.83, -0.83]);
    const preview = Math.min(depth, 1);
    return [
      `--x:${x}`,
      `--depth:${depth}`,
      `--preview:${preview}`,
      `--scale:${mix([1, 0.71, 0.5, 0.5, 0.71])}`,
      `--yaw:${-x * 14}deg`,
      `--roll:${side * (depth + 1.8)}deg`,
      `--mobile-x:${mobileX}`,
      `--mobile-y:${mobileY}`,
      `--art-x:${Math.min(side, 0) * 61}%`,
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
      span: width * 0.7,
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

<div class="coda">
  <div
    class="card-scene"
    id="postcard-faces"
    role="group"
    aria-label={zh ? "旅途明信片" : "Travel postcards"}
    on:pointerdown={startSwipe}
    on:pointermove={moveSwipe}
    on:pointerup={endSwipe}
    on:pointercancel={endSwipe}
  >
    {#each places as place, index (place.image)}
      {@const active = index === selected}
      {@const picture = !active || turned}
      <div
        class="postcard-slot"
        data-active={active}
        data-city={place.image}
        class:right-wing={Math.sin(((index - selected) * Math.PI * 2) / count) >
          0}
        style={arrange(index, $position)}
      >
        <div class="postcard" class:turned={picture}>
          <div
            class="face address-side"
            inert={!active || picture}
            aria-hidden={!active || picture}
          >
            <div class="signoff">
              <h2>
                {zh ? "寄自" : "From"}<br />{place.name[lang]}{zh ? "" : "."}
              </h2>
              <img
                class="autograph"
                src="/image/studies/studio-signature.webp"
                alt={zh ? "邓兆文的签名" : "Zhaowen Deng’s signature"}
                loading="lazy"
              />
            </div>
            <div class="address">
              <div class="postage" aria-hidden="true">
                <div class="stamp">
                  <div class="stamp-ink">
                    <img
                      src="/image/studies/postcard-octopus.webp"
                      alt=""
                      loading="lazy"
                    />
                  </div>
                </div>
                <svg
                  class="postmark"
                  viewBox="0 0 116 50"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.1"
                >
                  <circle cx="24" cy="25" r="19" /><circle
                    cx="24"
                    cy="25"
                    r="15.5"
                    stroke-dasharray="32 4 39 22"
                  />
                  {#each [0, 6, 12, 18] as y}<path
                      d="M44 16C57 7 68 20 81 14S99 8 114 13"
                      transform={"translate(0 " + y + ")"}
                    />{/each}
                </svg>
              </div>
              <a class="reply" href="mailto:d2862162699@gmail.com"
                ><span>{zh ? "回信" : "Write back"} ↗</span><span class="email"
                  >d2862162699@<wbr />gmail.com</span
                ></a
              >
            </div>
          </div>
          <div
            class="face picture-side"
            inert={!active || !picture}
            aria-hidden={!active || !picture}
          >
            <div class="picture-border">
              <div class="legend">
                <span
                  >{place.image === "hanover"
                    ? place.school[lang]
                    : place.name[lang]}</span
                ><strong>{place.landmark[lang]}</strong>
              </div>
              <img
                class="souvenir"
                src={"/image/studies/postcard-" + place.image + ".webp"}
                alt=""
                loading="lazy"
                draggable="false"
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          class="card-choice"
          class:peek={!active}
          bind:this={cardButtons[index]}
          aria-label={place.name[lang]}
          aria-pressed={active}
          on:click={() => choose(index)}
          on:keydown={(event) => key(event, index)}
        ></button>
      </div>
    {/each}
  </div>
  <div class="controls">
    <div class="card-actions">
      <button
        type="button"
        class="flip"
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
          ><path d="m5 5 13-1 1 9-13 1z" /><path
            d="M3 11c-3 4 4 7 11 6m-3-2 3 2-2 2"
          /></svg
        >
        {zh ? "翻转明信片" : "Turn the postcard over"}
      </button>
      <a data-no-swup href="#profile"
        >{zh ? "回到开头" : "Back to the start"} ↑</a
      >
    </div>
  </div>
</div>

<style>
  .coda {
    --card-w: min(48rem, 36vw, 90svh);
    --stock: color-mix(in srgb, var(--profile-paper) 97%, #a59268);
    width: 100%;
    color: var(--profile-ink);
    padding-block: clamp(2rem, 5svh, 5rem) max(7rem, 12svh);
    overflow: clip;
  }
  .card-scene {
    position: relative;
    isolation: isolate;
    display: grid;
    place-items: center;
    height: calc(var(--card-w) / 1.83 + 3rem);
    touch-action: pan-y pinch-zoom;
    user-select: none;
  }
  .postcard-slot {
    grid-area: 1/1;
    width: var(--card-w);
    aspect-ratio: 1.83;
    position: relative;
    perspective: 80rem;
    transform: translate3d(calc(var(--x) * 100%), calc(var(--depth) * -6%), 0)
      perspective(85rem) rotateY(var(--yaw)) rotateZ(var(--roll))
      scale(var(--scale));
  }
  .postcard {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    transition: transform 0.65s cubic-bezier(0.4, 0.02, 0.16, 1);
  }
  .postcard.turned {
    transform: rotateY(180deg);
  }
  .face {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    overflow: hidden;
    backface-visibility: hidden;
    border: 1px solid var(--profile-rule);
    border-radius: 2px;
    background: var(--stock);
    box-shadow:
      0 1px 3px #19251a18,
      0 15px 26px -18px #19251a44,
      0 30px 50px -37px #19251a58;
  }
  .address-side {
    display: grid;
    grid-template-columns: 1.06fr 1fr;
    padding: 5% 5.5%;
  }
  .signoff,
  .address {
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .signoff {
    padding-right: 6%;
    container-type: inline-size;
  }
  h2 {
    font-size: min(20cqi, 4.7rem);
    letter-spacing: -0.063em;
    line-height: 0.99;
    margin: 0;
    font-weight: 600;
  }
  h2:lang(zh-CN) {
    line-height: 1.13;
    letter-spacing: -0.055em;
  }
  .autograph {
    display: block;
    width: 77%;
    max-width: 13rem;
    height: auto;
  }
  :global(html.dark) .autograph {
    content: url("/image/studies/studio-signature-dark.webp");
  }
  .address {
    border-left: 1px solid var(--profile-rule);
    padding-left: 9%;
  }
  .postage {
    position: relative;
    align-self: flex-end;
    width: 33%;
  }
  .stamp {
    padding: 8%;
    transform: rotate(4deg);
    background: #d2c1df;
    mask:
      linear-gradient(#000 0 0) center / calc(100% - 5px) calc(100% - 5px)
        no-repeat,
      radial-gradient(
          circle at 2.5px 2.5px,
          transparent 1.7px,
          #000 2.1px
        ) -2.5px -2.5px /
        5px 5px;
  }
  .stamp-ink {
    aspect-ratio: 0.85;
    display: grid;
    place-items: center;
    background: #f6edf8;
    border: 1px solid #9981a7;
  }
  .stamp img {
    width: 87%;
  }
  .postmark {
    position: absolute;
    width: 140%;
    top: 50%;
    right: 50%;
    transform: rotate(-10deg);
    color: var(--profile-muted);
  }
  .reply {
    display: grid;
    align-content: end;
    width: fit-content;
    max-width: 100%;
    min-height: 44px;
    gap: 0.3rem;
    padding-bottom: 0.45rem;
    border-bottom: 1px solid var(--profile-rule);
    color: inherit;
    text-decoration: none;
    font-size: clamp(0.88rem, 1.04vw, 1.06rem);
    user-select: text;
  }
  .email {
    color: var(--profile-muted);
    overflow-wrap: anywhere;
  }
  .picture-side {
    padding: 2%;
    transform: rotateY(180deg);
  }
  .picture-border {
    height: 100%;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: 41% 59%;
    align-items: center;
    padding: 3% 4%;
    background: color-mix(in srgb, var(--wash) 49%, #f5f3e9);
    color: var(--ink);
  }
  .legend {
    display: grid;
    gap: 0.55rem;
    align-content: center;
    padding-inline-start: 5%;
  }
  .legend span {
    font-size: clamp(0.78rem, 1.03vw, 1rem);
  }
  .legend strong {
    font-weight: 600;
    font-size: clamp(1.6rem, 3.15vw, 3.4rem);
    line-height: 1.04;
    letter-spacing: -0.04em;
    text-wrap: balance;
  }
  .legend strong:lang(zh-CN) {
    line-height: 1.18;
  }
  .souvenir {
    width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .card-choice {
    position: absolute;
    inset: 0;
    border: none;
    background: none;
    cursor: pointer;
  }
  .card-choice[aria-pressed="true"] {
    pointer-events: none;
  }
  :global(html.dark) .picture-border {
    background: color-mix(in srgb, var(--wash) 18%, #161b20);
    color: color-mix(in srgb, var(--wash) 50%, white);
  }
  .controls {
    margin-inline: auto;
    width: var(--card-w);
  }
  .controls button,
  .controls a {
    font: inherit;
    color: var(--profile-muted);
    cursor: pointer;
    background: none;
    border: 0;
    text-decoration: none;
    min-height: 44px;
  }
  .card-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 0.6rem;
  }
  .card-actions a,
  .card-actions button {
    display: inline-flex;
    align-items: center;
    padding: 0;
    gap: 0.45rem;
    font-size: 0.92rem;
  }
  .flip svg {
    width: 1.35em;
  }
  .controls :is(a, button):hover {
    color: var(--profile-ink);
  }
  .coda :is(a, button):focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }
  @media (min-width: 761px) {
    .legend {
      opacity: calc(1 - var(--preview));
    }
    .souvenir {
      transform: translate(var(--art-x), calc(-6% * var(--preview)))
        scale(calc(1 - 0.12 * var(--preview)));
    }
    .peek::after {
      content: attr(aria-label);
      position: absolute;
      bottom: 10%;
      left: 8%;
      color: var(--ink);
      font-size: clamp(1.5rem, 1.8vw, 1.9rem);
      font-weight: 500;
      opacity: clamp(0, calc((var(--depth) - 0.12) * 5), 1);
    }
    .right-wing .peek::after {
      left: auto;
      right: 8%;
    }
    :global(html.dark) .peek::after {
      color: color-mix(in srgb, var(--wash) 50%, white);
    }
  }
  @media (max-width: 760px) {
    .coda {
      --card-w: min(83vw, 31rem, 59svh);
      padding-block: 2rem max(5rem, 9svh);
    }
    .card-scene {
      height: calc(var(--card-w) / 1.34 * 2.22 + 0.75rem);
    }
    .postcard-slot {
      aspect-ratio: 1.34;
      transform: translate3d(
          calc(var(--mobile-x) * 100%),
          calc(var(--mobile-y) * 100%),
          0
        )
        rotate(calc(var(--mobile-x) * 9deg))
        scale(calc(1 - var(--preview) * 0.5));
    }
    .controls {
      width: min(calc(100% - 2 * var(--gutter)), 34rem);
    }
    .picture-border {
      grid-template-columns: 42% 58%;
      padding: 1% 3%;
    }
    .legend {
      gap: 0.35rem;
    }
    .legend strong {
      font-size: clamp(1.2rem, 4.8vw, 2.1rem);
    }
    .address-side {
      padding: 6% 5%;
      grid-template-columns: 0.96fr 1.04fr;
    }
    .postcard-slot[data-active="false"] .legend {
      display: none;
    }
    .postcard-slot[data-active="false"] .picture-border {
      display: grid;
      grid-template-columns: 1fr;
      place-items: center;
      padding: 2% 4% 12%;
    }
    .postcard-slot[data-active="false"] .souvenir {
      height: 100%;
      width: 86%;
      min-height: 0;
    }
    .peek::after {
      content: attr(aria-label);
      position: absolute;
      inset: auto 4% 5%;
      color: var(--ink);
      text-align: center;
      font-size: 1.6rem;
      font-weight: 500;
    }
    :global(html.dark) .peek::after {
      color: color-mix(in srgb, var(--wash) 50%, white);
    }
    .address {
      padding-left: 7%;
    }
    .reply {
      font-size: 0.86rem;
    }
    .postage {
      width: 43%;
    }
    .card-actions a,
    .card-actions button {
      font-size: 0.85rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .postcard {
      transition: none;
    }
  }
</style>
