# reaction index

stan twitter reaction pics and clips, searchable. a static site on github pages.

## the editor

go to `/admin.html` on the site (limonarto.github.io/reaction-index/admin.html). it's a spreadsheet of every reaction:

- drop in a whole folder of pics and clips: each becomes a new row
- type straight into the cells to name, tag and link them. arrow keys move up and down
- tick rows to add or remove tags, set who, or delete in bulk
- "needs tags" shows only untagged rows
- import x links: paste links to x posts and github downloads their pics and clips into new rows, each linked back to its post (uses the free fxtwitter / vxtwitter mirrors). links that fail stay in `import-queue.txt` with the reason
- import from your x archive: like reaction posts on x as you scroll, download your archive (settings > your account > download an archive), unzip it and pick `data/like.js` in the import x links box. every liked post with a pic or clip gets queued
- import csv (columns `file,name,who,tags,use,src`, matched by file name) to fill in lots at once, export csv to get a copy
- "save" commits everything to this repo in one go. the site updates about a minute later

submissions people send through the site show up in the editor too, marked "submitted", once you press "submissions sign in". tick "pending submissions" to see only what's waiting. tick a row's "approved" box (or select rows and press approve) and save to put them on the site. deleting a submission also deletes its file.

to set up the submissions login, run `supabase-admin.sql` in supabase's sql editor and follow the two steps at the bottom of it.

signing in to github needs a fine-grained github token with **contents: read and write** on this repo only. it's kept in that browser only.

## adding reactions

the "add a reaction" form on the site works two ways:

- **default:** the form fills in a github issue for the person, and they drop their file in there. needs a github account.
- **with supabase (no account needed):** make a free project at supabase.com, run `supabase-setup.sql` in its sql editor, then put the project url and anon key into `const SB={url:'',key:''}` near the top of the script in `index.html`. submissions then upload straight from the site. to approve one, open table editor > submissions and tick `approved`. it shows up on the site right away.

### the github way

- **anyone:** "add one" on the site opens an issue form. they drag in the file and fill in the name, tags and post link.
- **you:** add the `approved` label to the issue. the action downloads the file into `media/`, adds it to `reactions.json`, commits, and closes the issue.
- **by hand:** put a file in `media/` and add an entry to `reactions.json`:

```json
{"id":"taylor-gasp","name":"taylor gasping","who":"taylor swift","tags":["shocked","gasp"],"use":"a surprise drop","src":"https://x.com/…","file":"taylor-gasp.jpg","added":"2026-12-15T00:00:00Z"}
```

to remove one, delete its entry and its file.

## one-time setup

1. settings → pages → deploy from branch `main`, folder `/ (root)`
2. settings → actions → general → workflow permissions → read and write
3. issues → labels → create `approved`, `submission` and `takedown`

## where the files live

pics and clips are stored in supabase storage (bucket `media`, folder `lib/`). a reaction with `"sb": true` in `reactions.json` loads from there; one without it still loads from `media/` in this repo.

- the "move media to supabase" action moves anything in `media/` to supabase and removes it from the repo. it runs on its own after imports, approvals and editor saves, and you can run it by hand from the actions tab.
- it needs a repo secret called `SUPABASE_SERVICE_KEY` (supabase: project settings > api keys > secret key). without it, files just stay on github.
- the editor uploads straight to supabase when you're signed in to submissions.
- run `supabase-media.sql` once so admins can upload from the editor.

## suggestions

`/suggest.html` lets anyone paste x post links (any amount, even mixed into other text). only admins can see, change or remove them; visitors can only send. run `supabase-suggest.sql` and then `supabase-suggest-fix.sql` once to set it up. in the editor, "import x links → load new suggestions" fills the box with every new one, and importing marks them as picked up.

## gifs

- uploaded .gif files show and save as gifs.
- x "gifs" are really silent mp4s. the importer keeps the mp4 to play on the site and makes a real .gif (up to 15 MB, x's gif limit) with ffmpeg for people to save. that file is stored in the reaction's `gif` field.
- the sticker on each tile copies a pic, or saves a gif or clip, without opening it. browsers can only copy still images, so gifs and clips are saved instead.
