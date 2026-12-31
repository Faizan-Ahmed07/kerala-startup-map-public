const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval' " : ""}https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.openstreetmap.org https://www.google.com https://*.gstatic.com",
  "connect-src 'self' https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "font-src 'self' data:",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  dev ? "" : "upgrade-insecure-requests",
].filter(Boolean).join("; ");

module.exports = {
  poweredByHeader: false,
  async headers() {
    return [
      {source: "/:path*", headers: [
        {key: "Content-Security-Policy", value: csp},
        {key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload"},
        {key: "X-Content-Type-Options", value: "nosniff"},
        {key: "X-Frame-Options", value: "DENY"},
        {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
        {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()"},
        {key: "Cross-Origin-Opener-Policy", value: "same-origin"},
      ]},
      {source: "/api/:path*", headers: [{key: "Cache-Control", value: "no-store"}]},
      {source: "/admin", headers: [{key: "X-Robots-Tag", value: "noindex, nofollow"}]},
    ];
  },
};
