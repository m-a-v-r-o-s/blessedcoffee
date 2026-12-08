// Blessed Coffee social library v2 (2026-12-08): one photo, many posts.
//   node social/render-v2.mjs              all feed posts into social/library-v2/
//   node social/render-v2.mjs id id        only these
//   node social/render-v2.mjs --check      plan checks only, no render
//
// A copy, not a change: social/render.mjs and social/library/ stay as they are and keep publishing.
// The lesson (from an agency reel, 2026-12-08): a strong shot is worth several posts when each one treats
// it differently: bare, a macro crop, the product cut out onto a flat ground, a polaroid, a split, a diptych.
// The grid is planned in 3x3 blocks around one hero shot each, dark photo tiles alternating with light
// cream/gold tiles, so the profile reads as a checkerboard. Rules kept from v1: type only where it does
// a job (price, hours, address, a question, a review, a CTA), logo top left and footer on every post, logos
// and signage never cropped, no Mrs Rose / Il Modo / Goppion, facts from src/data/site.js only.

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLEND, REVIEWS } from '../src/data/site.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = `${ROOT}/social/library-v2`;
const TMP = `${ROOT}/social/.render-v2-tmp`;
const CHROME = process.env.CHROME_PATH || '/home/akos/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const W = 1080, H = 1350, SCALE = 2;

const INK = '#FAF6F0', GOLD = '#C9972A';
const SHOPS = {
  patisia: { address: 'ΡΟΔΟΥ 68 · ΚΑΤΩ ΠΑΤΗΣΙΑ', tags: '#blessedcoffee #katopatisia #πατησια #athenscoffee #καφες' },
  kamatero: { address: 'ΚΩΣΤΗ ΠΑΛΑΜΑ 17Α · ΚΑΜΑΤΕΡΟ', tags: '#blessedcoffee #καματερο #kamatero #athenscoffee #καφες' },
};
// Flat grounds. word: the big type behind a cutout (a price or a time, never a label).
const G = {
  cream: { bg: '#F3EDE4', i: '#0A0A0A', m: '#6B5A4C', e: '#8A6414', line: '#D9CFC2', dark: false },
  gold: { bg: GOLD, i: '#0A0A0A', m: 'rgba(10,10,10,.66)', e: '#0A0A0A', line: 'rgba(10,10,10,.28)', dark: false },
  brown: { bg: '#2B1D14', i: INK, m: '#B8A596', e: GOLD, line: '#4A382C', dark: true },
  black: { bg: '#0A0A0A', i: INK, m: '#8A7060', e: GOLD, line: '#2A2422', dark: true },
};

const mime = (f) => (f.endsWith('.png') ? 'png' : f.endsWith('.webp') ? 'webp' : 'jpeg');
const uri = (p) => `data:image/${mime(p)};base64,${readFileSync(p).toString('base64')}`;
const cache = new Map();
const once = (p) => (cache.has(p) ? cache.get(p) : (cache.set(p, uri(p)), cache.get(p)));
const logo = once(`${ROOT}/public/blessed-logo.webp`);
const asset = (f) => once(`${ROOT}/public/${f}`);
const shoot = (id) => once(`${ROOT}/social/photos/shoot/${id}.jpg`);
const cutout = (id) => once(`${ROOT}/social/photos/cutouts/${id}.png`);
const CUP = `${ROOT}/social/cup`;
const cup3d = (name) => {
  if (!existsSync(`${CUP}/shots/${name}.png`)) execFileSync('node', [`${CUP}/shots.mjs`, name], { stdio: 'inherit' });
  const trim = `${CUP}/shots/${name}-trim.png`; // drop the transparent margin, so h is the cup's own height
  if (!existsSync(trim)) execFileSync('python3', ['-c', 'import sys; from PIL import Image; im = Image.open(sys.argv[1]); im.crop(im.getbbox()).save(sys.argv[2])', `${CUP}/shots/${name}.png`, trim]);
  return once(trim);
};
// Width / height of every shoot photo, for the landscape (signage) layouts.
const AR = JSON.parse(execFileSync('python3', ['-c', `
import glob, json, os
from PIL import Image, ImageOps
print(json.dumps({os.path.basename(f)[:-4]: (lambda s: s[0] / s[1])(ImageOps.exif_transpose(Image.open(f)).size) for f in glob.glob('${ROOT}/social/photos/shoot/*.jpg')}))`]).toString());

const COFFEE = [['Espresso', '1.80€'], ['Freddo espresso', '2.30€'], ['Cappuccino', '2.60€'], ['Freddo cappuccino', '2.60€']];
const TAG_US = { el: 'Τράβα το ποτήρι σου και κάνε tag @blessedcoffee2024.', en: 'Snap your cup and tag @blessedcoffee2024.' };

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Barlow+Semi+Condensed:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: 'Barlow Semi Condensed', sans-serif; -webkit-font-smoothing: antialiased; }
  .card { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--bg); color: var(--i); }
  .card > * { position: absolute; }
  .mark { top: 64px; left: 72px; width: 124px; z-index: 5; }
  .dark .mark { filter: invert(1); opacity: .94; }
  .foot { left: 72px; right: 72px; bottom: 52px; z-index: 5; display: flex; justify-content: space-between; padding-top: 26px;
    border-top: 1px solid var(--line); font-size: 24px; font-weight: 500; letter-spacing: .2em; color: var(--m); }
  .photo .foot { color: #D8CFC6; border-top-color: rgba(255,255,255,.2); }
  .fill { inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .shade { inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(8,8,8,.42) 0%, rgba(8,8,8,0) 18%, rgba(8,8,8,0) 74%, rgba(6,6,6,.8) 100%); }
  .blurfill { inset: 0; width: 100%; height: 100%; object-fit: cover; filter: blur(34px) brightness(.42) saturate(.9); transform: scale(1.15); }
  /* Landscape signage: the whole shot, inset (the IG profile grid trims tiles to 3:4), never cropped. */
  .wide { left: 54px; right: 54px; overflow: hidden; border-radius: 6px; box-shadow: 0 30px 60px rgba(0,0,0,.45); z-index: 1; }
  .wide img { display: block; width: 100%; }
  .say { font-family: 'Playfair Display', serif; font-weight: 600; letter-spacing: -.02em; line-height: 1; }
  .say em { color: var(--e); }
  .q { font-style: italic; font-weight: 400; }
  .kicker { font-size: 26px; font-weight: 600; letter-spacing: .3em; text-transform: uppercase; color: var(--e); }
  .sub { font-size: 38px; font-weight: 400; line-height: 1.3; color: var(--m); }
  .rows { display: flex; flex-direction: column; gap: 14px; }
  .row { display: flex; align-items: baseline; gap: 20px; font-size: 36px; font-weight: 500; }
  .row .dots { flex: 1; border-bottom: 2px dotted var(--line); transform: translateY(-9px); }
  .row .v { font-family: 'Playfair Display', serif; font-size: 40px; color: var(--e); white-space: nowrap; }
  /* Series cards (v1's flat grounds): tag top right, big conversational type, the fact as the punchline. */
  .tag { top: 78px; right: 72px; font-size: 26px; font-weight: 600; letter-spacing: .3em; text-transform: uppercase; z-index: 5; }
  .series .say { left: 72px; right: 72px; top: 250px; font-size: 140px; }
  .series .say.sm { font-size: 112px; }
  .series .say.q { font-size: 84px; line-height: 1.14; }
  .series .tail { left: 72px; right: 72px; bottom: 150px; display: flex; flex-direction: column; gap: 22px; }
  /* Cutout: real pixels of the product, lifted off its shot, on a flat ground. */
  .word { left: 0; right: 0; text-align: center; font-family: 'Playfair Display', serif; font-weight: 600; letter-spacing: -.03em; line-height: .8; color: var(--i); z-index: 1; }
  .cut { left: 50%; z-index: 2; filter: drop-shadow(0 34px 34px rgba(0,0,0,.30)) drop-shadow(0 6px 8px rgba(0,0,0,.18)); }
  .contact { left: 50%; z-index: 1; height: 70px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,.34), rgba(0,0,0,0)); }
  .tape { left: -140px; right: -140px; z-index: 3; padding: 22px 0; white-space: nowrap; overflow: hidden; background: var(--i); color: var(--bg);
    font-size: 34px; font-weight: 700; letter-spacing: .26em; box-shadow: 0 10px 24px rgba(0,0,0,.22); }
  .head { left: 72px; right: 72px; top: 200px; z-index: 3; }
  .head .say { font-size: 104px; }
  /* Polaroid: the shot in a white print frame, one or two, a fact or nothing written under it. */
  .pol { z-index: 2; background: #FBF8F3; padding: 28px 28px 0; box-shadow: 0 30px 50px rgba(0,0,0,.28), 0 2px 6px rgba(0,0,0,.2); }
  .pol .ph { overflow: hidden; background: #111; }
  .pol .ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pol .cap { height: 118px; display: flex; align-items: center; justify-content: center; font-family: 'Playfair Display', serif; font-style: italic;
    font-size: 42px; color: #2B1D14; }
  /* Split: shot on top, flat ground under it with the line. */
  .top { left: 0; right: 0; top: 0; height: 780px; overflow: hidden; }
  .top img { width: 100%; height: 100%; object-fit: cover; }
  .top::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,8,8,.42) 0%, rgba(8,8,8,0) 22%); }
  .low { left: 72px; right: 72px; top: 822px; bottom: 136px; display: flex; flex-direction: column; justify-content: space-between; }
  .low .say { font-size: 84px; }
  .low .row { font-size: 32px; } .low .row .v { font-size: 36px; } .low .rows { gap: 8px; }
  /* Diptych: the same shot twice, wide and close, side by side. */
  .pane { top: 190px; bottom: 150px; width: 456px; overflow: hidden; border-radius: 4px; z-index: 1; }
  .pane img { width: 100%; height: 100%; object-fit: cover; }
  /* Search pill: where to find us, as people actually look it up. */
  .search { left: 110px; right: 110px; top: 560px; z-index: 3; height: 120px; border-radius: 60px; background: #FFFFFF; color: #1F1F1F;
    display: flex; align-items: center; gap: 28px; padding: 0 44px; font-size: 44px; box-shadow: 0 24px 50px rgba(0,0,0,.4); }
  .search svg { width: 46px; height: 46px; flex: none; }
  /* Notes: the cup in the middle, a fact on each side, a hairline to it. */
  .note { z-index: 3; width: 260px; }
  .note .k { font-size: 22px; font-weight: 600; letter-spacing: .3em; color: var(--m); text-transform: uppercase; }
  .note .t { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 600; font-size: 40px; line-height: 1.05; margin-top: 8px; }
  .hair { z-index: 2; height: 2px; background: var(--i); opacity: .55; transform-origin: 0 50%; }
  .partners { display: flex; gap: 26px; }
  .partners span { width: 140px; height: 140px; border-radius: 28px; background: ${INK}; display: flex; align-items: center; justify-content: center; padding: 18px; }
  .partners img { max-width: 100%; max-height: 100%; object-fit: contain; }
