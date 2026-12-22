export interface Source {
  id: string;
  title: string;
  url: string;
  /** Word for word from the page. It has to back up the finding on its own. */
  quote: string;
}

export interface Finding {
  headline: string;
  detail: string;
  /** Ids of the sources that back it up. */
  sources: string[];
}

export interface Belief {
  /** Something the prospect probably takes for granted. */
  belief: string;
  /** A neutral question that would test it with their customers. */
  question: string;
}

/** Answers from real people, if you asked some. */
export interface People {
  question: string;
  /** Who answered, e.g. "US dog owners who buy food online". */
  who: string;
  /** How many answered. */
  n: number;
  /** When, e.g. "January 2027". */
  when: string;
  answers: { label: string; percent: number }[];
}

export interface Brief {
  prospect: string;
  market: string;
  headline: string;
  findings: Finding[];
  beliefs: Belief[];
  sources: Source[];
  /** Printed at the bottom, e.g. "Sam Ortiz, Fieldnote Studio, sam@example.com". */
  from?: string;
  date?: string;
  people?: People;
}

export interface Problem {
  /** "fix" blocks the brief. "look" is worth a second read. */
  level: "fix" | "look";
  where: string;
  message: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const list = (v: unknown) => (Array.isArray(v) ? v.filter(isRecord) : []);

/** Reads a brief from plain JSON or from a chat reply with JSON somewhere in it. */
export function parseBrief(input: string): Brief {
  const candidates = [input, ...[...input.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]).reverse(), input.slice(input.indexOf("{"), input.lastIndexOf("}") + 1)];
  let data: unknown;
  for (const candidate of candidates) {
    try {
      data = JSON.parse(candidate);
      if (isRecord(data)) break;
    } catch { /* try the next one */ }
  }
  if (!isRecord(data)) throw new Error("Couldn't find a brief in that. Paste the whole reply, including the part in { }.");
  const brief: Brief = {
    prospect: text(data.prospect),
    market: text(data.market),
    headline: text(data.headline),
    findings: list(data.findings).map((f) => ({ headline: text(f.headline), detail: text(f.detail), sources: Array.isArray(f.sources) ? f.sources.map(String) : [] })),
    beliefs: list(data.beliefs).map((b) => ({ belief: text(b.belief), question: text(b.question) })),
    sources: list(data.sources).map((s, i) => ({ id: text(s.id) || String(s.id ?? `s${i + 1}`), title: text(s.title), url: text(s.url), quote: text(s.quote).replace(/^["\u201C]|["\u201D]$/g, "") })),
  };
  if (text(data.from)) brief.from = text(data.from);
  if (text(data.date)) brief.date = text(data.date);
  if (isRecord(data.people)) {
    const p = data.people;
    brief.people = { question: text(p.question), who: text(p.who), n: Number(p.n), when: text(p.when), answers: list(p.answers).map((a) => ({ label: text(a.label), percent: Number(a.percent) })) };
  }
  if (!brief.prospect || !brief.findings.length) throw new Error("That JSON isn't a brief. It needs a prospect and findings.");
  return brief;
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const HYPE = /\b(?:revolutionary|game.?chang\w+|best.in.class|world.class|cutting.edge|unlock\w*|leverag\w+|synerg\w+|supercharge\w*|seamless\w*|disrupt\w*|unparalleled|skyrocket\w*)\b/i;

/** Every number in the text, in one form, so "$1,200" and "1200" match. */
export function numbers(s: string): string[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => String(Number(m[0].replaceAll(",", ""))));
}

/** Longest text that still fits one printed page. */
export const LIMITS = { headline: 16, findingHeadline: 12, detail: 35, belief: 16, question: 25, findings: 4, beliefs: 3 };

/** Characters that fit on one printed page: at normal size, then at the smaller size. */
export const PAGE = { roomy: 1900, full: 3100 };

