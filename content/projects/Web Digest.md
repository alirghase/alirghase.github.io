---
lab: 8
title: "Can a web page take over your agent?"
skill: "Prompt injection"
field: "The open web"
data: "Hacker News, Common Crawl"
what: "An agent that reads the day's top stories and writes a short digest, built to resist instructions hidden in web pages."
measures: "How often hidden instructions succeed against each defence, tested on locally hosted copies of pages."
result:
low:
high:
result_label:
---
I hide instructions inside copies of web pages that try to make the agent leak notes or send email, and measure how well each defence stops them. The attacks only ever run against pages I host myself.

I also count how many real pages already contain instructions aimed at AI agents.
