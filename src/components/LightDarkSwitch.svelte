<script lang="ts">
  import { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "@constants/constants.ts";
  import I18nKey from "@i18n/i18nKey";
  import { i18n } from "@i18n/translation";
  import Icon from "@iconify/svelte";
  import {
    applyThemeToDocument,
    getStoredTheme,
    setTheme,
  } from "@utils/setting-utils.ts";
  import { onMount } from "svelte";
  import type { LIGHT_DARK_MODE } from "@/types/config.ts";

  let { locale = "en" }: { locale?: string } = $props();
  const modeLabel = $derived(
    locale.toLowerCase().replace("_", "-").startsWith("zh")
      ? "明暗模式"
      : "Light and dark mode",
  );

  const seq: LIGHT_DARK_MODE[] = [LIGHT_MODE, DARK_MODE, AUTO_MODE];
  let mode: LIGHT_DARK_MODE = $state(AUTO_MODE);

  onMount(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    function readPreference() {
      mode = getStoredTheme();
      applyThemeToDocument(mode);
    }
    function followSystem() {
      if (mode === AUTO_MODE) applyThemeToDocument(mode);
    }
    function onStorage(event: StorageEvent) {
      if (event.key === "theme") readPreference();
    }
    readPreference();
    system.addEventListener("change", followSystem);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", readPreference);
    return () => {
      system.removeEventListener("change", followSystem);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", readPreference);
    };
  });

  function switchScheme(newMode: LIGHT_DARK_MODE) {
    mode = newMode;
    setTheme(newMode);
  }

  function toggleScheme() {
    let i = 0;
    for (; i < seq.length; i++) {
      if (seq[i] === mode) {
        break;
      }
    }
    switchScheme(seq[(i + 1) % seq.length]);
  }

</script>

<!-- z-50 make the panel higher than other float panels -->
<div
  class="light-dark-control relative z-50"
  role="group"
  aria-label={modeLabel}
>
  <button
    aria-label={modeLabel}
    class="relative btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90"
    id="scheme-switch"
    onclick={toggleScheme}
  >
    <div class="absolute" class:opacity-0={mode !== LIGHT_MODE}>
      <Icon
        icon="material-symbols:wb-sunny-outline-rounded"
        class="text-[1.25rem]"
      ></Icon>
    </div>
    <div class="absolute" class:opacity-0={mode !== DARK_MODE}>
      <Icon
        icon="material-symbols:dark-mode-outline-rounded"
        class="text-[1.25rem]"
      ></Icon>
    </div>
    <div class="absolute" class:opacity-0={mode !== AUTO_MODE}>
      <Icon
        icon="material-symbols:radio-button-partial-outline"
        class="text-[1.25rem]"
      ></Icon>
    </div>
  </button>

  <div
    id="light-dark-panel"
    class="theme-menu hidden lg:block absolute transition top-full -right-2 pt-5"
  >
    <div class="card-base float-panel p-2">
      <button
        class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
        class:current-theme-btn={mode === LIGHT_MODE}
        onclick={() => switchScheme(LIGHT_MODE)}
      >
        <Icon
          icon="material-symbols:wb-sunny-outline-rounded"
          class="text-[1.25rem] mr-3"
        ></Icon>
        {i18n(I18nKey.lightMode, locale)}
      </button>
      <button
        class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
        class:current-theme-btn={mode === DARK_MODE}
        onclick={() => switchScheme(DARK_MODE)}
      >
        <Icon
          icon="material-symbols:dark-mode-outline-rounded"
          class="text-[1.25rem] mr-3"
        ></Icon>
        {i18n(I18nKey.darkMode, locale)}
      </button>
      <button
        class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95"
        class:current-theme-btn={mode === AUTO_MODE}
        onclick={() => switchScheme(AUTO_MODE)}
      >
        <Icon
          icon="material-symbols:radio-button-partial-outline"
          class="text-[1.25rem] mr-3"
        ></Icon>
        {i18n(I18nKey.systemMode, locale)}
      </button>
    </div>
  </div>
</div>

<style>
  .theme-menu {
    visibility: hidden;
    opacity: 0;
    transform: translateY(-0.25rem);
  }
  .light-dark-control:hover .theme-menu,
  .light-dark-control:has(:focus-visible) .theme-menu {
    visibility: visible;
    opacity: 1;
    transform: none;
  }
</style>
