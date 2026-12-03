<script>
  // Talk version of the article (NeurIPS educational track, 15 min). Layout follows the JKU VDS Lab template
  // (Poppins, left-aligned titles, segmented color bar, logo top right), colors follow the article.
  // Keys: → / Space / PageDown next step, ← / PageUp back, 0–8 jump to section, F fullscreen,
  // N open the speaker-notes window, Home / End first / last slide.
  // Mouse: left click next, right click back (not on interactive figures), side buttons back / forward.
  import { onMount } from 'svelte';
  import Katex from 'svelte-katex';
  import 'katex/dist/katex.min.css';
  import ComparisonRL from '../ComparisonRL.svelte';
  import ComparisonMCMC from '../ComparisonMCMC.svelte';
  import FlowDAG from '../FlowDAG.svelte';
  import TBDAG from '../TBDAG.svelte';
  import { edgeById } from '../DAG.js';
  import Media from './Media.svelte';

  const notesMode = new URLSearchParams(location.search).has('notes');

  // Sections of the talk (the article's "Reward functions" section is left out).
  // c: viridis, dark → light over the talk; Core ideas … Applications use the colors of the learning-path stops.
  const sections = [
    { n: 0, t: 'Intro', c: '#440154' },
    { n: 1, t: 'Core ideas', c: '#482475' },
    { n: 2, t: 'Tetris', c: '#414487' },
    { n: 3, t: 'Flow & objective', c: '#355f8d' },
    { n: 4, t: 'Continuous', c: '#21918c' },
    { n: 5, t: 'Training', c: '#22a884' },
    { n: 6, t: 'Playground', c: '#44bf70' },
    { n: 7, t: 'Applications', c: '#7ad151' },
    { n: 8, t: 'Notebook', c: '#bddf26' },
  ];

  // steps = number of extra key presses on the slide before moving on
  const slides = [
    { id: 'title', section: 0, title: 'GFlowNet Playground', steps: 0,
      notes: 'Title. Introduce yourself and co-authors.' },
    { id: 'what', section: 0, title: 'What is the Playground?', steps: 1,
      notes: 'Interactive article explaining GFlowNets; train them in the browser. Next: accompanying notebook goes through the implementations; buttons in the article link to the matching notebook cell (here: the example DAG of the flow section).' },
    { id: 'path', section: 0, title: 'Structure of the article', steps: 0,
      notes: 'Option A (learning path). Eight sections, from the core idea to applications. Reward functions is only in the article. The notebook links in at flow, continuous and training.' },
    { id: 'gfn', section: 1, title: 'What are GFlowNets?', steps: 3,
      notes: 'Generative probabilistic model. Builds objects sequentially (like Lego). Learns from a reward, no dataset. Key property: P(x) ∝ R(x).' },
    { id: 'why', section: 1, title: 'Why proportional sampling?', steps: 3,
      notes: 'Sampling from all modes, not just the biggest one. Domains where many high-reward candidates are wanted. Drug discovery: ~10^60 molecules, expensive testing; candidates from the same region may fail for the same reasons → diversity is crucial.' },
    { id: 'rl', section: 1, title: 'GFlowNets and RL', steps: 1,
      notes: 'Reward maximization vs. proportional sampling. Starts on RL: one path to x9. Next → GFlowNet: proportional. Draw 50 samples.' },
    { id: 'mcmc', section: 1, title: 'GFlowNets and MCMC', steps: 3,
      notes: 'Same objective: distribution matching. GFlowNet infers location of modes via learned policy in structured reward spaces. Amortization: uses information of previous samples → faster discovery of modes, esp. with sparse reward. Press Play, then 8×.' },
    { id: 'tetris', section: 2, title: 'Fundamentals with Tetris', steps: 3,
      notes: 'State = board. Action = piece + rotation + column. Start with blank state, select action with policy, continue for fixed length or until stop action, collect reward. During training: update policy based on it.' },
    { id: 'dag', section: 3, title: 'Flow, policies and objective', steps: 3,
      notes: 'Policy predicts flow to each next state; transition probabilities = normalized flows. Flow matching: inflow = outflow. Steps: (1) edge s2→s4: policy, (2) state s4: inflow/outflow/loss, (3) free hover.' },
    { id: 'tb', section: 3, title: 'Trajectory balance', steps: 0,
      notes: 'Loss on the whole trajectory instead of per state: Z times the forward probabilities must equal R(x) times the backward probabilities. Selected: s0 → s2 → s4 → s7 (not finished, so the general formulas are shown). Click x7 or s9 to finish the trajectory.' },
    { id: 'continuous', section: 4, title: 'Continuous GFlowNets', steps: 2,
      notes: 'GFlowNets also work in continuous domains. Policy outputs parameters of a Gaussian (mean + variance) instead of flows per action; sample action from it. Playground environment: 2D plane, reward = mixture of n Gaussians, fixed number of steps.' },
    { id: 'training', section: 5, title: 'Training', steps: 2,
      notes: 'Recorded runs. (1) matches the distribution, (2) mode collapse: only one mode, (3) off-policy training (extra exploration variance, annealed to 0) finds the second mode.' },
    { id: 'pg-env', section: 6, title: 'Playground: Environment', steps: 0, video: 'environment',
      caption: 'Adjust the reward function: number, position and variance of the Gaussians',
      notes: 'Adjust the reward function: drag the Gaussians in the 2D plot or edit the parameter table.' },
    { id: 'pg-train', section: 6, title: 'Playground: Training', steps: 0, video: 'training',
      caption: 'Set hyperparameters, train, and watch the samples approach the reward',
      notes: 'Set hyperparameters, start training, watch samples, marginals and loss during training.' },
    { id: 'pg-flow', section: 6, title: 'Playground: Flow', steps: 0, video: 'flow',
      caption: 'Inspect the learned flow at each step and training iteration',
      notes: 'Inspect how the learned flows change during training, per step and iteration.' },
    { id: 'apps', section: 7, title: 'Domain applications', steps: 0,
      notes: 'Where diverse sampling matters. Name 2–3 examples.' },
    { id: 'notebook', section: 8, title: 'Accompanying notebook', steps: 0,
      notes: 'Notebook follows the article. Build a GFlowNet for the toy environment (DAG of the flow section), train it, Test other loss functions, continuous GFlowNet on the 2D plane, recreate the recorded training runs.' },
    { id: 'end', section: 8, title: 'Thank you', steps: 0,
      notes: 'Thank you. QR codes: Playground, notebook, code.' },
  ];

  let slide = 0;
  let step = 0;

  // ---------- navigation ----------
  function go(s, st = 0) {
    slide = Math.max(0, Math.min(slides.length - 1, s));
    step = Math.max(0, Math.min(slides[slide].steps, st));
    syncOut();
  }
  function next() {
    if (step < slides[slide].steps) { step++; syncOut(); }
    else if (slide < slides.length - 1) go(slide + 1, 0);
  }
  function prev() {
    if (step > 0) { step--; syncOut(); }
    else if (slide > 0) go(slide - 1, slides[slide - 1].steps);
  }
  function jumpSection(n) {
    const i = slides.findIndex(s => s.section === n);
    if (i >= 0) go(i, 0);
  }

  // ---------- sync between slides window and notes window, and keep position on reload ----------
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('gfn-present') : null;
  function syncOut() {
    if (!notesMode) history.replaceState(null, '', `#${slide}.${step}`);
    channel?.postMessage({ slide, step });
  }
  if (channel) channel.onmessage = e => {
    if (e.data === 'hello') { if (!notesMode) channel.postMessage({ slide, step }); return; }
    slide = e.data.slide; step = e.data.step;
    if (!notesMode) history.replaceState(null, '', `#${slide}.${step}`);
  };

  function onKey(e) {
    if (e.target.closest?.('input, textarea, select')) return;
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (/^[0-8]$/.test(k)) jumpSection(+k);
    else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if ((k === 'n' || k === 'N') && !notesMode) window.open(location.pathname + '?notes', 'gfn-notes', 'width=900,height=700');
  }

  // ---------- mouse: clicks outside interactive elements navigate ----------
  const interactive = 'button, a, input, select, textarea, video, .widget, .dag-wrap';
  function onClick(e) {
    if (e.button !== 0 || e.target.closest(interactive)) return;
    next();
  }
  function onContext(e) {
    if (e.target.closest(interactive)) return;
    e.preventDefault();
    prev();
  }
  function onMouseUp(e) {
    // side buttons: 3 = back, 4 = forward (preventDefault stops browser history navigation)
    if (e.button === 3) { e.preventDefault(); prev(); }
    else if (e.button === 4) { e.preventDefault(); next(); }
  }

  // ---------- 1920×1080 stage scaled to the window ----------
  let scale = 1, offX = 0, offY = 0;
  function fit() {
    scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    offX = (innerWidth - 1920 * scale) / 2;
    offY = (innerHeight - 1080 * scale) / 2;
  }

  // ---------- notes window timer ----------
  let t0 = Date.now(), elapsed = '0:00';
  const fmt = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

  onMount(() => {
    const m = location.hash.match(/^#(\d+)\.(\d+)$/);
    if (m && !notesMode) go(+m[1], +m[2]);
    if (notesMode) channel?.postMessage('hello');
    // hook for front/scripts/record/export-pdf.mjs: list slides and jump to a slide/step without reloading
    window.__present = { slides: slides.map(s => ({ id: s.id, title: s.title, steps: s.steps })), go };
    fit();
    const iv = notesMode ? setInterval(() => elapsed = fmt(Date.now() - t0), 500) : null;
    return () => clearInterval(iv);
  });

  // ---------- DAG slide: key presses drive the highlight, hover still works ----------
  let dagNode = null, dagEdge = null;
  $: if (slides[slide].id === 'dag') {
    dagEdge = step === 1 ? edgeById('s2', 's4') : null;
    dagNode = step === 2 ? 's4' : null;
  }

  $: cur = slides[slide];
  $: curSection = cur.section;
  $: cover = cur.id === 'title' || cur.id === 'end';

  // colors of the five-segment bar (viridis, like the article's figures)
  const barColors = ['#443983', '#31688e', '#21918c', '#35b779', '#90d743'];

  // ---------- "Structure of the article" (learning path) ----------
  // images: front/scripts/record/article-assets.mjs (path/*.jpg); nb = number of notebook links in that section
  const pathStops = [
    { t: 'Core ideas', d: 'What GFlowNets are; compared to RL and MCMC', img: 'present/path/tldr.svg', fit: 'contain' },
    { t: 'Fundamentals with Tetris', d: 'States, actions, rewards; play with a trained GFlowNet', img: 'present/path/tetris.jpg', fit: 'cover', pos: 'left' },
    { t: 'Flow, policies, objective', d: 'Hover a DAG to see flow, policy and loss', img: 'present/path/flow.jpg', fit: 'contain', nb: 4 },
    { t: 'Reward functions', d: 'Reward design in molecule generation', img: 'present/path/reward.jpg', fit: 'contain', skip: true },
    { t: 'Continuous GFlowNets', d: 'From a grid to a continuous 2D plane', img: 'present/path/continuous.jpg', fit: 'contain', nb: 2 },
    { t: 'Training', d: 'Replay runs: mode collapse, off-policy training', img: 'present/run3-final.png', fit: 'contain', nb: 3 },
    { t: 'Playground', d: 'Set reward and hyperparameters, train, inspect the flow', img: 'present/pg-flow.png', fit: 'contain' },
    { t: 'Domain applications', d: 'Where diverse sampling matters', list: ['Molecules', 'Sequences', 'Crystals', 'Recommendation', 'Red-teaming'] },
  ];
  const pathColors = ['#482475', '#414487', '#355f8d', '#2a788e', '#21918c', '#22a884', '#44bf70', '#7ad151'];  // viridis


</script>

<svelte:window on:keydown={onKey} on:resize={fit} on:mouseup={notesMode ? null : onMouseUp} />

{#if notesMode}
  <!-- ================= speaker notes window ================= -->
  <div class="notes">
    <div class="notes-top">
      <span class="timer">{elapsed}</span>
      <button on:click={() => { t0 = Date.now(); elapsed = '0:00'; }}>reset timer</button>
      <span class="pos">slide {slide + 1}/{slides.length} · step {step}/{cur.steps}</span>
    </div>
    <h1>{cur.title}</h1>
    <p class="notes-text">{cur.notes}</p>
    {#if slides[slide + 1]}
      <p class="notes-next">next: {slides[slide + 1].title}</p>
    {/if}
    <div class="notes-nav">
      <button on:click={prev}>← back</button>
      <button on:click={next}>next →</button>
    </div>
  </div>
{:else}
  <!-- ================= slides ================= -->
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div class="viewport" on:click={onClick} on:contextmenu={onContext}>
    <div class="stage" style="transform: translate({offX}px, {offY}px) scale({scale})">

      {#if cover}
        <!-- ===== title and end slide, after the template's title / end slide ===== -->
        <div class="logos-top">
          <img src="present/mila.svg" alt="Mila">
          <img class="eth" src="present/eth-ai-center.png" alt="ETH AI Center">
          <img class="vds" src="present/vds.svg" alt="JKU Visual Data Science Lab">
        </div>

        <div class="cover" class:end={cur.id === 'end'}>
          <h1 class="cover-title">GFlowNet Playground</h1>
          <p class="cover-sub">Theory and Examples for an Intuitive Understanding</p>
          <div class="colorbar">
            {#each barColors as c}<span style="background:{c}"></span>{/each}
          </div>
          <p class="authors">
            Florian Holeczek<sup>1</sup>, Alexander Hillisch<sup>1</sup>, Andreas Hinterreiter<sup>1</sup>,
            Alex Hernández-García<sup>2</sup>, Marc Streit<sup>1</sup>, Christina Humer<sup>3</sup>
          </p>
          <p class="affil"><sup>1</sup>Johannes Kepler University Linz &nbsp; <sup>2</sup>Université de Montréal, Mila &nbsp; <sup>3</sup>ETH Zürich</p>
          {#if cur.id === 'end'}
            <p class="email">florian.holeczek@jku.at</p>
          {/if}
        </div>

        {#if cur.id === 'title'}
          <div class="title-qr">
            <img src="present/qr-playground.svg" alt="QR code to the GFlowNet Playground">
            <div class="qr-url">gfn-playground.jku-vds-lab.at</div>
          </div>
        {:else}
          <!-- where the template has its grey band -->
          <div class="end-band">
            <div class="qrs">
              <figure><img src="present/qr-playground.svg" alt="QR Playground"><figcaption style="color:#443983">Playground</figcaption><div class="qr-url">gfn-playground.jku-vds-lab.at</div></figure>
              <figure><img src="present/qr-notebook.svg" alt="QR notebook"><figcaption style="color:#21918c">Notebook</figcaption></figure>
              <figure><img src="present/qr-github.svg" alt="QR GitHub"><figcaption style="color:#55565c">Code</figcaption></figure>
            </div>
          </div>
        {/if}

      {:else}
        <header class="bar">
          <h1>{cur.title}</h1>
        </header>

        <main class="content">
          {#if cur.id === 'what'}
            <div class="pair">
              <figure class="shot-col">
                <div class="shot-head"><b>Interactive article</b></div>
                <div class="shot-desc">Concepts, interactive figures, train GFlowNets in the browser</div>
                <div class="crop article">
                  <img src="present/article.png" alt="Article: flow section with link to the notebook">
                  <span class="ring frag" class:in={step >= 1}></span>
                </div>
              </figure>

              <div class="link frag" class:in={step >= 1}>
                <span class="link-label">linked at the relevant sections</span>
                <svg viewBox="0 0 120 30" width="120" height="30" aria-hidden="true">
                  <line x1="2" y1="15" x2="104" y2="15" stroke="#21918c" stroke-width="5" />
                  <path d="M100 4 L118 15 L100 26 Z" fill="#21918c" />
                </svg>
              </div>

              <figure class="shot-col frag" class:in={step >= 1}>
                <div class="shot-head"><b>Accompanying notebook</b></div>
                <div class="shot-desc">Implementation of each concept, in Colab</div>
                <div class="crop notebook">
                  <img src="present/notebook.png" alt="Colab notebook: the same example DAG">
                </div>
              </figure>
            </div>

          {:else if cur.id === 'path'}
            <div class="lpath">
              {#each pathStops as p, i}
                <div class="stop" class:skip={p.skip}>
                  <div class="thumb">
                    {#if p.img}
                      <img src={p.img} alt="" style="object-fit:{p.fit}; object-position:{p.pos || 'center'}">
                    {:else}
                      <div class="thumb-list">{#each p.list as l}<span>{l}</span>{/each}</div>
                    {/if}
                  </div>
                  <span class="stop-bar" style="background:{p.skip ? '#e4e4e4' : pathColors[i]}"></span>
                  <div class="stop-n">{i + 1}</div>
                  <div class="stop-t">{p.t}</div>
                  <div class="stop-d">{p.d}</div>
                  {#if p.skip}<div class="stop-tag">only in the article</div>{/if}
                  {#if p.nb}<div class="stop-nb"><img src="images/colab.svg" alt="">{p.nb} notebook links</div>{/if}
                </div>
              {/each}
            </div>

          {:else if cur.id === 'gfn'}
            <div class="cols">
              <ul class="ticks">
                <li class="frag" class:in={step >= 0}><b>Generative</b> probabilistic model</li>
                <li class="frag" class:in={step >= 1}>Builds objects <b>sequentially</b>, step by step</li>
                <li class="frag" class:in={step >= 2}>Learns from a <b>reward</b> function, no dataset</li>
              </ul>
              <div class="keyprop frag" class:in={step >= 3}>
                <Katex displayMode>{String.raw`P(x) = \frac{R(x)}{\sum_{x' \in \mathcal{X}} R(x')}`}</Katex>
                <div class="lbl">sampling ∝ reward</div>
              </div>
            </div>

          {:else if cur.id === 'why'}
            <ul class="ticks">
              <li class="frag" class:in={step >= 0}>Proportional sampling covers all modes, not just the biggest one</li>
              <li class="frag" class:in={step >= 1}>Domains where <b>diverse</b> high-reward candidates are wanted</li>
              <li class="frag" class:in={step >= 2}>Drug discovery: <Katex>{'\\sim 10^{60}'}</Katex> molecules, expensive testing</li>
              <li class="frag" class:in={step >= 3}>Similar candidates fail for similar reasons → <b>diversity is crucial</b></li>
            </ul>

          {:else if cur.id === 'rl'}
            <div class="cols cmp">
              <div class="side">
                <p class="lead"><b>RL</b> maximizes reward</p>
                <p class="lead frag" class:in={step >= 1}><b>GFlowNet</b> samples proportionally to reward</p>
              </div>
              <div class="widget"><ComparisonRL methods={['rl', 'gfn']} current={['rl', 'gfn'][step]} /></div>
            </div>

          {:else if cur.id === 'mcmc'}
            <div class="cols cmp">
              <div class="side">
                <p class="lead frag" class:in={step >= 0}>Same objective: <b>distribution matching</b></p>
                <p class="lead frag" class:in={step >= 1}>Learned policy infers where modes are in <b>structured</b> reward spaces</p>
                <p class="lead frag" class:in={step >= 2}><b>Amortization</b>: uses information from previous samples</p>
                <p class="lead frag" class:in={step >= 3}>→ faster discovery of modes, especially with sparse reward</p>
              </div>
              <div class="widget"><ComparisonMCMC /></div>
            </div>

          {:else if cur.id === 'tetris'}
            <div class="cols tetris">
              <div class="tetris-figs">
                <figure class="frag" class:in={step >= 0}><img src="images/tetris-state-v2.svg" alt="State"><figcaption><b>State</b>: the current board</figcaption></figure>
                <figure class="frag" class:in={step >= 1}><img src="images/tetris-action-v2.svg" alt="Action"><figcaption><b>Action</b>: piece + rotation + column</figcaption></figure>
                <figure class="frag wide" class:in={step >= 2}><img src="images/tetris-reward-v2.svg" alt="Reward"><figcaption><b>Reward</b>: filled cells at the end of the trajectory</figcaption></figure>
              </div>
              <div class="frag video-col" class:in={step >= 3}>
                <Media src="present/media/tetris.webm" label="Tetris: sample construction" active={cur.id === 'tetris' && step >= 3} />
              </div>
            </div>

          {:else if cur.id === 'dag'}
            <div class="dag-wrap">
              <FlowDAG bind:hoveredNode={dagNode} bind:hoveredEdge={dagEdge} />
            </div>

          {:else if cur.id === 'tb'}
            <div class="dag-wrap tb-wrap">
              <TBDAG path={['s0', 's2', 's4', 's7']} caption={false} />
            </div>

          {:else if cur.id === 'continuous'}
            <div class="cols">
              <ul class="ticks narrow">
                <li class="frag" class:in={step >= 0}>GFlowNets also work in <b>continuous</b> domains</li>
                <li class="frag" class:in={step >= 1}>Policy outputs a <b>distribution</b> (mean + variance) to sample the next action from</li>
                <li class="frag" class:in={step >= 2}>Playground: 2D plane, reward = mixture of <i>n</i> Gaussians</li>
              </ul>
              <div class="video-col">
                <Media src="present/media/continuous.webm" label="Discrete vs. continuous sampling" active={cur.id === 'continuous'} />
              </div>
            </div>

          {:else if cur.id === 'training'}
            <div class="runs">
              <figure class="frag" class:in={step >= 0}><img src="present/run1-final.png" alt="Run 1 after training"><figcaption>Matching the distribution</figcaption></figure>
              <figure class="frag" class:in={step >= 1}><img src="present/run2-final.png" alt="Run 2 after training"><figcaption>Mode collapse</figcaption></figure>
              <figure class="frag" class:in={step >= 2}><img src="present/run3-final.png" alt="Run 3 after training"><figcaption>Off-policy training</figcaption></figure>
            </div>

          {:else if cur.video}
            {#key cur.id}
              <figure class="pg">
                <Media src="present/media/playground-{cur.video}.webm" label={cur.title} active />
                <figcaption>{cur.caption}</figcaption>
              </figure>
            {/key}

          {:else if cur.id === 'apps'}
            <ul class="ticks apps">
              <li>Molecule generation <span class="cite">Nica et al. 2022</span></li>
              <li>Biological sequence design <span class="cite">Jain et al. 2022</span></li>
              <li>Recommendation lists <span class="cite">Liu et al. 2023</span></li>
              <li>Phylogenetic inference <span class="cite">Zhou et al. 2024</span></li>
              <li>Crystal structures <span class="cite">Mistal et al. 2023</span></li>
              <li>Combinatorial optimization <span class="cite">Zhang et al. 2023</span></li>
              <li>Games (AFlowNets) <span class="cite">Jiralerspong et al. 2024</span></li>
              <li>LLM red-teaming <span class="cite">Lee et al. 2025</span></li>
            </ul>

          {:else if cur.id === 'notebook'}
            <div class="cols nb">
              <ul class="ticks">
                <li>Build a GFlowNet that samples from the <b>toy environment</b></li>
                <li><b>Train</b> it</li>
                <li>Implement other <b>loss functions</b></li>
                <li>Train a <b>continuous</b> GFlowNet on the 2D plane</li>
                <li>Recreate the <b>recorded training runs</b></li>
              </ul>
              <figure class="nb-fig">
                <img src="present/notebook-env.png" alt="Notebook: example environment section">
              </figure>
            </div>
          {/if}
        </main>

        <!-- section progress, styled like the template's segmented section bar -->
        <footer class="path">
          {#each sections as s}
            <button class="seg" class:active={s.n === curSection} class:done={s.n < curSection} style="--c:{s.c}" on:click={() => jumpSection(s.n)}>
              <span class="line"></span><span class="t">{s.t}</span>
            </button>
          {/each}
        </footer>
      {/if}

      <div class="slide-num">{slide + 1}</div>
      {#if !cover}<div class="site-link">gfn-playground.jku-vds-lab.at</div>{/if}
    </div>
  </div>
{/if}

<style>
  /* Poppins (SIL OFL), served locally so the talk works offline */
  @font-face { font-family: 'Poppins'; font-weight: 300; font-display: block; src: url('../present/fonts/poppins-latin-300-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Poppins'; font-weight: 400; font-display: block; src: url('../present/fonts/poppins-latin-400-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Poppins'; font-weight: 500; font-display: block; src: url('../present/fonts/poppins-latin-500-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Poppins'; font-weight: 600; font-display: block; src: url('../present/fonts/poppins-latin-600-normal.woff2') format('woff2'); }

  :global(html), :global(body) { margin: 0; padding: 0; height: 100%; overflow: hidden; background: #fff; }
  .viewport { position: fixed; inset: 0; background: #fff; }
  .stage {
    --purple: #443983; --teal: #21918c; --ink: #000; --title: #333; --muted: #6b6b70; --light: #eeeeee; --line: #d9d6e8;
    --mx: 150px;
    position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0;
    display: flex; flex-direction: column; overflow: hidden;
    font-family: 'Poppins', sans-serif; font-weight: 300; color: var(--ink); font-size: 40px; line-height: 1.4;
  }
  b { color: var(--purple); font-weight: 600; }

  /* header (template: title top left, SemiBold) */
  .bar { padding: 100px var(--mx) 0; }
  .bar h1 { margin: 0; font-size: 60px; font-weight: 600; line-height: 1.2; color: var(--title); }

  .content { flex: 1; min-height: 0; padding: 40px var(--mx) 30px; display: flex; flex-direction: column; justify-content: center; }

  /* fragments */
  .frag { opacity: 0; transform: translateY(12px); transition: opacity .35s ease, transform .35s ease; }
  .frag.in { opacity: 1; transform: none; }

  .cols { display: flex; gap: 80px; align-items: center; height: 100%; }
  .cols > * { flex: 1; min-width: 0; }

  /* bullets (template: small dark dot) */
  ul.ticks { margin: 0; padding: 0; list-style: none; }
  ul.ticks li { position: relative; padding-left: 40px; margin-bottom: 30px; }
  ul.ticks li::before { content: ""; position: absolute; left: 4px; top: 0.62em; width: 11px; height: 11px; border-radius: 50%; background: var(--title); }
  ul.ticks.narrow { flex: 0 0 640px; }

  /* slide number (template: bottom right, light grey) */
  .slide-num { position: absolute; right: 52px; bottom: 30px; font-size: 22px; color: #bfbfbf; font-weight: 400; }
  /* playground link, top right on every content slide (title and end slide show it under the QR code) */
  .site-link { position: absolute; right: 52px; top: 30px; font-size: 20px; color: #9a9a9f; font-weight: 400; }

  /* ===== title / end slide ===== */
  .logos-top { position: absolute; top: 70px; right: 130px; display: flex; align-items: center; gap: 56px; }
  .logos-top img { height: 64px; }
  .logos-top img.vds { height: 150px; }
  .logos-top img.eth { height: 92px; }

  .cover { position: absolute; left: var(--mx); top: 470px; width: 1320px; }
  .cover.end { top: 240px; width: 1620px; }
  .cover-title { margin: 0; font-size: 104px; font-weight: 600; line-height: 1.1; color: var(--title); white-space: nowrap; }
  .cover-sub { margin: 26px 0 0; font-size: 48px; font-weight: 300; }
  .cover.end .cover-title { font-size: 76px; }
  .cover.end .cover-sub { font-size: 40px; margin-top: 16px; }
  .colorbar { display: flex; gap: 16px; margin: 44px 0 0; width: 1210px; }
  .colorbar span { flex: 1; height: 14px; }
  .cover.end .colorbar { margin-top: 34px; }
  .authors { margin: 44px 0 0; font-size: 28px; font-weight: 500; }
  .cover.end .authors { margin-top: 34px; }
  .affil { margin: 8px 0 0; font-size: 24px; color: var(--muted); }
  .email { margin: 10px 0 0; font-size: 26px; color: var(--teal); }

  .title-qr { position: absolute; right: 150px; bottom: 120px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .title-qr img { width: 280px; height: 280px; }
  .qr-url { font-size: 20px; color: var(--muted); }

  .end-band { position: absolute; left: 0; right: 0; bottom: 60px; height: 360px; padding: 0 var(--mx); display: flex; align-items: center; }
  .qrs { display: flex; gap: 70px; }
  .qrs figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .qrs img { width: 260px; height: 260px; }
  .qrs figcaption { font-size: 26px; font-weight: 600; }

  /* ===== content slides ===== */
  /* what: article ↔ notebook */
  .pair { display: grid; grid-template-columns: 1fr 190px 1fr; align-items: start; }
  .shot-col { margin: 0; min-width: 0; }
  .shot-head { font-size: 36px; }
  .shot-desc { font-size: 24px; color: var(--muted); margin: 4px 0 18px; min-height: 2.8em; }
  .crop { position: relative; overflow: hidden; outline: 2px solid #e4e4e4; }
  .crop img { display: block; width: 100%; }
  /* article.png is 3200×1800: drop the empty left 16.5 %, keep the top 76 % (heading, text, Colab button, DAG, caption) */
  .crop.article { aspect-ratio: 2672 / 1368; }
  .crop.article img { width: 119.76%; margin-left: -19.76%; }
  /* notebook.png is 2800×1800: drop the promo banner (top 104 px) and the bottom bar */
  .crop.notebook { aspect-ratio: 2800 / 1592; }
  .crop.notebook img { margin-top: -3.72%; }
  /* teal ring around the "Example environment" button (position measured on article.png) */
  .ring { position: absolute; left: 81.6%; top: 30.6%; width: 18.4%; height: 12.4%; border: 5px solid var(--teal); border-radius: 12px; box-sizing: border-box; }
  .link { align-self: center; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0 20px; margin-top: 60px; }
  .link-label { font-size: 20px; color: var(--teal); text-align: center; line-height: 1.25; font-weight: 400; }

  /* structure of the article: learning path */
  .lpath { display: grid; grid-template-columns: repeat(8, 1fr); gap: 18px; align-items: start; }
  .stop { display: flex; flex-direction: column; min-width: 0; }
  .thumb { height: 180px; background: #fff; outline: 2px solid #e4e4e4; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .thumb img { width: 100%; height: 100%; display: block; }
  .thumb-list { display: flex; flex-direction: column; gap: 2px; font-size: 18px; color: var(--muted); text-align: center; }
  .stop-bar { display: block; height: 10px; margin: 18px 0 14px; }
  .stop-n { font-size: 22px; font-weight: 600; color: var(--muted); }
  .stop-t { font-size: 24px; font-weight: 600; line-height: 1.2; color: var(--title); min-height: 2.4em; }
  .stop-d { font-size: 19px; line-height: 1.3; color: var(--muted); margin-top: 6px; }
  .stop-tag { margin-top: 10px; font-size: 17px; color: var(--muted); font-style: italic; }
  .stop-nb { margin-top: 10px; display: flex; align-items: center; gap: 6px; font-size: 17px; color: var(--teal); font-weight: 400; }
  .stop-nb img { height: 20px; }
  .stop.skip .thumb, .stop.skip .stop-t, .stop.skip .stop-d { opacity: .4; }

  /* gfn */
  .keyprop { flex: 0 0 600px !important; background: var(--light); padding: 30px 40px; text-align: center; font-size: 46px; }
  .keyprop .lbl { font-size: 24px; color: var(--muted); }

  /* comparisons */
  .cols.cmp { align-items: center; gap: 60px; }
  .side { flex: 0 0 500px !important; }
  .lead { font-size: 36px; margin: 0 0 30px; }
  .widget { flex: 1; }
  .widget :global(.cmp-card) { margin: 0; font-size: 20px; }
  .widget :global(.cmp-tabs button), .widget :global(.cmp-controls button) { font-size: 20px !important; padding: 8px 16px !important; }
  .widget :global(.cmp-controls) { font-size: 20px !important; }

  /* tetris */
  .cols.tetris > .tetris-figs { flex: 0 0 620px; }
  .tetris-figs { display: grid; grid-template-columns: 1fr 1fr; gap: 30px 40px; align-items: end; }
  .tetris-figs figure { margin: 0; text-align: center; }
  .tetris-figs figure.wide { grid-column: span 2; }
  .tetris-figs img { max-height: 250px; max-width: 100%; }
  figcaption { font-size: 26px; color: var(--muted); margin-top: 10px; text-align: center; }
  .video-col { height: 100%; display: flex; align-items: center; }

  /* DAG: the article figure, enlarged; anchored to the top so it does not move when the formulas change */
  .dag-wrap { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; height: 100%; }
  .dag-wrap :global(.dag-svg) { width: 960px !important; height: auto; flex: none; margin: 0 auto !important; }
  .dag-wrap :global(.mathexpl) { display: none; }
  .tb-wrap { justify-content: center; }
  .tb-wrap :global(.dag-svg) { width: 900px !important; }
  .dag-wrap :global(.formula-table) { width: 1500px !important; font-size: 24px !important; margin: 0 auto !important; }
  .dag-wrap :global(.formula-table td) { height: auto !important; padding: 8px 0 !important; }
  .dag-wrap :global(.formula-table td:first-child) { width: 180px !important; font-family: 'Poppins', sans-serif; font-weight: 600; }
  /* same table style as the flow slide (Fig. 8); after it so the wider label column wins */
  .tb-wrap :global(.formula-table td) { border-top: 0 !important; }
  .tb-wrap :global(.formula-table td:first-child) { width: 240px !important; }

  /* training */
  .runs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; align-items: start; }
  .runs figure { margin: 0; }
  .runs img { width: 100%; }

  /* playground */
  figure.pg { margin: 0; height: 100%; display: flex; flex-direction: column; min-height: 0; }
  figure.pg :global(.media) { flex: 1; min-height: 0; }

  /* applications */
  .cols.nb { gap: 60px; }
  .cols.nb > ul { flex: 0 0 820px; }
  .nb-fig { margin: 0; }
  .nb-fig img { width: 100%; display: block; }
  .nb-fig figcaption { font-size: 22px; color: var(--muted); margin-top: 12px; }
  .apps { columns: 2; column-gap: 80px; }
  .apps li { break-inside: avoid; }
  .cite { display: block; font-size: 24px; color: var(--muted); }

  /* section progress (template: segmented bar, current section colored, others light grey) */
  .path { display: grid; grid-template-columns: repeat(9, 1fr); gap: 16px; padding: 0 var(--mx) 34px; }
  .path .seg { background: none; border: 0; padding: 0; font: inherit; cursor: pointer; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; text-align: left; }
  .path .line { display: block; width: 100%; height: 8px; background: var(--light); }
  .path .t { font-size: 18px; color: #bfbfbf; font-weight: 400; }
  .path .seg.done .line { background: var(--c); opacity: .35; }
  .path .seg.active .line { background: var(--c); }
  .path .seg.active .t { color: var(--title); font-weight: 600; }

  /* notes window */
  .notes { font-family: 'Poppins', sans-serif; padding: 24px 36px; height: 100vh; box-sizing: border-box; overflow: auto; background: #1d1d1f; color: #eee; }
  .notes-top { display: flex; gap: 20px; align-items: center; color: #aaa; }
  .timer { font-size: 44px; font-weight: 600; color: #fff; font-variant-numeric: tabular-nums; }
  .notes h1 { color: #9f95e0; margin: 18px 0 8px; font-weight: 600; }
  .notes-text { font-size: 26px; line-height: 1.5; font-weight: 300; }
  .notes-next { color: #888; font-size: 20px; }
  .notes-nav { display: flex; gap: 12px; margin-top: 20px; }
  .notes button { font: inherit; font-size: 18px; padding: 8px 16px; border-radius: 6px; border: 1px solid #555; background: #333; color: #eee; cursor: pointer; }
</style>
