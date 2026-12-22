import { lengthOf, PAGE, safeUrl, type Brief } from "./brief.ts";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const today = () => new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** One self-contained page. No scripts and nothing loaded from the web, so it's safe to email or print. */
export function renderHtml(brief: Brief): string {
  const order = new Map(brief.sources.map((s, i) => [s.id, i + 1]));
  const cites = (ids: string[]) => ids.flatMap((id) => order.get(id) ?? []).map((n) => `<a href="#s${n}" aria-label="Source ${n}">${n}</a>`).join("");
  const people = brief.people;
  // A full brief prints a little smaller, so it still fits on one page.
  const dense = lengthOf(brief) > PAGE.roomy;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brief.prospect)}: market brief</title>
<style>
@page { size: letter; margin: .55in .65in; }
* { box-sizing: border-box; margin: 0; }
body { font: 15px/1.45 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #15161a; background: #fff; max-width: 800px; margin: 0 auto; padding: 48px; }
h1 { font: 400 38px/1.08 Georgia, serif; letter-spacing: -.02em; margin: 10px 0 28px; text-wrap: balance; }
h2 { font: 400 22px/1.2 Georgia, serif; margin: 28px 0 12px; }
h3 { font-size: 16px; line-height: 1.3; margin-bottom: 4px; }
.meta { display: flex; justify-content: space-between; gap: 16px; color: #5a5b63; font-size: 13px; }
.findings { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.findings > div { background: #f4f2ec; border-radius: 10px; padding: 16px; }
sup a, .n { font-weight: 700; color: #3651c9; text-decoration: none; }
sup { line-height: 0; } sup a + a { margin-left: 3px; }
.beliefs { padding: 0; list-style: none; display: grid; gap: 10px; }
.beliefs p { color: #5a5b63; }
.people { background: #fdebe3; border-radius: 10px; padding: 16px; margin-top: 12px; }
.people li { display: grid; grid-template-columns: 1fr 2fr 44px; gap: 12px; align-items: center; margin-top: 6px; }
.people ul { list-style: none; padding: 0; }
.people i { display: block; height: 10px; border-radius: 9px; background: #c8430f; }
.people b { text-align: right; }
.small { font-size: 12.5px; color: #5a5b63; }
.sources { padding: 0; list-style: none; display: grid; gap: 5px; font-size: 11.5px; line-height: 1.4; }
.sources li { display: grid; grid-template-columns: 16px 1fr; }
.sources a { color: inherit; }
.sources li:target { background: #e8ecfb; }
footer { margin-top: 20px; font-size: 13px; font-weight: 600; }
@media print { body { padding: 0; max-width: none; font-size: 13.5px; } h1 { font-size: 34px; margin: 8px 0 18px; } h2 { font-size: 20px; margin: 18px 0 9px; } h3 { font-size: 14.5px; } .findings { gap: 9px; } .findings > div, .people { padding: 12px 14px; } .beliefs { gap: 7px; } .sources { font-size: 10.5px; gap: 3px; } footer { margin-top: 12px; font-size: 12px; } .dense { font-size: 11.5px; } .dense h1 { font-size: 26px; margin-bottom: 12px; } .dense h2 { font-size: 16px; margin: 11px 0 6px; } .dense h3 { font-size: 12.5px; } .dense .findings > div, .dense .people { padding: 8px 11px; } .dense .beliefs { gap: 4px; } .dense .sources { font-size: 9px; gap: 2px; } * { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
@media screen and (max-width: 640px) { body { padding: 24px 18px; } h1 { font-size: 29px; } .findings { grid-template-columns: 1fr; } }
</style>
</head>
<body${dense ? ' class="dense"' : ""}>
<p class="meta"><span>${esc(brief.prospect)}${brief.market ? `, ${esc(brief.market)}` : ""}</span><span>${esc(brief.date ?? today())}</span></p>
<h1>${esc(brief.headline)}</h1>
<div class="findings">
${brief.findings.map((f) => `<div><h3>${esc(f.headline)}&nbsp;<sup>${cites(f.sources)}</sup></h3><p>${esc(f.detail)}</p></div>`).join("\n")}
</div>
${people ? `<div class="people"><h3>${esc(people.question)}</h3><ul>${people.answers.map((a) => `<li><span>${esc(a.label)}</span><span><i style="width:${Math.max(0, Math.min(100, a.percent)) || 0}%"></i></span><b>${Number(a.percent) || 0}%</b></li>`).join("")}</ul><p class="small" style="margin-top:8px">${Number(people.n) || 0} real people answered: ${esc(people.who)}, ${esc(people.when)}.</p></div>` : ""}
${brief.beliefs.length ? `<h2>Worth asking your customers</h2>\n<ul class="beliefs">\n${brief.beliefs.map((b) => `<li><h3>${esc(b.belief)}</h3><p>Ask: ${esc(b.question)}</p></li>`).join("\n")}\n</ul>` : ""}
<h2>Sources</h2>
<ol class="sources">
${brief.sources.map((s, i) => `<li id="s${i + 1}"><span class="n">${i + 1}</span><span>${safeUrl(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>, ${esc(safeUrl(s.url)!.hostname.replace(/^www\./, ""))}` : esc(s.title)}: &#8220;${esc(s.quote)}&#8221;</span></li>`).join("\n")}
</ol>
${brief.from ? `<footer>${esc(brief.from)}</footer>` : ""}
</body>
</html>
`;
}
