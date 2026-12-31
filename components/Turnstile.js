"use client";
import {useEffect, useRef} from "react";

// Free Cloudflare human check. Shows only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set (the site key is public by design).
export default function Turnstile({onToken}) {
  const ref = useRef(null);
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!key) return;
    let id, dead = false;
    const draw = () => { if (!dead && window.turnstile && ref.current) id = window.turnstile.render(ref.current, {sitekey: key, callback: onToken, "expired-callback": () => onToken("")}); };
    if (window.turnstile) draw();
    else {
      let s = document.querySelector("script[data-turnstile]");
      if (!s) { s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.dataset.turnstile = "1"; document.head.appendChild(s); }
      s.addEventListener("load", draw);
    }
    return () => { dead = true; if (id !== undefined && window.turnstile) window.turnstile.remove(id); };
  }, [key]);
  return key ? <div ref={ref}/> : null;
}
