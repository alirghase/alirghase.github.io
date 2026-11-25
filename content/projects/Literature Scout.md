---
lab: 2
title: "Can an agent map a research field in 100 steps without inventing a paper?"
skill: "The agent loop and context engineering"
field: "Science"
data: "OpenAlex, arXiv"
what: "An agent that reads its way through a research field, one search at a time, and decides when it's done."
measures: "Four ways of managing what the agent keeps in context, scored against a published survey's reading list, and the number of made-up citations."
result:
low:
high:
result_label:
---
Mapping a field takes around 100 searches, each depending on the last, and the model's working memory fills up as it goes. I build the loop that picks the next step and knows when to stop.

Then I compare four ways of deciding what the model keeps in front of it: everything, clearing old results, summarising, and a notes file. Each map is checked against a real published survey's reading list.