`;

// ─── TREATMENTS ──────────────────────────────────────────────────────────────
// Each returns { tone: 'D' | 'L', photos: [...], html(shop) }. tone drives the checkerboard check.
const vars = (g) => Object.entries({ bg: g.bg, i: g.i, m: g.m, e: g.e, line: g.line }).map(([k, v]) => `--${k}:${v}`).join(';');
const frame = (inner, g, shop, cls = '') => `<div class="card ${g.dark ? 'dark' : ''} ${cls}" lang="el" style="${vars(g)}">${inner}
  <img class="mark" src="${logo}"><div class="foot"><span>${SHOPS[shop].address}</span><span>BLESSED.CAFE</span></div></div>`;
const rows = (items) => `<div class="rows">${items.map(([k, v]) => `<div class="row"><span>${k}</span><span class="dots"></span><span class="v">${v}</span></div>`).join('')}</div>`;
const img = (id, { pos = '50% 50%', zoom = 1 } = {}) =>
  `<img src="${shoot(id)}" style="object-position:${pos};${zoom !== 1 ? `transform:scale(${zoom});transform-origin:${pos}` : ''}">`;

// The shot alone. Portrait fills the post; landscape (signage) sits whole on a blurred copy of itself.
// keep: top share of the shot to keep, to drop a sign the photographer's frame cuts at the bottom.
const bare = (id, { pos, keep = 1 } = {}) => ({ kind: 'bare', tone: 'D', photos: [id], html: (shop) => {
  const ar = AR[id] / keep;
  if (ar <= 1) return frame(`<img class="fill" src="${shoot(id)}" style="object-position:${pos || '50% 50%'}"><div class="shade"></div>`, G.black, shop, 'photo');
  const h = Math.round((W - 108) / ar);
  return frame(`<img class="blurfill" src="${shoot(id)}"><div class="wide" style="top:${Math.round((H - h) / 2)}px;height:${h}px"><img src="${shoot(id)}"></div>
    <div class="shade"></div>`, G.black, shop, 'photo');
} });
// A macro crop of the same shot: zoom into one part of it.
const crop = (id, zoom, pos) => ({ kind: 'crop', tone: 'D', photos: [id], html: (shop) =>
  frame(`<div class="fill" style="overflow:hidden">${img(id, { pos, zoom }).replace('<img ', '<img class="fill" ')}</div><div class="shade"></div>`, G.black, shop, 'photo') });
// The product lifted out onto a flat ground. word: big type behind it (a time or a price). tape: a strip across with facts.
// cup: a 3D cup still (cup/shots) instead of a photo cutout.
const cut = ({ id, cup, ground = 'cream', word, wordSize = 300, wordTop = 190, h = 860, bottom = 1130, rot = 0, tape, tapeTop = 1000, tapeRot = -6, say, sub }) => {
  const g = G[ground], src = cup ? cup3d(cup) : cutout(id);
  return { kind: 'cutout', tone: g.dark ? 'D' : 'L', photos: id ? [id] : [], html: (shop) => frame(`
    ${word ? `<div class="word" style="top:${wordTop}px;font-size:${wordSize}px">${word}</div>` : ''}
    ${say ? `<div class="head"><div class="say">${say}</div>${sub ? `<div class="sub" style="margin-top:18px">${sub}</div>` : ''}</div>` : ''}
    <div class="contact" style="top:${bottom - 40}px;width:${Math.round(h * .55)}px;margin-left:${-Math.round(h * .275)}px"></div>
    <img class="cut" src="${src}" style="height:${h}px;top:${bottom - h}px;transform:translateX(-50%) rotate(${rot}deg)">
    ${tape ? `<div class="tape" style="top:${tapeTop}px;transform:rotate(${tapeRot}deg)">${Array(6).fill(tape).join(' · ')}</div>` : ''}`, g, shop) };
};
// One or two prints. p: { id, pos, zoom, w, h, x, y, rot, cap }.
const polaroid = ({ ground = 'cream', prints }) => ({ kind: 'polaroid', tone: G[ground].dark ? 'D' : 'L', photos: prints.map((p) => p.id), html: (shop) => frame(prints.map((p) =>
  `<div class="pol" style="left:${p.x}px;top:${p.y}px;width:${p.w + 56}px;transform:rotate(${p.rot || 0}deg)">
    <div class="ph" style="height:${p.h}px">${img(p.id, p)}</div><div class="cap">${p.cap || ''}</div></div>`).join(''), G[ground], shop) });
const pol1 = (id, o = {}) => polaroid({ ground: o.ground, prints: [{ id, pos: o.pos, zoom: o.zoom, w: 700, h: o.wideH || 800, x: 162, y: o.wideH ? 300 : 160, rot: o.rot ?? -3, cap: o.cap }] });
const pol2 = (a, b, o = {}) => polaroid({ ground: o.ground, prints: [
  { w: 520, h: 600, x: 70, y: 170, rot: -6, ...a }, { w: 520, h: 600, x: 430, y: 430, rot: 4, ...b }] });
// Shot on top, the line on a flat ground under it.
const split = ({ id, pos, zoom, ground = 'cream', say, sub, list }) => ({ kind: 'split', tone: G[ground].dark ? 'D' : 'L', photos: [id], html: (shop) => frame(`
  <div class="top">${img(id, { pos, zoom })}</div>
  <div class="low"><div class="say">${say}</div>${list ? rows(list) : ''}${sub ? `<div class="sub">${sub}</div>` : ''}</div>`, G[ground], shop) });
const diptych = (id, a, b) => ({ kind: 'diptych', tone: 'D', photos: [id], html: (shop) => frame(`
  <div class="pane" style="left:72px">${img(id, a)}</div><div class="pane" style="right:72px">${img(id, b)}</div>`, G.black, shop) });
const search = (id, q, pos) => ({ kind: 'search', tone: 'D', photos: [id], html: (shop) => frame(`<img class="fill" src="${shoot(id)}" style="object-position:${pos || '50% 50%'}"><div class="shade"></div>
  <div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="#5F6368" stroke-width="2.4"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>${q}</div>`, G.black, shop, 'photo') });
// Series card (v1): gold 06:00, cream Είπατε (reviews), black Στο μενού.
const series = ({ ground, tag, say, cls = '', sub = '', extra = '' }) => ({ kind: 'card', tone: G[ground].dark ? 'D' : 'L', photos: [], html: (shop) => frame(`
  <div class="tag" style="color:var(--i)">${tag}</div><div class="say ${cls}">${say}</div>
  <div class="tail">${extra}${sub ? `<div class="sub">${sub}</div>` : ''}</div>`, G[ground], shop, 'series') });
const review = (name, quote) => {
  const r = REVIEWS.find((x) => x.name === name); if (!r) throw new Error(`no review ${name}`);
  return series({ ground: 'cream', tag: 'Είπατε · ★★★★★', cls: 'q', say: quote, sub: `${r.name}, Google Maps` });
};
// The blend's notes around the cup (BLEND in src/data/site.js).
const notes = ({ ground = 'cream', cup = 'blend-front' } = {}) => {
  const N = BLEND.basics.find(([k]) => k.el === 'Νότες')[1].el.split(', ');
  const at = [[72, 400], [748, 400], [72, 800], [748, 800]];
  return { kind: 'notes', tone: 'L', photos: [], html: (shop) => frame(`
    <div class="kicker" style="left:72px;right:72px;top:200px;text-align:center;color:var(--i)">Blessed Espresso Blend</div>
    <div class="contact" style="top:1010px;width:380px;margin-left:-190px"></div>
    <img class="cut" src="${cup3d(cup)}" style="height:640px;top:370px;transform:translateX(-50%)">
    ${N.map((t, k) => { const [x, y] = at[k], right = k % 2;
      return `<div class="note" style="left:${x}px;top:${y}px;text-align:${right ? 'right' : 'left'}"><div class="k">Νότες</div><div class="t">${t}</div>
        <div class="hair" style="position:relative;width:120px;margin-top:18px;${right ? 'margin-left:auto' : ''}"></div></div>`; }).join('')}
    <div class="kicker" style="left:72px;right:72px;bottom:150px;text-align:center;color:var(--i);font-size:30px">100% Arabica · 5 προελεύσεις</div>`, G[ground], shop) };
};
const reel = (id, src = 'library-reels') => ({ kind: 'reel', tone: 'D', photos: [], reel: true, src });

// ─── THE PLAN ────────────────────────────────────────────────────────────────
// Posting order. Odd = dark, even = light, so every 3x3 on the profile is a checkerboard.
// Blocks of 9, each around one hero shot. The ideas already posted from v1 (Dec 2026) come last.
const P = (id, t, el, en, extra = {}) => ({ id, ...t, caption: el ? { el, en } : null, ...extra });
const POSTS = [
  // ── Block 1 · Το ποτήρι (hero: cup-counter) ──
  P('v2-popout', reel('v2-popout', 'library-v2-reels')),
  P('v2-cup-0600', cut({ id: 'cup-counter', ground: 'gold', word: '06:00', h: 760, bottom: 1150 }),
    `Από τις 06:00, κάθε μέρα. Ρόδου 68. ${TAG_US.el}`, `From 6am, every day. Rodou 68. ${TAG_US.en}`),
  P('v2-pour-cup', bare('espresso-logo-cup'),
    'Για εδώ ή για τον δρόμο; Espresso 1.80€, κάθε μέρα από τις 06:00.', 'For here or to go? Espresso €1.80, every day from 6am.'),
  P('v2-review-mourati', review('Mourati', '«Απ\' τους καλύτερους καφέδες που έχω <em>δοκιμάσει.</em>»'),
    `"${REVIEWS[3].el}" Mourati, στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[3].en}" From Mourati, via Google Maps. Thank you.`),
  P('v2-cup-crop', crop('cup-counter', 1.9, '52% 44%'),
    'Γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Ρόδου 68, κάθε μέρα 06:00 – 22:00.', 'A taste of heaven in every cup. Rodou 68, every day 06:00 – 22:00.'),
  P('v2-alarm', series({ ground: 'gold', tag: '06:00', say: 'Ξυπνητήρι:<br>05:45.<br><em>Blessed:<br>06:00.</em>', sub: 'Κάθε μέρα. Ρόδου 68, Κάτω Πατήσια.' }),
    `Ξυπνητήρι 05:45, Blessed 06:00. Κάθε μέρα, Ρόδου 68. ${TAG_US.el}`, `Alarm at 5:45, Blessed at 6:00. Every day, Rodou 68. ${TAG_US.en}`),
  P('v2-espresso-price', series({ ground: 'black', tag: 'Στο μενού', say: 'Espresso.<br><em>1.80€.</em>', extra: rows(COFFEE.slice(1)) }),
    'Espresso 1.80€. Freddo espresso 2.30€. Cappuccino 2.60€. Freddo cappuccino 2.60€. Κάθε μέρα από τις 06:00.',
    'Espresso €1.80. Freddo espresso €2.30. Cappuccino €2.60. Freddo cappuccino €2.60. Every day from 6am.'),
  P('v2-cup-polaroid', pol1('cup-counter-2', { ground: 'cream', cap: 'Ρόδου 68 · από τις 06:00' }),
    'Ένας για τον δρόμο; Ρόδου 68, Κάτω Πατήσια, από τις 06:00.', 'One for the road? Rodou 68, Kato Patisia, from 6am.'),
  P('reel-reveal', reel('reel-reveal')),

  // ── Block 2 · Espresso (hero: crema-double) ──
  P('v2-crema-polaroid', pol1('crema-double', { ground: 'gold', cap: 'Espresso · 1.80€', rot: 3 }),
    'Espresso 1.80€, με το δικό μας Blessed Espresso Blend. Από τις 06:00.', 'Espresso €1.80, made with our own Blessed Espresso Blend. From 6am.'),
  P('v2-crema-macro', crop('crema-double-2', 1.9, '50% 62%'),
    'Τα πρώτα δευτερόλεπτα του espresso σου. Ρόδου 68, από τις 06:00.', 'The first seconds of your espresso. Rodou 68, from 6am.'),
  P('v2-first', series({ ground: 'cream', tag: '06:00', say: 'Μη μου<br>μιλάς πριν<br>τον <em>πρώτο.</em>', sub: 'Εμείς καταλαβαίνουμε. Από τις 06:00.' }),
    'Μη μου μιλάς πριν τον πρώτο καφέ. Εμείς καταλαβαίνουμε, από τις 06:00.', "Don't talk to me before the first coffee. We get it, from 6am."),
  P('v2-splash', bare('espresso-splash'),
    'Χρειάζεσαι έναν espresso; 1.80€, κάθε μέρα από τις 06:00.', 'Need an espresso? €1.80, every day from 6am.'),
  P('v2-crema-split', split({ id: 'crema-double', pos: '50% 40%', ground: 'gold', say: 'Σκέτος<br><em>ή με ζάχαρη;</em>', sub: 'Espresso 1.80€ · Ρόδου 68' }),
    'Espresso: σκέτος ή με ζάχαρη; Ψήφισε στα σχόλια. 1.80€, κάθε μέρα από τις 06:00.', 'Espresso: plain or with sugar? Vote in the comments. €1.80, every day from 6am.'),
  P('v2-zoom', reel('v2-zoom', 'library-v2-reels')),
  P('v2-cappuccino-260', cut({ id: 'cappuccino-foam', ground: 'cream', word: '2.60€', h: 760, bottom: 1150 }),
    `Cappuccino 2.60€, με αφρό ως πάνω. Κάθε μέρα από τις 06:00. ${TAG_US.el}`, `Cappuccino €2.60, foam to the top. Every day from 6am. ${TAG_US.en}`),
  P('v2-crema-diptych', diptych('crema-double', { pos: '50% 50%' }, { pos: '30% 58%', zoom: 2.2 }),
    'Λίγη υπομονή, αξίζει. Espresso 1.80€, από τις 06:00.', 'A little patience, it is worth it. Espresso €1.80, from 6am.'),
  P('v2-review-korleone', review('Κορλεόνε Γλυνός', '«Εξαιρετικός καφές παιδιά, <em>μπράβο σας!</em>»'),
    `"${REVIEWS[4].el}" Έγραψε ο Κορλεόνε Γλυνός στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[4].en}" From Κορλεόνε Γλυνός, via Google Maps. Thank you.`),

  // ── Block 3 · Η βιτρίνα (hero: the pies) ──
  P('v2-pies', bare('vitrine-pies'),
    'Τυρόπιτα 1.60€, σπανακόπιτα 2.50€, λουκανικόπιτα 2.50€. Από τις 06:00, όσο κρατήσουν.',
    'Cheese pie €1.60, spinach pie €2.50, sausage pie €2.50. From 6am, while they last.'),
  P('v2-pie-cut', cut({ id: 'pie-plate', ground: 'gold', h: 470, bottom: 880, tape: 'ΑΠΟ ΤΙΣ 06:00', tapeTop: 960 }),
    'Η βιτρίνα γεμίζει από τις 06:00. Για εδώ ή για τον δρόμο.', 'The counter fills up from 6am. For here or to go.'),
  P('v2-pie-macro', bare('pie-macro'),
    'Δεν έφαγες πρωινό. Το ξέρουμε. Ρόδου 68, από τις 06:00.', "You skipped breakfast. We know. Rodou 68, from 6am."),
  P('v2-vitrine-menu', cut({ id: 'vitrine-peinirli', ground: 'cream', h: 440, bottom: 1150, say: 'Τι έχει<br><em>η βιτρίνα;</em>',
    sub: rows([['Πεϊνιρλί', '2.80€'], ['Κρουασάν', '2.50€'], ['Μπουγάτσα κρέμα', '2.80€'], ['Τυρόπιτα', '1.60€']]) }),
    'Πεϊνιρλί 2.80€, κρουασάν 2.50€, μπουγάτσα κρέμα 2.80€, τυρόπιτα 1.60€. Εσύ τι παίρνεις;',
    'Peinirli €2.80, croissant €2.50, cream bougatsa €2.80, cheese pie €1.60. What are you having?'),
  P('reel-vitrine', reel('reel-vitrine')),
  P('v2-vitrine-polaroids', pol2({ id: 'vitrine-window', pos: '50% 50%' }, { id: 'vitrine-window', pos: '50% 62%', zoom: 2, cap: 'από τις 06:00' }, { ground: 'gold' }),
    'Ρίξε μια ματιά στη βιτρίνα και έλα να διαλέξεις. Ρόδου 68, από τις 06:00.', 'Take a look at the counter and come pick. Rodou 68, from 6am.'),
  P('v2-sesame', bare('bread-sesame'),
    'Καφές και κάτι αλμυρό. Το πρωινό, λυμένο, από τις 06:00.', 'Coffee and something savoury. Breakfast, sorted, from 6am.'),
  P('v2-breakfast', series({ ground: 'cream', tag: '06:00', say: 'Μπουγάτσα<br>και freddo.<br><em>Πρωινό.</em>', extra: rows([['Μπουγάτσα κρέμα', '2.80€'], ...COFFEE]) }),
    'Μπουγάτσα κρέμα 2.80€, espresso 1.80€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Από τις 06:00.',
    'Cream bougatsa €2.80, espresso €1.80, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. From 6am.'),
  P('v2-search-breakfast', search('vitrine-tall', 'πρωινό Κάτω Πατήσια', '50% 40%'),
    'Ψάχνεις πρωινό στα Κάτω Πατήσια; Ρόδου 68, από τις 06:00.', 'Looking for breakfast in Kato Patisia? Rodou 68, from 6am.'),

  // ── Block 4 · Το μαγαζί (hero: storefront-leaves) ──
  P('v2-shop-polaroid', pol1('storefront-leaves', { ground: 'cream', wideH: 545, pos: '50% 50%', cap: 'Ρόδου 68 · Κάτω Πατήσια', rot: -2 }),
    'Ρόδου 68, Κάτω Πατήσια. Ανοιχτά κάθε μέρα 06:00 – 22:00.', 'Rodou 68, Kato Patisia. Open every day 06:00 – 22:00.'),
  P('v2-inside', bare('interior-wide'),
    'Κάτσε λίγο. Τα mail μπορούν να περιμένουν. Ρόδου 68, κάθε μέρα 06:00 – 22:00.', 'Sit for a bit. The emails can wait. Rodou 68, every day 06:00 – 22:00.'),
  P('v2-review-chris', review('Blackoni Chris', '«Το μοναδικό μαγαζί που είδα στο ντελίβερι να σου στέλνουν <em>ποτηράκι με πάγο.</em>»'),
    `"${REVIEWS[2].el}" Έγραψε ο Blackoni Chris στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[2].en}" From Blackoni Chris, via Google Maps. Thank you.`),
  P('v2-corner', bare('corner-wide'),
    'Στη γωνία, από το 2024. Ρόδου 68, Κάτω Πατήσια.', 'On the corner since 2024. Rodou 68, Kato Patisia.'),
  P('v2-inside-split', split({ id: 'interior', pos: '50% 60%', ground: 'gold', say: 'Κάτσε<br><em>λίγο.</em>', sub: 'Κάθε μέρα 06:00 – 22:00' }),
    'Μέσα ή έξω, κάτσε λίγο. Κάθε μέρα 06:00 – 22:00, Ρόδου 68.', 'Inside or out, sit for a bit. Every day 06:00 – 22:00, Rodou 68.'),
  P('reel-shop', reel('reel-shop')),
  P('v2-address', cut({ id: 'cup-counter-2', ground: 'cream', word: 'Ρόδου 68', wordSize: 200, wordTop: 210, h: 700, bottom: 1150 }),
    `Ρόδου 68, Κάτω Πατήσια. Σε περιμένουμε κάθε μέρα 06:00 – 22:00. ${TAG_US.el}`, `Rodou 68, Kato Patisia. Every day 06:00 – 22:00. ${TAG_US.en}`),
  P('v2-hours', series({ ground: 'black', tag: 'Ωράριο', say: '06:00 –<br>22:00.<br><em>Κάθε μέρα.</em>', sub: 'Ναι, και Κυριακή.' }),
    'Είμαστε εδώ από τις 6 το πρωί ως τις 10 το βράδυ, κάθε μέρα. Και Κυριακή.', 'We open at 6am and close at 10pm, every day. Sundays too.'),
  P('v2-shop-two', pol2({ id: 'interior', pos: '50% 50%' }, { id: 'interior', pos: '62% 58%', zoom: 2.2, cap: '06:00 – 22:00' }, { ground: 'gold' }),
    'Ένα τραπέζι σε περιμένει. Ρόδου 68, κάθε μέρα 06:00 – 22:00.', 'A table is waiting for you. Rodou 68, every day 06:00 – 22:00.'),

  // ── Block 5 · Cappuccino (hero: milk-steam / cappuccino-foam) ──
  P('v2-milk', bare('milk-steam'),
    'Cappuccino latte 2.60€. Ζεστό, από τις 06:00.', 'Cappuccino latte €2.60. Hot, from 6am.'),
  P('v2-sunday', series({ ground: 'cream', tag: '06:00', say: 'Κυριακή;<br><em>Ανοιχτά.</em>', sub: 'Κάθε μέρα 06:00 – 22:00. Ναι, κάθε μέρα.' }),
    'Κυριακή; Ανοιχτά. Κάθε μέρα 06:00 – 22:00, Ρόδου 68.', 'Sunday? Open. Every day 06:00 – 22:00, Rodou 68.'),
  P('v2-foam-macro', crop('foam-macro', 1.5, '45% 50%'),
    'Η ζωή είναι μικρή για κακό cappuccino. 2.60€, κάθε μέρα από τις 06:00.', 'Life is too short for a bad cappuccino. €2.60, every day from 6am.'),
  P('v2-cappuccino-tape', cut({ id: 'cappuccino-foam', ground: 'gold', h: 900, bottom: 1150, rot: -4, tape: 'CAPPUCCINO 2.60€', tapeTop: 640, tapeRot: 7 }),
    'Cappuccino 2.60€, ζεστός ή freddo. Κάθε μέρα από τις 06:00.', 'Cappuccino €2.60, hot or freddo. Every day from 6am.'),
  P('reel-drop', reel('reel-drop')),
  P('v2-milk-polaroids', pol2({ id: 'milk-close', pos: '50% 50%' }, { id: 'milk-steam', pos: '50% 50%', cap: 'cappuccino · 2.60€' }, { ground: 'cream' }),
    'Γάλα, αφρός, cappuccino. 2.60€, κάθε μέρα από τις 06:00.', 'Milk, foam, cappuccino. €2.60, every day from 6am.'),
  P('v2-cup-street', bare('cup-street'),
    'Ένας για τον δρόμο. Ρόδου 68, κάθε μέρα από τις 06:00.', 'One for the road. Rodou 68, every day from 6am.'),
  P('v2-foam-split', split({ id: 'foam-macro', pos: '50% 50%', ground: 'gold', say: 'Ζεστό<br><em>ή freddo;</em>', list: COFFEE }),
    'Ζεστό ή freddo; Espresso 1.80€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€.',
    'Hot or freddo? Espresso €1.80, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60.'),
  P('reel-hours', reel('reel-hours')),
  // ── Block 6 · Πίσω από τον πάγκο (hero: staff-profile) ──
  P('v2-team-polaroid', pol1('staff-profile', { ground: 'cream', cap: 'πίσω από τον πάγκο', rot: 2 }),
    'Πίσω από τον πάγκο, από τον πρώτο espresso ως το τελευταίο ποτήρι. Κάθε μέρα 06:00 – 22:00.',
    'Behind the counter, from the first espresso to the last cup. Every day 06:00 – 22:00.'),
  P('v2-team-back', bare('staff-back'),
    'Ο καφές σου έρχεται. Ρόδου 68, από τις 06:00.', 'Your coffee is on its way. Rodou 68, from 6am.'),
  P('v2-review-ninaki', review('Ninaki Euangelou', '«Τα παιδιά είναι <em>καταπληκτικά.</em>»'),
    `"${REVIEWS[1].el}" Έγραψε η Ninaki Euangelou στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[1].en}" From Ninaki Euangelou, via Google Maps. Thank you.`),
  P('reel-team', reel('reel-team')),
  P('v2-team-split', split({ id: 'staff-cup', pos: '50% 35%', ground: 'gold', say: 'Τι θα<br><em>πάρεις;</em>', sub: 'Πες μας στα σχόλια.' }),
    'Τι θα πάρεις σήμερα; Πες μας στα σχόλια.', 'What are you having today? Tell us in the comments.'),
  P('v2-phone', bare('staff-jacket'),
    'Για παραγγελίες: 211 218 1815. Ρόδου 68, κάθε μέρα 06:00 – 22:00.', 'Orders: 211 218 1815. Rodou 68, every day 06:00 – 22:00.'),
  P('v2-late', series({ ground: 'cream', tag: '22:00', say: 'Άργησες;<br>Είμαστε εδώ<br>ως τις <em>22:00.</em>', sub: 'Για τον δεύτερο. Ή τον τρίτο.' }),
    'Άργησες; Είμαστε εδώ ως τις 22:00. Για τον δεύτερο, ή τον τρίτο.', "Running late? We're here until 10pm. For the second one, or the third."),
  P('v2-pour-wide', bare('espresso-logo-cup-wide'),
    'Ένα cappuccino; Έρχεται. 2.60€, κάθε μέρα από τις 06:00.', 'A cappuccino? Coming up. €2.60, every day from 6am.'),
  P('v2-classics', cut({ id: 'cup-counter-2', ground: 'gold', h: 560, bottom: 1150, say: 'Οι <em>κλασικοί.</em>',
    sub: rows([['Ελληνικός', '1.80€'], ['Φίλτρου', '2€'], ['NES', '1.80€'], ['Frappe', '1.80€'], ['Americano', '2€']]) }),
    'Ελληνικός 1.80€, φίλτρου 2€, νες 1.80€, frappe 1.80€, americano 2€. Οι κλασικοί.', 'Greek coffee €1.80, filter €2, NES €1.80, frappe €1.80, americano €2. The classics.'),

  // ── Block 7 · Blessed Espresso Blend (hero: the beans) ──
  P('v2-beans-pour', bare('beans-pour'),
    'Blessed Espresso Blend: 100% Arabica από πέντε χώρες. Στα Πατήσια και στο Καματερό.', 'Blessed Espresso Blend: 100% Arabica from five countries. At Patisia and Kamatero.'),
  P('v2-blend-notes', notes({ ground: 'cream' }),
    'Βερίκοκο, μαύρο φραγκοστάφυλο, βανίλια, μέλι: οι νότες του Blessed Espresso Blend. 100% Arabica.',
    'Apricot, black currant, vanilla, honey: the notes of the Blessed Espresso Blend. 100% Arabica.'),
  P('v2-beans-macro', crop('beans-macro', 1.5, '50% 50%'),
    'Πριν γίνει η καλημέρα σου. Blessed Espresso Blend, 100% Arabica.', 'Before it becomes your good morning. Blessed Espresso Blend, 100% Arabica.'),
  P('v2-beans-polaroids', pol2({ id: 'beans-hopper', pos: '50% 50%' }, { id: 'grinder-fill', pos: '50% 40%', cap: 'φρέσκο άλεσμα' }, { ground: 'gold' }),
    'Αλέθουμε για κάθε καφέ. Blessed Espresso Blend, από τις 06:00.', 'Ground fresh for every coffee. Blessed Espresso Blend, from 6am.'),
  P('reel-panels', reel('reel-panels')),
  P('v2-origins', cut({ cup: 'blend-front', ground: 'cream', h: 740, bottom: 1150, tape: 'ΒΡΑΖΙΛΙΑ · ΓΟΥΑΤΕΜΑΛΑ · ΚΟΣΤΑ ΡΙΚΑ · ΚΟΛΟΜΒΙΑ · ΑΙΘΙΟΠΙΑ', tapeTop: 250, tapeRot: -4 }),
    `Πέντε προελεύσεις, ένα χαρμάνι: ${BLEND.origins.el.join(', ')}. Blessed Espresso Blend, 100% Arabica.`,
    `Five origins, one blend: ${BLEND.origins.en.join(', ')}. Blessed Espresso Blend, 100% Arabica.`),
  P('v2-drip', bare('drip-close'),
    'Μέχρι την τελευταία σταγόνα. Espresso 1.80€.', 'To the last drop. Espresso €1.80.'),
  P('v2-lastdrop-split', split({ id: 'last-drop', pos: '50% 45%', ground: 'cream', say: 'Δεύτερος<br><em>καφές;</em>', sub: 'Ως τις 22:00, κάθε μέρα.' }),
    'Δεύτερος καφές; Είμαστε εδώ ως τις 22:00, κάθε μέρα.', "Second coffee? We're here until 10pm, every day."),
  P('v2-grinder', bare('grinder-fill'),
    'Εμείς ξεκινάμε πριν από σένα. Από τις 06:00.', 'We start before you do. From 6am.'),

  // ── Block 8 · Μεσημέρι (hero: snack-plate) ──
  P('v2-sandwich-cut', cut({ id: 'snack-plate', ground: 'gold', h: 640, bottom: 1060, rot: -3, tape: 'SANDWICHES ΑΠΟ 2.60€', tapeTop: 300, tapeRot: -5 }),
    'Sandwiches από 2.60€, για το μεσημέρι. Μόνο στη Ρόδου 68.', 'Sandwiches from €2.60, for lunch. At Rodou 68.'),
  P('v2-snack-cup', bare('snack-cup'),
    `Καφές και sandwich, για το μεσημέρι. Ρόδου 68. ${TAG_US.el}`, `Coffee and a sandwich, for lunch. Rodou 68. ${TAG_US.en}`),
  P('v2-sesame-polaroid', pol1('pastry-sesame', { ground: 'cream', cap: 'η βιτρίνα · από τις 06:00', rot: -2 }),
    'Κάτι για τη λιγούρα. Η βιτρίνα γεμίζει από τις 06:00.', 'Something for the craving. The counter fills up from 6am.'),
  P('reel-day', reel('reel-day')),
  P('v2-savory-split', split({ id: 'vitrine-tall', pos: '50% 50%', ground: 'gold', say: 'Αλμυρό;',
    list: [['Τυρόπιτα Κουρού', '1.90€'], ['Ζαμπονοτυρόπιτα', '2.90€'], ['Λουκανικόπιτα', '2.50€'], ['Σπανακόπιτα με τυρί', '2.50€']] }),
    'Τυρόπιτα κουρού 1.90€, ζαμπονοτυρόπιτα 2.90€, λουκανικόπιτα 2.50€, σπανακόπιτα με τυρί 2.50€.',
    'Kourou cheese pie €1.90, ham and cheese pie €2.90, sausage pie €2.50, spinach and cheese pie €2.50.'),
  P('v2-sesame-macro', crop('pastry-sesame', 1.6, '50% 55%'),
    'Πείνασες; Ρόδου 68, από τις 06:00.', 'Hungry? Rodou 68, from 6am.'),
  P('v2-sweets', series({ ground: 'cream', tag: 'Στο μενού', say: 'Γλυκό;<br><em>Ναι.</em>', extra: rows([['Cheesecake', '2.90€'], ['Banoffee', '2.90€'], ['Προφιτερόλ', '2.90€'], ['Sweet Dubai', '3.20€'], ['Black Forest', '3.20€']]) }),
    'Cheesecake 2.90€, banoffee 2.90€, προφιτερόλ 2.90€, Sweet Dubai 3.20€, Black Forest 3.20€.',
    'Cheesecake €2.90, banoffee €2.90, profiterole €2.90, Sweet Dubai €3.20, Black Forest €3.20.'),
  P('v2-delivery', { ...series({ ground: 'black', tag: 'Delivery', say: 'Βαριέσαι<br>να κατέβεις;<br><em>Ερχόμαστε.</em>',
    extra: `<div class="partners"><span><img src="${asset('efood-logo.webp')}"></span><span><img src="${asset('wolt-logo.webp')}"></span><span><img src="${asset('box-logo.png')}"></span></div>` }) },
    'Βαριέσαι να κατέβεις; Ερχόμαστε εμείς. e-food, Wolt και Box.', "Can't be bothered to come down? We'll come to you. e-food, Wolt and Box."),
  P('v2-snack-polaroids', pol2({ id: 'snack-plate-2', pos: '50% 50%' }, { id: 'snack-plate-2', pos: '30% 55%', zoom: 1.9, cap: 'για το μεσημέρι' }, { ground: 'gold' }),
    'Για το μεσημέρι: sandwiches από 2.60€. Ρόδου 68.', 'For lunch: sandwiches from €2.60. Rodou 68.'),

  // ── Block 9 · Για δυο (hero: cup-pair) ──
  P('v2-shutter', bare('shutter-christ-2', { keep: 0.76 }),
    'Αν βλέπεις το ρολό, είναι πριν τις 06:00 ή μετά τις 22:00. Όλες τις άλλες ώρες, ελάτε μέσα.',
    'If you can see the shutter, it is before 06:00 or after 22:00. Any other time, come on in.'),
  P('v2-pair-cut', cut({ id: 'cup-pair', ground: 'cream', h: 600, bottom: 1130, say: 'Κερνάς<br><em>ή κερνάω;</em>' }),
    'Κερνάς ή κερνάω; Ρόδου 68, κάθε μέρα από τις 06:00.', 'Your round or mine? Rodou 68, every day from 6am.'),
  P('reel-faith', reel('reel-faith')),
  P('v2-street-polaroid', pol1('cup-street-left', { ground: 'gold', pos: '50% 30%', cap: '@blessedcoffee2024', rot: 3 }),
    'Το ποτήρι στη γειτονιά. Τράβα κι εσύ το δικό σου και κάνε tag @blessedcoffee2024.', 'The cup around the neighbourhood. Snap yours and tag @blessedcoffee2024.'),
  P('v2-pair', bare('cup-pair'),
    'Κερνάς ή κερνάω; Κάνε tag αυτόν που σου χρωστάει καφέ.', 'Your round or mine? Tag the one who owes you a coffee.'),
  P('v2-slogan', cut({ id: 'cup-black', ground: 'cream', h: 640, bottom: 1150, say: 'Γεύση απ\' τον<br><em>παράδεισο.</em>' }),
    'Γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Το γράφει και το ποτήρι.', 'A taste of heaven in every cup. It says so on the cup.'),
  P('v2-polaroids', reel('v2-polaroids', 'library-v2-reels')),
  P('v2-pair-split', split({ id: 'cup-pair', pos: '50% 45%', ground: 'gold', say: 'Έρχεσαι<br><em>με παρέα;</em>', sub: 'Ρόδου 68 · 06:00 – 22:00' }),
    'Έρχεσαι με παρέα; Ρόδου 68, κάθε μέρα 06:00 – 22:00.', 'Coming with friends? Rodou 68, every day 06:00 – 22:00.'),
  P('v2-faith', bare('shutter-faith'),
    'Faith over fear. Το ρολό μας, Ρόδου 68.', 'Faith over fear. Our shutter, Rodou 68.'),

  // ── Block 10 · Already posted from v1 (Dec 2026), new treatments, last on purpose ──
  P('v2-early', series({ ground: 'gold', tag: '06:00', say: 'Πρώτα<br>ο καφές.<br><em>Μετά όλα<br>τα άλλα.</em>', sub: 'Ανοιχτά κάθε μέρα από τις 06:00.' }),
    `Πρώτα ο καφές, μετά όλα τα άλλα. Ανοιχτά κάθε μέρα από τις 06:00, Ρόδου 68. ${TAG_US.el}`, `Coffee first, everything else after. Open every day from 6am, Rodou 68. ${TAG_US.en}`),
  P('v2-storefront', bare('storefront-day', { keep: 0.62 }),
    'Εδώ ξεκινάει η μέρα. Ρόδου 68, Κάτω Πατήσια, κάθε μέρα από τις 06:00.', 'This is where the day starts. Rodou 68, Kato Patisia, every day from 6am.'),
  P('v2-slogan-tape', cut({ id: 'cup-black', ground: 'cream', h: 860, bottom: 1150, rot: 3, tape: 'A TASTE OF HEAVEN IN EVERY CUP', tapeTop: 560, tapeRot: -7 }),
    `Ένας καφές για τον δρόμο; Ρόδου 68, κάθε μέρα από τις 06:00. ${TAG_US.el}`, `A coffee for the road? Rodou 68, every day from 6am. ${TAG_US.en}`),
  P('v2-team-machine', bare('staff-machine'),
    'Από τις 06:00 πίσω από τη μηχανή. Ρόδου 68.', 'At the machine from 6am. Rodou 68.'),
  P('v2-review-martha', review('Martha Grigoriou', '«Ωραίος καφές και κάτι για τη λιγούρα, είναι <em>ό,τι πρέπει.</em>»'),
    `"${REVIEWS[0].el}" Έγραψε η Martha Grigoriou στο Google Maps.`, `"${REVIEWS[0].en}" From Martha Grigoriou, via Google Maps.`),
  P('v2-peinirli', bare('vitrine-peinirli'),
    'Πεϊνιρλί 2.80€, ζεστό στη βιτρίνα από τις 06:00.', 'Peinirli €2.80, warm in the counter from 6am.'),
  P('v2-bean-carousel-1', pol1('beans-pour', { ground: 'gold', cap: 'σύρε →' }),
    'Πώς γίνεται ο καφές σου: κόκκος, άλεσμα, espresso, γάλα. Σύρε. Ρόδου 68, από τις 06:00.',
    'How your coffee is made: beans, grind, espresso, milk. Swipe. Rodou 68, from 6am.', { carousel: 'v2-bean-carousel' }),
  P('reel-bean-to-cup', reel('reel-bean-to-cup')),
  P('v2-blend-carousel-1', cut({ cup: 'blend-front', ground: 'gold', word: '100%<br>Arabica', wordSize: 170, wordTop: 190, h: 660, bottom: 1150 }),
    'Blessed Espresso Blend, το δικό μας χαρμάνι: 100% Arabica, νότες από βερίκοκο, μαύρο φραγκοστάφυλο, βανίλια και μέλι. Σύρε. Στα Πατήσια και στο Καματερό.',
    'Blessed Espresso Blend, our own blend: 100% Arabica, notes of apricot, black currant, vanilla and honey. Swipe. At Patisia and Kamatero.',
    { carousel: 'v2-blend-carousel' }),
];

