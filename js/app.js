/* ============================================================
   app.js — scene director, cake / candles, letter,
   wish cards, balloons, finale.
   ============================================================ */

(function () {

  const C = window.CONFIG;
  const $  = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover: none)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const scenes = $$(".scene");
  const state = { idx: -1, visited: new Set(), candlesOut: 0, popped: 0, started: false };

  /* ══ scene director ═══════════════════════════════════════ */

  function go(i, opts) {
    i = Math.max(0, Math.min(scenes.length - 1, i));
    if (i === state.idx) return;
    const prev = state.idx;
    state.idx = i;

    scenes.forEach((s, n) => {
      s.classList.toggle("active", n === i);
      s.setAttribute("aria-hidden", n === i ? "false" : "true");
      if (n === i) s.scrollTop = 0;   // tall scenes always start at the top
    });
    $$("#dots button").forEach((d, n) => {
      d.classList.toggle("on", n === i);
      d.classList.toggle("seen", state.visited.has(n));
      d.setAttribute("aria-current", n === i ? "step" : "false");
    });

    if (!(opts && opts.silent) && prev !== -1) Sound.whoosh();
    document.body.dataset.scene = i;

    if (!state.visited.has(i)) { state.visited.add(i); firstVisit(i); }
    else revisit(i);

    syncScrollCue();
  }

  /* show a nudge only when the current scene actually overflows and
     hasn't been scrolled yet — matters on phones, where the scrollbar
     is hidden and the button can sit below the fold */
  let cueTimer;
  function syncScrollCue() {
    clearTimeout(cueTimer);
    cueTimer = setTimeout(() => {
      const s = scenes[state.idx];
      const cue = $("#scrollCue");
      if (!s || !cue) return;
      // only nudge when there's something meaningful below the fold
      const overflows = s.scrollHeight > s.clientHeight + 56;
      cue.hidden = !(overflows && s.scrollTop < 24);
    }, 260);
  }

  function firstVisit(i) {
    if (i === 1) buildCake();
    if (i === 3) buildWishes();
    if (i === 4) buildBalloons();
    if (i === 5) finale();
  }

  function revisit(i) {
    finaleLoop(i === 5);
  }

  function buildDots() {
    const labels = ["The gift", "The cake", "The letter", "The wishes", "The balloons", "The finale"];
    const nav = $("#dots");
    labels.forEach((label, n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.innerHTML = `<span class="dot-i"></span><span class="dot-tip">${label}</span>`;
      b.addEventListener("click", () => go(n));
      nav.appendChild(b);
    });
  }

  /* ══ scene 0 — the gift ═══════════════════════════════════ */

  function setupGift() {
    $("#introName").textContent = C.name;

    const gift = $("#gift");
    let opened = false;

    gift.addEventListener("click", async () => {
      if (opened) return;
      opened = true;
      state.started = true;

      Sound.unlock();
      if (C.musicOn) { Sound.startMusic(); syncMusicBtn(); }

      gift.classList.add("shaking");
      $("#giftHint").classList.add("gone");
      await wait(reduce ? 100 : 620);

      gift.classList.remove("shaking");
      gift.classList.add("opened");
      Sound.chime();

      const r = gift.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * .42;

      FX.confetti(cx, cy, 150, { dir: -Math.PI / 2, spread: Math.PI * 1.1, power: 1.15 });
      FX.sparks(cx, cy, 60, { color: "#ffd9a0", power: 520, life: 1.6, g: 200 });
      flash(.55);

      await wait(reduce ? 200 : 900);
      go(1);
    });
  }

  /* ══ scene 1 — the cake ═══════════════════════════════════ */

  const CANDLE_COUNT = 5;

  function buildCake() {
    const holder = $("#candles");
    if (holder.childElementCount) return;
    for (let i = 0; i < CANDLE_COUNT; i++) {
      const c = document.createElement("button");
      c.className = "candle";
      c.type = "button";
      c.style.setProperty("--i", i);
      c.setAttribute("aria-label", "Candle " + (i + 1));
      c.innerHTML = `
        <span class="flame"><span class="flame-core"></span></span>
        <span class="wick"></span>
        <span class="stick"></span>`;
      c.addEventListener("click", () => extinguish(c));
      holder.appendChild(c);
    }

    $("#tapBtn").addEventListener("click", () => blowAll());
  }

  function extinguish(el) {
    if (el.classList.contains("out")) return;
    el.classList.add("out");
    state.candlesOut++;

    const r = el.getBoundingClientRect();
    FX.sparks(r.left + r.width / 2, r.top + 4, 8,
      { color: "#ffb066", power: 90, life: .7, g: -40, drag: .9 });

    const smoke = document.createElement("span");
    smoke.className = "smoke";
    el.appendChild(smoke);
    setTimeout(() => smoke.remove(), 2600);

    const lit = CANDLE_COUNT - state.candlesOut;
    $("#cakeLight").style.setProperty("--lit", lit / CANDLE_COUNT);

    if (state.candlesOut >= CANDLE_COUNT) wishGranted();
  }

  async function blowAll() {
    Sound.breath();
    const live = $$(".candle:not(.out)");
    for (const c of live) { extinguish(c); await wait(reduce ? 0 : 120); }
  }

  async function wishGranted() {
    $("#cake").classList.add("all-out");
    await wait(500);

    Sound.sparkle(7);
    FX.cannons();
    FX.rain(1200);
    flash(.35);

    $("#blowPanel").classList.add("gone");
    await wait(reduce ? 0 : 300);        // let the old panel clear before the new one lands
    reveal($("#afterWish"));
  }

  /* ══ scene 2 — the letter ═════════════════════════════════ */

  function setupLetter() {
    const env = $("#envelope");
    const letter = $("#letter");
    let open = false;

    const openIt = async () => {
      if (open) return;
      open = true;
      Sound.whoosh();
      env.classList.add("open");
      await wait(reduce ? 60 : 700);
      env.classList.add("release");
      reveal(letter);
      Sound.sparkle(4);

      $("#letterTo").textContent = (C.letterTo || "Dear {name},").replace("{name}", C.name);

      const body = $("#letterBody");
      body.innerHTML = "";
      let delay = 350;
      C.letter.forEach(par => {
        const p = document.createElement("p");
        p.className = "para";
        body.appendChild(p);
        delay = revealWords(p, par, delay) + 220;
      });
      const sign = $("#letterSign");
      sign.textContent = C.signature;
      sign.style.animationDelay = delay + "ms";
      sign.classList.add("sign-in");

      syncScrollCue();   // the letter just made this scene much taller
    };

    env.addEventListener("click", openIt);
    env.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openIt(); }
    });
  }

  function revealWords(el, text, startDelay) {
    const words = text.split(/\s+/);
    const per = reduce ? 0 : 42;
    el.innerHTML = words.map((w, i) =>
      `<span class="w" style="animation-delay:${startDelay + i * per}ms">${escapeHTML(w)}</span>`
    ).join(" ");
    return startDelay + words.length * per;
  }

  /* un-hide an element and start its transition in the same tick */
  function reveal(el) {
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add("in");
  }

  const escapeHTML = s => s.replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ══ scene 3 — the wish cards ═════════════════════════════ */

  function buildWishes() {
    const grid = $("#wishGrid");
    if (grid.childElementCount) return;

    C.wishes.forEach((w, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "wcard";
      card.style.setProperty("--i", i);
      card.setAttribute("aria-label", w.title);
      card.innerHTML = `
        <span class="wcard-inner">
          <span class="wface wfront">
            <span class="wicon">${w.icon}</span>
            <span class="wtitle">${escapeHTML(w.title)}</span>
            <span class="wflip">flip</span>
          </span>
          <span class="wface wback">
            <span class="wtext">${escapeHTML(w.text)}</span>
          </span>
        </span>`;

      card.addEventListener("click", () => {
        card.classList.toggle("flipped");
        Sound.sparkle(2);
        const r = card.getBoundingClientRect();
        FX.sparks(r.left + r.width / 2, r.top + r.height / 2, 14,
          { color: "#ffd9a0", power: 220, life: .9, g: 120 });
      });

      if (!isTouch) attachTilt(card);
      grid.appendChild(card);
    });
  }

  function attachTilt(el) {
    let raf = null, tx = 0, ty = 0, cx = 0, cy = 0;
    const render = () => {
      raf = null;
      cx += (tx - cx) * .18;
      cy += (ty - cy) * .18;
      el.style.setProperty("--rx", cy.toFixed(2) + "deg");
      el.style.setProperty("--ry", cx.toFixed(2) + "deg");
      if (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05) raf = requestAnimationFrame(render);
    };
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 18;
      ty = -((e.clientY - r.top) / r.height - .5) * 18;
      el.style.setProperty("--gx", ((e.clientX - r.left) / r.width * 100) + "%");
      el.style.setProperty("--gy", ((e.clientY - r.top) / r.height * 100) + "%");
      if (!raf) raf = requestAnimationFrame(render);
    });
    el.addEventListener("pointerleave", () => {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(render);
    });
  }

  /* ══ scene 4 — balloons ═══════════════════════════════════ */

  const BALLOON_COLORS = [
    ["#ff9ec4", "#ff5b96"], ["#c9a7ff", "#8a5bff"], ["#ffd9a0", "#f6a83c"],
    ["#9ef0d8", "#33c9a4"], ["#a8d5ff", "#4a97ff"], ["#ffb3d1", "#ff77ab"]
  ];

  function buildBalloons() {
    const field = $("#balloonField");
    if (field.childElementCount) return;

    const total = Math.max(3, C.balloonCount | 0);
    $("#popTotal").textContent = total;

    for (let i = 0; i < total; i++) {
      const [c1, c2] = BALLOON_COLORS[i % BALLOON_COLORS.length];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "balloon";
      b.setAttribute("aria-label", "Pop balloon " + (i + 1));
      b.style.setProperty("--c1", c1);
      b.style.setProperty("--c2", c2);
      b.style.setProperty("--x", rnd(4, 92).toFixed(1) + "%");
      b.style.setProperty("--dur", rnd(11, 19).toFixed(1) + "s");
      b.style.setProperty("--delay", (-rnd(0, 14)).toFixed(1) + "s");
      b.style.setProperty("--sway", rnd(14, 46).toFixed(0) + "px");
      b.style.setProperty("--scale", rnd(.72, 1.12).toFixed(2));
      b.innerHTML = `<span class="b-body"><span class="b-shine"></span></span>
                     <span class="b-knot"></span><span class="b-string"></span>`;
      b.addEventListener("click", () => popBalloon(b, c1));
      field.appendChild(b);
    }
  }

  function popBalloon(b, color) {
    if (b.classList.contains("popped")) return;
    b.classList.add("popped");
    Sound.pop();

    const r = b.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * .42;
    FX.sparks(cx, cy, 26, { color, power: 380, life: 1.0, g: 500 });
    FX.confetti(cx, cy, 16, { spread: Math.PI * 2, power: .5, color });

    setTimeout(() => b.remove(), 420);

    state.popped++;
    $("#popNow").textContent = state.popped;

    const total = Math.max(3, C.balloonCount | 0);
    if (state.popped >= total) {
      Sound.sparkle(6);
      reveal($("#balloonNext"));
      const p = document.createElement("p");
      p.className = "balloon-reveal";
      p.textContent = C.balloonReveal;
      $(".balloon-copy .pop-count").after(p);
      FX.cannons();
    }
  }

  /* ══ scene 5 — finale ═════════════════════════════════════ */

  let fwTimer = null;

  function finale() {
    const title = C.finaleTitle;
    const holder = $("#finaleTitle");
    holder.innerHTML = title.split("").map((ch, i) =>
      `<span class="fl" style="animation-delay:${240 + i * 55}ms">${ch === " " ? "&nbsp;" : escapeHTML(ch)}</span>`
    ).join("");

    const nameEl = $("#finaleName");
    nameEl.textContent = C.name + (C.age ? " · " + C.age : "");
    nameEl.style.setProperty("--namelen", nameEl.textContent.length);
    $("#finaleSub").textContent = C.finaleSub;

    setTimeout(() => { FX.cannons(); Sound.chime(); }, 500);
    setTimeout(() => FX.rain(2200), 900);
    finaleLoop(true);

    if (!isTouch) attachTilt($(".finale-name"));
  }

  function finaleLoop(on) {
    clearInterval(fwTimer);
    fwTimer = null;
    if (!on || reduce) return;
    fwTimer = setInterval(() => {
      if (document.hidden) return;
      FX.firework();
      if (Math.random() < .35) setTimeout(() => FX.firework(), 260);
    }, 1500);
  }

  function setupFinaleButtons() {
    $("#moreConfetti").addEventListener("click", () => {
      FX.cannons(); FX.rain(900); Sound.sparkle(6);
      FX.firework();
    });

    $("#replayBtn").addEventListener("click", () => {
      state.visited.clear();
      state.candlesOut = 0;
      state.popped = 0;
      $("#candles").innerHTML = "";
      $("#cake").classList.remove("all-out");
      $("#cakeLight").style.removeProperty("--lit");
      $("#blowPanel").classList.remove("gone");
      $("#afterWish").hidden = true;
      $("#afterWish").classList.remove("in");
      $("#balloonField").innerHTML = "";
      $("#popNow").textContent = "0";
      const rev = $(".balloon-reveal"); if (rev) rev.remove();
      $("#balloonNext").hidden = true;
      $("#balloonNext").classList.remove("in");
      $("#envelope").className = "envelope";
      $("#letter").hidden = true;
      $("#letter").classList.remove("in");
      $("#gift").classList.remove("opened");
      $("#giftHint").classList.remove("gone");
      finaleLoop(false);
      state.idx = -1;
      go(0, { silent: true });
      // gift click handler guards with its own `opened` flag, so rebind
      rebindGift();
    });

    if (navigator.share) {
      const s = $("#shareBtn");
      s.hidden = false;
      s.addEventListener("click", async () => {
        try {
          await navigator.share({
            title: "Happy Birthday, " + C.name,
            text: "A little something I made for you ✦",
            url: location.href
          });
        } catch (e) {}
      });
    } else {
      const s = $("#shareBtn");
      s.hidden = false;
      s.textContent = "⧉ Copy link";
      s.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          toast("Link copied ✦");
        } catch (e) { toast("Couldn't copy — select the address bar instead"); }
      });
    }
  }

  function rebindGift() {
    const old = $("#gift");
    const fresh = old.cloneNode(true);
    old.replaceWith(fresh);
    setupGift();
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    reveal(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove("in");
      setTimeout(() => (t.hidden = true), 400);
    }, 2400);
  }

  /* ══ chrome: music, fullscreen, cursor, keys ══════════════ */

  function syncMusicBtn() {
    const b = $("#musicBtn");
    const on = Sound.isPlaying();
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }

  function setupChrome() {
    $("#musicBtn").addEventListener("click", () => {
      Sound.unlock();
      if (Sound.isPlaying()) Sound.stopMusic(); else Sound.startMusic();
      syncMusicBtn();
    });

    $("#fullBtn").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    });

    $$(".next-btn").forEach(b =>
      b.addEventListener("click", () => go(+b.dataset.goto)));

    addEventListener("keydown", e => {
      if (e.key === "ArrowRight" || e.key === "PageDown") go(state.idx + 1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(state.idx - 1);
      if (e.key === "c" || e.key === "C") { FX.cannons(); Sound.sparkle(4); }
    });

    // cursor glow + sparkle dust
    const glow = $("#cursorGlow");
    if (!isTouch) {
      let lastDust = 0;
      addEventListener("pointermove", e => {
        glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        const now = performance.now();
        if (now - lastDust > 26) { lastDust = now; FX.dust(e.clientX, e.clientY); }
      }, { passive: true });
      addEventListener("pointerdown", e => FX.sparks(e.clientX, e.clientY, 10,
        { color: "#ffd9a0", power: 200, life: .7, g: 200 }), { passive: true });
    } else {
      glow.remove();
      document.body.classList.add("touch");
    }

    // pause fireworks when the tab is hidden
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) Sound.setMuted(true);
      else Sound.setMuted(false);
    });

    // any click anywhere unlocks audio (browser autoplay policy)
    addEventListener("pointerdown", () => Sound.unlock(), { once: true });

    scenes.forEach(s => s.addEventListener("scroll", syncScrollCue, { passive: true }));
    addEventListener("resize", syncScrollCue, { passive: true });
    addEventListener("orientationchange", () => setTimeout(syncScrollCue, 400));
  }

  function flash(strength) {
    const f = $("#flash");
    f.style.setProperty("--s", strength || .4);
    f.classList.remove("go");
    void f.offsetWidth;
    f.classList.add("go");
  }

  /* ══ boot ═════════════════════════════════════════════════ */

  function boot() {
    document.title = "Happy Birthday, " + C.name + " ✦";
    buildDots();
    setupGift();
    setupLetter();
    setupFinaleButtons();
    setupChrome();

    // ?scene=N jumps straight to a scene — handy for previewing your edits
    const jump = parseInt(new URLSearchParams(location.search).get("scene"), 10);
    go(Number.isFinite(jump) ? jump : 0, { silent: true });

    document.body.classList.add("ready");
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();

})();
