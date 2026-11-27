# DESIGN.md

> Master product design direction file for AI-assisted UI/web development.
>
> **Purpose:** define the product's visual and interaction identity before implementation.
> `DESIGN.md` gives direction. `ANTISLOP.md` filters generic AI patterns and quality failures.
>
> Default workflow:
> 1. Read this file.
> 2. Resolve the project-specific sections below.
> 3. Read `ANTISLOP.md`.
> 4. Design and implement.
> 5. Run the delivery checks in both files before handoff.

---

# 0. OPERATING RULES

## 0.1 Authority

This file is the **design source of truth** for the project.

When instructions conflict, use this priority:

1. Explicit user/client instruction
2. Existing product behavior and brand system
3. This `DESIGN.md`
4. `ANTISLOP.md`
5. Existing implementation conventions
6. Framework/library defaults

Never override a clear product requirement merely to make the interface look more fashionable.

## 0.2 Default mode

Use this file **during design and implementation**, not only for final review.

For an existing project, first preserve working product conventions unless a redesign has been explicitly requested.

## 0.3 Required behavior for agents

Before creating or substantially changing UI, the agent must be able to answer:

- What is this product?
- Who is it for?
- What is the primary task on this screen?
- What should users notice first, second, and third?
- What should this product feel like?
- Which visual decisions make it recognizable as this product rather than a generic template?
- What changes on mobile besides merely shrinking widths?

If those answers are missing, infer conservatively from the project context and existing UI. Do not invent fake brand strategy, fake research, fake metrics, or fake customer claims.

---

# 1. PROJECT DESIGN BRIEF

> Fill this section per project. Keep it short and concrete.

## 1.1 Product

**Product name:** `[PROJECT NAME]`

**Product type:** `[dashboard / SaaS / marketplace / portfolio / internal tool / mobile web / landing page / etc.]`

**One-sentence description:**
`[What the product actually does, in plain language.]`

**Primary users:**
`[Who uses it? Be specific.]`

**Primary user goal:**
`[The most important job users need to complete.]`

**Secondary goals:**
- `[goal]`
- `[goal]`
- `[goal]`

**Business/product goal:**
`[What outcome should the interface support?]`

## 1.2 Context of use

**Typical environment:**
`[office desktop / field mobile / control room / consumer mobile / mixed / etc.]`

**Typical session:**
`[quick lookup / long analysis / repeated operations / browsing / transactional / etc.]`

**Information density:**
Choose one and explain:

- Low — presentation-led, limited simultaneous information
- Medium — balanced task + context
- High — operational/dashboard/data-heavy

**Chosen:** `[LOW / MEDIUM / HIGH]`

**Reason:** `[why]`

## 1.3 Constraints

List real constraints only.

- Framework: `[e.g. React, Next.js, plain HTML]`
- Existing design system: `[name or none]`
- Existing component library: `[name or none]`
- Brand assets available: `[logo / colors / photography / none]`
- Browser/device requirements: `[requirements]`
- Accessibility target: `[e.g. WCAG 2.2 AA where practical]`
- Performance constraints: `[if relevant]`
- Localization: `[languages / LTR / RTL / none]`

---

# 2. PRODUCT CHARACTER

The interface must express a deliberate product character. Avoid vague adjectives such as “modern”, “clean”, or “premium” unless they are translated into concrete visual behavior.

## 2.1 Personality

Choose **3–5 traits** and define what each means visually.

Example format:

| Trait | What it means in this product | What it does NOT mean |
|---|---|---|
| Precise | strong alignment, clear numeric hierarchy, restrained decoration | sterile or tiny text |
| Fast | direct navigation, high scanability, visible status | excessive animation |
| Human | plain language, forgiving states, readable spacing | playful everywhere |

Project traits:

| Trait | Visual/interaction meaning | Avoid |
|---|---|---|
| `[trait]` | `[meaning]` | `[avoid]` |
| `[trait]` | `[meaning]` | `[avoid]` |
| `[trait]` | `[meaning]` | `[avoid]` |

## 2.2 Identity test

Before delivery, ask:

> If the logo and product name were removed, would the interface still feel intentionally designed for this product?

