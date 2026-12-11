---
name: Bolbol
title: A Persian tutor that lives on my phone
what: An app that helps me speak everyday Persian, built with Claude. I talk with an AI friend, get my mistakes corrected, drill verbs, listen, read, and review phrases at the right time. It works on my phone and as a Mac app.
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
measures: How often the Register Switcher turns spoken Persian into written Persian, or back, correctly. Scored on 39 test cases.
result: 97%
low: 87
high: 99.5
order: 1
skills:
  - skill: Getting reliable answers from an AI
    level: Main
    learn: Every answer from Claude must fit a fixed shape that the app checks. If it doesn't fit, the app treats it as an error. It never guesses.
  - skill: Keeping AI costs low
    learn: Hard jobs, like correcting my Persian, go to the strongest Claude model. Simple jobs go to the fastest, cheapest one. The app saves and reuses the instructions it sends every time, so one turn of chat costs about half a cent. It keeps a monthly budget, warns me at 70% and pauses the extra tools at 90%.
  - skill: Testing AI answers
    learn: Before a change to what the app asks Claude goes live, it is scored on a set of practice cases. The Register Switcher passes 38 of 39 cases and the Graded Reader 10 of 10.
  - skill: Building from a written plan with a coding agent
    learn: Each tool starts as a short written plan that says how to tell it works. Then I build it with Claude Code, one change at a time.
  - skill: Keeping data private
    learn: There is no server. Everything stays on my device, I use my own API key, and recordings never leave my phone. Names are removed before any text is sent to Claude.
---
I understand much more Persian than I can say. Bolbol (بلبل, *nightingale*) is the app I'm building to fix that. It started as a deck of 1,000 phrases. Now it's one app built around eight daily habits: learn, memorise, use, speak, chat, listen, write and read.

![[bolbol-sara.jpg]]

## What it does

13 of the 18 planned tools are ready. I add each one in its own update.

**Speaking**
- **Sara** is an AI friend from Tehran I can talk to out loud or by typing. If I get stuck, I say it in English. She tells me the Persian and I say it back. At the end I get a summary of my mistakes and new flashcards.
- **Conversation Debrief:** I paste in a chat with a friend, or describe a call. Claude finds my mistakes, tells me the Persian for the parts I said in English, and makes flashcards.
- **Daftar** is a bedtime diary. Claude corrects it and shows me how to say it in spoken and written Persian. Then I write it again from memory.
- **Fluency Mirror:** I talk about a topic three times, each time shorter. It measures how fast I speak and how often I pause.

**Remembering**
- **Phrase review:** over 1,000 everyday phrases, like flashcards. The app shows each one again just before I'd forget it.
- **Verb Ladder and Verb Coach:** quick drills on verb endings, plus a coach that asks one question at a time and explains when I get it wrong.

**Listening**
- **Graded Listening:** two people from Tehran chat at my level. I listen without text, answer three questions, then practise the hard parts.
- **Clip Miner:** I pick 90 seconds of any Persian audio, type what I hear, and see what I missed.

**Reading and writing**
- **Register Switcher:** spoken and written Persian are quite different. This tool turns one into the other and explains each change.
- **Graded Reader:** short stories where I already know about 95% of the words.
- **Popup Reader:** tap any word to see what it means and how to say it.

**Milestones** celebrate 37 goals, like 600 phrases learned or speaking 100 words a minute. If I haven't practised by the evening, my phone can remind me.

![[bolbol-today.jpg]]

## How it's built

AI often gets Persian spelling and grammar slightly wrong. So the app has its own rules for Persian letters and spacing, with tests. It also knows the difference between spoken and written Persian, and never "corrects" one into the other. When it writes down what I said, it only fixes spelling, never my grammar. My mistakes are listed separately.

You can add it to your phone's home screen like an app. It works offline, except for the AI parts. There's also a Mac app: [download Bolbol.dmg](https://github.com/alirghase/bolbol/releases/latest/download/Bolbol.dmg). It updates itself. The first time you open it, go to System Settings › Privacy & Security and click Open Anyway.
