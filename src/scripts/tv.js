// Drives an in-shop screen (src/pages/tv/[shop].astro). Nothing here is needed for the menu to be
// readable — a board is already on screen before this runs — it only cycles, clocks and refreshes.
//
// Query parameters, for setting the screen up on site:
//   ?safe=5    percent of the board kept clear of the edges, for a TV that overscans
//   ?board=3   freeze on one board instead of cycling
//   ?s=20      seconds per board, overriding the per-board dwell
import { musicPlaying } from './tv-music.js';

const q = new URLSearchParams(location.search);
const stage = document.querySelector('.stage');
const boards = [...document.querySelectorAll('[data-board]')];
const prog = document.querySelector('[data-prog]');
const clock = document.querySelector('[data-clock]');

if (q.has('safe')) stage?.style.setProperty('--safe', q.get('safe'));

// The shop's clock, in Athens time whatever the player's timezone is set to.
const tick = () => { if (clock) clock.textContent = new Date().toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Athens' }); };
tick();
setInterval(tick, 15000);

// A deploy changed the menu: picked up on the next board change, so it never cuts mid-board.
const build = document.querySelector('meta[name=build]')?.content;
let stale = false;
setInterval(async () => {
  try {
    const html = await (await fetch(location.href, { cache: 'no-store' })).text();
    const m = html.match(/name="build"\s+content="([^"]+)"/);
    if (build && m && m[1] !== build) stale = true;
  } catch { /* the wifi is down: keep showing the menu we already have */ }
}, 5 * 60 * 1000);

// Hide the pointer on a screen nobody touches, but give it back as soon as the mouse moves.
let idle;
const wake = () => {
  document.body.removeAttribute('data-idle');
  clearTimeout(idle);
  idle = setTimeout(() => document.body.setAttribute('data-idle', ''), 4000);
};
addEventListener('mousemove', wake, { passive: true });
wake();

// Every board is written around --t: 1. Give each one the biggest type it can take without spilling
// off the screen, so a short board is not a sea of black and a long one still fits. Columns overflow
// sideways and a full-width heading downwards, so both are measured. A hidden board still has
// layout, so they can all be sized before anyone sees them.
function fit(board) {
  const cols = board.querySelector('.cols');
  if (!cols) return;
  const set = (v) => board.style.setProperty('--t', v.toFixed(3));
  const spills = () => cols.scrollWidth > cols.clientWidth + 1 || cols.scrollHeight > cols.clientHeight + 1;
  // Lines of item name on the board. Type big enough to wrap "Μπιφτέκι μοσχαρίσιο 100%" over three
  // lines is not bigger in any way that helps, so a rise in this counts as not fitting either.
  const lines = () => [...cols.querySelectorAll('.t')].reduce((n, el) => {
    const h = el.getBoundingClientRect().height;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || h;
    return n + Math.max(1, Math.round(h / lh));
  }, 0);
  set(1);
  const base = lines();
  const over = () => spills() || lines() > base;
  let lo = 0.75;
  let hi = 1.45;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    set(mid);
    if (over()) hi = mid;
    else lo = mid;
  }
  set(lo);
  // The search above trusts the floor to fit. If even that spills, keep stepping down.
  for (let i = 0; i < 8 && over(); i++) set((lo -= 0.05));
}

const frozen = Number(q.get('board')) > 0;
// `at` tracks the board currently on screen, which starts as the first one the page rendered.
let at = 0;
let timer = 0;
let paused = frozen;

function run() {
  clearTimeout(timer);
  if (!prog) return;
  const ms = (Number(q.get('s')) || Number(boards[at].dataset.dwell) || 14) * 1000;
  prog.style.transition = 'none';
  prog.style.width = '0%';
  void prog.offsetWidth; // start the bar from empty rather than from where it was
  if (paused) return;
  prog.style.transition = `width ${ms}ms linear`;
  prog.style.width = '100%';
  // A new deploy is picked up between boards, but never while it would cut the music off.
  timer = setTimeout(() => (stale && !musicPlaying() ? reload() : show(at + 1)), ms);
}

// A deploy reload carries on from the next board instead of starting over at the first, so two
// screens in one shop that were started apart stay apart after every deploy.
const RESUME = 'bc_tv_resume';
function reload() {
  try { sessionStorage.setItem(RESUME, String(at + 1)); } catch { /* private mode */ }
  location.reload();
}
let resume = NaN;
try { resume = Number(sessionStorage.getItem(RESUME) ?? NaN); sessionStorage.removeItem(RESUME); } catch { /* private mode */ }

function show(n) {
  boards[at].classList.remove('is-on');
  boards[at].setAttribute('aria-hidden', 'true');
  at = (n + boards.length) % boards.length;
  boards[at].classList.add('is-on');
  boards[at].removeAttribute('aria-hidden');
  run();
}

if (boards.length) {
  // After the fonts land, so the measurements are of the type people will actually read.
  (document.fonts?.ready ?? Promise.resolve()).then(() => boards.forEach(fit));
  show(Number.isInteger(resume) && !frozen ? resume : Math.min(Math.max(Number(q.get('board')) || 1, 1), boards.length) - 1);
  // Arrows step, space holds, F goes fullscreen: enough to check the screen with a keyboard on site.
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowright') show(at + 1);
    else if (k === 'arrowleft') show(at - 1);
    else if (k === 'f') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
    else if (e.key === ' ') {
      e.preventDefault();
      paused = !paused;
      if (paused) {
        clearTimeout(timer);
        const w = prog ? getComputedStyle(prog).width : '0px';
        if (prog) { prog.style.transition = 'none'; prog.style.width = w; }
      } else run();
    }
  });
}
