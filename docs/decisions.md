# Decisions

Short records of choices that would be costly to change.

## 1. One program and one SQLite file, on a PC in the shop

The shop must sell during internet cuts. A server on the local network does that without any synchronisation between a cloud and the shop, which is the hardest part to get right. SQLite needs no administration, and a backup is one file.

*Cost:* the main PC is a single point of failure, so backups outside it matter. No access from home for now.
*Revisit when:* a second shop, or remote access, becomes a real need. [Decision 10](#10-how-rackwell-grows) compares the options.

## 2. Whole numbers only

Amounts are stored in millimes and quantities in thousandths of a unit. Unit costs use thousandths of a millime, because one screw can cost 12,345 millimes. No rounding drift is possible in totals.

## 3. Stock is a list of movements

Nothing sets a stock figure directly. A trigger adds each movement to the stock table, and movements cannot be edited or deleted. The money owed by customers and to suppliers works the same way.

## 4. A sale is never blocked for lack of stock

If the customer is holding the article, the record is wrong, not the customer. The sale goes through, stock turns negative, and the home page lists it for counting. Transfers and supplier returns are blocked, because those can wait for a count.

## 5. Every operation has an id made by the device

The server runs each id once and returns the same answer afterwards. This covers double clicks, lost connections and sales sent again after an outage.

## 6. Rules broken offline are recorded, not refused

A discount or credit limit may be exceeded in a sale made while the server was away. The goods are already gone, so the sale is saved and marked for the administrator to review.

## 7. One database per business

If Rackwell is sold to other shops, each gets its own database file. It isolates their data completely and keeps every query simple. There is no `tenant_id` column.

## 8. Permissions per action, not per role

Roles are lists of permissions that the administrator edits. The server checks each action; the interface only hides what is not allowed.

## 9. Rules before AI

Reordering uses minimum and maximum stock. Search uses synonyms and tolerates one typing mistake per word. Forecasting needs about a year of real sales first.

## 10. How Rackwell grows

**Status:** proposed by Claude on 2026-12-22, to be confirmed by saif.

**Context.** One shop and one warehouse today; other shops or a subscription service perhaps later. The shop has to sell during internet cuts. One person maintains the software. The real number of articles and sales is not known yet, so the figures below use invented volumes.

| | A. One PC per shop, SQLite (current) | B. Hosted server, PostgreSQL | C. Several services in the cloud |
|---|---|---|---|
| Internet cut | The whole shop works | Only counters already open, without fresh stock | Same as B |
| Monthly cost | None beyond the PC and its backup disk | A server and a managed database | Highest |
| Work to run it | Install, back up, update | Also certificates, monitoring, security updates | A team |
| Access from outside | No | Yes | Yes |
| Several shops, shared stock | No | Yes | Yes |
| Main risk | The PC breaks | The connection breaks | Complexity |

**Decision.** Keep A for this shop, and put the effort into its real risks: a broken PC, a failed update and a slow screen. C is ruled out: nothing here needs it.

**What was measured.** `npm run volume` fills a database with 10,000 articles and 200 sales a day. With five years of it (365,000 sales, about 400 MB), on the development machine:

| Request | Before | After |
|---|---|---|
| Record a sale | 1.3 ms | 1.8 ms |
| Download after each sale, per device | 4.5 MB | 2 KB |
| Home page | 263 ms | 10 ms |
| Monthly report | 2,146 ms | 65 ms |
| Reorder list | 1,157 ms | 71 ms |

A shop PC will be slower, but there is wide room. Volume is not a reason to leave SQLite.

**Consequences.** Updates reach each shop as a package, not by themselves. Losing the PC loses at most the last hour, if a second copy is on another disk; without one, it loses everything.

**When to move.**
- *Access from home:* put a private network such as a VPN in front of A first. No change to Rackwell.
- *A few other businesses:* one instance and one database file for each, on their PC or on one server behind HTTPS. Decision 7 already allows it.
- *One business with several shops sharing stock in real time:* move to B. All the SQL is in `server/`, but it uses SQLite functions and synchronous calls, so this is a real project, and the shop then depends on its connection. Do not start it before a second shop exists.

## 11. Updates are packages that undo themselves

A shop has nobody to repair a failed update on a Saturday morning. The Windows package contains Node.js and every library, so installing needs no internet. The installer keeps the old version and its data, starts the new one, asks it for its version, and goes back if there is no answer. Each change to the installer is tested on a real Windows machine in CI, including with a version broken on purpose.

*Not chosen:* Docker, because Docker Desktop is one more thing to maintain on a shop PC; automatic updates, because the owner should choose the moment.

## 12. Phones scan over https with a certificate made in the shop

Browsers block the camera on plain `http`. The main PC makes its own certificate and answers on a second port. Phones show a warning, which is the cost of having no domain name, no account and no internet dependency.

*Not chosen:* a public certificate, because it needs a domain name and internet to renew; installing an authority on each phone, because whoever copies its key could imitate any site for those phones.
*Revisit when:* the warning bothers the staff in daily use.

## 13. Phones print through a page left open on a PC

A phone asks for a document, and a browser window on the PC that has the printer prints it. This works with any printer Windows knows, for 80 mm tickets and A4 invoices, with the layouts that already exist.

*Cost:* that window must stay open and signed in. Requests are kept in memory only, because a sale can always be printed again.
*Not chosen:* sending commands straight to a receipt printer. It needs no window, but it depends on the model and does not help with A4 invoices.
*Revisit when:* the shop has its printers, if the window proves unreliable.