// Carousel slides after the cover (no caption: the cover carries it). Not grid tiles.
const SLIDES = [
  P('v2-bean-carousel-2', crop('beans-macro', 1.3, '50% 50%')),
  P('v2-bean-carousel-3', bare('grinder-fill')),
  P('v2-bean-carousel-4', crop('crema-double-2', 1.4, '50% 55%')),
  P('v2-bean-carousel-5', bare('milk-close')),
  P('v2-bean-carousel-6', cut({ id: 'cappuccino-foam', ground: 'cream', h: 620, bottom: 1150, say: 'Ο <em>δικός σου.</em>', sub: rows(COFFEE) })),
  P('v2-blend-carousel-2', notes({ ground: 'cream' })),
  P('v2-blend-carousel-3', pol2({ id: 'beans-hopper', pos: '50% 50%' }, { id: 'beans-macro', pos: '50% 50%', zoom: 1.6, cap: '100% Arabica' }, { ground: 'gold' })),
];

// Kamatero: its own account, its own block. Coffee only (its food differs and isn't known yet), no shot that
// shows the Patisia shop, its staff or the address printed on the old cup's logo side.
const K = (id, t, el, en) => P(id, t, el, en, { shop: 'kamatero' });
const KAMATERO = [
  K('k-popout', reel('k-popout', 'library-v2-reels')),
  K('k-0600', cut({ cup: 'kamatero-front', ground: 'gold', word: '06:00', h: 720, bottom: 1150 }),
    'Καματερό, Κωστή Παλαμά 17Α. Ανοιχτά κάθε μέρα 06:00 – 22:00.', 'Kamatero, Kosti Palama 17A. Open every day 06:00 – 22:00.'),
  K('k-crema', bare('crema-double'),
    'Espresso 1.80€ με το Blessed Espresso Blend. Κωστή Παλαμά 17Α, από τις 06:00.', 'Espresso €1.80 with the Blessed Espresso Blend. Kosti Palama 17A, from 6am.'),
  K('k-hello', series({ ground: 'cream', tag: 'Καματερό', say: 'Κωστή<br>Παλαμά<br><em>17Α.</em>', sub: 'Κάθε μέρα 06:00 – 22:00.' }),
    'Το Blessed και στο Καματερό: Κωστή Παλαμά 17Α, κάθε μέρα 06:00 – 22:00.', 'Blessed in Kamatero too: Kosti Palama 17A, every day 06:00 – 22:00.'),
  K('k-cup-crop', crop('cup-counter', 1.9, '52% 44%'),
    'Γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Καματερό, από τις 06:00.', 'A taste of heaven in every cup. Kamatero, from 6am.'),
  K('k-coffee-tape', cut({ id: 'cup-black', ground: 'gold', h: 820, bottom: 1150, rot: 3, tape: 'ESPRESSO 1.80€ · FREDDO ESPRESSO 2.30€ · CAPPUCCINO 2.60€ · FREDDO CAPPUCCINO 2.60€', tapeTop: 560, tapeRot: -7 }),
    'Espresso 1.80€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Καματερό, κάθε μέρα από τις 06:00.',
    'Espresso €1.80, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Kamatero, every day from 6am.'),
  K('k-beans', crop('beans-macro', 1.5, '50% 50%'),
    'Blessed Espresso Blend, 100% Arabica από πέντε χώρες. Και στο Καματερό.', 'Blessed Espresso Blend, 100% Arabica from five countries. In Kamatero too.'),
  K('k-notes', notes({ ground: 'cream', cup: 'kamatero-front' }),
    'Βερίκοκο, μαύρο φραγκοστάφυλο, βανίλια, μέλι: οι νότες του Blessed Espresso Blend. Κωστή Παλαμά 17Α.',
    'Apricot, black currant, vanilla, honey: the notes of the Blessed Espresso Blend. Kosti Palama 17A.'),
  K('k-phone', series({ ground: 'black', tag: 'Τηλέφωνο', say: '210 238<br><em>8812.</em>', cls: 'sm', sub: 'Κωστή Παλαμά 17Α, Καματερό. Κάθε μέρα 06:00 – 22:00.' }),
    'Τηλέφωνο 210 238 8812. Κωστή Παλαμά 17Α, Καματερό, κάθε μέρα 06:00 – 22:00.', 'Phone 210 238 8812. Kosti Palama 17A, Kamatero, every day 06:00 – 22:00.'),
];