/** Roughly how much of the page the brief fills. Short lines still take up a whole line. */
export function lengthOf(brief: Brief): number {
  const lines = (s: string, width: number) => Math.ceil(s.length / width) * width;
  const people = brief.people;
  return brief.headline.length * 2
    + brief.findings.reduce((n, f) => n + lines(f.headline, 45) + lines(f.detail, 50), 0)
    + brief.beliefs.reduce((n, b) => n + lines(b.belief, 90) + lines(b.question, 95), 0)
    + brief.sources.reduce((n, s) => n + lines(s.title + s.quote, 130) * 0.7, 0)
    + (people ? 150 + lines(people.question, 90) + people.answers.length * 85 : 0);
}

export function safeUrl(url: string): URL | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed : null;
  } catch {
    return null;
  }
}

export function checkBrief(brief: Brief): Problem[] {
  const problems: Problem[] = [];
  const add = (level: Problem["level"], where: string, message: string) => problems.push({ level, where, message });
  const long = (where: string, s: string, most: number) => { if (words(s) > most) add("fix", where, `${words(s)} words. Cut it to ${most} so the brief stays on one page.`); };
  const sources = new Map(brief.sources.map((s) => [s.id, s]));
  const used = new Set(brief.findings.flatMap((f) => f.sources));

  if (!brief.headline) add("fix", "Headline", "Missing.");
  long("Headline", brief.headline, LIMITS.headline);
  const backed = new Set(brief.findings.flatMap((f) => f.sources.flatMap((id) => numbers(sources.get(id)?.quote ?? ""))));
  const loose = numbers(brief.headline).filter((n) => !backed.has(n));
  if (loose.length) add("fix", "Headline", `${loose.join(", ")} isn't in any quote below.`);
  if (brief.findings.length < 3) add("look", "Findings", "Fewer than 3. A prospect may not see a pattern.");
  if (brief.findings.length > LIMITS.findings) add("fix", "Findings", `Keep the best ${LIMITS.findings}.`);
  if (brief.beliefs.length > LIMITS.beliefs) add("fix", "Beliefs", `Keep the best ${LIMITS.beliefs}.`);
  if (!brief.beliefs.length) add("look", "Beliefs", "None listed. They give the prospect a reason to reply.");
  if (sources.size < brief.sources.length) add("fix", "Sources", "Two sources share an id.");

  brief.findings.forEach((f, i) => {
    const where = `Finding ${i + 1}`;
    if (!f.headline || !f.detail) add("fix", where, "Needs a headline and a detail.");
    long(where, f.headline, LIMITS.findingHeadline);
    long(where, f.detail, LIMITS.detail);
    const cited = f.sources.flatMap((id) => sources.get(id) ?? []);
    if (!cited.length) add("fix", where, "No source. Add one or cut the finding.");
    if (cited.length < f.sources.length) add("fix", where, "Points to a source that isn't listed.");
    const quoted = new Set(cited.flatMap((s) => numbers(s.quote)));
    const missing = [...new Set(numbers(`${f.headline} ${f.detail}`))].filter((n) => !quoted.has(n));
    if (cited.length && missing.length) add("fix", where, `${missing.join(", ")} isn't in the quoted source.`);
  });
  brief.beliefs.forEach((b, i) => {
    const where = `Belief ${i + 1}`;
    if (!b.belief || !b.question) add("fix", where, "Needs a belief and a question.");
    long(where, b.belief, LIMITS.belief);
    long(where, b.question, LIMITS.question);
    if (/\b(?:don'?t you|wouldn'?t you|do you agree|how much do you (?:love|like|enjoy))\b/i.test(b.question)) add("look", where, "The question leans toward an answer.");
  });
  for (const s of brief.sources) {
    const where = `Source ${s.id}`;
    if (!safeUrl(s.url)) add("fix", where, "Needs a full web address.");
    if (!s.title) add("fix", where, "Needs a title.");
    if (words(s.quote) < 4) add("fix", where, "Needs a word-for-word quote from the page.");
    else if (words(s.quote) > 60) add("look", where, "Long quote. Keep the sentence that matters.");
    if (!used.has(s.id)) add("look", where, "No finding uses it.");
  }
  if (lengthOf(brief) > PAGE.full) add("fix", "Length", "Too long for one page. Cut a belief, a source or some words.");
  const sites = new Set(brief.sources.flatMap((s) => safeUrl(s.url)?.hostname.replace(/^www\./, "") ?? []));
  if (brief.sources.length >= 3 && sites.size < 2) add("look", "Sources", "They all come from one site.");
  for (const s of [brief.headline, ...brief.findings.flatMap((f) => [f.headline, f.detail])]) {
    const hype = s.match(HYPE);
    if (hype) add("look", "Wording", `"${hype[0]}" sounds like an ad.`);
  }
  if (brief.people) {
    const p = brief.people;
    if (!p.question || !p.who || !p.when || !(p.n > 0) || !p.answers.length) add("fix", "People", "Say who answered, how many, when, and what you asked.");
    if (p.answers.some((a) => !a.label || !(a.percent >= 0 && a.percent <= 100))) add("fix", "People", "Every answer needs a label and a percent from 0 to 100.");
    if (p.n > 0 && p.n < 50) add("look", "People", `Only ${p.n} people. Say it's a small group.`);
    if (/synthetic|simulated|persona/i.test(`${p.who} ${p.when}`)) add("fix", "People", "This section is for real people only.");
  }
  return problems.sort((a, b) => (a.level === b.level ? 0 : a.level === "fix" ? -1 : 1));
}

