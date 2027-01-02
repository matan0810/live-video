# OnAir: design

What the site is, how it looks and the rules each part follows. Code, tests and this file
change together: a change to a rule, a number or a behaviour updates the section here.

## 1. Scope

| In                                                           | Out                                                   |
| ------------------------------------------------------------ | ----------------------------------------------------- |
| Live news channels and radio, Israeli and international      | Recorded video, programme schedules                   |
| Rewind, over what the stream keeps or was already watched    | Recording or downloading video                        |
| Hebrew (right to left), English, Russian and French          | Other interface languages                             |
| Favourites and the viewer's own channels, kept on the device | Comments, anything shared between viewers             |
| Signing in, for the admins and for links of one's own        | A login wall, channels only some may see              |
| One owner who edits channels in an admin area                | More than one admin, roles                            |
| Viewer reports of broken channels                            | Replies to viewers                                    |
| Official free streams only                                   | Pirate re-broadcasts, getting around a host's refusal |
| A personal site (`noindex`)                                  | Search engines, analytics, ads                        |

## 2. Look

Quiet and made for watching: the video is the brightest thing on the page.

- **Colour.** Near-black surfaces, light text, and one accent, red `#ff4654`
  (`--color-accent` in `src/styles/global.css`), used for "live", the active channel, the
  timeline's fill and, a shade darker (`--color-accent-fill`), primary buttons. Nothing else is red: a marked favourite's star is amber
  (`--color-favorite`).
- **Light and dark.** The look follows the device (light or dark) unless the viewer picks
  one in the settings; the choice is kept on the device and applied before the first paint.
  The light look has the same tokens with light values (accent `#cf2636`, a darker red that
  reads on every light surface). The player and the multi-view grid stay dark in both
  (`data-surface="dark"`): pictures look best on black, and its controls are drawn over
  video. The shadow around the player follows the page; on a phone, where the video runs
  edge to edge, there is none.
- **Light around the picture.** A soft glow in the main colour of the channel's logo (the
  tiles' own tint), changing with the channel: around the player on a computer, on the row
  under the picture on a phone. It never touches the picture. A black and white logo has no
  glow, and neither does multi-view. A radio station's card takes the same colour.
- **Symbols before words** (the owner, 2027-01-02). A logo, a symbol or a coloured dot says it wherever it is understood by itself; words come where it is not, short and as people speak. Nothing explains what the screen can show. A symbol alone still has a name for screen readers. **Text about a button shows the button's own symbol beside it**, the same one from `src/components/icons.tsx`, and never describes it ("the squares button under the player"): the tips in the about window are the model (the owner's standard, 2027-01-02).
- **Start screen.** The site returns to the channel last watched, waiting to be played, so the empty
  player is seen on a first visit. It says what the site is, in the about window's words (Google
  asks this of the home page of a site that signs in with it), and offers four channels to start from, one tap away: the
  favourites, then the leading channels in the interface's language, only ones with a link
  (`src/channels/startPicks.ts`).
- **Readable by everyone.** Every text has a contrast of at least 4.5 to 1 with what is behind it,
  in both looks; a channel that is unavailable has a dimmed logo and a muted name, never a faint one.
  `npm run e2e:a11y` holds every screen to this and to the rest of axe-core's rules, down to a
  window 320px wide.
- **Type.** Heebo (variable), bundled with the site: no font host.
- **Channel tiles.** A logo sits on a light card tinted with the logo's own main colour
  (`src/channels/logoTint.ts`), so the list is not a column of white squares; a channel
  without a logo shows its short label on a colour derived from its id. A small language
  tag (AR, RU, FR…) appears only when the channel's language differs from its section's.
- **Direction.** Layout follows the reading direction through logical CSS properties. The
  player's control bar and timeline are the exception: they run left to right in both
  languages, as in nearly every video player, so the skip buttons agree with the timeline;
  their labels stay in the site's language.
- **Restraint.** A control earns its place only if it cannot be a default (CLAUDE.md).
- **What is pressed answers**, at once and in one way across the site: its background lightens a
  little (darkens in the light look), by finger and by mouse alike; a logo that is a button by itself
  dims. No movement. The player's large buttons shrink a little instead, over the picture.
- **No page of how to use, and no first-visit guide** (the owner, 2026-12-30): the screens explain
  themselves, and the about window holds the few tips, each beside the symbol of its button, and the keyboard shortcuts.

- **A button for each thing in the header** (the owner, 2027-01-02, in place of one menu for all).
  Beside the site's name, each one press away: the admin area (a shield, for an admin alone), the
  settings (a gear), and last the account: the first letter of whoever is signed in, whose menu
  has the account's code (a press copies it) and signing out, or a figure that signs in. What is
  not one of these belongs inside one of them.
