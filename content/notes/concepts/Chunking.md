---
date: 2026-08-22
summary: Cut documents up where the meaning breaks, not every N words.
kind: concept
title: Chunking
---
## The idea

Before documents can be searched, they're cut into small pieces called chunks. Cutting every 500 words (fixed-size chunking) often splits a sentence or idea in half. Cutting at natural breaks such as paragraphs and sections (semantic chunking) keeps each piece whole and meaningful.

## Why it matters / when it applies

Bad chunking is one of the most common hidden reasons a RAG system gives poor answers. Search can only find pieces as good as the ones you cut. Half a sentence matches badly however good the search is.

## Connections

- [[RAG]]
- Tokens and Context Windows
- [[Reranking]]

---
*Source:* "21 concepts that make you dangerous in AI engineering" — personal list, 2026-08-22.

**Part of:** Agent Engineering
