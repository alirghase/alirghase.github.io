---
lab: 4
title: "Does the answer match the official label, and can a judge tell when it doesn't?"
skill: "Evals and an LLM judge"
field: "Medicine"
data: "openFDA drug labels"
what: "An agent that answers questions about medicines from their official labels, and the evals that check it."
measures: "How often an LLM judge passes an answer that quietly dropped a safety condition."
result:
low:
high:
result_label:
---
An agent answers questions about medicines from their official US labels. I read its real runs, sort what went wrong, and write test questions whose right answers come straight from the label data.

The score comes with an honest margin of error, and I check whether a second model, acting as a judge, can spot the answers that left out a safety condition. It never gives personal dosing advice.
