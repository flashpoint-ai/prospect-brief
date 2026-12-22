import type { Brief, Source } from "./brief.ts";

export type Verdict = "found" | "not found" | "couldn't open";
type Fetcher = (url: string) => Promise<{ ok: boolean; text(): Promise<string> }>;

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', hellip: "..." };

/** Plain words only, so curly quotes, dashes and markup don't get in the way. */
export function flatten(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Inline tags can split a word or a price, so they vanish. Everything else becomes a space.
    .replace(/<\/?(?:a|b|i|em|strong|span|sup|sub|small|mark|u|font|abbr)\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([\da-f]+);/gi, (_, h: string) => point(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => point(Number(d)))
    .replace(/&(\w+);/g, (all, name: string) => NAMED[name] ?? all)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%$€£.]+/gu, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const point = (n: number) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ");

/** Is the quote on the page? "..." in a quote means words were left out, so each part has to be there in order. */
export function quoteOnPage(quote: string, page: string): boolean {
  const flat = ` ${flatten(page)} `;
  const parts = quote.split(/\.{3}|…|\[[^\]]*\]/).map(flatten).filter(Boolean);
  let from = 0;
  return parts.length > 0 && parts.every((part) => {
    const at = flat.indexOf(` ${part} `, from);
    from = at + part.length;
    return at >= 0;
  });
}

const open: Fetcher = (url) => fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "Mozilla/5.0 (compatible; prospect-brief)", Accept: "text/html,*/*" } });

/** Opens every source and looks for its quote. Runs on your computer, not on a server. */
export async function verifySources(brief: Brief, fetcher: Fetcher = open): Promise<{ source: Source; verdict: Verdict }[]> {
  return Promise.all(brief.sources.map(async (source) => {
    try {
      const response = await fetcher(source.url);
      if (!response.ok) return { source, verdict: "couldn't open" as const };
      return { source, verdict: quoteOnPage(source.quote, await response.text()) ? ("found" as const) : ("not found" as const) };
    } catch {
      return { source, verdict: "couldn't open" as const };
    }
  }));
}
