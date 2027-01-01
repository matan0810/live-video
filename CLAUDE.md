# OnAir: working procedure

OnAir (repository `live-video`) is a personal site for watching live news channels on one
page: a static React site on GitHub
Pages, with a Cloudflare Worker for the channel list, viewer reports and
the admin area. Live at https://matan0810.github.io/live-video.

This file is binding. Follow it on every task, in every session.

## 1. Ground rules

- The owner writes in Hebrew. Answer in Hebrew.
- Everything in the repository is in English: docs, code comments, commit messages.
  The only Hebrew is interface text and channel names.
- **Single source of truth.** Every fact lives in one place, and everywhere else links to it:
  planned work in the issues, the version in `package.json`, changes in `CHANGELOG.md`, rules
  and numbers in `DESIGN.md`, what is stored, which hosts are used and the threat model in
  `SECURITY.md`. Never copy one into another. Shared values in code (a constant, a shape, a
  colour) are defined once and imported; what the site and the Worker share is in `shared/`.
- Keep the site simple. A new feature earns a control only if it cannot be a default.
- `master` is production: every push to it deploys the site. **Nothing reaches `master`
  until the owner says to release** ("תעלה גרסה", "תמזג", "release", or the like). A request
  to fix or build something is not a request to release it.
- Never rewrite published history: no force push, no rebase of `dev` or `master`.
- No model names or IDs in commits, docs or code.
- No secrets in the repository. The Google client and the accounts'
  hashing key are Cloudflare secrets.

### Working with the owner

- **Decisions are the owner's.** Look, wording, scope, which channels and what counts as a
  feature: when a request leaves one of these open, ask before building. Offer two to four
  options with a recommendation, not a survey.
- **Ideas first, then building.** When asked for ideas, present a numbered list, each with
  what it is and why, and build only what the owner picks.
- **Show, don't describe, a visual choice.** For a look decision, render the options and send
  screenshots before touching the product.
- **Say when you were wrong.** If a number, a claim or an earlier recommendation turns out
  wrong, say so plainly in the report and correct it.
- **Never call something live without having checked the deploy** (section 8, "After").

## 2. Branches

| Branch         | Role                                                                                                                            | Who writes                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `dev`          | Integration. Every task lands here. CI runs every check on every push.                                                          | Claude                          |
| `master`       | Production. Every push deploys the site and, with a new version, tags a release.                                                | Claude, only on a release order |
| `dependabot/*` | Dependency updates, opened as pull requests against `dev`.                                                                      | Dependabot                      |
| other          | A session's own working branch, when the environment gives it one. It is fast-forwarded into `dev` and is otherwise disposable. | Claude                          |

`master` is always an ancestor of `dev`: work flows `dev` → `master` by fast-forward only.

Start every session with:

```
git fetch origin dev master
git checkout dev                 # or the session's working branch, reset to origin/dev
git pull --ff-only origin dev
git log --oneline -5 origin/master
git log --oneline origin/master..origin/dev   # what is waiting for the next release
```

If `master` has commits that `dev` lacks, stop and tell the owner; that should never happen.

## 3. Doing a task

1. **Understand.** Restate the request in one or two lines. If something is genuinely the
   owner's decision (look, scope, which channels), ask before building. Read the part of
   `DESIGN.md` the task touches: it holds the rules decided so far.
2. **Plan.** For anything bigger than a small fix, outline the change and the files it
   touches. Update `DESIGN.md` when a rule, number or behaviour changes.
3. **Build** on `dev` (or a working branch based on it), in small commits that each leave
   the checks green.
4. **Test.** All of these, every time:
   - `npm run check` passes (types, ESLint, Prettier, unit tests).
   - New logic gets a unit test next to it (`*.test.ts`). Logic that reads the channel
     list is tested against the full sample list (`tests/fixtures`), logic that reads other real
     data (a playlist) against the real data too.
   - A bug fix starts with a test that fails without the fix.
   - Any UI change is checked in a real browser: `npm run build && npm run e2e` and
     `npm run e2e:live` and `npm run e2e:a11y` (extend `tests/e2e/smoke.mjs` for new screens or flows, `live.mjs` for
     playback, the account and the admin area, `accessibility.mjs` for every new screen), and look at screenshots: desktop
     1280×800 and a 390px phone, no page errors, no sideways scroll, nothing blocked by the
     Content Security Policy (the smoke test fails on a violation).
   - Browser tests wait for a condition, never for a fixed time, and fail in seconds, not
     after a long default timeout.
   - Player changes are checked against a real or simulated live stream: playback, rewind,
     back to live, a failing source. Cloud sessions cannot reach the real channels; say so.
   - Worker changes are covered in `worker/src/index.test.ts` and, when they touch the
     site, tried against `npm run worker:dev`.
