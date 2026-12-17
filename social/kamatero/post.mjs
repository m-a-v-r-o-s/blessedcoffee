// Posts the Kamatero Instagram (blessedcoffeekamatero) from plan.json, run by .github/workflows/kamatero-publish.yml
// every 15 minutes. Every item whose Athens time has passed and that isn't in state.json yet goes out, oldest first, so a
// late or skipped run catches up; the workflow then commits state.json. Instagram API with Instagram Login, like
// ../publish.mjs; media comes from this repo at the running commit (Meta fetches it).
//
// plan.json items: { at: "YYYY-MM-DDTHH:MM" (Athens), kind: story | image | carousel | reel, id, n (carousel slides) }
//   story    library-v2-stories/<id>.jpg
//   image    library-v2/<id>.jpg, caption library-v2/<id>.txt
//   carousel library-v2/<id>-1..n.jpg, caption library-v2/<id>-1.txt
//   reel     library-reels/<id>.mp4, caption library-reels/<id>.txt (share_to_feed)
// Env: KAM_IG_ACCESS_TOKEN. DRY_RUN=1 lists what is due and checks its files, posts nothing.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const HERE = new URL('.', import.meta.url).pathname;
const SOCIAL = `${HERE}..`;
const GRAPH = 'https://graph.instagram.com/v26.0';
const REPO = process.env.GITHUB_REPOSITORY || 'm-a-v-r-o-s/blessedcoffee';
const REF = process.env.GITHUB_SHA || 'main';
const RAW = `https://raw.githubusercontent.com/${REPO}/${REF}/social`;
const CDN = `https://cdn.jsdelivr.net/gh/${REPO}@${REF}/social`; // videos, as publish.mjs
const TOKEN = process.env.KAM_IG_ACCESS_TOKEN;
const DRY = process.env.DRY_RUN === '1';

const plan = JSON.parse(readFileSync(`${HERE}plan.json`, 'utf8'));
const state = JSON.parse(readFileSync(`${HERE}state.json`, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// "YYYY-MM-DDTHH:MM" in Athens -> epoch ms (handles summer time)
export function athens(at) {
  const t = Date.parse(`${at}:00Z`), d = new Date(t);
  const off = Date.parse(d.toLocaleString('en-US', { timeZone: 'Europe/Athens' }) + ' UTC') - Date.parse(d.toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC');
  return t - off;
}

const files = (p) => p.kind === 'story' ? [`library-v2-stories/${p.id}.jpg`]
  : p.kind === 'image' ? [`library-v2/${p.id}.jpg`, `library-v2/${p.id}.txt`]
  : p.kind === 'reel' ? [`library-reels/${p.id}.mp4`, `library-reels/${p.id}.txt`]
  : [...Array(p.n)].map((_, k) => `library-v2/${p.id}-${k + 1}.jpg`).concat(`library-v2/${p.id}-1.txt`);
const caption = (f) => readFileSync(`${SOCIAL}/${f}`, 'utf8').trim();

async function api(path, params = {}, method = 'POST') {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = method === 'GET' ? await fetch(`${GRAPH}/${path}?${body}`) : await fetch(`${GRAPH}/${path}`, { method, body });
  const j = await r.json();
  if (j.error) throw new Error(`${path}: ${j.error.message}`);
  return j;
}
async function ready(id) {
  for (let i = 0; i < 90; i++) {
    const s = await api(id, { fields: 'status_code' }, 'GET');
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR') throw new Error(`container ${id} ERROR`);
    await sleep(5e3);
  }
  throw new Error(`container ${id} not ready`);
}

async function post(me, p) {
  const media = (params) => api(`${me}/media`, params).then((j) => j.id);
  let id;
  if (p.kind === 'story') id = await media({ media_type: 'STORIES', image_url: `${RAW}/library-v2-stories/${p.id}.jpg` });
  else if (p.kind === 'image') id = await media({ image_url: `${RAW}/library-v2/${p.id}.jpg`, caption: caption(`library-v2/${p.id}.txt`) });
  else if (p.kind === 'reel') id = await media({ media_type: 'REELS', video_url: `${CDN}/library-reels/${p.id}.mp4`, share_to_feed: 'true', caption: caption(`library-reels/${p.id}.txt`) });
  else {
    const kids = [];
    for (let k = 1; k <= p.n; k++) kids.push(await media({ image_url: `${RAW}/library-v2/${p.id}-${k}.jpg`, is_carousel_item: 'true' }));
    for (const k of kids) await ready(k);
    id = await media({ media_type: 'CAROUSEL', children: kids.join(','), caption: caption(`library-v2/${p.id}-1.txt`) });
  }
  await ready(id);
  return (await api(`${me}/media_publish`, { creation_id: id })).id;
}

const due = plan.filter((p) => !state[p.id] && athens(p.at) <= Date.now()).sort((a, b) => athens(a.at) - athens(b.at));
const missing = due.flatMap(files).filter((f) => !existsSync(`${SOCIAL}/${f}`));
if (missing.length) { console.error(`Missing files: ${missing.join(', ')}`); process.exit(1); }
if (!due.length) { console.log('Nothing due.'); process.exit(0); }
if (DRY) { console.log('Due:', due.map((p) => `${p.at} ${p.kind} ${p.id}`).join(', ')); process.exit(0); }
if (!TOKEN) { console.log('::warning::KAM_IG_ACCESS_TOKEN is not set, nothing posted'); process.exit(0); }

const me = (await api('me', { fields: 'user_id' }, 'GET')).user_id;
let failed = 0;
for (const p of due) {
  try {
    const media = await post(me, p);
    const link = (await api(media, { fields: 'permalink' }, 'GET')).permalink || '';
    state[p.id] = { media, link, at: new Date().toISOString() };
    writeFileSync(`${HERE}state.json`, JSON.stringify(state, null, 1) + '\n');
    console.log('posted', p.id, media, link);
  } catch (e) { failed++; console.error('FAILED', p.id, e.message); }
}
process.exit(failed ? 1 : 0);
