---
date: 2026-08-22
summary: A database built to find similar items fast, among millions.
kind: concept
title: Vector Databases
---
## The idea

A vector database stores [[Embeddings]] with a special index that makes "find the 10 most similar items to this one" fast, even across millions or billions of entries. Without the index, it would have to compare against every single entry. The indexes are called approximate-nearest-neighbour indexes; HNSW and IVF are the common ones.

## Why it matters / when it applies

You need one once your collection is too big to search by brute force in memory. At that size, the index matters more than which embedding model you use.

## Connections

- [[Embeddings]]
- [[RAG]]
- [[Hybrid Search]]
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering" — personal list, 2026-08-22.

**Part of:** Agent Engineering
