# Prospect Brief

**Open a cold email with something the prospect wants to read.**

**[Try the live demo](https://prospect-brief-lake.vercel.app)** (made-up company, free, no keys)

## The problem

Your cold email looks like the other forty they got this week: a compliment, a pitch, a calendar link. You could send real research instead, but it takes hours per prospect. And if AI wrote it, one invented number and you've lost them.

## A better way

You send one page about their market that they'd have paid for. Every number has a source they can click. They reply because you told them something useful, not because you followed up five times.

## How Prospect Brief gets you there

1. **Get the research prompt.** Paste it into the assistant you already use, like Claude or ChatGPT.
2. **Check what comes back.** Every number needs a source, and every quote has to be on the page it came from. The page isn't written until the problems are fixed.
3. **Send one page.** A headline, three or four findings, and two or three beliefs worth checking, ready to print or attach.

It's free and needs no API key.

## Example output

**This is the sample brief. The company, its rivals, the sources and the quotes are all made up.** For Larkfield Pet, which sells fresh dog food by subscription:

> **Dog owners like the food. They leave because of the freezer.**
>
> - **Storage beats price as the top complaint.** Reviewers praise the food, then describe a freezer they can't close.
> - **Two rivals now ship smaller boxes.** One moved to weekly boxes that fit one shelf.
> - **Your smallest box is still two weeks of food.** For a large dog, that's most of a home freezer.
>
> **Worth checking:** "Customers who pause are trying to save money."

![The sample brief on one page, with numbered sources and a check that finds nothing to fix](docs/screenshot.png)

To make this page yourself, run `node scripts/brief.ts --sample --out sample.html`.

## Next steps

### What works now, and what needs a key

| | What you get | What you need |
| --- | --- | --- |
| **Now** | The whole app: the research prompt, the checks and the one-page brief | No key. An assistant that can search the web, like Claude or ChatGPT |
| **Ask people** | Whether the prospect's customers agree with one of the beliefs in the brief | Optional. The app writes a survey prompt to paste into an agent with the [Flashpoint MCP](https://docs.flashpoint.ai) |

### Try it

You need Node.js 22.18 or newer. The command line has no dependencies, so there is nothing to install:

```bash
git clone https://github.com/flashpoint-ai/prospect-brief
cd prospect-brief
node scripts/brief.ts --sample --out sample.html
```

Open `sample.html` to see the page. To make your own:

```bash
# 1. Get the research prompt. Paste it into an assistant that can search the web.
node scripts/brief.ts --prompt --prospect "Acme Running" --market "running shoes" \
  --offer "I run paid social" --from "Your name, you@example.com"

# 2. Save the reply as brief.json. Then check it, open every source, and make the page.
node scripts/brief.ts brief.json --verify --out brief.html
```

Prefer to click? Run `npm install && npm run dev`. The app does the same thing, except for opening the sources.

### Use it from Claude Code

This is the quickest way. Claude does the research, fixes what the checks find, and makes the page.

```bash
mkdir -p .claude/skills && cp -r skills/prospect-brief .claude/skills/
```

Then ask: "Make a prospect brief for Acme Running. I run paid social."

For deeper research on a whole market, see [Desk to Field](https://github.com/flashpoint-ai/desk-to-field).

### Ask real people

Want something in the brief that nobody else has? [Ask the prospect's buyers](#bring-an-answer-nobody-else-has) and add what they said.

<!-- tagline:start (edit docs/tagline.md in flashpoint-ai/mcp-examples) -->
**[Flashpoint MCP](https://docs.flashpoint.ai):** Survey real people from any AI agent, and pay per call in USDC.

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```
<!-- tagline:end -->

### Deploy your own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fprospect-brief&project-name=prospect-brief&repository-name=prospect-brief)

There are no settings and no secrets. What people type stays in their browser.

---

## What it checks

AI research sounds right even when it isn't. These are the mistakes that cost you a prospect's trust, so the page isn't written until they're fixed:

| Check | What it catches |
| --- | --- |
| Every number is in a quoted source | "40% of customers" that came from nowhere |
| Every finding has a source | Claims with nothing behind them |
| **Every quote is on the page** (`--verify`) | Quotes the AI made up or reworded |
| It fits on one page | A brief nobody finishes |

It also points out hype words, questions that lead the reader, and sources that all come from one site.

`--verify` runs on your computer and visits each page. Some sites block that, or build their text with scripts. When a page won't open you're told to check it by hand, never that it passed. If a page opens but hides its text, a real quote can show as missing.

**It can't tell whether a finding is fair or whether a source is any good.** Read the brief before you put your name on it.

## What the brief says

1. **One headline.** The thing they'd most want to know.
2. **Three or four findings** about their market, each with a numbered source.
3. **Two or three beliefs worth checking.** Things they probably take for granted, with a neutral question for each. This is what gets a reply.
4. **The sources,** quoted word for word.

The prompt tells the assistant to leave out what you sell. Put that in your email.

## Bring an answer nobody else has

Everything in the brief is already public. What the prospect can't look up is what their buyers think.

The app writes a prompt to check one of the beliefs. Paste it into an agent with the Flashpoint MCP. It drafts a short survey and gets you a price to ask real people, then waits for your OK. Drafting and pricing cost about 1 USDC in calls ([prices](https://flashpoint.ai/llms.txt)). The panel is extra, at the price you're quoted.

When the answers are in, add them to `brief.json` as `people` and they get their own box on the page, with how many people answered and when. That box is for real people only. Everything above works without it.

## Change it

| To change | Edit |
| --- | --- |
| The research prompt | `researchPrompt` in `lib/brief.ts` |
| The checks and length limits | `checkBrief` and `LIMITS` in `lib/brief.ts` |
| How the page looks | `lib/render.ts`. The page is one HTML file with its styles inside |

`npm test` covers the checks, the quote matching and the page.

## License

MIT