- **Settings.** A window of framed groups, a line for each setting, its name at the start and its
  control at the end: a switch for on or off, choices side by side for two or three, the device's
  own drop-down list for more. **Display:** language (each by its own name), look (auto, which
  follows the device / light / dark), the channel list (rows / logos), unavailable channels (off), TV mode. **Watching:** how
  long a place in a broadcast is kept, and for whoever is signed in links of their own (section 4). **OnAir:** about and privacy. Last, small and grey, and only
  for whoever is signed in: "Delete account". Settings are kept on the device.
  About, privacy and the window of one's own links open over the settings, with an arrow back to them: the X (or the shade) closes
  both, and Escape or the phone's Back goes back one step.
- **TV mode** (the "big screen" layout in the code). For a TV seen from across the room (the setting, or B): the channel list
  is hidden, the player is centred and sized so the TV / Radio tabs and a large channel
  bar (the open tab's channels, 72px logos, names on up to two lines) fit under it on the
  screen. The bar shows before any channel is chosen too, so TV mode alone is enough to
  reach every channel and station. Every rem-based size is a quarter larger. Phones can turn it on too, though they gain little.
- **Remote control.** A television's own browser (told by its name, `isTvBrowser`) starts in TV
  mode. The remote's arrows work as a keyboard's: ↑ ↓ and the channel keys switch channel,
  ← → skip where rewind is offered. OK opens the guide on the channel playing; there the
  arrows move, OK plays and Back closes. On the start screen the first channel is ready for
  OK. Key names differ between makers and are told apart in `src/keyName.ts`. Where the
  browser counts 760 pixels of height or fewer, the bar under the player gives its room to the
  picture. Browsers that show a pointer instead of sending arrows use the site as with a mouse.
- **Share card.** A link to the site shows a card in chats (WhatsApp, Telegram):
  `public/og-image.png`, 1200×630, dark, the app icon beside "OnAir" and "ערוצי חדשות ותחנות
  רדיו / בשידור חי, במקום אחד" with the red dot. No channel logos: the card must not look
  endorsed by the broadcasters. The tags come from `vite.config.ts` (one address, one
  description); the icon is unchanged.
- **About.** "אודות" in the settings opens a short
  welcome: what the site is, a few tips, the keyboard shortcuts (not on touch screens) and the
  version.
  It never opens by itself. Where the browser offers installing the site as an app (Chrome),
  it has an Install button; on an iPhone it says how (Share, then Add to Home Screen); once
  installed, neither shows.

- **A page that breaks** while it is drawn, or a part of the site that did not load, is a message
  and two buttons: load again, or go to the start page. The second forgets the channel that was
  open, since it may be what broke; favourites, own channels and settings stay. Nothing is
  reported anywhere.

## 3. Channel list

- **Two tabs, TV and Radio**, above the search: underlined, as in YouTube. They never mix:
  each tab has its own sections, favourites and search ("Search stations" on Radio). The
  list opens on the tab of the channel last watched, or the one a shared link opens.
- **Sections**, in this order: favourites (when there are any), the viewer's own channels,
  Israel, English, Arabic, a section for each language with three channels or
  more (`src/channels/languageSections.ts`), Other languages, Parliaments (always starts folded;
  the Knesset channel stays in Israel). Between sittings a parliament shows its own card. Language sections start folded,
  so a longer list stays short; the one in the interface's own language comes first among
  them and starts open. Radio languages stay together. A section folds from its heading,
  and the choice is remembered; a folded section shows how many channels it holds.
  A button at the end of the tabs' line folds every section of the open tab; when all are
  folded it opens them.
- **Two layouts**, chosen in the settings and kept on the device: **rows** (the default), a
  line for each channel with its star, and **logos**, a wall of large logos with the name
  under each, four across on a phone and three beside the player. On the wall the star (and
  removing an own channel) shows on the logo's corner under a mouse; on touch it is only
  under the player, so a tap on a logo always plays it.
- **Search**, a box above the list ("/" jumps to it): matches either name, the short label
  or the id, ignoring case, spaces, accents and Hebrew vowel marks. From three letters it also
  matches the start of the channel's country, area or language ("Iran", "north", "Russian"),
  in the interface language, by the browser's own names plus a few everyday ones
  (`src/channels/placeNames.ts`). This is instead of a region filter; every section opens
  while searching, Enter plays the first channel found and Escape clears it.
- **Place** (`place` in the channel list, a closed list in `shared/channels/places.ts`): the
  country a channel broadcasts from or, when it is made for one other country (the Persian
  channels), that one; for a local station, its part of Israel.
- **Names.** Hebrew shows a channel's own name; the other languages show its English name, and
  a channel in the viewer's language by its own name.
- **Order within a section** is by importance, as the owner sets it in the list.
  Al Jazeera (English and Arabic) is at the bottom of its section by the owner's choice.
- **Unavailable.** A channel is marked "unavailable" when it failed to play in this visit,
  and from the start when it has no link at all. Those with no link are not listed, unless the
  setting "Unavailable channels" asks for them (off by default; the owner, 2026-12-31); a shared
  link still opens one. A channel that only failed to play stays: it may be back in a moment.
- **The viewer's own channel**, from the plus at the end of
  the tabs' line, which opens a form under the search: an https link
  (http is refused, since the browser would block it on an https page), an optional
  name (without one, the channel is named after the link's site) and a kind, TV or radio,
  which begins as the open tab and moves the list to the kind chosen. Own channels list
  under "My channels" in the TV tab, own stations under "My stations" in the Radio tab, and
  a station plays as radio. Enter or Ctrl+Enter (⌘+Enter) adds it. It is kept on the device.
- **Works only in part.** Better a picture without sound than nothing, as long as it says
  so. A channel may carry tags from a closed list (`limits` in the channel list, set in the
  admin area): no sound, low quality, HEVC only. HEVC is said ("not supported in this browser") only in a browser that cannot play it (`canPlayHevc` in `src/device.ts`): where it plays, a tag would be noise. The list shows
  the first, which says the most, beside an amber dot (`--color-warning`), in place of
  "playing now"; under the player, beside the name, all of them. Never over the picture:
  it would hide the broadcast and collide with the channel bar. "Unavailable" wins over
  both. Today: Fox News (its official preview stream, which has no sound) and ABC News (HEVC only).
- **Important channels are never deleted for lack of a link.** They stay in the list the
  owner edits, with an empty `sources` list (N12, Sky News), so a link can be added in
  the admin area. A channel the owner no longer wants is removed (Walla, TRT World).

## 4. Where the channel list comes from

- **One list, in the Worker's storage (KV).** It is edited in the admin area and reaches
  viewers within a minute, with no release. No channel links are kept in the code; the list
  in `tests/fixtures` is a sample with made-up links, for tests and local development.
- **Each browser keeps the last list it got** and opens with it, so a server that is down
  is not noticed by anyone who has been here before (`src/channels/refreshList.ts`).
- **Each deploy publishes a copy beside the site** (`channels.json` on the site's own
  address, made by `scripts/publish-list.ts`, never committed). It is for browsers that
  block the Worker's address (section 10) and for a first visit while the Worker is down.
  Such a browser sees a change to the list after the next deploy. The newer of the copy and
  the browser's own list wins; the Worker's answer beats both.
- **Nothing at all to show** (a first visit with no connection): the page says the list did
  not load, with a button to try again.
- **An empty list cannot be saved**, and the list before the last save is kept
  (`channels:previous`).
- **Logos are files of the site** (`public/logos`), since Wikimedia refuses hotlinked
  images: added to the code, released, then named in the admin area. A test checks that each
  is a real image, at most 300 KB, an SVG with no scripts or outside references. An outside
  address works too, but depends on that host.
- **Links of one's own** are only for whoever is signed in, and kept in their account
  (`src/sources/`); a guest sees nothing of this. There are two kinds: a link they give a channel of
  the list, and a server of theirs that gives links to any number of
  channels ([README](README.md), "A personal source server"). The order is the personal link, then the
  server's, then the site's: each is tried when the one before it does not play. A channel the site has no link
  for is listed once it has one of these. What is said of a channel that works only in part was
  said of the site's link, so it is not shown with another one first.
- **One line in the settings, "My links"**, under "Watching" (the owner, 2027-01-02), with the logos of up to two channels that have such a link. Its window shows the difference rather than explain it: the server is a frame with its address, a dot (connected or not) and refresh, and inside it the channels it gives links to; each link put in by hand stands outside it, with a link symbol. Pressing either opens it in place to change it or, by a bin that asks first, take it off. "Add" offers a link or a server; there is one server at most. Words come only when something is wrong. The player's bar has no button for any of this; the one other way in is in the message that a channel is unavailable.
- **The personal server** is asked by the browser itself as the site opens, by "refresh" in its
  window, and by itself (the owner, 2027-01-02): five minutes before its links end (sooner when they are short lived), and on coming back to the tab once they are over. While it does not answer it is asked after 1, 2, 5, 10 and then every 30 minutes, never more than once a minute; a key that was refused is not tried again by itself (`src/sources/renewal.ts`). Its links stay in memory until the time it gave and then go; no answer
  leaves those it gave before, and a refusal takes them back. The key is never shown again, and a new address on another host needs it typed anew.
- **What plays goes on** when other channels' links change: a channel starts over only when its own
  links did (`src/channels/keepLinks.ts`). Links that the personal server renewed, or that are over, do not stop it either: it plays on from the old one, and takes the new one when that stops (`src/player/isRenewal.ts`).
- **Versions.** A change to the list needs none. A change to the site's behaviour that viewers
  notice is a minor version (CLAUDE.md, section 7).

## 5. Player

Playback is ours (`src/player/useHlsPlayer.ts`, `playSources.ts`); Video.js 10 supplies the controls' state,
their auto-hiding, gestures and translated labels.

### Playing a channel

- **Only by a press** (the owner, 2026-12-29). Opening the site, a refresh and a shared link
  included, plays nothing and loads nothing of a stream: the channel waits with its logo, its
  name and a play button (`src/player/StartOverlay.tsx`). The button, Space, a click on the
  picture or the system's media controls play it; in TV mode the button is ready for the remote's
  OK. In multi-view one press plays them all. From the first press on, picking a channel or
  stepping to the next plays at once. While it waits, the list does not say "playing now".
- Links are tried in order; a link that fails before playing gives way to the next, and
  only when all have failed is the channel unavailable.
- A link that has not started within **20 seconds** counts as failed.
- hls.js loads after the page shows. Quality never exceeds what the player's size can
  show, with very dense phone screens counted as double density.
- **A link that has played** is kept through trouble: after a network drop it is retried
  after 1, 2, 4, 8, 15, 15 and 15 seconds, and at once when the device is back online.
  Video that does not move for **15 seconds** while it should is restarted; more than
  **two restarts in five minutes** and the link counts as broken.
- **A server that refuses** (HTTP 401, 403 or 429) is not asked again at that pace, since it may
  count or charge for every request (`SourceRounds` in `src/player/recovery.ts`): a link refused
  while it plays gets two retries, and then 1, 5 and 15 minutes pass before it is tried again, and
  after that only when the viewer asks. Meanwhile the channel's other links are tried as usual. The
  message says that the server refuses, with "try again now". A browser that plays HLS by itself,
  and a server that refuses without CORS headers, do not tell the reason, so there it stays 15 seconds.
- An unavailable channel is retried automatically every **15 seconds**, except a channel
  with no link and one whose format the browser cannot play (HEVC in most desktop
  browsers): those say so and wait.

### Controls

- Over the video, fading after a moment without movement and back on any movement or tap.
  On touch screens one tap shows them; a tap on the video while they show hides them.
- **Big button in the middle**: shown with the controls on touch screens, and while paused
  on any screen. 76 px, answering to a ring of 24 px around it, since a near miss would hide
  the controls instead.
- **Bottom bar**, left to right: play/pause, mute (with a volume slider on hover), the live
  button, skip back / forward 10 seconds (circular arrows with the number; on rewindable
  channels), a divider, then previous / next channel (up and down arrows), picture in
  picture, theatre mode (wide screens, where the list sits beside the player), full screen.
  Time moves sideways and channels move up and down, as the keys do: ← → and ↑ ↓.
  Under the video: the channel's logo and name, its star, multi-view, report and share.
- **A channel that fails** says so over the picture, with "try again now". Pressing it shows
  "Trying…" for 1.2 seconds, so a retry that fails at once still looks answered. The message
  keeps clear of the controls bar, whose shade lets taps through; only its buttons catch them.
- **Sound** (muted, volume) holds for the whole visit: across channels, TV and radio,
  theatre mode and TV mode. It is not stored, so a new visit starts with sound. A mute the
  browser imposes for autoplay is not taken as the viewer's choice, nor is multi-view's
  muting of the tiles not being heard.
- **"⋮" menu**, in the bar before picture in picture, for settings few viewers need, laid out
  as in YouTube: one row per setting with its current value, each opening its list of
  choices with a way back. With a mouse it is a small pop-up inside the player; on touch
  screens a sheet rises from the bottom of the screen over a dark backdrop, in full screen
  too. A row appears only when it offers a real choice, in this order:
  - **Captions** (off by default, and back off on every channel switch) on channels that
    carry them: subtitle tracks loaded by hls.js, or captions inside the video, with track
    languages shown as names in the site's language.
  - **Playback speed** (×0.5 to ×2) on channels with rewind: faster speeds only while
    behind live, back to normal on catching up with live and on every channel switch.
  - **Quality**, when the stream offers more than one height and hls.js plays it (Safari's
    own player chooses by itself): each height once, highest first, and "Auto (720p)"
    showing what plays now. Back to automatic on every channel switch.
  - **Sleep timer**, always: off, 15, 30, 60 or 90 minutes, then the player pauses. While
    it runs, a moon and the minutes left sit in the bar beside "⋮"; when it pauses the
    player, a line over the picture says so until it plays again. It keeps running across
    channel switches.

  On the smallest screens (≤ 360 px) picture in picture moves into it.
  When a channel cannot play, only previous / next channel and full
  screen remain. On phones (≤ 480 px) the skip buttons give way to the double tap, and on
  the smallest (≤ 360 px) picture in picture too, so the row never runs off the screen.

- **Live button**: the red dot first, beside the volume, as in YouTube, on a faint dark pill
  so it reads over a ticker; "Live" at the live edge (within **15 seconds** counts as live);
  otherwise "Back to live −1:23", and a tap returns, on any channel, rewindable or not.
  Phones show the time alone.
- **Rewind** is offered when there are at least **60 seconds** to go back over: what the stream
  keeps, or what was already watched since the channel was opened, which the browser still holds
  (`src/player/watchedPart.ts`; ten minutes at most, less when the browser needs the memory in a
  high quality; not where the browser plays HLS by itself). So nearly every channel offers it
  after a minute. Behind live or paused on a channel that keeps little, the player goes on
  loading up to live, up to the same ten minutes, so nothing is skipped. The timeline follows
  the stream's moving window (Video.js's own slider assumes history from zero) and seeks
  when the finger or mouse lets go.
- **Resume.** Watching behind live on a rewindable channel remembers the broadcast moment
  (every 5 seconds, on leaving the channel and on leaving the page). A refresh or a return
  to the channel seeks back to that moment if the stream still keeps it (10 seconds inside
  its window; what only the browser held is gone); otherwise, within 15 seconds of live, or after the kept time, it starts at
  live. The kept time is the viewer's setting (off, an hour, two hours, half a day; two
  hours until changed), in the settings window (`src/player/resumeSetting.ts`).
