# Human actions

Items only the owner can do. Agents may check an item off when its completion is directly verified;
decisions and approvals stay open until the owner supplies them.

## Owner inbox

Generated from the agent-hq decision inbox, the only source for these items. Answer in the estate cockpit or in chat; agents regenerate the list with `py -3 scripts/decisions.py render --write <this file> --repo <id>` in agent-hq, never by hand.

<!-- owner-inbox:begin (generated from agent-hq decisions; do not edit) -->
No open owner decisions in the agent-hq inbox for this repository.
<!-- owner-inbox:end -->

## Open

None.

## Done

- q-1: Declare the repository tier. The owner ratified T2 (daily driver) on 2026-09-27;
  `.agent-harness/tier.json` records it.
- cv-portfolio-refresh-2026-10: Portfolio refresh. The owner chose option B in chat on 2026-10-04
  ("go with option B and merge the portfolio PRs"); #15, #16 and #17 merged, live at e30a199.
