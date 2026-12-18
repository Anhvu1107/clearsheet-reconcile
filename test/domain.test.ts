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