- **Skips show on the video**, YouTube style: arrows and the seconds on that side, rounded
  to five, adding up when repeated within 1.2 seconds. Jumps under 3 or over 65 seconds
  (the timeline, back to live) are not skips.
- **Gestures**: a click pauses, a double click is full screen; on touch, a double tap on
  the left or right half skips 10 seconds.
- **Keyboard**: Space play/pause, M mute, F full screen, P picture in picture, ← / → 10
  seconds (on rewindable channels only), ↑ / ↓ previous / next channel, 1–9 the first nine channels of the open tab, T theatre mode,
  R TV or radio, B TV mode, G channel guide, / search. Space presses a button reached with the
  keyboard; after a mouse click it stays play/pause. While a window is open the keys are its own.
- **Paused stays paused**: a channel the viewer (or the sleep timer) paused is still loaded again
  when its stream fails, but only the viewer starts it.
- **Full screen** is the player's frame, so the site's overlays stay. On phones it turns the
  picture sideways where the browser allows.
- **Channel guide.** Where the channel list is hidden (full screen, theatre and TV mode) the
  guide stands in for it: a wall of the open tab's logos beside the picture, with the TV /
  Radio tabs. The picture moves aside for it, so nothing of the broadcast is ever covered. It
  opens only on purpose: its button in the bar, G, or Enter. Picking a channel, Escape or G
  closes it. Moving the mouse over the picture opens nothing.
