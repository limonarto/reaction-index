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
  const ext = r.file.split('.').pop().toLowerCase();
  const res = await fetch(`${URL}/storage/v1/object/media/lib/${encodeURIComponent(r.file)}`, {
    method: 'POST',
    headers: { ...auth, 'content-type': TYPE[ext] || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
    body: fs.readFileSync(path),
  });
  if (!res.ok) { failed++; console.log('upload failed', r.file, res.status, await res.text()); continue; }
  r.sb = true;
  fs.unlinkSync(path);
  moved++;
}

fs.writeFileSync('reactions.json', JSON.stringify(list, null, 1) + '\n');
console.log(`moved ${moved} to supabase, ${failed} failed`);
if (failed && !moved) process.exit(1);
