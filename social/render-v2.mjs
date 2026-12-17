// Blessed Coffee social library, feed (renders into social/library-v2/; the plan is v3 since 2026-12-10).
//   node social/render-v2.mjs              all feed posts into social/library-v2/
//   node social/render-v2.mjs id id        only these
//   node social/render-v2.mjs --check      plan checks only, no render
//
// v2 (2026-12-08) made many posts out of one photo (cutouts, polaroids, crops, price tapes) on a dark/light
// checkerboard. The owners found it monotonous and AI-looking (voice notes, 2026-12-10), so the plan is now
// photo first: each real shot once or twice, shown whole, carousels of real moments, one post a week.
// The treatments below stay for Kamatero and the greetings. Rules kept from v1: type only where it does a job
// (price, hours, address, a question, a review, a CTA), logo top left and footer on every post, logos and signage
// never cropped, no Mrs Rose / Il Modo / Goppion, facts from src/data/site.js only.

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

const COFFEE = [['Espresso', '2€'], ['Freddo espresso', '2.30€'], ['Cappuccino', '2.60€'], ['Freddo cappuccino', '2.60€']];
// Kamatero's own food (src/data/site.js MENU, only: 'kamatero').
const KAM_FOOD = [['Μπαγκέτες', 'από 3.20€'], ['Club sandwich', 'από 7€'], ['Smash burger', '8.50€'], ['Κρέπα', 'από 2.60€']];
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

  /* The look (v3.1, 2026-12-10): one warm film grade and grain on every shot, no header/footer on photos,
     landscape shots and people moments as a print on warm paper. */
  .photo img:not(.mark), .print .ph img { filter: sepia(.16) saturate(1.1) contrast(1.05) brightness(.97); }
  .vig { inset: 0; z-index: 2; pointer-events: none; background: radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(0,0,0,.36) 100%); }
  .grain { inset: 0; z-index: 9; pointer-events: none; opacity: .13; mix-blend-mode: overlay;
    background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
  .paper { background: #EFE6D8; }
  .print { z-index: 2; background: #FBF8F3; padding: 26px 26px 0; box-shadow: 0 34px 60px rgba(40,25,10,.30), 0 3px 8px rgba(40,25,10,.18); }
  .print .ph { overflow: hidden; } .print .ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .print .cap { height: 112px; display: flex; align-items: center; justify-content: center; font-family: 'Playfair Display', serif; font-style: italic; font-size: 42px; color: #2B1D14; }
  .paper .festline { color: #A87A1C; text-shadow: none; bottom: 96px; }
  .paper .fest { border-color: rgba(168,122,28,.8); }
  .fill { inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .shade { inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(8,8,8,.14) 0%, rgba(8,8,8,0) 14%, rgba(8,8,8,0) 80%, rgba(6,6,6,.35) 100%); }
  .shade.deep { background: linear-gradient(180deg, rgba(8,8,8,.14) 0%, rgba(8,8,8,0) 14%, rgba(8,8,8,.15) 40%, rgba(6,6,6,.88) 78%, rgba(6,6,6,.94) 100%); }
  .quote { left: 72px; right: 72px; bottom: 96px; z-index: 3; color: ${INK}; display: flex; flex-direction: column; gap: 22px; }
  .quote .say { font-size: 76px; line-height: 1.12; } .quote .kicker { color: ${GOLD}; } .quote .sub { color: #D8CFC6; font-size: 32px; }
  .fest { inset: 30px; z-index: 4; border: 2px solid rgba(201,151,42,.85); border-radius: 4px; pointer-events: none; }
  .festline { left: 72px; right: 72px; bottom: 84px; z-index: 5; text-align: center; font-family: 'Playfair Display', serif; font-style: italic;
    font-size: 56px; color: ${GOLD}; text-shadow: 0 2px 18px rgba(0,0,0,.6); }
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
// Photos and prints go out clean (no logo bug, no footer: the shots carry the brand); cards keep both.
const frame = (inner, g, shop, cls = '') => `<div class="card ${g.dark ? 'dark' : ''} ${cls}" lang="el" style="${vars(g)}">${inner}
  ${/photo|paper/.test(cls) ? (cls.includes('photo') ? '<div class="vig"></div>' : '') : `<img class="mark" src="${logo}"><div class="foot"><span>${SHOPS[shop].address}</span><span>BLESSED.CAFE</span></div>`}<div class="grain"></div></div>`;
const rows = (items) => `<div class="rows">${items.map(([k, v]) => `<div class="row"><span>${k}</span><span class="dots"></span><span class="v">${v}</span></div>`).join('')}</div>`;
const img = (id, { pos = '50% 50%', zoom = 1 } = {}) =>
  `<img src="${shoot(id)}" style="object-position:${pos};${zoom !== 1 ? `transform:scale(${zoom});transform-origin:${pos}` : ''}">`;

// fest: the winter frame (a gold hairline inset; a string also sets that line low), Christmas only.
const festive = (fest) => (fest ? `<div class="fest"></div>${typeof fest === 'string' ? `<div class="festline">${fest}</div>` : ''}` : '');
// A shot printed on warm paper, caption on the print's strip. Landscape shots always go out this way.
const printed = (id, { pos = '50% 50%', cap = '', fest, rot = -1.5 } = {}) => {
  const ar = AR[id], w = ar > 1 ? 880 : Math.round(860 * ar), h = ar > 1 ? Math.round(880 / ar) : 860, total = h + 26 + 112;
  return `<div class="print" style="left:${(W - w - 52) / 2}px;top:${Math.round((H - total) / 2) - (fest ? 30 : 0)}px;width:${w + 52}px;transform:rotate(${rot}deg)">
    <div class="ph" style="height:${h}px"><img src="${shoot(id)}" style="object-position:${pos}"></div><div class="cap">${cap}</div></div>${festive(fest)}`;
};
// The shot alone, full bleed. print: on paper instead (forced for landscape).
const bare = (id, { pos, fest, print, cap, rot } = {}) => ({ kind: AR[id] > 1 || print ? 'print' : 'bare', tone: AR[id] > 1 || print ? 'L' : 'D', photos: [id], html: (shop) =>
  (AR[id] > 1 || print ? frame(printed(id, { pos, cap, fest, rot }), G.cream, shop, 'paper')
    : frame(`<img class="fill" src="${shoot(id)}" style="object-position:${pos || '50% 50%'}"><div class="shade"></div>${festive(fest)}`, G.black, shop, 'photo')) });
// A real Google review over a real shot: the quote low on a deep shade, stars and name under it.
const quote = (id, name, text, { pos = '50% 50%' } = {}) => {
  const r = REVIEWS.find((x) => x.name === name); if (!r) throw new Error(`no review ${name}`);
  return { kind: 'quote', tone: 'D', photos: [id], html: (shop) => frame(`<img class="fill" src="${shoot(id)}" style="object-position:${pos}">
    <div class="shade deep"></div><div class="quote"><div class="kicker">★★★★★ · Google</div><div class="say q">${text}</div><div class="sub">${r.name}</div></div>`, G.black, shop, 'photo') };
};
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
// Opening: the line on warm paper, one real shot as a print under it, the date on the print's strip.
const opening = ({ id, say, cap, pos = '50% 50%' }) => ({ kind: 'opening', tone: 'L', photos: [id], html: (shop) => frame(`
  <div class="head" style="top:230px"><div class="say" style="font-size:100px">${say}</div></div>
  <div class="print" style="left:${(W - 652) / 2}px;top:500px;width:652px;transform:rotate(-1.5deg)">
    <div class="ph" style="height:560px"><img src="${shoot(id)}" style="object-position:${pos}"></div><div class="cap" style="font-size:38px">${cap}</div></div>`,
  { ...G.cream, bg: '#EFE6D8' }, shop) });
const reel = (id, src = 'library-reels') => ({ kind: 'reel', tone: 'D', photos: [], reel: true, src });

// ─── THE PLAN ────────────────────────────────────────────────────────────────
// Library v3 (2026-12-10, owners' voice notes): v2's "one photo, many posts" read as AI and monotonous.
// Photo first: real shots shown whole, each shot once in the feed, carousels of real moments, text on the
// image only where it does a job (a review, the prices). One post a week, so every post is a good one.
// The message is warmer: the neighbourhood, the people, the morning, thanks. Copy rules: social-copy-tone.
const P = (id, t, el, en, extra = {}) => ({ id, ...t, caption: el ? { el, en } : null, ...extra });
const C = (id, shots, el, en, o = {}) => [P(`${id}-1`, bare(shots[0], o), el, en, { carousel: id })]; // cover; slides in SLIDES
const POSTS = [
  // ── Christmas (cover and slides in the winter frame, no holiday hours: not confirmed) ──
  ...C('v3-christmas', ['storefront-glass'], 'Καλές γιορτές από όλους μας στη Ρόδου 68. Ευχαριστούμε που είστε εδώ κάθε μέρα, για τον πρώτο καφέ και για τον τελευταίο.',
    'Happy holidays from all of us at Rodou 68. Thank you for being here every day, for the first coffee and the last one.', { fest: 'Καλές γιορτές', cap: 'Ρόδου 68' }),
  // ── From January ──
  // Order (2026-12-10): shots and lines already near the top of the live grid (cup, Faith, beans, drip, Martha,
  // peinirli) come last; a cream print about every third post.
  ...C('v3-morning', ['cup-street'], 'Η μέρα στη Ρόδου 68 ξεκινάει στις 06:00: ο πρώτος espresso, οι πίτες στη βιτρίνα, ένας καφές για τον δρόμο. Σύρε.',
    'The day at Rodou 68 starts at 6am: the first espresso, pies in the counter, a coffee for the road. Swipe.'),
  // The bag and the cup, the user's pick for wide use (2026-12-16).
  P('v3-blend', bare('blend-bag'), 'Blessed Espresso Blend, το δικό μας χαρμάνι: 100% Arabica από πέντε χώρες. Σε κάθε καφέ σου στη Ρόδου 68, από τις 06:00.',
    'Blessed Espresso Blend, our own blend: 100% Arabica from five countries. In every coffee at Rodou 68, from 6am.'),
  P('v3-team', bare('staff-profile'), 'Από τις 06:00 ως τις 22:00, κάθε μέρα, η ομάδα μας είναι εδώ. Ευχαριστούμε όσους περνάτε να πείτε καλημέρα.',
    'From 6am to 10pm, every day, our team is here. Thank you to everyone who stops by to say good morning.'),
  P('v3-splash', bare('espresso-splash'), 'Espresso 2€ με το Blessed Espresso Blend. Κάθε μέρα από τις 06:00.', 'Espresso €2 with the Blessed Espresso Blend. Every day from 6am.'),
  P('v3-corner', bare('corner-wide', { cap: 'Η γωνία μας.', rot: 1.5 }), 'Στη γωνία της Ρόδου 68, στα Κάτω Πατήσια. Σε περιμένουμε.', 'On the corner of Rodou 68, Kato Patisia. See you there.'),
  P('v3-review-ninaki', quote('staff-back', 'Ninaki Euangelou', '«Τα παιδιά είναι <em>καταπληκτικά.</em>»'),
    `"${REVIEWS[1].el}" Η Ninaki Euangelou στο Google Maps. Ευχαριστούμε πολύ.`, `"${REVIEWS[1].en}" Ninaki Euangelou, on Google Maps. Thank you so much.`),
  P('v3-inside', bare('interior'), 'Τραπέζια μέσα και έξω, κάθε μέρα 06:00 – 22:00. Ρόδου 68, Κάτω Πατήσια.', 'Tables inside and out, every day 06:00 – 22:00. Rodou 68, Kato Patisia.'),
  P('reel-day', reel('reel-day')),
  ...C('v3-people', ['staff-cup'], 'Αυτοί που σου φτιάχνουν τον καφέ κάθε πρωί. Σύρε και πες τους καλημέρα την επόμενη φορά.',
    'The people who make your coffee every morning. Swipe, and say good morning to them next time.', { print: true, cap: 'Η ομάδα μας.', rot: 1.5 }),
  P('v3-milk', bare('milk-steam'), 'Cappuccino 2.60€, ζεστό ή freddo. Κάθε μέρα από τις 06:00, Ρόδου 68.', 'Cappuccino €2.60, hot or freddo. Every day from 6am, Rodou 68.'),
  P('v3-sign', bare('sign-round'), 'Blessed, από το 2024 στη Ρόδου 68. Ευχαριστούμε τη γειτονιά που μας έκανε στέκι της.',
    'Blessed, at Rodou 68 since 2024. Thank you to the neighbourhood for making us a regular stop.'),
  ...C('v3-space', ['interior-wide'], 'Ο χώρος μας στη Ρόδου 68: για έναν καφέ στα γρήγορα ή για λίγη ώρα παραπάνω. Σύρε.',
    'Our place at Rodou 68: for a quick coffee or for a little longer. Swipe.', { cap: 'Για λίγη ώρα παραπάνω.' }),
  P('v3-menu', series({ ground: 'black', tag: 'Στο μενού', say: 'Espresso.<br><em>2€.</em>', extra: rows(COFFEE.slice(1)) }),
    'Espresso 2€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Κάθε μέρα από τις 06:00.',
    'Espresso €2, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Every day from 6am.'),
  P('v3-review-mourati', quote('crema-double', 'Mourati', '«Απ\' τους καλύτερους καφέδες που έχω <em>δοκιμάσει.</em>»'),
    `"${REVIEWS[3].el}" Mourati, στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[3].en}" Mourati, on Google Maps. Thank you.`),
  P('v3-snack', bare('snack-cup'), 'Sandwiches από 2.60€, για το μεσημέρι ή για τον δρόμο. Ρόδου 68.', 'Sandwiches from €2.60, for lunch or for the road. Rodou 68.'),
  P('v3-christ', bare('shutter-christ', { cap: 'Πριν τις 06:00.', rot: 1.5 }), 'Ρόδου 68, Κάτω Πατήσια. Έτσι μας βρίσκεις πριν τις 06:00.', 'Rodou 68, Kato Patisia. How you find us before 6am.'),
  P('reel-team', reel('reel-team')),
  P('v3-cappuccino', bare('cappuccino-foam'), `Ο cappuccino σου, όπως τον θες. ${TAG_US.el}`, `Your cappuccino, the way you like it. ${TAG_US.en}`),
  ...C('v3-vitrine', ['vitrine-window'], 'Η βιτρίνα γεμίζει από νωρίς: τυρόπιτα 1.60€, σπανακόπιτα 2.50€, κρουασάν 2.50€, πεϊνιρλί 2.80€, μπουγάτσα κρέμα 2.80€. Όσο κρατήσουν.',
    'The counter fills up early: cheese pie €1.60, spinach pie €2.50, croissant €2.50, peinirli €2.80, cream bougatsa €2.80. While they last.'),
  P('v3-cup', bare('cup-counter'), `Για εδώ ή για τον δρόμο, ο καφές σου είναι έτοιμος από τις 06:00. ${TAG_US.el}`, `For here or to go, your coffee is ready from 6am. ${TAG_US.en}`),
  P('v3-review-korleone', quote('drip-close', 'Κορλεόνε Γλυνός', '«Εξαιρετικός καφές παιδιά, <em>μπράβο σας!</em>»', { pos: '50% 100%' }),
    `"${REVIEWS[4].el}" Ο Κορλεόνε Γλυνός στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[4].en}" Κορλεόνε Γλυνός, on Google Maps. Thank you.`),
  P('v3-storefront', bare('storefront-leaves-2'), 'Ρόδου 68. Περάστε να σας γνωρίσουμε.', 'Rodou 68. Come in and say hello.'),
  P('v3-faith', bare('shutter-faith'), 'Faith over fear. Το ρολό μας, λίγο πριν ανοίξουμε. Ρόδου 68, Κάτω Πατήσια.', 'Faith over fear. Our shutter, just before we open. Rodou 68, Kato Patisia.'),
  ...C('v3-cups', ['cup-black'], 'Πάρε και έναν για κάποιον που αγαπάς. Ρόδου 68, από τις 06:00. Σύρε.', 'Get one for someone you love, too. Rodou 68, from 6am. Swipe.'),
  P('v3-last-drop', bare('last-drop', { pos: '50% 100%' }), 'Δεύτερος καφές; Είμαστε ανοιχτά ως τις 22:00, κάθε μέρα.', 'Second coffee? We are open until 10pm, every day.'),
  P('v3-review-martha', quote('vitrine-tall', 'Martha Grigoriou', '«Ωραίος καφές και κάτι για τη λιγούρα, είναι <em>ό,τι πρέπει.</em>»'),
    `"${REVIEWS[0].el}" Η Martha Grigoriou στο Google Maps. Ευχαριστούμε.`, `"${REVIEWS[0].en}" Martha Grigoriou, on Google Maps. Thank you.`),
  P('v3-beans', bare('beans-pile'), 'Blessed Espresso Blend, το δικό μας χαρμάνι: 100% Arabica από πέντε χώρες. Στα Πατήσια και στο Καματερό.',
    'Blessed Espresso Blend, our own blend: 100% Arabica from five countries. In Patisia and Kamatero.'),
];

// Carousel slides after the cover (no caption: the cover carries it). Not grid tiles.
const SL = (id, shots, o = {}) => shots.map((s, k) => P(`${id}-${k + 2}`, bare(s, o)));
const SLIDES = [
  ...SL('v3-christmas', ['interior', 'cappuccino-foam', 'pastry-sesame', 'cup-street-left'], { fest: true }),
  ...SL('v3-morning', ['staff-machine', 'milk-close', 'vitrine-pies', 'storefront-day']),
  ...SL('v3-vitrine', ['vitrine-pies', 'pie-macro', 'bread-sesame', 'vitrine-peinirli']),
  ...SL('v3-people', ['apron-cup', 'staff-wide']),
  ...SL('v3-space', ['slat-wall', 'coffee-guide', 'sign-spirits']),
  ...SL('v3-cups', ['cup-pair', 'cup-counter-2', 'cup-street-left']),
];

// Kamatero: its own account, its own block. Coffee only (its food differs and isn't known yet), no shot that
// shows the Patisia shop, its staff or the address printed on the old cup's logo side.
const K = (id, t, el, en) => P(id, t, el, en, { shop: 'kamatero' });
const KAMATERO = [
  K('k-popout', reel('k-popout', 'library-v2-reels')),
  // Opening day, Monday 14 Dec 2026: the post goes out the weekend before.
  K('k-opening', opening({ id: 'cup-black', pos: '50% 46%', say: 'Ανοίγουμε<br><em>στο Καματερό.</em>', cap: 'Δευτέρα 14 Δεκεμβρίου · 06:00' }),
    'Τη Δευτέρα 14 Δεκεμβρίου ανοίγουμε στο Καματερό, στην Κωστή Παλαμά 17Α με το Blessed Espresso Blend που αγαπήσατε στα Πατήσια, κάθε μέρα 06:00 – 22:00. Σας περιμένουμε.',
    'On Monday 14 December we open in Kamatero, at Kosti Palama 17A with the Blessed Espresso Blend that you loved in our Patisia cafe, every day 06:00 – 22:00. See you there.'),
  // First three after the opening, posted the evening of opening day 2026-12-14 (v3 look): shots the teaser and
  // opening did not use, and no Blessed logo cup (it prints the Patisia phone and Ρόδου 68).
  K('k-thanks', bare('espresso-splash'),
    'Ευχαριστούμε όσους περάσατε σήμερα, στην πρώτη μας μέρα στην Κωστή Παλαμά 17Α. Σας περιμένουμε κάθε μέρα, 06:00 – 22:00.',
    'Thank you to everyone who came by today, our first day at Kosti Palama 17A. See you every day, 06:00 – 22:00.'),
  { ...K('k-blend-1', bare('beans-pile'),
    'Blessed Espresso Blend, το δικό μας χαρμάνι: 100% Arabica από πέντε χώρες. Το ίδιο που πίνετε στα Πατήσια, τώρα και στο Καματερό. Σύρε.',
    'Blessed Espresso Blend, our own blend: 100% Arabica from five countries. The same one you drink in Patisia, now in Kamatero too. Swipe.'), carousel: 'k-blend' },
  ...['grinder-fill', 'crema-double'].map((s, k) => P(`k-blend-${k + 2}`, bare(s), null, null, { shop: 'kamatero', carousel: 'k-blend' })),
  K('k-menu', split({ id: 'foam-macro', ground: 'black', say: 'Ο καφές <em>μας.</em>', list: COFFEE }),
    'Espresso 2€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Κωστή Παλαμά 17Α, κάθε μέρα από τις 06:00.',
    'Espresso €2, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Kosti Palama 17A, every day from 6am.'),
  // Second batch (2026-12-16): the user's own phone shots of the Kamatero shop (photos/shoot/kam-*), the takes the user
  // kept (2026-12-16).
  { ...K('k-place-1', bare('kam-street', { cap: 'Κωστή Παλαμά 17Α.' }),
    'Η γωνία μας στο Καματερό: Κωστή Παλαμά 17Α, κάθε μέρα 06:00 – 22:00. Σύρε για να δεις και μέσα.',
    'Our corner in Kamatero: Kosti Palama 17A, every day 06:00 – 22:00. Swipe to see inside.'), carousel: 'k-place' },
  ...['kam-balloons', 'kam-inside', 'kam-bar'].map((s, k) => P(`k-place-${k + 2}`, bare(s), null, null, { shop: 'kamatero', carousel: 'k-place' })),
  // The one Christmas post (user, 2026-12-17): IMG_1245 (sent later, not in the first zip), the sandwich display under
  // the shop's Merry Christmas sign, fridge cropped out, Bonner label and card sticker removed. No holiday hours (not confirmed).
  K('k-xmas', bare('kam-xmas', { fest: 'Καλά Χριστούγεννα' }),
    'Καλά Χριστούγεννα από όλους μας στο Καματερό. Ευχαριστούμε που μας καλωσορίσατε στη γειτονιά, τα λέμε στην Κωστή Παλαμά 17Α.',
    'Merry Christmas from all of us in Kamatero. Thank you for welcoming us to the neighbourhood, see you at Kosti Palama 17A.'),
  K('k-smile', bare('kam-smile'),
    'Καλημέρα από το Καματερό. Ο καφές σου με το Blessed Espresso Blend, κάθε μέρα από τις 06:00, Κωστή Παλαμά 17Α.',
    'Good morning from Kamatero. Your coffee with the Blessed Espresso Blend, every day from 6am, Kosti Palama 17A.'),
  K('k-food', series({ ground: 'gold', tag: 'Στο μενού', say: 'Και για<br><em>φαγητό.</em>', cls: 'sm', extra: rows(KAM_FOOD) }),
    'Στο Καματερό και για φαγητό: μπαγκέτες από 3.20€, club sandwich από 7€ με πατάτες, smash burger 8.50€, κρέπα όπως τη θες από 2.60€. Κωστή Παλαμά 17Α.',
    'Food in Kamatero too: baguettes from €3.20, club sandwiches from €7 with fries, smash burger €8.50, build-your-own crepe from €2.60. Kosti Palama 17A.'),
  K('k-0600', cut({ cup: 'kamatero-front', ground: 'gold', word: '06:00', h: 720, bottom: 1150 }),
    'Καματερό, Κωστή Παλαμά 17Α. Ανοιχτά κάθε μέρα 06:00 – 22:00.', 'Kamatero, Kosti Palama 17A. Open every day 06:00 – 22:00.'),
  K('k-crema', bare('crema-double'),
    'Espresso 2€ με το Blessed Espresso Blend. Κωστή Παλαμά 17Α, από τις 06:00.', 'Espresso €2 with the Blessed Espresso Blend. Kosti Palama 17A, from 6am.'),
  K('k-hello', series({ ground: 'cream', tag: 'Καματερό', say: 'Κωστή<br>Παλαμά<br><em>17Α.</em>', sub: 'Κάθε μέρα 06:00 – 22:00.' }),
    'Το Blessed και στο Καματερό: Κωστή Παλαμά 17Α, κάθε μέρα 06:00 – 22:00.', 'Blessed in Kamatero too: Kosti Palama 17A, every day 06:00 – 22:00.'),
  K('k-cup-crop', crop('cup-counter', 1.9, '52% 44%'),
    'Γεύση απ\' τον παράδεισο, σε κάθε ποτήρι. Καματερό, από τις 06:00.', 'A taste of heaven in every cup. Kamatero, from 6am.'),
  K('k-coffee-tape', cut({ id: 'cup-black', ground: 'gold', h: 820, bottom: 1150, rot: 3, tape: 'ESPRESSO 2€ · FREDDO ESPRESSO 2.30€ · CAPPUCCINO 2.60€ · FREDDO CAPPUCCINO 2.60€', tapeTop: 560, tapeRot: -7 }),
    'Espresso 2€, freddo espresso 2.30€, cappuccino 2.60€, freddo cappuccino 2.60€. Καματερό, κάθε μέρα από τις 06:00.',
    'Espresso €2, freddo espresso €2.30, cappuccino €2.60, freddo cappuccino €2.60. Kamatero, every day from 6am.'),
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
function check(list, name, slides = []) {
  const bad = [];
  list.forEach((p, i) => { if (p.reel && list.slice(Math.max(0, i - 2), i).some((q) => q.reel)) bad.push(`${name} #${i + 1} ${p.id}: reels closer than 3`); });
  if (new Set([...list, ...slides].map((p) => p.id)).size !== list.length + slides.length) bad.push(`${name}: duplicate ids`);
  const uses = {};
  [...list, ...slides].forEach((p) => p.photos.forEach((ph) => (uses[ph] = (uses[ph] || 0) + 1)));
  for (const [ph, n] of Object.entries(uses)) if (n > 2) bad.push(`${name}: ${ph} used ${n} times`);
  return { bad, uses };
}
const c1 = check(POSTS, 'feed', SLIDES), c2 = check(KAMATERO, 'kamatero');
for (const b of [...c1.bad, ...c2.bad]) console.error('PLAN', b);
// grinder-pour: old supplier's bag; espresso-logo-cup-wide: blur seams; beans-hopper: scratched (scan, 2026-12-10).
const BANNED = ['dolce-bags', 'dolce-hand', 'grinder-pour', 'staff-smile', 'staff-apron', 'espresso-logo-cup-wide', 'beans-hopper'];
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
