import assert from "node:assert/strict";
import { test } from "node:test";
import { sample } from "../data/sample.ts";
import { askPrompt, checkBrief, numbers, parseBrief, researchPrompt, type Brief } from "../lib/brief.ts";
import { renderHtml } from "../lib/render.ts";
import { flatten, quoteOnPage, verifySources } from "../lib/verify.ts";

const change = (edit: (b: Brief) => void) => { const b = structuredClone(sample); edit(b); return b; };
const fixes = (b: Brief) => checkBrief(b).filter((p) => p.level === "fix").map((p) => `${p.where}: ${p.message}`);

test("the sample passes every check", () => assert.deepEqual(checkBrief(sample), []));

test("a number that isn't in the source is caught", () => {
  assert.match(fixes(change((b) => { b.findings[0].detail = "It has 312 replies."; })).join(), /Finding 1: 312 isn't/);
  assert.match(fixes(change((b) => { b.headline = "40% leave because of the freezer"; })).join(), /Headline: 40/);
  // Right number, wrong source.
  assert.match(fixes(change((b) => { b.findings[2].detail = "Rivals charge $29."; })).join(), /Finding 3: 29/);
});

test("numbers match across formats", () => {
  assert.deepEqual(numbers("$1,200.50 and 12% of 3,000"), ["1200.5", "12", "3000"]);
});

test("findings need real sources", () => {
  assert.match(fixes(change((b) => { b.findings[0].sources = []; })).join(), /No source/);
  assert.match(fixes(change((b) => { b.findings[0].sources = ["s9", "s1", "s2"]; })).join(), /isn't listed/);
  assert.match(fixes(change((b) => { b.sources[0].url = "javascript:alert(1)"; })).join(), /web address/);
  assert.match(fixes(change((b) => { b.sources[0].quote = ""; })).join(), /word-for-word/);
});

test("long text, hype and leading questions are flagged", () => {
  assert.match(fixes(change((b) => { b.findings[0].detail = "word ".repeat(36); })).join(), /36 words/);
  const looks = checkBrief(change((b) => { b.findings[0].headline = "A game-changing freezer"; b.beliefs[0].question = "Don't you hate freezers?"; })).map((p) => p.message).join();
  assert.match(looks, /sounds like an ad/);
  assert.match(looks, /leans/);
});

test("answers from people need a group, a count and a date, and can't be synthetic", () => {
  const people = { question: "Why?", who: "US dog owners", n: 100, when: "January 2027", answers: [{ label: "No room", percent: 41 }] };
  assert.deepEqual(fixes(change((b) => { b.people = people; })), []);
  assert.match(fixes(change((b) => { b.people = { ...people, n: 0 }; })).join(), /how many/);
  assert.match(fixes(change((b) => { b.people = { ...people, who: "Synthetic dog owners" }; })).join(), /real people only/);
});

test("reads a brief out of a chat reply", () => {
  const reply = `Here's what I found {roughly}.\n\n\`\`\`json\n${JSON.stringify(sample)}\n\`\`\`\nWant more?`;
  assert.deepEqual(parseBrief(reply), sample);
  assert.deepEqual(parseBrief(JSON.stringify(sample)), sample);
  assert.throws(() => parseBrief("sorry, no"), /Couldn't find/);
  assert.throws(() => parseBrief('{"a":1}'), /isn't a brief/);
});

test("the page escapes everything and never links to a script", () => {
  const html = renderHtml(change((b) => { b.headline = "<script>x</script>"; b.sources[0].url = "javascript:alert(1)"; b.sources[1].url = 'https://a.example/"onclick="x'; }));
  assert.ok(!html.includes("<script"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(!html.includes('"onclick'));
});

test("quotes are found through markup, curly quotes and entities", () => {
  const page = "<style>no</style><p>We&#8217;re <b>raising</b> prices by $<span>1,200</span>&nbsp;a year.</p><p>Next year, too.</p>";
  assert.ok(quoteOnPage("We're raising prices by $1,200 a year", page));
  assert.ok(quoteOnPage("We're raising prices ... Next year, too.", page));
  assert.ok(!quoteOnPage("Next year ... raising prices", page));
  assert.ok(!quoteOnPage("We're raising prices by $1,20", page));
  assert.ok(!quoteOnPage("We're lowering prices", page));
  assert.equal(flatten("3.5% <i>up</i>."), "3.5% up");
});

test("verify tells a missing quote apart from a page that won't open", async () => {
  const brief = change((b) => { b.sources.length = 3; });
  const results = await verifySources(brief, async (url) => {
    if (url === brief.sources[2].url) throw new Error("offline");
    return { ok: true, text: async () => `<p>${brief.sources[0].quote}</p>` };
  });
  assert.deepEqual(results.map((r) => r.verdict), ["found", "not found", "couldn't open"]);
});

test("prompts carry the setup and keep people in charge of spending", () => {
  const prompt = researchPrompt({ prospect: 'A "B" Co', market: "tea", offer: "ads", from: "" });
  assert.equal(parseBriefShape(prompt).prospect, 'A "B" Co');
  assert.match(askPrompt(sample), /Don't confirm the price/);
});
function parseBriefShape(prompt: string) { return JSON.parse(prompt.match(/```json\n([\s\S]*?)```/)![1]) as Brief; }
