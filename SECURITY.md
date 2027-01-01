# Security

What there is to protect, what the site stores and talks to, and how each threat is answered.
Update it whenever any of these change (CLAUDE.md, section 3, "Record").

## What is stored

- **In each viewer's browser:** the last channel, favourites, their own channels, the
  last channel list it got, the moment being watched on channels they rewound (for up to 12
  hours), the channels in multi-view, and a saved copy of the site's own files (`public/sw.js`: the page,
  its scripts, styles, fonts, icons and logos), so it opens at once. The saved copy holds
  nothing from other hosts: no video, nothing from the Worker. Nothing about a viewer is
  sent anywhere unless they file a report or sign in and set sources of their own (below).
- **In the Worker's storage (Cloudflare KV):** the channel list, when it was saved, and its previous version,
  and viewer reports: channel, reason, optional note, optional suggested link and the time.
  Each report is its own entry and deletes itself after 90 days; the admin sees the newest 200. Nothing in them says who sent them.
  The latest daily link check (channels, their public stream links and what was found),
  written by the Check links workflow and readable only through the admin API. The
  workflow gets the Cloudflare secrets in its saving steps only, not in the step that
  fetches streams, and the admin area validates what it reads before showing it.
- **Addresses:** the link finder's daily limit stores a keyed hash of the admin's address, for a
  day. Per-minute limits (signing in, reports, link searches, songs on now, counting use, saving personal sources) use Cloudflare's rate
  limiter, which keeps a keyed hash in memory and stores nothing. Raw addresses are never stored.
- **Accounts (Cloudflare D1, `worker/migrations/`):** for whoever signs in, the keyed hash of
  Google's id with when the account was made and last used, and the keyed hash of each session's
  token. No name, no address, no picture: the first name crosses to the site sealed in the one-time
  code. The browser keeps the token, the first name, the account's code and whether it is an admin.
  Every ten minutes the Worker deletes what has had its time (`worker/src/cleanup.ts`): sign-ins
  under way after 10 minutes, codes after 2, sessions after a year, accounts unused for 8 years, except an admin's (`ADMIN_USERS`).
- **Personal sources (D1, table `user_sources`):** only for a signed-in person who set some: links of
  their own by channel id, the address of a server of theirs, and its access key. The key is encrypted
  (AES-GCM, a new nonce each time, a key derived from `ACCOUNT_PEPPER` for that account alone;
  `worker/src/seal.ts`); the links and the address are not. Given back to that account only; no admin
  screen shows them. In the browser they are in memory alone, never in `localStorage`. Kept until
  changed, and deleted with the account, also when it is deleted for being idle.
- **Failures (D1):** how many requests a day failed through the server's own fault. A number per
  day, for 30 days, with nothing of what was asked or by whom (`worker/src/failures.ts`).
- **Reports sent today (D1, table `reports_sent`):** one number for everyone together, for the daily
  limit, deleted once the day is over. Nothing of what was sent or by whom.
- **Use (D1, table `uses`):** for each day and each thing in `USES` (`shared/usage.ts`), how many
  devices. The site sends the thing's name alone, with no session, and never a channel; the server
  adds one to the day's sum and keeps nothing else. 400 days; read by admins only. Deleting an
  account changes nothing in it. Not sent by an admin's browser, or by one that asks not to be
  followed (`src/usage/`).
- **The admin's message to everyone (D1, table `site_message`):** its words and when it ends; public,
  and deleted when its time is over or an admin takes it down.
- **The admin log (D1):** when, what and to what: a channel's name, or the first eight characters
  of a handled report's random id; a message put up or taken down is noted without its words. No account, name or address, by the owner's decision, so
  deleting an account changes nothing in it. A year or 1,000 lines; read by admins only
  (`worker/src/adminLog.ts`).
- **The key** of every keyed hash is the Worker secret `ACCOUNT_PEPPER`, made by the deploy once
  and never replaced: a new one would orphan every account. Without it the Worker refuses to sign
  anyone in.
- `public/privacy.html` tells viewers all this; keep the two in step, and have the owner approve
  its words.
