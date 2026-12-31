# sg-radio constitution

Version 0.1, draft for review. These rules outlast any single feature. Specs, plans and code are checked against them.

1. **Radio first.** Playing a station takes one tap from the home screen. Nothing (sign-in, pop-up, tour) comes before it.
2. **Always say what is happening.** The app shows which station is chosen, whether it is connecting, playing, stopped or failed, and which device the sound comes from. It never fails silently.
3. **Live means live.** No controls that imply live radio can be skipped or rewound. Pressing play returns to the live broadcast.
4. **Never invent information.** If song details are missing or stale, show the station description instead.
5. **Usable by everyone.** Meet WCAG 2.2 AA: keyboard and screen reader support, readable contrast, touch targets of at least 44 by 44 px, and reduced motion respected. Colour is never the only signal.
6. **Simple by default.** Prefer a static site with no backend, accounts or tracking. Any new dependency or service needs a reason written in the plan.
7. **Respect the broadcasters.** Play their own streams directly. No recording, re-hosting or removing ads. No implied affiliation.
8. **Prove risky things early.** Test casting on a real TV before building the full interface. Test streams by listening, not only by checking that an address responds.
9. **Must before Should before Could.** Work on a lower priority starts only when the higher one meets its acceptance criteria.

## Changing this document

Record the change and its reason in the commit, and raise the version number.
