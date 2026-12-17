// Blessed Coffee reels for library v2 (1080x1920 MP4, 30fps): the "one photo, many posts" idea in motion.
//   node social/render-reels-v2.mjs                 all
//   node social/render-reels-v2.mjs v2-zoom         only these
//   node social/render-reels-v2.mjs --peek [ids]    6-frame contact sheet, no video
//
// A copy of render-reels.mjs's pipeline (frame(s) per frame, screenshot, ffmpeg), photos only, no 3D cup.
// Sound: social/reel-audio-v2.py (new specs on reel-audio.py's synth; no whooshes).

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = `${ROOT}/social/library-v2-reels`;
const TMP = `${ROOT}/social/.render-reels-v2-tmp`;
const FPS = 30, W = 1080, H = 1920;
const CONCURRENCY = Number(process.env.REEL_JOBS || 3);
const CHROME = process.env.CHROME_PATH || '/home/akos/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const INK = '#FAF6F0', GOLD = '#C9972A', CREAM = '#F3EDE4';
const SHOPS = {
  patisia: { address: 'ΡΟΔΟΥ 68 · ΚΑΤΩ ΠΑΤΗΣΙΑ', tags: '#blessedcoffee #katopatisia #πατησια #athenscoffee #καφες' },
  kamatero: { address: 'ΚΩΣΤΗ ΠΑΛΑΜΑ 17Α · ΚΑΜΑΤΕΡΟ', tags: '#blessedcoffee #καματερο #kamatero #athenscoffee #καφες' },
};

