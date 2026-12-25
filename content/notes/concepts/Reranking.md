---
date: 2026-08-22
summary: Score a shortlist again to put the most useful passages nearer the top.
kind: concept
title: Reranking
---
## The idea

A first search retrieves a set of candidates. A reranker assigns them new scores and sorts them again. A common choice is a cross-encoder, which reads the query and one passage together to judge their relevance.

For example, a search for “When does Atlas open a saved page?” might find a guide to saving changes and a description of the network timeout. A reranker can use the whole question to favour the timeout passage.

## Why it matters / when it applies

Look at where the right passage first appears. If it comes 18th and the model only sees five passages, reranking the top 20 could help. If the passage never reaches that shortlist, reordering it cannot help.

Scoring each pair takes time. Compare how often a useful passage reaches the final selection and how much longer the search takes. The shortlist size is a choice you can tune.

## Further reading

[Sentence Transformers on retrieval and reranking](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)

## Connections

- [[RAG]]
- [[Vector Databases]]
- [[Hybrid Search]]
- [[Chunking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
