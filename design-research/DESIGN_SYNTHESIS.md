# Design Synthesis & Three-Variant Evaluation

**Comparison Boards:** [1440x900 Side-by-Side](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/comparison-1440x900.png) · [390x844 Side-by-Side](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/comparison-390x844.png)  
**Interactive Prototypes:** [Launcher](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/index.html) · [Variant A: Precision](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/variant-a-precision/index.html) · [Variant B: Daylight Glass](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/variant-b-daylight-glass/index.html) · [Variant C: Spatial Intelligence](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/variant-c-spatial-intelligence/index.html)  
**Telemetry & Audit Log:** [prototype_metrics.json](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/prototype_metrics.json)

---

## 1. Variant Overview & Measured Geometry (`[MEASURED]`)

All three isolated variants render identical frozen Phase 6 outputs (`in_support_f15` default, `ood_f1c` switchable), identical 20-key validation, identical stale-state warnings, and identical `Actual decision: HOLD` invariants.

| Metric (`[MEASURED]`) | Variant A: Precision | Variant B: Daylight Glass | Variant C: Spatial Intelligence |
|---|---|---|---|
| **Reference Lineage** | Linear + Vercel | Apple HIG Materials + Stripe | Esri Living Atlas + Grafana Play |
| **Typeface Pair** | `Geist Sans` + `IBM Plex Mono` | `Inter Variable` + `IBM Plex Mono` | `IBM Plex Sans` + `IBM Plex Mono` |
| **Dials (Energy / Rhythm / Motion)** | `1 / 2 / 1` (Calm, hairline-flat) | `2 / 3 / 2` (Airy, elevated) | `2 / 3 / 1` (Structured 8/4 telemetry) |
| **Blurred Surfaces (R-10)** | `0` (100% opaque hairlines) | `2` (Header + floating toolbar only) | `0` (Structured opaque panels) |
| **`1440x900` `scrollHeight` / Chart `top–bottom`** | `1338 px` / `530–754 px` | `1504 px` / `586–812 px` | **`1252 px` / `451–675 px`** |
| **`1440x900` Guarded Callout Visible Above Fold?** | **Yes** (`828–848 px` inside `900 px`) | No (`915–937 px`, just below fold) | **Yes** (`764–784 px` + table header starts `902 px`) |
| **`1280x800` Chart `top–bottom`** | `530–754 px` (full 4 lanes fit `800 px`) | `598–824 px` (bottom axis at `824 px`) | **`451–675 px`** + guarded callout `764–784 px` |
| **`768x1024` KPI / Chart `top`** | `434 px` / `785 px` (both in fold) | `496 px` / `881 px` | `468 px` (KPIs + Envelope above) / `1117 px` |
| **`390x844` KPI `top` / Overflow** | `618 px` / **None (`390/390`)** | `702 px` / **None (`390/390`)** | `630 px` / **None (`390/390`)** |
| **`axe-core` WCAG 2.1 AA (4 states)** | **`0` critical/serious** (`0` total) | **`0` critical/serious** (`0` total) | **`0` critical/serious** (`0` total) |
| **9 Interactive Flows (`edit`, `stale`, `OOD`, `Escape`, etc.)** | **9 / 9 PASS** | **9 / 9 PASS** | **9 / 9 PASS** |

### Variant Screenshots (`1440x900`, `1280x800`, `768x1024`, `390x844`, `OOD`)
- **Variant A (Precision):** [1440](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-a-precision/1440x900-viewport.png) · [1280](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-a-precision/1280x800-viewport.png) · [768](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-a-precision/768x1024-viewport.png) · [390](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-a-precision/390x844-viewport.png) · [OOD](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-a-precision/1440x900-ood.png)
- **Variant B (Daylight Glass):** [1440](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-b-daylight-glass/1440x900-viewport.png) · [1280](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-b-daylight-glass/1280x800-viewport.png) · [768](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-b-daylight-glass/768x1024-viewport.png) · [390](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-b-daylight-glass/390x844-viewport.png) · [OOD](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-b-daylight-glass/1440x900-ood.png)
- **Variant C (Spatial Intelligence):** [1440](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-c-spatial-intelligence/1440x900-viewport.png) · [1280](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-c-spatial-intelligence/1280x800-viewport.png) · [768](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-c-spatial-intelligence/768x1024-viewport.png) · [390](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-c-spatial-intelligence/390x844-viewport.png) · [OOD](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/prototypes/screenshots/variant-c-spatial-intelligence/1440x900-ood.png)

