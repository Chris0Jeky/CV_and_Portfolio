# Human actions

Items only the owner can do. Agents may check an item off when its completion is directly verified;
decisions and approvals stay open until the owner supplies them.

## Owner inbox

Generated from the agent-hq decision inbox, the only source for these items. Answer in the estate cockpit or in chat; agents regenerate the list with `py -3 scripts/decisions.py render --write <this file> --repo <id>` in agent-hq, never by hand.

<!-- owner-inbox:begin (generated from agent-hq decisions; do not edit) -->
- [ ] **portfolio-flagship-story-2026-10: Should your portfolio tell one story across your flagships and add the ones it is missing?**
  - (a) Yes: agents draft a refresh PR around the shared story, adding the missing flagships; I review it before merge (recommended): An agent opens a ready-for-review PR in CV_and_Portfolio with a short 'one principle, seven tools' section and project cards for Loomward, Heedline, local-asset-studio and the agent estate, plus screenshots. It is not merged until you approve it, because every push to main goes live.
    + Your public face shows your strongest, most recent work; + One clear idea a reader remembers; - Your review time; - Public wording about private projects needs care
  - (b) Only add the missing flagships to the current layout, no new story section: An agent opens a PR adding project cards for Loomward, Heedline and local-asset-studio in the existing style; you review before merge.
    + Smaller change; - The connecting idea stays untold
  - (c) Not now: Nothing changes on the portfolio; the write-up stays in the hub.
    + No review needed; - The portfolio stays three flagships behind
  - Why: The shared principle is true of every flagship and is the most distinctive thing about the work; the PR waits for your approval, so nothing goes live unseen.
  - Why an agent may not decide: The portfolio is your public face and goes live on every push to main; its visual changes wait for your choice (decision cv-portfolio-refresh-2026-10).
  - Source: `decisions/portfolio-flagship-story-2026-10.json`
<!-- owner-inbox:end -->

## Open

None.

## Done

- q-1: Declare the repository tier. The owner ratified T2 (daily driver) on 2026-09-27;
  `.agent-harness/tier.json` records it.
- cv-portfolio-refresh-2026-10: Portfolio refresh. The owner chose option B in chat on 2026-10-04
  ("go with option B and merge the portfolio PRs"); #15, #16 and #17 merged, live at e30a199.
