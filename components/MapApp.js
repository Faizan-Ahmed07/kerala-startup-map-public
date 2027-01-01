"use client";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {KERALA_DISTRICTS} from "../lib/ksum.mjs";
import RequestForm from "./RequestForm";
import Turnstile from "./Turnstile";
import Loader from "./Loader";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";

const SECTOR_COLORS = {"IT / Software": "#0E6B74", "AI & Data": "#1493A8", "Cloud & SaaS": "#3F51B5", "Cybersecurity": "#B03A2E", "Fintech": "#2D7BE0", "Healthtech": "#D9406A", "Edtech": "#E0752D", "Gaming & Media": "#8A4AD9", "E-commerce & Marketing": "#C99A1E", "Consumer & Retail": "#C2185B", "IoT & Robotics": "#7D8C1F", "Engineering": "#8D6E63", "Consulting & BPO": "#607D8B", "Agritech": "#4AA23A", "Climate & Energy": "#2E8B57", "Mobility & Logistics": "#00897B", "Aerospace & Space": "#5C6BC0", "Construction & Real Estate": "#A1887F", "Deeptech": "#6A1B9A"};
const TYPES = [["", "All"], ["Startup", "Startups"], ["Company", "Companies"], ["Hub", "Hubs"], ["Investor", "Investors"]];
const colorOf = s => SECTOR_COLORS[s] || "#0E6B74";
const safe = u => /^https?:\/\//i.test(u || "") ? u : "";
const hostOf = u => { try { return new URL(safe(u)).hostname; } catch { return ""; } };
const where = d => [...new Set([d.place, d.district].filter(Boolean))].join(", ");
const initial = n => (String(n || "?").match(/[A-Za-z0-9]/) || ["?"])[0].toUpperCase();
const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const isCo = d => d.type !== "Hub" && d.type !== "Investor";
const mapsQuery = d => [d.name, d.address || d.place, d.district, "Kerala"].filter(Boolean).join(", ");
const hasXY = l => Boolean(l) && Number.isFinite(l.lat) && Number.isFinite(l.lng);
const uniq = (a, k) => [...new Set(a.map(x => x[k]).filter(Boolean))].sort();
const EMPTY = {q: "", district: "", sector: "", type: ""};
const KERALA = [10.3, 76.4];
const KERALA_BOUNDS = [[8.15, 74.8], [12.85, 77.5]];

const pinHtml = d => {
  const h = hostOf(d.website);
  const img = isCo(d) && h ? `<img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=64" alt="" onerror="this.remove()" onload="if(this.naturalWidth<=16){this.remove()}else{this.parentNode.classList.add('lg')}">` : "";
  const t = String(d.type || "").replace(/\W/g, "");
  return `<span class="pin ${t}${d.hiring ? " hire" : ""}" style="--c:${colorOf(d.sector)}"><i>${esc(initial(d.name))}</i>${img}</span>`;
};

