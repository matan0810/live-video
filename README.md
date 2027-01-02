# OnAir

A personal site for watching live news channels, Israeli and international, on one page:
no ads, no sign-up. The interface is in Hebrew.

Live at https://matan0810.github.io/live-video

## Content and rights

OnAir is a non-commercial personal project. It hosts and re-broadcasts nothing: it links only
to open public streams, and bypasses no DRM or access control. If you hold the rights to
something linked here and want it removed, write to the address on the site's
[privacy page](https://matan0810.github.io/live-video/privacy.html) or open an issue; any such
request is honoured promptly.

## Features

- Hebrew, English, Russian and French, with the page direction following the language.
- One click to switch channel; the last channel is restored on the next visit.
- Rewind on streams that keep past segments, with a button back to live.
- Automatic fallback to a backup link, and automatic retry when a channel is down.
- Favourites, and your own channels from an m3u8 link (kept in the browser only).
- In full screen and theatre mode, a channel row slides in over the video on mouse movement.
- For whoever signs in: a link of their own for any channel, and a server of their own that gives links.
- A share link per channel (`?ch=kan11`), picture-in-picture, installable as an app.
- Viewers can report a broken channel or suggest a new link.
- An admin area (`#/admin`, for admins only) to edit channels and handle reports
  without a deploy, and to find a channel's stream link from its own web page.

## Keyboard

| Key     | Action                                             |
| ------- | -------------------------------------------------- |
| `1`–`9` | Channel by its position in the list                |
| `↑` `↓` | Previous / next channel                            |
| `←` `→` | 10 seconds back / forward (when the stream allows) |
| Space   | Pause / resume                                     |
| `F`     | Full screen                                        |
| `M`     | Mute                                               |
| `P`     | Picture-in-picture                                 |
| `T`     | Theatre mode                                       |

## Running locally

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

| Command                 | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `npm run dev`           | Dev server on http://localhost:5173                             |
| `npm run build`         | Type check, then build into `dist/`                             |
| `npm run check`         | Types, ESLint, Prettier and unit tests; must pass before a push |
| `npm run size`          | The built site against its size budget (`scripts/size.ts`)      |
| `npm run e2e`           | Browser smoke test (needs a prior `npm run build`)              |
| `npm run e2e:live`      | Playback, account and admin tests, simulated stream and server  |
| `npm run e2e:a11y`      | Every screen against axe-core's accessibility rules             |
| `npm run format`        | Rewrite files with Prettier                                     |
| `npm run check:links`   | Check that every channel's stream answers (needs `API_URL`)     |
| `npm run bump -- minor` | Prepare a release: version and CHANGELOG (see CLAUDE.md)        |
| `npm run worker:dev`    | Run the Worker locally on http://localhost:8787                 |
| `npm run worker:sample` | Put the sample channel list in the local Worker's storage       |
| `npm run worker:build`  | Bundle the Worker as a deploy would, without sending it         |
| `npm run worker:deploy` | Deploy the Worker to Cloudflare                                 |

## Channels

A channel looks like this:

```json
{
  "id": "kan11",
  "name": "כאן 11",
  "short": "11",
  "group": "israel",
  "sources": ["https://example.com/primary.m3u8", "https://example.com/backup.m3u8"]
}
```

| Field      | Meaning                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| `id`       | Unique and permanent: lowercase letters, digits and dashes                                            |
| `name`     | The name shown                                                                                        |
| `nameEn`   | Optional English name, when it differs from `name`                                                    |
| `short`    | Short label for the channel tile (`11`, `CNN`)                                                        |
| `logo`     | Optional logo: `logos/<file>` from `public/logos`, or an https address                                |
| `language` | Optional broadcast language, as an ISO 639-1 code (`shared/channels/types.ts`)                        |
| `place`    | Optional country code or part of Israel (`shared/channels/places.ts`)                                 |
| `group`    | `israel`, `world`, `arabic`, `languages`, `parliaments` or a radio group (`shared/channels/types.ts`) |
| `sources`  | https HLS (`.m3u8`) links in priority order: primary first, then backups                              |

An important channel with no working link is not deleted: give it an empty `sources` list
(or clear its links in the admin area). Viewers see it, marked as unavailable, only if the settings ask for it. The daily
check lists it apart without opening an issue, and it returns once a link is added.

The list lives in the Worker's storage and is changed in the **admin area**: open `#/admin`,
edit, save. The site picks the change up within a minute, with no deploy, and each link can
be tested before saving. How viewers get it, and what happens when the Worker is down or
blocked, is in [DESIGN.md](DESIGN.md), section 4.

### A personal source server

Whoever is signed in can set, in the settings, the https address of a server of theirs and its access
key. The browser asks it, as the site opens, when "refresh" is pressed, and by itself before `expiresAt`:

```
GET <address>/overrides
Authorization: Bearer <access key>
```

```json
{
  "expiresAt": "2027-01-01T18:00:00Z",
  "overrides": { "<channel id>": ["https://example.com/live.m3u8"] }
}
```

- `expiresAt` is an ISO 8601 time with its zone. The links are dropped then.
- `overrides` holds https links by the `id` of channels in the list; others are ignored. The limits are in
  `shared/limits.ts` (`SOURCE_LIMITS`). Any other field, or one wrong link, and the whole answer is refused.
- The server must allow the site's origin (CORS), with the `Authorization` header in the answer to
  `OPTIONS`, and send the CORS headers with errors too. Otherwise the site can only say that it
  did not answer. 401 and 403 mean the key was not accepted. Redirects are not followed.

In development `npm run dev` serves a sample list with made-up links
(`tests/fixtures/channels.json`), so nothing in it plays.

## Setting up the Worker

The Worker (`worker/`) holds the channel list, viewers' reports and the admin API. The site
is not deployed until its address is set (step 6). It runs on Cloudflare's free plan and is deployed by the
**Deploy Worker** workflow, so everything below can be done from a phone browser.

1. Create a free account at https://dash.cloudflare.com. Open **Workers & Pages** once and
   pick a `workers.dev` subdomain when asked.
2. Copy the **Account ID** (on the account home page, or in the Workers & Pages sidebar).
3. Create an account API token (not a user token): **Manage account** → **Account API
   tokens** → **Create Token**, a custom one named as the repository, on the entire account,
   with **Workers → Admin**, **Workers KV Storage → Edit**, **D1 → Edit**, **Browser Run →
   Edit** and **Account Analytics → Read** (for the daily warnings). Copy it; it is shown once. After the first deploy lower Workers to **Editor**,
   which updates the Worker but cannot create or delete one.
4. In the GitHub repository: **Settings** → **Secrets and variables** → **Actions** →
   **Secrets** → **New repository secret**, twice:
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
5. **Actions** → **Deploy Worker** → **Run workflow**. The run creates the storage, deploys
   the Worker, sets its secrets, and shows the Worker's address in its summary.
6. **Settings** → **Secrets and variables** → **Actions** → **Variables** → **New repository
   variable**: name `API_URL`, value the address from step 5. (A secret with the same name works too.)
7. **Actions** → **Deploy** → **Run workflow**. Set up signing in and an admin (below), open `#/admin`, add the
   channels and save, then run Deploy once more so the site also carries a copy of the list.

The admin link finder can open pages in a real browser (Cloudflare Browser Run (formerly Browser Rendering), free up
to 10 minutes a day). That is what the API token's Browser Run permission is for.

**Signing in with Google.** OnAir has a Google Cloud project of its own. In the
[Google Auth Platform](https://console.cloud.google.com/auth/overview):

- **Branding:** the site's address, its `privacy.html`, and the authorized domains
  `matan0810.github.io` and `mey-apps.workers.dev`. No logo: one requires Google's review.
- **Audience:** publish the app.
- **Clients:** a client of type _Web application_ whose redirect address is
  `<the Worker's address>/auth/google/callback`.

Add the repository secrets `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, as in step 4, and run
Deploy Worker, which also makes the accounts' database and their hashing key. `SITE_URL` in
`worker/wrangler.jsonc` is where signing in returns to.

**Admins.** Sign in, press the round button in the header and copy the account code. Put it in the
repository variable `ADMIN_USERS` (as in step 6; several are separated by commas) and run Deploy
Worker. Taking a code out and running it again ends that admin's access.

Later changes to `worker/` or `shared/` deploy
the Worker by themselves when they reach `master`.

From a computer, `npm run worker:dev` runs the Worker locally (put
the Google client, `ACCOUNT_PEPPER` and `ADMIN_USERS` in `worker/.dev.vars`, which git ignores); `npm run worker:sample` puts
the sample list in its local storage.

## Link checks

`.github/workflows/check-links.yml` runs `npm run check:links` daily against the
channel list in the Worker's storage. Besides whether a link
answers, it flags links that answer but cannot be watched: no sound, below 360p, HEVC
only, a recording instead of live, or a server that refuses to serve the site
(`shared/streamProblems.ts`). When a channel cannot be watched it opens an issue with a
Hebrew report, and closes it once everything works again. Channels on hosts that refuse
anyone outside Israel (`ISRAEL_ONLY_HOSTS` in `scripts/linkReport.ts`) are listed
separately rather than as failures, since the check runs abroad; the admin area's link
check runs from your own browser and covers them. With the Cloudflare secrets set (the
same ones the Worker's deploy uses), each run is also saved to the Worker's KV and shown
in the admin area.

## Warnings and the check that the site is up

`.github/workflows/warnings.yml` runs `scripts/warn.ts` daily: use of Cloudflare's free plan,
failures of the server and new reports. `.github/workflows/uptime.yml` runs `scripts/uptime.ts`
weekly. Each opens an issue only when there is something to say. What they may say is in
[SECURITY.md](SECURITY.md); the rules are in [DESIGN.md](DESIGN.md), section 10.

The day's use needs **Account Analytics → Read** on the API token: Cloudflare → **Manage
account** → **Account API tokens** → the token → **Edit**. Without it the run says so and checks
the rest.

## Layout

```
DESIGN.md                    what the site is and the rules each part follows
index.html, vite.config.ts   Vite entry page and build settings
public/                      favicon, icons, manifest.webmanifest, logos, sw.js (the
                             saved copy that opens the site at once and offline)
shared/                      code used by both the site and the Worker: channel and
                             report validation
src/channels/                loading the list, custom channels, share links
src/player/                  the player: hls.js playback with fallback and recovery (ours), controls on Video.js 10
src/components/              channel list, dialogs, buttons, icons
src/hooks/                   catalog, favourites, custom channels, active channel, shortcuts
src/programs/                stations' recorded programmes (podcast feeds)
src/multiview/               watching up to four channels at once
src/settings/                the settings window
src/sources/                 links of one's own and a personal source server, for whoever is signed in
src/privacy/                 the privacy page's text in a window
src/message/                 the admin's message to every viewer
src/usage/                   counting use, in sums alone
src/account/                 signing in with Google, who is signed in
src/admin/                   the admin area (a separate chunk, loaded only at #/admin)
src/api/                     client for the Worker API
src/styles/                  design tokens and global styles
worker/                      Cloudflare Worker: channel list, reports, admin API, streams
scripts/                     size budget, link checker, daily warnings, weekly uptime check, KV setup, the published copy of the
                             list, version bump and release plan, past releases
tests/e2e/                   browser tests: the site alone (smoke), with a simulated stream and server (live),
                             and every screen against axe-core's rules (accessibility)
tests/fixtures/              a sample channel list with made-up links
.github/workflows/           checks.yml (shared), ci.yml, deploy.yml, deploy-worker.yml,
                             check-links.yml, warnings.yml, uptime.yml
```

## Branches

- `dev`: all work lands here, and CI checks every push.
- `master`: the live site. It moves only on a release, by fast-forwarding to `dev`.

## Deploying and versions

Every push to `master` runs all checks and publishes the site to GitHub Pages
(`.github/workflows/deploy.yml`). When the version in `package.json` is new, the same run
tags the commit and publishes a GitHub release with its CHANGELOG notes; see
[the releases](https://github.com/matan0810/live-video/releases). The version is shown in
the about window. In the repository settings, under Pages, the source must
be **GitHub Actions**. The Worker is deployed by its own workflow
(`.github/workflows/deploy-worker.yml`), described above.

See [CLAUDE.md](CLAUDE.md) for the working procedure, [SECURITY.md](SECURITY.md) for what
is stored and protected, and [CHANGELOG.md](CHANGELOG.md) for what changed.
