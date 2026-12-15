// node social/publish.test.mjs  (no network, no credentials)
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { orthodoxEaster, pick, slotOpen } from './publish.mjs';

const read = (f) => JSON.parse(readFileSync(new URL(`./publish/${f}`, import.meta.url), 'utf8'));
// The rotation checks run without schedule.next (those ids jump the line once, checked further down).
const cfg = (state = {}) => ({ queue: read('queue.json'), schedule: { ...read('schedule.json'), next: {} }, state });
const iso = (d) => d.toISOString().slice(0, 10);

// Orthodox Easter, checked against the published dates.
assert.equal(iso(orthodoxEaster(2025)), '2025-04-20');
assert.equal(iso(orthodoxEaster(2026)), '2026-04-12');
assert.equal(iso(orthodoxEaster(2027)), '2027-05-02');
assert.equal(iso(orthodoxEaster(2028)), '2028-04-16');

// Greetings go out on their day even when it isn't a posting day, once per year.
assert.equal(pick('feed', '2026-12-25', cfg()).id, 'christmas'); // a Friday
assert.equal(pick('feed', '2027-05-02', cfg()).id, 'easter');
assert.equal(pick('feed', '2027-03-15', cfg()).id, 'clean-monday'); // 48 days before Easter 2027
assert.equal(pick('feed', '2027-03-25', cfg()).id, 'march-25');
assert.equal(pick('feed', '2026-12-25', cfg({ greetings: { christmas: 2026 } })), null);
// A greeting doesn't use up a queue post: the cursor stays.
assert.equal(pick('feed', '2026-12-25', cfg({ cursor: 5 })).next.cursor, 5);
assert.equal(pick('feed', '2026-12-25', cfg()).next.greetings.christmas, 2026);
// One post a week: the Thursday of a week with a greeting in it (Mon-Sun) posts nothing.
assert.equal(pick('feed', '2026-12-24', cfg()), null); // Christmas is that Friday
assert.equal(pick('feed', '2026-12-31', cfg()), null); // New Year's Day is that Friday
assert.equal(pick('feed', '2027-03-18', cfg()), null); // Clean Monday 2027-03-15 is that Monday
assert.equal(pick('feed', '2027-04-29', cfg()), null); // Easter 2027-05-02 is that Sunday
assert.equal(pick('feed', '2027-01-07', cfg()).id, read('queue.json')[0]);

// Off days post nothing; rotation days advance the cursor.
assert.equal(pick('feed', '2026-10-02', cfg()), null); // Friday
assert.ok(pick('feed', '2026-10-02', cfg(), 'morning', true)); // a manual feed run posts on any day
const r = pick('feed', '2026-10-01', cfg({ cursor: 3 })); // Thursday, October: no season
assert.equal(r.id, read('queue.json')[3]);
assert.equal(r.next.cursor, 4);
assert.equal(pick('feed', '2026-10-01', cfg({ cursor: read('queue.json').length - 1 })).next.cursor, 0); // wraps

// Summer: a seasonal post goes out in place of that week's rotation post (cursor stays), then waits 14 days.
const s1 = pick('feed', '2027-06-10', cfg({ cursor: 2 }));
assert.equal(s1.id, 'summer-freddo');
assert.equal(s1.next.cursor, 2);
assert.equal(pick('feed', '2027-06-17', cfg(s1.next)).id, read('queue.json')[2]); // 7 days later: rotation
const s3 = pick('feed', '2027-06-24', cfg(s1.next));
assert.equal(s3.id, 'summer-freddo-cappuccino');
assert.equal(pick('feed', '2027-07-15', cfg(s3.next)).id, read('queue.json')[2]); // both out: rotation
// December has no seasonal feed posts any more: the rotation.
assert.equal(pick('feed', '2026-10-08', cfg()).id, read('queue.json')[0]);