- **Worker logs (Cloudflare Workers Logs):** one line per request with its method, path,
  status and duration, plus error messages. No addresses, tokens, queries or bodies.
  Cloudflare's automatic request log, which would include headers, is turned off. Logs
  are kept for Cloudflare's retention period (a few days on the free plan).

Keys in each viewer's browser (`localStorage`), each parsed and checked when read back, never
cast: `live-video:active-channel`, `:favorites`, `:custom-channels`, `:collapsed-sections`,
`:language`, `:theme`, `:list-layout`, `:show-unavailable`, `:big-screen`, `:resume-age` (the setting), `:channel-list`, `:logo-tints`, `:resume`, `:multi-view`, `:counted` (which things this device already told today, to tell each once), `:closed-message` (the end time of the message the viewer closed), and `:account` when signed in. While at Google, also `:sign-in`: the browser's one-time secret and where to return to.
In `sessionStorage`, so gone with the tab: `:unsaved-channels`, an admin's edits to the channel list until they are saved.

## What the public issues say

The repository is public, and so is every issue and workflow log. The daily warnings
(`scripts/warn.ts`) and the weekly check that the site is up (`scripts/uptime.ts`) say a dry signal
only: a share of the free allowance, how many requests failed, how many reports came in, which
part does not answer. New reports are counted by the names of their storage keys, which hold a
time; the reports are not opened. No viewer's text, channel, address or id goes in, and the functions that write the
words are handed numbers alone (`scripts/warnings.ts`).

## Hosts

| Host                                                            | Why                                                                                            | Who                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------- |
| `matan0810.github.io`                                           | The site itself (GitHub Pages)                                                                 | every viewer                    |
| `accounts.google.com`, `oauth2.googleapis.com`                  | Signing in: the page the viewer goes to, and the Worker's question who signed in               | viewers who sign in, the Worker |
| The Worker (`live-video-api…workers.dev`)                       | The channel list, the message to everyone, reports, counting use, the admin API                | every viewer                    |
| Stream hosts (any https)                                        | The channels' video and the radio stations' audio; viewers can add channels of their own       | every viewer                    |
| A person's own source server (any https)                        | Links for channels; gets the access key they gave, their address and browser details           | whoever signed in and set one   |
| `www.omnycontent.com`, `traffic.omny.fm` and its delivery hosts | Stations' recorded programmes: the feeds when the list is opened, the audio when one is played | viewers who open them           |
| `glzxml.blob.core.windows.net` and listed radio streams         | The song on now, read by the Worker; the viewer's address is not passed on                     | the Worker                      |
| Logo hosts                                                      | Only for a logo given as an outside address (Known limits)                                     | every viewer                    |
| `iptv-org.github.io`                                            | The public stream directory, for the link finder                                               | the admin only                  |
| Cloudflare Browser Run, pages being searched                    | The link finder, from the Worker                                                               | the admin only                  |

The Content Security Policy (`vite.config.ts`) holds the site to this: scripts, styles and
fonts from the site only, no inline script, Trusted Types refusing any HTML written from
code (`src/trustedTypes.ts`). Video, playlists, requests and images may go to any https host,
because stream and logo hosts are not a closed list. A new kind of host needs a reason, a
change to the policy and a line here.

## What is protected

- **Admin API:** every admin endpoint asks, on each request, for a session of an account whose code
  is in `ADMIN_USERS`. A code opens nothing by itself. Taking one off the list (and running Deploy
  Worker) ends that admin's access.
- **Signing in with Google** (`worker/src/googleSignIn.ts`): OpenID Connect's code flow with
  state, nonce and PKCE, asking for the basic profile only. The browser that starts keeps a random
  secret and sends only its hash; the one-time code that comes back, in the address's `#` part,
  opens a session only together with that secret, once, within two minutes. So a link with someone
  else's code signs nobody in. Five starts and five tries per address per minute.
- **Sessions** are random tokens, kept on the server as keyed hashes. Signing out ends one there,
  and deleting the account ends all of them.
- **Answers** of the Worker may not be kept by the browser (`no-store`), except the three that are
  the same for everyone: the channel list, the song on now and the message.
