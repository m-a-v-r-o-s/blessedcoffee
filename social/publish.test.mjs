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
// Checkerboard: a greeting takes the slot of queue[cursor] (cursor moves on), in its light version on a light slot.
assert.equal(pick('feed', '2026-12-25', cfg()).next.cursor, 1);
const xl = pick('feed', '2026-12-25', cfg({ cursor: 5 }));
assert.equal(xl.id, 'christmas-l');
assert.equal(xl.next.cursor, 6);
assert.equal(xl.next.greetings.christmas, 2026);

// Off days post nothing; rotation days advance the cursor.
assert.equal(pick('feed', '2026-10-02', cfg()), null); // Friday
const r = pick('feed', '2026-10-01', cfg({ cursor: 3 })); // Thursday, October: no season
assert.equal(r.id, read('queue.json')[3]);
assert.equal(r.next.cursor, 4);

// In season, a seasonal post takes the slot, then waits 14 days before the next one.
const s1 = pick('feed', '2026-12-03', cfg()); // Thursday
assert.equal(s1.id, 'winter-espresso');
assert.equal(s1.next.cursor, 1); // took the dark slot 0
const s2 = pick('feed', '2026-12-07', cfg(s1.next)); // 4 days later: rotation
assert.equal(s2.id, read('queue.json')[1]);
const s3 = pick('feed', '2026-12-17', cfg(s2.next)); // 14 days later
assert.equal(s3.id, 'winter-cappuccino');
// January is still the 2026 winter: nothing seasonal left to post.
assert.equal(pick('feed', '2027-01-04', cfg(s3.next)).id, read('queue.json')[3]);
// A seasonal post waits for a slot of its own tone: winter is dark, so a light slot gets the rotation.
assert.equal(pick('feed', '2026-12-03', cfg({ cursor: 1 })).id, read('queue.json')[1]);
assert.equal(pick('feed', '2027-06-03', cfg()).id, read('queue.json')[0]); // summer is light, slot 0 dark
assert.equal(pick('feed', '2027-06-07', cfg({ cursor: 1 })).id, 'summer-freddo');
// Next winter the pair comes round again.
assert.equal(pick('feed', '2027-12-02', cfg({ ...s3.next, cursor: 4 })).id, 'winter-espresso'); // on a dark slot

// Stories: a morning and an evening rotation, indexed by days since 2026-10-29 (no stored cursor);
// seasonal extras join each. Food stories never go out in the evening (it sells out by noon).
const { stories, seasons: { winter } } = read('schedule.json');
assert.equal(pick('story', '2026-10-29', cfg()).id, stories.morning[0]);
assert.equal(pick('story', '2026-10-29', cfg(), 'evening').id, stories.evening[0]);
assert.equal(pick('story', '2026-10-30', cfg({ storyCursor: { morning: 5 } })).id, stories.morning[1]); // old cursors ignored
assert.equal(pick('story', '2026-10-30', cfg({ storyCursor: { morning: 5 } })).next.storyCursor, undefined);
assert.equal(stories.morning.length + winter.stories.morning.length, 17);
assert.equal(pick('story', '2026-12-01', cfg()).id, winter.stories.morning[0]); // day 33, 33 % 17 = 16: last of the 17-long winter pool
// Looks come from render-stories-v2.mjs. Food never in the evening (it sells out by noon).
const { looks } = JSON.parse(readFileSync(new URL('./library-v2-stories/plan.json', import.meta.url), 'utf8'));
for (const id of stories.evening) assert.notEqual(looks[id], 'food', `food story in the evening: ${id}`);
// Same length, so each day's pair stays the same every cycle; and a day's two stories never share a look.
assert.equal(stories.morning.length, stories.evening.length);
stories.morning.forEach((m, k) => assert.notEqual(looks[m], looks[stories.evening[k]], `same look on day ${k}: ${m} / ${stories.evening[k]}`));
// The feed queue is a checkerboard: dark and light tiles alternate.
const tone = Object.fromEntries(JSON.parse(readFileSync(new URL('./library-v2/plan.json', import.meta.url), 'utf8')).feed.map((p) => [p.carousel ?? p.id, p.tone]));
assert.equal(read('queue.json').length % 2, 0, 'odd queue length breaks the alternation on wrap');
read('queue.json').forEach((id, k) => assert.equal(tone[id], k % 2 ? 'L' : 'D', `checkerboard broken at ${k}: ${id}`));

