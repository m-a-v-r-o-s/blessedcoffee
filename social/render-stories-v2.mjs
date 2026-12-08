// Blessed Coffee stories for library v2 (1080x1920): the feed's treatments (cutout, polaroid, crop, split) at 9:16.
//   node social/render-stories-v2.mjs            all, into social/library-v2-stories/
//   node social/render-stories-v2.mjs id id      only these
//
// A copy, not a change: render-stories.mjs and library-stories/ keep publishing. Rules carried over: logo centred
// at the top, a line only when it does a job (hours, phone, address, delivery, price, a question), no food in the
// evening (the pies sell out by noon), a day's two stories never share a look and no look repeats within two slots.
// No "tag us" lines: those belong on posts and reels, not stories (owner, 2026-12-08).

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = `${ROOT}/social/library-v2-stories`;
const TMP = `${ROOT}/social/.render-stories-v2-tmp`;
const CHROME = process.env.CHROME_PATH || '/home/akos/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const W = 1080, H = 1920, SCALE = 2;
const INK = '#FAF6F0', GOLD = '#C9972A';
const ADDR = { patisia: 'ΡΟΔΟΥ 68 · ΚΑΤΩ ΠΑΤΗΣΙΑ', kamatero: 'ΚΩΣΤΗ ΠΑΛΑΜΑ 17Α · ΚΑΜΑΤΕΡΟ' };
const G = {
  cream: { bg: '#F3EDE4', i: '#0A0A0A', m: '#6B5A4C', e: '#8A6414', line: '#D9CFC2', dark: false },
  gold: { bg: GOLD, i: '#0A0A0A', m: 'rgba(10,10,10,.66)', e: '#0A0A0A', line: 'rgba(10,10,10,.28)', dark: false },
  black: { bg: '#0A0A0A', i: INK, m: '#B8A596', e: GOLD, line: '#2A2422', dark: true },
};

