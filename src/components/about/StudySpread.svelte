<script lang="ts">
  import { onMount } from "svelte";

  export let zh: boolean;

  const imgRoot = "/image/studies/";
  const frames = [
    {
      file: "study-emopus-structure.webp",
      label: ["结构", "Anatomy"],
      caption: [
        "电机收紧触手里的拉线，带动一节节关节弯曲。",
        "A motor draws a cable through each arm, bending it joint by joint.",
      ],
      alt: [
        "EmoPus 结构图，标出了屏幕、摄像头、传感器和驱动触手的拉线。",
        "Annotated EmoPus design showing the screen, sensors, cable and capstan.",
      ],
    },
    {
      file: "study-emopus-wrist.webp",
      label: ["缠绕", "Wrap"],
      caption: [
        "原型试验。触手沿着手腕弯曲，关节一节节贴上皮肤。",
        "Testing the prototype. The joints curl around the wrist one by one.",
      ],
      alt: [
        "白色原型的分节触手弯曲着搭在手臂上。",
        "The white segmented arms curving around a person's wrist.",
      ],
    },
    {
      file: "study-emopus-grip.webp",
      label: ["抓取", "Grasp"],
      caption: [
        "同一组触手也能握住桌面上的小物件。",
        "The same cable-driven arms gripping a cable on the desk.",
      ],
      alt: [
        "EmoPus 的触手握住了桌上的线缆接头。",
        "The prototype gripping a cable connector on a desk.",
      ],
    },
  ];
  let frame = 0;
  let sequence: HTMLElement;
  let spread: HTMLElement;
  let guided = false;
  let progress = 0;
  $: lang = zh ? 0 : 1;
  $: posts = zh ? "/zh-cn/posts/" : "/posts/";

  onMount(() => {
    const wide = matchMedia(
      "(min-width: 1001px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)",
    );
    let raf = 0;
    let previousStage = -1;

    function measure() {
      raf = 0;
      if (!guided) return;
      const bounds = sequence.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(spread).top);
      const travel = bounds.height - spread.offsetHeight;
      progress = Math.max(0, Math.min(1, (inset - bounds.top) / travel));
      const stage = Math.min(
        frames.length - 1,
        Math.floor(progress * frames.length),
      );
      // A manual selection holds until scrolling crosses the next frame boundary.
      if (stage !== previousStage) frame = stage;
      previousStage = stage;
    }
    function schedule() {
      if (guided && !raf) raf = requestAnimationFrame(measure);
    }
    function setMode() {
      guided = wide.matches;
      previousStage = -1;
      schedule();
    }
    setMode();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    wide.addEventListener("change", setMode);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      wide.removeEventListener("change", setMode);
      cancelAnimationFrame(raf);
    };
  });
</script>

<section
  class="studies"
  aria-labelledby="study-heading"
  lang={zh ? "zh-CN" : "en"}
