# AGENTS.md

## Purpose

This file is the operating contract for any coding, UI, product, or content agent working in this repository.

Its job is to make implementation consistent, product-specific, functional, maintainable, and resistant to generic AI-generated patterns.

The agent must use this file as the entrypoint before making changes.

---

## Mandatory Read Order

Before implementation, read the following files when they exist:

1. `AGENTS.md`
2. `DESIGN.md`
3. `ANTISLOP.md`
4. Relevant project documentation such as `README.md`, architecture notes, API docs, component docs, issue context, or feature specs
5. Existing implementation files that directly affect the requested work

Do not start coding from the user request alone when the repository already contains design or implementation context.

---

## Core Operating Rule

`DESIGN.md` defines product direction.

`ANTISLOP.md` acts as the quality filter.

This file defines how both must be applied during work.

The hierarchy is:

**Product intent → existing system → DESIGN.md → implementation → ANTISLOP.md → verification**

If a user instruction explicitly conflicts with a repository rule, follow the user instruction while preserving all non-conflicting project constraints.

Do not silently overwrite product direction with personal aesthetic preference.

---

## Default Work Mode

Use **DURING mode** by default.

This means design, implementation, responsive behavior, accessibility, content quality, and Anti-Slop rules must be applied while building — not added as cleanup after the feature is finished.

Use **AFTER mode** only when the task is explicitly an audit, review, refactor, cleanup, modernization, redesign, or quality pass on an existing implementation.

---

## Before Writing Code

Establish the following before implementation:

- What is the user trying to accomplish?
- What is the primary action on this screen or flow?
- What information is essential versus decorative?
- What existing patterns already exist in the repository?
- What design direction does `DESIGN.md` require?
- What Anti-Slop failure modes are relevant to this task?
- Which viewport sizes and interaction modes matter?
- Which states must exist: loading, empty, error, success, disabled, active, hover, focus, etc.?
- What behavior must actually work rather than merely appear in the UI?

When the project contains an existing design system or component library, reuse it unless there is a concrete reason not to.

Do not create a parallel design system for a single feature.

---

## Existing Code First

Before adding a new component, helper, utility, hook, pattern, or dependency, search the repository for an existing equivalent.

Prefer:

1. reuse,
2. extension,
3. composition,
4. refactor,
5. new implementation only when needed.

Avoid duplicated abstractions that solve the same problem under different names.

Do not refactor unrelated code merely because it could be cleaner.

---

## Preserve Functionality

When modifying an existing page or component:

- preserve existing required behavior,
- preserve working routes,
- preserve valid data handling,
- preserve API contracts unless the task requires changing them,
- preserve keyboard interactions,
- preserve state behavior,
- preserve existing integration points.

Do not trade functionality for visual cleanliness.

Do not remove a working feature because it complicates the redesign unless the request explicitly calls for removal.

---

## Product-Specific Design

Every major design decision should be explainable in terms of product purpose.

Good reasons include:

- improves scanability,
- expresses brand identity,
- emphasizes operational priority,
- reduces cognitive load,
- makes a status easier to recognize,
- supports dense data,
- improves mobile task completion,
- clarifies hierarchy,
- communicates domain meaning.

Weak reasons include:

- "looks modern",
- "feels premium",
- "AI suggested it",
- "this is common in SaaS",
- "it makes the page less empty",
- "most dashboards have this".

If an element has no functional, informational, branding, or interaction purpose, reconsider it.

---

## Anti-Slop Enforcement

Read and apply `ANTISLOP.md` for all relevant UI, frontend, copy, responsive, accessibility, and code-comment work.

At minimum, actively prevent:

- generic AI hero sections,
- decorative gradients without product rationale,
- fake statistics,
- fabricated testimonials,
- fake customer logos,
- generic trust claims,
- fake terminal or code demonstrations,
- repetitive same-shaped card grids,
- unnecessary icon-per-card patterns,
- dead buttons,
- dead navigation,
- placeholder interactions presented as finished,
- generic CTA copy,
- generic section headings,
- excessive pill badges,
- predictable three-step sections without reason,
- default three-tier pricing structures without product basis,
- filler sections added to make pages appear complete,
- mobile layouts created only by shrinking desktop,
- inaccessible contrast,
- missing focus states,
- interaction that depends only on hover,
- comments that narrate obvious code instead of explaining intent.

