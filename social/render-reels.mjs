// Renders Blessed Coffee Reels (1080x1920 MP4, 30fps) built around the 3D cup.
//   node social/render-reels.mjs                    all reels
//   node social/render-reels.mjs reel-panels        only these ids
//   node social/render-reels.mjs --peek [ids]       contact sheet of 6 frames per reel, no video
//
// Each reel is one page: brand ground, a type layer behind the cup, the cup scene itself
// (social/cup/cup.html in an iframe, driven through its window.pose), and a type layer in
// front. frame(s, $) poses everything for time s (seconds); every frame is a screenshot, then
// ffmpeg. Same BRAND tokens and no-invented-facts rule as render.mjs: every price, time and
// name below is in src/App.jsx. Sound: social/reel-audio.py writes each reel's own track, muxed in here.

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './cup/serve.mjs';
import { PANEL, LID, LABEL } from './cup/shots.mjs';
import { BLEND } from '../src/data/site.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = `${ROOT}/social/library-reels`;
const TMP = `${ROOT}/social/.render-reels-tmp`;
const PORT = 3012; // never 3000
const FPS = 30;
const W = 1080, H = 1920;
const CONCURRENCY = Number(process.env.REEL_JOBS || 4); // swiftshader is CPU-bound: one reel per few cores
const CHROME = process.env.CHROME_PATH || '/home/akos/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';

const BRAND = { address: 'ΡΟΔΟΥ 68 · ΚΑΤΩ ΠΑΤΗΣΙΑ', site: 'BLESSED.CAFE', ink: '#FAF6F0', gold: '#C9972A', ground: '#0A0A0A', muted: '#8A7060' };
const TAGS = '#blessedcoffee #katopatisia #πατησια #athenscoffee #καφες'; // IG caps posts at 5 hashtags

