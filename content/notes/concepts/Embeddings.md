---
date: 2026-08-22
summary: Represent text as vectors so a search system can compare meaning.
kind: concept
title: Embeddings
---
## The idea

An embedding model turns a piece of text into a list of numbers called a vector. For semantic search, the model is trained to place related meanings close together. One way to compare two vectors is cosine similarity, which measures how closely their directions align.

Imagine searching for “My signal is weak.” A model might put “slow connection” closer to that query than “weak password”, even though only the second phrase repeats a word from the query.

## Why it matters / when it applies

The ranking depends on the model and the language it learned from. Try a few queries where a small detail changes the answer. Can the search distinguish “works offline” from “doesn’t work offline”? If exact identifiers matter too, compare the results with [[Hybrid Search]].

## Further reading

[Sentence Transformers on semantic similarity](https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html)

## Connections

- [[RAG]]
- [[Vector Databases]]
- [[Hybrid Search]]
- Tokens and Context Windows

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
