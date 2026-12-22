# Rackwell

Store management for a hardware shop and its warehouse: stock, purchases, counter sales, customer credit, cash and shelf locations. The interface is in French, amounts are in Tunisian dinars with three decimals.

This is a first version. It has not been used in a real shop yet. Read [Before real use](#before-real-use).

## Try it

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) once. On Windows, in PowerShell:

```
winget install --id=astral-sh.uv -e
```

Close PowerShell, open it again in this folder, and run:

```
uv run rackwell.py
```

This installs the right Node.js version inside the folder, then the libraries, and starts the demo. Nothing else on the computer changes, and it does not matter which Node.js version is already there. The first run needs the internet.

Open http://localhost:3000 and sign in as `patron` (administrator) or `vendeur` (employee), password `demo1234`. All demo data is invented and is recreated at each start.

## Install in the shop

Rackwell runs on one Windows PC in the shop. Other PCs, tablets and phones on the same network open it in their browser, so an internet cut does not stop anything.

1. Download `Rackwell-…-windows.zip` from the [Releases page](https://github.com/saifdinne/saifdinne/releases) on the main PC. Right-click it, open **Properties**, tick **Unblock** if it is there, then extract it.
2. Double-click `Installer.cmd` and accept the Windows question. Nothing else has to be installed. (`Demo.cmd` opens the demo without installing.)
3. Open http://localhost:3000 and create the administrator account. Do this straight away: until it is done, anyone on the network could.
4. On the other devices, open `http://` followed by the address of the main PC and `:3000`, such as `http://192.168.1.20:3000`. Run `ipconfig` on the main PC to find it. The shop network must be marked **Private** in Windows.
5. Give the main PC a fixed address in the router, stop it from going to sleep, and connect the PC and the router to a battery backup (UPS).

Rackwell then starts with Windows, before anyone signs in, and starts again by itself if it stops. It runs under an account without administrator rights. Data is in `C:\ProgramData\Rackwell\data` and the log in `C:\ProgramData\Rackwell\journaux`.

Do not open the port to the internet. Traffic on the shop network is not encrypted, so use a private Wi-Fi that customers do not share.

### Update

Download the new package and run `Installer.cmd` again, outside opening hours. If the new version does not start, the installer puts the old one back with its data.

### Backups

A checked copy is made at each start and every hour, one file per day, 30 days kept. The administrator sees a warning on the home page when a copy fails or the disk is nearly full.

These copies are on the same PC, so they do not help if it is stolen or its disk dies. Add a second place, such as a USB disk, from PowerShell opened as administrator in the extracted folder:

```
powershell -ExecutionPolicy Bypass -File installer.ps1 -Copie E:\Rackwell
```

To go back to a backup, use the name of a file in `C:\ProgramData\Rackwell\data\backups`. Sales made after that copy must be entered again. The replaced database is kept beside the new one.

```
powershell -ExecutionPolicy Bypass -File installer.ps1 -Restaurer rackwell-2026-12-22.db
```

### Without the package

On Linux or macOS, or to run from the source: `uv run rackwell.py start`. With your own Node.js 22.18 or later, `npm ci`, `npm run build` and `npm start` do the same. `npm run restore` lists the backups and `npm run restore -- <file>` restores one, with Rackwell stopped.

| Variable | Default | Use |
|---|---|---|
| `PORT` | `3000` | Port |
| `HOST` | `0.0.0.0` | `127.0.0.1` limits access to this PC |
| `RACKWELL_DB` | `data/rackwell.db` | Database file |
| `RACKWELL_BACKUPS` | `backups` beside the database | Folder for daily copies |
| `RACKWELL_BACKUP_COPY` | unset | Existing folder on another disk that also receives each copy |
| `HTTPS` | unset | Set to `1` when Rackwell is behind an HTTPS proxy |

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

`npm run dev:server` and `npm run dev:web` start the server and the interface with reload.

These commands use your own Node.js. Put `uv run` in front to use the one from uv. `uv run rackwell.py test` runs the code checks, `npm test` and the build.

| Command | Checks |
|---|---|
| `npm test` | Business rules, API, and real stops: the program is killed during sales, backups are restored |
| `npm run test:e2e` | The built application in a browser, including selling while the server is off. Needs `npm run build`, and once `npx playwright install chromium` |
| `npm run volume` | Speed with 10,000 articles and a year of sales. Add ` -- 1825` for five years |
| `npm run lint`, `npm run typecheck` | Code |

GitHub runs all of these on every pull request, on Linux and Windows, and also installs, breaks, updates and restores the Windows package. To publish a version, change `version` in `package.json`, merge, then push the matching tag, such as `v0.2.0`. The package appears on the Releases page only if every check passes.

| Folder | Content |
|---|---|
| `server/` | Rules, database and API. `schema.ts` holds the migrations: add one, never edit an old one |
| `shared/` | Amounts, quantities and permissions used by both sides |
| `web/` | Interface (React) |
| `tests/` | Critical scenarios, and `e2e/` for the browser |
| `windows/` | Package and installer for the main PC |
