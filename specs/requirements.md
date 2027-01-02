# Requirements: Radio Lah version 1

Part of the constitution, with [mission.md](mission.md) and [tech-stack.md](tech-stack.md). Approved. Describes what the app does; technology choices are in tech-stack.md.

## Must have

### 1. Play a station
- The home screen lists the stations below under language headings, with its FM frequency on a coloured tile, name and short description.
- Each section, including Favourites, is in frequency order, lowest first.
- One tap plays a station. Choosing another stops the first; two never play together.
- The row and mini player show "Connecting…" at once, then "Playing" when sound starts.
- While connecting, a ring turns on the stop button in the mini and full players. The button still works. Reconnecting shows words only.
- Rows and buttons show a light tint as soon as they are pressed; the round play/stop button also shrinks slightly.
- The mini player takes the station's colour, and stations scrolling behind it fade out.
- Light and dark mode follow the device's setting. There is no switch in the app.
- Small bars beside "Playing" mark the current station. They move for under 5 seconds, then rest. They do not follow the sound.
- The full player slides up from the mini player and back down.
- A heart pops when a station is added to Favourites, then the station moves to that section.
- With reduced motion turned on, nothing moves; the ring, bars, tint and words remain. In the TV's browser, the bars, player and heart do not move either.
- Stop ends playback. Play rejoins the live broadcast.
- Volume can be changed where the device allows it.

### 2. Cast to a TV
- When the browser supports casting, a cast button appears in the mini and full players.
- Casting moves the current station to the TV and silences the phone or computer.
- The TV shows the station name and its frequency artwork.
- While casting, the app names the TV and controls its station, stop and volume.
- Locking the phone does not stop the TV.
- Disconnecting never makes the phone or computer start playing by itself.
- When casting is unsupported, the app says so in plain words and everything else still works.

### 3. Handle failure
- If no sound starts within 10 seconds, or playback drops and does not recover within 10 seconds, switch to the station's backup address. If that also fails within 10 seconds, show: "Can't play [station] right now. Check your connection, or try another station." with a **Try again** button.
- If a station that was playing drops, keep trying for 5 minutes and restart when the connection returns. Stop cancels this. If the TV was playing, never restart on the phone.
- If another app or the phone interrupts the sound, show "Paused". Return to live when the app is opened again within 30 minutes, or when play is tapped. Never cut off the other app. If the phone resumes the sound by itself, let it.
- If the device is offline, say that instead.
- One failed station does not affect the others.

### 4. Reach the TV without Google Cast
- **TV browser:** the app opens in a browser on the TV. Every action works with the remote's arrow and OK buttons, the focused item is obvious, and text is readable from the sofa.
- **AirPlay:** where Safari finds an AirPlay device, an AirPlay button sends the station to it. This relies on a separate receiver app or box on the TV.

## Should have

Status is tracked in [plan.md](plan.md).

5. **Current song:** show song and artist in the app when the station provides them. A music note marks song details. Otherwise show the station description, without the note. Clear old details when changing station.
6. **Favourites:** a heart on each station; favourites appear first and are remembered on that device.
7. **Backup streams:** every station has two addresses (AAC and MP3). The app tries the other one before showing a failure, on the device and on the TV, and keeps using whichever worked.
8. **Lock screen controls:** station name, play and stop where the device supports them.
9. **Install to home screen** with its own icon: a radio shaped like a speech bubble, also shown beside the name on the home screen.

## Could have

Sleep timer, always-dark TV browser version for dark rooms, recently played stations and songs, search, language and genre filters, show schedule, custom TV screen with the current song (built, not in use; needs Google Cast registration), separate TV app if the TV browser is not good enough.

## Won't have for now

Next song, alarm clock, rewind, recording, accounts, syncing across devices.

## Station list

| Language | Stations |
|---|---|
| English | MONEY FM 89.3, GOLD 905, ONE FM 91.3, Kiss92, SYMPHONY 924, CNA938, CLASS 95, Power 98 (online only), 987 |
| Chinese | 88.3JIA (Chinese and English, online only), YES 933, CAPITAL 958, 96.3 Hao FM, LOVE 972, UFM100.3 |
| Malay | RIA 897, WARNA 942 |
| Tamil | OLI 968 |

All 18 appear in the public Radio Browser directory. Each must be checked by listening before release.

## Quality checks

- Works at 320 px wide and on desktop, in light and dark mode.
- Every action works by keyboard and is announced clearly by a screen reader.
- The station list is usable within 2 seconds on a typical 4G connection.
- All 18 stations play for 10 minutes without stopping on a home network.
- Casting, AirPlay and the TV browser are each tested on the household TV (Sony KD-49X8500F).

## Known facts and risks

| Item | Status |
|---|---|
| Stream addresses | All 18 stations redirect to an HTTPS address in both AAC and MP3. All 18 have been heard on an iPhone, and LOVE 972 on the TV |
| Song details | Read successfully in Safari for LOVE 972, including when the song ends |
| Casting | Works from Chrome on Android to the household TV, using the test page and LOVE 972. Long listening not yet reported |
| iPhone and iPad | Web casting is not supported in iOS browsers. Uses AirPlay or the TV browser instead |
| Bluetooth | A phone can play to the household TV's speakers over Bluetooth. Set up in the phone's settings, not in our app |
| AirPlay on the TV | Not built in. Works with the third-party app PigeonCast, including changing stations and 10 minutes with the phone locked. The TV took about 9 seconds to start after connecting. Receiver apps are unofficial, may have trial limits and may stop working |
| TV browser | Works on the household TV in TV Bro, a free browser app: over 10 minutes of sound, and readable from the sofa. Not tested with a screensaver or in other TV browsers |
| melisten message | LOVE 972 sometimes played a message about Mediacorp's melisten app, on the TV and on the phone, then worked again with no change from us. Probably an advert or a station fault. If it ever blocks a station, do not work around it: link to melisten or ask permission |
| Stream changes | Addresses are not an official public service and may change or be restricted |
| Station descriptions | Checked in December 2026 against Wikipedia and radio directories through web search, not the stations' own sites |
| 88.3JIA | Reported to have left FM on 30 October 2025. Still streams online |
| Broadcasters' terms | Not found or read. The app stays personal: no ads, income or promotion; hidden from search engines; a "not affiliated" note in the app; a station is removed if its broadcaster objects; ask permission before any public launch |
| Other companies | The stream provider sees each device's internet address. Google does too where casting could work, but is not contacted from iPhone, iPad or Safari |
| Logos | Broadcasters' trademarks, so not used |

## Decisions

- Casting from Android uses Google Cast in Chrome.
- The original 17-station list is confirmed. Power 98 was added in December 2026 after its omission was noticed.
- Stations use their FM frequency on a coloured tile, not logos. The full player fills the screen with the same colour.
- The TV is reached by Google Cast, AirPlay through a receiver app, or the TV's browser.

## Open questions

1. Which TV routes work reliably? To be answered with the [test page](../docs/test.html).