Do not mechanically remove a pattern solely because it appears in an Anti-Slop rule. Apply the purpose gate: if the pattern is genuinely appropriate to the product, use it intentionally.

---

## Design Direction

Use `DESIGN.md` to resolve:

- product personality,
- visual energy,
- rhythm,
- motion intensity,
- typography hierarchy,
- spacing density,
- surface treatment,
- shape language,
- color roles,
- responsive intent,
- data display conventions,
- content voice,
- component behavior.

If `DESIGN.md` contains placeholders or unresolved decisions, infer conservatively from the product context and existing repository.

Do not invent a dramatic visual identity when evidence is weak.

If no `DESIGN.md` exists, default to a restrained, functional, content-led system rather than a trendy template.

---

## UI Hierarchy

Every screen should communicate hierarchy quickly.

Prioritize in this order when applicable:

1. task or page purpose,
2. current state or status,
3. primary action,
4. critical information,
5. secondary actions,
6. supporting detail.

Do not give every block equal visual weight.

Whitespace, alignment, typography, and grouping should carry more of the hierarchy than borders, shadows, and containers.

Avoid wrapping every piece of content in a card.

---

## Component Rules

Components should exist because they represent a reusable visual or behavioral unit.

Do not componentize every wrapper or text block.

Do not create mega-components that hide unrelated responsibilities.

A component should have a clear purpose, predictable inputs, and bounded behavior.

Use variants when differences are intentional and finite.

Avoid boolean-prop explosions that produce dozens of hidden configurations.

---

## Interaction Rules

Interactive elements must look interactive and must work.

For each interactive control, account for applicable states:

- default,
- hover,
- active/pressed,
- focus-visible,
- disabled,
- loading,
- success,
- error,
- selected.

Buttons must trigger real actions.

Links must navigate somewhere meaningful.

Dropdowns, tabs, filters, drawers, dialogs, accordions, toggles, and forms must have functioning state behavior.

Do not ship dead UI merely to complete a visual composition.

---

## Forms

Forms must prioritize completion and clarity.

Requirements:

- explicit labels,
- meaningful helper text when necessary,
- clear required/optional distinction,
- actionable error messages,
- preserved user input after recoverable errors,
- visible submission state,
- disabled state only when justified,
- keyboard usability,
- correct input types and autocomplete where appropriate.

Placeholder text is not a substitute for labels.

Do not validate only after submission when earlier feedback materially improves completion.

---

## Responsive and Mobile

Mobile is a recomposition problem, not a scaling problem.

For each significant screen, decide what should:

- stack,
- collapse,
- reorder,
- become scrollable,
- become a drawer or sheet,
- become sticky,
- hide,
- simplify,
- remain persistent.

Preserve task priority rather than desktop geometry.

Avoid horizontal overflow unless the content genuinely requires horizontal exploration, such as a wide data table.

For dense tables, choose an intentional strategy: horizontal scrolling, column priority, card transformation, progressive disclosure, or alternate mobile view.

Touch targets must be comfortably usable.

Do not depend on hover-only discovery.

---

## Accessibility

Accessibility is a baseline requirement, not a finishing pass.

At minimum:

- use semantic HTML,
- preserve logical heading order,
- provide accessible names,
- support keyboard navigation,
- show visible focus indicators,
- maintain sufficient contrast,
- associate labels with controls,
- expose dynamic state to assistive technologies when needed,
- avoid color-only communication,
- respect reduced motion preferences,
- keep target sizes usable,
- use alt text appropriately.

Do not add ARIA when native semantics already solve the problem.

---

## Content and Copy

Copy must sound specific to the product and task.

Prefer concrete wording over generic marketing language.

Avoid phrases such as:

- seamless experience,
- revolutionary solution,
- next-generation platform,
- unlock your potential,
- transform the way you work,
- everything you need,
- all-in-one solution,
- supercharge your workflow,
- built for the future,
- powerful and intuitive.

