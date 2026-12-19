# NOVA — Design System (Admin Panel)

## Status

This backend's admin panel (`src/views/*.ejs`, `src/public/css/*.css`) was originally scaffolded from a dark
"Burak" food-delivery tutorial template and never re-skinned when the product became NOVA, a men's/women's/kids
clothing store. Its sibling customer storefront (`/Users/javlon/Desktop/NOVA`, React) already has a complete,
coherent visual identity. This is not a from-scratch brand invention — it is that established world, inherited
and applied to the admin surface (Operate mode: the visitor is a store admin completing tasks, not being sold to).

## Inherited tokens (source of truth: NOVA storefront `src/css/app.css`)

```css
--blue-700: #1d4ed8;  --blue-600: #2f6fed;  --blue-500: #4c86ff;  --blue-400: #82b4ff;
--blue-300: #adcbff;  --blue-100: #e7efff;  --blue-50:  #f3f7fb;
--cyan-600: #0ea5b7;  --cyan-500: #12bfd1;  --cyan-100: #e1f8fa;
--mint-600: #0e9e6b;  --mint-500: #1fbe83;  --mint-100: #e3faf0;
--orange-600:#e8630f; --orange-500:#ff7a30; --orange-100:#ffeddf;
--pink-600: #e23c7e;  --pink-500: #ff4d8d;  --pink-100: #ffe6ef;
--yellow-500:#ffc93b; --lilac-500:#8b6fea;  --red-500:  #f0334d;
--ink: #131a2c;  --muted: #6b7280;  --paper: #ffffff;  --paper-2: #f8f9fc;  --line: #e7eaf3;
--r-xl: 26px; --r-lg: 20px; --r-md: 15px; --r-sm: 10px;
```

Body ground: `#f5f7fb`. Type: **Poppins** (loaded via Google Fonts in `includes/header.ejs` — the storefront
declares it but never loads it; the admin panel loads it correctly). System sans fallback everywhere Poppins
is absent.

## Component language (Operate surfaces: dashboard, catalog, users)

- **Nav:** sticky glass bar — `rgba(255,255,255,.92)` + `backdrop-filter: blur(10px)`, bottom border `--line`.
  Active link = solid `--blue-600` pill, `#fff` text. Inactive link = `--muted`, hovers to `--blue-50` bg /
  `--blue-600` text.
- **Buttons:** primary = solid `--blue-600` pill (`border-radius: 999px`), hover `--blue-700`. Hero-weight CTA =
  gradient pill `--orange-500 → --pink-500`. Secondary = white pill, `--line` border, `--pink-600` text.
- **Cards / panels:** `--paper` bg, `--r-lg` radius, `1px solid --line`, soft shadow
  (`0 2px 10px -6px rgba(15,23,42,.08)`), lifts on hover (`translateY(-4px)`, border → `--blue-400`).
- **Stat strip:** full-width band, `linear-gradient(115deg, --blue-600, --cyan-500)`, white bold Poppins numbers.
- **Promo tiles:** `--r-lg`, saturated gradient fill (mint / cyan / pink families), white text, circular white
  "go" affordance bottom-right.
- **Tables:** `--paper` rows, `--line` dividers, `--ink` text, status pills colored by enum value (PROCESS =
  mint, PAUSE = yellow, DELETE/BLOCK = red).
- **Forms:** inputs = `--paper-2` fill, `1px solid --line`, `--r-sm` radius, focus ring `--blue-400`.
- **Eyebrow / kicker labels** (`.eyebrow-lbl`, `.auth-eyebrow`): the one recurring small-label pattern in the
  system — uppercase, 12–13px, `700` weight, `+0.06em` tracking, `--blue-600` (or `--blue-400` on dark surfaces).
  Used once per section head, never stacked as decoration.
- **Grouped list rows** (e.g. Catalog's size/color breakdown, Orders' sold/returned rows, Members' contact
  messages): separate rows with a single `1px solid --line` bottom hairline, not zebra-striped backgrounds and
  never a colored border-left/right accent. Unread/new state is carried by weight (`700`→`800`) plus a small
  `--blue-600` dot, not by a colored bar or background tint.
- **Display headings** (`.page-title`, `.banner-title`, `.auth-title`): `800` weight, `-0.015em` to `-0.02em`
  tracking (larger sizes pull tighter).
- **Dark mode:** `[data-theme="dark"]` overrides `--ink/--muted/--paper/--paper-2/--line/--nav-bg` and the
  pastel `-50/-100` tints to translucent versions of the same hue; accent (`-500/-600/-700`) tokens are
  unchanged across themes. Toggled via a nav button, persisted in `localStorage`.

## Component language (Auth surfaces: login, signup)

The stage reuses the admin dashboard's own particle-sphere animation (`particle-sphere.js`, mouse-reactive
orbiting sphere) rather than a separate intro sequence — one animation asset, two contexts.

- Split screen ≥900px: 58% animated stage + 42% form panel; stage hides <900px. A gradient "NOVA" wordmark
  brand mark sits top-left, floating over the whole page (not just the stage).
- Page background (not just the stage) is the sphere's own multi-radial nebula gradient — blue bottom-left,
  gold/coral top-right, violet-navy base — so the stage and form panel read as one continuous surface, not two
  mismatched halves. A single inset vignette (`box-shadow` on `.auth-page::after`) unifies the edges.
- Form card: `rgba(18,20,34,.55)` glass, `blur(24px)`, `1px solid rgba(255,255,255,.08)`, `24px` radius, white
  text, inputs on `rgba(255,255,255,.04)`. Submit button = warm gradient pill (`#8b6fea → #ec5fa0 → #ff9a4d`,
  violet→pink→gold) pulled from the sphere's own particle palette, white text — the one deliberate warm accent
  against an otherwise cool/dark product, reserved for the primary CTA only.

## What NOT to reinvent

Do not introduce a second accent palette, a second sans display face, or a second button shape for the admin
panel. Every surface in this product — storefront and admin alike — draws from the one token set above.