If the answer is “no”, strengthen product-specific hierarchy, content structure, visual language, data treatment, interaction patterns, or brand details. Do **not** solve this by adding random gradients, blobs, glass effects, or decorative illustrations.

---

# 3. ENERGY / RHYTHM / MOTION

These values define the overall visual intensity.

## 3.1 ENERGY

Energy controls contrast, scale variation, density, and expressive force.

Choose one:

- **1 — Quiet:** restrained contrast, stable geometry, minimal emphasis
- **2 — Calm:** subtle hierarchy, low visual noise
- **3 — Balanced:** clear emphasis with controlled variation
- **4 — Energetic:** bolder hierarchy, stronger contrast, more expressive composition
- **5 — Loud:** intentionally high-impact, brand-forward, campaign/event style

**ENERGY:** `[1–5]`

**How this appears in the UI:**
`[specific description]`

## 3.2 RHYTHM

Rhythm controls repetition vs composition variation.

Choose one:

- **1 — Uniform:** highly systematic, repeated structure
- **2 — Stable:** mostly regular with light variation
- **3 — Mixed:** repeated patterns plus deliberate breaks
- **4 — Editorial:** strong variation in section scale/composition
- **5 — Expressive:** highly varied layout with intentional visual pacing

**RHYTHM:** `[1–5]`

**How this appears in the UI:**
`[specific description]`

## 3.3 MOTION

Motion is a communication tool, not decoration.

Choose one:

- **0 — None:** only necessary native state changes
- **1 — Minimal:** focus/hover/expand feedback only
- **2 — Functional:** transitions clarify state and hierarchy
- **3 — Expressive:** selected branded motion moments
- **4 — Cinematic:** motion is a major part of the experience

**MOTION:** `[0–4]`

**Allowed motion purposes:**
- state change
- spatial relationship
- feedback
- orientation
- progressive disclosure
- brand moment, only when justified

Never animate merely because a section enters the viewport.

Respect `prefers-reduced-motion`.

---

# 4. VISUAL LANGUAGE

## 4.1 Shape language

Define the product's geometry.

**Corner radius strategy:**
`[square / subtle / rounded / mixed by hierarchy]`

Recommended default if unspecified:
- Controls: 6–10px
- Panels: 8–14px
- Large surfaces: use only if the shape supports hierarchy
- Avoid turning every container into a floating rounded card

**Borders:**
`[none / subtle / strong / context-specific]`

**Shadows:**
`[none / sparse / layered / context-specific]`

Shadows should communicate elevation or separation. Never use the same soft shadow on every object.

## 4.2 Surface model

Choose the dominant model:

- Flat / border-led
- Layered / elevation-led
- Editorial / open canvas
- Dense operational
- Immersive / media-led

**Chosen model:** `[model]`

**Surface hierarchy:**
1. `[base canvas]`
2. `[section/container]`
3. `[interactive/raised surface]`
4. `[overlay/modal/popover]`

Do not use cards as the default answer for grouping. Use whitespace, alignment, rules, background shifts, typography, or tables when they communicate structure better.

## 4.3 Iconography

**Icon set:** `[Lucide / Heroicons / custom / none / etc.]`

Rules:
- Use icons where they improve recognition or compactness.
- Do not place an icon in every heading merely for decoration.
- Do not wrap every icon in an identical colored rounded square.
- Use consistent stroke weight and optical size.
- Pair unfamiliar icons with labels.

## 4.4 Imagery

**Image strategy:** `[photography / illustration / product screenshots / maps / none]`

Rules:
- Prefer product-relevant imagery over generic stock imagery.
- Images must support understanding, identity, or emotional context.
- Do not use decorative imagery that competes with the primary task.
- Preserve meaningful focal points across responsive crops.

---

# 5. COLOR SYSTEM

Do not invent a rainbow palette. Use color roles.

## 5.1 Brand colors

**Primary:** `[value/token]`

**Secondary:** `[value/token]`

**Accent:** `[value/token]`

**Neutral family:** `[value/token]`

If no established brand exists, build a restrained palette around one primary hue plus neutrals and semantic colors.

## 5.2 Semantic roles

Define tokens, not scattered hex values:

```text
--bg
--surface
--surface-raised
--text-primary
--text-secondary
--text-muted
--border
--border-strong
--brand
--brand-hover
--brand-contrast
--success
--warning
--danger
--info
--focus
```