// Greetings in a light version: the publisher posts whichever of the two the feed slot needs (dark = library/<id>.jpg).
const GREETINGS = [
  P('christmas-l', cut({ id: 'cup-black', ground: 'cream', h: 620, bottom: 1150, say: 'Καλά<br><em>Χριστούγεννα.</em>', sub: 'Από το Blessed, σε όλη τη γειτονιά.' }),
    'Καλά Χριστούγεννα από όλους εμάς στο Blessed, σε όλη τη γειτονιά.', 'Merry Christmas from all of us at Blessed, to the whole neighbourhood.'),
  P('new-year-l', cut({ id: 'cup-pair', ground: 'gold', h: 600, bottom: 1130, say: 'Καλή<br><em>χρονιά.</em>', sub: 'Ευχές από όλους εμάς στο Blessed.' }),
    'Καλή χρονιά από όλους εμάς στο Blessed. Ό,τι καλύτερο για σένα και τους δικούς σου.', 'Happy New Year from everyone at Blessed. All the best to you and yours.'),
  P('clean-monday-l', cut({ id: 'cup-black', ground: 'gold', h: 620, bottom: 1150, rot: 3, say: 'Καλή<br><em>Σαρακοστή.</em>', sub: 'Καλό πέταγμα στους χαρταετούς.' }),
    'Καλή Καθαρά Δευτέρα και καλή Σαρακοστή, από όλους εμάς στο Blessed.', 'Happy Clean Monday and a good Lent, from everyone at Blessed.'),
  P('march-25-l', cut({ id: 'cup-counter-2', ground: 'cream', h: 600, bottom: 1150, say: 'Χρόνια πολλά,<br><em>Ελλάδα.</em>', sub: 'Και χρόνια πολλά σε όσους γιορτάζουν.' }),
    'Χρόνια πολλά, Ελλάδα. Και χρόνια πολλά σε όσους γιορτάζουν, από όλους εμάς στο Blessed.',
    'Happy Independence Day, Greece, and happy name day to everyone celebrating, from everyone at Blessed.'),
  P('easter-l', cut({ id: 'cup-counter', ground: 'gold', h: 620, bottom: 1150, say: 'Καλό<br><em>Πάσχα.</em>', sub: 'Καλή Ανάσταση, γειτονιά.' }),
    'Καλό Πάσχα και καλή Ανάσταση, από όλους εμάς στο Blessed.', 'Happy Easter from everyone at Blessed.'),
  P('summer-l', cut({ id: 'cup-pair', ground: 'cream', h: 600, bottom: 1130, say: 'Καλό<br><em>καλοκαίρι.</em>', sub: 'Από το Blessed, σε όλη τη γειτονιά.' }),
    'Καλό καλοκαίρι από όλους εμάς στο Blessed, σε όλη τη γειτονιά.', 'Happy summer from everyone at Blessed, to the whole neighbourhood.'),
];

