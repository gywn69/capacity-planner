# Typography Benchmark: Inter Variable vs Geist Sans vs IBM Plex Sans

**Artifact Under Test:** [typography-benchmark/index.html](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/index.html)  
**Captured Screenshots:** [1440x900 Desktop](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/typography-1440x900.png) · [1440 Full](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/typography-1440-full.png) · [390x844 Mobile](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/typography-390x844.png)  
**Measured Telemetry:** [typography_metrics.json](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/typography_metrics.json)

---

## 1. Benchmark Protocol & Parity Controls

All three typefaces were rendered side-by-side inside identical `427.3 px` inner column widths at `1440x900` (and stacked at `390x844`) using local SIL OFL 1.1 `.woff2` font files with `font-variant-numeric: tabular-nums` on all numeric cells and KPI values, and identical frozen Phase 6 outputs (`in_support_f15` and `ood_f1c`):

- **Route Title (`24px`, `700`):** `Operations`
- **Subtitle (`12.5px`, `400`):** `Scenario planning · 24 h capped horizon · Synthetic sandbox`
- **Badges (`11.5px`, `600`):** `Synthetic sandbox`, `Actual decision: HOLD`, `4 h alert active`, `Inside F15 marginal bounds`
- **KPI Strip (`24px`, `600`, `tabular-nums`):** `0.95 h`, `8.50 h`, `20.39 h`, `Reserve +2 m3 capacity`
- **4-Option Comparison Table (`12.5px`):** `Baseline schedule`, `Advance ETA 2 h`, `Reserve +2 m3 [Pick]`, `Combined (-2h/+2m3)` with signed deltas (`0.00 M`, `+0.50 M`, `-0.47 M`, `+0.03 M`, `-13.8 kg`)
- **Glyph Disambiguation & Provenance (`13.5px` + `12px`):** `0123456789 · +/-2.95 h · 24.00 h (capped) · 0.0002 · Volve 15/9-F-15 · l I 1 O 0`

---

## 2. Directly Measured Metrics (`[MEASURED]`)

Every font family was verified loaded via `document.fonts` (`Inter Variable: 100 900`, `Geist Sans: 100 900`, `IBM Plex Sans: 400, 500, 600, 700`, `IBM Plex Mono: 400`).

| Metric (`[MEASURED]`) | Inter Variable | Geist Sans | IBM Plex Sans |
|---|---|---|---|
| Column outer height (`px`) | `834` | `834` | `834` (stretched to grid row; content ends ~`37 px` higher) |
| **Table height (`px`)** | **`205`** | **`205`** | **`168` (`-18.0%`, 0 wrapped option cells)** |
| Single table row height (`px`) | `34` | `34` | `34` |
| Heading `Operations` text width (`24px`, `px`) | `121.2` | `125.2` | **`119.3`** |
| Subtitle text width (`12.5px`, `px`) | `359.2` | `342.4` | **`337.4`** |
| Risk detail prose width (`12.5px`, `px`) | `398.8` | `384.0` | **`378.3`** |
| KPI `0.95 h` / `8.50 h` width (`24px`, `px`) | `70.7` | `67.5` | **`67.3`** |
| KPI `20.39 h` width (`24px`, `px`) | `85.7` | `82.0` | **`81.2`** |
| Disambiguation specimen width (`13.5px`, `px`) | `401.2` (near edge) | **`371.7`** | `374.4` |
| Horizontal overflow (`1440px` / `390px`) | `false` / `false` | `false` / `false` | `false` / `false` |

---

## 3. Visual Inspection & Qualitative Assessment (`[VISUAL ESTIMATE]`)

Inspecting [typography-1440x900.png](file:///c:/Users/gians/Kenangan/Kuliah/Side%20Quest/IDEAS_Antigravity_Starter/Capacity_Planner_V2_Starter/design-research/typography-benchmark/typography-1440x900.png) directly reveals several decisive differences that numeric dimensions alone do not capture:

1. **Dense Table Efficiency & Line-Wrap Resilience:**
   - In the `427.3 px` benchmark column, **Inter Variable** (`398.8 px` prose, `359.2 px` subtitle) and **Geist Sans** both forced `Reserve +2 m3 [Pick]` and `Combined (-2h/+2m3)` to wrap onto two lines, inflating table height from `168 px` to `205 px`.
   - **IBM Plex Sans** kept every option row on a crisp single line (`168 px` total table height) while maintaining open inner counters and generous vertical breathing room inside the `34 px` row.

2. **Homoglyph & Technical Disambiguation (`l / I / 1 / O / 0`):**
   - **IBM Plex Sans** (`[VISUAL ESTIMATE]` from specimen): Clearly distinguishes capital `I` (top and bottom serifs), lowercase `l` (distinct curved bottom tail), numeral `1` (top flag and serif base), capital `O` (wider circular counter), and numeral `0` (narrower oval). For offshore well names (`Volve 15/9-F-15`, `15/9-F-1 C`), units (`m3/h`), and operational statuses (`HOLD`), this eliminates ambiguous characters without dropping into monospace for UI copy.
   - **Geist Sans**: Crisp geometric `1` with top beak, slightly squared `0`, and strong editorial heading snap at `-0.02em` tracking; however, lowercase `l` and uppercase `I` remain visually close at `12.5–13.5 px`, and its wider horizontal advance on headings (`125.2 px` vs `119.3 px`) pushes tighter labels onto extra lines.
   - **Inter Variable**: Smooth optical sizing across `14..32` and clean `tabular-nums`, making `24px–32px` dashboard figures (`0.95 h`, `8.50 h`) feel balanced and approachable. However, it has the widest prose footprint (`398.8 px` vs `378.3 px` in IBM Plex Sans) and lowest `l / I` disambiguation without enabling explicit OpenType stylistic sets (`cv05`, `zero`).

3. **Brand Fit & ANTISLOP R-06 Purpose Test:**
   - Capacity Planner is a high-stakes North Sea engineering and offshore logistics workstation where misreading `1`, `l`, `I`, or `-0.47 M` vs `+0.50 M` has domain meaning.
   - Adopting **IBM Plex Sans** as the primary UI/data sans-serif (paired with **IBM Plex Mono** strictly for SHA-256 hashes, engine keys, and dataset IDs) is a domain-grounded decision rather than an AI default: it saves `~6%` horizontal measure in dense tables, eliminates single-line wrapping in narrow viewports, provides best-in-class `l / I / 1 / O / 0` legibility, and avoids shipping an extra `~100+ KB` webfont bundle since IBM Plex is already staged locally in `@fontsource`.

---

## 4. V2.3 Typography Recommendation

- **Primary UI & Tabular Data Typeface:** **IBM Plex Sans** (`400`, `500`, `600`, `700`), with `font-variant-numeric: tabular-nums` enforced on all KPIs, chart axes, residual ranges, and table numeric columns.
- **Technical Identifier Monospace:** **IBM Plex Mono** (`400`, `500`, `600`) reserved strictly for SHA-256 checksums, `run_id`, raw 20-key identifiers (`wind_slope`, `wave_limit`), and well/source IDs (never used for marketing-style headings per ANTISLOP R-06).
- **Alternate Option Note:** If **Variant B (Daylight Glass)** is preferred for its softer consumer-SaaS feel, **Inter Variable** with explicit `font-feature-settings: "cv05" 1, "zero" 1` (disambiguated `l` and slashed `0`) is a viable secondary option, accepting `~5–6%` wider prose/table wrapping than IBM Plex Sans.
