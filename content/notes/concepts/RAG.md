---
date: 2026-08-22
summary: Retrieve relevant material and give a language model that context when
  it generates an answer.
kind: concept
title: RAG
---
## The idea

RAG stands for retrieval-augmented generation. In a simple version, a search system finds passages related to a question. The application includes those passages with the question in the model’s input. Search can use keywords, [[Embeddings]] or both.

Suppose you ask how long Atlas waits for a page to load. A passage that says “three seconds” gives the model a number. The surrounding sentence explains what happens then. If the network is still silent, the app can show a saved copy, provided one exists.

## Why it matters / when it applies

Use retrieval when the answer depends on a particular source, such as the current version of an app. The source can be stale, search can miss the right paragraph and the model can misread it.

Check each step separately. Did the retrieved passages contain the answer? Does the answer preserve the conditions in the source? A citation helps a reader check those details, but it cannot guarantee accuracy.

## Further reading

[Lewis and colleagues on retrieval-augmented generation](https://arxiv.org/abs/2005.11401)

## Connections

- [[Embeddings]]
- [[Vector Databases]]
- [[Hybrid Search]]
- [[Reranking]]
- [[Chunking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
