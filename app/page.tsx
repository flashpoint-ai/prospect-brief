"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sample } from "../data/sample.ts";
import { askPrompt, checkBrief, parseBrief, researchPrompt, type Brief } from "../lib/brief.ts";
import { renderHtml } from "../lib/render.ts";
import { AskPeople, CopyButton, download, Foot, TopBar } from "./shell.tsx";

export default function Page() {
  const [setup, setSetup] = useState({ prospect: "", market: "", offer: "", from: "" });
  const [reply, setReply] = useState("");
  const [brief, setBrief] = useState<Brief>(sample);
  const [error, setError] = useState("");
  const frame = useRef<HTMLIFrameElement>(null);
  const problems = useMemo(() => checkBrief(brief), [brief]);
  const html = useMemo(() => renderHtml(brief), [brief]);
  const fixes = problems.filter((p) => p.level === "fix").length;
  const ready = Boolean(setup.prospect.trim() && setup.market.trim());
  const field = (name: keyof typeof setup) => ({ value: setup[name], onChange: (e: { target: { value: string } }) => setSetup({ ...setup, [name]: e.target.value }) });

  const fit = () => {
    const page = frame.current?.contentDocument?.body;
    if (page && frame.current) frame.current.style.height = `${page.offsetHeight}px`;
  };
  // The first page can load before React does, so size it here as well.
  useEffect(() => {
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  function check() {
    try {
      const next = parseBrief(reply);
      if (!next.from && setup.from) next.from = setup.from;
      setBrief(next);
      setError("");
      document.getElementById("brief")?.scrollIntoView();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that.");
    }
  }

  return (
    <main className="board" id="top">
      <TopBar name="Prospect Brief" links={[["#make", "Make one"], ["#brief", "The brief"], ["#ask", "Ask people"]]} />

      <section className="panel hero">
        <h1>Send something worth reading before you ask for anything.</h1>
        <p>One page on your prospect&apos;s market. Every number traces back to a quote.</p>
        <p className="row jump"><a className="go" href="#make">Make one</a><a className="ghost" href="#brief">See a sample</a></p>
      </section>

      <section className="panel" id="make">
        <h2>Make one</h2>
        <div className="steps">
          <div className="card step">
            <h3>Who is it for?</h3>
            <label>Prospect<input type="text" placeholder="Larkfield Pet" {...field("prospect")} /></label>
            <label>Their market<input type="text" placeholder="Fresh dog food by subscription" {...field("market")} /></label>
            <label>What you do<input type="text" placeholder="I run paid social for pet brands" {...field("offer")} /></label>
            <label>Sign it as<input type="text" placeholder="Sam Ortiz, Fieldnote Studio" {...field("from")} /></label>
          </div>
          <div className="card step">
            <h3>Send your AI to research it</h3>
            <p>Paste this into any assistant that can search the web.</p>
            {ready ? <CopyButton className="go" label="Copy the research prompt" text={researchPrompt(setup)} /> : <p className="small">Fill in the prospect and their market first.</p>}
            {ready && <pre className="prompt" tabIndex={0} aria-label="Research prompt">{researchPrompt(setup)}</pre>}
          </div>
          <div className="card step">
            <h3>Paste the reply</h3>
            <textarea rows={6} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="The whole reply is fine" aria-label="Your assistant's reply" />
            <button type="button" className="go" disabled={!reply.trim()} onClick={check}>Check it</button>
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        </div>
      </section>

      <section className="panel" id="brief">
        <div className="head">
          <h2>{brief.prospect}</h2>
          <div className="row">
            <button type="button" className="go" disabled={fixes > 0} onClick={() => frame.current?.contentWindow?.print()}>Print or save as PDF</button>
            <button type="button" className="ghost" disabled={fixes > 0} onClick={() => download("brief.html", html, "text/html")}>Download page</button>
          </div>
        </div>
        {brief === sample && <p className="small sample">A made-up company, market and sources.</p>}
        <div className="result">
          <iframe ref={frame} title={`Brief for ${brief.prospect}`} srcDoc={html} onLoad={fit} sandbox="allow-same-origin allow-modals allow-popups" />
          <aside className={`card checks ${fixes ? "bad" : "good"}`} aria-live="polite">
            <p className="num">{fixes || "0"}</p>
            <h3>{fixes ? `${fixes === 1 ? "thing" : "things"} to fix before you send it` : "things to fix"}</h3>
            {problems.length > 0 && <ul>{problems.map((p, i) => <li key={i} className={p.level}><strong>{p.where}</strong> {p.message}</li>)}</ul>}
            <p className="small">This checks that each number is in its quote. It can&apos;t tell if the quote is really on the page. Open the sources, or let the command line check them.</p>
          </aside>
        </div>
      </section>

      {brief.beliefs.length > 0 && <AskPeople title="Bring an answer nobody else has" lede="Everything above is already public. Ask real people about one belief and add their answer to the page." prompt={askPrompt(brief)} />}
      <Foot repo="prospect-brief">What you type and paste stays in your browser.</Foot>
    </main>
  );
}
