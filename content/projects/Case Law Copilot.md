---
lab: 7
title: "Can it find the case that matters and quote the exact paragraph?"
skill: "Retrieval and long context"
field: "Law"
data: "UK court judgments, legislation.gov.uk"
what: "An agent that searches court judgments and quotes the numbered paragraph that supports its answer."
measures: "Which search method finds the right paragraph most often, and when reading the whole judgment beats retrieval."
result:
low:
high:
result_label:
---
Judgments cite each other, which gives thousands of right answers for free: if one judgment quotes a paragraph of another, that paragraph is the answer.

I use that to compare ways of searching (keywords, vectors, both together) and to find the point where putting the whole judgment in front of the model works better than searching it.
