# Clothing store (preview)

A minimal black and white knitwear storefront: home, shop, product pages, bag, test checkout, a design studio and a manage page.
It has no build step and no dependencies.

## Run it

Open `index.html` in a browser, or run `npm install && npm run store` from the repo root and visit http://localhost:8080.

## Change things

- **In the browser:** `#manage` edits the store name, text, site colors, products, prices and photos. `#studio` designs new garments.
  These edits are saved in that browser only. "Copy store settings" copies them as JSON.
- **For everyone:** edit `js/catalog.js`, or paste the copied settings over `DEFAULT_STORE`.

## Files

- `js/catalog.js`: store name, colors and products
- `js/garment.js`: draws the garments with WebGL2, with flat shapes as a fallback
- `js/app.js`: pages, bag, studio and manage
- `styles.css`: layout and look

## Not built yet

Real payments, a shared database, accounts, stock, tax, shipping rates and order emails. The manage page has no login,
so put it behind one before launch. Brand and product names are placeholders and need a trademark check.
