# Plan

Status: draft for review. Each step must meet the [requirements](requirements.md) before the next starts.

| Step | Status |
|---|---|
| 1. Device test page | Built. Casting from Android and playing on iPhone worked with LOVE 972 |
| 2. Must have | Built. TV browser, casting from the main app and long listening still need real-device tests. AirPlay is deferred |
| 3. Should have | Completed |
| 4. Custom TV screen (could have) | Completed, not in use |
| 5. Release check | To do: listen to all 18 stations for 10 minutes each and repeat the TV tests |

Steps 3 and 4 were built before the Must haves were proven on real devices, which departs from principle 9. No more features until the device checks are done.

## Device checks

| Device | Do this | Pass |
|---|---|---|
| Android, Chrome | Play a station, tap Cast to TV, lock the phone for 10 minutes | TV keeps playing; volume and station changes work |
| iPhone, Safari | Play a station, lock the phone for 10 minutes | Sound continues |
| iPhone, Safari, with a receiver app on the TV | Tap AirPlay to TV, play for 10 minutes | TV keeps playing |
| TV browser | Choose a station with the remote, leave for 10 minutes | Buttons work; sound continues past the screensaver |

Copy or photograph the results at the bottom of the page after each test.
