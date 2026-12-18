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
import { invoices, report } from "./domain";
const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export default function App({ state, send }: Props) {
  const [filter, set] = useState("All payments");
  const [open, show] = useState(false);
  const [csv, edit] = useState("id,ref,amount\nBNK-908,INV-417,1320.00");
  const stats = report(state);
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
          <button className="primary" onClick={() => send({ type: "match" })}>
            <ScanLine />
            Auto-match
          </button>
        </div>
      </div>
      {open && (
        <div className="panel stack">
          <label htmlFor="csv">
            Paste CSV with unquoted fields. Use unique payment IDs and decimal
            amounts.
          </label>
          <textarea
            id="csv"
            rows={4}
            value={csv}
            onChange={(e) => edit(e.target.value)}
          />
          <button
            className="primary"
            onClick={async () => {
              if (await send({ type: "import", csv })) {
                show(false);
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
        </div>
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
                {state.payments
                  .filter(
                    (p) =>
                      filter === "All payments" ||
                      Boolean(state.links[p.id]) === (filter === "Matched"),
                  )
                  .map((p) => {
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
                        <td>{p.ref || "—"}</td>
                        <td>{usd(p.cents)}</td>
                        <td>
                          <span className={"pill " + (linked ? "ok" : "")}>
                            {linked ? "Matched" : "Review"}
                          </span>
                        </td>
                        <td>
                          <select
                            aria-label={"Invoice for " + p.id}
                            disabled={!opts.length}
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
