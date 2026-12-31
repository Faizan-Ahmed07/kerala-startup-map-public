"use client";
import {useEffect, useState} from "react";
import {KERALA_DISTRICT_PATHS, KERALA_VIEWBOX} from "./kerala-paths";

// Draws Kerala district by district in a gold line (like a kasavu border), then lifts to reveal the map.
export default function Loader({ready}) {
  const [minDone, setMinDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const quick = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setMinDone(true), quick ? 200 : 2300);
    return () => clearTimeout(t);
  }, []);
  const leaving = ready && minDone;
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [leaving]);
  if (gone) return null;
  return <div className={"loader" + (leaving ? " leaving" : "")} role="status" aria-live="polite">
    <span className="sr">Loading the Kerala Startup Map</span>
    <svg className="loader-frame" aria-hidden="true"><rect x="14" y="14" rx="2" pathLength="1" style={{width: "calc(100% - 28px)", height: "calc(100% - 28px)"}}/><rect x="20" y="20" rx="2" pathLength="1" style={{width: "calc(100% - 40px)", height: "calc(100% - 40px)"}}/></svg>
    <div className="loader-body">
      <svg className="loader-map" viewBox={KERALA_VIEWBOX} aria-hidden="true">
        {KERALA_DISTRICT_PATHS.map(([name, d], i) =>
          <path key={name} d={d} pathLength="1" style={{"--d": (0.15 + i * 0.13) + "s"}}/>)}
        {[[56, 98], [96, 160], [139, 233], [145, 292], [177, 396], [210, 433]].map(([x, y], i) =>
          <circle key={i} cx={x} cy={y} r="4" style={{"--d": (1.7 + i * 0.09) + "s"}}/>)}
      </svg>
      <p className="loader-name"><span lang="ml">കേരള</span> Startup Map</p>
      <p className="loader-sub">Startups, companies and hubs across 14 districts</p>
    </div>
  </div>;
}