- **Personal sources** (`/me/sources`): read and saved only with a session, for its own account, at most
  twenty saves per address per minute. The Worker checks and keeps them and never fetches any of
  them; the browser asks the person's server itself, without cookies or the page's address, sends the key to that address alone, and
  follows no redirect. What it answers is checked like any outside data.
- **Input:** channel lists and reports are validated on the Worker against the same rules
  as the site (`shared/`). Stream links must be https. Report text is length-limited and
  stripped of control and text-reordering characters, and is rendered as plain text.
  Request bodies must be declared as JSON, so that another site cannot have a browser send one
  unasked, are size-capped, and a field the server does not know is refused. Every limit
  is in `shared/limits.ts`; a refusal for asking too often says when to try again (`Retry-After`).
- **On now:** thirty requests per address per minute, and only for a closed list of stations,
  so the Worker cannot be made to fetch an address of a caller's choosing.
- **Reports:** three per address per minute, and a daily limit for everyone together
  (`REPORTS_PER_DAY`), so that not even many addresses can use up KV's daily write allowance, which
  the admin's saves need. Neither limit writes to KV. A flood can fill the day, and then nobody's
  report gets through until the next one.
- **Link finder:** only a signed-in admin can make the Worker fetch a web page. It accepts
  https addresses only, gives up after 10 seconds, reads at most 2 MB per page, follows at
  most three embedded players, and allows ten searches a minute. When a page holds no link,
  the Worker may open it in Cloudflare Browser Run for up to 25 seconds, at most 15
  times a day, recording only the addresses of HLS playlists the page requests. The
  browser identifies itself as automated; sites that refuse automated browsers are not
  worked around.
- **Bookmark:** the admin area's bookmark runs only when the admin clicks it, in their own
  browser on the page they are viewing. It reads the addresses of https HLS playlists that
  page loaded and opens the admin area with them in the address's `#` part, which browsers
  never send to a server. The admin area accepts at most 20 such links, validates each, and
  removes them from the address once read.
- **Browsers:** the API answers cross-origin requests only for the origins listed in
  `ALLOWED_ORIGINS` (`worker/wrangler.jsonc`).

## Threats and what answers them

| Threat                                                                    | Answer                                                                                                                                         | Checked by                                                                   |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Script injection (XSS)                                                    | Viewer and channel text rendered as React text; CSP allows only the site's scripts; Trusted Types on                                           | e2e: CSP present, no violations; unit (`trustedTypes.test.ts`)               |
| A forged or stolen session                                                | Random tokens kept as keyed hashes; ended by signing out or deleting the account; a year at most                                               | unit (`googleSignIn.test.ts`; `index.test.ts`: every admin endpoint refuses) |
| A viewer reaching the admin area                                          | The list of admins is checked on the Worker on every request, never taken from the site                                                        | unit (`index.test.ts`, `googleSignIn.test.ts`)                               |
| A malicious channel list or report                                        | Validated against closed lists, lengths capped, links https only                                                                               | unit (`parseChannels.test.ts`, `reports.test.ts`, `index.test.ts`)           |
| A forged or replayed Google sign-in, or a link with another person's code | State, nonce and PKCE; issuer, audience and expiry checked; a two-minute code tied to the browser's secret                                     | unit (`googleSignIn.test.ts`)                                                |
| The database read by someone else                                         | Keyed hashes and times; of personal sources, the access key is encrypted. The Worker's key is not in it                                        | unit (`googleSignIn.test.ts`: nothing kept in clear; `sources.test.ts`)      |
| One person reading or changing another's sources                          | The account comes from the session, never from the request                                                                                     | unit (`sources.test.ts`)                                                     |
| A hostile answer of a personal server                                     | Parsed against the same limits; https only; one wrong link refuses it all; given links are only played                                         | unit (`provider.test.ts`, `userSources.test.ts`)                             |
| A server's access key reaching another host                               | No redirects; a new address on another host needs the key typed again; never in `localStorage` or a log                                        | unit (`provider.test.ts`); e2e (`live.mjs`)                                  |
| A flood of reports                                                        | Three per address per minute and a daily limit for everyone, both counted without writing to KV                                                | unit (`index.test.ts`)                                                       |
| A flood of counted uses                                                   | Thirty per address per minute, and a daily limit for everyone past which nothing is written; the sums can be inflated, so they are an estimate | unit (`index.test.ts`)                                                       |
| Learning from the counts who watched what                                 | Sums by day of a closed list, with no channel, account, address or device in the request's body or the table                                   | unit (`index.test.ts`); e2e (`live.mjs`)                                     |
| A request with fields of its own, or one too large                        | Unknown fields and oversized bodies refused; the answer does not repeat what was sent                                                          | unit (`index.test.ts`, `limits.test.ts`)                                     |
| Something private in a public issue                                       | The warnings are made of numbers alone; no address or id in the log                                                                            | unit (`warnings.test.ts`)                                                    |
| The Worker used to fetch any address                                      | "On now" takes a station id from a closed list; the addresses are in the code or the admin's list                                              | unit (`index.test.ts`, `nowPlaying.test.ts`)                                 |
| Hostile text in a feed or a stream                                        | Read as plain text, cleaned and shown as React text; recordings must be https                                                                  | unit (`xmlText.test.ts`, `episodes.test.ts`)                                 |
| The Worker used to fetch arbitrary pages                                  | Admin only, https only, time, size and daily browser limits                                                                                    | unit (`index.test.ts`: link finder)                                          |
| Tampered data on the device or from the API                               | Parsed and checked; a bad value means the default                                                                                              | unit (`customChannels`, `resumePositions`, `linkStatus`, `savedList` tests)  |
| A logo that runs script                                                   | Every logo file is a real image; an SVG has no scripts or outside references                                                                   | unit (`scripts/logoFiles.test.ts`)                                           |
| A compromised dependency                                                  | Few runtime dependencies; `npm audit` blocks high advisories; no install scripts (`.npmrc`)                                                    | CI                                                                           |
| A compromised workflow step                                               | Least permissions per workflow; checkouts keep no token; Cloudflare secrets only in the steps that use them                                    | review                                                                       |
| A forged release                                                          | Releases only from the deploy workflow; version, commit and date checked                                                                       | unit (`scripts/changelog.test.ts`)                                           |

