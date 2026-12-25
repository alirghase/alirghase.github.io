---
date: 2026-08-22
summary: Where you split a document affects what a search can find.
kind: concept
title: Chunking
---
## The idea

A chunk is a piece of a document that a search system can retrieve on its own. Imagine a guide that says “Atlas waits for the network for three seconds.” If the cut falls just before “three seconds”, the piece that mentions Atlas has lost the answer.

- **Fixed-size splitting** cuts after a set number of words or tokens.
- **Structural splitting** follows the document’s boundaries, such as sentences, paragraphs or headings.
- **Semantic splitting** looks for changes in meaning. One approach compares the [[Embeddings|embeddings]] of neighbouring sentences and cuts where the topic appears to shift.

## Why it matters

Short chunks can leave out context. Long chunks can bury a useful sentence in unrelated material. I’d compare different boundaries by asking the same questions and checking whether the retrieved passages contain enough information to answer them.

## Connections

- [[RAG]]
- Tokens and Context Windows
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering", 2026-08-22.

**Part of:** Agent Engineering