## 5.3 Color rules

- Never encode critical meaning by color alone.
- Text/background contrast must be readable.
- Muted text must still be readable; “muted” does not mean low-contrast gray.
- Semantic colors must remain consistent across the product.
- Avoid blue-purple gradients unless they are genuinely part of the brand language.
- Avoid gradients used solely to make an otherwise generic interface look “AI modern”.
- Do not create dark mode by simply inverting colors; preserve hierarchy and semantic contrast.

---

# 6. TYPOGRAPHY

## 6.1 Typeface

**Primary font:** `[font]`

**Secondary/display font:** `[font or none]`

**Monospace/data font:** `[font or none]`

Use as few font families as possible.

## 6.2 Type hierarchy

Define by role rather than arbitrary sizes.

Suggested roles:

```text
display
page-title
section-title
subsection-title
body
body-strong
label
caption
helper
metric
code
```

Each role should have an intentional size, weight, line-height, and letter-spacing.

## 6.3 Typography rules

- Headings should communicate hierarchy, not merely decorate sections.
- Avoid oversized hero text when the product task does not need a marketing hero.
- Avoid tiny gray body text.
- Avoid excessive font weights.
- Long-form copy needs comfortable line length.
- Numeric dashboards may use tabular numerals where useful.
- Labels must remain understandable outside ideal context.

---

# 7. SPACING & LAYOUT SYSTEM

## 7.1 Spacing scale

Use a coherent scale. Example:

```text
4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96
```

The exact scale may vary, but random one-off spacing should be rare.

## 7.2 Container strategy

**Maximum content width:** `[value or fluid]`

**Page gutters:**
- mobile: `[value]`
- tablet: `[value]`
- desktop: `[value]`

**Primary layout model:** `[grid / sidebar + content / full-width / editorial / etc.]`

## 7.3 Composition

Use alignment and whitespace before adding boxes.

Prefer:
- meaningful grouping
- dominant/secondary hierarchy
- consistent alignment anchors
- deliberate asymmetry when appropriate
- section boundaries that match information structure

Avoid:
- endless same-sized card grids
- every section centered
- every section having identical vertical rhythm
- decorative floating objects with no information role
- “three cards because three cards look good”

---

# 8. PAGE HIERARCHY

Every screen must define its visual reading order.

For each major page/template, document:

```text
PAGE: [name]
Primary task: [task]
Primary object: [main thing user is working with]
First attention target: [element]
Second attention target: [element]
Third attention target: [element]
Primary action: [action]
Secondary action: [action]
Persistent context: [what must stay visible]
Optional context: [what can be hidden/collapsed]
```

Do not make all actions visually equal.

Primary actions should be scarce. A page with five “primary” buttons has no primary action.

---

# 9. COMPONENT PHILOSOPHY

## 9.1 Components exist for repeated behavior

Create reusable components when they share:
- structure
- behavior
- semantic role
- visual rules

Do not force visually different concepts into one generic component merely to reduce file count.

## 9.2 Buttons

Use meaningful labels.

Prefer:
- `Save changes`
- `Assign driver`
- `Download report`
- `Create shipment`

Avoid generic labels when a specific action exists:
- `Learn more`
- `Get started`
- `Continue`
- `Submit`

Button hierarchy:
- Primary — one dominant action per task region
- Secondary — supporting action
- Tertiary/ghost — lower emphasis
- Destructive — explicit and separated where practical

Every interactive-looking button must work or be clearly disabled.

## 9.3 Cards

Cards are appropriate when an item is genuinely a self-contained object.

Good uses:
- entity preview
- selectable item
- media item
- independent KPI requiring emphasis

Bad uses:
- every paragraph
- every feature
- every label-value pair
- arbitrary section wrapper

## 9.4 Tables

For operational/data-heavy products:
- prefer tables when users compare rows across shared attributes
- keep important columns visible
- align numeric data appropriately
- support horizontal overflow intentionally on small screens
- consider responsive transformation only when it preserves task efficiency

Do not convert every table into stacked cards on mobile by default.

## 9.5 Forms

