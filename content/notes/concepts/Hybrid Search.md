---
date: 2026-08-22
summary: Search by exact words and by meaning at the same time, then merge the results.
kind: concept
title: Hybrid Search
---
## The idea

Hybrid search runs two searches at once. Keyword search (BM25, the classic search-engine method) finds exact words. Meaning search ([[Embeddings]]) finds similar ideas. The two result lists are then merged into one, often with a simple method called Reciprocal Rank Fusion (RRF), which rewards documents that rank high in either list.

## Why it matters / when it applies

Meaning search quietly misses exact matches like product codes, names and acronyms. Keyword search misses the same idea said in different words. Using both covers both gaps.

## Connections

- [[RAG]]
- [[Vector Databases]]
- [[Embeddings]]
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering" — personal list, 2026-08-22.

**Part of:** Agent Engineering
