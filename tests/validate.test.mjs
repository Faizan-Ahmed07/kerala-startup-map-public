import test from "node:test";
import assert from "node:assert/strict";
import {field, httpsUrl, isEmail, domainMatch} from "../lib/validate.mjs";

test("field replaces control characters and trims before applying the length limit", () => {
  assert.equal(field("  Kochi\nKerala  ", 8), "Kochi Ke");
  assert.equal(field(null, 8), "");
});

test("httpsUrl adds https to a bare domain and keeps the path", () => {
  assert.equal(httpsUrl(" example.com/jobs "), "https://example.com/jobs");
});

test("httpsUrl rejects insecure schemes and embedded credentials", () => {
  for (const url of [
    "http://example.com", "javascript:alert(1)",
    "https://user@example.com/", "https://:pass@example.com/", "https://user:pass@example.com/",
  ]) assert.equal(httpsUrl(url), "", url);
});

test("isEmail accepts ordinary addresses but rejects spaces", () => {
  assert.equal(isEmail("hello+jobs@example.com"), true);
  assert.equal(isEmail("hello jobs@example.com"), false);
  assert.equal(isEmail("hello@exam ple.com"), false);
});

test("domainMatch accepts company domains and subdomains in either direction", () => {
  assert.equal(domainMatch("team@EXAMPLE.COM", "https://www.example.com/jobs"), true);
  assert.equal(domainMatch("team@jobs.example.com", "https://example.com"), true);
  assert.equal(domainMatch("team@example.com", "https://jobs.example.com"), true);
});

test("domainMatch rejects lookalike domains and free email even when the host matches", () => {
  assert.equal(domainMatch("team@notexample.com", "https://example.com"), false);
  assert.equal(domainMatch("team@gmail.com", "https://gmail.com"), false);
});
