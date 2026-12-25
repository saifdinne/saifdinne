# Rackwell

Store management for a hardware shop and its warehouse: stock, purchases, counter sales, customer credit, cash and shelf locations. The interface is in French, amounts are in Tunisian dinars with three decimals.

This is a first version. It has not been used in a real shop yet. Read [Before real use](#before-real-use).

## Try it

You need [Node.js](https://nodejs.org) 22.18 or later. Check with `node -v`; `npm install` stops with a message if it is too old. After changing the Node.js version, delete the `node_modules` folder and run `npm install` again.

```
npm install
npm run build
npm run demo
```

Open http://localhost:3000 and sign in as `patron` (administrator) or `vendeur` (employee), password `demo1234`. All demo data is invented and is recreated at each start.

To try it with a phone on the same Wi-Fi, use `npm run demo:phones` and accept the Windows firewall question. Then open **Réglages** on the PC and scan the code under **Téléphones**. Anyone on that Wi-Fi can open the demo meanwhile.

## Install in the shop

Rackwell runs on one Windows PC in the shop. Other PCs, tablets and phones on the same network open it in their browser, so an internet cut does not stop anything.

No version is published yet. Until the Releases page has one, follow [Without the package](#without-the-package).

1. Download `Rackwell-…-windows.zip` from the [Releases page](https://github.com/saifdinne/saifdinne/releases) on the main PC. Right-click it, open **Properties**, tick **Unblock** if it is there, then extract it.
2. Double-click `Installer.cmd` and accept the Windows question. Nothing else has to be installed. (`Demo.cmd` opens the demo without installing.)
3. Open http://localhost:3000 and create the administrator account. Do this straight away: until it is done, anyone on the network could.
4. On each phone, connect to the shop Wi-Fi and scan the code shown in **Réglages**, under **Téléphones**. See [Phones and printing](#phones-and-printing). On other PCs, open `http://` followed by the address of the main PC and `:3000`, such as `http://192.168.1.20:3000`. The shop network must be marked **Private** in Windows.
5. Give the main PC a fixed address in the router, stop it from going to sleep, and connect the PC and the router to a battery backup (UPS).

Rackwell then starts with Windows, before anyone signs in, and starts again by itself if it stops. It runs under an account without administrator rights. Data is in `C:\ProgramData\Rackwell\data` and the log in `C:\ProgramData\Rackwell\journaux`.

Do not open the port to the internet. Traffic on port 3000 is not encrypted, so use a private Wi-Fi that customers do not share.

### Phones and printing

**Scanning.** Phone browsers allow the camera only on a secure address, so phones use `https` and port 3443. The certificate is made on the main PC, so the phone shows a warning: tap **Advanced** or **Show details**, then continue. It can come back from time to time. **Scanner** is then on the counter, in the article list, in deliveries, transfers and counts, and it also reads the shelf labels.

**Printing.** Phones do not print. They send the ticket or invoice to the PC that has the printer:

1. On that PC, open **Impression** and choose tickets, invoices or both. Leave the window open and visible.
2. Press the test button, choose the printer in the print window, and print. The browser suggests the same printer next time.
3. On a phone, tap **Imprimer le ticket** after a sale. The print window opens on the PC.

Someone must sign in on that window again after 14 hours. A document asked for while no window is open waits for up to an hour.

To print without the print window, start Edge with its silent printing option. Use one folder per printer, because each folder remembers its own printer. Run the first line once, sign in, print a test and choose the printer. Close the window, then make a shortcut for the second line:

```
msedge --user-data-dir="%LOCALAPPDATA%\Rackwell\tickets" --app="http://localhost:3000/impression?papier=tickets"
msedge --user-data-dir="%LOCALAPPDATA%\Rackwell\tickets" --kiosk-printing --app="http://localhost:3000/impression?papier=tickets"
```

For an A4 printer, use another folder and `papier=factures`. This silent mode has not been tried with a real printer yet.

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

On Linux or macOS, or to run from the source: `npm ci`, `npm run build`, then `npm start`. `npm run restore` lists the backups and `npm run restore -- <file>` restores one, with Rackwell stopped.

| Variable | Default | Use |
|---|---|---|
| `PORT` | `3000` | Port |
| `PORT_HTTPS` | `PORT` + 443 | Secure address for phones. `0` turns it off |
| `HOST` | `0.0.0.0` | `127.0.0.1` limits access to this PC |
| `RACKWELL_DB` | `data/rackwell.db` | Database file |
| `RACKWELL_BACKUPS` | `backups` beside the database | Folder for daily copies |
| `RACKWELL_BACKUP_COPY` | unset | Existing folder on another disk that also receives each copy |
| `HTTPS` | unset | Set to `1` when Rackwell is behind an HTTPS proxy |

## What it does

- **Articles:** several units per article (box, metre, kilo), several barcodes, retail and professional prices, price history, synonyms in any language, CSV import and export. One code means one article and one unit; labels are printed for a chosen unit, with its own code and price.
- **Comptoir:** phone camera, scanner or typed search, typing mistakes tolerated, mixed payments, credit within a limit, invoices that keep the names and addresses of their day, quotes, baskets on hold that can be paid once, choice of the shelf when an article is in several places, returns to the original shelves.
- **Achats:** orders with approval, partial deliveries, deliveries that differ from the order held for approval, average cost including transport, supplier balances, reorder list.
- **Stock:** every change is a movement that cannot be edited, transfers, reported losses with approval, counts that allow sales to continue.
- **Plan:** racks in 2D and 3D, location codes such as `A01-02-N3`, "where is this article?".
- **Caisse, clients, rapports:** till opening and closing, account statements, cheques and bills, margin, sleeping stock, requests not served.
- **Réglages:** users, roles with 22 permissions, limits, activity log.

## When the main PC does not answer

A device that already has the counter open keeps selling cash or credit. Each sale is written to the storage of that device before it is confirmed, and sent when the PC is back, even if the browser was closed meanwhile. It keeps the hour it was made and goes to the till that was open then. Sending twice is harmless, also from two tabs. If the device cannot store the sale, the counter says so and does not confirm it. On other devices, do not close or reload the page if you want to keep selling: the sales are safe, but browsers only allow full offline start on the main PC itself, or with a certificate they trust.

## Rules to decide

These are starting values, chosen so that the shop can work. The owner should confirm each one.

| Question | Now | Where to change it |
|---|---|---|
| Where do returned goods go? | Back to the shelves they were sold from; the seller can pick another | Réglages |
| How much cash can an employee hand out for one refund or expense? | 100 DT | Réglages, or the permission "Retirer de l'argent pour le propriétaire" |
| Who takes money out for the owner? | The administrator | Role permissions |
| Can an employee do returns? | Yes | Role permission "Faire des retours clients" |
| When does a delivery need approval? | More than ordered, or a price more than 5 % away | Réglages |
| Who sees supplier prices on orders? | Those who prepare or approve orders. Someone who only receives does not | Role permission "Préparer les commandes fournisseurs" |
| Can an article be sold when the recorded stock is empty? | Yes, and it shows on the home page. Look at "Stock négatif" and "À vérifier" every day | Not a setting, see [decision 4](decisions.md) |

## Before real use

- Have an accountant confirm VAT rates, stamp duty, invoice wording and numbering. The 19 % rate is only a starting value and stamp duty starts at zero.
- Check the rules for customer data with the INPDP or a lawyer.
- Try scanning with the phones of the shop, Android and iPhone, on real packaging.
- Test the real receipt printer (72 mm wide) and label printer (50 × 30 mm).
- Install, update, go back and restore once on a spare computer, with backups on a separate disk.
- Import and count one category, then run it beside the current method for two weeks.

## Not included

Quotes, labels and account statements print only from a PC. Reservations, serial numbers and warranties, online access, several shops, Arabic screens, and AI features. [Decisions](decisions.md) explains the main choices.

## Development

`npm run dev:server` and `npm run dev:web` start the server and the interface with reload.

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
