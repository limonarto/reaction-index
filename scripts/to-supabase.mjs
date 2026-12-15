// moves every reaction file still in media/ to supabase storage (media/lib/<file>),
// marks the reaction with "sb": true and removes the file from the repo.
// needs the SUPABASE_SERVICE_KEY secret; without it, it does nothing.
import fs from 'node:fs';

const URL = 'https://igflizphpexulpidxtfr.supabase.co';
const KEY = process.env.SUPABASE_SERVICE_KEY || '';
if (!KEY) { console.log('no SUPABASE_SERVICE_KEY secret yet, leaving files on github'); process.exit(0); }

const TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
const auth = { apikey: KEY, ...(KEY.startsWith('eyJ') ? { authorization: `Bearer ${KEY}` } : {}) };
const list = JSON.parse(fs.readFileSync('reactions.json', 'utf8'));
let moved = 0, failed = 0;

for (const r of list) {
  if (r.sb || !r.file) continue;
  const path = `media/${r.file}`;
  if (!fs.existsSync(path)) { console.log('missing file, skipped', path); continue; }
  // the main file, plus the .gif made for x gifs
  const files = [r.file, r.gif].filter(f => f && fs.existsSync(`media/${f}`));
  let ok = true;
  for (const f of files) {
    const ext = f.split('.').pop().toLowerCase();
    const res = await fetch(`${URL}/storage/v1/object/media/lib/${encodeURIComponent(f)}`, {
      method: 'POST',
      headers: { ...auth, 'content-type': TYPE[ext] || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
      body: fs.readFileSync(`media/${f}`),
    });
    if (!res.ok) { ok = false; console.log('upload failed', f, res.status, await res.text()); break; }
  }
  if (!ok) { failed++; continue; }
  r.sb = true;
  files.forEach(f => fs.unlinkSync(`media/${f}`));
  moved++;
}

fs.writeFileSync('reactions.json', JSON.stringify(list, null, 1) + '\n');
console.log(`moved ${moved} to supabase, ${failed} failed`);
if (failed && !moved) process.exit(1);