// ─── CHECKS ──────────────────────────────────────────────────────────────────
function check(list, name) {
  const bad = [];
  list.forEach((p, i) => {
    if ((i % 2 === 0) !== (p.tone === 'D')) bad.push(`${name} #${i + 1} ${p.id} is ${p.tone}, wants ${i % 2 ? 'L' : 'D'}`);
    const prev = list.slice(Math.max(0, i - 2), i).flatMap((q) => q.photos);
    p.photos.forEach((ph) => prev.includes(ph) && bad.push(`${name} #${i + 1} ${p.id}: ${ph} within 2 posts`));
    if (p.reel && list.slice(Math.max(0, i - 2), i).some((q) => q.reel)) bad.push(`${name} #${i + 1} ${p.id}: reels closer than 3`);
  });
  if (new Set(list.map((p) => p.id)).size !== list.length) bad.push(`${name}: duplicate ids`);
  const uses = {};
  list.forEach((p) => p.photos.forEach((ph) => (uses[ph] = (uses[ph] || 0) + 1)));
  return { bad, uses };
}
const c1 = check(POSTS, 'feed'), c2 = check(KAMATERO, 'kamatero');
for (const b of [...c1.bad, ...c2.bad]) console.error('PLAN', b);
const BANNED = ['dolce-bags', 'dolce-hand', 'grinder-pour', 'staff-smile', 'staff-apron'];
for (const p of [...POSTS, ...SLIDES, ...KAMATERO, ...GREETINGS]) for (const ph of p.photos || []) if (BANNED.includes(ph)) throw new Error(`${p.id} uses banned ${ph}`);
const PATISIA_ONLY = ['storefront', 'shutter', 'interior', 'corner', 'sign-', 'staff-', 'apron', 'cappuccino-foam', 'espresso-logo', 'cup-street', 'snack', 'vitrine', 'pie', 'pastry', 'bread'];
for (const p of KAMATERO) for (const ph of p.photos) if (PATISIA_ONLY.some((s) => ph.startsWith(s))) throw new Error(`kamatero ${p.id} shows Patisia: ${ph}`);

