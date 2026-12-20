# Repository Guidelines

## Project Structure

`server.js` serves `public/`, mounts the four Express routers in `routes/` under `/api`, and handles printable invoices directly. Keep HTTP parsing and responses in the routers and business rules in `lib/`. For example, checkout calls `lib/pricing.js`, while printing uses `lib/invoice.js`. See `docs/architecture.svg` for the order flow.

The browser uses `public/index.html`, `public/js/app.js`, and `public/css/style.css`. Shop settings, GST rates, and coupons live in `config.js`. `lib/store.js` reads and rewrites `data/db.json`.

## Local Development

- `npm install` installs Express and body-parser.
- `npm start` runs `node server.js`. Open `http://localhost:3000` or set `PORT` to change the port.
- Run the suite with `node --test`. `npm test` is still a placeholder that exits with status 1.

There is no build step, lint script, or configured formatter. Restart the server after changing server-side JavaScript or configuration.

## Coding Style

Follow the existing JavaScript style with two-space indentation, single quotes, semicolons, and camelCase names such as `getSellableStock`. Use lowercase module filenames and CommonJS `require` and `exports` on the server. Reuse pricing, tax, and inventory helpers when adding endpoints.

## Testing and Data Safety

The suite lives in `test/` and includes `invoice.test.js`, `orders-ledger.test.js`, and `inventory.test.js`. Tests use in-memory data and never read or write `data/db.json`. No coverage threshold is established. Use a disposable project copy for manual checks because sales, cancellations, and settlements rewrite the database. Record inputs and expected versus observed results.

- Compare preview, saved order, and invoice totals for mixed GST slabs and a capped coupon.
- Filter orders across a month boundary and verify that a settlement reduces the balance by the amount entered.
- Check the last sellable unit and compare physical and reserved stock before sale and after cancellation.

## Commits and Pull Requests

Recent commits use short lowercase summaries without prefixes, such as `invoice page for accountant`. Keep each commit focused. In the pull request, explain the behavior change, link any relevant ticket, and include verification steps. Attach screenshots for UI or invoice changes. Exclude incidental database changes and redact customer details and export keys.