/* ============================================================
   EDIT THIS FILE — everything personal lives here.
   Nothing else needs to be touched.
   ============================================================ */

window.CONFIG = {

  /* ── Her name. This shows up everywhere. ────────────────── */
  name: "Jayalakshmi",

  /* Optional: the age she's turning. Set to null to hide it. */
  age: null,

  /* ── The letter ─────────────────────────────────────────── */
  letterTo: "Dear {name},",

  letter: [
    "I couldn't wrap up a whole year of good luck, so I built you this instead a small corner of the internet that exists for exactly one reason: you.",
    "You have this way of making ordinary days feel like they're worth remembering. You show up, you care loudly, you laugh at your own jokes before you finish them and honestly, the world is a warmer place because you're in it.",
    "So here's to the year ahead. May it be kinder than you expect, louder in all the best ways, and full of the kind of moments you'll want to tell someone about the second they happen.",
    "Whatever you wished for back there I hope it finds you."
  ],

  signature: "Happy birthday. ✦",

  /* ── The six flip cards ─────────────────────────────────── */
  wishes: [
    { icon: "✨", title: "Everyday magic",  text: "May you keep finding tiny, ridiculous reasons to smile in the middle of a completely normal Tuesday." },
    { icon: "🌙", title: "Soft nights",     text: "May your sleep be deep, your worries be quiet, and your 3am thoughts be gentle with you." },
    { icon: "🌻", title: "Sunlit days",     text: "May you get more of the days that feel like golden hour — warm, slow, and in no hurry to end." },
    { icon: "💫", title: "Brave dreams",    text: "May the thing you've been quietly wanting stop feeling so far away this year." },
    { icon: "🎧", title: "A perfect song",  text: "May you find the song that becomes the soundtrack of this whole year of your life." },
    { icon: "🫶", title: "So much love",    text: "May you always feel as loved as you make everyone else feel. You deserve every bit of it." }
  ],

  /* ── Balloons ───────────────────────────────────────────── */
  balloonCount: 9,
  balloonReveal: "Told you it was worth it ✦",

  /* ── The finale ─────────────────────────────────────────── */
  finaleTitle: "Happy Birthday",
  finaleSub: "Here's to you — today, and every day after.",

  /* ── Music: play the birthday melody automatically? ─────── */
  musicOn: true
};

/* Optional: ?to=Name in the URL overrides the name above,
   so you can send a personalised link without editing anything. */
try {
  var _p = new URLSearchParams(location.search).get("to");
  if (_p) window.CONFIG.name = _p.slice(0, 24).replace(/[<>]/g, "");
} catch (e) {}
