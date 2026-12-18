import { useCanEdit } from "../../shared/AccountPanel";
import type { Props } from "./main";

import { useState } from "react";
import {
  Layers,
  Import,
  ScanLine,
  CheckCheck,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import {
  invoices,
  report,
  previewImport,
  exportLedger,
  explain,
} from "./domain";
const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export default function App({ state, send, saving }: Props) {
  const readOnly = !useCanEdit();
  const [filter, set] = useState("All payments");
  const [open, show] = useState(false);
  const [csv, edit] = useState("id,ref,amount\nBNK-908,INV-417,1320.00");
  const stats = report(state);
  const [query, search] = useState("");
  const [problem, notice] = useState("");
  const preview = open ? previewImport(state, csv) : null;
  const visible = state.payments.filter(
    (p) =>
      (filter === "All payments" ||
        Boolean(state.links[p.id]) === (filter === "Matched")) &&
      [p.id, p.ref, state.links[p.id], explain(state, p)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  async function load(file?: File) {
    if (!file) return;
    if (file.size > 48000) {
      notice("File too large. Choose a file under 48 KB.");
      return;
    }
    try {
      edit(await file.text());
      notice("");
    } catch {
      notice("Unable to read that file.");
    }
  }
  return (
    <main className="stack">
      <header className="spread">
        <div className="brand">
          <Layers />
          Clearsheet
        </div>
        <small>
          Workspace &nbsp; / &nbsp; North Studio &nbsp; / &nbsp; USD
        </small>
      </header>
      <div className="spread intro">
        <div>
          <h1>Reconciliation</h1>
          <p className="muted">
            Check incoming payments against the invoice ledger.
          </p>
        </div>
        <div className="row">
          <button onClick={() => show(!open)}>
            <Import />
            Import CSV
          </button>
          <button
            disabled={readOnly || saving}
            className="primary"
            onClick={() => send({ type: "match" })}
          >
            <ScanLine />
            Auto-match
          </button>
        </div>
      </div>
      {open && (
        <div className="panel stack">
          <div className="spread">
            <input
              aria-label="Choose CSV"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void load(e.target.files?.[0])}
            />
            <a
              download="sample.csv"
              href="data:text/csv,id%2Cref%2Camount%0ABNK-908%2CINV-417%2C1320.00"
            >
              Sample CSV ↓
            </a>
          </div>
          <label htmlFor="csv">
            Paste CSV with unquoted fields. Use unique payment IDs and decimal
            amounts.
          </label>
          <textarea
            id="csv"
            rows={4}
            value={csv}
            onChange={(e) => {
              notice("");
              edit(e.target.value);
            }}
          />
          <p role="status">
            {problem ||
              (preview?.valid
                ? preview.count + " new payments · " + usd(preview.cents)
                : preview?.error)}
          </p>
          <button
            disabled={readOnly || saving || !preview?.valid || !!problem}
            className="primary"
            onClick={async () => {
              if (await send({ type: "import", csv })) {
                show(false);
                search("");
                set("All payments");
              }
            }}
          >
            Add payments
          </button>
        </div>
      )}
      <section className="stats">
        {[
          ["Reconciled value", usd(stats.matchedCents), <ArrowUpRight />],
          [
            "Matched payments",
            stats.matched + " / " + state.payments.length,
            <CheckCheck />,
          ],
          ["Needs review", stats.pending, <Clock3 />],
        ].map(([label, value, icon], i) => (
          <div className="panel" key={i}>
            <div className="spread">
              {label}
              {icon}
            </div>
            <strong>{value}</strong>
          </div>
        ))}
      </section>
      <section className="panel ledger">
        <div className="row tabs">
          {["All payments", "Needs review", "Matched", "Invoices"].map((f) => (
            <button key={f} aria-pressed={f === filter} onClick={() => set(f)}>
              {f}
            </button>
          ))}
          <a
            className="button export"
            download="ledger.csv"
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent(exportLedger(state))
            }
          >
            Export ledger ↓
          </a>
        </div>
        {filter !== "Invoices" && (
          <div className="spread search">
            <input
              type="search"
              disabled={readOnly || saving}
              aria-label="Search payments"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Find a payment or reference"
            />
            <small>
              {visible.length} visible · {stats.pending} pending
            </small>
          </div>
        )}
        {filter !== "Invoices" && !visible.length && (
          <p className="note">No payments match this view.</p>
        )}
        <div className="scroll">
          {filter === "Invoices" ? (
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.ref}>
                    <td>{i.ref}</td>
                    <td>{i.name}</td>
                    <td>{usd(i.cents)}</td>
                    <td>
                      {Object.keys(state.links).find(
                        (k) => state.links[k] === i.ref,
                      ) ?? "Open"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Bank ID</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Allocated invoice</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const linked = state.links[p.id];
                  const opts = invoices.filter(
                    (i) =>
                      i.cents === p.cents &&
                      (!Object.values(state.links).includes(i.ref) ||
                        linked === i.ref),
                  );
                  return (
                    <tr key={p.id}>
                      <td>
                        <b>{p.id}</b>
                      </td>
                      <td>
                        {p.ref || "—"}
                        {!linked && (
                          <small className="reason">{explain(state, p)}</small>
                        )}
                      </td>
                      <td>{usd(p.cents)}</td>
                      <td>
                        <span className={"pill " + (linked ? "ok" : "")}>
                          {linked ? "Matched" : "Review"}
                        </span>
                      </td>
                      <td>
                        <select
                          aria-label={"Invoice for " + p.id}
                          disabled={readOnly || saving || !opts.length}
                          value={linked || ""}
                          onChange={(e) =>
                            send({
                              type: "assign",
                              id: p.id,
                              ref: e.target.value,
                            })
                          }
                        >
                          <option value="">
                            {opts.length ? "Unassigned" : "No equal amount"}
                          </option>
                          {opts.map((i) => (
                            <option key={i.ref} value={i.ref}>
                              {i.ref} · {i.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <small className="note">
          Auto-match requires one exact reference and amount. Manual choices
          only include equal amounts.
        </small>
      </section>
    </main>
  );
}
