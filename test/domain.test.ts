import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "../src/domain";

test("decimal amounts parse exactly", () => {
  assert.equal(d.parseCSV("id,ref,amount\nA,,1.09")[0].cents, 109);
  assert.throws(() => d.parseCSV("id,ref,amount\nA,,1.099"));
});
test("reimport is atomic", () =>
  assert.throws(() =>
    d.apply(
      d.initial,
      { type: "import", csv: "id,ref,amount\nX,,1\nBNK-901,,2" },
      1,
    ),
  ));
test("ambiguous references remain unresolved", () => {
  const s = d.apply(
    d.initial,
    { type: "import", csv: "id,ref,amount\nX,INV-413,950" },
    1,
  );
  const result = d.apply(s, { type: "match" }, 2);
  assert.equal(result.links.X, undefined);
  assert.equal(result.links["BNK-904"], undefined);
  assert.equal(d.report(result).matched, 4);
});
test("repeating automatic matching preserves manual choices", () => {
  const s = d.apply(
    d.initial,
    { type: "assign", id: "BNK-903", ref: "INV-415" },
    1,
  );
  const m = d.apply(s, { type: "match" }, 2);
  assert.equal(m.links["BNK-903"], "INV-415");
  assert.deepEqual(d.apply(m, { type: "match" }, 3), m);
});

test("stored snapshots reject malformed state", () => {
  assert.ok(d.savedState.safeParse(d.initial).success);
  assert.equal(d.savedState.safeParse({}).success, false);
});

test("preview catches duplicates before the ledger changes", () => {
  assert.equal(
    d.previewImport(d.initial, "id,ref,amount\nBNK-901,,25").valid,
    false,
  );
  assert.deepEqual(d.previewImport(d.initial, "id,ref,amount\nZ,,2.59"), {
    valid: true,
    count: 1,
    cents: 259,
  });
});
test("export preserves cents and prevents reference formulas", () => {
  const ledger = d.apply(
    d.initial,
    { type: "import", csv: "id,ref,amount\nX,=2+2,12.40" },
    1,
  );
  assert.ok(d.exportLedger(ledger).includes("'=2+2"));
  assert.ok(d.exportLedger(ledger).includes(",12.40,"));
});
test("review reasons distinguish a bad amount from a missing reference", () => {
  assert.equal(
    d.explain(d.initial, d.initial.payments[2]),
    "Missing reference",
  );
  assert.equal(d.explain(d.initial, d.initial.payments[6]), "Amount differs");
});
