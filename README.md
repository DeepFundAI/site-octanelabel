# OctaneLabel Local v1.0.1

> **Release Status**: Free local offline preview (`salesEnabled: false`, `checkoutEnabled: false`, `proUnlocked: false`). Zero server uploads, zero cookies, zero external CDNs (`CSP connect-src 'none'`).

100% browser-local, zero-upload **US FTC 16 CFR Part 306 / Part 309** and **US EPA 40 CFR §1090.1510** fuel dispenser rating label prepress studio for fuel distributors, ethanol/biodiesel blenders, CNG/hydrogen fleet operators, and commercial sign shops.

## Key Capabilities
- **All 8 Statutory Fuel Modalities**:
  - `gasoline` (`16 CFR §306.12(a)(1)` & `§306.10(c)`): `3" x 2.5"`, Process Yellow (`CMYK 0/0/100/0`), 96 pt octane rating enforcing whole or `.5` half-integer values (`60` to `120`).
  - `ethanol_flex` (`16 CFR §306.12(a)(4)`): `3" x 2.5"`, Orange PMS 1495 (`CMYK 0/52/100/0`), `10 < pct <= 83` with exact, nearest-10%, or `51%-83%` headers and mandatory `USE ONLY IN FLEX-FUEL VEHICLES` (underlined `ONLY`) warning; flags `§306.10(a)` EPA E15 exemption for `10 < pct <= 15`.
  - `epa_e15` (`40 CFR §1090.1510`): `3.625" x 3.125"`, Orange PMS 1495 & Process Black, diagonal top-left `ATTENTION` corner ribbon, `E15 / Up to 15% ethanol`, and verbatim 2001+ passenger vehicle & federal-prohibition copy.
  - `biodiesel` (`16 CFR §306.12(a)(5)(7)(9), (c)(3)`): `3" x 2.5"`, **Blue PMS 277** (`CMYK 28/7/0/0`), hard-blocks `<=5%` (exempt B5 blends), supports B6–B20, B21–B99, and B100 headers & text.
  - `biomass_diesel` (`16 CFR §306.12(a)(6)(8)(10), (c)(2)`): `3" x 2.5"`, **Orange PMS 1495** (strictly separated from Biodiesel Blue), hard-blocks `<=5%`, supports 6–20%, 21–99%, and 100% tiers.
  - `alt_liquid_1` & `alt_liquid_2` (`16 CFR §306.12(a)(2)-(3)`): `3" x 2.5"`, Orange PMS 1495, ALL CAPS single- or two-component alternative liquid fuels (e.g. M-85 Methanol, LNG, LPG) enforcing `comp1_pct + comp2_pct <= 100`.
  - `non_liquid` (`16 CFR §309.17`): `3" x 2.5"`, Orange PMS 1495, ALL CAPS single- or dual-component non-liquid vehicle fuels (CNG, Hydrogen) explicitly cited under Part 309.
- **Native Prepress Outputs (`§306.12(d)` / `§309.17(d)` Clean Artwork)**:
  - **DeviceCMYK Vector PDF**: 1:1 single label (optional `0.125"` bleed, corner crop marks, and ISO `/TrimBox`/`/BleedBox`) plus US Letter `8.5" x 11"` press Multi-Up sheets (`8-Up` for `3" x 2.5"` using `1/16"` safe press bleed, `6-Up` for `3.625" x 3.125"` using `0.125"` bleed, zero overlapping crop marks), zero RGB, `100% Tz`, and zero extra branding/copyright marks inside the trim box.
  - **Cutline Vector SVG**: Separated `#bleed-layer`, `#artwork-layer`, and `#cutline-layer` groups.
  - **CAD DXF (ASCII R12)**: Exact inch coordinates on `CUTLINE` and optional `BLEED` layers for vinyl plotters and die-cutters.
  - **Sign-Shop Batch CSV (`/batch-csv/`)**: Strict 13-column RFC-4180 parser (up to 100 rows, `copies` 1–24) grouping mixed fuel types by trim size into multi-page Multi-Up CMYK press sheets plus per-row PDF/SVG/DXF downloads.

## Local Preview & Offline Usage
Serve this directory from any local static HTTP server (no build step or external packages required):

```bash
npx serve .
# or
python -m http.server 8080
```

Open `http://localhost:8080/` in any desktop or mobile browser. Routes:
- `/` — Interactive 8-Mode Fuel Rating Label Workbench
- `/batch-csv/` — Sign-Shop 13-Column RFC-4180 Batch CSV Prepress Builder
- `/ftc-306-guide/` — Primary-Source `16 CFR Part 306`, `16 CFR §309.17`, `40 CFR §1090.1510` & `§1.98(d)` Reference Guide

## Regulatory Scope & Disclaimer
OctaneLabel Local is an independent offline prepress and validation utility implementing public-domain **US FTC 16 CFR Part 306 / Part 309** and **US EPA 40 CFR §1090.1510** label geometry and color rules. It is **not** affiliated with, endorsed by, or approved by the FTC, EPA, or any state weights-and-measures agency, and does **not** constitute legal advice. Operators remain responsible for ASTM D2699/D2700 octane laboratory testing, fuel-blend certification, and selecting outdoor weather-resistant, fuel-resistant vinyl/ink media compliant with `16 CFR §306.12(e)` / `§309.17(e)`.

## Copyright & Intellectual Property Notice
© 2026 DeepFundAI · Original Work. All Rights Reserved. Unauthorized mirroring, scraping, or redistribution is prohibited.