const uri = (p) => `data:image/${p.endsWith('.png') ? 'png' : p.endsWith('.webp') ? 'webp' : 'jpeg'};base64,${readFileSync(p).toString('base64')}`;
const logo = uri(`${ROOT}/public/blessed-logo.webp`);
const shoot = (id) => uri(`${ROOT}/social/photos/shoot/${id}.jpg`);
const META = JSON.parse(readFileSync(`${ROOT}/social/photos/cutouts/meta.json`, 'utf8'));
const AR = (id) => JSON.parse(execFileSync('python3', ['-c', `from PIL import Image, ImageOps; s = ImageOps.exif_transpose(Image.open('${ROOT}/social/photos/shoot/${id}.jpg')).size; print(s[0] / s[1])`]).toString());

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Barlow+Semi+Condensed:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: 'Barlow Semi Condensed', sans-serif; -webkit-font-smoothing: antialiased; }
  .abs { position: absolute; }
  .mark { top: 260px; left: 50%; width: 120px; margin-left: -60px; z-index: 9; }
  .foot { left: 84px; right: 84px; bottom: 250px; z-index: 9; display: flex; justify-content: space-between; padding-top: 22px;
    border-top: 1px solid rgba(10,10,10,.28); font-size: 24px; font-weight: 500; letter-spacing: .2em; color: rgba(10,10,10,.7); }
  .word { left: 0; right: 0; text-align: center; font-family: 'Playfair Display', serif; font-weight: 600; letter-spacing: -.03em; line-height: .8; color: #0A0A0A; }
  .tape { left: -300px; width: 3600px; padding: 24px 0; white-space: nowrap; background: #0A0A0A; color: ${GOLD};
    font-size: 36px; font-weight: 700; letter-spacing: .26em; box-shadow: 0 10px 24px rgba(0,0,0,.25); }
  .pol { background: #FBF8F3; padding: 24px 24px 0; box-shadow: 0 30px 50px rgba(0,0,0,.28), 0 2px 6px rgba(0,0,0,.2); }
  .pol div { overflow: hidden; } .pol img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pol p { height: 96px; }
  .say { font-family: 'Playfair Display', serif; font-weight: 600; font-size: 110px; line-height: 1; text-align: center; left: 60px; right: 60px; }
  .say em { color: ${GOLD}; }
  .sub { left: 60px; right: 60px; text-align: center; font-size: 40px; color: #CFC6BC; }
  .kicker { left: 60px; right: 60px; text-align: center; font-size: 30px; font-weight: 600; letter-spacing: .34em; text-transform: uppercase; color: ${GOLD}; }
`;
const foot = (shop, cls = '') => `<div class="abs foot ${cls}" id="foot"><span>${SHOPS[shop].address}</span><span>BLESSED.CAFE</span></div>`;

// ─── REELS ───────────────────────────────────────────────────────────────────
// Pop-out: the cup sits in its photo, the photo drops away, the cup stays on a flat gold ground with the hours behind it.
const popout = (id, shop, caption) => {
  const m = META['cup-counter'], ar = AR('cup-counter');
  const pw = H * ar, px = (W - pw) / 2; // the photo covers the frame by height
  const from = { l: px + m.x * pw, t: m.y * H, w: m.w * pw, h: m.h * H };
  const toH = 780, toW = toH * from.w / from.h, to = { l: (W - toW) / 2, t: 1440 - toH, w: toW, h: toH };
  const prices = 'ESPRESSO 2€ · FREDDO ESPRESSO 2.30€ · CAPPUCCINO 2.60€ · FREDDO CAPPUCCINO 2.60€ · ';
  return {
    id, shop, seconds: 9, caption,
    html: `<div class="abs" style="inset:0;background:${GOLD}"></div>
      <div class="abs word" id="w" style="top:430px;font-size:300px;opacity:0">06:00</div>
      <img class="abs" id="ph" src="${shoot('cup-counter')}" style="left:${px}px;top:0;width:${pw}px;height:${H}px;transform-origin:${from.l + from.w / 2}px ${from.t + from.h / 2}px">
      <div class="abs" id="sh" style="left:50%;top:1405px;width:440px;height:80px;margin-left:-220px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.34),rgba(0,0,0,0));opacity:0"></div>
      <img class="abs" id="cup" src="${uri(`${ROOT}/social/photos/cutouts/cup-counter.png`)}" style="left:${from.l}px;top:${from.t}px;width:${from.w}px;height:${from.h}px">
      <div class="abs tape" id="tape" style="top:1250px;transform:rotate(-6deg) translateX(1400px)">${prices.repeat(4)}</div>
      <img class="abs mark" id="mk" src="${logo}" style="opacity:0">${foot(shop)}`,
    frame: `(s, $) => {
      const ph = $.q('#ph'), cup = $.q('#cup');
      const push = 1 + 0.04 * $.seg(s, 0, 1.8);
      const lift = $.io($.seg(s, 1.7, 3.1));
      ph.style.transform = 'scale(' + push + ')'; ph.style.opacity = 1 - $.seg(s, 1.5, 2.1);
      const F = ${JSON.stringify(from)}, T = ${JSON.stringify(to)};
      const k = (a) => $.lerp(F[a], T[a], lift);
      // while the photo still shows, the cup rides the same push so it stays glued to its shot
      const cx = F.l + F.w / 2, cy = F.t + F.h / 2, p = lift ? 1 : push;
      cup.style.left = (cx + (k('l') - cx) * p) + 'px'; cup.style.top = (cy + (k('t') - cy) * p) + 'px';
      cup.style.width = k('w') * p + 'px'; cup.style.height = k('h') * p + 'px';
      cup.style.filter = 'drop-shadow(0 ' + 34 * lift + 'px 34px rgba(0,0,0,' + .3 * lift + '))';
      $.q('#sh').style.opacity = $.seg(s, 2.6, 3.2);
      $.show('#w', $.out($.seg(s, 3.1, 3.9)), 60);
      $.q('#tape').style.transform = 'rotate(-6deg) translateX(' + ($.lerp(1400, 0, $.out($.seg(s, 4.3, 5.1))) - 60 * Math.max(0, s - 4.3)) + 'px)';
      $.show('#mk', $.seg(s, 5.4, 6), 0); $.show('#foot', $.seg(s, 5.4, 6), 0);
    }`,
  };
};

// Kamatero ad (2026-12-16, v2). The user hated v1 (a 7-shot crossfade slideshow on a synth track). Built on Reels-ad
// practice instead: looks like a phone Reel, not an ad. A question hook and the place in the first 2 s, one idea (walk up,
// walk in, sit down), hard cuts, a slight handheld drift, text as Instagram-style stickers inside the safe zone (y 300-1250),
// about 11 s. Music (2026-12-17, the user's pick of three): "Groovy Jazz" by Francisco Alvear, a real recording from Mixkit,
// whose Stock Music Free License allows online ads without credit. social/music/groovy-jazz.m4a is the section used
// (from 31.16 s of the track), cut on its bars; the shot changes c1, c2 land on bar lines.
const kamAd = ({ music, c1, c2, end } = { music: 'groovy-jazz', c1: 3.274, c2: 7.639, end: 10.89 }) => {
  // [shot, from s, to s, zoom from, zoom to, focus x %, focus y %]
  const S = [['kam-balloons', 0, c1, 1.0, 1.08, 15, 62], ['kam-inside', c1, c2, 1.04, 1.12, 50, 62], ['kam-smile', c2, end + 1, 1.03, 1.1, 52, 48]];
  // [id, text, top px, in at s, out at s (S end = stays)]
  const T = [['h1', 'Ψάχνεις καφέ<br>στο Καματερό;', 1000, .25, c1], ['o1', 'Το δικό μας<br>✨ Blessed Espresso Blend ✨', 330, c1 + .2, c2],
    ['o2', 'και νοστιμιές, φρέσκες<br>κάθε μέρα από<br>την κουζίνα μας.', 560, c1 + 1, c2],
    ['e1', 'Κάθε μέρα 06:00 – 22:00', 320, c2 + .2, 99], ['e2', 'Πέρνα να μας γνωρίσεις.', 580, c2 + 1.6, 99]];
  const pin = `<svg viewBox="0 0 24 24" width="40" height="40" fill="#E1306C"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`;
  return {
    id: 'k-ad', shop: 'kamatero', seconds: end, music,
    html: `<style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@600;700&display=swap');
        .stk { left: 0; right: 0; text-align: center; font-family: Inter, sans-serif; font-weight: 700; font-size: 58px; line-height: 1.45; opacity: 0; }
        .stk span { background: #fff; color: #111; padding: 9px 22px; border-radius: 14px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
        .loc { left: 50%; top: 440px; transform: translateX(-50%); opacity: 0; background: #fff; border-radius: 18px; padding: 16px 30px 16px 22px;
          display: flex; align-items: center; gap: 12px; font-family: Inter, sans-serif; font-weight: 700; font-size: 44px; color: #111; white-space: nowrap;
          box-shadow: 0 8px 30px rgba(0,0,0,.25); }</style>
      <div class="abs" style="inset:0;background:#000"></div>
      ${S.map(([id], i) => `<img class="abs" id="s${i}" src="${shoot(id)}" style="inset:-40px;width:1160px;height:2000px;object-fit:cover;opacity:0">`).join('')}
      ${T.map(([id, t, top]) => `<div class="abs stk" id="${id}" style="top:${top}px"><span>${t}</span></div>`).join('')}
      <div class="abs loc" id="loc">${pin}Κωστή Παλαμά 17Α, Καματερό</div>`,
    frame: `(s, $) => {
      const S = ${JSON.stringify(S)}, T = ${JSON.stringify(T)};
      // handheld: two slow sines per axis, a few px, never a shake
      const hx = 7 * Math.sin(s * 1.3) + 3 * Math.sin(s * 3.1 + 1), hy = 5 * Math.sin(s * 1.7 + 2) + 2 * Math.sin(s * 2.9), hr = .25 * Math.sin(s * .9);
      S.forEach(([id, a, b, z0, z1, fx, fy], i) => {
        const e = $.q('#s' + i), on = s >= a && s < b;
        e.style.opacity = on ? 1 : 0;
        if (!on) return;
        const t = $.io($.seg(s, a, b));
        e.style.transformOrigin = fx + '% ' + fy + '%';
        e.style.transform = 'translate(' + hx + 'px,' + hy + 'px) rotate(' + hr + 'deg) scale(' + $.lerp(z0, z1, t) + ')';
      });
      // stickers pop in on a small spring (overshoot, settle), cut out with their shot
      const pop = (k) => k <= 0 ? 0 : 1 + 0.12 * Math.exp(-7 * k) * Math.sin(14 * k) - (1 - Math.min(1, k * 6)) * .4;
      T.forEach(([id, , , a, b]) => {
        const e = $.q('#' + id), k = s - a, on = s >= a && s < b;
        e.style.opacity = on ? Math.min(1, k * 8) : 0;
        e.style.transform = 'scale(' + (on ? pop(k) : 1) + ')';
      });
      const l = $.q('#loc'), k = s - ${c2 + .7};
      l.style.opacity = k > 0 ? Math.min(1, k * 8) : 0;
      l.style.transform = 'translateX(-50%) scale(' + (k > 0 ? pop(k) : 1) + ')';
    }`,
    caption: {
      el: 'Το Blessed άνοιξε στο Καματερό: Κωστή Παλαμά 17Α, κάθε μέρα 06:00 – 22:00. Espresso 2€ με το δικό μας Blessed Espresso Blend, μπαγκέτες, burger και κρέπες. Πέρνα να μας γνωρίσεις.',
      en: 'Blessed is open in Kamatero: Kosti Palama 17A, every day 06:00 – 22:00. Espresso €2 with our own Blessed Espresso Blend, baguettes, burgers and crepes. Come and say hello.',
    },
  };
};

const REELS = [
  kamAd(),
  popout('v2-popout', 'patisia', {
    el: 'Ένα ποτήρι, βγαλμένο από τη φωτογραφία του. Espresso 2€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Ρόδου 68, κάθε μέρα από τις 06:00.',
    en: 'One cup, lifted out of its photo. Espresso €2, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Rodou 68, every day from 6am.',
  }),
  popout('k-popout', 'kamatero', {
    el: 'Espresso 2€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Καματερό, Κωστή Παλαμά 17Α, κάθε μέρα από τις 06:00.',
    en: 'Espresso €2, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Kamatero, Kosti Palama 17A, every day from 6am.',
  }),
  // Zoom: starts inside the crema, pulls back to the whole shot, then the price.
  {
    id: 'v2-zoom', shop: 'patisia', seconds: 9,
    html: `<img class="abs" id="ph" src="${shoot('crema-double')}" style="left:${(W - H * AR('crema-double')) / 2}px;top:0;width:${H * AR('crema-double')}px;height:${H}px;transform-origin:44% 62%">
      <div class="abs" id="shade" style="inset:0;opacity:0;background:linear-gradient(180deg,rgba(8,8,8,.55) 0%,rgba(8,8,8,0) 22%,rgba(8,8,8,0) 45%,rgba(6,6,6,.8) 64%,rgba(6,6,6,.95) 84%)"></div>
      <img class="abs mark" id="mk" src="${logo}" style="filter:invert(1);opacity:0">
      <div class="abs kicker" id="k" style="bottom:640px;opacity:0">Ρόδου 68 · από τις 06:00</div>
      <div class="abs say" id="t" style="bottom:450px;color:${INK};opacity:0">Espresso<br><em>2€.</em></div>
      ${foot('patisia', 'dark')}`,
    frame: `(s, $) => {
      $.q('#ph').style.transform = 'scale(' + $.lerp(2.2, 1, $.io($.seg(s, 0.2, 6))) + ')';
      $.q('#shade').style.opacity = $.seg(s, 5.6, 6.4);
      $.show('#mk', $.seg(s, 6, 6.6), 0); $.show('#k', $.out($.seg(s, 6.1, 6.7)), 30); $.show('#t', $.out($.seg(s, 6.3, 7)), 40); $.show('#foot', $.seg(s, 6.4, 7), 0);
    }`,
    caption: {
      el: 'Από τη σταγόνα ως το ποτήρι. Espresso 2€ με το δικό μας Blessed Espresso Blend. Ρόδου 68, από τις 06:00.',
      en: 'From the drop to the cup. Espresso €2 with our own Blessed Espresso Blend. Rodou 68, from 6am.',
    },
  },
  // Polaroids: six prints land on the table one after another, the shop last.
  (() => {
    const P = [['cup-counter', 120, 400, -8], ['crema-double', 470, 360, 6], ['vitrine-window', 90, 760, 5], ['milk-steam', 500, 740, -5], ['beans-hopper', 300, 560, 3]];
    const prints = P.map(([id, x, y, r], i) => `<div class="abs pol" id="p${i}" style="left:${x}px;top:${y}px;width:${468}px;transform:rotate(${r}deg)" data-r="${r}"><div style="height:520px"><img src="${shoot(id)}"></div><p></p></div>`).join('')
      + `<div class="abs pol" id="p5" style="left:110px;top:540px;width:860px;transform:rotate(-2deg)" data-r="-2"><div style="height:${Math.round(812 / AR('storefront-leaves'))}px"><img src="${shoot('storefront-leaves')}"></div><p></p></div>`;
    return {
      id: 'v2-polaroids', shop: 'patisia', seconds: 10,
      html: `<div class="abs" style="inset:0;background:${CREAM}"></div>${prints}
        <img class="abs mark" id="mk" src="${logo}" style="opacity:0">
        <div class="abs say" id="t" style="top:1420px;color:#0A0A0A;font-size:96px;opacity:0">Ρόδου <em style="color:#8A6414">68.</em></div>
        <div class="abs sub" id="u" style="top:1540px;color:#6B5A4C;opacity:0">Κάθε μέρα 06:00 – 22:00</div>${foot('patisia')}`,
      frame: `(s, $) => {
        for (let i = 0; i < 6; i++) {
          const e = $.q('#p' + i), a = 0.5 + i * 1.05, k = $.seg(s, a, a + 0.45), r = +e.dataset.r;
          e.style.opacity = k > 0 ? 1 : 0;
          e.style.transform = 'translateY(' + (1 - $.out(k)) * -1500 + 'px) rotate(' + (r + (1 - k) * 14) + 'deg) scale(' + (1 + 0.15 * (1 - k)) + ')';
        }
        $.show('#mk', $.seg(s, 6.9, 7.4), 0); $.show('#t', $.out($.seg(s, 7.0, 7.6)), 40); $.show('#u', $.out($.seg(s, 7.3, 7.9)), 30); $.show('#foot', $.seg(s, 7.4, 8), 0);
      }`,
      caption: {
        el: 'Ένα πρωί στη Ρόδου 68, σε έξι φωτογραφίες. Κάθε μέρα 06:00 – 22:00.',
        en: 'A morning at Rodou 68, in six photos. Every day 06:00 – 22:00.',
      },
    };
  })(),
];

// ─── RENDER ──────────────────────────────────────────────────────────────────
const HELPERS = `window.$ = {
  q: (sel) => document.querySelector(sel),
  seg: (s, a, b) => Math.min(1, Math.max(0, (s - a) / (b - a))),
  lerp: (a, b, t) => a + (b - a) * t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  show: (sel, v, dy = 0) => { const e = document.querySelector(sel); e.style.opacity = v; e.style.transform = 'translateY(' + (1 - v) * dy + 'px)'; },
};`;
const argv = process.argv.slice(2), peek = argv.includes('--peek'), only = argv.filter((a) => !a.startsWith('--'));
const reels = only.length ? REELS.filter((r) => only.includes(r.id)) : REELS;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: CHROME });

async function render(reel) {
  const dir = `${TMP}/${reel.id}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS} .dark.foot { color: #D8CFC6; border-top-color: rgba(255,255,255,.2); }</style>
    <div lang="el">${reel.html}</div><script>${HELPERS}; window.F = ${reel.frame};</script>`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  const n = Math.round(reel.seconds * FPS);
  const frames = peek ? [0, 0.15, 0.3, 0.45, 0.65, 0.97].map((f) => Math.round(f * n)) : [...Array(n).keys()];
  for (const [j, i] of frames.entries()) {
    await page.evaluate((s) => window.F(s, window.$), i / FPS);
    await page.screenshot({ path: `${dir}/${String(j).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 });
  }
  await page.close();
  if (peek) {
    execFileSync('python3', ['-c', `
import sys, glob
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/*.jpg')); S = Image.new('RGB', (360 * len(fs), 640))
for i, f in enumerate(fs): S.paste(Image.open(f).resize((360, 640)), (360 * i, 0))
S.save(sys.argv[2], quality=85)`, dir, `${OUT}/${reel.id}-peek.jpg`]);
    rmSync(dir, { recursive: true, force: true });
    return console.log(`peek ${OUT}/${reel.id}-peek.jpg`);
  }
  // music: a recorded track already cut to length in social/music; otherwise our synthesized track
  if (!reel.music) execFileSync('python3', [`${ROOT}/social/reel-audio-v2.py`, dir, reel.id], { stdio: 'inherit' });
  const audio = ['-i', reel.music ? `${ROOT}/social/music/${reel.music}.m4a` : `${dir}/${reel.id}.wav`];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, ...audio,
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}/${reel.id}.mp4`]);
  writeFileSync(`${OUT}/${reel.id}.txt`, `${reel.caption.el}\n\n${reel.caption.en}\n\n${SHOPS[reel.shop].tags}\n`);
  rmSync(dir, { recursive: true, force: true });
  console.log(`rendered ${reel.id} (${reel.seconds}s)`);
}

const queue = [...reels];
await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await render(queue.shift()); }));
await browser.close();
rmSync(TMP, { recursive: true, force: true });