Downloads: the site offers none, so file-name and CSV-formula rules do not apply.

## Known limits, accepted

- The admin area is as safe as the admins' Google accounts: turn on two-step verification there.
- Rate limits are approximate (Cloudflare's limiter counts per location, and KV is eventually
  consistent), and they key on the address Cloudflare reports. They slow abuse down; they do not make it impossible.
- The CORS allowlist stops other websites from using the API in a browser. It does not
  stop direct requests, so reports can still be sent by scripts, within the rate limit.
- The session token lives in browser storage: anyone with access to an unlocked browser
  profile can use it until it is signed out or expires.
- Channel logos are stored with the site (`public/logos`). A logo added with an address
  on another host loads from there, and that host sees the viewer's address, until
  the file is added to the site. A test holds every stored logo to being a real image by its
  content, at most 300 KB, and an SVG to having no scripts, event handlers or outside
  references, since one opened directly would run on the site's origin.
- Streams come from third parties. The site plays them as they are and has no control over
  their content or availability.
- The channel list is public: every viewer's browser gets it, from the Worker and from the copy
  published with the site. Keeping it out of the code does not make its links secret, and
  lists from before 2.20.0 remain in the git history.
- GitHub Pages sends no headers, so the policy is a `<meta>` tag and cannot forbid framing.
- The policy lets video, requests and images reach any https host (stream and logo hosts are
  not a closed list), so it guards against foreign scripts, not against a request leaving
  the site.
- Every Pages project of an account shares one origin (`matan0810.github.io`), and with it
  `localStorage`. A custom domain would give the site an origin of its own. A script on another of the
  owner's sites there could take the session token and with it read the personal sources, the access key
  included, so such a key should open only what its owner can take back.

## Repository settings

Recommended, set by the owner on GitHub (Settings of the repository): Dependabot alerts and
security updates, secret scanning with push protection and CodeQL default setup (under
"Advanced Security"); a ruleset that blocks force pushes and deletion on `master` and `dev`
(under "Rules"); and read-only workflow permissions (under "Actions", "General"), since every
workflow that writes asks for it itself.

## Reporting

Open an issue on the repository, or tell the owner directly.