5. **Record.** Add a line under `## [Unreleased]` in `CHANGELOG.md` for every change a
   viewer or the owner would notice. Update `SECURITY.md` when what is stored or protected
   changes, and `README.md` when setup, commands or layout change.
6. **Commit and push to `dev`.** From a working branch: push it, then
   `git push origin HEAD:dev` (a fast-forward; if `dev` moved, merge `origin/dev` first).
7. **Report** to the owner in Hebrew: what changed, what was tested and how, what was not
   tested, and anything they need to do by hand. Say plainly that it is on `dev` and not live.

### Deferred work and ideas

Work that is postponed, and ideas to consider later, are GitHub issues, not TODO comments
or files: one issue per topic, with what was found and the options, so the next session
can pick it up. Close the issue when the work ships, with the version it shipped in.

### Definition of done

Checks green, browser checked when the UI changed, CHANGELOG updated, `DESIGN.md` updated
when behaviour changed, pushed to `dev`, CI on `dev` green, owner told.

### Commits

- Imperative subject under 72 characters: `Add channel reports`, `Fix rewind at the window edge`.
- A blank line and a short body when the reason is not obvious.
- One topic per commit. Release commits are exactly `Release vX.Y.Z`.

## 4. Code

- TypeScript in strict mode. No `any`, no non-null assertions; validate data that comes
  from outside (storage, the API, the stream directory) instead of casting it.
- Code layout is whatever Prettier produces. Comments say why, not what.
- One component per file, named like the file. Split a component that grows past about
  150 lines. Logic lives in hooks and plain modules, not in components.
- Styles are CSS Modules using the tokens in `src/styles/global.css`, with logical
  properties (`inline-start`, not `left`) so right-to-left works without special cases.
- `shared/` must stay free of DOM and Worker APIs: the site and the Worker both import it.
- Buttons have a visible label or an `aria-label`; interactive elements are real
  `<button>`s and `<a>`s.

## 5. Security rules

- Validate every value from a client on the Worker against a closed list; cap every length;
  refuse unknown fields (`onlyFields`). Limits live in `shared/limits.ts` and nowhere else.
- Issues and workflow logs are public: an automatic one carries a dry signal or a count, never a
  viewer's text, a channel's link, an address or an id.
- Render viewer text as React text (`{note}`), never with `dangerouslySetInnerHTML`.
- Every admin endpoint calls `requireAdmin` first, and has a test that it refuses
  unauthenticated requests.
- Stream links must be https.
- The site's Content Security Policy (`vite.config.ts`) allows scripts, styles and fonts from
  the site only, no inline script, and Trusted Types (`src/trustedTypes.ts`). Never loosen it
  to make something work; a new kind of host needs a reason, a change to the policy and a
  line in `SECURITY.md`.
- Files a viewer downloads (none today) must be safe: CSV cells that start like a formula
  escaped, file names that cannot climb folders or hide their type.
- Supply chain: `ignore-scripts=true` in `.npmrc` (no dependency runs code at install),
  `npm ci` from the lockfile, `npm audit` blocking high advisories in runtime dependencies.
- CI: every workflow declares the least permissions it needs; checkouts keep no token
  (`persist-credentials: false`), and a step that pushes gets one for itself; secrets go
  only to the steps that use them; no untrusted text in shell commands.
- `SECURITY.md` keeps the threat model: each threat, its answer and the test that proves
  it, plus the limits that were accepted. A change to any of them updates it.

### Privacy protocol

You are NOT a privacy advisor. Never give legal opinions, never decide whether a change "needs to be mentioned" in the privacy policy, and never draft privacy policy wording or edit `privacy.html` on your own.

OnAir's policy is a page of its own, `public/privacy.html`, not the page the owner's other sites share. Its text comes from the owner and goes in word for word; a sentence that does not match the code is reported with the code's facts, not rewritten. `SECURITY.md` says what is stored.

