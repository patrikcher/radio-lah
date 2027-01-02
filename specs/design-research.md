# Design research

Source: Mobbin, December 2026. Seven searches of iOS and web screens covering station lists, players, casting, favourites and error states. Android results are not available through the search used. Links may need a Mobbin account.

These are observations of single screens, not usability test results. We borrow patterns, not another product's look.

## Adopt

| Pattern | Seen in | How we use it |
|---|---|---|
| Vertical list: logo, station name, then current song | [SiriusXM channels](https://mobbin.com/screens/86b1de5e-cb6f-42d3-836c-d8c1fcb7a0fc) | Home screen rows. Easier to scan than artwork grids for about 17 stations |
| Current item marked in the list with a highlight **and** a word | [Paramount+ live TV](https://mobbin.com/screens/841c5169-2b91-4a37-a888-6c56b908e734), [Poolsuite FM channels](https://mobbin.com/screens/0f4a4f70-82aa-4029-a343-849300f168b6) | "Playing" label on the active row |
| "LIVE" replaces the time bar; stop replaces pause | [Apple Music radio](https://mobbin.com/screens/88e450cf-e1b1-4d62-a4ce-af2988757434) | Full player |
| Full player: large artwork, song, station, few controls | [SiriusXM player](https://mobbin.com/screens/054b1468-75bb-48c4-a2da-cdfe00b0f957) | Full player, without its skip buttons |
| Mini player always visible, with cast and favourite | [SoundCloud](https://mobbin.com/screens/46fd0022-a230-4537-be8c-398ae03c1ec2), [YouTube Music](https://mobbin.com/screens/1008e69b-7174-4516-af7d-98a45c9664ea) | Bottom of every screen on phones |
| Mini player coloured to match what is playing, so it stands out from the page | [Spotify](https://mobbin.com/screens/236d47d8-37bc-4ce2-9a9b-bebc935372f2), [Brink](https://mobbin.com/screens/b6e75295-3961-4df3-88ec-85d9ae04203f), [Deezer](https://mobbin.com/screens/330b0882-430c-45d0-b600-6a738a8e9a94) | The bar takes the station's colour, matching the full player. Apple Music and SoundCloud use neutral bars; our white one was hard to tell from the page |
| Full-width bottom bar on desktop: station left, controls centre, volume and cast right | [Deezer web](https://mobbin.com/screens/94433346-ae18-466c-85f1-49dbb3285c55), [Spotify web](https://mobbin.com/screens/546316d5-f68c-4bb6-bcda-b578d70ff27c) | Desktop layout |
| Name the device that is playing | [Google TV remote](https://mobbin.com/screens/7e69071f-532b-4ff6-b961-503e263865ba), [Apple TV](https://mobbin.com/screens/c8c833dc-8e93-4b78-9b75-270fa2393f37) | "Playing on Living Room TV" in both players |
| Problem, likely cause and a retry button together | [Netflix download error](https://mobbin.com/screens/03edfe67-e0c0-4036-a9dc-2c580a7b1eb6) | Station failure message, without error codes |

## Adapt

| Pattern | Seen in | Change |
|---|---|---|
| Same Wi-Fi hint in the device picker | [Google TV](https://mobbin.com/screens/0bfce2b7-b076-40a0-803b-458076e99ee7) | Chrome owns the picker, so our hint goes in help text beside the cast button |
| Separate favourites screen | [Deezer](https://mobbin.com/screens/c2ae4024-3298-4129-9a1b-541ed3dac70c) | A "Favourites" group at the top of the home list; the list is too short for another screen |
| Loading animation filling the player | [Spotify](https://mobbin.com/screens/553f1975-c606-498b-9d5d-e8e3fc881425) | Small ring on the stop button, with "Connecting…". See [Feedback and motion](#feedback-and-motion) |

## Avoid

- **Artwork carousels** ([Apple Music radio home](https://mobbin.com/screens/6821d024-eb52-4fa0-84bd-bb704460a62b)): they hide stations off screen.
- **Tab bars and sidebars:** built for large catalogues. We have one list and one player.
- **Offline screens with no action** ([Fanatics Live](https://mobbin.com/screens/211a7715-c3dc-46cc-af99-467d6575c34d)): always offer a next step.
- **Skip and seek buttons:** they do not match live radio.

## Feedback and motion

Added December 2026 from three more Mobbin searches. Mobbin shows still images, so it is evidence of what is displayed, not of movement or press effects. Those rest on published guidance.

| Finding | Source | Decision |
|---|---|---|
| Waiting is shown by a ring or spinner, always with words | [Spotify](https://mobbin.com/screens/553f1975-c606-498b-9d5d-e8e3fc881425), [Ring](https://mobbin.com/screens/e378c111-58ac-44a3-9307-3afd12fb2b12), [Grok Bot](https://mobbin.com/screens/fcdf8aba-4143-4ee8-8938-81da5e9ca7a4) | A thin ring turns on the stop button while connecting, beside "Connecting…" |
| The ring goes around the thing being connected | [Tonal](https://mobbin.com/screens/e1c04d07-892d-4cca-94ea-cc80b8d5cbe8), [Philips Hue](https://mobbin.com/screens/5d86f5f6-1e1a-419a-9026-178217115dad) | On the stop button, which is always on screen |
| Feedback later than 0.1 seconds feels slow | [High Performance Mobile](https://www.oreilly.com/library/view/high-performance-mobile/9781491912546/ch08.html) | Pressed state appears at once and fades on release |
| A light tint covers the item while it is held | [Material Design states](https://m2.material.io/go/design-states) | Tint on rows and buttons. The round play/stop button also shrinks slightly; support for shrinking is informal only |
| Movement over 5 seconds beside other content needs a way to stop it | [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) | Stop works while connecting. Reconnecting, which can last 5 minutes, uses words only |

Playing bars beside the current item are seen in [Instagram's music list](https://mobbin.com/screens/e67b79bd-0071-4db1-b75a-00a441b33aa7). Ours move for under 5 seconds and then rest, because of WCAG 2.2.2. The player slide and heart pop are our own choices, not Mobbin findings.

**Not used:** a pulse on the station tile (no clear example found, and a ring is more familiar), vibration (not properly supported on iPhone web pages), and bars that follow the music (the streams may not allow it).

## Icon and heading (January 2027)

Audio app icons are usually one bold shape without words: [Spotify](https://mobbin.com/screens/259aa2ac-78f1-49be-a3fc-91851f61dbbd), [SoundCloud](https://mobbin.com/screens/988bb693-1f2a-494d-b4b7-55a6b7646e4f), [Brink](https://mobbin.com/screens/42c12908-c626-45a7-9503-598d3e38a29d). [Deezer](https://mobbin.com/screens/72499a4d-35d7-48fa-a552-2fc09d509cda) joins two ideas, a heart and sound bars. Ours joins a radio and a speech bubble ("Lah").

Most home screens use a plain title; [Poolsuite FM](https://mobbin.com/screens/ba63a238-8c6e-4ec0-8a24-0ad76f4eb201) and [Sonos](https://mobbin.com/screens/533a9639-628b-4a6c-9f41-0cd908571d1f) show a styled name. Putting the symbol beside the name is our own choice, not a Mobbin finding.

## Resulting structure

One home screen (Favourites, then stations by language), a mini player that is always present once a station is chosen, and a full player that opens from it.
