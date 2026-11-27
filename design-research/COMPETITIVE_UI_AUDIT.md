# Competitive UI & Reference Audit (9 Public Benchmarks)

**Evidence Base:** [EXTRACTED_DESIGN_TOKENS.json](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/EXTRACTED_DESIGN_TOKENS.json) · [SOURCE_REGISTRY.md](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/SOURCE_REGISTRY.md)  
**Epistemic Rule:** Metrics marked `[MEASURED]` come directly from Playwright DOM/CSS inspection at `1440x900` and `390x844`. Qualitative layout, embedded screenshot, and visual-feel notes are marked `[VISUAL ESTIMATE]`.

---

## 1. Cross-Reference Measured Matrix

| Reference | Loaded Fonts `[MEASURED]` | Body / H1 `[MEASURED]` | Surface & Blur `[MEASURED]` | Layout Shell `[MEASURED]` | Mobile `390x844` `[MEASURED]` |
|---|---|---|---|---|---|
| **Linear Refresh** | `Inter Variable` | `16px/24px` (`#F7F8F8`), H1 `48px/48px` `590` `-1.056px` | `#08090A` canvas, `backdrop-filter: blur(20px)` on `<header>` only (`1` element) | `73px` header, `7` top nav links, zero shadows | `scrollW=390`, `65px` header, 0 overflow |
| **Vercel Geist Typography** | `GeistSans`, `Geist Mono` | `16px/24px` (`#171717`), H1 `40px/48px` `600` `-2.4px` | `#FAFAFA` rail + `#FFFFFF` content, `1px solid #EBEBEB`, `0` blurs | `65px` header, `260px` sidebar, `4` tables (`56–93px` rows) | `scrollW=375`, `65px` header, 0 overflow |
| **Vercel Web Guidelines** | `GeistSans`, `Geist Mono` | `16px/24px` (`#EDEDED`), H1 `32px/40px` `600` `-1.28px` | `#0A0A0A` monochrome sheet, `1px solid rgba(255,255,255,0.14)` `r=6px` | Centered `705px` prose column, no sidebar | `scrollW=375`, 0 overflow |
| **Vercel Font Specimen** | `GeistSans`, `Geist Mono`, `GeistSerif`, `GeistPixel*` | `16px/24px` (`#171717`), table `14px/20px` | `#FAFAFA` / `#FFFFFF`, `1px` `rgba(0,0,0,0.08)` `r=6px`, pill switcher | `120px` top zone, `1` table (`43px` rows) | `scrollW=375`, `64px` header, 0 overflow |
| **Grafana Play** | `Inter` | `14px/22px` (`#C9CED4`), H1 `38.5px` `800` `+0.48px` | `#040608` / `#111419` / `#212429`, `r=12px`, `0` blurs | `48px` header, `320px` left offset, `16` nav links | `scrollW=390` (`0` page overflow, but `[VISUAL ESTIMATE]` hero text clips right edge!) |
| **Esri Vessel Traffic** | `Avenir Next` | `16px/24px` (`#4C4C4C`), buttons `13.12px` `600` `+0.656px` | `#1B528B` ocean canvas, `#2B2B2B` controls, `#0BF25B` active dot | Full-bleed viewport map (`0` header, `0` sidebar) | `scrollW=434 > 390` (**overflows horizontally** + cookie modal covers controls) |
| **Stripe Dashboard Charts** | System sans (`Segoe UI` on Win) | `14px` (`#3C4257`), H1 `24px/32px` `400` (`#1A2C44`) | `#FFFFFF` + `#F7FAFC` topic rail, `0px 0px 0px 1px` border-shadows | `36px` top bar, `616px` main column | `scrollW=390`, `80px` header, 0 overflow |
| **Apple HIG Materials** | `SF Pro Text`, `SF Pro Display`, `SF Mono` | `17px/25px` (`#1D1D1F`), H1 `48px/52px` `700` `-0.144px` | `#FFFFFF` + `#F5F5F7`, `1px solid #D2D2D7`, `0` blurs on doc page | Two-tier top bar, searchable tree + anchor rail, `2` tables (`41px` rows) | `scrollW=390`, `84` links, 0 overflow |
| **IBM Carbon Data Table** | `IBM Plex Sans`, `IBM Plex Serif`, `IBM Plex Mono` | `16px/16px` (`#161616`), H1 `53.6px` `300`, th/nav `14px` `600` | `#F4F4F4` nav + `#FFFFFF` spec cards, `#0F62FE` focus/brand accent | `48px` header, `256px` sidebar, `5` tables (`51px` rows) | `scrollW=390`, `48px` header, 0 overflow |

---

## 2. Deep Architectural & Interaction Findings by Category

