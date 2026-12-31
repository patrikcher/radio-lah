# Plan

Status: draft for review. Each step must meet the [requirements](requirements.md) before the next starts.

1. **Device test page** (built, needs testing on real devices). Answers which TV routes work, whether AAC or MP3 is more reliable, and what song details stations send.
2. **Decide from the results.** Update the requirements and tech stack.
3. **Must have.** Station list, player, Cast, TV browser, AirPlay and failure messages.
4. **Should have.** Current song, favourites, backup streams, lock screen controls, install to home screen.
5. **Release check.** Listen to all 17 stations for 10 minutes each and repeat the TV tests.

## Step 1 checks

| Device | Do this | Pass |
|---|---|---|
| Android, Chrome | Play a station, tap Cast to TV, lock the phone for 10 minutes | TV keeps playing; volume and station changes work |
| iPhone, Safari | Play a station, lock the phone for 10 minutes | Sound continues |
| iPhone, Safari, with a receiver app on the TV | Tap AirPlay to TV, play for 10 minutes | TV keeps playing |
| TV browser | Choose a station with the remote, leave for 10 minutes | Buttons work; sound continues past the screensaver |

Copy or photograph the results at the bottom of the page after each test.