>
  <div class="study-sheet">
    <header class="study-header">
      <h2 id="study-heading">{zh ? "研究手记" : "Research notes"}</h2>
      <span>{zh ? "原型与实地研究" : "Prototypes & fieldwork"}</span>
    </header>

    <div class="prototype-scroll" class:guided bind:this={sequence}>
      <article class="spread emopus" bind:this={spread}>
        <div class="story">
          <p class="publication"><span></span>UIST ADJUNCT <i>/</i> 2024</p>
          <h3>EmoPus</h3>
          <p class="lead">
            {zh
              ? "这只桌面章鱼会用触手缠住手腕。"
              : "A desk companion that can curl an arm around your wrist."}
          </p>
          <p class="prose">
            {zh
              ? "轻敲 EmoPus 的外壳，它会动一动触手，脸上的小屏幕还能换表情。我们把拉线穿过一节节 3D 打印的关节，靠电机收放。试原型的时候，我们让它握住桌上的线缆，也让它用触手撑起一部手机。"
              : "Tap its shell and the arms move. A small screen gives it a changeable face. We threaded cables through 3D-printed joints and used a motor to pull them tight. On the workbench, we tried the same arms on a loose cable and the edge of a phone."}
          </p>
          <a class="read-link" data-no-swup href={posts + "octopus/"}
            >{zh ? "看 EmoPus 的制作过程" : "Inside the prototype"}
            <b aria-hidden="true">↗</b></a
          >
        </div>

        <figure class="prototype">
          <div class="photo-stage" style:--progress={progress}>
            {#each frames as f, index}
              <img
                class:visible={frame === index}
                class:photo={index > 0}
                src={imgRoot + f.file}
                alt={f.alt[lang]}
                aria-hidden={frame !== index}
                loading="lazy"
                decoding="async"
              />
            {/each}
          </div>
          <figcaption>
            <div
              class="frame-tabs"
              role="group"
              aria-label={zh ? "选择原型视图" : "Choose a prototype view"}
            >
              {#each frames as f, index}
                <button
                  type="button"
                  aria-pressed={index === frame}
                  onclick={() => (frame = index)}>{f.label[lang]}</button
                >
              {/each}
            </div>
            <span class="caption" aria-live="polite"
              >{frames[frame].caption[lang]}</span
            >
          </figcaption>
        </figure>
      </article>
    </div>

    <article class="spread glitter">
      <div class="story">
        <p class="publication"><span></span>IJHCI <i>/</i> 2026</p>
        <h3>Glitter</h3>
        <p class="lead">
          {zh
            ? "备课的时候，老师会怎样用 AI？"
            : "What does a teacher ask an AI while preparing a lesson?"}
        </p>
        <p class="prose">
          {zh
            ? "我们请 11 位孤独症干预从业者试用 Glitter 一周。有人用它准备下一节课，有人把自己的做法拿来和它的建议对照。也有人告诉我们，有些回答太像教材，家长读起来费劲。"
            : "Eleven autism-intervention practitioners used Glitter for a week. Some prepared lessons with it. Others compared its suggestions with their own approach. They also told us that some answers were too formal for families to use."}
        </p>
        <a class="read-link" data-no-swup href={posts + "glitter/"}
          >{zh ? "读这次实地研究" : "Read the field study"}
          <b aria-hidden="true">↗</b></a
        >
      </div>

      <figure class="interface">
        <div class="screens">
          <div class="screen secondary">
            <img
              src={imgRoot + "study-glitter-lesson.webp"}
              alt={zh
                ? "Glitter 的自学案例页面。"
                : "A self-directed learning case in Glitter."}
              width="375"
              height="677"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="screen primary">
            <img
              src={imgRoot + "study-glitter-dialogue.webp"}
              alt={zh
                ? "Glitter 中通过语音向虚拟角色提问的界面。"
                : "The Glitter avatar receiving a spoken question."}
              width="375"
              height="715"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="screen tertiary">
            <img
              src={imgRoot + "study-glitter-help.webp"}
              alt={zh
                ? "Glitter 的文字对话页面。"
                : "A text exchange in Glitter."}
              width="377"
              height="715"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
        <figcaption class="interface-caption">
          {zh
            ? "Glitter 应用原型，自学案例、语音提问与文字对话。"
            : "Glitter app prototype. Self-directed learning, voice input and text dialogue."}
        </figcaption>
      </figure>
    </article>

    <section class="systems" aria-labelledby="systems-heading">
      <h3 id="systems-heading">{zh ? "编程与工具" : "Code & tools"}</h3>
      <div class="systems-list">
        <a data-no-swup href={posts + "adaptivecodeagents/"}>
          <span>Adaptive Code AI Agents</span>
          <small
            >{zh
              ? "编程助手该在什么时候开口？我把阅读和检查建议所花的时间也算了进去。"
              : "When is a coding suggestion worth the time it takes to read and check?"}</small
          >
          <b aria-hidden="true">↗</b>
        </a>
        <a data-no-swup href={posts + "pwngptpipeline/"}>
          <span>PwnGPT Pipeline</span>
          <small
            >{zh
              ? "一项关于工具调用的实验。我想知道，回看一段运行记录，能否找出模型是在哪一步想错了。"
              : "A tool-use study on how to retrace a model’s reasoning from its execution history."}</small
          >
          <b aria-hidden="true">↗</b>
        </a>
      </div>
    </section>
  </div>
</section>

<style>
  .studies {
    --paper: #f4f0e7;
    --ink: #23231f;
    --sub: #59574f;
    --rule: #b8b2a6;
    --accent: #b53f2e;
    color: var(--ink);
    background: var(--paper);
    font-family: Inter, Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  .study-sheet {
    width: min(88%, 1600px);
    margin: 0 auto;
    padding: clamp(56px, 7vw, 122px) 0;
  }
  .study-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-bottom: 13px;
    border-bottom: 1px solid var(--ink);
    gap: 20px;
  }
  .study-header h2 {
    margin: 0;
    font-family: Georgia, "Songti SC", SimSun, serif;
    font-weight: 500;
    font-size: clamp(1.65rem, 2.5vw, 3.2rem);
    letter-spacing: -0.05em;
  }
  .study-header > span,
  .publication,
  .frame-tabs,
  .caption,
  .interface-caption {
    font-size: 0.77rem;
    line-height: 1.5;
  }
  .study-header > span {
    color: var(--sub);
  }
  .spread {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
    align-items: center;
    gap: clamp(34px, 6vw, 125px);
    padding: clamp(52px, 6vw, 104px) 0;
  }
  .glitter {
    border-top: 1px solid var(--rule);
  }
  .prototype-scroll.guided {
    min-height: 250svh;
  }
  .guided .emopus {
    position: sticky;
    top: 4.5rem;
    min-height: calc(100svh - 4.5rem);
    box-sizing: border-box;
    padding-block: clamp(28px, 5vh, 72px);
  }
  .guided .photo-stage {
    max-height: calc(100svh - 13rem);
  }
  .guided .photo-stage::after {
    content: "";
    position: absolute;
    inset: auto 0 0;
    height: 2px;
    background: var(--accent);
    transform-origin: left;
    transform: scaleX(var(--progress));
  }
  .story {
    max-width: 34rem;
  }
  .publication {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    letter-spacing: 0.1em;
    color: var(--sub);
    font:
      500 0.7rem/1.6 "JetBrains Mono Variable",
      Consolas,
      monospace;
    margin: 0 0 1rem;
  }
  .publication span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--accent);
  }
  .publication i {
    font-style: normal;
    color: var(--rule);
  }
  .spread h3 {
    color: var(--ink);
    margin: 0 0 clamp(17px, 2.3vw, 38px);
    font:
      400 clamp(4.5rem, 8.3vw, 9.8rem) / 0.93 Georgia,
      "Times New Roman",
      serif;
    letter-spacing: -0.06em;
  }
  .lead {
    color: var(--ink);
    font:
      500 clamp(1.25rem, 1.75vw, 2rem) / 1.4 Georgia,
      "Songti SC",
      SimSun,
      serif;
    margin: 0 0 0.9rem;
    text-wrap: pretty;
  }
  .prose {
    color: var(--sub);
    font-size: clamp(0.98rem, 1.05vw, 1.16rem);
    line-height: 1.85;
    margin: 0;
    text-wrap: pretty;
  }
  .read-link {
    display: inline-flex;
    align-items: center;
    gap: 1.1rem;
    border-bottom: 1px solid currentColor;
    padding: 0.35rem 0;
    margin-top: 1.6rem;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
    color: var(--ink);
  }
  .read-link:hover,
  .systems-list a:hover {
    color: var(--accent);
  }
  .read-link b,
  .systems-list b {
    font-size: 1.18em;
    font-family: Arial, sans-serif;
    font-weight: 400;
  }
  figure {
    margin: 0;
    min-width: 0;
  }
  .photo-stage,
  .screens {
    position: relative;
    aspect-ratio: 1.75;
    overflow: hidden;
    isolation: isolate;
  }
  .photo-stage {
    background: #faf9f5;
    border: 1px solid #d3cec2;
  }
  .photo-stage::before {
    content: "";
    position: absolute;
    inset: 10px;
    pointer-events: none;
    border: 1px solid #ded9ce;
  }
  .photo-stage img {
    position: absolute;
    inset: 5%;
    width: 90%;
    height: 90%;
    object-fit: contain;
    opacity: 0;
    transform: translateY(5px) scale(1.015);
    mix-blend-mode: multiply;
    transition:
      opacity 0.48s ease,
      transform 0.7s cubic-bezier(0.22, 0.68, 0.19, 1);
  }
  .photo-stage img.photo {
    mix-blend-mode: normal;
  }
  .photo-stage img.visible {
    opacity: 1;
    transform: none;
  }
  .prototype figcaption {
    display: flex;
    gap: 0.65rem 1.25rem;
    align-items: baseline;
    justify-content: space-between;
    flex-wrap: wrap;
    padding-top: 0.65rem;
  }
  .frame-tabs {
    display: inline-flex;
    gap: 0.45rem;
  }
  .frame-tabs button {
    padding: 0.4rem 0.3rem;
    min-width: 36px;
    color: var(--sub);
    cursor: pointer;
    border: 0;
    background: none;
    border-bottom: 1px solid transparent;
    font: inherit;
    font-weight: 500;
  }
  .frame-tabs button[aria-pressed="true"] {
    border-color: currentColor;
    color: var(--accent);
  }
  .studies :is(a, button):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }
  .caption,
  .interface-caption {
    color: var(--sub);
  }
  .glitter {
    grid-template-columns: minmax(0, 6fr) minmax(0, 4fr);
  }
  .glitter .story {
    order: 2;
  }
  .screens {
    background: #b3c7d1;
    border: 1px solid #99adb6;
  }
  .screen {
    position: absolute;
    width: 24%;
    overflow: hidden;
    background: #e6ded0;
    padding: 4px;
    border: 1px solid #9c9e99;
    border-radius: 3px;
    box-shadow: 0.5rem 1.3rem 1.75rem -0.75rem #33414a72;
  }
  .screen img {
    display: block;
    width: 100%;
    height: auto;
  }
  .secondary {
    top: 22%;
    left: 11%;
    transform: rotate(-9deg);
  }
  .primary {
    width: 26.5%;
    top: 7%;
    left: 36.5%;
    transform: rotate(-2deg);
    z-index: 2;
  }
  .tertiary {
    top: 25%;
    right: 12.2%;
    transform: rotate(8deg);
  }
  .interface-caption {
    padding: 0.8rem 0 0;
  }
  .systems {
    border-top: 1px solid var(--ink);
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 5%;
    padding-top: 1.3rem;
  }
  .systems h3 {
    font:
      400 clamp(1.35rem, 2.3vw, 2.8rem) / 1.4 Georgia,
      "Songti SC",
      SimSun,
      serif;
    margin: 0;
  }
  .systems-list a {
    display: grid;
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr) 1rem;
    gap: clamp(14px, 2vw, 32px);
    align-items: baseline;
    padding: 1rem 0;
    text-decoration: none;
    color: var(--ink);
  }
  .systems-list a + a {
    border-top: 1px solid var(--rule);
  }
  .systems-list span {
    font-family: Georgia, "Times New Roman", serif;
    font-size: clamp(1.1rem, 1.45vw, 1.6rem);
    line-height: 1.2;
  }
  .systems-list small {
    font-size: 0.84rem;
    color: var(--sub);
    line-height: 1.7;
  }
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .screens {
        view-timeline: --screens;
      }
      .screen {
        animation: lift both linear;
        animation-timeline: --screens;
        animation-range: entry 0% cover 55%;
      }
      .tertiary {
        animation-name: lift-long;
      }
    }
  }
  @keyframes lift {
    from {
      translate: 0 18%;
    }
    to {
      translate: 0 0;
    }
  }
  @keyframes lift-long {
    from {
      translate: 0 32%;
    }
    to {
      translate: 0 0;
    }
  }
  @media (max-width: 800px) {
    .study-sheet {
      width: 89%;
    }
    .spread,
    .glitter {
      grid-template-columns: 1fr;
      gap: 1.65rem;
      padding-block: 2.8rem 3rem;
    }
    .glitter .story {
      order: initial;
    }
    .story {
      max-width: 100%;
    }
    .spread h3 {
      font-size: clamp(4.3rem, 13.8vw, 7rem);
      margin-bottom: 1rem;
    }
    .lead {
      font-size: 1.25rem;
    }
    .read-link {
      margin-top: 0.85rem;
    }
    .frame-tabs button {
      min-width: 44px;
      min-height: 44px;
    }
    .systems {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }
    .systems-list a {
      grid-template-columns: minmax(0, 1fr) 1.5rem;
      gap: 0.45rem 12px;
    }
    .systems-list small {
      grid-column: 1;
    }
    .systems-list b {
      grid-area: 1/2;
      justify-self: end;
    }
    .caption {
      flex-basis: 100%;
    }
    .photo-stage {
      aspect-ratio: 1.55;
    }
    .study-header > span {
      font-size: 0.69rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .photo-stage img {
      transform: none;
      transition: none;
    }
  }
</style>
