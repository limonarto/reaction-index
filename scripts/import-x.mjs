// downloads the media from every x / twitter post link in import-queue.txt
// into media/ and adds a row per pic or clip to reactions.json.
// links that fail stay in the queue with the reason, so you can retry or remove them.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const Q = 'import-queue.txt';
const lines = fs.existsSync(Q) ? fs.readFileSync(Q, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')) : [];
if (!lines.length) { console.log('queue is empty'); process.exit(0); }

const list = JSON.parse(fs.readFileSync('reactions.json', 'utf8'));
const have = new Set(list.map(r => r.src).filter(Boolean));
const taken = new Set(list.map(r => r.id));
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'video/mp4': 'mp4' };
const UA = { 'user-agent': 'reaction-index-importer' };
const slug = t => String(t || 'reaction').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 50) || 'reaction';
const failed = [];
let added = 0, noMedia = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));

// x keeps "gifs" as silent mp4s. keep that mp4 to play on the site, and make a real .gif
// people can save and post. x takes gifs up to 15 MB, so shrink until it fits or give up.
function makeGif(mp4, out) {
  for (const [w, fps] of [[480, 15], [360, 12], [280, 10]]) {
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-vf',
        `fps=${fps},scale='min(${w},iw)':-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`,
        '-loop', '0', out]);
      if (fs.statSync(out).size <= 15 * 1024 * 1024) return true;
    } catch (e) { console.log('gif convert failed', e.message); break; }
  }
  if (fs.existsSync(out)) fs.unlinkSync(out);
  return false;
}

async function lookup(id) {
  // fxtwitter first, vxtwitter as a backup. both are free public mirrors of x posts.
  try {
    const r = await fetch(`https://api.fxtwitter.com/status/${id}`, { headers: UA });
    const j = await r.json();
    const t = j.tweet;
    if (t) return {
      text: t.text || '', author: t.author?.screen_name || 'i',
      media: (t.media?.all || []).map(m => ({ type: m.type, url: m.type === 'photo' ? m.url.replace(/(\?.*)?$/, '?name=orig') : m.url })),
    };
  } catch {}
  const r = await fetch(`https://api.vxtwitter.com/i/status/${id}`, { headers: UA });
  if (!r.ok) throw new Error(r.status === 404 ? 'post not found (deleted, private or age-restricted)' : 'lookup failed ' + r.status);
  const j = await r.json();
  return { text: j.text || '', author: j.user_screen_name || 'i', media: (j.media_extended || []).map(m => ({ type: m.type, url: m.url })) };
}

for (const line of lines) {
  await wait(400); // go easy on the free mirror when importing hundreds
  const m = line.match(/(?:x|twitter|fxtwitter|vxtwitter|fixupx)\.com\/(?:#!\/)?(\w+)\/status(?:es)?\/(\d+)/i);
  if (!m) { failed.push(`${line}  # not an x post link`); continue; }
  const id = m[2];
  try {
    const post = await lookup(id);
    const src = `https://x.com/${post.author}/status/${id}`;
    if (have.has(src)) { console.log('already in the index', src); continue; }
    if (!post.media.length) { noMedia++; console.log('no media, skipped', line); continue; }
    const base = post.text.replace(/https?:\/\/\S+/g, '').replace(/[@#]\w+/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 90);
    let n = 0;
    for (const media of post.media) {
      n++;
      const res = await fetch(media.url, { headers: UA });
      if (!res.ok) throw new Error('media download failed ' + res.status);
      const size = Number(res.headers.get('content-length') || 0);
      if (size > 95 * 1024 * 1024) throw new Error('that clip is over 95 MB, which github can’t store');
      const type = (res.headers.get('content-type') || '').split(';')[0];
      const ext = EXT[type] || (media.type === 'photo' ? 'jpg' : 'mp4');
      const name = (base || `${post.author} reaction`) + (post.media.length > 1 ? ` ${n}` : '');
      // names in other scripts (korean, japanese…) give an empty slug, so fall back to the poster and post id
      const stem = /[a-z]/.test(slug(name)) && slug(name) !== 'reaction' ? slug(name) : slug(`${post.author}-${id}`) + (post.media.length > 1 ? `-${n}` : '');
      let rid = stem, k = 2;
      while (taken.has(rid)) rid = `${stem}-${k++}`;
      taken.add(rid);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 95 * 1024 * 1024) throw new Error('that clip is over 95 MB, which github can’t store');
      fs.writeFileSync(`media/${rid}.${ext}`, buf);
      const row = { id: rid, name, who: '', tags: ['gif'].filter(() => media.type === 'gif'), use: '', src, file: `${rid}.${ext}`, added: new Date().toISOString() };
      if (media.type === 'gif' && ext === 'mp4' && makeGif(`media/${rid}.mp4`, `media/${rid}.gif`)) row.gif = `${rid}.gif`;
      list.push(row);
      added++;
    }
    have.add(src);
    console.log('imported', src, post.media.length);
  } catch (e) {
    failed.push(`${line}  # ${e.message}`);
    console.log('failed', line, e.message);
  }
}

fs.writeFileSync('reactions.json', JSON.stringify(list, null, 1) + '\n');
fs.writeFileSync(Q, failed.length ? '# these links didn\'t import. fix or delete them, then save again\n' + failed.join('\n') + '\n' : '');
console.log(`added ${added}, skipped ${noMedia} without media, failed ${failed.length}`);
