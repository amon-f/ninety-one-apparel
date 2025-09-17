# Ninety-One Apparel

A lightweight e‑commerce storefront built with HTML/CSS/JS and Bootstrap. This repo contains a marketing homepage, category pages, a fast off‑canvas checkout, a traditional checkout page, an order confirmation page, and policy pages. It is optimized for SEO, accessibility, and analytics (with consent).

## Features
- Home with hero, featured products, testimonials (tabbed), about, and footer
- Category pages (Official, Semi‑Casual, Casual, Shoes)
- Dynamic category rendering from `data/products.json`
- Mini cart (offcanvas) + fast checkout drawer (offcanvas)
- Traditional `checkout.html` page and `thank-you.html` confirmation page
- Policy pages: Returns, Shipping, Privacy (with Cookies), Terms
- Analytics tracking with consent banner and GA-friendly events hooks
- SEO: Open Graph/Twitter tags, Product JSON‑LD, robots.txt, sitemap.xml
- Accessibility: aria labels, aria-live for cart subtotal, focus return for offcanvas

## Directory Structure
```
/ (project root)
├─ index.html                # Homepage
├─ checkout.html             # Traditional checkout (page)
├─ thank-you.html            # Order confirmation page (reads localStorage)
├─ official.html             # Category: Official Wear
├─ semi-casual.html          # Category: Semi‑Casual
├─ casual.html               # Category: Casual Wear
├─ shoes.html                # Category: Shoes
├─ returns.html              # Policy: Returns & Exchanges
├─ shipping.html             # Policy: Shipping
├─ privacy.html              # Policy: Privacy (Cookies section)
├─ terms.html                # Policy: Terms & Conditions
├─ robots.txt                # Search engine crawling rules
├─ sitemap.xml               # Sitemap (update domain before launch)
├─ css/
│  └─ style.css
├─ js/
│  ├─ script.js              # Main UI/logic (cart, checkout, analytics, consent)
│  └─ modules/
│     └─ analytics.js        # Placeholder for future modularization
├─ data/
│  └─ products.json          # Category + product seed data
├─ images/
│  ├─ logo.png               # Favicon & brand mark
│  ├─ carousel/              # Hero/section images
│  └─ avatars/               # Testimonial avatars (optional)
├─ .editorconfig
├─ .prettierrc
├─ .eslintrc.json
└─ README.md
```

## Getting Started (Local)
1. Clone or open the folder in your editor.
2. Open `index.html` directly in your browser (double‑click) or serve via a simple HTTP server:
   - Python: `python3 -m http.server 8080`
   - Node: `npx http-server -p 8080`
3. Navigate to:
   - Home: `/index.html`
   - Categories: `/official.html`, `/semi-casual.html`, `/casual.html`, `/shoes.html`
   - Checkout: `/checkout.html` or use the mini‑cart’s Checkout button for the fast drawer
   - Thank you: `/thank-you.html` (redirect occurs after purchase)

Note: Some features (loading `data/products.json`) require HTTP (not file://). Use a local server when testing.

## Editing Products (Data‑Driven Categories)
- Source file: `data/products.json`
- Structure:
  - `categories`: array with `id`, `name`, `description`, `products`
  - `products`: array with `{ id, name, price, image }`
- Category pages (`official.html`, `semi-casual.html`, `casual.html`, `shoes.html`) contain:
  - `<main data-category="<id>">` and a grid container `#categoryGrid`
  - `js/script.js` detects these and renders cards. Existing static cards act as a fallback.

## Cart & Checkout
- Mini cart (offcanvas): triggered from the navbar/cart icon (if present) or interactions
- Fast Checkout (drawer): on Home, the cart’s Checkout button opens `#offcanvasCheckout`
- Traditional Checkout: `/checkout.html`
- On submit (both flows):
  - `purchase` analytics event (respecting consent)
  - Order saved to `localStorage.lastOrder`
  - Cart cleared; redirect to `thank-you.html`
- Thank You (`thank-you.html`) reads `localStorage.lastOrder` and renders a summary

## Analytics & Consent
- Central `trackEvent(name, payload)` in `js/script.js` debounces and respects consent
- Consent banner:
  - Shown until accepted/declined (stored in `localStorage.analyticsConsent`)
  - Links to `privacy.html#cookies`
  - Footer link “Cookie Settings” re‑opens the banner
- Existing events include: `mini_cart_open`, `begin_checkout`, `add_payment_info`, `purchase`, and section‑specific events for testimonials/about/footer.
- Integrate GA/Tag Manager by listening to `window.dataLayer.push({ event: ... })` events.

## SEO
- Open Graph/Twitter tags in `index.html` and `checkout.html`
- Product JSON‑LD in `index.html` Featured section
- `robots.txt` and `sitemap.xml` in the project root
- When you get a domain, replace all `https://example.com/` placeholders with your real domain in:
  - `sitemap.xml` (every `<loc>`)
  - `robots.txt` (Sitemap URL)
  - `index.html` and `checkout.html` (`og:url`)
  - Organization JSON‑LD (in `index.html` near Testimonials)

## Accessibility
- `aria-live="polite"` for mini cart subtotal updates
- Offcanvas focus return to trigger
- Visual hidden labels for ratings and controls where applicable
- Prefer reduced motion styles considered

## Performance
- `rel=preconnect` to key CDNs
- Consider adding Subresource Integrity (SRI) to Bootstrap/Icon CDN links when pinning versions
- Convert heavy images to WebP with JPEG fallback; add `srcset`/`sizes` where applicable

## Recommended Next Steps
- Add SRI and pin CDN versions across all pages
- Modularize JS under `js/modules/` (cart.js, checkout.js, analytics.js, consent.js, ui.js)
- Add `README` deployment instructions (Netlify/Vercel) and CI if needed
- Move inline image styles into CSS
- Add a basic `products.json` -> PDP rendering pattern (individual product pages)

## Deployment
- Static hosting (Netlify/Vercel/GitHub Pages) works out‑of‑the‑box.
- Ensure `sitemap.xml` and `robots.txt` point to the deployed domain.
- If using a custom domain, set DNS and update the placeholders above.

## License
This project is provided as‑is for demonstration. Add your preferred license if distributing.
