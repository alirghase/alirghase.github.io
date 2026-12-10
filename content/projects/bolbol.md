---
name: Bolbol
title: A Persian tutor that lives on my phone
what: A privacy-first app for learning spoken Tehrani Persian, built with Claude. A voice conversation partner, AI corrections, verb drills, listening and reading tools, and phrase review with FSRS spaced repetition, on the phone and as a Mac app.
status: Live
who: Me, then other learners
stack:
  - TypeScript
  - Preact
  - Vite PWA
  - Tauri (Mac app)
  - Claude API
  - Azure speech
  - ts-fsrs
  - Dexie (IndexedDB)
  - zod
app: https://alirghase.github.io/bolbol/
code: https://github.com/alirghase/bolbol
order: 1
skills:
  - skill: Structured LLM output
    level: Main
    learn: Every Claude call returns a typed object checked against a zod schema, so the app never parses prose. A reply that doesn't match is an error the app handles, not a guess.
  - skill: Model routing and cost control
    learn: Corrections and generation go to the strongest Claude model, extraction and glossing to the fastest one. A shared Persian system prompt is cached (a Sara turn costs about half a cent), every call's cost is logged on the device, and a monthly budget warns at 70% and pauses non-daily tools at 90%.
  - skill: Prompt evals
    learn: Prompt changes are scored against synthetic test cases before they ship. The formal-reading tools score 97% (Register Switcher) and 100% (Graded Reader).
  - skill: Spec-driven building with a coding agent
    learn: Each tool starts as a written spec with acceptance criteria, then gets built with Claude Code one pull request at a time.
  - skill: Local-first privacy
    learn: There is no server. Data lives on the device, the learner brings their own API keys, recordings stay on the device and names are redacted before a transcript leaves it.
---
I understand far more Persian than I can say. Bolbol (بلبل, *nightingale*) is the app I'm building to close that gap. It started as Persian 1000, my phrase deck, which is now Bolbol's Phrases screen, and it has grown into one app built around eight daily habits: learn, memorise, use, speak, converse, listen, write and read.

![[bolbol-today.jpg]]

## What's in it

Thirteen of the eighteen planned tools are live, each added in its own pull request:

**Speak and converse**
- **Sara**, a voice conversation partner who talks like a friend from Tehran. I talk or type; when I'm stuck I say it in English, she gives me the Persian and has me say it back. Each chat ends with a recap, my mistakes and new cards.
- **Conversation Debrief**: paste a chat with a friend, or retell a call, and Claude finds my mistakes, gives me the Persian for the bits I said in English, and makes cards from them.
- **Daftar**, a bedtime journal: Claude corrects it, rewrites it in spoken and formal Persian, then I rewrite it from memory.
- **Fluency Mirror**: timed 4-3-2 monologues that track words per minute and pauses, with three fixes each time.

**Memorise**
- **Phrase review**: 1,000+ everyday phrases, reviewed Anki-style with FSRS spaced repetition, with new, learning and mature counts on my dashboard.
- **Verb Ladder and Verb Coach**: fast conjugation drills in spoken forms, and a coach that asks one question at a time and explains the rule when I miss.

**Listen**
- **Graded Listening**: two Tehranis talk at my level; I listen with no text, answer three questions, then drill it.
- **Clip Miner**: pick 90 seconds of any Persian audio, type what I hear and see what I missed.

**Read and write formal Persian**
- **Register Switcher**: turn spoken Persian into written Persian and back, with every change explained by a rule.
- **Graded Reader**: short stories where about 95% of the words are ones I already know.
- **Popup Reader**: tap any word for its meaning, vowels and spoken form.

**Milestones** mark 37 checkpoints lined up with my monthly self-tests (600 phrases, 100 words a minute), with an optional evening nudge on my phone if I haven't practised.

![[bolbol-sara.jpg]]

## How it's built

Persian text has its own rules that a general model gets wrong without help, so the app has its own normaliser for Persian letters and the zero-width joiner, and it tags every sentence as spoken or formal Persian rather than "correcting" one into the other. When it cleans up a transcript of my speech, it may only fix spelling, never my grammar; the mistakes are reported separately. The Persian rules and the verb engine have golden tests.

It's a PWA, so it installs on my phone, works offline apart from the AI calls, and keeps everything on the device. There's also a Mac app: [download Bolbol.dmg](https://github.com/alirghase/bolbol/releases/latest/download/Bolbol.dmg). It's a small Tauri shell around the live site, so every update reaches it without a new download. It isn't notarised yet, so the first launch needs System Settings › Privacy & Security › Open Anyway.
