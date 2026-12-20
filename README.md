# CoCA Artist Directory

Public directory of Cult of Crypto Art members.

Live page: https://basileus-eth.github.io/coca-directory/

## Updating

Run `just hooks` once per clone to turn on the pre-commit checks (identity, gitleaks, and `just check`; needs `just`, `gitleaks`, and the owner's private identity denylist at `~/.config/git/identity-denylist`, without which every commit is refused). The commit-msg hook also checks each commit message.

1. Replace `data/people.json`.
2. Run `node scripts/resolve-links.mjs` and review `data/link-report.md`.
3. Run `just check` (it runs `node scripts/validate-data.mjs`).
4. Run `node scripts/fetch-media.mjs`, with `--refresh` after a profile refresh so changed avatars and banners download again. If `git status` shows `media/originals/basileus_eth-avatar.*` as changed, redo the animated icon (see Maintainer icon).
5. Test locally with `python3 -m http.server`.
6. Commit on a branch and open a pull request. Data refreshes go through a pull request too.

## Where the data comes from

No script in this repo collects profiles. Claude built the data in a claude.ai conversation. It used Claude in Chrome, in a browser already signed in to X. For each chat it read the member list in the X web app, removed duplicates, and then fetched each member's public profile a few seconds apart. Claude handed the results over as files, which were merged here:

- Blood Guard, Old World, New World, and Great Spirits (chats B, O, N, and G): 125 people, collected 2026-10-11 and 2026-10-12. Two Great Spirits members are left out at the owner's request, and the owner holds that list.
- IRL & NFC Lisbon (L): merged as a patch. It added the chat to 51 people already listed and added 13 new records.
- Auxiliaire (A) and Choir (C): taken from the member lists of those group chats on X on 2026-10-14. New members got records built from their public X profiles. People already listed only gained the chat tag, and their profile text was not refreshed.
- Refresh of 2026-12-06: Claude Code reread every chat's member list and every listed person's public profile the same way, through Claude in Chrome. No new people joined, and @BoyaGeorge gained the Auxiliaire tag. Profile text, links, and images were updated, and `collected` moved to 2026-12-06. Six people had left every chat and are kept with no chat tag.

To refresh, ask Claude to do the same again for every chat and to return a `people.json` in the current shape: a blank `website` when someone lists none, the Choir exceptions in this section kept, and the Great Spirits exclusions applied (ask the owner for the list; without it, leave Great Spirits unchanged). Keep anyone who has left every chat, with an empty `chats` list, unless the owner says to remove them. Then follow the steps under Updating.

Choir has two members on purpose who are not in the group chat: @theAngieTaylor and @luluixixix. Keep their `C` tag if you rebuild Choir from its member list.

Write `people.json` with one-space indents (`JSON.stringify(data, null, 1)` in Node, or `json.dumps(data, ensure_ascii=False, indent=1)` in Python) and no trailing newline, so diffs stay small.

## Dead links

`data/dead-links.json` lists artist links that no longer work. The page shows them struck through, not clickable, with a "dead link" tag, and leaves the artist's text as written. The weekly link check skips them.

- `hosts`: a whole site that is gone, such as `foundation.app`. Every link to it is marked, including links that later refreshes bring in.
- `urls`: one link, written exactly as it appears in `website` or `bioLinks`.

A short link (`shorturl.at`, `spoti.fi`, and the like) that no longer reaches a real page can be marked in `urls` too; `validate-data.mjs` then accepts it, while it fails on every other short link. Keep both `hosts` and `urls`, as `{}` when empty. Each entry has `since` (the date it was found dead, YYYY-MM-DD) and `note` (shown when you hover over the link). Mark a link only when it is clearly gone: a "not found" page from a site that is otherwise up, seen in two separate fetches (they can be on the same day), or a whole site that has shut down. Timeouts, server errors, and expired certificates often come back, so leave those alone. Before each profile refresh, open every marked link and delete entries that work again, since the weekly check no longer tests them. `validate-data.mjs` fails on an entry with no date or note, and on a `urls` entry that no profile uses anymore, which happens when an artist fixes their link. Delete that entry.

## Adding a chat

A new chat touches five places:

1. The `chats` map in `data/people.json`.
2. `SHORT` in `app.js`.
3. A `--chip-x` color in `styles.css`, in the light theme and in both dark-theme blocks.
4. The `.dot.X` and `.tag.X` rules in `styles.css`.
5. The chat count in `index.html` (it says "seven"): the intro sentence, `<meta name="description">`, and `og:description`.

## Maintainer icon

The "Maintained by" icon in the header and footer is `media/web/basileus_eth-avatar-256.webp`, which each refresh updates from X. Visitors who allow motion see `assets/basileus-avatar.webp` instead, an animated copy made by hand from the owner's 8-second video of the same art (ask the owner for it; it is not in the repo). To remake it, run this from the repo root after `npm install`, with ffmpeg installed. Replace `video.mp4` with the path to the owner's video, kept outside the repo:

```bash
F=$(mktemp -d)
ffmpeg -i video.mp4 -vf fps=7.5,scale=72:-1:flags=lanczos "$F/%03d.png"
node --input-type=module -e 'import sharp from "sharp"; import fs from "node:fs"; const d = process.argv[1]; const paths = fs.readdirSync(d).sort().map(f => d + "/" + f); await sharp(paths, { join: { animated: true } }).webp({ quality: 50, loop: 0, delay: paths.map(() => 133) }).toFile("assets/basileus-avatar.webp")' "$F"
rm -r "$F"
```

When the owner changes their avatar, remake this file from the new video, or delete it and its two `<source>` lines in `index.html`.

## Link preview

`social-card.jpg` is the image X and other sites show when someone shares the page. It is 1200×630: `banner.jpg` scaled to 1200×400 on top, and `logo.jpg` at 230px centered on black below. To remake it, run this from the repo root after `npm install`:

```bash
node --input-type=module -e 'import sharp from "sharp"; const banner = await sharp("banner.jpg").resize(1200, 400).toBuffer(); const logo = await sharp("logo.jpg").resize(230, 230).toBuffer(); await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#000" } }).composite([{ input: banner, left: 0, top: 0 }, { input: logo, left: 485, top: 400 }]).jpeg({ quality: 82, mozjpeg: true }).toFile("social-card.jpg")'
```

The Open Graph tags in `index.html` use absolute URLs to the Pages site, so update them if the site moves.