- Labels remain visible; placeholders are not labels.
- Group related fields.
- Explain constraints before errors happen when possible.
- Put validation near the relevant field.
- Preserve user input after validation errors.
- Use correct input types and autocomplete attributes.
- Mark optional fields explicitly when useful.

## 9.6 Navigation

Navigation must reflect information architecture, not aesthetic symmetry.

- Current location must be clear.
- Dead nav items are not acceptable.
- Mobile navigation must remain understandable and reachable.
- Do not hide frequent actions behind unnecessary menus.

---

# 10. STATES & FEEDBACK

Every meaningful interactive component should account for applicable states:

- default
- hover
- focus-visible
- active/pressed
- selected
- loading
- empty
- success
- warning
- error
- disabled
- unavailable/permission-limited

## 10.1 Loading

Use loading UI that matches the real wait.

- Short action: spinner/progress state in the control
- Page/region fetch: skeleton or meaningful progress if useful
- Long process: status/progress with explanation

Never fake progress percentages.

## 10.2 Empty states

An empty state should answer:

1. What is empty?
2. Why might it be empty?
3. What can the user do next?

Avoid decorative empty states with no actionable guidance.

## 10.3 Errors

Errors should be:
- specific
- local when possible
- actionable
- non-blaming

Do not use vague `Something went wrong` if more useful information is available.

---

# 11. RESPONSIVE DESIGN

Responsive design is a change in composition and priority, not only width.

## 11.1 Breakpoint strategy

Use content-driven breakpoints. Framework defaults are acceptable starting points, not mandatory design decisions.

Suggested conceptual modes:

- Compact phone
- Large phone / small tablet
- Tablet / compact desktop
- Desktop
- Wide desktop, only when additional width genuinely helps

## 11.2 Mobile priority

For every page, decide:

- What must remain immediately visible?
- What can stack?
- What can collapse?
- What can move into a secondary surface?
- What should remain sticky?
- Which data cannot be meaningfully compressed?

## 11.3 Mobile rules

- Avoid horizontal page overflow.
- Touch targets should be comfortably usable.
- Do not shrink desktop controls until they become hard to use.
- Avoid desktop-only hover dependence.
- Keep frequent actions reachable.
- Do not place critical controls outside normal thumb/reach patterns without reason.
- Mobile typography must remain readable.
- Modals should adapt to small screens; full-screen sheets may be better.

## 11.4 Data-heavy mobile UI

Choose deliberately between:
- horizontal table scroll
- column prioritization
- expandable row detail
- alternate compact view
- task-specific mobile screen

Do not automatically transform all rows into giant cards.

---

# 12. ACCESSIBILITY & HUMAN FACTORS

Accessibility is part of product quality, not a final patch.

## 12.1 Keyboard

All primary interactions must be keyboard reachable where the platform supports keyboard input.

Ensure:
- logical tab order
- visible `:focus-visible`
- no keyboard traps
- modal focus management
- escape behavior where expected

## 12.2 Semantics

Prefer native elements:
- `<button>` for actions
- `<a>` for navigation
- `<input>` / `<select>` / `<textarea>` for form fields
- headings in logical order
- lists for actual lists
- tables for tabular data

Do not recreate native semantics with clickable `<div>` elements unless absolutely necessary.

## 12.3 Contrast

- Body text must be comfortably readable.
- Focus indicators must be visible.
- Disabled states should remain identifiable.
- Charts must not rely exclusively on similar colors.

## 12.4 Motion & cognition

- Respect reduced-motion settings.
- Avoid unnecessary auto-playing movement.
- Avoid aggressive flashing.
- Keep labels and interaction patterns consistent.
- Do not overload users with simultaneous emphasis.

---

# 13. CONTENT & COPY VOICE

## 13.1 Voice

**Product voice:** `[plain / technical / formal / friendly / operational / etc.]`

**Tone under normal conditions:** `[description]`

**Tone under errors/high-stakes conditions:** `[description]`

## 13.2 Copy rules

Prefer:
- concrete nouns
- active verbs
- direct instructions
- domain-specific language users actually understand

Avoid:
- empty superlatives
- “revolutionary” / “next-generation” / “seamless” filler
- generic startup slogans
- excessive em dashes and rhetorical fragments
- fake urgency
- fake social proof
- fake metrics
- fake testimonials