const b64 = (p) => readFileSync(p).toString('base64');
const logo = `data:image/webp;base64,${b64(`${ROOT}/public/blessed-logo.webp`)}`;
const asset = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'webp'};base64,${b64(`${ROOT}/public/${f}`)}`;
const stamp = `data:image/png;base64,${b64(`${ROOT}/social/cup/cup-watermark-white.png`)}`;

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Barlow+Semi+Condensed:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${BRAND.ground}; color: ${BRAND.ink};
    font-family: 'Barlow Semi Condensed', sans-serif; -webkit-font-smoothing: antialiased; }
  #ground { position: absolute; inset: 0; background: linear-gradient(180deg, #1B1611 0%, #110E0B 50%, #070707 100%); overflow: hidden; }
  /* Cup reels: a shoot photo as the room around the cup, blurred and darkened, dark at the bottom for type. */
  #ground img { position: absolute; left: -40px; top: -40px; width: calc(100% + 80px); height: calc(100% + 80px); object-fit: cover;
    filter: blur(14px) brightness(.48) saturate(.95); }
  #ground i { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,8,8,.4) 0%, rgba(8,8,8,.08) 25%, rgba(8,8,8,.15) 50%, rgba(6,6,6,.85) 72%, rgba(6,6,6,.96) 100%); }
  #cup { position: absolute; inset: 0; width: ${W}px; height: ${H}px; border: 0; background: transparent; }
  .layer { position: absolute; inset: 0; }
  #back { z-index: 1; } #cup { z-index: 2; } #front { z-index: 3; }
  /* Type block: bottom-anchored inside the Reels safe zone (clear of the top 250px and bottom 340px). */
  .txt { position: absolute; left: 84px; right: 84px; bottom: 360px; text-align: center; }
  .kicker { font-size: 30px; font-weight: 600; letter-spacing: .34em; text-transform: uppercase; color: ${BRAND.gold}; }
  h1 { font-family: 'Playfair Display', serif; font-weight: 600; font-size: 104px; line-height: 1.02; letter-spacing: -.015em; margin-top: 26px; }
  h1 em { font-style: italic; color: ${BRAND.gold}; }
  .lede { font-size: 40px; font-weight: 300; line-height: 1.4; color: #CFC6BC; margin-top: 24px; }
  .rule { width: 132px; height: 3px; background: ${BRAND.gold}; margin: 30px auto 0; }
  .mark { position: absolute; top: 270px; left: 50%; width: 120px; margin-left: -60px; filter: invert(1); opacity: .9; }
  .foot { position: absolute; left: 84px; right: 84px; bottom: 250px; display: flex; justify-content: space-between;
    padding-top: 22px; border-top: 1px solid #2A2422; font-size: 24px; font-weight: 500; letter-spacing: .2em; color: #6E645C; }
  .fade { opacity: 0; }
  /* Photo reels: photographer shots crossfading under a slow push-in, dark where the type sits. */
  .sh { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; }
  .sh.whole { object-fit: contain; object-position: 50% 36%; } /* signage: whole shot on the ground, never cropped */
  .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,8,8,.5) 0%, rgba(8,8,8,0) 18%,
    rgba(8,8,8,0) 45%, rgba(6,6,6,.75) 64%, rgba(6,6,6,.95) 84%); }
  .stack { position: relative; height: 215px; margin-top: 26px; } /* room for a two-line headline */
  .stack h1 { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; }
`;
// Feed action row for the ad-pour fake posts: like, comment, repost, share, save (plain outline icons),
// act([likes, comments, reposts]) adds the counts next to them.
const ACT = ['M12 20.5S3 15 3 9.2C3 6.3 5.1 4.5 7.5 4.5c1.9 0 3.5 1 4.5 2.6 1-1.6 2.6-2.6 4.5-2.6 2.4 0 4.5 1.8 4.5 4.7 0 5.8-9 11.3-9 11.3z',
  'M20.6 16.4A9 9 0 1 0 17 20.1L21 21z', 'M17 2.5l3.5 3.5L17 9.5M3.5 11V9.5A3.5 3.5 0 0 1 7 6h13.5M7 21.5L3.5 18 7 14.5M20.5 13v1.5A3.5 3.5 0 0 1 17 18H3.5',
  'M21.5 2.5L10 13M21.5 2.5l-7 19-4.5-8.5-8.5-4.5z', 'M19 21l-7-5.5L5 21V3h14z']
  .map((d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`);
const act = (counts = []) => ACT.map((svg, i) => `<i>${svg}${counts[i] ? `<b>${counts[i]}</b>` : ''}</i>`).join('');
const foot = `<div class="foot"><span>${BRAND.address}</span><span>${BRAND.site}</span></div>`;

// Photo reels (no cup): [img, from s, to s, zoom from, zoom to, pan px, whole] per shot; each fades in over
// the one before. whole: show the entire shot (landscape signage) instead of filling the frame.
const shots = (list) => list.map(([img, a, b, z0 = 1.03, z1 = 1.14, px = 0, whole = false]) =>
  `<img class="sh${whole ? ' whole' : ''}" src="/social/photos/shoot/${img}.jpg" data-a="${a}" data-b="${b}" data-z0="${z0}" data-z1="${z1}" data-px="${px}">`).join('') +
  '<div class="shade"></div>';
// A fixed kicker, headlines that swap in one spot ([html, from, to]), and an optional closing lede [html, from].
const lines = (kicker, list, lede) => `<img class="mark" src="${logo}"><div class="txt"><div class="kicker">${kicker}</div>
  <div class="stack">${list.map(([h, a, b], i) => `<h1 class="t fade" id="t${i}" data-a="${a}" data-b="${b}">${h}</h1>`).join('')}</div>
  ${lede ? `<div class="lede t fade" id="tl" data-a="${lede[1]}" data-b="99">${lede[0]}</div>` : ''}</div>${foot}`;

// ─── REELS ───────────────────────────────────────────────────────────────────
// frame(s, $) runs inside the page. $: pose(o) (the cup scene), q(sel), seg(s,a,b) -> 0..1,
// lerp, io/out/back/bounce easings, show(sel, v, dy) for fade+rise. Cup poses reuse the
// LID/LABEL light rigs and the PANEL centres measured in cup/shots.mjs.
const REELS = [
  {
    id: 'reel-reveal',
    bg: 'interior',
    seconds: 8,
    front: `<div class="txt">
      <div class="kicker fade" id="k">Est. 2024 · Κατω Πατησια</div>
      <h1 class="fade" id="h">A taste of<br><em>heaven</em><br>in every cup.</h1>
    </div>${foot}`,
    frame: (s, $) => {
      const a = $.io($.seg(s, 0, 4.2));
      $.pose({ ...$.LID, rot: $.lerp(-0.16, 0, $.out($.seg(s, 0, 5))), cam: [0, $.lerp(60, 150, a), $.lerp(1080, 830, a)], look: [0, 36, 0], fov: 26,
        keyI: 13000 * $.io($.seg(s, 0.2, 3)), keyPos: [$.lerp(320, -220, a), 420, 220], rimI: 3.5 * $.seg(s, 1.5, 3.5), env: 0.15 * $.seg(s, 1, 4), steam: s });
      $.show('#k', $.seg(s, 3.6, 4.4)); $.show('#h', $.out($.seg(s, 4.2, 5.4)), 40);
    },
    caption: {
      el: 'Γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Ρόδου 68, Κάτω Πατήσια, κάθε μέρα 06:00 – 22:00.',
      en: 'A taste of heaven in every cup. Rodou 68, Kato Patisia, every day 06:00 – 22:00.',
    },
  },
  {
    id: 'reel-panels',
    bg: 'slat-wall',
    seconds: 12, // seamless: 2 x 6s, hold 4.4s on each panel, 1.6s turn to the next
    front: `<div class="txt">
      <div id="p0" class="fade"><div class="kicker">Το σημα</div><h1>Coffee<br><em>&amp; spirits.</em></h1></div>
      <div id="p1" class="fade" style="position:absolute;left:0;right:0;bottom:0"><div class="kicker">Το συνθημα</div><h1>Γεύση απ' τον<br><em>παράδεισο.</em></h1></div>
    </div>${foot}`,
    frame: (s, $) => {
      const stops = [$.PANEL.logo, $.PANEL.slogan, 1];
      const i = Math.floor(s / 6) % 2, u = s % 6;
      const rot = $.lerp(stops[i], stops[i + 1], $.io($.seg(u, 4.4, 6)));
      $.pose({ ...$.LABEL, rot, cam: [0, 130, 750], look: [0, 40, 0], fov: 26, keyPos: [-260, 360, 420] });
      for (let k = 0; k < 2; k++) {
        const d = ((s - 6 * k + 12 + 0.5) % 12) - 0.5; // seconds since panel k's hold began, wrapped
        $.show(`#p${k}`, Math.min($.seg(d, -0.6, 0), 1 - $.seg(d, 4.3, 4.7)), 24);
      }
    },
    caption: {
      el: 'Γύρνα το ποτήρι. Το σήμα μας και το σύνθημά μας. Ρόδου 68, κάθε μέρα 06:00 – 22:00.',
      en: 'Turn the cup. Our mark and our motto. Rodou 68, every day 06:00 – 22:00.',
    },
  },
  {
    id: 'reel-flyover',
    bg: 'beans-pile',
    seconds: 8,
    front: `<div class="txt">
      <div class="kicker fade" id="k">Βρες μας</div>
      <h1 class="fade" id="h">Ρόδου 68,<br><em>Κάτω Πατήσια.</em></h1>
      <div class="lede fade" id="l">Κάθε μέρα, 06:00 – 22:00.</div>
    </div>${foot}`,
    frame: (s, $) => {
      const a = $.io($.seg(s, 0.8, 5.2));
      const phi = $.lerp(89.9, 6, a) * Math.PI / 180, r = $.lerp(620, 770, a);
      const ly = $.lerp(95, 36, a);
      $.pose({ ...$.LID, rot: $.lerp(-0.12, 0, a), cam: [0, ly + r * Math.sin(phi), r * Math.cos(phi)], look: [0, ly, 0], fov: 26,
        keyPos: [-220, 420, 240], keyAngle: $.lerp(0.35, 0.55, a), steam: s });
      $.show('#k', $.seg(s, 4.8, 5.4)); $.show('#h', $.out($.seg(s, 5.1, 6)), 40); $.show('#l', $.seg(s, 5.8, 6.5), 20);
    },
    caption: {
      el: 'Από πάνω μέχρι το σήμα. Ρόδου 68, Κάτω Πατήσια, κάθε μέρα 06:00 – 22:00.',
      en: 'From the lid down to the logo. Rodou 68, Kato Patisia, every day 06:00 – 22:00.',
    },
  },
  {
    id: 'reel-drop',
    bg: 'crema-double-2',
    seconds: 6,
    front: `<div class="txt">
      <div class="kicker fade" id="k">Espresso · 2€</div>
      <h1 class="fade" id="h">Ο καφές σου.<br><em>Έτοιμος.</em></h1>
    </div>${foot}`,
    frame: (s, $) => {
      const d = $.seg(s, 0.2, 1.6);
      const lift = 900 * (1 - $.bounce(d));
      const wob = Math.exp(-4 * Math.max(0, s - 1.1)) * Math.sin(Math.max(0, s - 1.1) * 14) * 0.06;
      $.pose({ ...$.LID, rot: 0.02, lift, tilt: wob, cam: [0, 150, 830], look: [0, 36, 0], fov: 26, keyPos: [-220, 440, 260],
        shadow: 1 - 0.8 * Math.min(1, lift / 900), steam: s > 1.6 ? s : undefined });
      $.show('#h', $.out($.seg(s, 2, 2.9)), 40); $.show('#k', $.seg(s, 2.8, 3.4));
    },
    caption: {
      el: 'Ο καφές σου, έτοιμος. Espresso 2€, κάθε μέρα από τις 06:00. Ρόδου 68.',
      en: 'Your coffee, ready. Espresso €2, every day from 6am. Rodou 68.',
    },
  },
  {
    id: 'reel-slogan',
    bg: 'interior-wide',
    seconds: 10, // seamless: the type ring makes exactly one turn
    back: `<div id="rb"></div>`,
    front: `<div id="rf"></div><div class="txt">
      <h1 style="font-size:84px">Γεύση απ' τον<br><em>παράδεισο,</em><br>σε κάθε ποτήρι.</h1>
    </div>${foot}`,
    frame: (s, $) => {
      const t = s / 10;
      $.pose({ ...$.LABEL, rot: 0.025 * Math.sin(t * Math.PI * 2), cam: [0, 150, 830], look: [0, 36, 0], fov: 26, keyPos: [-260, 360, 420] });
      const RING_Y = 820;
      const txt = 'A TASTE OF HEAVEN IN EVERY CUP · A TASTE OF HEAVEN IN EVERY CUP · ';
      const rb = $.q('#rb'), rf = $.q('#rf');
      const letters = window.letters ||= [...txt].map((ch) => {
        const e = document.createElement('span'); e.textContent = ch;
        e.style.cssText = `position:absolute;font:700 54px 'Barlow Semi Condensed';width:60px;margin-left:-30px;text-align:center;`;
        rb.appendChild(e);
        return e;
      });
      letters.forEach((e, i) => {
        const th = (i / txt.length + t) * Math.PI * 2, z = Math.cos(th);
        e.style.left = `${540 + 430 * Math.sin(th)}px`; e.style.top = `${RING_Y + 90 * z}px`;
        e.style.transform = `scaleX(${Math.max(0.05, Math.abs(z) ** 0.5)}) scale(${0.82 + 0.18 * z})`;
        // letters thin out towards the edges of the ring, so the turn reads as depth, not a pile-up
        const edge = (v) => { const k = Math.min(1, Math.max(0, (v - 0.2) / 0.45)); return k * k * (3 - 2 * k); };
        e.style.opacity = z > 0 ? edge(z) : 0.3 * edge(-z);
        e.style.color = z > 0 ? '#C9972A' : '#FAF6F0'; // gold in front reads on the white label and the dark ground alike
        e.style.textShadow = z > 0 ? '0 2px 10px rgba(0,0,0,.45)' : 'none';
        (z > 0 ? rf : rb).appendChild(e);
      });
    },
    caption: {
      el: 'Το σύνθημα που γράφει το ποτήρι μας: γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Ρόδου 68, Κάτω Πατήσια.',
      en: 'The line printed on our cup: a taste of heaven in every cup. Rodou 68, Kato Patisia.',
    },
  },
  {
    id: 'reel-hours',
    bg: 'slat-wall',
    seconds: 10,
    front: `<div class="txt">
      <div class="kicker">Καθε μερα / Every day</div>
      <h1 id="clock" style="font-size:190px;margin-top:10px;font-variant-numeric:tabular-nums">06:00</h1>
      <div class="lede fade" id="l">Από τις 06:00 έως τις 22:00.</div>
    </div>${foot}`,
    frame: (s, $) => {
      const a = $.io($.seg(s, 0.6, 7.4));
      // the key light is the sun: rises low on the left, crosses over the lid, sets low on the right
      const sun = $.lerp(-0.45, 0.45, a) * Math.PI;
      $.pose({ ...$.LID, rot: $.lerp(-0.04, 0.04, a), cam: [0, 150, 830], look: [0, 36, 0], fov: 26,
        keyPos: [480 * Math.sin(sun), 130 + 360 * Math.cos(sun), 300], keyI: 9000 + 5000 * Math.cos(sun), keyAngle: 0.5,
        exposure: 0.85 + 0.2 * Math.cos(sun), steam: s });
      const m = 6 * 60 + Math.round(15 * 60 * a / 5) * 5;
      $.q('#clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      $.q('#ground').style.filter = `brightness(${0.75 + 0.45 * Math.cos(sun)})`;
      $.show('#l', $.seg(s, 7.6, 8.3), 20);
    },
    caption: {
      el: 'Από τις 06:00 έως τις 22:00, κάθε μέρα. Ρόδου 68, Κάτω Πατήσια.',
      en: 'From 06:00 to 22:00, every day. Rodou 68, Kato Patisia.',
    },
  },
  {
    id: 'reel-delivery',
    seconds: 8,
    back: `<div id="pat" style="position:absolute;inset:-300px;opacity:.07;display:flex;flex-wrap:wrap;gap:44px 40px;--s:url(${stamp})">
      ${'<i style="width:70px;height:120px;background:var(--s) center/contain no-repeat"></i>'.repeat(220)}</div>`,
    front: `<div class="txt">
      <h1 class="fade" id="h" style="font-size:92px;margin-top:0">Φέρνουμε τον καφέ<br><em>σε σένα.</em></h1>
      <div id="tiles" style="display:flex;justify-content:center;gap:28px;margin-top:40px">
        ${['efood-logo.webp', 'wolt-logo.webp', 'box-logo.png'].map((f) => `<span class="tile fade" style="width:150px;height:150px;border-radius:30px;background:${BRAND.ink};display:flex;align-items:center;justify-content:center;padding:20px"><img src="${asset(f)}" style="max-width:100%;max-height:100%"></span>`).join('')}
      </div>
    </div>${foot}`,
    frame: (s, $) => {
      const a = $.out($.seg(s, 0, 1.6));
      $.pose({ ...$.LID, rot: $.lerp(-0.5, 0, a), lean: 0, tilt: -0.25 * (1 - a) * (1 - a), cam: [$.lerp(-520, 0, a), 150, 830], look: [$.lerp(-520, 0, a), 36, 0], fov: 26, steam: s });
      $.q('#pat').style.transform = `rotate(-12deg) translateY(${-s * 14}px)`;
      $.show('#h', $.out($.seg(s, 1.7, 2.6)), 40);
      [...document.querySelectorAll('.tile')].forEach((e, i) => {
        const v = $.seg(s, 2.8 + i * 0.35, 3.4 + i * 0.35);
        e.style.opacity = Math.min(1, v * 2); e.style.transform = `scale(${$.back(v)})`;
      });
    },
    caption: {
      el: 'Φέρνουμε τον καφέ σε σένα: e-food, Wolt και Box. Κάθε μέρα 06:00 – 22:00.',
      en: 'We bring the coffee to you: e-food, Wolt and Box. Every day 06:00 – 22:00.',
    },
  },
  // ─── Photo reels from the 2026-10-26 shoot. Like stories, they may reuse a shot that backs a feed post. ──
  {
    id: 'reel-bean-to-cup',
    photo: true,
    seconds: 12,
    back: shots([['beans-macro', 0, 2], ['grinder-fill', 2, 4], ['espresso-splash', 4, 6], ['crema-double', 6, 8], ['milk-close', 8, 10], ['staff-cup', 10, 13]]),
    front: lines('Ενα cappuccino', [['Πρώτα,<br><em>ο κόκκος.</em>', 0.3, 2], ['Μετά,<br><em>το άλεσμα.</em>', 2.1, 4], ['Ο <em>espresso.</em>', 4.1, 6],
      ['Η <em>κρέμα.</em>', 6.1, 8], ['Λίγο <em>γάλα.</em>', 8.1, 10], ['Και τέλος,<br><em>ο δικός σου.</em>', 10.1, 99]], ['Ρόδου 68 · από τις 06:00', 10.6]),
    frame: (s, $) => $.photos(s),
    caption: {
      el: 'Ένα cappuccino από την αρχή, σε 12 δευτερόλεπτα. Ρόδου 68, από τις 06:00.',
      en: 'A cappuccino from the start, in 12 seconds. Rodou 68, from 6am.',
    },
  },
  {
    id: 'reel-shop',
    photo: true,
    seconds: 10,
    back: shots([['storefront-leaves', 0, 2.5, 1, 1.05, 0, true], ['storefront-glass', 2.5, 5, 1, 1.05, 0, true], ['sign-round', 5, 7.5, 1, 1.05, 0, true], ['interior', 7.5, 11]]),
    front: lines('Ροδου 68', [['Ανοιχτά<br><em>κάθε μέρα.</em>', 0.4, 4.9], ['Από <em>το 2024.</em>', 5.1, 7.4], ['Κάτσε <em>λίγο.</em>', 7.6, 99]],
      ['Κάθε μέρα 06:00 – 22:00', 8.2]),
    frame: (s, $) => $.photos(s),
    caption: {
      el: 'Ρόδου 68, Κάτω Πατήσια. Κάθε μέρα 06:00 – 22:00. Κάτσε λίγο.',
      en: 'Rodou 68, Kato Patisia. Every day 06:00 – 22:00. Stay a while.',
    },
  },
  {
    id: 'reel-vitrine',
    photo: true,
    seconds: 10,
    back: shots([['vitrine-tall', 0, 2], ['pastry-sesame', 2, 4], ['vitrine-peinirli', 4, 6], ['pie-macro', 6, 8], ['snack-cup', 8, 11, 1, 1.05, 0, true]]), // whole: the cup sits on the edge
    front: lines('Η βιτρινα', [['Κάτι για <em>λιγούρα;</em>', 0.4, 3.9], ['Πεϊνιρλί <em>2.80€.</em>', 4.1, 5.9], ['Μην <em>αντισταθείς.</em>', 6.1, 7.9], ['Και ένας <em>καφές.</em>', 8.1, 99]],
      ['Από τις 06:00, Ρόδου 68', 8.6]),
    frame: (s, $) => $.photos(s),
    caption: {
      el: 'Κάτι για τη λιγούρα; Πεϊνιρλί 2.80€, κρουασάν 2.50€, μπουγάτσα κρέμα 2.80€, τυρόπιτα 1.60€. Η βιτρίνα γεμίζει από τις 06:00.',
      en: 'Something for the craving? Peinirli €2.80, croissant €2.50, cream bougatsa €2.80, cheese pie €1.60. The counter fills up from 6am.',
    },
  },
  {
    id: 'reel-day',
    photo: true,
    seconds: 12,
    back: shots([['storefront-glass', 0, 2, 1, 1.05, 0, true], ['staff-machine', 2, 4], ['cup-counter', 4, 6], ['vitrine-window', 6, 8], ['staff-back', 8, 10], ['shutter-faith', 10, 13]]),
    front: `<img class="mark" src="${logo}"><div class="txt">
      <div class="kicker">Καθε μερα / Every day</div>
      <h1 id="clock" style="font-size:190px;margin-top:10px;font-variant-numeric:tabular-nums">06:00</h1>
      <div class="lede fade" id="l">Από τις 06:00 έως τις 22:00.</div>
    </div>${foot}`,
    frame: (s, $) => {
      $.photos(s);
      const m = 6 * 60 + Math.round(15 * 60 * $.io($.seg(s, 0.5, 10.5)) / 5) * 5;
      $.q('#clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      $.show('#l', $.seg(s, 10.6, 11.2), 20);
    },
    caption: {
      el: 'Μια μέρα στο Blessed, από τις 06:00 ως τις 22:00. Κάθε μέρα, και Κυριακή. Ρόδου 68.',
      en: 'A day at Blessed, from 06:00 to 22:00. Every day, Sundays too. Rodou 68.',
    },
  },
  {
    id: 'reel-faith',
    photo: true,
    seconds: 7,
    back: shots([['shutter-faith', 0, 8, 1.0, 1.08, 0, true]]),
    front: lines('Ροδου 68', [['Faith<br><em>over fear.</em>', 1.2, 99]], ['Κάτω Πατήσια', 2.6]),
    frame: (s, $) => $.photos(s),
    caption: {
      el: 'Το ρολό μας, όπως το βρίσκεις πριν ανοίξουμε. Faith over fear, Ρόδου 68.',
      en: 'Our shutter, the way you find it before we open. Faith over fear, Rodou 68.',
    },
  },
  {
    id: 'reel-team',
    photo: true,
    seconds: 10,
    back: shots([['staff-profile', 0, 2.5], ['staff-wide', 2.5, 5], ['milk-steam', 5, 7.5], ['staff-cup', 7.5, 11]]), // not apron-cup: the mark sat on its logo
    front: lines('Πισω απο τον παγκο', [['<em>Καλημέρα.</em>', 0.4, 4.9], ['Τι θα <em>πάρεις;</em>', 5.1, 7.4], ['Ρόδου <em>68.</em>', 7.6, 99]],
      ['Κάθε μέρα 06:00 – 22:00', 8.2]),
    frame: (s, $) => $.photos(s),
    caption: {
      el: 'Πίσω από τον πάγκο, κάθε μέρα 06:00 – 22:00. Ο καφές σου, φτιαγμένος τη στιγμή. Ρόδου 68.',
      en: 'Behind the counter, every day 06:00 – 22:00. Your coffee, made to order. Rodou 68.',
    },
  },
  // ─── Ad: one reel drawn as two stacked feed posts (Kamatero above, Patisia below: the cup says Ρόδου 68). The top post has
  // no header: Instagram's own (the posting account) sits right above the video. The espresso falls out of
  // the top post, through its like row and caption, into the cup in the post below. The steam wand hangs out of the top
  // post down to its nozzle in the bottom one, and the steam rises from there up through both posts.
  // Real shoot photos only: espresso-logo-cup-wide has the portafilter spouts painted out (headroom over the cup, and
  // no spout in both posts) and 200px of blurred mirror on each side, so the cup can sit smaller and centred under the
  // spouts. espresso-steam-popout is the wand and spout tips cut from the machine photo. No end card: the caption
  // carries the addresses.
  // ─── Blessed Espresso Blend launch (2026-11-28, reworked 2026-12-03: coffee first, the tasting notes no longer lead, so
  // nobody reads it as a juice). Owner approval pending, posted by hand, not queued. Panels slide up one over the other
  // like cards: the hook on a shoot photo, 100% Arabica on the beans, the five origins with their flags, the roaster's own
  // body / acidity / aftertaste lines word for word (BLEND.profile in src/data/site.js), then the 3D cup.
  // Flags: src/assets/flags (flag-icons, MIT), same as the blend page.
  {
    id: 'reel-blend',
    seconds: 14,
    back: (() => {
      const pn = (k, bg, inner) => `<div class="pn" id="pn${k}" style="background:${bg}">${inner}<img class="mark" src="${logo}">${foot}</div>`;
      const bgImg = (img) => `<img class="bg" src="/social/photos/shoot/${img}.jpg"><div class="shade"></div>`;
      const flag = (c) => `data:image/svg+xml;base64,${b64(`${ROOT}/src/assets/flags/${c}.svg`)}`;
      const ROWS = ['Σώμα', 'Οξύτητα', 'Επίγευση'].map((k) => BLEND.profile.find(([l]) => l.el === k)).map(([l, v]) => [l.el.normalize('NFD').replace(/\p{M}/gu, ''), v.el]); // capitals drop accents
      return `<style>
        .pn { position: absolute; inset: 0; overflow: hidden; transform: translateY(100%); }
        .pn .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .origins { position: absolute; left: 0; right: 0; top: 620px; display: flex; flex-direction: column; align-items: center; gap: 34px; }
        .origins div { display: flex; align-items: center; gap: 36px; width: 640px; opacity: 0; }
        .origins img { width: 112px; height: 84px; border-radius: 6px; box-shadow: 0 0 0 2px rgba(250,246,240,.18); }
        .origins span { font-family: 'Playfair Display', serif; font-weight: 600; font-size: 84px; line-height: 1; }
        .prof { position: absolute; left: 84px; right: 84px; bottom: 360px; text-align: left; }
        .prof .row { opacity: 0; padding: 30px 0; border-top: 1px solid rgba(250,246,240,.22); }
        .prof .row div:first-child { font-size: 30px; font-weight: 600; letter-spacing: .3em; text-transform: uppercase; color: ${BRAND.gold}; }
        .prof .row div:last-child { font-family: 'Playfair Display', serif; font-weight: 600; font-size: 62px; line-height: 1.12; margin-top: 14px; }
      </style>${shots([['last-drop', 0, 2.9]])}${lines('Blessed Espresso Blend', [['Το δικό μας χαρμάνι<br><em>espresso.</em>', 0.3, 99]])}
      ${pn(0, '#0A0A0A', `${bgImg('beans-macro')}<div class="txt"><div class="kicker">Ποικιλια</div><h1>100% <em>Arabica.</em></h1></div>`)}
      ${pn(1, '#120E0B', `<div class="txt" style="bottom:auto;top:470px"><div class="kicker">Προελευσεις</div></div>
        <div class="origins">${BLEND.origins.codes.map((c, i) => `<div id="o${i}"><img src="${flag(c)}"><span>${BLEND.origins.el[i]}</span></div>`).join('')}</div>`)}
      ${pn(2, '#0A0A0A', `${bgImg('espresso-splash')}<div style="position:absolute;inset:0;background:rgba(6,6,6,.5)"></div><div class="prof"><div class="kicker" style="margin-bottom:34px">Προφιλ γευσης</div>
        ${ROWS.map(([l, v], i) => `<div class="row" id="r${i}"><div>${l}</div><div>${v}</div></div>`).join('')}</div>`)}
      ${pn(3, 'linear-gradient(180deg, #1B1611 0%, #110E0B 50%, #070707 100%)', '')}`;
    })(),
    front: `<div class="txt"><div class="kicker fade" id="ek">Το δικο μας χαρμανι</div>
      <h1 class="fade" id="eh"><em>Blessed</em><br>Espresso Blend</h1>
      <div class="lede fade" id="el">Πατήσια και Καματερό</div></div>`,
    frame: (s, $) => {
      $.photos(s);
      [2.4, 4.0, 6.6, 10.8].forEach((a, k) => {
        $.q('#pn' + k).style.transform = `translateY(${(1 - $.out($.seg(s, a, a + 0.5))) * 100}%)`;
        const bg = $.q(`#pn${k} .bg`);
        if (bg) bg.style.transform = `scale(${$.lerp(1.12, 1.02, $.out($.seg(s, a, a + 4)))})`;
      });
      for (let i = 0; i < 5; i++) $.show('#o' + i, $.out($.seg(s, 4.4 + i * 0.25, 4.8 + i * 0.25)), 30);
      [7.0, 7.9, 8.8].forEach((a, i) => $.show('#r' + i, $.out($.seg(s, a, a + 0.5)), 30));
      $.q('#cup').style.opacity = $.seg(s, 10.9, 11.5);
      $.pose({ ...$.LABEL, rot: $.lerp(-0.3, $.PANEL.logo, $.out($.seg(s, 10.8, 12.6))), cam: [0, 150, 1040], look: [0, 36, 0], fov: 26 });
      $.show('#ek', $.seg(s, 11.6, 12.1)); $.show('#eh', $.out($.seg(s, 11.8, 12.5)), 40); $.show('#el', $.seg(s, 12.3, 12.8), 20);
    },
    caption: {
      el: 'Το δικό μας χαρμάνι, το Blessed Espresso Blend. 100% Arabica από Βραζιλία, Γουατεμάλα, Κόστα Ρίκα, Κολομβία και Αιθιοπία. Σώμα πλούσιο και ισορροπημένο, οξύτητα μέτρια, ευχάριστη, επίγευση μακράς διάρκειας. Στα Πατήσια και στο Καματερό.',
      en: 'Our own blend, the Blessed Espresso Blend. 100% Arabica from Brazil, Guatemala, Costa Rica, Colombia and Ethiopia. Rich and balanced body, medium, pleasant acidity, a long aftertaste. At Patisia and Kamatero.',
    },
  },
  // ─── Blend carousel cover as a video (4:5, silent): the cover drawn without its cup (render.mjs blend-cover-ground), the
  // 3D cup turning once in the exact spot of the still (blend-front: cam [0,150,560], look [0,72,0], fov 24 in a 430px-wide
  // 620:820 box centred at 51%), steam rising from the lid hole, drawn larger and stronger so it reads on the light tiles. Same view, wider crop: the camera and look move up 5.7
  // (the box sits 13.5px below centre) and the fov opens to 53.54 so the box's 569px becomes the slide's 1350.
  {
    id: 'blend-carousel-1-video',
    out: 'library/blend-carousel-1.mp4', // the carousel's first slide (publish.mjs prefers it over the .jpg)
    size: [1080, 1350],
    seconds: 10,
    silent: true,
    back: `<img src="/social/cup/shots/blend-cover-ground.png" style="position:absolute;inset:0;width:1080px;height:1350px">`,
    frame: (s, $) => $.pose({ ...$.LABEL, rot: $.PANEL.logo + s / 10, cam: [0, 155.7, 560], look: [0, 77.7, 0], fov: 53.54, shadow: 0, steam: s + 3, steamScale: 1.9, steamK: 2.2 }),
  },
  {
    id: 'ad-pour',
    photo: true,
    seconds: 8,
    back: `<style>@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap');
      #feed { position: absolute; inset: 0; background: #000; font-family: Roboto, sans-serif; color: #F5F5F5; }
      #feed .m { position: absolute; left: 0; width: ${W}px; overflow: hidden; }
      #feed .m img { position: absolute; left: 0; }
      #feed .hd { position: absolute; left: 30px; right: 30px; height: 136px; display: flex; align-items: center; gap: 30px; }
      #feed .av { width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1.5px solid #363636; }
      #feed .ring { padding: 6px; border-radius: 50%; display: flex; background: linear-gradient(45deg, #FEDA75, #FA7E1E 30%, #D62976 60%, #962FBF 85%, #4F5BD5); }
      #feed .ring .av { width: 106px; height: 106px; border: 5px solid #000; } /* story ring: unseen story; sized to IG's own ad header */
      #feed .av img { width: 82%; transform: translate(-1.4%, 1.5%); } /* the logo sits 1.5% off centre in its file */
      #feed .hd b { display: block; font-size: 43px; font-weight: 700; }
      #feed .hd div span { display: block; font-size: 36px; color: #A8A8A8; margin-top: 4px; }
      #feed .hd .more { margin-left: auto; font-size: 56px; letter-spacing: 2px; color: #F5F5F5; }
      #feed .act { position: absolute; left: 30px; right: 30px; height: 84px; display: flex; gap: 36px; }
      #feed .act i { display: flex; align-items: center; gap: 14px; font-style: normal; }
      #feed .act b { font-size: 43px; font-weight: 500; }
      #feed .act i:last-child { margin-left: auto; }
      #feed .act svg { width: 84px; height: 84px; fill: none; stroke: #F5F5F5; stroke-width: 1.9; stroke-linejoin: round; stroke-linecap: round; }
      #feed .cap { position: absolute; left: 30px; right: 30px; font-size: 28px; line-height: 1.35; }
      </style>
      <div id="feed">
        <div class="m" style="top:0;height:820px"><img src="/social/photos/shoot/espresso-steam.jpg" style="width:1334px;top:-40px"></div>
        <div class="act" style="top:846px">${act([87, 3, 6])}</div>
        <div class="cap" style="top:932px"><b>blessedcoffeekamatero</b> Καλημέρα από το Καματερό.</div>
        <div class="hd" style="top:972px"><span class="ring"><span class="av" style="background:#fff"><img src="${logo}"></span></span>
          <div><b>blessedcoffee2024</b><span>Ρόδου 68, Κάτω Πατήσια</span></div><span class="more">···</span></div>
        <div class="m" style="top:1116px;height:804px"><img src="/social/photos/shoot/espresso-logo-cup-wide.jpg" style="width:1317.1px;left:-198.6px;top:-468px"></div>
        <img src="/social/photos/shoot/espresso-steam-popout.png" style="position:absolute;left:0;top:800px;width:1334px">
      </div>`,
    front: `<svg id="pour" width="${W}" height="${H}" style="position:absolute;inset:0">
        <defs><linearGradient id="esp" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#1A0A03"/><stop offset=".3" stop-color="#5E2C0E"/><stop offset=".46" stop-color="#B9763B"/>
          <stop offset=".56" stop-color="#7A3E16"/><stop offset="1" stop-color="#1A0A03"/></linearGradient></defs>
        <path id="s0" fill="url(#esp)"/><path id="s1" fill="url(#esp)"/></svg>
      <canvas id="steam" width="${W}" height="${H}" style="position:absolute;inset:0"></canvas>
`,
    frame: (s, $) => {
      // Steam: the cup.js steam noise, two plumes from the wand's nozzle in the bottom post, gone before the frame top.
      const g = window.G ||= (() => {
        const gl = $.q('#steam').getContext('webgl', { preserveDrawingBuffer: true });
        const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0, 1); }'));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; uniform float uT;
          float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
          float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
          float plume(vec2 p, vec2 src, float h, float w, float t, float seed){
            float y = (src.y - p.y) / h;
            if (y < 0.0 || y > 1.0) return 0.0;
            float x = (p.x - src.x) / h + (fbm(vec2(y * 1.6 - t * 0.12, t * 0.07 + seed)) - 0.5) * 0.5 * y;
            vec2 q = vec2(x * 5.0, y * 3.6 - t * 0.9) + seed;
            float n = fbm(q + vec2(fbm(q * 1.7 + t * 0.09), 0.0));
            float column = exp(-x * x / (w * w * (0.15 + 4.0 * y)));
            float fade = smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.6, 1.0, y));
            return smoothstep(0.38, 0.78, n) * column * fade;
          }
          void main(){
            vec2 p = vec2(gl_FragCoord.x, 1920.0 - gl_FragCoord.y);
            float a = 1.0 * plume(p, vec2(872.0, 1236.0), 1150.0, 0.055, uT, 0.0) + 0.7 * plume(p, vec2(872.0, 1236.0), 980.0, 0.05, uT * 1.1, 7.0);
            gl_FragColor = vec4(vec3(a), a);
          }`));
        gl.linkProgram(p); gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        return { gl, uT: gl.getUniformLocation(p, 'uT') };
      })();
      g.gl.uniform1f(g.uT, s + 12); // start with the plumes already up
      g.gl.drawArrays(g.gl.TRIANGLES, 0, 3);

      // Espresso: two streams from the spout tips (which hang past the top post's edge, espresso-steam-popout) into the cup below.
      const TOP = 857, LAND = 1218, XS = [414, 534], W0 = 12, G = 2600;
      const fall = (t0) => TOP + 120 * Math.max(0, s - t0) + 0.5 * G * Math.max(0, s - t0) ** 2;
      XS.forEach((x0, k) => {
        const on = 0.9 + k * 0.08, off = 6.8 + k * 0.06;
        const head = Math.min(LAND, fall(on)), tail = s < off ? TOP : Math.min(LAND, fall(off));
        const e = $.q('#s' + k);
        if (s < on || tail >= LAND) { e.setAttribute('d', ''); return; }
        const L = [], R = [];
        for (let i = 0; i <= 40; i++) {
          const y = $.lerp(tail, head, i / 40), u = (y - TOP) / (LAND - TOP);
          const w = W0 * (1.3 - 0.4 * u) * (1 + 0.14 * Math.sin(y * 0.09 - s * 30 + k * 2)) * (s > off - 0.3 ? $.lerp(1, 0.55, $.seg(s, off - 0.3, off)) : 1);
          const x = x0 + 1.4 * Math.sin(y * 0.03 + s * 7 + k);
          L.push(`${(x - w / 2).toFixed(1)},${y.toFixed(1)}`); R.unshift(`${(x + w / 2).toFixed(1)},${y.toFixed(1)}`);
        }
        // round the head while it falls, and the tail once the pour has stopped
        const r = (W0 / 2).toFixed(1), cap = (end) => (end ? `A${r},${r * 1.6} 0 0 0 ` : 'L');
        e.setAttribute('d', `M${L.join('L')}${cap(head < LAND)}${R.join('L')}${cap(s > off)}${L[0]}Z`);
      });
    },
    caption: {
      el: 'Από τη μηχανή στο ποτήρι σου. Ρόδου 68, Κάτω Πατήσια (06:00 – 22:00, delivery σε e-food, Wolt, Box) και Κωστή Παλαμά 17Α, Καματερό.',
      en: 'From the machine to your cup. Rodou 68, Kato Patisia (06:00 – 22:00, delivery on e-food, Wolt, Box) and Kosti Palama 17A, Kamatero.',
    },
  },
];
// Kamatero version of ad-pour (2026-12-17): the bottom post is the Kamatero account, the cup prints the Kamatero phone and
// address (photos/shoot/espresso-logo-cup-wide-kam.jpg, made by photos/cup-kam.py).
const pour = REELS.find((r) => r.id === 'ad-pour');
REELS.push({ ...pour, id: 'ad-pour-kam', tags: '#blessedcoffee #καματερο #kamatero #athenscoffee #καφες',
  back: pour.back.replace('<b>blessedcoffee2024</b><span>Ρόδου 68, Κάτω Πατήσια</span>', '<b>blessedcoffeekamatero</b><span>Κωστή Παλαμά 17Α, Καματερό</span>')
    .replace('espresso-logo-cup-wide.jpg', 'espresso-logo-cup-wide-kam.jpg')
    // the Kamatero account's own profile picture: the white logo on black
    // top post's caption line up to the size of the header and the action row
    .replace('#feed .cap { position: absolute; left: 30px; right: 30px; font-size: 28px;', '#feed .cap { position: absolute; left: 30px; right: 30px; font-size: 35px;')
    .replace('<div class="cap" style="top:932px">', '<div class="cap" style="top:922px">')
    .replace(`<span class="av" style="background:#fff"><img src="${logo}">`, '<span class="av" style="background:#000"><img src="/social/photos/kamatero-avatar.jpg" style="width:100%;transform:none;border-radius:50%">'),
  caption: {
    el: 'Από τη μηχανή στο ποτήρι σου. Κωστή Παλαμά 17Α, Καματερό, 210 238 8812 (06:00 – 22:00, delivery και σε e-food).',
    en: 'From the machine to your cup. Kosti Palama 17A, Kamatero, 210 238 8812 (06:00 – 22:00, delivery also on e-food).',
  } });

// ─── RENDER ──────────────────────────────────────────────────────────────────
const HELPERS = `
  const $ = window.$ = {
    q: (sel) => document.querySelector(sel),
    seg: (s, a, b) => Math.min(1, Math.max(0, (s - a) / (b - a))),
    lerp: (a, b, t) => a + (b - a) * t,
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    back: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
    bounce: (t) => { const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
    show: (sel, v, dy = 0) => { const e = document.querySelector(sel); e.style.opacity = v; e.style.transform = 'translateY(' + (1 - v) * dy + 'px)'; },
    pose: (o) => document.getElementById('cup').contentWindow.pose(o),
    photos: (s) => {
      document.querySelectorAll('.sh').forEach((e) => {
        const a = +e.dataset.a, b = +e.dataset.b, k = $.seg(s, a - 0.4, b + 0.4);
        e.style.opacity = s > b + 0.4 ? 0 : $.seg(s, a - 0.4, a) || (a === 0 ? 1 : 0);
        e.style.transform = 'scale(' + $.lerp(+e.dataset.z0, +e.dataset.z1, k) + ') translateX(' + $.lerp(0, +e.dataset.px, k) + 'px)';
      });
      document.querySelectorAll('.t').forEach((e) => {
        const a = +e.dataset.a, b = +e.dataset.b;
        $.show('#' + e.id, Math.min($.out($.seg(s, a, a + 0.5)), 1 - $.seg(s, b - 0.3, b)), 30);
      });
    },
    PANEL: ${JSON.stringify(PANEL)}, LID: ${JSON.stringify(LID)}, LABEL: ${JSON.stringify(LABEL)},
  };`;

const argv = process.argv.slice(2);
const peek = argv.includes('--peek');
const only = argv.filter((a) => !a.startsWith('--'));
const reels = only.length ? REELS.filter((r) => only.includes(r.id)) : REELS;
if (!reels.length) {
  console.error(`No matching reels. Available: ${REELS.map((r) => r.id).join(', ')}`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const srv = await serve(ROOT, PORT);
const browser = await chromium.launch({ headless: true, executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function render(reel) {
  const dir = `${TMP}/${reel.id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const [w, h] = reel.size || [W, H]; // reels are 9:16; size: [w, h] for anything else (a 4:5 carousel video)
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`http://127.0.0.1:${PORT}/social/cup/serve.mjs`); // any same-origin URL, so the iframe's pose() is reachable
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS} body, #cup { width: ${w}px; height: ${h}px; }</style>
    <div id="ground">${reel.bg ? `<img src="/social/photos/shoot/${reel.bg}.jpg"><i></i>` : ''}</div><div id="back" class="layer">${reel.back || ''}</div>
    ${reel.photo ? '' : '<iframe id="cup" src="/social/cup/cup.html?clean"></iframe>'}<div id="front" class="layer">${reel.front || ''}</div>
    <script>${HELPERS}; window.F = ${reel.frame.toString()};</script>`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth), null, { timeout: 60000 });
  if (!reel.photo) await page.waitForFunction(() => document.getElementById('cup').contentWindow.ready, null, { timeout: 180000 });
  await page.evaluate(() => document.fonts.ready);
  const n = reel.seconds * FPS;
  const frames = peek ? [0, 0.15, 0.35, 0.55, 0.75, 0.97].map((f) => Math.round(f * n)) : [...Array(n).keys()];
  for (const [j, i] of frames.entries()) {
    await page.evaluate((s) => window.F(s, window.$), i / FPS);
    await page.screenshot({ path: `${dir}/${String(j).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 });
  }
  await page.close();
  if (peek) {
    execFileSync('python3', ['-c', `
import sys, glob
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/*.jpg')); W = Image.new('RGB', (360 * len(fs), 640))
for i, f in enumerate(fs): W.paste(Image.open(f).resize((360, 640)), (360 * i, 0))
W.save(sys.argv[2], quality=85)`, dir, `${TMP}/${reel.id}-peek.jpg`]);
    console.log(`peek ${TMP}/${reel.id}-peek.jpg`);
    return;
  }
  // silent: no track (a carousel slide plays muted in the feed).
  if (!reel.silent) execFileSync('python3', [`${ROOT}/social/reel-audio.py`, dir, reel.id]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`,
    // silent still gets a (silent) audio stream: Meta can refuse a video that has none.
    ...(reel.silent ? ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'] : ['-i', `${dir}/${reel.id}.wav`]), '-c:a', 'aac', '-b:a', '192k', '-shortest',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${reel.out ? `${ROOT}/social/${reel.out}` : `${OUT}/${reel.id}.mp4`}`]);
  if (reel.caption) writeFileSync(`${OUT}/${reel.id}.txt`, `${reel.caption.el}\n\n${reel.caption.en}\n\n${reel.tags || TAGS}\n`);
  rmSync(dir, { recursive: true, force: true });
  console.log(`rendered ${reel.id} (${reel.seconds}s)`);
}

const queue = [...reels];
await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await render(queue.shift()); }));
await browser.close();
srv.close();
if (!peek) rmSync(TMP, { recursive: true, force: true });
console.log(`\n${reels.length} reel(s) in social/library-reels/`);