// A one-off override replaces only its own slot, still once per day.
const ov = { ...cfg(), schedule: { ...read('schedule.json'), overrides: { '2026-11-11 evening': 'x' } } };
assert.equal(pick('story', '2026-11-11', ov, 'evening').id, 'x');
assert.notEqual(pick('story', '2026-11-11', ov, 'morning').id, 'x');
assert.equal(pick('story', '2026-11-11', { ...ov, state: { posted: { 'story-evening': '2026-11-11' } } }, 'evening'), null);

// next: each id goes out once, first in line on its mode's next slot, ahead of seasonal posts and the rotation.
const nx = (state = {}) => ({ ...cfg(state), schedule: { ...read('schedule.json'), next: { feed: ['f1', 'f2'], story: ['r1'] } } });
assert.equal(pick('feed', '2026-12-02', nx()), null); // Wednesday: still waits for a feed day
const n1 = pick('feed', '2026-12-03', nx());
assert.equal(n1.id, 'f1');
assert.equal(n1.next.sent.f1, '2026-12-03');
assert.equal(pick('feed', '2026-12-07', nx(n1.next)).id, 'f2');
const n2 = pick('feed', '2026-12-10', nx({ ...n1.next, sent: { f1: 'x', f2: 'x' } }));
assert.equal(n2.id, 'winter-espresso'); // then the season and the rotation carry on
const n3 = pick('story', '2026-12-03', nx(), 'evening');
assert.equal(n3.id, 'r1');
assert.equal(pick('story', '2026-12-04', nx(n3.next), 'morning').id, pick('story', '2026-12-04', cfg(), 'morning').id);
assert.equal(pick('story', '2026-11-11', { ...nx(), schedule: { ...nx().schedule, overrides: { '2026-11-11 evening': 'x' } } }, 'evening').id, 'x'); // closures first

// Every scheduled id resolves to a real file, in library v2 or the original folders (publish.mjs looks in both).
const file = (p) => [p, p.replace(/^library/, 'library-v2')].some((q) => existsSync(new URL(`./${q}`, import.meta.url)));
const has = (id) => file(`library/${id}.jpg`) || file(`library-reels/${id}.mp4`) || ['jpg', 'mp4'].some((x) => file(`library/${id}-1.${x}`));
const { greetings, seasons } = read('schedule.json');
for (const id of [...read('queue.json'), ...greetings.flatMap((g) => [g.id, g.light]), ...Object.values(seasons).flatMap((s) => s.feed)]) assert.ok(has(id), `missing feed media: ${id}`);
for (const id of [...stories.morning, ...stories.evening, ...Object.values(read('schedule.json').overrides ?? {}),...Object.values(seasons).flatMap((s) => [...s.stories.morning, ...s.stories.evening])])
  assert.ok(file(`library-stories/${id}.jpg`), `missing story: ${id}`);
const { next } = read('schedule.json');
for (const id of next?.feed ?? []) assert.ok(has(id), `missing next feed media: ${id}`);
for (const id of next?.story ?? []) assert.ok(file(`library-stories/${id}.jpg`) || file(`library-reels/${id}.mp4`), `missing next story: ${id}`);

console.log('publish: all checks passed');

// A slot posts once per day: a second run the same day does nothing, the next day posts again.
const d1 = pick('story', '2026-10-31', cfg(), 'morning');
assert.equal(pick('story', '2026-10-31', cfg(d1.next), 'morning'), null);
assert.ok(pick('story', '2026-10-31', cfg(d1.next), 'evening'));
assert.ok(pick('story', '2026-11-01', cfg(d1.next), 'morning'));
// A late cron outside its slot's Athens hours skips (2026-11-02's 17:23 run landed at 01:08).
assert.ok(slotOpen('morning', 7) && slotOpen('evening', 17) && slotOpen('evening', 18));
assert.ok(!slotOpen('evening', 1) && !slotOpen('morning', 14) && !slotOpen('evening', 23));