const BLOCKS = [...readFileSync(fileURLToPath(import.meta.url), 'utf8').matchAll(/\/\/ ── (Block \d+ · [^(─]+)/g)].map((m) => m[1].trim());
const plan = {
  blocks: BLOCKS,
  feed: POSTS.map((p) => ({ id: p.id, kind: p.kind, tone: p.tone, src: p.reel ? `${p.src}/${p.id}.mp4` : `library-v2/${p.id}.jpg`, carousel: p.carousel, photos: p.photos })),
  slides: SLIDES.map((s) => s.id),
  kamatero: KAMATERO.map((p) => ({ id: p.id, kind: p.kind, tone: p.tone, src: p.reel ? `${p.src}/${p.id}.mp4` : `library-v2/${p.id}.jpg`, photos: p.photos })),
  greetings: GREETINGS.map((p) => ({ id: p.id, tone: p.tone })),
  uses: c1.uses,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/plan.json`, JSON.stringify(plan, null, 1));
console.log(`plan: ${POSTS.length} feed (${POSTS.filter((p) => p.reel).length} reels), ${KAMATERO.length} kamatero, ${SLIDES.length} slides; most-used shots:`,
  Object.entries(c1.uses).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}×${v}`).join(' '));
if (process.argv.includes('--check')) process.exit(c1.bad.length + c2.bad.length ? 1 : 0);