Good UI copy explains what happens next.

## 13.3 Labels

Labels should reflect the user's mental model, not the internal database schema.

Avoid exposing internal terminology unless users already know it.

---

# 14. DATA VISUALIZATION

Use charts only when the visual form improves comprehension.

Ask:
- What comparison is the user making?
- Is the trend, distribution, ranking, relationship, or composition important?
- Would a number/table be clearer?

Rules:
- Label units.
- Use honest scales.
- Do not imply precision that the data does not contain.
- Avoid 3D chart effects.
- Avoid decorative chart clutter.
- Do not fabricate data to make screenshots look complete.
- Distinguish estimated, partial, delayed, or simulated data clearly.

---

# 15. DASHBOARD / OPERATIONAL UI RULES

When this project is operational or dashboard-heavy:

- Prioritize status, exceptions, and next actions.
- Keep frequently compared data aligned.
- Use density intentionally.
- Preserve context while drilling down.
- Surface abnormal conditions without making everything look urgent.
- Do not turn every metric into a giant KPI card.
- Use color sparingly for status and prioritization.
- Keep filters understandable and reversible.
- Show active filters.
- Preserve useful state when navigating back where practical.

A dashboard should support decisions or actions, not merely display numbers.

---

# 16. LANDING / MARKETING UI RULES

When this project is marketing-led:

The page still needs a specific narrative.

Define:

```text
Audience problem → product mechanism → proof → decision/action
```

Do not default to:

```text
badge
huge gradient headline
subheadline
2 buttons
3 floating cards
logo cloud
3 feature cards
3-step how-it-works
3 testimonials
3 pricing cards
FAQ
4-column footer
```

Any of those patterns may be used when the product genuinely needs them, but not as automatic scaffolding.

Proof must be real. Never fabricate customer logos, user counts, awards, quotes, ratings, security certifications, or performance numbers.

---

# 17. AUTHENTICITY RULES

The interface must never imply unsupported facts.

Do not fabricate:
- customers
- testimonials
- ratings
- usage counts
- revenue
- growth rates
- uptime
- response time
- security certifications
- integrations
- awards
- press mentions
- team members
- case studies

For mockups, clearly label placeholder/demo data when necessary.

---

# 18. CODE-TO-DESIGN DISCIPLINE

## 18.1 Tokens first

Prefer shared tokens/variables for:
- color
- spacing
- radius
- typography
- elevation
- z-index layers
- motion duration/easing

Avoid scattered magic values unless they solve a genuine local need.

## 18.2 Component styling

- Keep visual states close to component logic.
- Avoid repeated one-off CSS for patterns that should be shared.
- Do not over-abstract tiny differences into complex variant systems.
- Preserve semantic HTML.

## 18.3 Comments

Comments should explain:
- non-obvious decisions
- constraints
- workarounds
- tricky domain logic

Avoid comments that merely narrate obvious code or sound like generated tutorial prose.

---

# 19. PROJECT-SPECIFIC DESIGN DECISIONS

Use this as a short decision log.

Each entry should explain **why**, not only what.

```text
D-001 — [decision]
Reason: [reason]
Implication: [what this changes]

D-002 — [decision]
Reason: [reason]
Implication: [what this changes]
```

Do not log trivial implementation details.

---

# 20. REFERENCE DIRECTION

If references are provided, extract principles instead of blindly copying pixels.

For each reference, record:

```text
Reference: [name/link/file]
Borrow:
- [principle]
- [principle]

Do not borrow:
- [pattern that does not fit]
- [brand-specific element]
```

Never combine unrelated fashionable references into a visual collage without a coherent product reason.

---

# 21. DO / DON'T SUMMARY

## DO

- Design around the user's main job.
- Make hierarchy obvious.
- Use product-specific terminology and structure.
- Give visual elements a reason to exist.
- Use spacing before adding boxes.
- Build real responsive compositions.
- Handle states and failure conditions.
- Use accessible native interactions.
- Use truthful content and data.
- Preserve existing working conventions unless redesign is requested.

## DON'T

