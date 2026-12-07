---
name: Bolbol
title: A Persian tutor that lives on my phone
what: A privacy-first app for learning spoken Tehrani Persian, built with Claude. Every tool takes in my own Persian, has Claude check it, and turns the result into flashcards and an error log, scheduled with FSRS spaced repetition.
status: Live
who: Me, then other heritage learners
stack:
  - TypeScript
  - Preact
  - Vite PWA
  - Claude API
  - ts-fsrs
  - Dexie (IndexedDB)
  - zod
app: https://alirghase.github.io/bolbol/lab/
code: https://github.com/alirghase/bolbol
order: 1
skills:
  - skill: Structured LLM output
    level: Main
    learn: Every Claude call returns a typed object checked against a zod schema, so the app never parses prose. A reply that doesn't match is an error the app handles, not a guess.
  - skill: Model routing and cost control
    learn: Corrections and generation go to the strongest Claude model, extraction and glossing to the fastest one. A shared Persian system prompt is cached, every call's cost is logged on the device, and a monthly budget warns at 70% and pauses non-daily tools at 90%.
  - skill: Spec-driven building with a coding agent
    learn: Each tool starts as a written spec with acceptance criteria, then gets built with Claude Code one pull request at a time.
  - skill: Local-first privacy
    learn: There is no server. Data lives in the browser, the learner brings their own API keys, recordings stay on the device and names are redacted before a transcript leaves it.
---
I'm a heritage Persian speaker: I understand far more than I can say. Bolbol (بلبل, *nightingale*) is the app I'm building to close that gap, aiming for fluent conversation by June 2027. It grew out of [Persian 1000](https://alirghase.github.io/bolbol/), my phrase deck, and now holds a set of tools around eight daily habits: learn, memorise, use, speak, converse, listen, write and read.

![[bolbol-today.jpg]]

## What's in it

More than a dozen tools are live so far, each added in its own pull request:

- **Sara**, a conversation partner who talks like a friend from Tehran, by voice or typing. When I'm stuck I can say it in English, and she gives me the Persian and has me say it back.
- **Verb Ladder and Verb Coach**: fast conjugation drills in spoken forms, and a coach that asks one question at a time and explains the rule when I miss.
- **Conversation Debrief**: paste a chat with a friend, or retell a call, and get my mistakes, the Persian for the bits I said in English, and new cards.
- **Daftar**, a bedtime journal: Claude corrects it, rewrites it in spoken and formal Persian, then I rewrite it from memory.
- **Clip Miner**: pick 90 seconds of any Persian audio, type what I hear and see what I missed.
- **Graded Reader**: short stories where about 95% of the words are ones I already know, in spoken and written Persian.
- **Graded Listening**: two Tehranis talk at my level; I listen with no text, answer three questions, then drill it.
- **Fluency Mirror**: timed monologues that track words per minute, pauses and three fixes.

![[bolbol-sara.jpg]]

## How it's built

Persian text has its own rules that a general model gets wrong without help, so the app has its own normaliser for Persian letters and the zero-width joiner, and it tags every sentence as spoken or formal Persian rather than "correcting" one into the other. When it cleans up a transcript of my speech, it may only fix spelling, never my grammar; the mistakes are reported separately. The Persian rules and the verb engine have golden tests.

It's a PWA, so it installs on my phone, works offline apart from the AI calls, and keeps everything on the device.