**Ignore (do not flag):** new `localStorage`/`sessionStorage` UI preferences/drafts/cache, anonymous aggregate counters (no user/IP link), new views/stats over data already visible to the same group, normal non-sensitive user-created game fields, or shorter retention.

**Stop and surface a factual brief (no opinions/wording) before implementing or releasing any change that:**

1. Stores a new category of personal data (email, phone, real name, photos/uploads, push tokens, device/error reports, raw IP) or extends retention.
2. Changes what is kept, anonymized, or deleted on account deletion, or changes links/placement of the privacy policy near sign-in or home footer.
3. Sends user data to or loads runtime assets from a new third party (analytics, error tracker, AI API, email/push, external font/CDN, new host/DB).
4. Changes visibility (private/group → public, admin inspection UI) or stores data about people who didn't sign up.
5. Adds tracking cookies/storage, ads/payments, sensitive data, or features aimed at children under 13.
6. Loads any asset from outside the site: a channel logo or a programme's picture from an external address.
7. Sends what a person watches or likes to the server: favourites, own channels, the last channel, places in a broadcast, history.

**Decided, not to be raised again:** OnAir does not collect error reports from viewers' devices,
unlike the owner's template. The owner gave them up on purpose (2026-12-26), for privacy: an
error's text can name the channel being watched. The report window and the server's own count of
failures do instead. When comparing with the template, this is not a gap.

**Format when flagging:** list only facts from code — (a) exact data/fields touched, (b) retention/TTL, (c) who can see it, (d) what happens on account deletion, (e) open questions for privacy review.

## 6. What CI runs

`.github/workflows/checks.yml`, on every push to `dev` (and any working branch), every pull
request, and again on `master` before a deploy (`ci.yml` and `deploy.yml` both call it):

| Job                                    | What it proves                                                                                                             |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Types, lint, format, audit, unit tests | `npm audit --omit=dev` (high and up), `npm run check`, `npm run worker:build`: the Worker bundles for Cloudflare           |
| Browser tests                          | `npm run size`: the download stays within its budget; `npm run e2e`, `npm run e2e:live` and `npm run e2e:a11y` in Chromium |

A new check belongs in `checks.yml`, so `dev` and `master` can never drift apart.

The audit blocks only on runtime dependencies, which ship to viewers. Advisories in build
and test tools are printed as a warning on every run: when one appears, update the tool as
soon as a fixed version exists, and never downgrade a tool to an old major to silence it.

## 7. Versions

Semantic versioning, `MAJOR.MINOR.PATCH`:

| Bump    | When                                                     | Example                                            |
| ------- | -------------------------------------------------------- | -------------------------------------------------- |
| `patch` | Fixes, and new logo files                                | a bug fixed, a logo added or replaced              |
| `minor` | A new or changed feature of the site that viewers notice | a new button, a new screen, a change to the player |
| `major` | A break with the past                                    | saved favourites or channels reset                 |

