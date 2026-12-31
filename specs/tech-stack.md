# Tech stack

Part of the constitution, with [mission.md](mission.md) and [requirements.md](requirements.md). Approved.

| Area | Choice | Why |
|---|---|---|
| App | Plain HTML, CSS and JavaScript, no framework or build step | One list and one player. Loads fast and is easy to change |
| JavaScript level | ES5 syntax; newer features only when checked for first | The 2018 TV's browser may be old |
| Hosting | GitHub Pages, from the `docs/` folder on `main` | Free, and provides the HTTPS that casting needs |
| Backend | None | Stations stream directly to the device or TV |
| Install to home screen | Progressive web app (PWA): a web app manifest and icons, without a service worker | Opens from its own icon without an app store. A service worker would mainly add offline use, which live radio cannot offer |
| Updates | On opening or returning, the app checks the site for newer files and reopens itself, never while playing | Phones can keep showing a saved copy |
| Audio | The browser's own audio player. AAC first, MP3 as backup | All 18 stations offer both |
| Android to TV | Google Cast Web Sender with Google's default TV player | No registration fee or custom TV screen needed |
| iPhone to TV | Safari's AirPlay button, plus a receiver app on the TV | Web casting does not work on iPhone |
| Custom TV screen | Our own page, `tv.html`, shown by Google Cast. Not in use | Needs Google Cast registration; the default TV player is used until then |
| Song details | The stations' stream provider (Triton) feeds, read in the browser | No backend. Confirmed working in Safari |
| Saved favourites | Browser storage on each device | No accounts |
| Tests | Playwright with simulated streams and TV, plus manual checks on real devices | Automated tests cannot prove that casting works |

## Not using

- **React or similar:** adds size and a build step for little gain here.
- **Native iPhone app:** needs a Mac and a yearly Apple fee.
- **Analytics:** conflicts with the no-tracking principle.
