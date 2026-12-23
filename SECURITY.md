# Security

What there is to protect, what the site stores and talks to, and how each threat is answered.
Update it whenever any of these change (CLAUDE.md, section 3, "Record").

## What is stored

- **In each viewer's browser:** the last channel, favourites, their own channels, the
  last channel list it got, the moment being watched on channels they rewound (for up to 12
  hours), the channels in multi-view, and a saved copy of the site's own files (`public/sw.js`: the page,
  its scripts, styles, fonts, icons and logos), so it opens at once. The saved copy holds
  nothing from other hosts: no video, nothing from the Worker. Nothing about a viewer is
  sent anywhere unless they file a report.
- **In the Worker's storage (Cloudflare KV):** the channel list, when it was saved, and its previous version,
  and viewer reports: channel, reason, optional note, optional suggested link and the time.
  Each report is its own entry and deletes itself after 90 days; the admin sees the newest 200. There are no accounts and no viewer identifiers.
  The latest daily link check (channels, their public stream links and what was found),
  written by the Check links workflow and readable only through the admin API. The
  workflow gets the Cloudflare secrets in its saving steps only, not in the step that
  fetches streams, and the admin area validates what it reads before showing it.
- **Addresses:** a login attempt stores a salted hash of the sender's address as a
  rate-limit counter, which expires after 15 minutes. Per-minute limits (logins, reports,
  link searches) use Cloudflare's rate limiter, which keeps a salted hash in memory and
  stores nothing. Raw addresses are never stored.
- **Signing in:** whoever signs in has their address, whether they are an admin and a session
  token in their own browser. The Worker stores no users: the token itself carries Google's
  account identifier and the address, signed. The admins' addresses are a Cloudflare secret
  (`ADMIN_EMAILS`). `public/privacy.html` tells viewers this; keep the two in step.
- **Worker logs (Cloudflare Workers Logs):** one line per request with its method, path,
  status and duration, plus error messages. No addresses, tokens, queries or bodies.
  Cloudflare's automatic request log, which would include headers, is turned off. Logs
  are kept for Cloudflare's retention period (a few days on the free plan).

Keys in each viewer's browser (`localStorage`), each parsed and checked when read back, never
cast: `live-video:active-channel`, `:favorites`, `:custom-channels`, `:collapsed-sections`,
`:language`, `:theme`, `:list-layout`, `:big-screen`, `:resume-age` (the setting), `:channel-list`, `:logo-tints`, `:resume`, `:multi-view`, and `:account` when signed in. In `sessionStorage`, while at Google: `:sign-in-from`.

## Hosts

| Host                                                            | Why                                                                                            | Who                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------- |
| `matan0810.github.io`                                           | The site itself (GitHub Pages)                                                                 | every viewer                    |
| `accounts.google.com`, `oauth2.googleapis.com`                  | Signing in: the page the viewer goes to, and the Worker's question who signed in               | viewers who sign in, the Worker |
| The Worker (`live-video-api…workers.dev`)                       | The channel list, reports, the admin API                                                       | every viewer                    |
| Stream hosts (any https)                                        | The channels' video and the radio stations' audio; viewers can add channels of their own       | every viewer                    |
| `mass.mako.co.il`                                               | A playback ticket for `mako:` links (N12)                                                      | those watching                  |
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

- **Admin API:** every admin endpoint asks, on each request, for a session whose address is on
  `ADMIN_EMAILS`. Taking an address off the list (and running Deploy Worker) ends that admin's
  access at once.
- **Signing in with Google** (`worker/src/googleSignIn.ts`): OpenID Connect's code flow with
  state, nonce and PKCE, tied to the browser by a ten-minute cookie on the Worker's own address
  that scripts cannot read. Only the account's address is asked for, and Google must have
  verified it. The site gets a code in the address's `#` part that lives one minute and buys
  only a session, and removes it from the address once read. Five tries per address per minute.
- **Sessions** last 30 days and are signed with the Google client's secret, so a new client
  secret signs everyone out. Signatures are compared in constant time.
- **Input:** channel lists and reports are validated on the Worker against the same rules
  as the site (`shared/`). Stream links must be https. Report text is length-limited and
  stripped of control and text-reordering characters, and is rendered as plain text.
  Request bodies are size-capped.
