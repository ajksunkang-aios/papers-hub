import assert from "node:assert/strict";
import { test } from "node:test";
import { dblpProceedingsUrl, dblpSeries, dblpVolumes } from "../public/dblp.js";

const root = "https://dblp.org/db/conf/";

test("single editions resolve to dblp contents, including MLSys and historical filenames", () => {
  for (const [slug, year, file] of [
    ["mlsys", 2019, "mlsys2019"],
    ["mlsys", 2025, "mlsys2025"],
    ["osdi", 2026, "osdi2026"],
    ["asplos", 2022, "asplos2022"],
    ["asplos", 1998, "asplos98"],
    ["isca", 1973, "isca73"],
    ["isca", 1982, "isca1982"],
    ["osdi", 1999, "osdi99"],
    ["sosp", 1999, "sosp99"],
    ["uss", 1999, "uss1999"],
    ["usenix", 1995, "usenix_wi95"],
    ["usenix", 1997, "usenix97"],
    ["usenix", 1998, "usenix1998"],
    ["usenix", 2006, "usenix2006g"],
    ["usenix", 2025, "usenix2025"],
  ]) {
    const url = root + slug + "/" + file + ".html";
    assert.deepEqual(dblpVolumes(slug, year), [{ label: "", url }]);
    assert.equal(dblpProceedingsUrl(slug + "-" + year), url);
  }
});

test("multi-volume ASPLOS links cover each volume and the series", () => {
  for (const [year, total] of [[2023, 4], [2024, 4], [2025, 3], [2026, 2]]) {
    const entries = dblpVolumes("asplos", year);
    assert.equal(entries.length, total);
    entries.forEach(({ label, url }, i) => {
      assert.equal(label, String(i + 1));
      assert.equal(url, root + "asplos/asplos" + year + "-" + label + ".html");
    });
    assert.equal(dblpProceedingsUrl("asplos-" + year), root + "asplos/index.html");
  }
});

test("USENIX separates seasonal meetings and parallel tracks", () => {
  assert.deepEqual(dblpVolumes("usenix", "1994"), [
    { label: "Winter", url: root + "usenix/usenix_wi94.html" },
    { label: "Summer", url: root + "usenix/usenix_su94.html" },
  ]);
  assert.deepEqual(dblpVolumes("usenix", 2005), [
    { label: "General", url: root + "usenix/usenix2005g.html" },
    { label: "FREENIX", url: root + "usenix/usenix2005f.html" },
  ]);
  assert.equal(dblpProceedingsUrl("usenix-2005"), dblpSeries("usenix"));
});

test("invalid IDs, excluded venues and unverified volumes do not get invented links", () => {
  for (const slug of ["icse", "", "../sosp", "sosp#x", "https://example.org/", undefined]) {
    assert.equal(dblpSeries(slug), "");
    assert.deepEqual(dblpVolumes(slug, 2025), []);
  }
  for (const id of ["icse-2025", "osdi", "fast-00", "sosp-0000", "osdi-2025?x", null,
    "usenix-1989", "usenix-2026", "atc-2026", "mlsys-2018", "asplos-2099"]) {
    assert.equal(dblpProceedingsUrl(id), "");
  }
});
