# Prospect Brief

**Live demo:** [prospect-brief-lake.vercel.app](https://prospect-brief-lake.vercel.app) (made-up company to start, free, no keys)

**Cold outreach works better when you give something first. Prospect Brief turns AI research on a prospect's market into one page they can use, and checks that every number has a source.**

You bring the assistant you already use, like Claude or ChatGPT. This gives it a research prompt, checks what comes back, and lays it out on a single page to print or send. It's free and needs no API key.

![A one-page brief on a made-up dog food company, with numbered sources and a check that finds nothing to fix](docs/screenshot.png)

## Try it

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

<!-- tagline:start (edit docs/tagline.md in flashpoint-ai/mcp-examples) -->
**[Flashpoint MCP](https://docs.flashpoint.ai):** Survey real people from any AI agent, and pay per call in USDC.

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```
<!-- tagline:end -->

## Use it from Claude Code

This is the quickest way. Claude does the research, fixes what the checks find, and makes the page.

```bash
mkdir -p .claude/skills && cp -r skills/prospect-brief .claude/skills/
```

Then ask: "Make a prospect brief for Acme Running. I run paid social."

For deeper research on a whole market, see [Desk to Field](https://github.com/flashpoint-ai/desk-to-field).

## Deploy your own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fprospect-brief&project-name=prospect-brief&repository-name=prospect-brief)

There are no settings and no secrets. What people type stays in their browser.

## Change it

| To change | Edit |
| --- | --- |
| The research prompt | `researchPrompt` in `lib/brief.ts` |
| The checks and length limits | `checkBrief` and `LIMITS` in `lib/brief.ts` |
| How the page looks | `lib/render.ts`. The page is one HTML file with its styles inside |

`npm test` covers the checks, the quote matching and the page.

## License

MIT
