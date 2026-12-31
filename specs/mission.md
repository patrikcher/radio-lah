# Mission

Part of the constitution, with [tech-stack.md](tech-stack.md) and [requirements.md](requirements.md). Version 1.1. The principles are approved; the other sections are new and in draft for review.

## Purpose

Make it effortless for our household to play live Singapore radio on our phones, a computer or the living room TV.

## Who it is for

- **An Android user** who casts from Chrome to the TV.
- **An iPhone user** who listens on the phone, and reaches the TV through AirPlay or the TV's own browser.
- **Anyone using the TV's own web browser**, controlling the app with the TV remote.

It is for personal use, not a commercial service.

## Success looks like

- Radio is playing within two taps of opening the app, including on a return visit.
- Both of us can get a station onto the TV without help.
- A station plays for hours without needing attention.

## Principles

Requirements, plans and code are checked against these.

1. **Radio first.** Playing a station takes one tap from the home screen. Nothing (sign-in, pop-up, tour) comes before it.
2. **Always say what is happening.** The app shows which station is chosen, whether it is connecting, playing, stopped or failed, and which device the sound comes from. It never fails silently.
3. **Live means live.** No controls that imply live radio can be skipped or rewound. Pressing play returns to the live broadcast.
4. **Never invent information.** If song details are missing or stale, show the station description instead.
5. **Usable by everyone.** Meet WCAG 2.2 AA: keyboard and screen reader support, readable contrast, touch targets of at least 44 by 44 px, and reduced motion respected. Colour is never the only signal.
6. **Simple by default.** No backend, accounts or tracking unless there is a written reason. See [tech-stack.md](tech-stack.md).
7. **Respect the broadcasters.** Play their own streams directly. No recording, re-hosting or removing ads. No implied affiliation.
8. **Prove risky things early.** Test casting on a real TV before building the full interface. Test streams by listening, not only by checking that an address responds.
9. **Must before Should before Could.** Work on a lower priority starts only when the higher one meets its acceptance criteria.

## Changing the constitution

Record the change and its reason in the commit, and raise the version number.
