<script lang="ts">
  import { tick } from "svelte";
  import { orbitDefaults, type createPianoScene } from "./pianoScene";

  export let scene: Awaited<ReturnType<typeof createPianoScene>>;
  export let zh: boolean;
  export let orbit: boolean;
  export let hidden: boolean;

  const storage = "about.piano.camera.preview";
  let values: typeof orbitDefaults = JSON.parse(
    localStorage.getItem(storage) ?? "null",
  ) ?? { ...orbitDefaults };
  let folded = false;
  let copied = false;
  let manual = "";
  let output: HTMLTextAreaElement;
  const fields = [
    {
      key: "distance",
      label: zh ? "镜头距离" : "Distance",
      min: 7,
      max: 28,
      step: 0.1,
      unit: "",
    },
    {
      key: "size",
      label: zh ? "画面大小" : "Size",
      min: 45,
      max: 350,
      step: 1,
      unit: "%",
    },
    {
      key: "pitch",
      label: zh ? "俯视角度" : "Elevation",
      min: -5,
      max: 75,
      step: 0.1,
      unit: "°",
    },
    {
      key: "offset",
      label: zh ? "上下位置" : "Vertical shift",
      min: -50,
      max: 50,
      step: 0.5,
      unit: "%",
    },
  ] as const;

  function change(patch: Partial<typeof orbitDefaults>) {
    values = { ...values, ...patch };
    localStorage.setItem(storage, JSON.stringify(values));
    copied = false;
    manual = "";
  }
  $: scene.tuneCamera(values, change);

  function reset() {
    orbit = false;
    change(orbitDefaults);
    scene.resetView();
  }

  async function copy() {
    const text = JSON.stringify(
      {
        pianoCamera: values,
        yawDegrees: scene.viewAngle(),
        viewport: [window.innerWidth, window.innerHeight],
      },
      null,
      2,
    );
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 1800);
    } catch {
      manual = text;
      await tick();
      output.select();
    }
  }
</script>

<aside
  class="camera-tuner"
  {hidden}
  aria-label={zh ? "镜头调试" : "Camera tuning"}
>
  <button
    class="heading"
    type="button"
    aria-expanded={!folded}
    on:click={() => (folded = !folded)}
  >
    <strong>{zh ? "镜头调试" : "Camera tuning"}</strong>
    <span>{folded ? (zh ? "展开" : "Open") : zh ? "收起" : "Hide"}</span>
  </button>
  {#if !folded}
    <p>
      {zh
        ? "距离控制透视，大小控制钢琴占比。向下为正。"
        : "Distance changes perspective. Size controls framing. Positive shift moves down."}
    </p>
    {#each fields as field}
      <label>
        <span>{field.label}</span>
        <input
          type="range"
          name={field.key}
          min={field.min}
          max={field.max}
          step={field.step}
          value={values[field.key]}
          on:input={(e) =>
            change({ [field.key]: e.currentTarget.valueAsNumber })}
        />
        <span class="value">{values[field.key]}{field.unit}</span>
      </label>
    {/each}
    <div class="actions">
      <button
        type="button"
        aria-pressed={orbit}
        on:click={() => (orbit = !orbit)}
      >
        {orbit ? (zh ? "暂停旋转" : "Pause orbit") : zh ? "自动旋转" : "Orbit"}
      </button>
      <button class="reset-settings" type="button" on:click={reset}
        >{zh ? "恢复默认" : "Reset"}</button
      >
      <button
        class="copy-settings"
        type="button"
        on:click={copy}
        aria-live="polite"
      >
        {copied
          ? zh
            ? "已复制 ✓"
            : "Copied ✓"
          : zh
            ? "复制参数"
            : "Copy settings"}
      </button>
    </div>
    {#if manual}
      <textarea
        bind:this={output}
        readonly
        aria-label={zh ? "手动复制参数" : "Copy manually"}
        value={manual}
      ></textarea>
    {/if}
  {/if}
</aside>

<style>
  aside {
    position: fixed;
    z-index: 20;
    left: 20px;
    bottom: 22px;
    width: min(330px, calc(100vw - 32px));
    max-height: calc(100svh - 110px);
    overflow: auto;
    box-sizing: border-box;
    padding: 10px 16px;
    border-radius: 15px;
    border: 1px solid var(--profile-rule);
    background: var(--profile-paper);
    color: var(--profile-ink);
    box-shadow: 0 6px 36px #0002;
    font-size: 13px;
    line-height: 1.45;
    pointer-events: auto;
  }
  button {
    cursor: pointer;
    font: inherit;
    border: 0;
    padding: 0;
    color: inherit;
    background: transparent;
    min-height: 36px;
  }
  .heading,
  .actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .heading {
    width: 100%;
  }
  strong {
    font-size: 16px;
  }
  p,
  .heading span {
    color: var(--profile-muted);
  }
  p {
    margin: 1px 0 8px;
    font-size: 12px;
  }
  label {
    display: grid;
    grid-template-columns: 6.4em 1fr 3.8em;
    gap: 6px;
    align-items: center;
    min-height: 35px;
  }
  input {
    width: 100%;
    min-width: 0;
    margin: 0;
    height: 30px;
    cursor: pointer;
    accent-color: var(--profile-ink);
  }
  .value {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .actions {
    margin: 8px 0 3px;
    border-top: 1px solid var(--profile-rule);
    padding-top: 10px;
  }
  .copy-settings {
    padding: 0 13px;
    border-radius: 9px;
    color: var(--profile-paper);
    background: var(--profile-ink);
  }
  textarea {
    width: 100%;
    height: 7rem;
    margin-top: 8px;
    color: inherit;
    background: transparent;
  }
  @media (max-width: 760px) {
    aside {
      left: 16px;
      bottom: max(68px, env(safe-area-inset-bottom));
      max-height: calc(100svh - 145px);
    }
  }
</style>
