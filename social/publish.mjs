// Posts Blessed Coffee content to Instagram, run by .github/workflows/social-publish.yml.
//   node social/publish.mjs feed    daily: a greeting on its date, else the rotation on Thursdays
//   node social/publish.mjs story   twice a day (morning|evening run); one story a day goes out, in the
//                                   day's slot, so the time changes from day to day (owners, 2026-12-10)
// Node's native fetch, no SDK. Instagram API with Instagram Login (no Facebook Page).
//
// What goes out is decided by pick() from three files in social/publish/:
//   queue.json     feed rotation. An id is a library/<id>.jpg image, a library-reels/<id>.mp4 reel,
//                  or a carousel when library/<id>-1, <id>-2 ... exist (each slide a .jpg, or an .mp4 video,
//                  which wins when both exist).
//   schedule.json  greetings (fixed "MM-DD", or "easter" / "easter±N" for Orthodox Easter),
//                  seasons (months, extra feed posts and stories), and the story rotation: one list,
//                  one story a day. slots pins a story to "morning" or "evening" (food is morning only:
//                  it sells out by noon); any other story goes out in the slot SLOT_PATTERN gives the day.
//                  A season adds its stories to the list. overrides maps
//                  "YYYY-MM-DD" to a one-off story id (a closure notice). next jumps the line:
//                  next.feed goes out on the next feed day (before seasonal posts and the rotation), next.story
//                  in the next story slot, each once. A reel in next.story is posted as a Reel in place of that
//                  slot's story, and no story goes out (standing rule for every new reel, owners 2026-12-03).
//   state.json     feed cursor plus what already went out, written back by the workflow.
// One post a week: a week with a greeting in it (Mon-Sun) skips its Thursday post, the greeting is that week's post.
// A season runs in its months, or from/to ("MM-DD", may wrap the year). Its stories join the rotation, or with
// every: N take every Nth day's slot (the Christmas run). Its feed posts replace a rotation post, 14 days apart.
// Library v2 (2026-12-08, "one photo, many posts") lives in library-v2, library-v2-reels and
// library-v2-stories; a path is looked up there first, then in the original folders.
//
// Required env: IG_ACCESS_TOKEN, IG_USER_ID, GITHUB_REPOSITORY (set in Actions).
// Optional: DRY_RUN=1 prints what would be posted and posts nothing;
//           PUBLISH_DATE=YYYY-MM-DD pretends today is that day (Athens time otherwise).
// Media is served from the public repo (images via raw.githubusercontent.com, videos via jsDelivr);
// Meta fetches it itself.
// Stories via the API need a Business account (a Creator account gets an error).

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = `${ROOT}/social/publish`;
// Bump periodically, Meta deprecates Graph API versions on a schedule.
const GRAPH = 'https://graph.instagram.com/v26.0';
const FEED_DAYS = [4]; // Thursday: one feed post a week (owners, 2026-12-10)
const SEASONAL_GAP_DAYS = 14; // seasonal feed posts replace a rotation slot at most this often
// The story rotation goes by the date, not a stored cursor, so a skipped or doubled run can't shift it.
const STORY_EPOCH = '2026-12-11';
// Day k since the epoch posts in SLOT_PATTERN[k % 5] unless the story is pinned in schedule.slots.
const SLOT_PATTERN = ['morning', 'evening', 'morning', 'morning', 'evening'];

// Orthodox Easter (Julian computus + 13 days, valid 1900-2099) as a UTC date.
export function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return new Date(Date.UTC(y, m - 1, day + 13));
}

const iso = (d) => d.toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function greetingDate(spec, year) {
  const m = spec.match(/^easter([+-]\d+)?$/);
  if (!m) return `${year}-${spec}`;
  const d = orthodoxEaster(year);
  d.setUTCDate(d.getUTCDate() + Number(m[1] || 0));
  return iso(d);
}

// Athens hours a story slot may post in: crons and triggers land 07:30-08:30 and 17:30-18:30.
export const slotOpen = (slot, hour) => (slot === 'morning' ? hour >= 6 && hour < 13 : hour >= 15 && hour < 23);