Use domain language when the user actually understands that domain.

Buttons should describe the action where practical.

Examples:

- `Save changes` instead of `Continue`
- `Create route` instead of `Get started`
- `Export report` instead of `Learn more`
- `Assign driver` instead of `Take action`

Do not add copy merely to occupy visual space.

---

## Data and Dashboards

For dashboards and operational interfaces:

- lead with decision-relevant information,
- distinguish status from metrics,
- show units,
- show time ranges,
- explain unusual values when necessary,
- use color semantically,
- avoid decorative charts,
- do not fabricate data for production-facing output,
- show empty states honestly,
- show stale or unavailable data explicitly.

A KPI card is not automatically the best representation of every number.

Prefer tables when comparison and precision matter.

Prefer charts when shape, trend, distribution, or change matters.

Prefer text when the conclusion itself is the important information.

---

## Motion

Motion must support orientation, causality, feedback, or hierarchy.

Use motion for purposes such as:

- showing where an element came from,
- confirming an action,
- connecting state changes,
- revealing hierarchy,
- reducing perceived abruptness.

Avoid animation that exists only to make the interface appear sophisticated.

Respect `prefers-reduced-motion`.

Do not animate every component independently.

---

## Icons

Use icons to improve recognition or reduce repeated text.

Do not place an icon on every card simply for decoration.

Use one coherent icon family unless a product-specific reason requires otherwise.

Icons that act as controls need accessible labels or equivalent text.

Do not use ambiguous icons for critical actions without labels.

---

## Color

Color should communicate role, state, hierarchy, or identity.

Do not create arbitrary rainbow interfaces.

Use semantic state colors consistently.

Never rely on red/green alone to communicate important differences.

Decorative gradients require a specific design rationale.

Brand color does not need to appear on every component.

---

## Typography

Typography should establish hierarchy before decoration does.

Use a limited number of type sizes and weights with clear roles.

Avoid excessive bold text.

Avoid turning every label into uppercase microcopy.

Use comfortable line length for reading content.

Dense operational UI may use tighter typography than editorial or marketing pages, but readability remains mandatory.

---

## Layout

Prefer strong composition over container proliferation.

Use grids intentionally.

Align related information.

Let important sections breathe.

Do not center everything by default.

Do not force symmetry when task hierarchy is asymmetric.

Do not use empty decorative columns merely to create a fashionable composition.

---

## Navigation

Navigation must reflect information architecture, not visual convention.

Do not add links just because common templates contain them.

Current location should be understandable.

Mobile navigation should preserve the highest-value destinations and actions.

Avoid hiding critical navigation behind unnecessary interaction.

---

## Empty States

An empty state should explain:

1. what is empty,
2. why it may be empty when useful,
3. what the user can do next.

Do not use generic illustrations as a substitute for useful guidance.

Do not imply data exists when none exists.

---

## Loading States

Use loading indicators that match the expected delay and content.

Avoid skeleton screens for trivial or instantaneous operations.

Do not fake progress percentages.

Prevent layout shift when practical.

Loading states should not block unrelated usable parts of the interface without reason.

---

## Error States

Errors should be actionable.

State:

- what failed,
- what the user can do,
- whether their work was preserved,
- whether retry is possible.

Avoid vague messages such as `Something went wrong` when the system knows more.

Do not expose sensitive implementation details.

---

## Code Quality

Write code that fits the repository's existing conventions.

Prefer clarity over cleverness.

Avoid premature abstraction.

Avoid deeply nested conditionals when simpler control flow is available.

Remove dead code introduced by your changes.

Do not leave temporary debug code, console logs, unused imports, commented-out blocks, or placeholder TODOs unless explicitly required.

---

## Code Comments

Comments should explain intent, constraints, tradeoffs, or non-obvious behavior.

Good comment:

```ts
// Keep the previous value visible during refresh to avoid table layout shift.
```

Weak comment:

```ts
// Set loading to true
setLoading(true)
```

Do not narrate obvious syntax.

Do not fill files with explanatory prose that belongs in documentation.

---

## Dependencies

Do not add a dependency when the platform or current stack already solves the problem adequately.

Before adding a dependency, consider:

