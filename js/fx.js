/* ============================================================
   fx.js — the particle layer. Confetti ribbons with 3D flip,
   fireworks with trailing sparks, pop bursts, cursor dust.
   One canvas, one rAF loop, capped population.
   ============================================================ */

window.FX = (function () {

  const cv = document.getElementById("fx");
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let vw = 0, vh = 0, dpr = 1;
  let last = 0, running = false;

  const P = [];
  const MAX = 1400;

  const PALETTE = [
    "#ff9ec4", "#ff6fa5", "#ffd9a0", "#f6c177",
    "#c9a7ff", "#9ef0d8", "#ffffff", "#ffb3d1"
  ];

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.floor(vw * dpr);
    cv.height = Math.floor(vh * dpr);
    cv.style.width = vw + "px";
    cv.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function add(p) {
    if (P.length >= MAX) P.shift();
    p.px = p.x; p.py = p.y;
    P.push(p);
  }

  function ensure() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }

  /* ── emitters ────────────────────────────────────────────── */

  function confetti(x, y, count, opts) {
    opts = opts || {};
    const spread = opts.spread != null ? opts.spread : Math.PI * 2;
    const dir = opts.dir != null ? opts.dir : -Math.PI / 2;
    const power = opts.power || 1;
    const n = reduce ? Math.min(count, 24) : count;

    for (let i = 0; i < n; i++) {
      const a = dir + rnd(-spread / 2, spread / 2);
      const sp = rnd(240, 720) * power;
      const ribbon = Math.random() < .45;
      add({
        kind: "confetti",
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: rnd(760, 1150),
        drag: rnd(.86, .94),
        w: ribbon ? rnd(5, 8) : rnd(7, 12),
        h: ribbon ? rnd(13, 22) : rnd(7, 12),
        rot: rnd(0, 6.28),
        vr: rnd(-9, 9),
        flip: rnd(0, 6.28),
        vflip: rnd(4, 12),
        color: opts.color || pick(PALETTE),
        life: rnd(2.6, 4.6),
        age: 0,
        wob: rnd(0, 6.28),
        ribbon
      });
    }
    ensure();
  }

  function sparks(x, y, count, opts) {
    opts = opts || {};
    const n = reduce ? Math.min(count, 14) : count;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.2832);
      const sp = rnd(60, opts.power || 420) * (0.35 + Math.random());
      add({
        kind: "spark",
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: opts.g != null ? opts.g : 380,
        drag: opts.drag || .90,
        r: rnd(1, 2.8),
        color: opts.color || pick(PALETTE),
        life: rnd(.6, opts.life || 1.5),
        age: 0
      });
    }
    ensure();
  }

  function dust(x, y) {
    if (reduce) return;
    add({
      kind: "spark",
      x: x + rnd(-3, 3), y: y + rnd(-3, 3),
      vx: rnd(-18, 18), vy: rnd(-26, 4),
      g: 24, drag: .94,
      r: rnd(.7, 1.9),
      color: pick(["#ffd9a0", "#ff9ec4", "#c9a7ff", "#ffffff"]),
      life: rnd(.5, 1.0), age: 0
    });
    ensure();
  }

  function firework(x, y, color) {
    const tx = x != null ? x : rnd(vw * .14, vw * .86);
    const ty = y != null ? y : rnd(vh * .12, vh * .48);
    add({
      kind: "rocket",
      x: tx + rnd(-40, 40), y: vh + 10,
      vx: 0, vy: -(vh - ty) / rnd(.95, 1.25),
      targetY: ty,
      g: 220, drag: 1,
      color: color || pick(PALETTE),
      life: 3, age: 0
    });
    ensure();
  }

  function explode(x, y, color) {
    const c = color || pick(PALETTE);
    const n = reduce ? 30 : 110;
    const ring = rnd(280, 470);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + rnd(-.05, .05);
      const sp = ring * rnd(.55, 1.05);
      add({
        kind: "spark",
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 150, drag: .935,
        r: rnd(1.2, 2.6),
        color: Math.random() < .18 ? "#ffffff" : c,
        life: rnd(1.1, 2.1), age: 0,
        trail: true
      });
    }
    sparks(x, y, 18, { color: "#fff8e7", power: 140, life: .8, g: 40 });
    if (window.Sound) Sound.firework();
  }

  function cannons() {
    confetti(0, vh * .96, 110, { dir: -Math.PI / 3.1, spread: .9, power: 1.35 });
    confetti(vw, vh * .96, 110, { dir: -Math.PI + Math.PI / 3.1, spread: .9, power: 1.35 });
  }

  function rain(ms) {
    const end = performance.now() + (ms || 1400);
    (function tick() {
      if (performance.now() > end) return;
      confetti(rnd(0, vw), -20, 5, { dir: Math.PI / 2, spread: .8, power: .28 });
      requestAnimationFrame(tick);
    })();
  }

  /* ── main loop ───────────────────────────────────────────── */

  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, vw, vh);

    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.age += dt;
      p.px = p.x; p.py = p.y;

      if (p.kind === "rocket") {
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // trail
        add({
          kind: "spark", x: p.x, y: p.y,
          vx: rnd(-14, 14), vy: rnd(10, 50),
          g: 30, drag: .9, r: rnd(.8, 1.7),
          color: p.color, life: rnd(.25, .5), age: 0
        });
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, 6.2832);
        ctx.fillStyle = "#fff";
        ctx.fill();
        if (p.vy >= -20 || p.y <= p.targetY) {
          P.splice(i, 1);
          explode(p.x, p.y, p.color);
        }
        continue;
      }

      const k = Math.pow(p.drag, dt * 60);
      p.vx *= k; p.vy *= k;
      p.vy += p.g * dt;

      if (p.kind === "confetti") {
        p.wob += dt * 6;
        p.x += (p.vx + Math.sin(p.wob) * 34) * dt;
      } else {
        p.x += p.vx * dt;
      }
      p.y += p.vy * dt;

      const lifeLeft = 1 - p.age / p.life;
      if (lifeLeft <= 0 || p.y > vh + 80) { P.splice(i, 1); continue; }
      const alpha = Math.min(1, lifeLeft * 2.4);

      if (p.kind === "confetti") {
        p.rot += p.vr * dt;
        p.flip += p.vflip * dt;
        const sy = Math.cos(p.flip);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.scale(1, Math.max(0.08, Math.abs(sy)));
        // subtle shading on the "back" of the ribbon
        ctx.globalAlpha = alpha * (sy < 0 ? .55 : 1);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      } else {
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = "lighter";
        if (p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.r;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.2832);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }
    }
    ctx.globalAlpha = 1;

    if (P.length === 0) { running = false; return; }
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();

  return { confetti, sparks, dust, firework, explode, cannons, rain, resize,
           get count() { return P.length; } };
})();
