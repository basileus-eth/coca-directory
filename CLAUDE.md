# Claude Code rules for coca-directory

The basileus-process plugin, enabled in `.claude/settings.json`, loads the shared basileus-eth rules (`rules.md` in basileus-eth/dev-process) at session start. They cover git, anonymity, secrets, code, review, and prose, and win where this file differs. If they did not load, stop and ask the owner before any push, `gh` write call, or account, remote, or credential change, and if you cannot ask, do none of them. Otherwise follow the rules below and `README.md`.

Land every change with the `basileus-process:pr` skill.

## What this is

The public CoCA Artist Directory. A static site with no build step: `index.html`, `app.js`, and `styles.css` load `data/people.json` and `data/media-manifest.json` and show images from `media/web/`. `README.md` lists the steps to refresh the data.

## Run, check, and test

- Run: `python3 -m http.server` from the repo root, then open http://localhost:8000.
- Check: `just check` runs `node scripts/validate-data.mjs`. There is no test suite. Run `just hooks` once per clone: the pre-commit hook then runs the identity check, gitleaks, and `just check` on every commit, and the commit-msg hook checks the message. If the check already fails on `main`, say so in the PR and leave unrelated data alone.
- Secrets: `.github/workflows/gitleaks.yml` scans each push and pull request and reports a leak; the pre-commit hook and GitHub push protection block one.
- Links: `.github/workflows/link-check.yml` runs lychee each Monday (or by hand from the Actions tab) on the `website`, `bioLinks`, and `source` image links in `data/people.json`, not on bio text, and opens or updates an issue when links break. It skips X links and links already marked in `data/dead-links.json`, and counts 403, 406, and 429 as passing (see `lychee.toml`), and it does not run on pull requests.
- Media: `node scripts/fetch-media.mjs` needs `npm install` (for sharp) and downloads from X. Files in `media/originals/` stay byte-for-byte as downloaded.

## Deploy

GitHub Pages serves `main` from the repo root. Merging to `main` publishes the change to everyone, so merge only when the owner says so. There is no deploy step and no deployed copy.

## Public content

Profile text and art belong to each artist (see `NOTICE.md`). Do not rewrite an artist's bio or replace their images beyond what the task asks. The identity hook checks commits once `just hooks` is run. It skips the content of the paths in `.githooks/identity-skip` (`data/people.json`, where an artist's public link matches by chance); add a path there only with the owner's OK. PR text is not covered, so scrub it for the owner's real name and home paths yourself.