// ─── RENDER ──────────────────────────────────────────────────────────────────
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const all = [...POSTS, ...SLIDES, ...KAMATERO, ...GREETINGS].filter((p) => !p.reel && (!only.length || only.includes(p.id)));
mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
for (const p of all) {
  const shop = p.shop || 'patisia';
  await page.setContent(`<meta charset="utf-8"><style>${CSS}</style>${p.html(shop)}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${TMP}/${p.id}.png` });
  if (p.caption) writeFileSync(`${OUT}/${p.id}.txt`, `${p.caption.el}\n\n${p.caption.en}\n\n${SHOPS[shop].tags}\n`);
  console.log('rendered', p.id);
}
await browser.close();
execFileSync('python3', ['-c', `
import sys, glob, os
from PIL import Image
for src in glob.glob(sys.argv[1] + '/*.png'):
    im = Image.open(src).convert('RGB').resize((${W}, ${H}), Image.LANCZOS)
    im.save(os.path.join(sys.argv[2], os.path.basename(src)[:-4] + '.jpg'), 'JPEG', quality=92, optimize=True, progressive=True)
`, TMP, OUT], { stdio: 'inherit' });
rmSync(TMP, { recursive: true, force: true });
// Reels keep their own captions (library-reels/*.txt, library-v2-reels/*.txt).
console.log(`\n${all.length} image(s) in social/library-v2/`);
