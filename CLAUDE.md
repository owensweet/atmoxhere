# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server with Turbopack
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint
```

## Architecture

**Stack:** Next.js 16 (App Router) + React 19 + Tailwind CSS 4 + Three.js/React Three Fiber + Firebase Firestore + Stripe + Resend

### Page Structure

- `/` — Homepage: a 3D Three.js sphere (`@react-three/fiber`) with collection links orbiting it. The `collections` array in `src/app/page.js` is the source of truth for all available collections.
- `/shop/[collection]` — Grid of product cards fetched from Firestore. `collection = "all"` fetches everything.
- `/shop/[collection]/[slug]` — Product detail with image gallery + Stripe checkout form. The gallery auto-discovers images by sequentially probing `/images/Clothes/{slug}{n}.webp` until a 404.
- `/lore` — Manga reader; uses `MangaButton` components, each of which auto-discovers pages by probing `/images/Manga/{manga_name}_{n}.png`.
- `/api/checkout_sessions` — POST route that creates a Stripe Checkout session and redirects to it.

### Client-Side Shell

`src/app/ClientWrapper.jsx` wraps all page content and renders globally:
- Background sigil images (fixed, pointer-events-none)
- `MouseFollower` cursor effect
- `CountryButton` — lets the user pick their shipping country, stored in `localStorage` as `shipping_country`. This value is read at checkout time and injected into the Stripe session form.
- `HudMenu` (top-left): animated sci-fi menu (home, shop, lore, about, contact, vault), built imperatively with the Web Animations API in `src/lib/components/HudMenu.jsx` + `HudMenu.css`

### Data Layer

`src/lib/firebase/Firestore.js` is a class wrapping Firestore operations. Products have these fields:
- `name`, `slug`, `collection`, `description`
- `priceUSD` (display price), `priceID` (Stripe price ID used for checkout)
- `stock` (≤0 means sold out / "SUPPLY_LOCKED")

### Image Conventions

- Product images: `public/images/Clothes/{slug}{n}.webp` (numbered from 1)
- Collection icons: `public/images/Icons/{collection}.webp`
- Manga pages: `public/images/Manga/{manga_name}_{n}.webp` (numbered from 1)
- Border overlays: `public/images/Borders/`

### Styling

Global theme is in `src/app/globals.css`. Dark green CRT aesthetic (`--background: hsl(154 50% 11%)`). Font is Kode Mono loaded via `next/font/google` in `layout.js`. CRT scanline effects are applied via `.crt` and `.scanlines` CSS classes. Tailwind v4 is used (config via `postcss.config.mjs`, no `tailwind.config.js`). Sci-fi but with a slightly dystopian theme.

**Layering (z-index):** page content stays at z 2 or below. The HudMenu is z 9, under the CRT layers (`.crt::before` z 10, `.crt::after` z 20, `.scanlines2` z 10) so the CRT effect covers the menu too. Anything with a higher inner z-index (e.g. product cards) needs `isolate` on its container, or it pokes through the menu's dark backdrop. Something that must sit above the CRT (the slug page product photo, z-30) gets the `above-crt` class: while the menu is open, `<html>` has `hud-open` and `.above-crt` drops to `z-index: auto` so it gets darkened. Don't use Tailwind utility names (like `ring`) as plain class names.

**Mobile performance:** animated elements become GPU layers sized width x height x DPR^2 x 4 bytes; keep animated boxes tight and switch hidden ones off (`display: none`, see the HudMenu `idle` class). Fast-changing visuals (like the shop `MatrixBackground`) write to the DOM through a ref instead of React state, so the page doesn't rerender.

### Design references

`prototypes/inspo/` holds the visual references for the site's UI (PS2-era game menus: Digital Devil Saga, Persona, FFXIII, Zone of the Enders, Xbox dashboard, plus screenshots of earlier iterations). Keep this folder. Look at it before designing or restyling UI. The top-left menu (`src/lib/components/HudMenu.jsx`) was designed from these.

### Big Task
How to manage orders and items (the co-founder needs to be able to add items and photos). We already have the redundancy of uploading the photos and item info to stripe. but also firebase. im not really sure but I need to program a solution myself and I just want some guidance. 
