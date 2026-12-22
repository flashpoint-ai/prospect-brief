// Get a research prompt, then check the answer and turn it into a page you can send.
//   node scripts/brief.ts --prompt --prospect "Acme" --market "running shoes" --offer "I run paid social"
//   node scripts/brief.ts brief.json --verify --out brief.html
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { askPrompt, checkBrief, parseBrief, researchPrompt, type Problem } from "../lib/brief.ts";
import { renderHtml } from "../lib/render.ts";
import { verifySources } from "../lib/verify.ts";

const HELP = `Usage:
  node scripts/brief.ts --prompt --prospect <company> --market <market> [--offer <what you do>] [--from <your name>]
  node scripts/brief.ts <brief.json> [--verify] [--out brief.html]

  --prompt   print a research prompt for any assistant that can search the web
  --verify   open every source and check that the quote is really on the page
  --out      write the finished page (only if nothing needs fixing)
  --sample   use the made-up sample instead of a file
  --ask      print a prompt to check a belief with real people (Flashpoint, paid, optional)`;

try {
  const flag = { type: "boolean" } as const;
  const word = { type: "string" } as const;
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: { prompt: flag, verify: flag, sample: flag, ask: flag, help: { type: "boolean", short: "h" }, prospect: word, market: word, offer: word, from: word, out: word } });
  if (v.prompt) {
    if (!v.prospect || !v.market) throw new Error("Add --prospect and --market.");
    console.log(researchPrompt({ prospect: v.prospect, market: v.market, offer: v.offer ?? "", from: v.from ?? "" }));
  } else if (v.help || (!positionals[0] && !v.sample)) {
    console.log(HELP);
    if (!v.help) process.exitCode = 1;
  } else {
    const brief = v.sample ? (await import("../data/sample.ts")).sample : parseBrief(readFileSync(positionals[0], "utf8"));
    if (v.from) brief.from = v.from;
    if (v.ask) console.log(askPrompt(brief));
    else {
      const problems: Problem[] = checkBrief(brief);
      if (v.verify) {
        for (const { source, verdict } of await verifySources(brief)) {
          console.log(`Source ${source.id}: quote ${verdict === "couldn't open" ? "not checked, the page wouldn't open" : verdict} (${source.url})`);
          if (verdict === "not found") problems.push({ level: "fix", where: `Source ${source.id}`, message: "The quote isn't on the page." });
          if (verdict === "couldn't open") problems.push({ level: "look", where: `Source ${source.id}`, message: "Open the page yourself and check the quote." });
        }
      }
      for (const p of problems) console.log(`${p.level === "fix" ? "FIX " : "LOOK"} ${p.where}: ${p.message}`);
      const blocked = problems.some((p) => p.level === "fix");
      if (blocked) process.exitCode = 1;
      else if (!problems.length) console.log("Nothing to fix.");
      if (v.out && blocked) console.log(`Didn't write ${v.out}. Fix the lines above first.`);
      else if (v.out) {
        writeFileSync(v.out, renderHtml(brief));
        console.log(`Wrote ${v.out}. Open it and print to PDF.`);
      }
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
