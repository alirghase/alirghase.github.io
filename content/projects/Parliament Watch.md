---
lab: 1
title: "What did Parliament actually say and vote on this week, and who said it?"
skill: "Tool calling"
field: "Politics"
data: "UK Parliament APIs (Members, Hansard, Commons Votes, Bills)"
what: "An agent that looks things up in Parliament's official records: who an MP is, what was said in a debate, how people voted. Every answer links to the record."
measures: "How often the agent's tool calls are right first time on 30 real questions, and where the wrong answers come from."
result:
low:
high:
result_label:
---
The AI asks my code to look things up in Parliament's official records, and I build that back-and-forth by hand. The hard part is the vague questions ("the health secretary", "last Tuesday") and the lookups that find nothing, so the tools return errors the model can act on.

The experiment runs the same 30 questions, with answers computed from the API data, on three models from different providers, one of them open-weight and running locally.
