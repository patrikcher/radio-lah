# Specification: sg-radio version 1

Status: draft for review. Describes what the app does and why. Technology choices belong in the plan.

## Goal

Let one person quickly play live Singapore radio on their phone or computer, or on their Android TV through Google Cast. Built for personal use.

## Must have

### 1. Play a station
- The home screen lists the stations below under language headings, with logo or initials, name and short description.
- One tap plays a station. Choosing another stops the first; two never play together.
- The row and mini player show "Connecting…" at once, then "Playing" when sound starts.
- Stop ends playback. Play rejoins the live broadcast.
- Volume can be changed where the device allows it.

### 2. Cast to a TV
- When the browser supports casting, a cast button appears in the mini and full players.
- Casting moves the current station to the TV and silences the phone or computer.
- The TV shows the station name and logo.
- While casting, the app names the TV and controls its station, stop and volume.
- Locking the phone does not stop the TV.
- Disconnecting never makes the phone or computer start playing by itself.
- When casting is unsupported, the app says so in plain words and everything else still works.

### 3. Handle failure
- If no sound starts within 10 seconds, or playback drops and does not recover within 10 seconds, show: "Can't play [station] right now. Check your connection, or try another station." with a **Try again** button.
- If the device is offline, say that instead.
- One failed station does not affect the others.

## Should have

4. **Current song:** show song and artist in the app when the station provides them. Otherwise show the station description. Clear old details when changing station.
5. **Favourites:** a heart on each station; favourites appear first and are remembered on that device.
6. **Backup streams:** try a second address before showing a failure.
7. **Lock screen controls:** station name, play and stop where the device supports them.
8. **Install to home screen** with its own icon.

## Could have

Sleep timer, recently played stations and songs, search, language and genre filters, current song on the TV, show schedule, custom TV screen.

## Won't have for now

Next song, alarm clock, rewind, recording, accounts, syncing across devices.

## Station list

| Language | Stations |
|---|---|
| English | CLASS 95, GOLD 905, 987, CNA938, SYMPHONY 924, Kiss92, ONE FM 91.3, MONEY FM 89.3 |
| Chinese | YES 933, LOVE 972, CAPITAL 958, UFM100.3, 96.3 Hao FM, 88.3JIA (Chinese and English) |
| Malay | RIA 897, WARNA 942 |
| Tamil | OLI 968 |

All 17 appear in the public Radio Browser directory. Each must be checked by listening before release.

## Quality checks

- Works at 320 px wide and on desktop, in light and dark mode.
- Every action works by keyboard and is announced clearly by a screen reader.
- The station list is usable within 2 seconds on a typical 4G connection.
- All 17 stations play for 10 minutes without stopping on a home network.
- Casting passes the Must criteria on the owner's TV.

## Known facts and risks

| Item | Status |
|---|---|
| Stream addresses | Of 11 Mediacorp and SPH streams requested, all redirected to a live HTTPS address. Audio not yet heard |
| Song details | All 12 stations checked advertise a song information feed. Contents not yet read |
| Casting | Not yet tested. Biggest unknown; tested first in the plan phase |
| iPhone and iPad | Web casting is not supported in iOS browsers |
| Stream changes | Addresses are not an official public service and may change or be restricted |
| Logos | Broadcasters' trademarks. Use initials until usage is decided |

## Open questions

1. Which device will cast: an Android phone, an iPhone, or Chrome on a computer? An iPhone changes the casting approach.
2. Is the station list right? Anything to add or remove?
3. Station logos or simple coloured initials? The repository is public, so initials are the safer default.
