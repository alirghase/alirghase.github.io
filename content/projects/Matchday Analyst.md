---
lab: 12
title: "Can it answer a question about the match before the next attack ends?"
skill: "Speed, cost and deployment"
field: "Sport"
data: "StatsBomb open data"
what: "An agent that answers questions about a football match as it happens, from a real match replayed at real speed."
measures: "The trade-off between speed, cost and accuracy, with each optimisation as a point on that curve."
result:
low:
high:
result_label:
---
A real match is replayed live and the agent answers questions about it as it goes. I measure what streaming, caching and cheaper models each save, and what they cost in accuracy.

Then it goes online properly: Cloud Run, Terraform, secrets kept safe, a budget alert, and CI that only deploys when the tests pass.