- **Peek.** Under a mouse or the keyboard's focus, the previous / next buttons show the logo
  and name of the channel they lead to.
- **Channel badge.** After a switch in those same views, the channel's logo and name show in
  the top corner for 2 seconds.
- **Stepping channels** (keys, full-screen buttons, lock screen) follows the list order,
  wraps around, and skips channels with no link.
- **Loudness levelling**: switching from a quiet channel to a loud one should not jump in
  volume. While hls.js plays a TV channel, its sound is measured (the speech's level, past
  silence and pauses) and turned gently towards one level (−27 dB, where most channels sit),
  at most 0.5 dB a quarter-second, within −12 to +9 dB, with a limiter against clipping. It
  starts after the viewer's first tap or key (browsers allow no audio processing before),
  measures past the viewer's own volume and never makes up for it, and pauses with the
  video. Not on radio stations streamed directly (their sound cannot be processed, and would
  go silent; radio has an element of its own), nor on iPhones and iPads, where playing on
  with the screen locked through Web Audio is not sure. Nothing to switch on or off.
- **Leaving the site** while a picture plays opens picture in picture, as YouTube does:
  Chrome on a computer on switching tab (it asks the viewer once), Safari through the
  video's `autopictureinpicture` attribute, Android from full screen (there it is the whole browser window made small, its message on leaving full screen included, and the owner keeps it, 2027-01-02; the button leaves full screen first and gets the picture alone). Radio just keeps
  playing. Closing the tab ends playback; no site can keep playing after that.
