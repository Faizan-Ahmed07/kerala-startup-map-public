import {SITE} from "../lib/site.mjs";

export default function Doc({title, children}) {
  return <main className="doc">
    <p><a href="/">← Back to the map</a></p>
    <h1>{title}</h1>
    {children}
    <footer className="docfoot">
      <a href="/about">About</a> · <a href="/faq">FAQ</a> · <a href="/contact">Contact</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
      <p className="sub">Made in Kerala by {SITE.maker}. Not affiliated with Kerala Startup Mission or any government body.</p>
    </footer>
  </main>;
}
