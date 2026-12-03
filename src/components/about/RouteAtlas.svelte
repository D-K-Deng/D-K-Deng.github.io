<script lang="ts">
  import { onMount } from "svelte";
  import poster from "./atlas-poster.webp?url";
  import kunshan from "./atlas-kunshan.webp?url";
  import durham from "./atlas-durham.webp?url";
  import guangzhou from "./atlas-guangzhou.webp?url";
  import hanover from "./atlas-hanover.webp?url";
  import { atlasView, mountAtlas, stations } from "./atlasProjection";

  let { progress = 0, zh = false }: { progress?: number; zh?: boolean } =
    $props();
  const id = $props.id();
  let canvas: HTMLCanvasElement;
  let ready = $state(false);
  let reduced = $state(false);
  let driver: ReturnType<typeof mountAtlas>;
  const posters = [poster, kunshan, durham, guangzhou, hanover];
  let animated = $derived(ready && !reduced);
  let view = $derived(
    atlasView(animated ? progress : Math.round(progress * 4) / 4),
  );
  let station = $derived(stations[view.index]);
  let anchor = $derived(view.pins[view.index]);
  const ticks = Array.from({ length: 73 }, (_, i) => i);

  $effect(() => {
    const yaw = view.yaw;
    if (animated) driver?.draw(yaw);
  });

  onMount(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reduced = preference.matches;
      if (!reduced && !driver) {
        driver = mountAtlas(canvas, () => {
          ready = true;
        });
      }
    };
    sync();
    preference.addEventListener("change", sync);
    return () => {
      preference.removeEventListener("change", sync);
      driver?.destroy();
    };
  });
</script>

<div
  class="atlas"
  role="img"
  aria-label={zh
    ? "从成都经昆山、达勒姆、广州到汉诺威的求学路线"
    : "Academic route from Chengdu through Kunshan, Durham and Guangzhou to Hanover"}
>
  <div class="sphere">
    <img src={animated ? poster : posters[view.index]} alt="" width="700" height="700" />
    <canvas bind:this={canvas} class:ready={animated}></canvas>
  </div>
  <svg viewBox="0 0 640 540" class="engraving" aria-hidden="true">
    <defs>
      <linearGradient
        id={id + "-brass"}
        x1="0"
        y1="0"
        x2=".85"
        y2="1"
        gradientUnits="objectBoundingBox"
      >
        <stop stop-color="#957457" />
        <stop offset=".21" stop-color="#dfc396" />
        <stop offset=".47" stop-color="#8d7255" />
        <stop offset=".65" stop-color="#b99870" />
        <stop offset=".91" stop-color="#776450" />
        <stop offset="1" stop-color="#b99b73" />
      </linearGradient>
      <linearGradient id={id + "-tracer"} x2="1" y2="1">
        {#each [0, 1] as shade}
          <stop offset={shade} stop-color={`color-mix(in srgb, ${stations[view.leg].colors[shade]} ${100 * (1 - view.t)}%, ${stations[view.leg + 1].colors[shade]})`} />
        {/each}
      </linearGradient>
    </defs>
    <circle
      cx="320"
      cy="270"
      r="212.2"
      fill="none"
      stroke="#ccbe9c"
      stroke-opacity=".52"
      stroke-width=".7"
    />
    <g transform="rotate(8 320 270)">
      <path
        d="M320 40 A230 230 0 0 0 320 500 L320 489 A219 219 0 0 1 320 51 Z"
        fill={"url(#" + id + "-brass)"}
        stroke="#332c25"
        stroke-width=".7"
      />
      <path
        d="M320 41.6 A228.4 228.4 0 0 0 320 498.4"
        fill="none"
        stroke="#f2d5aa"
        stroke-opacity=".76"
        stroke-width=".85"
      />
      <path
        d="M320 50 A220 220 0 0 0 320 490"
        fill="none"
        stroke="#423b32"
        stroke-width="1"
      />
      {#each ticks as i}
        <path
          d={i % 6 === 0 ? "M320 42v6" : "M320 43v2.5"}
          transform={"rotate(" + -i * 2.5 + " 320 270)"}
          stroke="#493e32"
          stroke-width={i % 6 === 0 ? 1.3 : 0.7}
        />
      {/each}
      <g fill={"url(#" + id + "-brass)"} stroke="#635342" stroke-width=".7">
        <rect x="317" y="45" width="6" height="14" rx="1" />
        <rect x="315" y="53" width="10" height="3" rx="1" />
        <rect x="317" y="481" width="6" height="14" rx="1" />
        <rect x="315" y="484" width="10" height="3" rx="1" />
      </g>
    </g>
    <path
      d={view.route}
      fill="none"
      stroke="#f2d9af"
      stroke-width="1.1"
      stroke-opacity=".65"
      stroke-dasharray="2.2 3.8"
    />
    <path
      d={view.complete}
      fill="none"
      stroke="#654c32"
      stroke-width="3.2"
      stroke-opacity=".48"
    />
    <path
      d={view.complete}
      fill="none"
      stroke="#f7d39d"
      stroke-width="1.7"
      stroke-linecap="round"
    />
    {#each view.pins as pin, index}
      {#if pin.visible}
        <circle
          cx={pin.x}
          cy={pin.y}
          r="3.6"
          fill={stations[index].colors[0]}
          stroke="#f2e1c6"
          stroke-width="1.2"
        />
      {/if}
    {/each}
    <g transform={"translate(" + view.traveler.x + " " + view.traveler.y + ")"}>
      <circle r="7.6" fill="#162d31" fill-opacity=".4" />
      <circle
        r="5.5"
        fill={"url(#" + id + "-tracer)"}
        stroke="#fff0d4"
        stroke-width="1.5"
      />
      <circle cx="-1.5" cy="-1.6" r="1.1" fill="#fff0d4" fill-opacity=".74" />
    </g>
    {#if view.nearStation && anchor.visible}
      <g transform={"translate(" + anchor.x + " " + anchor.y + ")"}>
        <path
          d={view.index === 2 ? "m7 4 14 13h12" : "m7 -4 14 -13h12"}
          stroke="#362c23"
          stroke-width=".95"
          fill="none"
        />
        <text x="37" y={view.index === 2 ? 21 : -13.5} class="city-name"
          >{zh ? station.zh : station.en}</text
        >
      </g>
    {/if}
  </svg>
</div>

<style>
  .atlas {
    width: 100%;
    aspect-ratio: 640 / 540;
    position: relative;
    isolation: isolate;
    pointer-events: none;
  }
  .sphere {
    position: absolute;
    left: 16.875%;
    top: 10.74074%;
    width: 66.25%;
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow: 11px 25px 46px -13px #04090780;
  }
  .sphere img,
  .sphere canvas,
  .engraving {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .sphere canvas {
    opacity: 0;
  }
  .sphere canvas.ready {
    opacity: 1;
  }
  .city-name {
    font-family: "Times New Roman", "Songti SC", "SimSun", serif;
    font-size: 13.5px;
    font-weight: 500;
    letter-spacing: 0.045em;
    fill: #202c29;
    stroke: #e7dbc1;
    stroke-width: 2.2px;
    stroke-linejoin: round;
    paint-order: stroke;
  }
</style>