Channels are content, not features. The list is not in the code (DESIGN.md, section 4), so
changing it needs no version. **Never put a channel's link in the repository**, not in code,
tests, docs or issues (the owner's rule). A session cannot save to the Worker: give the owner
the channel's details to enter in the admin area.

The version lives in `package.json` and `package-lock.json` (kept in step by
`npm run bump` and checked by a test) and is shown in the about window. Past releases,
from before tags were used, are listed with their commits in `scripts/release-history.json`.

## 8. Releasing (only on the owner's order)

A release is a push to `master` whose `package.json` version has no tag yet. Once the site
is deployed, `deploy.yml` tags that commit `vX.Y.Z` and publishes a GitHub release with
the version's CHANGELOG section. It also creates any missing tag from
`scripts/release-history.json`. Tags are created only by that workflow: cloud sessions
cannot push tags, so never try.

### Before

- [ ] `dev` is pushed and CI on `dev` is green.
- [ ] `## [Unreleased]` in `CHANGELOG.md` describes everything in
      `git log origin/master..origin/dev`, plus any lines marked live without a version.
      If it is empty there is nothing to release: say so.
- [ ] Pick the bump by section 7 and tell the owner which one and why.
- [ ] The channel list is not part of a release: it lives in the Worker's storage, and the
      deploy only publishes a copy of it. New logo files go out with a release first, and only
      then are named in the admin area.

### Release

```
npm run bump -- patch|minor|major     # version files + CHANGELOG section dated today
npm run check
git commit -am "Release vX.Y.Z"
git push origin HEAD:dev              # wait for CI on dev to pass
git push origin dev:master            # must fast-forward; if it is refused, stop and report
```

### After

- [ ] The Deploy run on `master` passed every job, including `release`.
- [ ] https://github.com/matan0810/live-video/releases shows `vX.Y.Z` as the latest release.
- [ ] The live site serves the new version: its script contains `X.Y.Z` (the about window shows it).
- [ ] Tell the owner: the version, the release link, what is in it, and what to check by hand.

### Changes with nothing for viewers

Docs, workflows and tooling can reach `master` without a bump, still only on the owner's
order: fast-forward `master` to `dev` as above and skip `npm run bump`. The site redeploys
and no tag is created.

### Going live without a version

If the owner wants a change viewers see to go live without a version, release it as above
without a bump, and mark its CHANGELOG line
`_(Live since YYYY-MM-DD, published without a version at the owner's request.)_`. It stays
under Unreleased until the next release, where `npm run bump` drops the mark. So the
CHANGELOG alone always tells what is live.

## 9. Deploying

- **Site:** a push to `master` deploys it (`deploy.yml`). Only on a release order.
- **Worker:** `deploy-worker.yml` deploys it when `worker/` or `shared/` changes on
  `master`, or when run by hand. It needs the Cloudflare secrets described in README.md.
  When a change needs the Worker and the site in a particular order, say which goes first.
- The owner often works from a phone. Instructions for them must work in a browser: GitHub
  and Cloudflare settings pages, workflow runs. No terminal steps.
- **Something is wrong in production:**
  - _Rollback first:_ in the repository's Actions tab the owner can re-run the Deploy run of
    the previous release, which publishes that version again.
  - _Hotfix:_ fix on `dev` with a test that reproduces the bug, add a `Fixed` line to the
    CHANGELOG, then ask the owner for a `patch` release.
  - _Undo a release:_ `git revert` the offending commits on `dev`, then a `patch` release.
  - For the channel list, the previous version is kept in KV under `channels:previous`.
  - Never reset or force-push `master` or `dev`.

## 10. Dependency updates

Dependabot opens at most two pull requests a month against `dev`: one with every npm
update, one with every GitHub Actions update (`.github/dependabot.yml`). When the owner
asks to handle them: read the changelog of each update, merge the pull request's branch
into `dev` locally, run `npm run check`, `npm run e2e`, `npm run e2e:live` and `npm run e2e:a11y`, push `dev`, and note it in the
CHANGELOG if it matters to viewers. An update that breaks the build is not merged: add an
`ignore` for it in `dependabot.yml` with the reason, and tell the owner. `playwright` is pinned to the version preinstalled in
cloud sessions, so Dependabot ignores it; do not upgrade it alone.

## 11. Exemptions from the template

OnAir follows the owner's standard,
[project-template](https://github.com/matan0810/project-template). Where it does not, it is
written here and only here, so that a comparison does not raise it again. A difference that is
not on this list is a gap: tell the owner.

**The owner's decisions**

| The template                                         | OnAir                                                                                                                                                          | Decided    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Error reports from visitors' devices                 | None, for privacy (section 5)                                                                                                                                  | 2026-12-26 |
| The privacy page never opens over the site           | It does, in a window; the link keeps the page's address                                                                                                        | 2026-12-29 |
| Privacy is in the about window                       | Not there: only at the foot and under the sign-in button                                                                                                       | 2026-12-29 |
| One privacy page for all the owner's sites           | A page of its own, `public/privacy.html`                                                                                                                       | 2026-12-23 |
| The admin can stop sign-in from the admin's page     | None: nothing is public between users, and the server limits the rate                                                                                          | 2027-01-01 |
| Downloading one's data                               | None: one's links and server address are shown on the site, and the access key is not, for security; a copy can be asked for by mail, as the privacy page says | 2027-01-01 |
| `brand.json` and a script that draws the brand files | None: the files were drawn once and are here                                                                                                                   | 2026-12-26 |

**Rules with nothing here to apply to**

- Groups, invitations, nicknames and hidden records: there are none; what is deleted is gone.
- The site asks in its own window: it does. The bookmark alone uses the browser's `alert`,
  because it runs on another site's page.
- One component per file, up to 150 lines: `src/components/icons.tsx` holds all the icons, which are
  drawings with no logic.
