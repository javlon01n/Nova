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

## Component language (Auth surfaces: login, signup)

Ported verbatim from the storefront's own `AuthLayout` + `NovaIntro`, because this is the exact asset real
NOVA customers already see at login — the highest-leverage consistency win available.

- Split screen ≥900px: 58% animated stage (`nova-intro`) + 42% form panel; stage hides <900px.
- Stage: dark radial-navy ground (`#050b19` + two navy radial blooms), a canvas-drawn comet/starfield implosion
  that resolves into a gradient-stroked NOVA wordmark (loops every ~9.6s), plus CSS-animated twinkling stars and
  three shooting-star streaks.
- Form card: `rgba(18,20,34,.55)` glass, `blur(24px)`, `1px solid rgba(255,255,255,.08)`, `24px` radius, white
  text, inputs on `rgba(255,255,255,.04)`, submit = light gradient pill (`#eef3ff → #cddcff`) on dark ink text.

## What NOT to reinvent

Do not introduce a second accent palette, a second sans display face, or a second button shape for the admin
panel. Every surface in this product — storefront and admin alike — draws from the one token set above.
