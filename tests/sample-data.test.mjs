import test from "node:test";
import assert from "node:assert/strict";
import {SAMPLE_LISTINGS, SAMPLE_JOBS} from "../lib/sample-data.js";

const DISTRICTS = ["Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam", "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad"];

test("sample listings are clearly fictional and well formed", () => {
  assert.ok(SAMPLE_LISTINGS.length >= 14);
  for (const l of SAMPLE_LISTINGS) {
    assert.ok(DISTRICTS.includes(l.district), l.name);
    assert.ok(l.id < 0, "sample ids are negative so they never clash with real rows");
    assert.match(l.name, /^Sample /);
    assert.equal(l.sample, true);
    assert.match(l.sourceUrl, /^https:\/\/example\.com\//);
    assert.ok(l.lat > 8 && l.lat < 13 && l.lng > 74 && l.lng < 78);
  }
});

test("every sample job points at a sample listing", () => {
  const ids = new Set(SAMPLE_LISTINGS.map(l => l.id));
  for (const j of SAMPLE_JOBS) assert.ok(ids.has(j.listingId));
});

test("district outlines cover all 14 districts", async () => {
  const {readFile} = await import("node:fs/promises");
  const g = JSON.parse(await readFile(new URL("../public/districts.geojson", import.meta.url), "utf8"));
  assert.deepEqual(g.features.map(f => f.properties.name).sort(), DISTRICTS);
});