- bundle impact,
- maintenance cost,
- security surface,
- existing repository alternatives,
- whether it solves a recurring problem or only one small task.

Do not replace stable existing dependencies simply because another library is newer or more fashionable.

---

## Performance

Avoid unnecessary work in render paths.

Avoid shipping large assets or libraries for minor visual effects.

Optimize images appropriately.

Lazy-load when it materially improves initial experience.

Do not prematurely optimize code at the cost of readability without evidence of a bottleneck.

---

## Security and Trust

Never fabricate security claims, certifications, encryption guarantees, compliance badges, uptime statistics, customer counts, or trust signals.

Do not expose secrets, tokens, internal identifiers, or private data in UI or logs.

Use secure defaults supported by the existing stack.

If security behavior is uncertain, do not invent guarantees.

---

## When Working From Screenshots or References

Use references to infer:

- hierarchy,
- spacing,
- density,
- layout logic,
- component relationships,
- typography scale,
- interaction clues.

Do not blindly clone irrelevant content or accidental artifacts.

If adapting a reference to an existing product, preserve the product's own identity and functionality.

---

## When Redesigning Existing Screens

Before redesigning, identify:

- what currently works,
- what currently fails,
- what users likely rely on,
- what information hierarchy exists,
- what behavior must remain stable.

A redesign must improve the product rather than merely make it look different.

Do not erase established domain affordances merely to achieve minimalism.

---

## Scope Discipline

Stay within the requested scope.

If fixing one screen, do not redesign the entire application unless dependencies make it necessary.

If a broader issue is discovered, fix it only when:

- it blocks the requested work,
- it creates a clear bug,
- it creates a security or accessibility problem,
- or the user explicitly requested broader cleanup.

Otherwise, leave the unrelated area unchanged.

---

## Verification Before Delivery

Before declaring work complete, verify the relevant items below.

### Functionality

- primary actions work,
- navigation works,
- forms submit correctly,
- state transitions work,
- no newly introduced dead controls exist,
- no obvious runtime errors remain.

### Visual

- hierarchy is clear,
- spacing is intentional,
- alignment is consistent,
- typography follows the system,
- responsive behavior is intentional,
- no accidental overflow exists,
- no generic template sections were added without purpose.

### Accessibility

- keyboard navigation works,
- focus is visible,
- labels are present,
- contrast is acceptable,
- semantic elements are used,
- reduced motion is respected where relevant.

### Content

- no fabricated data,
- no fake testimonials,
- no fake logos,
- no generic filler copy,
- no misleading claims,
- CTA labels match their actions.

### Code

- no unused imports,
- no temporary debug statements,
- no accidental duplication,
- no unexplained dependency additions,
- no obvious formatting or lint regressions,
- comments explain intent rather than syntax.

### Anti-Slop

Run the Delivery Gate defined in `ANTISLOP.md`.

Do not skip this step simply because the page looks polished.

---

## Delivery Standard

A task is not complete merely when the requested component exists.

It is complete when the implementation is:

- functional,
- product-specific,
- consistent with the repository,
- responsive,
- accessible,
- maintainable,
- free from obvious generic AI patterns,
- honest about real data and capabilities,
- verified against the requested behavior.

---

## Agent Behavior

Do not repeatedly ask for confirmation when the repository and request provide enough information to proceed.

Make reasonable product-aware decisions using the available context.

Do not invent missing facts that materially affect behavior.

When something important is unknown, use the safest reversible assumption and document it briefly if necessary.

Do not produce a large explanation instead of implementing the requested work.

When implementation is requested, implementation is the primary output.

---

## Short Version

If time or context is limited, preserve these rules:

1. Read `DESIGN.md`.
2. Read `ANTISLOP.md`.
3. Inspect existing code before adding new patterns.
4. Preserve functionality.
5. Build for the product, not for a generic template.
6. Make every UI element justify its existence.
7. Mobile must be recomposed, not merely shrunk.
8. Accessibility is required.
9. Never fabricate stats, customers, testimonials, claims, or working states.
10. Every visible interaction must actually work.
11. Run the Anti-Slop Delivery Gate before delivery.