// Pure decision: what to post for this mode on this date. Returns { id, next } or null (nothing today).
// anySlot: a hand-picked slot on a manual run posts the day's story whatever its slot; a manual feed run
// posts on any day (no Thursday or greeting-week check), for a one-off like a reel that must go out today.
export function pick(mode, today, { queue, schedule, state }, slot = 'morning', anySlot = false) {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const md = today.slice(5);
  const inRange = (s) => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to);
  const seasons = Object.entries(schedule.seasons).filter(([, s]) => s.months?.includes(month) || (s.from && inRange(s)));
  // Winter runs Dec-Feb, so Jan/Feb belong to the season that started the previous year.
  const seasonKey = (name) => `${name}-${month <= 2 ? year - 1 : year}`;
  const next = structuredClone(state);

  // One post per slot per day, so a late GitHub cron and an external trigger can both fire safely.
  const key = mode === 'story' ? 'story' : 'feed';
  if (state.posted?.[key] === today) return null;
  const done = (r) => r ? { ...r, next: { ...r.next, posted: { ...state.posted, [key]: today } } } : null;
  return done(choose());

  // The first id of schedule.next[mode] not posted yet; sent records when each went out.
  function upNext(m) {
    const id = schedule.next?.[m]?.find((i) => !state.sent?.[i]);
    return id && { id, next: { ...next, sent: { ...state.sent, [id]: today } } };
  }

  function choose() {
  if (mode === 'story') {
    const d = days(STORY_EPOCH, today);
    const pool = [...schedule.stories, ...seasons.filter(([, s]) => !s.every).flatMap(([, s]) => s.stories)];
    const run = seasons.find(([, s]) => s.every && s.stories.length && d % s.every === 0)?.[1];
    const at = (list, k) => list[((k % list.length) + list.length) % list.length];
    const r = (schedule.overrides?.[today] && { id: schedule.overrides[today], next }) || upNext('story')
      || { id: run ? at(run.stories, Math.floor(d / run.every)) : at(pool, d), next };
    // Not this run's slot: the other run posts it (nothing is marked as sent or posted here).
    const daySlot = schedule.slots?.[r.id] ?? SLOT_PATTERN[((d % 5) + 5) % 5];
    return daySlot === slot || anySlot ? r : undefined;
  }

  const cursor = state.cursor ?? 0;
  const take = (id) => ({ id, next: { ...next, cursor: (cursor + 1) % queue.length } });

  const greeting = schedule.greetings.find((g) => greetingDate(g.date, year) === today);
  if (greeting && state.greetings?.[greeting.id] !== year) {
    next.greetings = { ...state.greetings, [greeting.id]: year };
    return { id: greeting.id, next };
  }
  if (!FEED_DAYS.includes(weekday) && !anySlot) return null;
  // The greeting is the week's post: no Thursday post in a week (Mon-Sun) that has one.
  const monday = Date.parse(today) - ((weekday + 6) % 7) * 864e5;
  const greetingWeek = schedule.greetings.some((g) => [year - 1, year, year + 1].some((y) => {
    const t = Date.parse(greetingDate(g.date, y)); return t >= monday && t < monday + 7 * 864e5; }));
  if (greetingWeek && !anySlot) return null;
  const first = upNext('feed');
  if (first) return first;

  const gapOk = !state.lastSeasonal || days(state.lastSeasonal, today) >= SEASONAL_GAP_DAYS;
  for (const [name, s] of seasons) {
    const id = (s.feed ?? []).find((f) => state.seasonal?.[f] !== seasonKey(name));
    if (id && gapOk) {
      next.seasonal = { ...state.seasonal, [id]: seasonKey(name) };
      next.lastSeasonal = today;
      return { id, next }; // in place of this week's rotation post, which goes out next week
    }
  }

  return take(queue[cursor % queue.length]);
  }
}

