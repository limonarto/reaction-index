# reaction index

stan twitter reaction pics and clips, searchable. a static site on github pages.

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
