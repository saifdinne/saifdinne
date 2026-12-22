# Decisions

Short records of choices that would be costly to change.

## 1. One program and one SQLite file, on a PC in the shop

The shop must sell during internet cuts. A server on the local network does that without any synchronisation between a cloud and the shop, which is the hardest part to get right. SQLite needs no administration, and a backup is one file.

*Cost:* the main PC is a single point of failure, so backups outside it matter. No access from home for now.
*Revisit when:* a second shop, or remote access, becomes a real need. PostgreSQL on a hosted server would then be the likely move.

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
