# Rackwell

Store management for a hardware shop and its warehouse: stock, purchases, counter sales, customer credit, cash and shelf locations. The interface is in French, amounts are in Tunisian dinars with three decimals.

This is a first version. It has not been used in a real shop yet. Read [Before real use](#before-real-use).

## Try it

You need [Node.js](https://nodejs.org) 22.18 or later. Check with `node -v`. After changing the Node.js version, delete the `node_modules` folder and run `npm install` again.

```
npm install
npm run build
npm run demo
```

Open http://localhost:3000 and sign in as `patron` (administrator) or `vendeur` (employee), password `demo1234`. All demo data is invented and is recreated at each start.

## Install in the shop

Rackwell runs on one PC in the shop. Other PCs, tablets and phones on the same network open it in their browser, so an internet cut does not stop anything.

1. On the main PC, run `npm install`, `npm run build`, then `npm start`.
2. Open http://localhost:3000 and create the administrator account. Do this straight away: until it is done, anyone on the network could.
3. On the other devices, open the address printed in the console, such as `http://192.168.1.20:3000`.
4. Give the main PC a fixed address in the router, start Rackwell with the computer, and connect the PC and the router to a battery backup (UPS).

Do not open the port to the internet. Traffic on the shop network is not encrypted, so use a private Wi-Fi that customers do not share.

| Variable | Default | Use |
|---|---|---|
| `PORT` | `3000` | Port |
| `HOST` | `0.0.0.0` | `127.0.0.1` limits access to this PC |
| `RACKWELL_DB` | `data/rackwell.db` | Database file |
| `RACKWELL_BACKUPS` | `data/backups` | Folder for daily copies. Point it at another disk if you can |
| `HTTPS` | unset | Set to `1` when Rackwell is behind an HTTPS proxy |

### Backups

A copy is made at each start and refreshed every hour, one file per day, 30 days kept. An administrator can also download one from Réglages. Keep a recent copy outside the main PC.

To restore: stop Rackwell, move `data/rackwell.db`, `rackwell.db-wal` and `rackwell.db-shm` away, copy the backup to `data/rackwell.db`, and start again.

## What it does

- **Articles:** several units per article (box, metre, kilo), several barcodes, retail and professional prices, price history, synonyms in any language, CSV import and export, printed labels.
- **Comptoir:** scanner or typed search, typing mistakes tolerated, mixed payments, credit within a limit, invoices, quotes, baskets on hold, returns.
- **Achats:** orders with approval, partial deliveries, average cost including transport, supplier balances, reorder list.
- **Stock:** every change is a movement that cannot be edited, transfers, reported losses with approval, counts that allow sales to continue.
- **Plan:** racks in 2D and 3D, location codes such as `A01-02-N3`, "where is this article?".
- **Caisse, clients, rapports:** till opening and closing, account statements, cheques and bills, margin, sleeping stock, requests not served.
- **Réglages:** users, roles with 20 permissions, activity log.

## When the main PC does not answer

A device that already has the counter open keeps selling cash or credit. Sales wait on that device and are sent when the PC is back. Sending twice is harmless. On devices that reach the PC over plain `http`, do not close or reload the page meanwhile: browsers only allow full offline start on `https` or on the main PC itself.

## Before real use

- Have an accountant confirm VAT rates, stamp duty, invoice wording and numbering. The 19 % rate is only a starting value and stamp duty starts at zero.
- Check the rules for customer data with the INPDP or a lawyer.
- Test the real scanner, receipt printer (72 mm wide) and label printer (50 × 30 mm).
- Import and count one category, then run it beside the current method for two weeks.

## Not included

Reservations, serial numbers and warranties, online access, several shops, Arabic screens, camera scanning, and AI features. [Decisions](decisions.md) explains the main choices.

## Development

`npm run dev:server` and `npm run dev:web` start the server and the interface with reload. `npm test` runs the business rules against an in-memory database. `npm run typecheck` checks the types.

| Folder | Content |
|---|---|
| `server/` | Rules, database and API. `schema.ts` holds the migrations: add one, never edit an old one |
| `shared/` | Amounts, quantities and permissions used by both sides |
| `web/` | Interface (React) |
| `tests/` | Critical scenarios |
