---
date: 2026-08-22
summary: Combine keyword and vector rankings to find passages that either search
  might miss.
kind: concept
title: Hybrid Search
---
## The idea

A keyword search can use BM25 to score passages by the terms they share with a query, taking account of term frequency, rarity and document length. A vector search compares [[Embeddings]] to find related meanings. Hybrid search combines those signals.

One way to merge the lists is reciprocal rank fusion. Each result earns `1 / (k + rank)` for each list it appears in. Rank starts at 1. The constant `k` controls how much extra weight the top positions get.

## Why it matters / when it applies

Suppose “Atlas on a slow connection” comes second in both lists. Each winner appears in only one list. With equal weights and `k = 60`, the shared result earns `2/62`, beating each winner’s `1/61`.

That helps if the shared result actually answers the question. Check the combined ranking against both individual searches on queries with known answers.

## Further reading

[Microsoft on reciprocal rank fusion](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)

## Connections

- [[RAG]]
- [[Vector Databases]]
- [[Embeddings]]
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
