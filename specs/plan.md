# Plan

Approved. Follows the [requirements](requirements.md).

## Status

- **Built:** the code is finished and passes the automated tests, but a check on a real device remains.
- **✅ Done:** also confirmed on a real device, with nothing left to do.

| Item | Priority | Status | Still to do |
|---|---|---|---|
| Device test page | Step 1 | ✅ Done | |
| Play a station | Must | ✅ Done | |
| Interruptions by other apps | Must | Built | Play, watch an Instagram video, then reopen Radio Lah. The radio should return |
| Long listening | Must | Built | Passed on iPhone. On the Android phone the sound stopped when the screen locked a few seconds after starting; cause not yet known |
| Cast to the TV from Android | Must | Built | A message about the melisten app was heard or seen while casting. It is not from our app; find out whether the station then plays |
| TV browser | Must | ✅ Done, using the TV Bro browser | |
| AirPlay | Must | Built, checks deferred | Install a receiver app on the TV, then try it |
| Failure messages and auto restart | Must | ✅ Done | |
| Current song | Should | ✅ Done | |
| Favourites | Should | ✅ Done | |
| Backup streams | Should | Built | Hard to trigger on purpose; automated tests cover it |
| Lock screen controls | Should | ✅ Done | |
| Install to home screen | Should | ✅ Done | |
| Custom TV screen | Could | Built, not in use | Decide whether to register with Google Cast |

Some Should and Could items were built before the Must items were proven on real devices, which departs from principle 9. No more features until the Must checks are done.

## Device checks

Use the [main app](https://patrikcher.github.io/radio-lah/).

| Device | Do this | Pass |
|---|---|---|
| Android, installed app | Play a station, tap the cast button, lock the phone for 10 minutes | TV keeps playing; volume and station changes work |
| iPhone, Safari | Play a station, lock the phone for 10 minutes | Sound continues; lock screen play and stop work |
| Either phone | Turn Wi-Fi and mobile data off for 30 seconds while playing, then on | The app says what is happening, then restarts by itself |
| TV browser | Choose a station with the remote, leave for 10 minutes | Buttons work; sound continues past the screensaver |
| Any | Play each of the 18 stations for 10 minutes | Right station, no stopping |
| iPhone with a receiver app on the TV (deferred) | Tap the AirPlay button, play for 10 minutes | TV keeps playing |
