import test from "node:test";
import assert from "node:assert/strict";
import {isPublicHttps} from "../lib/safe-fetch.mjs";

test("allows ordinary public https sites", () => {
  assert.equal(isPublicHttps("https://example.com/careers"), true);
  assert.equal(isPublicHttps("https://sub.example.co.in/path?x=1"), true);
});

test("blocks everything that could reach inside our network", () => {
  for (const url of [
    "http://example.com", "https://localhost/", "https://127.0.0.1/", "https://[::1]/",
    "https://10.0.0.5/", "https://169.254.169.254/latest/meta-data/", "https://user:pass@example.com/",
    "https://example.com:8443/", "https://printer.local/", "https://db.internal/", "ftp://example.com/", "not a url",
  ]) assert.equal(isPublicHttps(url), false, url);
});
