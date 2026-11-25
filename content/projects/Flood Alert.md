---
lab: 15
title: "When everything crashes at 3am, does it still do the right thing exactly once?"
skill: "Durable workflows"
field: "Hazards"
data: "Environment Agency, Open-Meteo"
what: "A workflow that turns a flood warning into a checked, approved briefing, and survives crashing at any step."
measures: "50 random crashes, counting duplicate alerts and skipped approvals. The target for both is zero."
result:
low:
high:
result_label:
---
A flood warning appears, and the agent gathers river levels, the rain forecast and affected roads, drafts a plain-English briefing, checks every number, waits for a person to approve it, and sends it.

I crash it at random 50 times. It must never send twice and never skip the approval.