export interface Setup {
  prospect: string;
  market: string;
  offer: string;
  from: string;
}

/** Paste this into any assistant that can search the web. */
export function researchPrompt({ prospect, market, offer, from }: Setup): string {
  return `Research a prospect for me and write a one-page brief I can send them for free. It should be useful even if they never reply.

Prospect: ${prospect || "[company]"}
Their market: ${market || "[market]"}
What I do: ${offer || "[one line]"}

Search the web and open the pages you use. Look at:
- The prospect's own site: what they sell, prices, promises
- 3 to 5 competitors: prices, and what they do differently
- What customers say in public reviews, forums and news
- Recent changes: launches, price moves, results

Then write:
- "headline": the one thing they'd most want to know, ${LIMITS.headline} words or fewer
- "findings": the best 3 or 4. Each has a "headline" (${LIMITS.findingHeadline} words or fewer), a "detail" (${LIMITS.detail} words or fewer) and the ids of its sources
- "beliefs": 2 or 3 things they probably take for granted. For each, a neutral question their customers could answer in a survey
- "sources": every page you used, with a word-for-word "quote" that backs up the finding on its own

Rules:
- Only use pages you opened. Copy quotes exactly. Don't stitch two sentences together.
- Every number you write must appear in a quoted source. If you can't quote it, leave it out.
- Say what's happening, not what they should buy. Don't mention what I do.
- Be fair to the prospect. No insults and no guesses about private matters.
- Plain words.
- If you can't find 3 good findings, give me fewer and tell me what's missing.

Reply with one JSON block in this shape:

\`\`\`json
{
  "prospect": ${JSON.stringify(prospect || "")},
  "market": ${JSON.stringify(market || "")},
  "headline": "",
  "findings": [{ "headline": "", "detail": "", "sources": ["s1"] }],
  "beliefs": [{ "belief": "", "question": "" }],
  "sources": [{ "id": "s1", "title": "", "url": "https://", "quote": "" }],
  "from": ${JSON.stringify(from || "")}
}
\`\`\``;
}

/** What to paste into an agent that has the Flashpoint MCP. */
export function askPrompt(brief: Brief): string {
  return `Use the Flashpoint MCP to check one belief with real people, so I can add their answers to a brief I'm sending.

Market: ${brief.market}
Who to ask: people who buy in this market. [Make this specific]

Beliefs I could check. Pick the one where the answer would matter most, and tell me why:
${brief.beliefs.map((b) => `- ${b.belief} Question: ${b.question}`).join("\n")}

1. Draft a survey of 3 questions or fewer with tool_survey. Keep the wording neutral and don't name ${brief.prospect} as the sponsor.
2. Show me the questions and fix what I flag.
3. Get a price for 100 real people with panel, action "recruit". Do not use synthetic respondents.
4. Stop there. Don't confirm the price or pay for the panel until I say so. Tell me what each call cost.

When the answers are in, give me this to add to the brief:
"people": { "question": "", "who": "", "n": 0, "when": "", "answers": [{ "label": "", "percent": 0 }] }`;
}