---

## 2. Seven-Criteria Evaluation

### 1. Readability
- **Winner: Variant C (`IBM Plex Sans`) / Variant B (`Inter Variable`)**
- Variant C benefits directly from `IBM Plex Sans` homoglyph disambiguation (`I` vs `l` vs `1`, `O` vs `0`) and zero table-label wrapping (`168 px` compact table vs `205 px` in the typography benchmark). Variant B's generous `29 px` KPI numerals and `14px/1.55` prose read effortlessly in daylight, whereas Variant A's `Geist Sans` has tighter heading feel (`-0.025em`) but slightly less `l / I` separation in `11.5–12.5 px` captions.

### 2. Visual Hierarchy
- **Winner: Variant A (`Precision`) & Variant C (`Spatial Intelligence`)**
- **Variant A** eliminates nested card-in-card clutter by merging the risk summary and 4-column metric bar into a single hairline-divided deck, allowing Risk -> KPIs -> 4-Lane Timeline -> Locked Policy Callout (`828 px`) to all fit cleanly inside `1440x900` (`[MEASURED]`).
- **Variant C** creates the clearest task split on desktop: the Event Timeline sits highest of all three (`451 px` top, `[MEASURED]`) alongside the `Key timing & policy telemetry` and `Active scenario envelope` inspector, making the `0–4 h` threshold zone (`rgba(161,42,53,0.045)`) immediately legible.
- **Variant B** has the calmest card rhythm, but extra vertical padding pushes the `Locked policy selection` callout just below `900 px` (`915 px`) and clips the timeline X-axis bottom tick at `1280x800` (`824 px`).

### 3. Usability
- **Winner: Variant C (`Spatial Intelligence`)**
- On `1440x900` and `1280x800`, Variant C surfaces the active scenario's controlling metocean and flow constraints (`8.44 / 12 m/s`, `1.57 / 3 m Hs`, `4.78 m3/h`, `7.00 h (+1.5 h setup)`, and OOD violation keys) **without opening the 20-key drawer**, while keeping `Edit 20 keys` one click away. In Variants A and B, users must open the drawer to inspect wind, wave, or ETA values.

### 4. Information Density
- **Winner: Variant C (`1252 px` total height) followed by Variant A (`1338 px`)**
- Variant C achieves the lowest total desktop scroll height (`1252 px` vs `1338 px` A and `1504 px` B) without crowding (`1px` structured `#F5F8FB` panel headers separate telemetry, envelope, and table clearly). Variant B trades density for editorial breathing room (`1504 px`), which fits executive summaries well but leaves fewer analytical elements above the fold on `1280x800` laptops.

### 5. Accessibility
- **Tie (All 3 Pass with `0` Severe Axe Violations)**
- Every variant scored `0` critical/serious (and `0` total) `axe-core` WCAG 2.1 AA violations across `1440x900`, `390x844`, open `Edit scenario` drawer, and open `Import JSON` modal. All three implement `2px` `:focus-visible` outlines, `Escape`-dismissible dialogs with focus return, `cursor: pointer` rules, `prefers-reduced-motion`, and accessible `Data table` fallbacks for the ECharts timeline.

