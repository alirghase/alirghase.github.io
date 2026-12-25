---
date: 2026-08-22
summary: Store vectors and search for neighbours using a chosen measure of similarity.
kind: concept
title: Vector Databases
---
## The idea

A vector database stores vectors such as text [[Embeddings]], often alongside the original text or an identifier. An existing database can also support vector search. For example, pgvector adds it to PostgreSQL.

An exact search can compare the query with every eligible vector and return the closest matches. An approximate index such as HNSW or IVFFlat can speed up the search, but it may miss some of those neighbours.

## Why it matters / when it applies

Start with exact search as a baseline. Suppose an approximate search returns eight of the ten neighbours found by exact search using the same distance measure. Its recall at ten for that query is 80%.

That figure measures agreement with exact search. Whether the passages answer the question is a separate judgement. Check both, along with response time and memory use, before choosing an index.

## Further reading

[pgvector on exact and approximate search](https://github.com/pgvector/pgvector)

## Connections

- [[Embeddings]]
- [[RAG]]
- [[Hybrid Search]]
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
