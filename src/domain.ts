import { z } from "zod";

export const invoices = [
  "Aster Design",
  "Port Supply",
  "Olive Studio",
  "Kite Labs",
  "River Goods",
  "Orbit Print",
  "Mono Desk",
  "Bento Systems",
].map((name, i) => ({
  name,
  ref: "INV-" + (410 + i),
  cents: [320000, 152099, 85400, 95000, 245700, 85400, 76080, 132000][i],
}));
const payment = z.strictObject({
  id: z.string().regex(/^[A-Z0-9-]{1,24}$/),
  ref: z.string().max(30),
  cents: z.int().positive().max(999999999),
});
type Payment = z.infer<typeof payment>;
export type State = { payments: Payment[]; links: Record<string, string> };
export function parseCSV(input: string) {
  const [header, ...rows] = input.trim().split(/\r?\n/);
  if (header !== "id,ref,amount" || !rows.length || rows.length > 100)
    throw new RangeError("Use id,ref,amount and 1–100 rows.");
  return rows.map((row, i) => {
    const [id, ref, value, ...rest] = row.split(",").map((x) => x.trim());
    if (rest.length || !value || !/^\d{1,7}(\.\d{1,2})?$/.test(value))
      throw new RangeError(
        "Invalid amount or extra columns on line " + (i + 2),
      );
    const [units, cents = ""] = value.split(".");
    const result = payment.safeParse({
      id,
      ref,
      cents: Number(units + cents.padEnd(2, "0")),
    });
    if (!result.success)
      throw new RangeError("Invalid record on line " + (i + 2));
    return result.data;
  });
}
export const initial: State = {
  payments: parseCSV(
    "id,ref,amount\nBNK-901,INV-410,3200\nBNK-902,INV-411,1520.99\nBNK-903,,854\nBNK-904,INV-413,950\nBNK-905,INV-414,2457\nBNK-906,INV-416,760.80\nBNK-907,INV-417,1302",
  ),
  links: { "BNK-901": "INV-410", "BNK-902": "INV-411" },
};
export const schema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("import"), csv: z.string().max(12000) }),
  z.strictObject({ type: z.literal("match") }),
  z.strictObject({
    type: z.literal("assign"),
    id: z.string(),
    ref: z.string(),
  }),
]);
export function apply(
  s: State,
  a: z.infer<typeof schema>,
  _revision: number,
): State {
  if (a.type === "import") {
    const payments = [...s.payments, ...parseCSV(a.csv)];
    if (
      payments.length > 500 ||
      new Set(payments.map((p) => p.id)).size !== payments.length
    )
      throw new RangeError(
        "Duplicate payment ID or ledger limit of 500 exceeded.",
      );
    return { ...s, payments };
  }
  const links = { ...s.links };
  if (a.type === "assign") {
    const p = s.payments.find((p) => p.id === a.id);
    if (
      !p ||
      (a.ref &&
        (!invoices.some((i) => i.ref === a.ref && i.cents === p.cents) ||
          Object.values(links).includes(a.ref)))
    )
      throw new RangeError("Check the amount and invoice availability.");
    if (a.ref) links[a.id] = a.ref;
    else delete links[a.id];
  } else {
    for (const i of invoices) {
      if (Object.values(links).includes(i.ref)) continue;
      const candidates = s.payments.filter(
        (p) => !links[p.id] && p.ref === i.ref && p.cents === i.cents,
      );
      if (candidates.length === 1) links[candidates[0].id] = i.ref;
    }
  }
  return { ...s, links };
}
export const report = (s: State) => ({
  matched: Object.keys(s.links).length,
  pending: s.payments.length - Object.keys(s.links).length,
  matchedCents: s.payments.reduce(
    (x, p) => x + (s.links[p.id] ? p.cents : 0),
    0,
  ),
});

// Validate persisted data before it reaches a view.
export const savedState = z.object({
  payments: z.array(payment).max(500),
  links: z.record(z.string(), z.string()),
});

export function previewImport(s: State, csv: string) {
  try {
    const cmd = schema.parse({ type: "import", csv });
    const newRows = apply(s, cmd, 0).payments.slice(s.payments.length);
    return {
      valid: true as const,
      count: newRows.length,
      cents: newRows.reduce((sum, p) => sum + p.cents, 0),
    };
  } catch (e) {
    return {
      valid: false as const,
      error:
        e instanceof RangeError ? e.message : "Use at most 12,000 characters.",
    };
  }
}
export function explain(s: State, p: Payment) {
  if (s.links[p.id]) return "Allocated to " + s.links[p.id];
  const exact = invoices.find((i) => i.ref === p.ref);
  if (!p.ref) return "Missing reference";
  if (!exact) return "Unknown reference";
  if (exact.cents !== p.cents) return "Amount differs";
  if (Object.values(s.links).includes(exact.ref)) return "Invoice already paid";
  if (
    s.payments.some(
      (x) =>
        x !== p &&
        x.id !== p.id &&
        !s.links[x.id] &&
        x.ref === p.ref &&
        x.cents === p.cents,
    )
  )
    return "Multiple candidates";
  return "Exact match available";
}
export function exportLedger(s: State) {
  // Quote fields and force formula-like input to text when opened in a spreadsheet.
  function field(value: string) {
    const safe = /^[=+@-]/.test(value.trimStart()) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  return [
    "bank_id,reference,amount_usd,invoice,status",
    ...s.payments.map((p) =>
      [
        field(p.id),
        field(p.ref),
        (p.cents / 100).toFixed(2),
        field(s.links[p.id] ?? ""),
        field(explain(s, p)),
      ].join(","),
    ),
  ].join("\r\n");
}
