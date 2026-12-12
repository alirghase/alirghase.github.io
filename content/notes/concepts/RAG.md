---
date: 2026-08-22
summary: Look up the relevant documents first, then answer from them.
kind: concept
title: RAG
---
## The idea

RAG (retrieval-augmented generation) means: before the model answers, search a store of documents for the most relevant passages and put them in front of it. The model then answers from real, current, checkable text instead of only what it remembers from training.

## Why it matters / when it applies

Use it when answers must be up to date, must cite a source, or depend on private data the model never saw. Skip it for tasks that are pure reasoning or writing, with nothing to look up.

## Connections

- [[Embeddings]]
- [[Vector Databases]]
- [[Hybrid Search]]
- [[Reranking]]
- [[Chunking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering" — personal list, 2026-08-22.

**Part of:** Agent Engineering
