"use client";
import {useState} from "react";
import Turnstile from "./Turnstile";

// kind: "claim" (founder updates their listing) or "job" (founder posts an opening).
export default function RequestForm({kind, listing, onClose}) {
  const [msg, setMsg] = useState(""), [token, setToken] = useState(""), [done, setDone] = useState(false);
  async function send(e) {
    e.preventDefault(); setMsg("Sending…");
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const r = await fetch("/api/submit", {method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({...data, kind, listingId: listing.id, captcha: token})});
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setDone(true); setMsg(""); } else setMsg(j.error || "Something went wrong.");
    } catch { setMsg("Network problem. Please try again."); }
  }
  const claim = kind === "claim";
  return <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
    <form onSubmit={send}>
      <h2>{claim ? "Claim " : "Post a job at "}{listing.name}</h2>
      {done ? <>
        <p>Thanks! We will check your work email and update the map after review.</p>
        <button type="button" className="cta" onClick={onClose}>Close</button>
      </> : <>
        <p className="sub">{claim ? "Tell us what to update. Use an email at your company’s own website so we can verify you." : "Add one opening. It appears after a quick review."}</p>
        <input name="workEmail" type="email" aria-label="Work email" placeholder="Your work email (name@yourcompany.com)" required maxLength={254}/>
        {claim ? <>
          <textarea name="description" aria-label="Short description" placeholder="What does your company do? (max 600 characters)" maxLength={600}/>
          <input name="website" aria-label="Website" placeholder="Website (https://…)" maxLength={300}/>
          <input name="careers" aria-label="Careers page" placeholder="Careers page (https://…)" maxLength={300}/>
          <input name="linkedin" aria-label="LinkedIn" placeholder="Company LinkedIn page (https://…)" maxLength={300}/>
        </> : <>
          <input name="title" aria-label="Job title" placeholder="Job title" required maxLength={140}/>
          <input name="url" aria-label="Apply link" placeholder="Apply link (https://…)" required maxLength={300}/>
          <input name="location" aria-label="Location" placeholder="Location (e.g. Kochi, Remote)" maxLength={100}/>
          <select name="jobKind" aria-label="Type" defaultValue="Job"><option>Job</option><option>Internship</option></select>
        </>}
        <input name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position: "absolute", left: "-9999px"}}/>
        <Turnstile onToken={setToken}/>
        <div className="row"><button className="cta">Send for review</button><button type="button" onClick={onClose}>Cancel</button></div>
        <p className="sub" role="status">{msg}</p>
      </>}
    </form>
  </div>;
}