### A. Typography & Numeric Hierarchy
- **Linear & Vercel (`[MEASURED]` + `[VISUAL ESTIMATE]`):** Use tight negative heading letter-spacing (`-1.056px` at `48px` on Linear; `-1.28px` at `32px` on Vercel Guidelines; `-2.4px` at `40px` on Vercel Typography) to give headings architectural compactness without increasing font weight unnecessarily (Linear uses variable weight `590`).
- **Vercel Geist (`[VISUAL ESTIMATE]` from `vercel-geist-typography/desktop-1440-full.png`):** Explicitly separates **Label** styles (`text-label-14`, `text-label-13` with `Tabular (123)` variant, `text-label-12`) from **Copy** styles (`text-copy-14`, `text-copy-13`) with looser line-height (`20–24px`). This directly matches Capacity Planner's split between compact KPI/table labels and explanatory scientific caveats.
- **IBM Carbon (`[MEASURED]`):** Pairs `IBM Plex Sans` (`14px` `600` headers/tabs) with `IBM Plex Mono` (`12.25px`) for code tokens. Using `IBM Plex Serif` for editorial doc headings works for documentation (`53.6px` H1), but in an operational engineering dashboard (`Operations`), keeping a single sans-serif family (`IBM Plex Sans`) + `IBM Plex Mono` for hashes/keys prevents visual fragmentation.

### B. Colors, Surfaces & Material Restraint
- **Linear (`[MEASURED]`):** Uses `backdrop-filter: blur(20px)` on **exactly 1 element** (`<header>`), zero box shadows on content, and subtle hairlines (`rgba(255,255,255,0.05–0.08)`).
- **Apple HIG Materials (`[VISUAL ESTIMATE]` + `[MEASURED]`):** Explicitly defines materials as a **foreground-to-background separation mechanism** for navigation, toolbars, and floating controls, while keeping dense reading content, tables, and specification grids opaque on `#FFFFFF` / `#F5F5F7`.
- **Stripe (`[VISUAL ESTIMATE]` from `stripe-dashboard-charts/desktop-1440-full.png`):** Uses ultra-crisp white cards (`#FFFFFF`) framed by subtle `1px` structural shadow-rings (`rgba(60,66,87,0.16) 0 0 0 1px`) over a soft cool neutral wash (`#F7FAFC`). Never blurs chart plot regions or numeric tables.
- **Reject Dark-First Defaults (`[MEASURED]`):** Linear (`#08090A`), Grafana (`#040608`), and Esri (`#1B528B`) default to dark canvases suited for long-session night-ops or luminous map vectors, which directly conflicts with Capacity Planner's `North Sea Daylight` operational mandate (`ideas-core.md`). We adopt their **structural discipline** (hairlines, compact telemetry grids, single-layer header glass) in high-contrast daylight.

### C. Navigation, Layout & Responsive Behavior
- **Vercel & Carbon (`[MEASURED]`):** Compact top bars (`48px` Carbon, `65px` Vercel) paired with `256–260px` left navigation rails separated by a clean `1px` border or subtle background tint (`#F4F4F4` / `#FAFAFA`), with active-item inset indicators (`Carbon`).
- **Observed Responsive Failures to Avoid (`[MEASURED]` + `[VISUAL ESTIMATE]`):**
  - `grafana-play` (`mobile-390x844.png`): The hero banner headline (`Welcome to Grafana Play`) overflows/clips inside its card at `390px` width despite `scrollWidth == 390`.
  - `esri-vessel-traffic` (`mobile-390x844.png`): `scrollWidth = 434` (`44px` horizontal overflow) and the floating filter list collides with the cookie dialog at `390px`.
  - **Lesson for Capacity Planner:** Never let full-bleed floating overlays or wide select/button groups share an unconstrained flex row at `390px` (verified and fixed in all 3 Capacity Planner variants).

### D. Forms, Tables & Chart Patterns
- **Carbon Data Table (`[MEASURED]` + `[VISUAL ESTIMATE]`):** `14px` `600` column headers, generous `16px` horizontal cell padding, clear horizontal row rules, underlined tab navigation (`Guidelines | Specifications | Code | Accessibility`), and strict `48px` default / `32px` compact row heights.
- **Stripe Dashboard Charts (`[VISUAL ESTIMATE]`):** Embedded official dashboard screenshots show:
  - Top-left metric label (`Gross volume`) -> bold primary figure (`$1,260.00`) -> muted baseline comparison (`Yesterday $0.00`) directly above the plot.
  - Sparse horizontal gridlines and right-aligned muted Y-axis ticks (`$1.5K`, `$1K`, `$500`, `0`), keeping ink density focused on data points rather than axis chrome.
