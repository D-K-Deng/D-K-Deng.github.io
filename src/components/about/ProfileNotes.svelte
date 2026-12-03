<script lang="ts">
  export let zh: boolean;
  export let stills: boolean;
  $: posts = zh ? "/zh-cn/posts/" : "/posts/";
</script>

<div class="project-notes">
  <h3 class="area">{zh ? "人机交互" : "Human–computer interaction"}</h3>
  <article data-exhibit="grasp">
    {#if stills}<img
        class="study-still"
        src="/image/studies/studio-grasp.webp"
        alt=""
        loading="lazy"
      />{/if}
    <header>
      <h4>
        <a href={posts + "octopus/"}
          >EmoPus&#8239;<i aria-hidden="true">↗</i></a
        >
      </h4>
      <span
        >{zh
          ? "用户界面软件与技术研讨会增刊 · 2024"
          : "UIST Adjunct · 2024"}</span
      >
    </header>
    <p>
      {zh
        ? "我们为久坐案头的人设计了一只桌面章鱼，希望它成为兼具对话与触觉温度的陪伴。通过精巧的拉线结构驱动触手，它既能轻柔地环住手腕，也能拾起桌面的微小物什；若你轻叩它的外壳，它便会晃动触手予以回应。"
        : "We designed a desktop octopus for people who spend long hours at a desk, hoping to offer them both conversation and the warmth of touch. A fine cable mechanism drives its arms, letting them curl gently around a wrist or pick up small objects from the desk. If you tap its shell, it waves its arms in response."}
    </p>
    <figure>
      <div class="prototype-pair">
        <img
          class="wrist-detail"
          src="/image/studies/study-emopus-wrist.webp"
          width="651"
          height="505"
          loading="lazy"
          decoding="async"
          alt={zh
            ? "触手的分节关节沿着手腕弯曲"
            : "A detail of the joints curling around a wrist"}
        />
        <img
          class="grip-detail"
          src="/image/studies/study-emopus-grip.webp"
          width="646"
          height="500"
          loading="lazy"
          decoding="async"
          alt={zh
            ? "白色机器章鱼的触手握着一条线缆"
            : "The prototype holding a cable in its segmented arms"}
        />
      </div>
      <figcaption class:chinese-caption={zh}>
        {#if zh}<span>触手环住手腕（左），</span><wbr /><span>握住线缆（右）。</span>{:else}The arms wrapped around a wrist (left) and held a cable (right).{/if}
      </figcaption>
    </figure>
  </article>
  <article data-exhibit="glitter">
    {#if stills}<img
        class="study-still"
        src={"/image/studies/studio-glitter-" + (zh ? "zh" : "en") + ".webp"}
        alt=""
        loading="lazy"
      />{/if}
    <header>
      <h4>
        <a href={posts + "glitter/"}
          >Glitter&#8239;<i aria-hidden="true">↗</i></a
        >
      </h4>
      <span
        >{zh
          ? "国际人机交互期刊 · 2026"
          : "International Journal of Human–Computer Interaction · 2026"}</span
      >
    </header>
    <p>
      {zh
        ? "在倾听孤独症儿童家长与干预师的真实诉求后，我们对 Glitter 进行了三轮迭代。这款应用将干预案例与 AI 助手融于一处，阅读案例之余，使用者随时可以通过文字或语音探讨当下的困惑。在为期一周的实地试用中，11 位从业者用它梳理备课思路，或将其建议与自身的实践经验相互印证。"
        : "After hearing what parents of autistic children and intervention practitioners needed in practice, we refined Glitter over three rounds. The app brings intervention case studies and an AI assistant together. As they read the cases, users can ask about a difficulty they are facing by text or by voice. In a week-long field trial, 11 practitioners used it to think through lesson plans or check its suggestions against their own experience."}
    </p>
  </article>
  <article data-exhibit="alignmate">
    {#if stills}<img class="study-still" src={"/image/studies/studio-alignmate-" + (zh ? "zh" : "en") + ".webp"} alt="" loading="lazy" />{/if}
    <header>
      <h4><a href={posts + "alignmate/"}
        >AlignMate&#8239;<i aria-hidden="true">↗</i></a></h4>
      <span>{zh ? "CHII 已接收" : "Accepted at CHII"}</span>
    </header>
    <p>{zh
      ? "在 AlignMate 中，我们将线性的人机对话重塑为一棵生长的树，每条枝桠都承载着独立的任务脉络。比如写作中途想另辟蹊径，只需回溯至提纲节点分叉出新的一稿，两条思路便可并行推进、互不干扰。在五天的用户研究中，18 位参与者里有 12 位自然地借助分支功能展开了探索。"
      : "In AlignMate, we reshaped linear conversations with AI into a growing tree, with each branch keeping its own thread of work. If you want to try a different direction halfway through writing, you can return to the outline and branch off into a new draft. You can then develop both ideas in parallel without one disrupting the other. In our five-day user study, 12 of the 18 participants naturally turned to branching to explore alternatives."}</p>
  </article>
  <h3 class="area">
    {zh ? "编程助手与模型训练" : "Coding assistants & model training"}
  </h3>
  <article data-exhibit="training">
    {#if stills}<img
        class="study-still"
        src={"/image/studies/studio-training-" + (zh ? "zh" : "en") + ".webp"}
        alt=""
        loading="lazy"
      />{/if}
    <header>
      <h4>
        <a href={posts + "adaptivecodeagents/"}
          >Adaptive Code AI Agents&#8239;<i aria-hidden="true">↗</i></a
        >
      </h4>
      <span>2026</span>
    </header>
    <p>
      {zh
        ? "我开发了一款名为 SimpleCoder 的终端编程助手。只需告知修改意图，它便能自主检索关联文件、通读上下文并给出修订方案。为了满足要求，我构建了一套时间成本模型，将等待、审阅与返工的隐性耗时悉数纳入，与人工编写的效率进行对照。此外，我还搭建了一套强化学习训练管线，让模型针对同一道编程题生成多种解法，逐一运行测试并依据反馈自我迭代。图中的三条曲线，便记录了单次训练百步之内正确率、奖励与损失的演进轨迹。"
        : "I developed a terminal coding assistant called SimpleCoder. Tell it what you want to change and it finds the relevant files, reads the surrounding code and proposes a revision. To meet the requirements, I built a time-cost model that accounts for the hidden time spent waiting, reviewing and reworking an edit, then compares the total with the time needed to write the code by hand. I also built a reinforcement learning pipeline in which the model generates several solutions to the same programming problem, runs tests on each one and learns from the feedback. The three curves track correctness, reward and loss over a single 100-step training run."}
    </p>
  </article>
  <h3 class="area">{zh ? "网络与系统" : "Networks & systems"}</h3>
  <article data-exhibit="transport">
    {#if stills}<img
        class="study-still"
        src="/image/studies/studio-transport.webp"
        alt=""
        loading="lazy"
      />{/if}
    <header>
      <h4>
        <a href={posts + "miniquic/"}
          >MiniQUIC&#8239;<i aria-hidden="true">↗</i></a
        >
      </h4>
      <span>2025</span>
    </header>
    <p>
      {zh
        ? "出于对跨终端传输底层机制的好奇，我用 Python 从零实现了 MiniQUIC 协议，并在此之上搭建了一款集即时通讯与文件传输于一体的应用。传输影像时，协议不仅会对数据流加密、在丢包时自动重传，即便数据包乱序抵达，接收端也能将其严丝合缝地还原如初。"
        : "Curious about how data travels between terminals, I implemented the MiniQUIC protocol from scratch in Python and built an app on top of it for instant messaging and file transfers. When you send an image, the protocol encrypts the data stream and automatically retransmits lost packets. Even if the packets arrive out of order, the receiver can reconstruct the original image exactly."}
    </p>
  </article>
</div>

<style>
  .study-still {
    width: min(21rem, 100%);
    height: auto;
    display: block;
    margin-bottom: 1rem;
  }
  .project-notes {
    --note-ink: var(--profile-ink, #252625);
    --note-sub: var(--profile-muted, #535550);
    --note-rule: var(--profile-rule, #d9dad6);
    color: var(--note-ink);
    max-width: 34rem;
  }
  p {
    color: var(--note-sub);
    font-size: clamp(0.96rem, 1.04vw, 1.1rem);
    line-height: 1.8;
    margin: 0.55rem 0 0;
    text-wrap: pretty;
  }
  header span,
  figcaption {
    font-size: 0.79rem;
    line-height: 1.5;
    color: var(--note-sub);
  }
  .project-notes article + article {
    margin-top: clamp(8rem, 38svh, 29rem);
  }
  header {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0.3rem 1.1rem;
  }
  header h4 {
    margin: 0;
    font-size: clamp(2.15rem, 3.35vw, 3.65rem);
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  i {
    display: inline-block;
    font-style: normal;
    transition: transform 0.2s ease;
  }
  header i {
    font-size: 0.29em;
    letter-spacing: 0;
    vertical-align: super;
  }
  a:hover i {
    transform: translate(2px, -2px);
  }
  a:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 4px;
  }
  figure {
    display: flex;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 0.55rem 0.85rem;
    margin: 1.2rem 0 0;
  }
  figure img {
    display: block;
  }
  .prototype-pair {
    width: min(100%, 22rem);
    aspect-ratio: 2.5;
    display: grid;
    grid-template-columns: 0.68fr 1.8fr;
    gap: 0.35rem;
  }
  .prototype-pair img {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    object-fit: cover;
  }
  .wrist-detail {
    object-position: right center;
  }
  .grip-detail {
    object-position: center bottom;
  }
  figcaption {
    max-width: 12rem;
    padding-bottom: 1px;
  }
  .chinese-caption {
    flex: 1 1 9em;
    max-width: 100%;
  }
  .chinese-caption span {
    white-space: nowrap;
  }
  .area {
    position: relative;
    border-top: 1px solid var(--note-rule);
    margin: 0 0 clamp(1.7rem, 3.5svh, 2.8rem);
    padding-top: clamp(0.9rem, 1.2vw, 1.4rem);
    font-size: clamp(1.6rem, 1.95vw, 2.125rem);
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }
  .area::before {
    content: "";
    position: absolute;
    inset: -2px auto auto 0;
    width: 2.3rem;
    height: 3px;
    background: currentColor;
  }
  .area:lang(zh-CN) {
    letter-spacing: 0;
    line-height: 1.2;
  }
  article + .area {
    margin-top: clamp(8rem, 38svh, 29rem);
  }
  @media (max-width: 760px) {
    .area {
      font-size: clamp(1.8rem, 6.8vw, 2rem);
    }
    article + .area,
    .project-notes article + article {
      margin-top: clamp(7rem, 29svh, 15rem);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
    }
  }
</style>