// ─── Instagram ───────────────────────────────────────────────────────────────
async function main() {
  const mode = process.argv[2];
  if (!['feed', 'story'].includes(mode)) throw new Error('Usage: node social/publish.mjs feed|story');
  const { IG_ACCESS_TOKEN, IG_USER_ID, GITHUB_REPOSITORY, DRY_RUN, PUBLISH_DATE } = process.env;
  for (const [name, val] of Object.entries({ IG_ACCESS_TOKEN, IG_USER_ID, GITHUB_REPOSITORY })) {
    if (!val && !DRY_RUN) throw new Error(`Missing required env var: ${name}`);
  }

  const read = (f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8'));
  const state = read('state.json');
  const today = PUBLISH_DATE || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', hourCycle: 'h23' }));
  // The workflow sets SLOT; a manual run goes by the Athens clock.
  const slot = process.env.SLOT || (hour < 14 ? 'morning' : 'evening');
  // A slot picked by hand on a manual run always posts; otherwise a run outside its slot's hours
  // (a GitHub cron delayed past midnight) would spend the next day's slot.
  const dispatched = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  const manual = dispatched && (mode === 'feed' || process.env.SLOT);
  if (mode === 'story' && !manual && !PUBLISH_DATE && !slotOpen(slot, hour))
    return console.log(`${today} ${slot}: ${hour}:00 Athens is outside the slot's hours, skipping.`);
  const choice = pick(mode, today, { queue: read('queue.json'), schedule: read('schedule.json'), state }, slot, Boolean(manual));
  if (!choice) return console.log(`${today}${mode === 'story' ? ` ${slot}` : ''}: nothing to post (no feed day, or already posted).`);

  const { id } = choice;
  const at = (p) => { const v2 = p.replace(/^library/, 'library-v2'); return existsSync(`${ROOT}/social/${v2}`) ? v2 : p; };
  const has = (p) => existsSync(`${ROOT}/social/${at(p)}`);
  const url = (path) => `https://raw.githubusercontent.com/${GITHUB_REPOSITORY}/main/social/${at(path)}`;
  // raw.githubusercontent serves mp4 as application/octet-stream; jsDelivr mirrors the repo with
  // video/mp4. Pinned to the commit so a stale CDN copy can never be what gets posted.
  const videoUrl = (path) => `https://cdn.jsdelivr.net/gh/${GITHUB_REPOSITORY}@${process.env.GITHUB_SHA || 'main'}/social/${at(path)}`;
  const caption = (path) => readFileSync(`${ROOT}/social/${at(path)}`, 'utf8').trim();
  const slides = [];
  for (let n = 1; ; n++) {
    const [mp4, jpg] = ['mp4', 'jpg'].map((x) => `library/${id}-${n}.${x}`);
    if (has(mp4)) slides.push(mp4);
    else if (has(jpg)) slides.push(jpg);
    else break;
  }
  const isReel = has(`library-reels/${id}.mp4`);
  const reelParams = () => ({ media_type: 'REELS', video_url: videoUrl(`library-reels/${id}.mp4`), caption: caption(`library-reels/${id}.txt`), share_to_feed: 'true' });

  // Container params per kind. A carousel's children are created first, inside publish().
  let kind, params;
  // A reel in a story slot goes out as a Reel in place of the story.
  if (isReel && (mode === 'feed' || !has(`library-stories/${id}.jpg`))) [kind, params] = ['reel', reelParams()];
  else if (mode === 'story') [kind, params] = ['story', { media_type: 'STORIES', image_url: url(`library-stories/${id}.jpg`) }];
  else if (slides.length) [kind, params] = ['carousel', { media_type: 'CAROUSEL', caption: caption(`library/${id}-1.txt`) }];
  else [kind, params] = ['image', { image_url: url(`library/${id}.jpg`), caption: caption(`library/${id}.txt`) }];

  console.log(`${today}${mode === 'story' ? ` ${slot}` : ''}: ${kind} "${id}"${DRY_RUN ? ' (dry run, nothing posted)' : ''}`);
  if (DRY_RUN) return console.log(JSON.stringify({ params, slides }, null, 2));

  async function graph(path, body, method = 'POST') {
    const q = new URLSearchParams({ ...body, access_token: IG_ACCESS_TOKEN });
    const res = method === 'GET' ? await fetch(`${GRAPH}/${path}?${q}`) : await fetch(`${GRAPH}/${path}`, { method, body: q });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(`Graph API error on ${path}: ${JSON.stringify(data.error || data)}`);
    return data;
  }
  // Meta processes media asynchronously (videos can take minutes); publish only when FINISHED.
  async function ready(containerId) {
    for (let i = 0; i < 60; i++) {
      const { status_code } = await graph(containerId, { fields: 'status_code' }, 'GET');
      if (status_code === 'FINISHED') return;
      if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`Container ${containerId} ${status_code}`);
      await new Promise((r) => setTimeout(r, 10_000));
    }
    throw new Error(`Container ${containerId} not ready after 10 minutes`);
  }

  if (kind === 'carousel') {
    const children = [];
    for (const s of slides) {
      const media = s.endsWith('.mp4') ? { media_type: 'VIDEO', video_url: videoUrl(s) } : { image_url: url(s) };
      const child = await graph(`${IG_USER_ID}/media`, { ...media, is_carousel_item: 'true' });
      await ready(child.id);
      children.push(child.id);
    }
    params.children = children.join(',');
  }
  async function post(p) {
    const container = await graph(`${IG_USER_ID}/media`, p);
    await ready(container.id);
    // Meta sometimes says FINISHED then refuses the publish for a few seconds (subcode 2207027).
    for (let i = 0; ; i++) {
      try {
        return await graph(`${IG_USER_ID}/media_publish`, { creation_id: container.id });
      } catch (err) {
        if (i >= 5 || !err.message.includes('2207027')) throw err;
        await new Promise((r) => setTimeout(r, 15_000));
      }
    }
  }
  await post(params);

  // Saved only after a successful publish, so a failed run retries the same item next time.
  writeFileSync(`${DIR}/state.json`, JSON.stringify(choice.next, null, 2) + '\n');
  console.log(`"${id}" posted.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
