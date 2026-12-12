---
date: 2026-08-22
summary: A second, more careful pass that picks the best 5 out of the first 50 results.
kind: concept
title: Reranking
---
## The idea

The first search is built for speed across millions of documents, so it returns a rough top 50. A reranker then reads each of those alongside the question, more slowly and carefully, and reorders them. Only the best few reach the model. The usual reranker is a cross-encoder: a model that reads the question and document together rather than separately.

## Why it matters / when it applies

Finding and ranking are different jobs: cheap and broad first, then expensive and precise. Without reranking, the model has to work through more irrelevant text than it needs to.

## Connections

- [[RAG]]
- [[Vector Databases]]
- [[Hybrid Search]]
- [[Chunking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering" — personal list, 2026-08-22.

**Part of:** Agent Engineering
