"use client";

import {useEffect, useState} from "react";
import {KERALA_DISTRICTS, KSUM_DIRECTORY} from "../../lib/ksum.mjs";

export default function Admin() {
  const [rows, setRows] = useState(null);       // null = not loaded yet
  const [authed, setAuthed] = useState(null);   // null = checking
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await fetch("/api/admin");
    if (r.status === 401) { setAuthed(false); setRows(null); return; }
    const data = await r.json();
    if (!r.ok) { setError(data.error || "Request failed."); return; }
    setAuthed(true); setRows(data);
  }
  useEffect(() => { load().catch(() => setAuthed(false)); }, []);

  async function login(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await fetch("/api/admin/login", {method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({password: new FormData(e.target).get("password")})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Login failed.");
      await load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function logout() { await fetch("/api/admin/logout", {method: "POST"}); setAuthed(false); setRows(null); }

  async function review(row, action, fields = {}) {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/admin", {method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: row.id, kind: row.kind, action, ...fields})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Request failed.");
      await load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  if (authed === null) return <main className="doc"><p>Loading…</p></main>;
  if (!authed) return <main className="doc">
    <h1>Admin</h1>
    <form onSubmit={login} className="adminlogin">
      <label>Password <input name="password" type="password" required autoComplete="current-password"/></label>
      <button className="cta" disabled={busy}>Sign in</button>
    </form>
    {error && <p role="alert">{error}</p>}
  </main>;

  return <main className="doc">
    <h1>Review queue</h1>
    <p><button onClick={logout}>Sign out</button></p>
    {error && <p role="alert">{error}</p>}
    {rows?.length === 0 && <p>Nothing waiting for review.</p>}
    {rows?.map(row => <section key={row.id} className="card review-card">
      {row.kind === "feedback" && <>
        <h2>Feedback</h2><p>{row.note}</p>
        <button disabled={busy} onClick={() => review(row, "reject")}>Archive</button>
      </>}

      {row.kind === "claim" && <>
        <h2>Claim: {row.name}</h2>
        <p>From <a href={"mailto:" + row.work_email}>{row.work_email}</a>{" "}
          <strong>{row.domainMatch ? "✔ email matches the company website" : "⚠ email does not match the website"}</strong></p>
        <p className="sub">Current website: {row.listing?.website || "none"}</p>
        {Object.entries(row.payload || {}).filter(([, v]) => v).map(([k, v]) => <p key={k}><b>{k}:</b> {String(v)}</p>)}
        {row.note && <p>Note: {row.note}</p>}
        <div className="row"><button className="cta" disabled={busy} onClick={() => review(row, "approve")}>Approve changes</button>
          <button disabled={busy} onClick={() => review(row, "reject")}>Reject</button></div>
      </>}

      {row.kind === "job" && <>
        <h2>Job at {row.name}</h2>
        <p>From <a href={"mailto:" + row.work_email}>{row.work_email}</a>{" "}
          <strong>{row.domainMatch ? "✔ email matches the company website" : "⚠ email does not match the website"}</strong></p>
        <p><b>{row.payload?.title}</b> ({row.payload?.jobKind}) · {row.payload?.location}</p>
        <p><a href={row.payload?.url} target="_blank" rel="noreferrer noopener">Check the apply link ↗</a></p>
        <div className="row"><button className="cta" disabled={busy} onClick={() => review(row, "approve")}>Approve job</button>
          <button disabled={busy} onClick={() => review(row, "reject")}>Reject</button></div>
      </>}

      {row.kind === "startup" && <form onSubmit={e => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        review(row, "approve", {...f, confirmed: f.confirmed === "on"});
      }}>
        <h2>{row.name}</h2>
        <p>Submitted KSUM ID <strong>{row.ksum_uid}</strong></p>
        <p>Work email <a href={"mailto:" + row.work_email}>{row.work_email}</a></p>
        {row.note && <p>{row.note}</p>}
        <p><a href={KSUM_DIRECTORY} target="_blank" rel="noreferrer noopener">Look up the KSUM ID in the official directory ↗</a></p>
        <label>Official KSUM profile URL <input name="profileUrl" type="url" required placeholder={KSUM_DIRECTORY + "/…"}/></label>
        <label>Official startup name <input name="name" required maxLength={120} defaultValue={row.name}/></label>
        <label>Official district <select name="district" required defaultValue={row.district}>
          {KERALA_DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Official sector <input name="sector" maxLength={80} defaultValue={row.sector || ""}/></label>
        <label className="review-confirm"><input name="confirmed" type="checkbox" required/> I checked the KSUM record and confirmed the submitter represents the startup.</label>
        <div className="row"><button className="cta" disabled={busy}>Approve and publish</button>{" "}
          <button type="button" disabled={busy} onClick={() => review(row, "reject")}>Reject</button></div>
      </form>}
    </section>)}
  </main>;
}
