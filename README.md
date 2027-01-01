# Radio Lah

A web app for listening to live Singapore radio and playing it on a TV.

**Status:** in use for testing at https://patrikcher.github.io/radio-lah/

This project is spec-driven: each phase is agreed before the next one starts.

| Phase | Documents | Status |
|---|---|---|
| Constitution | [requirements.md](specs/requirements.md) | Approved |
| | [mission.md](specs/mission.md), [tech-stack.md](specs/tech-stack.md) | Approved |
| Design research | [design-research.md](specs/design-research.md) | Done |
| Plan | [plan.md](specs/plan.md) | Approved |
| Device testing | [Test page](docs/test.html) | Android casting works. The TV browser works with TV Bro, and AirPlay with PigeonCast |
| Build | [App](docs/index.html) | In progress. Plays, casts, shows songs and saves favourites |
| Custom TV screen | [tv.html](docs/tv.html) | Built, not in use. Needs a Google Cast ID in `docs/app.js` |

Run the automated tests with `node tests/app.test.js` and `node tests/test-page.test.js` (needs Playwright). After editing a script or stylesheet in `docs/`, run `node tools/versions.js`. After changing a station, run `node tools/make-art.js`.

The Barlow fonts in `docs/fonts` are under the SIL Open Font License.

Not affiliated with any broadcaster. Audio plays directly from the stations' own streams.
