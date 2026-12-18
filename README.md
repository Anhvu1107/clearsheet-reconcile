# Clearsheet

A bank reconciliation workbench with CSV import, conservative matching and manual allocation.

[Open interactive demo](https://anhvu1107.github.io/clearsheet-reconcile/) · [CI results](https://github.com/Anhvu1107/clearsheet-reconcile/actions/workflows/check.yml) · [Business rules](src/domain.ts) · [API tests](test/api.test.ts)

![Clearsheet running with sample data](docs/preview.png)

## Try it

Run **Auto-match**, review BNK-903 and compare the two equal-value invoices. Import the prefilled CSV to resolve INV-417.

The GitHub Pages demo stores sample data in your browser. Use **Reset demo** to restore the starting state. Run the server below to try the API and SQLite persistence.

## How it works

Matching requires a unique open payment with an exact reference and amount. A human can allocate an equal-value payment or undo it. Decimal strings become integer cents without passing through floating-point currency arithmetic.

The sandbox uses a fixed USD invoice list and up to 500 payments. CSV uses three unquoted columns, a header and at most 100 rows per import. Partial payments are out of scope.

## Run locally

Use Node.js 24.2 or newer and npm. No external services or API keys are required.

```sh
git clone https://github.com/Anhvu1107/clearsheet-reconcile.git
cd clearsheet-reconcile
npm ci
npm run build
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). Set `PORT` or `DB_PATH` to override the defaults. The local database is `ledger.db`. For a disposable session use `DB_PATH=:memory:`.

## API

| Request | Result |
| --- | --- |
| GET `/api/ledger` | Latest state and version |
| POST `/api/ledger` | Check the supplied version, apply a command and persist the result |
| GET `/api/ledger/report` | Computed matched payment count, outstanding count and allocated cents |
| GET `/api/ledger/history` | Latest 30 revisions, operation names and UTC timestamps |

Send the following JSON to `POST /api/ledger` with `Content-Type: application/json` on a fresh database. Use the latest version from GET for later edits.

```json
{
  "version": 0,
  "action": {
    "type": "match"
  }
}
```

[Fastify](src/server.ts) validates input with Zod. Each write acquires a SQLite writer lock before checking the version. Malformed commands return 400, stale writes return 409 and rejected business rules return 422. A failure leaves the current revision intact.

[React](src/App.tsx) shares the TypeScript rules with the server. The connected UI checks for changes every five seconds while visible. The standalone browser demo uses local storage and cannot provide SQLite transaction guarantees.

## Verification

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:browser
```

The tests exercise the domain rules, competing updates, rollback and reopening a file-backed database. The browser check starts a temporary server and exercises the built UI at 1360 and 390 pixels. Use `npm run dev:demo` to iterate on the standalone version.

## Scope

This is a local, single-workspace portfolio app with synthetic data. The API binds to loopback and has no user authentication. Each revision stores a whole snapshot for straightforward recovery and inspection. For a shared deployment, add identity and permissions, normalize growing collections and define a retention policy before exposing the service.

