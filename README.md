# CASA FORM — Furniture & Home Objects Store

A responsive React + Vite storefront template for a furniture and home-objects business. It includes Arabic/English RTL/LTR support, a demo product catalogue, cart, wishlist, customer checkout form, and WhatsApp order handoff.

## Current demo scope

- Responsive storefront with product browsing, search, category filters, sorting, and quick view.
- Arabic and English interface with RTL/LTR layout.
- Light and dark themes.
- Cart and wishlist saved in the visitor's browser.
- Checkout collects the customer's name, phone, governorate/city, delivery address, and notes.
- Orders are prepared as WhatsApp messages for the customer to review and send.
- Cash on delivery is the current payment method.
- Sample product imagery and catalogue content are included for preview; the store owner can replace them with their own catalogue.
- The WhatsApp number and delivery pricing are intentionally left unconfigured. The buyer/store owner supplies these details before launching the shop.

## Store-owner handover setup

All basic store-specific settings are kept in one file: `src/data/storeConfig.js`.

Before going live, the store owner should:

1. Add the business WhatsApp number in international format, digits only. Example format for Yemen: `9677XXXXXXXX` (replace Xs with the actual number; do not include `+`, spaces, or dashes).
2. Set `deliveryFee` to the delivery charge chosen by the business. Example: `deliveryFee: 2000`.
3. Optionally set `freeDeliveryFrom` to an order subtotal threshold for free delivery. Example: `freeDeliveryFrom: 50000`. Keep it `null` to disable free delivery.
4. Replace the sample product names, descriptions, prices, and images in `src/data/products.js` with the store owner's actual catalogue.
5. Test an order using the owner's WhatsApp number and confirm the delivery calculation.

### Delivery pricing behavior

- When `deliveryFee` is a number, the configured delivery charge is displayed and included in the total.
- When `freeDeliveryFrom` is a number greater than zero, orders at or above that subtotal receive free delivery.
- When `deliveryFee` is `null`, the site clearly tells customers that delivery will be confirmed by the store. The displayed subtotal does not pretend to include an unknown delivery charge.

### WhatsApp behavior

- When a valid owner number is configured, the checkout prepares a WhatsApp order message with products, quantities, prices, delivery information, customer details, and cash-on-delivery method.
- The customer must tap **Send** in WhatsApp. Merely opening the prepared message does not submit an order.
- If the number is still empty, the demo explains that the store owner must connect WhatsApp before launch.
- Orders are not saved to a merchant dashboard or central database in this version. WhatsApp is the initial order channel; online payment and a backend can be added later.

## Run locally

1. Install Node.js LTS.
2. Extract this project and open a terminal in the project folder.
3. Run:
   ```bash
   npm install
   npm run dev
   ```
4. Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

The build output is in `dist/`.

## Deploy free with Cloudflare Pages

1. Push this project to a GitHub repository.
2. Sign in to Cloudflare and open **Workers & Pages**.
3. Choose **Create application** → **Pages** → **Import an existing Git repository**.
4. Select the CASA FORM repository.
5. Use these settings:
   - Framework preset: `Vite` (or `None`)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/` (the repository root)
6. Click **Save and Deploy**.

After deployment, Cloudflare will provide a `*.pages.dev` address. Future pushes to the production branch will trigger a new deployment.

## Future upgrade path

When the business is ready for online payments, add a backend/database and a payment provider that officially supports the merchant's country and business details. Keep private API keys on the server side; never put them in frontend code.
