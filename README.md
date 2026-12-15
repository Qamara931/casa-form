# CASA FORM — Furniture & Home Objects Store

A polished, responsive e-commerce **demo** built with React and Vite.

## Features
- Arabic and English interface with RTL/LTR support.
- Light/dark theme with saved preference.
- Product search, category filters, sorting and quick-view dialog.
- Persistent cart and wishlist using browser `localStorage`.
- Checkout demo with Yemen-friendly fields, Yemeni rial (YER), cash on delivery, and manual transfer as configurable demo methods.
- Demo orders saved only in the current browser.
- Product catalogue is centralized in `src/data/products.js`.

## Run locally
1. Install Node.js LTS.
2. Extract this project.
3. Open a terminal in the project folder.
4. Run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local URL printed by Vite.

To create a production build:
```bash
npm run build
npm run preview
```

## Important demo limitation
This project does **not** process real payments, send orders to a business, or sync data across devices. Cart, wishlist, and demo orders are stored in the current browser only. The manual-transfer option is illustrative and does not verify receipts. Do not accept real customer payments with this demo.

Before production, connect a backend (for example Supabase) with row-level security, server-side price/stock validation, order management, privacy/return/shipping policies, and a payment provider that explicitly supports the merchant's registered country and settlement account. Never put secret API keys in frontend code.

## Customize for a client
- Products, names, descriptions, prices and image URLs: `src/data/products.js`
- Brand/contact/payment settings: `src/data/storeConfig.js`
- Arabic and English text: `src/i18n.js`
- Visual identity: `src/styles.css`
