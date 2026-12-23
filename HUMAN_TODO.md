# Human actions

Items only the owner can do. Agents may check an item off when its completion is directly verified;
decisions and approvals stay open until the owner supplies them.

## Owner inbox

Generated from the agent-hq decision inbox, the only source for these items. Answer in the estate cockpit or in chat; agents regenerate the list with `py -3 scripts/decisions.py render --write <this file> --repo <id>` in agent-hq, never by hand.

<!-- owner-inbox:begin (generated from agent-hq decisions; do not edit) -->
- [ ] **cv-results-page-20261223: May the page that shows your finished work go live on your site?**
  - (a) Publish it with the five public results (recommended): An agent merges pull request 66. The page is live at chris0jeky.github.io/CV_and_Portfolio/results/ and the front page links to it as Latest.
    + Everything on it is already public; - Not tried on a real phone or in Safari
  - (b) Publish it, and add one private result without a link: As a, plus one room for the private result named in the background text: two pictures and one sentence, marked Private, with no link to its repository.
    + Shows a sixth result from a different kind of work; - Makes the name and two pictures of a private project public
  - (c) Keep it private for now: Nothing goes live. Write what you would change in the notes, and an agent changes it.
  - Why: Every project on it is already public, and a private one can be added later with one file.
  - Why an agent may not decide: It is your public face, and your brief says nothing visible is merged before you say yes.
  - Source: `decisions/cv-results-page-20261223.json`
<!-- owner-inbox:end -->

## Open

None.

## Done

- q-1: Declare the repository tier. The owner ratified T2 (daily driver) on 2026-09-27;
  `.agent-harness/tier.json` records it.
- cv-portfolio-refresh-2026-10: Portfolio refresh. The owner chose option B in chat on 2026-10-04
  ("go with option B and merge the portfolio PRs"); #15, #16 and #17 merged, live at e30a199.