- Produce generic “AI SaaS” layouts by default.
- Add gradients, glassmorphism, blobs, glows, or floating cards without purpose.
- Use identical card grids as the default layout strategy.
- Invent statistics, testimonials, customers, or trust claims.
- Leave dead buttons, fake dropdowns, or placeholder navigation presented as functional.
- Treat mobile as a scaled-down desktop screenshot.
- Use animation as visual filler.
- Hide weak information architecture behind visual polish.
- Replace useful density with oversized whitespace just to look “clean”.
- Make every element rounded, shadowed, centered, or equally emphasized.

---

# 22. PRE-IMPLEMENTATION CHECK

Before writing substantial UI code, confirm:

- [ ] Product and primary user are understood.
- [ ] Primary task is identified.
- [ ] Page hierarchy is defined.
- [ ] Product personality is concrete.
- [ ] ENERGY / RHYTHM / MOTION are chosen or reasonably inferred.
- [ ] Surface and shape language are coherent.
- [ ] Typography hierarchy is defined.
- [ ] Color roles are defined.
- [ ] Mobile behavior has been considered.
- [ ] Existing product conventions have been inspected.
- [ ] Relevant constraints are known.
- [ ] `ANTISLOP.md` has been read.

If some items remain unknown, proceed with conservative defaults and do not fabricate brand/customer/product facts.

---

# 23. DELIVERY GATE

Before declaring UI/design work complete, verify:

## Identity

- [ ] The interface feels specific to this product.
- [ ] Replacing the logo would not make it indistinguishable from a generic template.
- [ ] Product-specific hierarchy/content patterns are visible.

## Function

- [ ] Primary workflows work.
- [ ] Interactive-looking controls are functional or clearly disabled.
- [ ] Navigation targets are valid.
- [ ] Loading, empty, error, and success states are handled where relevant.

## Visual hierarchy

- [ ] First/second/third attention targets are clear.
- [ ] Primary action is actually primary.
- [ ] Spacing and alignment are systematic.
- [ ] Cards/containers are used intentionally.

## Responsive

- [ ] No accidental horizontal page overflow.
- [ ] Mobile composition is intentional.
- [ ] Touch targets remain usable.
- [ ] Important content/actions are not lost on small screens.
- [ ] Dense data has an explicit mobile strategy.

## Accessibility

- [ ] Semantic elements are used where possible.
- [ ] Keyboard focus is visible.
- [ ] Contrast is readable.
- [ ] Forms have labels and useful validation.
- [ ] Motion respects reduced-motion preferences.

## Content integrity

- [ ] No fake stats.
- [ ] No fake testimonials.
- [ ] No fake customer logos.
- [ ] No unsupported security/performance claims.
- [ ] Placeholder/demo data is identifiable where needed.

## Anti-Slop

- [ ] `ANTISLOP.md` Delivery Gate has also been completed.
- [ ] Generic AI patterns were removed or justified.
- [ ] Decorative choices have a product/design reason.

---

# 24. DEFAULT PROJECT STARTER

When creating a new project and no project-specific design direction exists yet, start here and refine from real context:

```text
ENERGY: 3 / Balanced
RHYTHM: 3 / Mixed
MOTION: 1–2 / Minimal to Functional

Surface model: Flat or lightly layered
Shape language: Subtle radius, not pill-everything
Color: Neutral-led + one meaningful brand color
Typography: One primary sans; strong hierarchy; readable body
Layout: Content-driven grid; whitespace + alignment before cards
Mobile: Reprioritize, stack, collapse, or recompose intentionally
Accessibility: Native semantics + visible focus + readable contrast
Copy: Direct, specific, domain-aware
```

These are **fallbacks, not a visual identity**. Replace them as soon as the project provides better direction.

---

# 25. AGENT HANDOFF INSTRUCTION

Recommended `AGENTS.md` pointer:

```md
## Design System

Before UI, frontend, product-copy, responsive-layout, or interaction work:

1. Read `DESIGN.md`.
2. Read `ANTISLOP.md`.
3. Preserve existing product conventions unless redesign is explicitly requested.
4. Use `DESIGN.md` to determine product identity and hierarchy.
5. Use `ANTISLOP.md` as a quality filter during implementation.
6. Complete both Delivery Gates before final handoff.
```

---

# 26. PROJECT OVERRIDES

> Put project-specific overrides below this line. Explicit overrides take precedence over generic defaults above.

## Current project overrides

None yet.