- **Lock screen and media keys** show the channel and its logo; previous / next switch
  channel.

### Radio

- **Stations** are channels in four radio groups (`shared/channels/types.ts`), shown only
  in the Radio tab as its sections: **National** (Galgalatz, Kan Bet, Galei Tzahal, Kan
  Gimel, then Kan's smaller stations), **Regional**, **Other languages** (Arabic, Russian;
  tagged) and **World** (BBC World Service and NPR, then news and talk stations: English first, then French, German and Spanish, tagged). BBC Radio 4 and 5 Live are not offered: the BBC keeps them to the UK. The two tabs share their words: "Other
  languages" in both, and "World" (not "abroad") for anything from outside Israel. Regional is listed under quiet subheadings by area (center, Jerusalem, Haifa, north, south), and
  stations of no certain area last, under "More stations". Within National and each area,
  stations are ordered by weekday listening in the TGI survey (July 2025 to June 2026);
  stations it does not report follow, the North's and the South's together. They came
  from a public catalog of Israeli stations (issue #12). Every station has a logo, stored with the
  site like the TV channels': the station's own site icon, its logo from Wikipedia, or from
  the OnlineRadioBox and myTuner directories. A logo that fails to load gives way to the
  station's frequency or short name.
- **Links** are HLS playlists (Kan) or plain audio streams (MP3 or AAC over Icecast), which
  the browser plays by itself: a link not ending in `.m3u8` is audio
  (`shared/channels/sources.ts`, `isHlsSource`).
- **The view**: in place of a picture, the station's tile large, its name, and a small red
  level meter that moves while it plays and rests when paused; while it connects, a small
  spinner and "Connecting…". Errors and their retry button show above the card. There is
  no big play button in the middle, which would cover the card; the bar has its own.
- **The bar** is the TV one without picture in picture, quality or multi-view, which need a
  picture; the sleep timer is there, and rewind only on an HLS stream. A
  plain audio stream never offers rewind, however the browser reports its range (Android
  Chrome reports it as endless).
- **On now.** Under the station's name, the song or programme it says is on, and the same on
  the lock screen. Only for stations known to send real text (`shared/nowPlaying.ts`); asked
  every 20 seconds while playing. A song disappears eight minutes after it started, because a
  talk station leaves its last one in place. Nothing is shown when nothing is known.
- **Recent programmes.** Stations that publish recordings (`src/programs/stationPrograms.ts`)
  have one folded line under the player. Opening it loads the newest ten, at most four from
  each programme. A chosen one opens the browser's own audio controls in its row. A recording
  and the live broadcast never sound together: starting one pauses the other; changing station
  ends the recording, and so does hiding the list (theatre, TV mode); the sleep timer pauses
  it too. The lock screen follows what is heard. While the list is open
  the player scrolls with the page instead of staying at the top, so the list's end is reachable.
- **Stepping** (↑ / ↓, the bar's buttons, the lock screen, 1–9 within the open tab) stays
  within the kind: radio to radio, TV to TV. Picking a station during multi-view ends it.

### Multi-view

- A button under the video, beside share and report, shows up to **four** channels at once
  on screens 600 px wide and up, and **two**, one above the other, on narrower ones (a
  phone). It is a view of its own, not a channel setting, so it is not in the "⋮" menu.
- Two places side by side until a third channel joins, then two by two; a free place says
  to pick a channel from the list.
- While it is open, a channel picked anywhere (the list, search, the keys) joins the grid
  and is heard; when the grid is full it takes the place of the channel being heard.
- Only one channel plays sound, outlined in red with a speaker by its name; a tap on another
  moves the sound there. Each channel can be enlarged back to the normal player, or removed.
  "Back to one channel" returns to the normal player with the heard channel.
- Each tile picks a quality to fit its own size. It is kept on the device, so a refresh
  returns to the same grid; a narrower screen shows fewer, keeping the heard one.

## 6. Admin area

At `#/admin`, a separate chunk viewers never download. It opens over the site, which stays under it
out of sight, with the minutes it can be rewound by. Only picture in picture plays on; sound with
nothing to see or stop it by pauses, and plays on from there on the way back (one the viewer paused
stays so). Going back (the arrow beside the title, or Back) finds the site as it was, with the list and the message as they
are now. The site's keys rest meanwhile.

- **Signing in.** One "Sign in", in the header's menu (section 2), for everyone, with a Google account; there are
  no passwords. The method is the one of all the owner's sites (`SERVER.md` in
  [project-template](https://github.com/matan0810/project-template), "Sign-in"). The one
  difference: where to return to is kept in the browser, since the bookmark's links are too long
  for an address. The admin area has the same button. Signing in gives a viewer
  links of their own (section 4), and the whole site works without it.
- **Deleting the account** follows the owner's one procedure for all their sites
  ([project-template#5](https://github.com/matan0810/project-template/issues/5)): from the last line of the settings, a window says
  what goes and what stays, Cancel has the focus, and the red button waits for a typed word.
- **The privacy page** (`public/privacy.html`) is linked from the foot of the site (not in TV
  mode), the settings, under every "Sign in with Google" button and the report window. A press
  opens its text in a window over the site, so what plays goes on: read from the page itself, in
  Hebrew on the Hebrew site and in English elsewhere, without the page's own links around it. The
  page stays at its address, for a new tab and for Google.
- **Admins** are accounts whose code is in the repository's variable `ADMIN_USERS`. Only they get
  the shield in the header. It is a shortcut: the Worker checks
  on every request. Another account at `#/admin` sees its own code, to give the owner.
- **A part of the site, not another one** (the owner, 2027-01-02): the site's own header, where an arrow
  back to the site and "אדמין" stand in place of its name and the shield, with the same settings
  (without what opens over the site) and account; the same cards, search field and red for what is
  chosen. No screen repeats its tab's name in a title, and what a screen does is in the screen.
- **Screens**, one at a time, so that nothing is buried under the channels: needs attention (where
  it opens), channels, add, and what is wanted now and then: the message, use, the system and the
  log. On a phone the first three are tabs at the bottom and the rest are under "עוד", each with a
  line on where it stands, its name in the header and the arrow leading back to "עוד" (the owner prefers the tabs at the bottom to the top, near the thumb); from 960px all are at the side. A tab takes the place of the one
  before it, while a channel or a screen under "עוד" is a step that the phone's Back undoes
  (`src/admin/adminPlace.ts`). Search, found links and scrolling stay as they were left.
- **Needs attention** (`src/admin/attention.ts`): one card per channel, the daily check's findings
  and viewers' reports together, with the buttons that settle it there: replace the link, check,
  "handled", make a suggested link the first, or tag "no sound" when that is all that is wrong.
  The tab carries their number. Under them, in a quiet list, what is good to know and needs
  nothing now: channels with no link, or that work with limits. The fine ones, and those not
  checked, are a count. A daily check older than 36 hours is flagged.
  "Check all" checks every link from this browser, eight at a time, so what refuses abroad is
  checked from Israel. Its findings go on top of the daily ones, everywhere, until the page is
  left; they are not saved and cannot tell sound or picture.
- **Channels**: under the headings viewers see, each with its number of channels; a line each (tile and name, and how it is doing only when that is not fine), with search and type chips
  (all, TV, radio, problems). One button, beside the search, with lines and arrows opens the order, a screen of its own and a step in: each heading viewers see (an area of regional radio and a language with a section of its own too, `src/admin/orderParts.ts`), its channels numbered, and each dragged by its handle to its place there, the order viewers see (the owner chose this over arrows, 2027-01-02). Near the edge the page scrolls along. The arrow keys on a handle do the same. Nothing else opens from it, not a channel, a tab or the menu: "סיום", or Back, leaves it first.
- **A channel** has a screen of its own on a phone and stands beside the list on a wide one. Each
  link is a card, the first being the one viewers get: how it is doing, play it here, replace,
  check, make first, remove, each a round symbol with a name for screen readers, and removing in red apart from the rest (the owner, 2027-01-02). A new link is checked at once, from the admin's own browser (a radio
  station's audio by starting to play it, silently), and counts as soon as its field is left.
  Then its name, and where viewers find it: the group, the area (regional radio) or the language (other languages) that decides its heading, and that heading in words where it is not the group's own name. The rest (English name, short label, id, logo and its preview,
  tags, and the place and language where they decide nothing) is under "עוד פרטים", open for a new channel, which needs some of it. Delete asks twice.
  A new channel can still be given to one that is on the list ("ערוץ", above the name): its links join that one after its own, the new one goes, and that channel opens.
- **Add**: one field for a link, a page or a name, with no step between (the owner, 2027-01-02). What it is, the site tells by itself (`src/admin/addEntry.ts`): a link opens a new channel, a page goes to the link finder (below), a name to the iptv-org directory, whose results say the country, a known limit (those with one come last) and whether the link or the channel is on the list already. A page's results can also be taken as a link after all. A text that starts as a list does (`[` or `{`) is whole channels, held to the same rules as the list (`parseChannels`): the new ones join its end, to be saved like any change, and one whose id is there already is passed over. Under it, a channel with no link, and the bookmark.
- **Save bar**: at the bottom of every screen while there is something to say.
- **Unsaved changes.** The save button counts them ("שמירת 3 שינויים"; an edit put back
  counts for nothing). "ביטול שינויים" goes back to the list as last loaded or saved, and
  asks twice (the second press within five seconds) so one stray tap loses nothing.
  Leaving the page with unsaved changes asks first. They wait in the tab until saved or taken
  back, so signing in again after the session ended, or a refresh, brings them back.
- **Two devices or tabs.** Each save says when the list it was made from was saved, and the
  Worker refuses it when a newer list is there (KV may be a minute behind elsewhere in the
  world, so two saves within that minute can still pass). The edits stay, and the admin picks:
  load the new list, or save theirs in its place; each asks twice.
- **Link finder**, in stages, stopping at the first that finds something: the page's
  source, the players it embeds, a real browser in the cloud (Cloudflare Browser Run,
  up to 15 times a day), then the iptv-org directory for the same website.
- **Bookmark**: run on a channel's own site while it plays, it sends the stream links that
  page loaded to the admin area (`#/admin?add=…`), for sites that hide them from the cloud.
- **A player that asks for DASH** at a `live.livx` address is offered as HLS, which the same server
  gives at an address made from it (`normalizeStreamUrl` in `shared/streamLinks.ts`), under the
  network's lasting name rather than one numbered server of it. Both finders do this.
- **Message to everyone**: one line, in Hebrew and optionally in English (shown in every language
  but Hebrew), for one of a few numbers of days (`MESSAGE` in `shared/limits.ts`). It stands under
  the header, above the player, until it ends, is taken down (asks twice) or the viewer closes it
  on their device; a new message shows again. Never over the picture, and not in TV mode, where
  nothing could close it. Plain text: no links. Visitors may get a change up to a minute late,
  and an open page asks again when the viewer comes back to it.
- **Use of the site**: on how many devices each thing in `USES`
  (`shared/usage.ts`) happened, over a week and a month. A device tells each thing once a day, so
  one that came on three days is three. What is counted is a closed list the owner decides, and
  never says which channel. Not counted: admins, browsers that ask not to be followed (Do Not
  Track, Global Privacy Control), and devices that cannot remember they were counted.
- **State of the system**: the versions of the site and of the server with when each
  was published (the server goes out only when it changes, so its version may be the older one),
  how much of the free database is used, and how many requests failed through the server's own
  fault. Whatever is not known says so.
- **Log**: what was done here and when, newest first, the last
  100 lines. A save gives a line for each channel it added, changed or removed and one for a new
  order; one that touches more than 30 is a single line with their number. Who did it is not
  recorded (SECURITY.md).
- **No link** is a broken link symbol and "בלי קישור"; a channel the admin alone has a link for, of their own or from their server, is a person and "רק אצלך". It is told in their browser and sent nowhere.
- **Status colours**, the same on every screen, always beside the words that say it:
  green works, amber works with something to know (a backup broken, no sound, a poor picture,
  HEVC only), red does not work or has no link, grey not checked. A channel's own tags
  count: no sound, if tagged, is a limit, not a failure; a poor picture is a limit always.
  A check run in this browser wins over the daily one, except that a failure here with a
  pass in the daily check is amber ("fails here, fine in the daily check"), and an HEVC
  stream this browser cannot play is not called broken.
- **Reports** from viewers, newest first, each with a suggested link when one was given.

## 7. Checks that run on their own

- **Daily link check** (`scripts/check-links.ts`) tests the list viewers get. A link can
  answer and still be useless: no sound, below 360p, a recording, or a server that refuses
  the site, which open an issue; HEVC only is a limitation, listed without an issue. A radio station's plain audio stream
  counts as working when it answers with an audio type (its headers alone are read). Kan's
  hosts refuse anyone abroad and are listed as not checkable. Channels with no link are
  listed apart. Reshet 13's host answers 403 abroad and is listed as not checkable for that answer
  alone. Each run is also saved to the Worker for the admin area, the only
  place that shows the links: the issue is public, so it names channels without their links.

## 8. Addresses

`?ch=<id>` opens a channel (and is what Share sends), `#/admin` the admin area, and
`#/admin?add=<links>` the admin area with links from the bookmark. `#/about` opens the about
window. Both open over the site: nothing is loaded again and what plays goes on under the
about window, in TV mode too (`src/siteAddress.ts`; section 6 for the admin area). Back closes them, and closing them on the page is going Back; opened by a
link, closing them leaves the site itself.

## 9. Offline copy

`public/sw.js` keeps the site's own files on the device: the page comes from the network
when it answers within 2.5 seconds, so a release shows on the next visit, and from the
saved copy otherwise. Scripts, styles and logos are saved when first used, and an old
release's files are dropped when the page's change. Streams and the Worker are other hosts
and are never touched.

## 10. Worker

A Cloudflare Worker (`worker/`) holds the channel list, reports and the admin API.

- Every limit, how large, how often and how long, is in `shared/limits.ts`. Per-minute ones are
  held by Cloudflare's rate limiter, which stores nothing. A refusal says when to try again
  (`Retry-After`), and a field the server does not know is refused. If the limiter is slow or down, requests go
  through rather than hang.
- Each report is its own entry and expires after 90 days.
- An account nobody used for 8 years is deleted, except an admin's; the window that deletes an account says so.
- `GET /health` answers that the Worker, its database and the channel list are there. A weekly
  workflow asks it and the site, and opens an issue when either is down.
- A daily workflow warns the owner by an issue: a day past 50% or 80% of what Cloudflare gives
  for free, failures of the server, new reports. Numbers alone, because issues are public
  (SECURITY.md); on an ordinary day it is silent, and nothing is told twice while its issue is open.
- One log line per request (method, path, status, duration) and errors; never addresses,
  tokens or bodies.
- Some browsers' tracker blocking refuses `workers.dev` addresses: on those, reports and
  the admin area fail while the site itself works, with the published copy of the list (section 4).