- **On now:** thirty requests per address per minute, and only for a closed list of stations,
  so the Worker cannot be made to fetch an address of a caller's choosing.
- **Reports:** three per address per minute. The limit writes nothing to KV, so a flood of
  requests cannot use up KV's daily write allowance, which the admin's saves need.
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

| Threat                                      | Answer                                                                                                      | Checked by                                                                   |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Script injection (XSS)                      | Viewer and channel text rendered as React text; CSP allows only the site's scripts; Trusted Types on        | e2e: CSP present, no violations; unit (`trustedTypes.test.ts`)               |
| A forged or stolen session                  | Signed tokens, 30-day expiry, all revoked by a new client secret                                            | unit (`googleSignIn.test.ts`; `index.test.ts`: every admin endpoint refuses) |
| A viewer reaching the admin area            | The list of admins is checked on the Worker on every request, never taken from the site                     | unit (`index.test.ts`, `googleSignIn.test.ts`)                               |
| A malicious channel list or report          | Validated against closed lists, lengths capped, links https only                                            | unit (`parseChannels.test.ts`, `reports.test.ts`, `index.test.ts`)           |
| A forged or replayed Google sign-in         | State, nonce and PKCE; issuer, audience, expiry and verified address checked; one-minute code               | unit (`googleSignIn.test.ts`)                                                |
| A flood of reports                          | Three per address per minute, counted without writing to KV                                                 | unit (`index.test.ts`)                                                       |
| The Worker used to fetch any address        | "On now" takes a station id from a closed list; the addresses are in the code or the admin's list           | unit (`index.test.ts`, `nowPlaying.test.ts`)                                 |
| Hostile text in a feed or a stream          | Read as plain text, cleaned and shown as React text; recordings must be https                               | unit (`xmlText.test.ts`, `episodes.test.ts`)                                 |
| The Worker used to fetch arbitrary pages    | Admin only, https only, time, size and daily browser limits                                                 | unit (`index.test.ts`: link finder)                                          |
| Tampered data on the device or from the API | Parsed and checked; a bad value means the default                                                           | unit (`customChannels`, `resumePositions`, `linkStatus`, `savedList` tests)  |
| A logo that runs script                     | Every logo file is a real image; an SVG has no scripts or outside references                                | unit (`scripts/logoFiles.test.ts`)                                           |
| A compromised dependency                    | Few runtime dependencies; `npm audit` blocks high advisories; no install scripts (`.npmrc`)                 | CI                                                                           |
| A compromised workflow step                 | Least permissions per workflow; checkouts keep no token; Cloudflare secrets only in the steps that use them | review                                                                       |
| A forged release                            | Releases only from the deploy workflow; version, commit and date checked                                    | unit (`scripts/changelog.test.ts`)                                           |

Downloads: the site offers none, so file-name and CSV-formula rules do not apply.

## Known limits, accepted

- The admin area is as safe as the admins' Google accounts: turn on two-step verification there.
- Rate limits are approximate (Cloudflare's limiter counts per location, and KV is eventually
  consistent), and they key on the address Cloudflare reports. They slow abuse down; they do not make it impossible.
- The CORS allowlist stops other websites from using the API in a browser. It does not
  stop direct requests, so reports can still be sent by scripts, within the rate limit.
- The session token lives in browser storage: anyone with access to an unlocked browser
  profile can use it until it expires. Signing out removes it from that browser; it does not
  cancel a copy taken before.
- Channel logos are stored with the site (`public/logos`). A logo added with an address
  on another host loads from there, and that host sees the viewer's address, until
  the file is added to the site. A test holds every stored logo to being a real image by its
  content, at most 300 KB, and an SVG to having no scripts, event handlers or outside
  references, since one opened directly would run on the site's origin.
- To play N12 the browser asks `mass.mako.co.il` for a playback ticket. The request
  carries only the stream path, nothing about the viewer.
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
  `localStorage`. A custom domain would give the site an origin of its own.

## Repository settings

Recommended, set by the owner on GitHub (Settings of the repository): Dependabot alerts and
security updates, secret scanning with push protection and CodeQL default setup (under
"Advanced Security"); a ruleset that blocks force pushes and deletion on `master` and `dev`
(under "Rules"); and read-only workflow permissions (under "Actions", "General"), since every
workflow that writes asks for it itself.

## Reporting

Open an issue on the repository, or tell the owner directly.
