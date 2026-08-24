/* ============================================================
   background.js — the living backdrop: drifting aurora blooms,
   bokeh, and a slow twinkling starfield with mouse parallax.
   ============================================================ */

window.Backdrop = (function () {

  const cv = document.getElementById("bg");
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let vw = 0, vh = 0, dpr = 1;
  let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5;
  let t = 0, raf = null;

  const stars = [];
  const bokeh = [];

  const BLOOMS = [
    { hue: 288, sat: 78, x: .18, y: .22, r: .58, sx: .00011, sy: .00017, a: .30 },
    { hue: 336, sat: 84, x: .82, y: .30, r: .50, sx: .00015, sy: .00009, a: .26 },
    { hue: 258, sat: 70, x: .50, y: .88, r: .66, sx: .00008, sy: .00013, a: .26 },
    { hue: 26,  sat: 88, x: .70, y: .74, r: .34, sx: .00019, sy: .00011, a: .16 }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.floor(vw * dpr);
    cv.height = Math.floor(vh * dpr);
    cv.style.width = vw + "px";
    cv.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function seed() {
    stars.length = 0;
    bokeh.length = 0;
    const area = vw * vh;
    const starCount = Math.min(260, Math.round(area / 5200));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: Math.random() * 1.25 + 0.25,
        p: Math.random() * Math.PI * 2,
        s: 0.4 + Math.random() * 1.4,
        d: 0.2 + Math.random() * 0.8,           // parallax depth
        h: Math.random() < .25 ? 40 : (Math.random() < .5 ? 300 : 260)
      });
    }
    const bokehCount = Math.min(26, Math.round(area / 52000));
    for (let i = 0; i < bokehCount; i++) {
      bokeh.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: 18 + Math.random() * 70,
        vy: -(0.06 + Math.random() * 0.22),
        vx: (Math.random() - .5) * 0.12,
        a: 0.04 + Math.random() * 0.09,
        p: Math.random() * Math.PI * 2,
        h: [332, 268, 36, 300][Math.floor(Math.random() * 4)]
      });
    }
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    t = now || 0;

    mx += (tmx - mx) * 0.045;
    my += (tmy - my) * 0.045;
    const px = (mx - .5), py = (my - .5);

    // base wash
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, "#0a0616");
    g.addColorStop(.55, "#120a24");
    g.addColorStop(1, "#07040f");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);

    // aurora blooms
    ctx.globalCompositeOperation = "lighter";
    for (const b of BLOOMS) {
      const dx = b.x * vw + Math.sin(t * b.sx * (reduce ? 0 : 1) + b.hue) * vw * .13 - px * 46 * b.r;
      const dy = b.y * vh + Math.cos(t * b.sy * (reduce ? 0 : 1) + b.hue) * vh * .10 - py * 46 * b.r;
      const rr = Math.max(vw, vh) * b.r;
      const rg = ctx.createRadialGradient(dx, dy, 0, dx, dy, rr);
      rg.addColorStop(0,   `hsla(${b.hue},${b.sat}%,58%,${b.a})`);
      rg.addColorStop(.45, `hsla(${b.hue},${b.sat}%,46%,${b.a * .35})`);
      rg.addColorStop(1,   `hsla(${b.hue},${b.sat}%,40%,0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, vw, vh);
    }

    // stars
    for (const s of stars) {
      const tw = reduce ? .8 : (0.45 + 0.55 * Math.sin(t * 0.001 * s.s + s.p));
      const x = s.x - px * 30 * s.d;
      const y = s.y - py * 30 * s.d;
      ctx.beginPath();
      ctx.arc(x, y, s.r * (0.7 + tw * .6), 0, 6.2832);
      ctx.fillStyle = `hsla(${s.h}, 90%, ${72 + tw * 18}%, ${0.20 + tw * 0.55})`;
      ctx.fill();
      if (s.r > 1.05) {
        ctx.fillStyle = `hsla(${s.h}, 95%, 78%, ${0.06 * tw})`;
        ctx.beginPath(); ctx.arc(x, y, s.r * 6, 0, 6.2832); ctx.fill();
      }
    }

    // bokeh
    for (const b of bokeh) {
      if (!reduce) {
        b.y += b.vy; b.x += b.vx + Math.sin(t * 0.0004 + b.p) * 0.12;
        if (b.y + b.r < -40) { b.y = vh + b.r + 20; b.x = Math.random() * vw; }
      }
      const x = b.x - px * 70;
      const y = b.y - py * 70;
      const rg = ctx.createRadialGradient(x, y, b.r * .1, x, y, b.r);
      rg.addColorStop(0,   `hsla(${b.h},90%,76%,${b.a})`);
      rg.addColorStop(.72, `hsla(${b.h},90%,66%,${b.a * .35})`);
      rg.addColorStop(1,   `hsla(${b.h},90%,60%,0)`);
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.2832); ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
  }

  function pointer(e) {
    const p = e.touches ? e.touches[0] : e;
    tmx = p.clientX / vw;
    tmy = p.clientY / vh;
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", pointer, { passive: true });
  window.addEventListener("touchmove", pointer, { passive: true });

  resize();
  raf = requestAnimationFrame(draw);

  return { resize };
})();