- **Grafana Play (`[VISUAL ESTIMATE]`):** Compact telemetry tables with inline proportional bars (`Merged PRs`) and clear breadcrumb navigation (`Dashboards > Examples > Grafana Play Home`).
- **Hover & Keyboard Focus (`[MEASURED]`):**
  - **Vercel Font / Guidelines:** Uses a double-ring `box-shadow` (`0 0 0 2px #FFF, 0 0 0 4px #0072F5`) on `:focus-visible` so focus rings stay crisp on both light and filled surfaces.
  - **Grafana:** Uses high-visibility `#C46D2D` outer ring (`box-shadow: 0 0 0 2px #040608, 0 0 0 3px #C46D2D`).
  - **Apple & Carbon:** Crisp `2px solid` blue focus ring (`#0071E3` / `#0F62FE`).

---

## 3. Adopt / Adapt / Reject Decision Matrix

| Source | Adopt | Adapt for North Sea Daylight | Reject |
|---|---|---|---|
| **Linear Refresh** | Hairline borders, restrained accent usage, single-element blurred sticky header, `-0.02em` heading tracking | Variable intermediate weight hierarchy (`500`/`600`) on light `#FAFAFA` / `#FFFFFF` surfaces | Dark `#08090A` canvas, marketing scroll storytelling, ultra-low-contrast dark text |
| **Vercel (Geist + Guidelines)** | Label vs Copy typographic split, `:focus-visible` double ring, `>=44px` mobile hit targets, zero horizontal overflow | Hairline-bordered `204–214px` rail and flat toolbar rhythm | Decorative Geist Pixel aesthetic, dark monochrome `#0A0A0A` theme |
| **Apple HIG Materials** | Functional translucency limited strictly to top bar and floating utility toolbar (`<=2` blurred surfaces) with `@supports` & reduced-transparency fallbacks | Crisp `14px` opaque white data panels sitting over cool mist `#F2F5F9` canvas | Multi-layer glass cards, translucent text tables, blurred chart plots |
| **Stripe Dashboard Charts** | Unified Outlook hero pairing headline + comparison baseline + prominent tabular metrics, subtle `1px` border-shadows, clean inline chart labels | Sparse gridlines + direct point value labels (`0.95 h`, `8.50 h`, `24.00 h (capped)`) | Automated financial-growth delta framing (`+$X`), purple brand palette |
| **Grafana Play** | `48px` compact operational header, structured panel headers, clear 0–4 h alert threshold zone tint | Compact `68px` rail + 8/4 asymmetric split for desktop telemetry density | Dark mode default, blue-to-orange hero gradient (`R-01`), `390px` clipped hero banner |
| **Esri Living Atlas** | Dedicated Scenario & Envelope Inspector framing environmental constraints (`wind/wave` vs limits) alongside timeline | Right-hand inspector card paired with analytical timeline rather than full-bleed map | Floating dark overlays over canvas, `390px` horizontal overflow (`434px`) |
| **IBM Carbon Data Table** | `IBM Plex Sans` + `IBM Plex Mono` pairing, `40–48px` tabular rows, explicit expandable row details, underlined/inset active nav state | Compact `9px–11px` cell padding with `tabular-nums` signed delta columns | `IBM Plex Serif` headings, heavy `#0F62FE` blue blocks, importing Carbon CSS runtime |

---

## 4. Supporting Critique Lenses (Taste, UI/UX Pro Max, Impeccable, ANTISLOP)

- **Taste:** Rejects trend-stacking (no glowing cards, no purple-blue gradients, no fake live telemetry widgets). Restraint in accent hue (`#086E80` North Sea teal for brand/physics, `#94600B` amber-ochre for discharge, `#A12A35` crimson reserved strictly for `HOLD` and `4 h alert`) keeps status signals instantly scannable.
- **UI/UX Pro Max:** Verifies strict reading order (`Risk status -> Key times -> Event timeline -> Guarded pick -> 4-option table`), persistent `Synthetic sandbox` + `Actual decision: HOLD` visibility in the sticky header across scroll, and zero dead controls.
- **Impeccable:** Ensures visual polish serves domain precision: direct point labels on the 4-lane ECharts timeline reduce eye travel, while residual bands remain toggleable and explicitly explained (`90th-percentile synthetic validation residual range; not a confidence interval`).
- **ANTISLOP (R-01 to R-40):** Zero em dashes (`—`) in UI copy (R-02), zero invented numbers (R-17/R-38), glass dose-capped at `<=2` elements in Variant B and `0` in A/C (R-10), `44px` mobile touch actions (R-03), visible `:focus-visible` outlines (R-32), and accessible `Data table` fallbacks for charts (R-39).