function Avatar({d, big}) {
  const h = isCo(d) ? hostOf(d.website) : "";
  const [ok, setOk] = useState(Boolean(h));
  return <span className={"av" + (big ? " big" : "")} style={{"--c": colorOf(d.sector)}} aria-hidden="true">
    {initial(d.name)}
    {ok && <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=64`} alt=""
      onLoad={e => { if (e.target.naturalWidth <= 16) setOk(false); else e.target.classList.add("on"); }} onError={() => setOk(false)}/>}
  </span>;
}

function useCountUp(n) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!n || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(n); return; }
    let raf, t0;
    const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / 900); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return v;
}

export default function MapApp({listings, available, sample = false, jobs: allJobs = []}) {
  const [f, setF] = useState(EMPTY), [sel, setSel] = useState(null), [tab, setTab] = useState("places");
  const [jq, setJq] = useState(""), [jintern, setJintern] = useState(false), [visible, setVisible] = useState(60);
  const [sheet, setSheet] = useState("half"), [ready, setReady] = useState(false), [req, setReq] = useState(null);
  const [dlg, setDlg] = useState(false), [msg, setMsg] = useState(""), [token, setToken] = useState(""), [copied, setCopied] = useState(false);
  const el = useRef(null), R = useRef({}), drag = useRef(null);
  const set = (k, v) => setF(o => ({...o, [k]: v}));

  const shown = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return listings.filter(d => (!f.district || d.district === f.district) && (!f.sector || d.sector === f.sector) && (!f.type || d.type === f.type)
      && (!q || [d.name, d.sector, d.stage, d.type, d.place, d.district, d.address].filter(Boolean).join(" ").toLowerCase().includes(q)));
  }, [f, listings]);
  const mapped = useMemo(() => shown.filter(hasXY), [shown]);
  const cur = listings.find(d => d.id === sel);
  const hasJobs = allJobs.length > 0;
  const myJobs = cur ? allJobs.filter(j => j.listingId === cur.id) : [];
  const jobsShown = useMemo(() => {
    const q = jq.toLowerCase();
    return allJobs.filter(j => (!jintern || j.kind === "Internship") && (!q || (j.title + " " + j.company + " " + (j.location || "")).toLowerCase().includes(q)));
  }, [allJobs, jq, jintern]);
  const sectors = useMemo(() => Object.keys(SECTOR_COLORS).filter(k => listings.some(l => l.sector === k)), [listings]);
  const hiringCount = useMemo(() => listings.filter(l => l.hiring).length, [listings]);
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY);
  const count = useCountUp(shown.length);
  const desktop = () => window.innerWidth > 900;
  const fitKerala = (map, dur) => map.flyToBounds(KERALA_BOUNDS, desktop()
    ? {paddingTopLeft: [430, 30], paddingBottomRight: [30, 30], duration: dur}
    : {paddingTopLeft: [10, 70], paddingBottomRight: [10, 190], duration: dur});

  const choose = useCallback(id => { setSel(id); setTab("places"); if (!desktop()) setSheet("half"); }, []);

  // read the shared link once
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setF({q: p.get("q") || "", district: KERALA_DISTRICTS.includes(p.get("district")) ? p.get("district") : "", sector: p.get("sector") || "", type: p.get("type") || ""});
    const c = Number(p.get("c")); if (c) setSel(c);
    if (!desktop()) setSheet("peek");
  }, []);
  useEffect(() => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && p.set(k, v));
    if (sel) p.set("c", sel);
    const s = p.toString();
    try { history.replaceState(null, "", s ? "?" + s : location.pathname); } catch {}
  }, [f, sel]);
  useEffect(() => { setVisible(60); }, [f]);

  // map
  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import("leaflet")).default; await import("leaflet.markercluster");
      if (dead || R.current.map) return;
      const map = L.map(el.current, {center: KERALA, zoom: 7, minZoom: 6, maxZoom: 18, zoomControl: false, maxBounds: [[6, 72], [14.5, 79.5]]});
      L.control.zoom({position: "bottomright"}).addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {attribution: "© OpenStreetMap contributors", maxZoom: 19}).addTo(map);
      const cluster = L.markerClusterGroup({showCoverageOnHover: false, maxClusterRadius: 48, spiderfyOnMaxZoom: true,
        iconCreateFunction: c => L.divIcon({html: `<div>${c.getChildCount()}</div>`, className: "mc", iconSize: [42, 42]})}).addTo(map), layers = {};
      const g = await (await fetch("/districts.geojson")).json();
      L.geoJSON(g, {
        style: {color: "#0E6B74", weight: 1.1, fillColor: "#0E6B74", fillOpacity: .035},
        onEachFeature: (ft, ly) => { layers[ft.properties.name] = ly; ly.bindTooltip(ft.properties.name, {sticky: true, className: "dtip"}); ly.on("click", () => set("district", ft.properties.name)); },
      }).addTo(map);
      R.current = {L, map, cluster, layers};
      fitKerala(map, 0);
      setReady(true);
    })();
    return () => { dead = true; R.current.map?.remove(); R.current = {}; };
  }, []);

  useEffect(() => {
    const {L, cluster} = R.current; if (!ready) return;
    cluster.clearLayers();
    mapped.forEach(d => {
      const m = L.marker([d.lat, d.lng], {icon: L.divIcon({className: "", html: pinHtml(d), iconSize: [34, 34], iconAnchor: [17, 17]}), keyboard: false});
      m.bindTooltip(esc(d.name), {direction: "top", offset: [0, -16]}); m.on("click", () => choose(d.id)); cluster.addLayer(m);
    });
  }, [mapped, ready, choose]);

  useEffect(() => {
    const {map, layers, L} = R.current; if (!ready) return;
    Object.entries(layers).forEach(([n, ly]) => ly.setStyle(f.district === n
      ? {color: "#C8A24A", weight: 2.6, fillOpacity: .06} : {color: "#0E6B74", weight: f.district ? .6 : 1.1, fillOpacity: f.district ? 0 : .035}));
    if (f.district && layers[f.district]) {
      const pad = desktop() ? {paddingTopLeft: [420, 30], paddingBottomRight: [30, 30]} : {paddingTopLeft: [10, 60], paddingBottomRight: [10, 260]};
      map.flyToBounds(layers[f.district].getBounds(), {...pad, duration: .9});
    } else if (!sel) fitKerala(map, .8);
  }, [f.district, ready]);

  // selected company: ring + glide so the pin sits in the visible part of the map
  useEffect(() => {
    const {map, L} = R.current; if (!ready) return;
    R.current.ring?.remove(); R.current.ring = null;
    if (!hasXY(cur)) return;
    R.current.ring = L.marker([cur.lat, cur.lng], {icon: L.divIcon({className: "", html: '<span class="ring"></span>', iconSize: [52, 52], iconAnchor: [26, 26]}), interactive: false, keyboard: false, zIndexOffset: -100}).addTo(map);
    const z = Math.max(map.getZoom(), 14), p = map.project([cur.lat, cur.lng], z);
    const shift = desktop() ? [-210, 0] : [0, 130];
    map.flyTo(map.unproject(p.add(shift), z), z, {duration: .8});
  }, [sel, ready]);

  async function submit(e) {
    e.preventDefault(); setMsg("Sending…");
    try {
      const r = await fetch("/api/submit", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({...Object.fromEntries(new FormData(e.target)), captcha: token})});
      const j = await r.json().catch(() => ({}));
      setMsg(r.ok ? "Thanks. It will appear on the map once reviewed." : j.error || "Something went wrong.");
    } catch { setMsg("Network problem. Please try again."); }
  }
  async function share() {
    try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }
  const order = ["peek", "half", "full"];
  const move = dir => setSheet(s => order[Math.max(0, Math.min(2, order.indexOf(s) + dir))]);
  const grabDown = e => { drag.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const grabUp = e => {
    const dy = e.clientY - (drag.current ?? e.clientY); drag.current = null;
    if (dy < -24) move(1); else if (dy > 24) move(-1); else setSheet(s => s === "peek" ? "half" : "peek");
  };
  const tags = d => [isCo(d) ? null : d.type, d.sector, d.stage, d.fundingMn != null && `$${d.fundingMn}M raised`, d.founded && `Est. ${d.founded}`].filter(Boolean);

  const Seg = <div className="seg" role="group" aria-label="Type">{TYPES.map(([v, l]) =>
    <button key={v} className={f.type === v ? "on" : ""} aria-pressed={f.type === v} onClick={() => set("type", v)}>{l}</button>)}</div>;

  return <div className="app">
    <Loader ready={ready}/>
    <div ref={el} className="map" role="region" aria-label="Map of Kerala startups"/>

    <nav className="corner" aria-label="Site">
      <a href="/about">About</a><a href="/faq">FAQ</a><a href="/contact">Contact</a>
      <button className="cta" onClick={() => { setMsg(""); setDlg(true); }}>Add your startup</button>
    </nav>

    <aside className={"panel s-" + sheet} aria-label="Directory">
      <button className="grab" aria-label="Drag to resize the list" onPointerDown={grabDown} onPointerUp={grabUp}><i/></button>

      {cur ? <div className="detail" key={cur.id}>
        <button className="back" onClick={() => setSel(null)}>← All places</button>
        <div className="dhead"><Avatar d={cur} big/><div><h2>{cur.name}</h2><p className="sub">{where(cur) || cur.district}</p></div></div>
        <div className="tags">{tags(cur).map(t => <span className="tag" key={t}>{t}</span>)}{cur.hiring && <span className="tag hire">Hiring</span>}</div>
        {cur.description && <p className="desc">{cur.description}</p>}
        {cur.address && <p className="addr">{cur.address}{!hasXY(cur) && cur.sourceName && <span className="sub"> (address from {cur.sourceName})</span>}</p>}
        {hasXY(cur) && cur.approxPin
          ? <p className="vfy no">{cur.approxPin === 1 ? "Approximate pin: placed from the registered address (street level), not confirmed on Google Maps." : "Approximate pin: shows the area of the registered address, not the exact building."}</p>
          : hasXY(cur)
          ? <p className={"vfy" + (cur.office?.placeId ? "" : " no")}>{cur.office?.placeId ? "✓ Place confirmed on Google Maps" : "Pin marks the building named in the address (shared with other companies there)."}</p>
          : <p className="vfy no">No pin yet: the exact spot is not confirmed. Google Maps opens a search for the address above.</p>}
        {safe(cur.sourceUrl) && <p className="src">Listed from <a href={cur.sourceUrl} target="_blank" rel="noreferrer noopener">{cur.sourceName || "source"}</a></p>}
        <div className="actions">
          {safe(cur.website) && <a className="btn" href={cur.website} target="_blank" rel="noreferrer noopener">Website</a>}
          {safe(cur.careers) && <a className="btn" href={cur.careers} target="_blank" rel="noreferrer noopener">Careers</a>}
          {cur.office?.placeId
            ? <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cur.office.name)}&query_place_id=${encodeURIComponent(cur.office.placeId)}`} target="_blank" rel="noreferrer noopener">Google Maps</a>
            : <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery(cur))}`} target="_blank" rel="noreferrer noopener">Google Maps</a>}
          {safe(cur.ksumProfileUrl) && <a className="btn" href={cur.ksumProfileUrl} target="_blank" rel="noreferrer noopener">KSUM profile</a>}
          <button className="btn" onClick={share}>{copied ? "Link copied" : "Share"}</button>
        </div>
        <ul className="facts">
          <li><span>LinkedIn</span>{safe(cur.linkedin) ? <a href={cur.linkedin} target="_blank" rel="noreferrer noopener">Company page</a> : "Not available"}</li>
          <li><span>Open roles</span>{myJobs.length > 0 ? myJobs.length + " listed below" : safe(cur.careers) ? <>None listed yet · <a href={cur.careers} target="_blank" rel="noreferrer noopener">Careers page</a></> : "None listed yet"}</li>
        </ul>
        {myJobs.length > 0 && <section className="mini"><h3>Open roles</h3><ul>{myJobs.map(j => <li key={j.id}>{safe(j.url) ? <a href={j.url} target="_blank" rel="noreferrer noopener">{j.title}</a> : j.title}<span className="sub">{[j.kind === "Internship" && "Internship", j.location].filter(Boolean).join(" · ")}</span></li>)}</ul></section>}
        {isCo(cur) && <section className="own">
          <p>Work here? Keep this page accurate.</p>
          <div className="actions"><button className="btn" onClick={() => setReq("claim")}>Claim this startup</button><button className="btn" onClick={() => setReq("job")}>Post a job</button></div>
        </section>}
      </div> : <>
        <header className="phead">
          <div className="brand"><span lang="ml">കേരള</span><b>Startup Map</b></div>
          <p className="stat">{available ? <><b>{count.toLocaleString()}</b> {f.sector || f.type || f.district || f.q ? "matches" : "places"}{hiringCount > 0 && <em className="pill">{hiringCount} hiring</em>}{sample && <em className="pill">Sample data</em>}</> : "The directory is temporarily unavailable."}</p>
        {available && count > 0 && <button className="peekbtn" onClick={() => setSheet("half")}>See the list ↑</button>}
        </header>
        {hasJobs && <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === "places"} className={tab === "places" ? "on" : ""} onClick={() => setTab("places")}>Places</button>
          <button role="tab" aria-selected={tab === "jobs"} className={tab === "jobs" ? "on" : ""} onClick={() => setTab("jobs")}>Jobs <span>{allJobs.length}</span></button>
        </div>}

        {tab === "places" ? <>
          <div className="controls">
            <input className="search" type="search" aria-label="Search" placeholder="Search by name, sector or place" value={f.q} onChange={e => set("q", e.target.value)} onFocus={() => !desktop() && setSheet("full")}/>
            <select aria-label="District" value={f.district} onChange={e => set("district", e.target.value)}><option value="">All districts</option>{KERALA_DISTRICTS.map(x => <option key={x}>{x}</option>)}</select>
            {Seg}
            <div className="chips">{sectors.map(k => <button key={k} className={f.sector === k ? "on" : ""} aria-pressed={f.sector === k} onClick={() => set("sector", f.sector === k ? "" : k)}><i style={{background: SECTOR_COLORS[k]}}/>{k}</button>)}</div>
            {active && <button className="link" onClick={() => { setF(EMPTY); setSel(null); }}>Clear filters</button>}
          </div>
          {shown.length > mapped.length && <p className="note">{shown.length - mapped.length} of these have no verified location yet, so no pin.</p>}
          <ul className="results">
            {shown.slice(0, visible).map(d => <li key={d.id}><button className="res" onClick={() => choose(d.id)}>
              <Avatar d={d}/><span className="rt"><b>{d.name}</b><span className="sub">{[d.sector, d.place || d.district].filter(Boolean).join(" · ")}</span></span>
              {d.hiring && <span className="tag hire">Hiring</span>}</button></li>)}
          </ul>
          {shown.length > visible && <button className="more" onClick={() => setVisible(v => v + 120)}>Show {Math.min(120, shown.length - visible)} more</button>}
          <nav className="mlinks" aria-label="Site"><a href="/about">About</a><a href="/faq">FAQ</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a></nav>
          {!shown.length && <div className="empty"><b>No matches</b><p>Try another district or clear the filters.</p><button className="btn" onClick={() => setF(EMPTY)}>Clear filters</button></div>}
        </> : <div className="jobs">
          <div className="controls"><input className="search" type="search" aria-label="Search roles" placeholder="Search roles or companies" value={jq} onChange={e => setJq(e.target.value)}/>
            <label className="chk"><input type="checkbox" checked={jintern} onChange={e => setJintern(e.target.checked)}/> Internships only</label></div>
          <ul className="results">{jobsShown.map(j => <li className="job" key={j.id}>
            <div><b>{j.title}</b><span className="sub">{[j.company, j.location].filter(Boolean).join(" · ")}</span></div>
            <div className="actions">{j.kind === "Internship" && <span className="tag hire">Internship</span>}
              {safe(j.url) && <a className="btn" href={j.url} target="_blank" rel="noreferrer noopener">Apply</a>}
              {j.listingId && <button className="btn" onClick={() => choose(j.listingId)}>On map</button>}</div></li>)}</ul>
          {!jobsShown.length && <div className="empty"><b>No roles match</b><p>Clear the search to see all openings.</p></div>}
          <p className="note">Hiring? Open your company and choose “Post a job”.</p>
        </div>}
      </>}
    </aside>

    {req && cur && <RequestForm kind={req} listing={cur} onClose={() => setReq(null)}/>}
    {dlg && <div className="modal" onClick={e => e.target === e.currentTarget && setDlg(false)}><form onSubmit={submit}>
      <h2>Add your startup</h2>
      <p className="sub">We check every entry against the official Kerala Startup Mission directory before it appears.</p>
      <input name="name" aria-label="Startup name" placeholder="Startup name" required maxLength={120}/>
      <select name="district" aria-label="District" defaultValue="" required><option value="" disabled>Select district</option>{KERALA_DISTRICTS.map(x => <option key={x}>{x}</option>)}</select>
      <input name="ksumUid" aria-label="KSUM Unique ID" placeholder="KSUM Unique ID" required maxLength={100}/>
      <input name="workEmail" type="email" aria-label="Work email" placeholder="Work email" required maxLength={254}/>
      <input name="sector" aria-label="Sector" placeholder="Sector" maxLength={80}/>
      <input name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position: "absolute", left: "-9999px"}}/>
      <textarea name="note" placeholder="Office address and any notes" maxLength={1500}/>
      <Turnstile onToken={setToken}/>
      <div className="row"><button className="cta">Send for review</button><button type="button" onClick={() => setDlg(false)}>Close</button></div>
      <p className="sub" role="status">{msg}</p>
    </form></div>}
  </div>;
}