### 6. Responsive Behavior
- **Winner: Variant A (`Precision`)**
- Visual inspection of the first mobile capture caught `<select>` flex-crushing at `390x844` in Variants A & B, which was fixed cleanly. On `768x1024` and `390x844`, Variant A puts Risk Summary, all 4 KPIs (`434 px` / `618 px`), AND the full 4-lane timeline (`785 px` at `768px`) in immediate reach with `0 px` horizontal overflow. Variant C's `<1140px` inspector-first ordering brings KPIs up (`468 px` at `768px`, `630 px` at `390px`), though the `Active scenario envelope` panel sits between the KPIs and Timeline on `390px`, pushing the chart down to `1384 px`.

### 7. Product Identity (The ANTISLOP Swap Test)
- **Winner: Variant C (`Spatial Intelligence`), with Variant A (`Precision`) close second**
- If you swap out the logo in **Variant B**, it risks reading like a clean general SaaS analytics dashboard (Stripe-adjacent). **Variant C** unmistakably feels like a **North Sea offshore operations & engineering workstation** (`#ECF1F5` drafting canvas, `IBM Plex Sans`, compact `68px` rail, `0–4 h` alert window band, live metocean envelope inspector alongside the discrete simulator timeline) while preserving `North Sea Daylight` clarity and zero dark-mode clichés.

---

## 3. ANTISLOP R-31 Decision Reasons (One-Line Purpose Checks)

- **Why North Sea Daylight (`#ECF1F5` / `#FAFAFA` / `#F2F5F9`)?** High-ambient offshore rig planning offices and daytime research reviews require paper-grade readability; dark mode is reserved only where luminous vector telemetry demands it.
- **Why `#086E80` teal + `#94600B` amber + `#A12A35` crimson?** Separates physics/brand (`teal`), weather-gated vessel discharge (`amber`), and `HOLD` / `4 h alert` (`crimson`) with >=4.5:1 text contrast and non-color shape cues (circle vs diamond).
- **Why dose-capped glass only in Variant B (0 in A & C)?** Per R-10 and Apple HIG Materials, translucency belongs solely to floating navigation/toolbar chrome (`<=2` elements), never behind data tables, numbers, or ECharts canvases.
- **Why 4-lane horizontal timeline + 4-option table instead of a KPI card mosaic?** Offshore planners compare time-to-full vs first-discharge across four matched interventions against `4 h` and `24 h` boundaries; a shared horizontal axis encodes that comparison directly.

---

## 4. Synthesis Recommendation (Awaiting User Selection)

**Recommended Direction for Capacity Planner V2.3:** **Hybrid Synthesis ("Precision Spatial Daylight")** combining **Variant C's Spatial Intelligence architecture** with **Variant A's hairline-divided top KPI rhythm and mobile responsiveness**:
1. **Desktop (`>=1280px`):** Adopt **Variant C's** compact `64–68px` rail, `IBM Plex Sans` + `IBM Plex Mono` typography, `0–4 h` alert zone shading, and asymmetric `8/4` split keeping the **4-lane Event Timeline + Response Table** on the left and the **2x2 Telemetry + Active Metocean Envelope Inspector** on the right (eliminating the need to open a drawer just to check wind/wave limits).
2. **Surface & Shell Polish from Variant A & B:** Use **Variant A's** flat hairline borders (`#D6E0E9` / `#C7D4E0`) inside panels (avoiding heavy card shadows) and optionally retain **Variant B's** subtle functional blur strictly on the `52px` sticky header (`1` element only) with solid fallback.
3. **Mobile (`<=767px`):** Adopt **Variant A's** compact mobile flow (Risk -> 2x2 KPIs -> Timeline -> Mobile Option Cards -> Collapsed `<details>` Envelope Inspector) so the chart stays above `1000 px` on phones instead of sitting below the envelope table.

> **Status:** Prototypes remain strictly isolated in `design-research/prototypes/`. **No global redesign has been applied to `frontend/src/`.** Select **A (Precision)**, **B (Daylight Glass)**, **C (Spatial Intelligence)**, or the **Hybrid Synthesis** above before migrating the six production routes.