const uri = (p) => `data:image/${p.endsWith('.png') ? 'png' : p.endsWith('.webp') ? 'webp' : 'jpeg'};base64,${readFileSync(p).toString('base64')}`;
const logo = uri(`${ROOT}/public/blessed-logo.webp`);
const asset = (f) => uri(`${ROOT}/public/${f}`);
const shoot = (id) => uri(`${ROOT}/social/photos/shoot/${id}.jpg`);
const cutout = (id) => uri(`${ROOT}/social/photos/cutouts/${id}.png`);
const cup3d = (name) => { const t = `${ROOT}/social/cup/shots/${name}-trim.png`; if (!existsSync(t)) throw new Error(`run render-v2.mjs first (${t})`); return uri(t); };
const AR = JSON.parse(execFileSync('python3', ['-c', `
import glob, json, os
from PIL import Image, ImageOps
print(json.dumps({os.path.basename(f)[:-4]: (lambda s: s[0] / s[1])(ImageOps.exif_transpose(Image.open(f)).size) for f in glob.glob('${ROOT}/social/photos/shoot/*.jpg')}))`]).toString());

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Barlow+Semi+Condensed:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: 'Barlow Semi Condensed', sans-serif; -webkit-font-smoothing: antialiased; }
  .card { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--bg); color: var(--i); }
  .card > * { position: absolute; }
  .mark { top: 190px; left: 50%; width: 130px; margin-left: -65px; z-index: 5; }
  .dark .mark { filter: invert(1); opacity: .94; }
  .foot { left: 84px; right: 84px; bottom: 230px; z-index: 5; display: flex; justify-content: space-between; padding-top: 22px;
    border-top: 1px solid var(--line); font-size: 24px; font-weight: 500; letter-spacing: .2em; color: var(--m); }
  .photo .foot { color: #D8CFC6; border-top-color: rgba(255,255,255,.2); }
  .fill { inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .shade { inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(8,8,8,.5) 0%, rgba(8,8,8,0) 18%, rgba(8,8,8,0) 50%, rgba(6,6,6,.78) 72%, rgba(6,6,6,.94) 100%); }
  .shade.bare { background: linear-gradient(180deg, rgba(8,8,8,.45) 0%, rgba(8,8,8,0) 16%, rgba(8,8,8,0) 80%, rgba(6,6,6,.75) 100%); }
  .blurfill { inset: 0; width: 100%; height: 100%; object-fit: cover; filter: blur(34px) brightness(.42); transform: scale(1.15); }
  .wide { left: 54px; right: 54px; overflow: hidden; border-radius: 6px; box-shadow: 0 30px 60px rgba(0,0,0,.45); z-index: 1; }
  .wide img { display: block; width: 100%; }
  .txt { left: 84px; right: 84px; bottom: 340px; z-index: 4; text-align: center; }
  .kicker { font-size: 30px; font-weight: 600; letter-spacing: .34em; text-transform: uppercase; color: var(--e); }
  h1 { font-family: 'Playfair Display', serif; font-weight: 600; font-size: 118px; line-height: 1.02; letter-spacing: -.015em; margin-top: 22px; }
  h1 em { font-style: italic; color: var(--e); }
  .lede { font-size: 40px; font-weight: 300; line-height: 1.4; color: var(--m); margin-top: 22px; }
  .photo .lede { color: #DCD3C9; }
  .word { left: 0; right: 0; text-align: center; font-family: 'Playfair Display', serif; font-weight: 600; letter-spacing: -.03em; line-height: .8; color: var(--i); z-index: 1; }
  .cut { left: 50%; z-index: 2; transform: translateX(-50%); filter: drop-shadow(0 34px 34px rgba(0,0,0,.3)) drop-shadow(0 6px 8px rgba(0,0,0,.18)); }
  .tape { left: -160px; right: -160px; z-index: 3; padding: 24px 0; white-space: nowrap; overflow: hidden; background: var(--i); color: var(--bg);
    font-size: 36px; font-weight: 700; letter-spacing: .26em; box-shadow: 0 10px 24px rgba(0,0,0,.22); }
  .pol { z-index: 2; background: #FBF8F3; padding: 28px 28px 0; box-shadow: 0 30px 50px rgba(0,0,0,.28), 0 2px 6px rgba(0,0,0,.2); }
  .pol .ph { overflow: hidden; } .pol .ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pol .cap { height: 120px; display: flex; align-items: center; justify-content: center; font-family: 'Playfair Display', serif; font-style: italic; font-size: 44px; color: #2B1D14; }
  .rows { display: flex; flex-direction: column; gap: 12px; margin-top: 30px; text-align: left; }
  .row { display: flex; align-items: baseline; gap: 20px; font-size: 38px; font-weight: 500; }
  .row .dots { flex: 1; border-bottom: 2px dotted var(--line); transform: translateY(-9px); }
  .row .v { font-family: 'Playfair Display', serif; font-size: 42px; color: var(--e); }
  .partners { display: flex; gap: 26px; justify-content: center; margin-top: 34px; }
  .partners span { width: 150px; height: 150px; border-radius: 30px; background: ${INK}; display: flex; align-items: center; justify-content: center; padding: 20px; }
  .partners img { max-width: 100%; max-height: 100%; object-fit: contain; }
`;
const vars = (g) => Object.entries({ bg: g.bg, i: g.i, m: g.m, e: g.e, line: g.line }).map(([k, v]) => `--${k}:${v}`).join(';');
const frame = (inner, g, shop, cls = '') => `<div class="card ${g.dark ? 'dark' : ''} ${cls}" lang="el" style="${vars(g)}">${inner}
  <img class="mark" src="${logo}"><div class="foot"><span>${ADDR[shop]}</span><span>BLESSED.CAFE</span></div></div>`;
const rows = (items) => `<div class="rows">${items.map(([k, v]) => `<div class="row"><span>${k}</span><span class="dots"></span><span class="v">${v}</span></div>`).join('')}</div>`;
const txt = ({ kicker = '', h = '', lede = '', extra = '' }) => (h || kicker || extra ? `<div class="txt">${kicker ? `<div class="kicker">${kicker}</div>` : ''}${h ? `<h1>${h}</h1>` : ''}${lede ? `<div class="lede">${lede}</div>` : ''}${extra}</div>` : '');
const COFFEE = [['Espresso', '1.80€'], ['Freddo espresso', '2.30€'], ['Cappuccino', '2.60€'], ['Freddo cappuccino', '2.60€']];

// A shot, full screen (portrait) or whole on a blurred copy of itself (landscape signage). zoom: a crop of it.
const photo = (id, { pos = '50% 50%', zoom = 1, keep = 1, ...t } = {}) => (shop) => {
  const ar = AR[id] / keep, bare = !t.h && !t.extra;
  if (ar > 0.8) {
    const h = Math.round((W - 108) / ar);
    return frame(`<img class="blurfill" src="${shoot(id)}"><div class="wide" style="top:${t.h ? 430 : Math.round((H - h) / 2)}px;height:${h}px"><img src="${shoot(id)}"></div>
      <div class="shade ${bare ? 'bare' : ''}"></div>${txt(t)}`, G.black, shop, 'photo');
  }
  return frame(`<img class="fill" src="${shoot(id)}" style="object-position:${pos};${zoom !== 1 ? `transform:scale(${zoom});transform-origin:${pos}` : ''}">
    <div class="shade ${bare ? 'bare' : ''}"></div>${txt(t)}`, G.black, shop, 'photo');
};
const cut = ({ id, cup, ground = 'cream', word, wordSize = 320, wordTop = 420, h = 1000, bottom = 1560, tape, tapeTop = 1380 }) => (shop) =>
  frame(`${word ? `<div class="word" style="top:${wordTop}px;font-size:${wordSize}px">${word}</div>` : ''}
    <img class="cut" src="${cup ? cup3d(cup) : cutout(id)}" style="height:${h}px;top:${bottom - h}px">
    ${tape ? `<div class="tape" style="top:${tapeTop}px;transform:rotate(-6deg)">${Array(6).fill(tape).join(' · ')}</div>` : ''}`, G[ground], shop);
const pol = (ground, prints) => (shop) => frame(prints.map((p) => {
  const id = p.id, wide = AR[id] > 1, w = p.w || (wide ? 860 : 700), h = p.h || (wide ? Math.round(w / AR[id]) : 860);
  return `<div class="pol" style="left:${p.x ?? (W - w - 56) / 2}px;top:${p.y ?? 520}px;width:${w + 56}px;transform:rotate(${p.rot ?? -3}deg)">
    <div class="ph" style="height:${h}px"><img src="${shoot(id)}" style="object-position:${p.pos || '50% 50%'};${p.zoom ? `transform:scale(${p.zoom});transform-origin:${p.pos || '50% 50%'}` : ''}"></div>
    <div class="cap">${p.cap || ''}</div></div>`;
}).join(''), G[ground], shop);
const card = (ground, t) => (shop) => frame(`<div class="txt" style="top:520px;bottom:auto">${t.kicker ? `<div class="kicker">${t.kicker}</div>` : ''}<h1 style="font-size:${t.size || 140}px">${t.h}</h1>
  ${t.lede ? `<div class="lede">${t.lede}</div>` : ''}${t.extra || ''}</div>`, G[ground], shop);

// [id, look, html]. Looks: cut, polaroid, coffee, food, shop, staff, card, cup.
const S = (id, look, html, shop = 'patisia') => ({ id, look, html, shop });
const MORNING = [
  S('s-open', 'cut', cut({ id: 'cup-counter', ground: 'gold', word: '06:00', h: 820, wordTop: 420 })),
  S('s-pies', 'food', photo('vitrine-pies', {})),
  S('s-espresso-q', 'coffee', photo('crema-double', { kicker: 'Espresso · 1.80€', h: 'Σκέτος<br><em>ή γλυκός;</em>' })),
  S('s-shop-pol', 'polaroid', pol('cream', [{ id: 'storefront-leaves', cap: 'Ρόδου 68 · Κάτω Πατήσια', y: 640 }])),
  S('s-breakfast', 'card', card('gold', { kicker: '06:00', h: 'Πρωινό;', size: 150, extra: rows([['Μπουγάτσα κρέμα', '2.80€'], ...COFFEE]) })),
  S('s-sesame', 'food', photo('pastry-sesame', { zoom: 1.4, pos: '50% 55%' })),
  S('s-street', 'cup', photo('cup-street-left', { kicker: 'Take away', h: 'Ένας<br><em>για τον δρόμο;</em>', lede: 'Από τις 06:00' })),
  S('s-peinirli', 'cut', (shop) => cut({ id: 'vitrine-peinirli', ground: 'cream', h: 560, bottom: 1340, tape: 'ΠΕΪΝΙΡΛΙ 2.80€', tapeTop: 1420 })(shop)
    .replace('<img class="cut"', '<div class="txt" style="top:430px;bottom:auto"><div class="kicker">Η βιτρίνα</div><h1>Πεϊνιρλί,<br><em>ζεστό.</em></h1></div><img class="cut"')),
  S('s-milk', 'coffee', photo('milk-steam', {})),
  S('s-vitrine-pol', 'polaroid', pol('gold', [{ id: 'vitrine-window', w: 560, h: 700, x: 90, y: 430, rot: -6 }, { id: 'vitrine-window', w: 560, h: 700, x: 400, y: 760, rot: 4, zoom: 2, pos: '50% 62%', cap: 'από τις 06:00' }])),
  S('s-staff', 'staff', photo('staff-machine', { kicker: 'Πίσω από τον πάγκο', h: 'Ο καφές σου<br><em>σε περιμένει.</em>', lede: 'Από τις 06:00' })),
  S('s-pie-cut', 'cut', cut({ id: 'pie-plate', ground: 'gold', h: 640, bottom: 1300, tape: 'ΑΠΟ ΤΙΣ 06:00', tapeTop: 1400 })),
  S('s-snack', 'food', photo('snack-cup', { kicker: 'Sandwiches', h: 'Για το<br><em>μεσημέρι.</em>', lede: 'Από 2.60€' })),
  S('s-hours', 'card', card('black', { kicker: 'Ωράριο', h: '06:00 –<br>22:00.', lede: 'Κάθε μέρα, και Κυριακή.' })),
  S('s-beans', 'coffee', photo('beans-macro', { zoom: 1.3, kicker: 'Καλημέρα', h: 'Έναν<br><em>καφέ;</em>' })),
  S('s-bread-pol', 'polaroid', pol('cream', [{ id: 'bread-sesame', w: 560, h: 700, x: 90, y: 430, rot: -5 }, { id: 'pie-macro', w: 560, h: 700, x: 400, y: 760, rot: 5, cap: 'η βιτρίνα' }])),
];
const EVENING = [
  S('s-late', 'card', card('cream', { kicker: 'Απόψε', h: 'Ως τις<br><em>22:00.</em>', lede: 'Κάθε μέρα.' })),
  S('s-cappuccino', 'cut', cut({ id: 'cappuccino-foam', ground: 'cream', word: '2.60€', h: 820, wordTop: 420 })),
  S('s-inside', 'shop', photo('interior', { kicker: 'Μέσα', h: 'Κάτσε<br><em>λίγο.</em>', lede: '06:00 – 22:00' })),
  S('s-drop', 'coffee', photo('last-drop', { kicker: 'Espresso', h: 'Δεύτερος<br><em>καφές;</em>', lede: 'Ως τις 22:00' })),
  S('s-crema-pol', 'polaroid', pol('gold', [{ id: 'crema-double', cap: 'Espresso · 1.80€' }])),
  S('s-delivery', 'card', card('black', { kicker: 'Delivery', h: 'Μένεις<br><em>μέσα;</em>', size: 130,
    extra: `<div class="partners"><span><img src="${asset('efood-logo.webp')}"></span><span><img src="${asset('wolt-logo.webp')}"></span><span><img src="${asset('box-logo.png')}"></span></div>` })),
  S('s-faith', 'shop', photo('shutter-faith', {})),
  S('s-phone', 'staff', photo('staff-cup', { pos: '50% 30%', kicker: 'Τηλέφωνο', h: '<em>211 218 1815</em>', lede: 'Ρόδου 68, Κάτω Πατήσια' })),
  S('s-cup-cut', 'cut', cut({ id: 'cup-black', ground: 'gold', word: 'Ρόδου 68', wordSize: 200, wordTop: 440, h: 820 })),
  S('s-foam', 'coffee', photo('foam-macro', { kicker: 'Cappuccino', h: 'Ζεστό<br><em>ή freddo;</em>', extra: `<div style="color:#FAF6F0">${rows(COFFEE)}</div>` })),
  S('s-pair-pol', 'polaroid', pol('cream', [{ id: 'cup-pair', cap: 'για δυο' }])),
  S('s-corner', 'shop', photo('corner-wide', {})),
  S('s-blend', 'cut', cut({ cup: 'blend-front', ground: 'cream', word: '100%<br>Arabica', wordSize: 170, wordTop: 400, h: 800 })),
  S('s-cup-pol', 'polaroid', pol('gold', [{ id: 'cup-counter-2', cap: 'Ρόδου 68' }])),
  S('s-espresso', 'card', card('black', { kicker: 'Στο μενού', h: 'Espresso<br><em>1.80€.</em>', extra: rows(COFFEE.slice(1)) })),
  S('s-team', 'staff', photo('staff-profile', {})),
];
// Kamatero's own account: coffee only, no Patisia shop or staff, the cup turned to the side with its address.
const KAMATERO = [
  S('ks-open', 'cut', cut({ cup: 'kamatero-front', ground: 'gold', word: '06:00', h: 820, wordTop: 420 }), 'kamatero'),
  S('ks-crema', 'coffee', photo('crema-double', { kicker: 'Espresso · 1.80€', h: 'Σκέτος<br><em>ή γλυκός;</em>' }), 'kamatero'),
  S('ks-address', 'card', card('cream', { kicker: 'Καματερό', h: 'Κωστή Παλαμά<br><em>17Α.</em>', size: 120, lede: 'Κάθε μέρα 06:00 – 22:00' }), 'kamatero'),
  S('ks-phone', 'card', card('black', { kicker: 'Τηλέφωνο', h: '<em>210 238 8812</em>', size: 110, lede: 'Κωστή Παλαμά 17Α, Καματερό' }), 'kamatero'),
  S('ks-coffee', 'cut', cut({ id: 'cup-black', ground: 'cream', h: 900, tape: 'ESPRESSO 1.80€ · FREDDO ESPRESSO 2.30€ · CAPPUCCINO 2.60€ · FREDDO CAPPUCCINO 2.60€' }), 'kamatero'),
  S('ks-beans', 'coffee', photo('beans-macro', { zoom: 1.3, kicker: 'Καλημέρα', h: 'Έναν<br><em>καφέ;</em>' }), 'kamatero'),
];
// ─── CHECKS ──────────────────────────────────────────────────────────────────
const bad = [];
if (MORNING.length !== EVENING.length) bad.push('morning and evening lists differ in length');
if (EVENING.some((s) => s.look === 'food')) bad.push('food in the evening');
const slots = MORNING.flatMap((m, i) => [m, EVENING[i]]);
slots.forEach((s, i) => slots.slice(Math.max(0, i - 2), i).forEach((p) => p.look === s.look && bad.push(`${s.id} repeats look ${s.look} after ${p.id}`)));
const wrap = [...slots.slice(-2), ...slots.slice(0, 2)]; // the rotation loops
wrap.forEach((s, i) => wrap.slice(Math.max(0, i - 2), i).forEach((p) => p.look === s.look && bad.push(`loop: ${s.id} after ${p.id}`)));
for (const b of bad) console.error('PLAN', b);
const all = [...MORNING, ...EVENING, ...KAMATERO];
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/plan.json`, JSON.stringify({ morning: MORNING.map((s) => s.id), evening: EVENING.map((s) => s.id), kamatero: KAMATERO.map((s) => s.id),
  looks: Object.fromEntries(all.map((s) => [s.id, s.look])) }, null, 1));
if (process.argv.includes('--check')) process.exit(bad.length ? 1 : 0);

// ─── RENDER ──────────────────────────────────────────────────────────────────
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = all.filter((s) => !only.length || only.includes(s.id));
mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
for (const s of list) {
  await page.setContent(`<meta charset="utf-8"><style>${CSS}</style>${s.html(s.shop)}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${TMP}/${s.id}.png` });
  console.log('rendered', s.id);
}
await browser.close();
execFileSync('python3', ['-c', `
import sys, glob, os
from PIL import Image
for src in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(src).convert('RGB').resize((${W}, ${H}), Image.LANCZOS).save(os.path.join(sys.argv[2], os.path.basename(src)[:-4] + '.jpg'), 'JPEG', quality=90, optimize=True)
`, TMP, OUT], { stdio: 'inherit' });
rmSync(TMP, { recursive: true, force: true });
console.log(`\n${list.length} stor(ies) in social/library-v2-stories/`);
