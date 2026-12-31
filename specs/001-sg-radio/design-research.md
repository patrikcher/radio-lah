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
| Full-width bottom bar on desktop: station left, controls centre, volume and cast right | [Deezer web](https://mobbin.com/screens/94433346-ae18-466c-85f1-49dbb3285c55), [Spotify web](https://mobbin.com/screens/546316d5-f68c-4bb6-bcda-b578d70ff27c) | Desktop layout |
| Name the device that is playing | [Google TV remote](https://mobbin.com/screens/7e69071f-532b-4ff6-b961-503e263865ba), [Apple TV](https://mobbin.com/screens/c8c833dc-8e93-4b78-9b75-270fa2393f37) | "Playing on Living Room TV" in both players |
| Problem, likely cause and a retry button together | [Netflix download error](https://mobbin.com/screens/03edfe67-e0c0-4036-a9dc-2c580a7b1eb6) | Station failure message, without error codes |

## Adapt

| Pattern | Seen in | Change |
|---|---|---|
| Same Wi-Fi hint in the device picker | [Google TV](https://mobbin.com/screens/0bfce2b7-b076-40a0-803b-458076e99ee7) | Chrome owns the picker, so our hint goes in help text beside the cast button |
| Separate favourites screen | [Deezer](https://mobbin.com/screens/c2ae4024-3298-4129-9a1b-541ed3dac70c) | A "Favourites" group at the top of the home list; the list is too short for another screen |
| Loading animation filling the player | [Spotify](https://mobbin.com/screens/553f1975-c606-498b-9d5d-e8e3fc881425) | Small "Connecting…" state on the play button and row |

## Avoid

- **Artwork carousels** ([Apple Music radio home](https://mobbin.com/screens/6821d024-eb52-4fa0-84bd-bb704460a62b)): they hide stations off screen.
- **Tab bars and sidebars:** built for large catalogues. We have one list and one player.
- **Offline screens with no action** ([Fanatics Live](https://mobbin.com/screens/211a7715-c3dc-46cc-af99-467d6575c34d)): always offer a next step.
- **Skip and seek buttons:** they do not match live radio.

## Resulting structure

One home screen (Favourites, then stations by language), a mini player that is always present once a station is chosen, and a full player that opens from it.
