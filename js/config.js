/* ============================================================
   EDIT THIS FILE — everything personal lives here.
   Nothing else needs to be touched.
   ============================================================ */

window.CONFIG = {

  /* ── Her name. This shows up everywhere. ────────────────── */
  name: "Kiru!",

  /* Optional: the age she's turning. Set to null to hide it. */
  age: null,

  /* ── The letter ─────────────────────────────────────────── */
  letterTo: "Dear {Kiruthika},",

  letter: [
  "You know what? I entered college thinking I would get a degree, but somewhere along the way, I ended up finding someone like you, with whom I can share my random thoughts and be myself completely.",

  "I don't think I've ever properly told you how much you mean to me. But every time you come running to me with your happy moments, your impulsive decisions, your problems, or even the most random things you want to discuss, it reminds me how much love and trust there is in our friendship.",

  "And honestly, that means more to me than you know. You show up, you care loudly, you laugh at your own jokes before you even finish them, and honestly, the world needs more people like you.",

  "So here's to another year of you! May this year be kinder than you expect, filled with laughter that's impossible to control, happiness that finds you in the smallest moments, and memories so beautiful that you can't wait to come running and tell me all about them.",

  "And whatever you've been silently wishing for, whatever little dreams you've been holding close to your heart, I hope they all find their way to you in the most beautiful ways possible."
],

  signature: "Happy birthday my Girl! ❤️✦",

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
  finaleTitle: "Happy Birthday KIRUUUU",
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
