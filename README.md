# sg-radio

A web app for listening to live Singapore radio and playing it on a TV.

**Status:** testing on real devices. The full app is not built yet.

This project is spec-driven: each phase is agreed before the next one starts.

| Phase | Documents | Status |
|---|---|---|
| Constitution | [requirements.md](specs/requirements.md) | Approved |
| | [mission.md](specs/mission.md), [tech-stack.md](specs/tech-stack.md) | Draft for review |
| Design research | [design-research.md](specs/design-research.md) | Done |
| Plan | [plan.md](specs/plan.md) | Draft for review |
| Device testing | [Test page](docs/index.html) | Built, not yet tested on real devices |
| App design | [Preview](docs/preview.html) | For review. Plays on the device; TV controls come after device testing |
| Build | – | Not started |

Run the automated tests with `node tests/app.test.js` and `node tests/test-page.test.js` (needs Playwright). After editing a script or stylesheet in `docs/`, run `node tests/versions.js`.

The Barlow fonts in `docs/fonts` are under the SIL Open Font License.

Not affiliated with any broadcaster. Audio plays directly from the stations' own streams.
