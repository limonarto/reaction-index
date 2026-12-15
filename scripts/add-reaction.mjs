// reads an issue made from .github/ISSUE_TEMPLATE/reaction.yml,
// downloads the attached file into media/ and adds an entry to reactions.json
import fs from 'node:fs';

const body = process.env.ISSUE_BODY || '';
const num = process.env.ISSUE_NUMBER || '0';

// issue forms render as "### label\n\nvalue"
const fields = {};
for (const part of body.split(/^### /m).slice(1)) {
  const nl = part.indexOf('\n');
  const val = part.slice(nl + 1).trim();
  fields[part.slice(0, nl).trim().toLowerCase()] = val === '_No response_' ? '' : val;
}
const get = k => Object.entries(fields).find(([l]) => l.startsWith(k))?.[1] || '';

const mediaField = get('the pic');
const url = (mediaField.match(/https:\/\/(?:github\.com\/user-attachments\/(?:assets|files)\/[\w-]+(?:\/[^\s)"'>]+)?|user-images\.githubusercontent\.com\/[^\s)"'>]+|private-user-images\.githubusercontent\.com\/[^\s)"'>]+)/) || [])[0];
if (!url) { console.error('no attached file found in the issue'); process.exit(1); }

const res = await fetch(url, { redirect: 'follow', headers: { authorization: `Bearer ${process.env.GH_TOKEN}` } })
  .then(r => r.ok ? r : fetch(url, { redirect: 'follow' }));
if (!res.ok) { console.error('download failed', res.status); process.exit(1); }
const type = (res.headers.get('content-type') || '').split(';')[0];
const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }[type];
if (!ext) { console.error('unsupported file type', type); process.exit(1); }

const name = get('name').toLowerCase().slice(0, 90) || 'untitled';
const slug = name.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 50) || 'reaction';
const list = JSON.parse(fs.readFileSync('reactions.json', 'utf8'));
let id = slug, i = 2;
while (list.some(r => r.id === id)) id = `${slug}-${i++}`;

fs.mkdirSync('media', { recursive: true });
fs.writeFileSync(`media/${id}.${ext}`, Buffer.from(await res.arrayBuffer()));

const src = get('link to the original');
list.push({
  id,
  name,
  who: get('who').toLowerCase().slice(0, 60),
  tags: [...new Set(get('tags').split(',').map(t => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12),
  use: get('use it when').replace(/^use it when\s*/i, '').slice(0, 160),
  src: /^https:\/\//i.test(src) ? src : '',
  file: `${id}.${ext}`,
  added: new Date().toISOString(),
  issue: Number(num),
});
fs.writeFileSync('reactions.json', JSON.stringify(list, null, 1) + '\n');
fs.appendFileSync(process.env.GITHUB_OUTPUT || '/dev/null', `id=${id}\n`);
console.log('added', id);