// Stories: one list, one story a day (owners, 2026-12-10), indexed by days since 2026-12-11. The day's slot
// comes from a 5-day morning/evening pattern unless schedule.slots pins the story; the other run posts nothing.
const { stories, slots, seasons: { christmas } } = read('schedule.json');
const story = (day, st = {}) => ['morning', 'evening'].map((sl) => pick('story', day, cfg(st), sl)).filter(Boolean);
const dayOf = (k) => iso(new Date(Date.UTC(2026, 11, 11 + k)));
const pool = stories;
// Christmas run, 14 Dec - 6 Jan: every third day (days since the epoch divisible by 3) is a Christmas story.
const xmas = (k) => { const md = dayOf(k).slice(5); return (md >= '12-14' || md <= '01-06') && k % 3 === 0; };
for (let k = 0; k < 2 * pool.length + 60; k++) {
  const out = story(dayOf(k));
  assert.equal(out.length, 1, `exactly one story on ${dayOf(k)}`);
  const ov = read('schedule.json').overrides?.[dayOf(k)];
  assert.equal(out[0].id, ov ?? (xmas(k) ? christmas.stories[Math.floor(k / 3) % christmas.stories.length] : pool[k % pool.length]), dayOf(k));
  assert.equal(out[0].next.posted.story, dayOf(k));
  assert.equal(story(dayOf(k), out[0].next).length, 0, 'once per day');
}
// Both slots get used, and a pinned story always goes out in its own slot.
const slotOn = (day) => ['morning', 'evening'].find((sl) => pick('story', day, cfg(), sl));
assert.deepEqual(new Set([30, 31, 32, 33, 34].map((k) => slotOn(dayOf(k)))), new Set(['morning', 'evening']));
for (let k = 0; k < 400; k++) { const id = story(dayOf(k))[0].id; if (slots[id]) assert.equal(slotOn(dayOf(k)), slots[id], `${id} pinned to ${slots[id]}`); }
assert.ok(story(dayOf(3))[0].id.startsWith('x-')); // 14 Dec: the run has started
// A manual run with a hand-picked slot posts the day's story in either slot.
assert.equal(pick('story', dayOf(0), cfg(), 'morning', true)?.id, pool[0]);
assert.equal(pick('story', dayOf(0), cfg(), 'evening', true)?.id, pool[0]);
// Food never goes out in the evening (it sells out by noon): every food story is pinned to the morning.
const { looks } = JSON.parse(readFileSync(new URL('./library-v2-stories/plan.json', import.meta.url), 'utf8'));
for (const id of [...pool, ...christmas.stories]) if (looks[id] === 'food') assert.equal(slots[id], 'morning', `food story not pinned to the morning: ${id}`);
// Two neighbouring days never share a look.
pool.forEach((id, k) => { const nb = pool[(k + 1) % pool.length]; if (looks[id] && looks[nb]) assert.notEqual(looks[id], looks[nb], `same look on consecutive days: ${id} / ${nb}`); });
// Each queue post once, and only ids from the current plan.
const planned = new Set(JSON.parse(readFileSync(new URL('./library-v2/plan.json', import.meta.url), 'utf8')).feed.map((p) => p.carousel ?? p.id));
assert.equal(new Set(read('queue.json')).size, read('queue.json').length, 'queue has duplicates');
for (const id of read('queue.json')) assert.ok(planned.has(id), `queue id not in the plan: ${id}`);

// A one-off override replaces only its own slot, still once per day.
const ov = { ...cfg(), schedule: { ...read('schedule.json'), overrides: { '2026-12-20': 'x' }, slots: { x: 'evening' } } };
assert.equal(pick('story', '2026-12-20', ov, 'evening').id, 'x');
assert.equal(pick('story', '2026-12-20', ov, 'morning'), null);
assert.equal(pick('story', '2026-12-20', { ...ov, state: { posted: { story: '2026-12-20' } } }, 'evening'), null);

// next: each id goes out once, first in line on its mode's next slot, ahead of seasonal posts and the rotation.
const nx = (state = {}) => ({ ...cfg(state), schedule: { ...read('schedule.json'), next: { feed: ['f1', 'f2'], story: ['r1'] } } });
assert.equal(pick('feed', '2026-12-02', nx()), null); // Wednesday: still waits for a feed day
const n1 = pick('feed', '2026-12-03', nx());
assert.equal(n1.id, 'f1');
assert.equal(n1.next.sent.f1, '2026-12-03');
assert.equal(pick('feed', '2026-12-07', nx(n1.next)), null); // Monday: no feed day any more
assert.equal(pick('feed', '2026-12-10', nx(n1.next)).id, 'f2');
const n2 = pick('feed', '2026-12-17', nx({ ...n1.next, sent: { f1: 'x', f2: 'x' } }));
assert.equal(n2.id, read('queue.json')[0]); // then the rotation carries on
const [n3, ...rest] = ['morning', 'evening'].map((sl) => pick('story', dayOf(0), nx(), sl)).filter(Boolean);
assert.equal(n3.id, 'r1');
assert.equal(rest.length, 0);
assert.equal(story(dayOf(1), n3.next)[0].id, story(dayOf(1))[0].id);
assert.equal(pick('story', '2026-12-20', { ...nx(), schedule: { ...nx().schedule, overrides: { '2026-12-20': 'x' } } }, 'morning', true).id, 'x'); // closures first

// Every scheduled id resolves to a real file, in library v2 or the original folders (publish.mjs looks in both).
const file = (p) => [p, p.replace(/^library/, 'library-v2')].some((q) => existsSync(new URL(`./${q}`, import.meta.url)));
const has = (id) => file(`library/${id}.jpg`) || file(`library-reels/${id}.mp4`) || ['jpg', 'mp4'].some((x) => file(`library/${id}-1.${x}`));
const { greetings, seasons } = read('schedule.json');
for (const id of [...read('queue.json'), ...greetings.map((g) => g.id), ...Object.values(seasons).flatMap((s) => s.feed ?? [])]) assert.ok(has(id), `missing feed media: ${id}`);
for (const id of [...stories, ...Object.values(read('schedule.json').overrides ?? {}), ...Object.values(seasons).flatMap((s) => s.stories)])
  assert.ok(file(`library-stories/${id}.jpg`), `missing story: ${id}`);
const { next } = read('schedule.json');
for (const id of next?.feed ?? []) assert.ok(has(id), `missing next feed media: ${id}`);
for (const id of next?.story ?? []) assert.ok(file(`library-stories/${id}.jpg`) || file(`library-reels/${id}.mp4`), `missing next story: ${id}`);

console.log('publish: all checks passed');

// A late cron outside its slot's Athens hours skips (2026-11-02's 17:23 run landed at 01:08).
assert.ok(slotOpen('morning', 7) && slotOpen('evening', 17) && slotOpen('evening', 18));
assert.ok(!slotOpen('evening', 1) && !slotOpen('morning', 14) && !slotOpen('evening', 23));
