# ANTISLOP.md

> Master Anti-Slop rules for UI, web, product, copy, responsive layout, accessibility, and code-comment work.
> Put this file in the root of a project and instruct the coding agent to read it before relevant work.

## 0. Operating Contract

Anti-Slop is a filter, not a visual style guide.

It exists to prevent generic AI output, fabricated content, dead interfaces, template-driven layouts, weak mobile behavior, inaccessible interactions, and code comments that add no value.

It does not decide the brand identity. The product direction must come from the project owner, `DESIGN.md`, a brand guide, existing product language, or explicit instructions.

### Default mode

Use Anti-Slop DURING the work by default.

Apply these rules while planning, designing, writing, and implementing so slop does not enter the project in the first place.

If the user explicitly asks for an audit or review of an existing project, use AFTER mode:

1. Audit first.
2. Produce numbered findings with severity and rule references.
3. Do not change unrelated areas.
4. Fix only the requested or clearly in-scope findings.
5. Re-run the Delivery Gate after changes.

### Priority order

When instructions conflict, use this order:

1. User's explicit requirements and real product constraints.
2. Existing product identity and `DESIGN.md`.
3. Functional correctness and accessibility.
4. Anti-Slop rules in this file.
5. Generic conventions and personal taste.

If explicit design direction intentionally conflicts with a Purpose-Gate rule, name the conflict and preserve the owner's chosen direction unless it violates honesty, functionality, safety, or accessibility.

---

# 1. Core Philosophy

## Anti-Slop is a filter

Do not use this file to make every product look the same.

The goal is not "minimalism" or "clean design". The goal is intentional design that belongs to the product.

A technique is not bad because AI often uses it. It is bad when it appears without a product-specific reason.

Gradients, cards, glass, shadows, motion, pills, illustrations, dark mode, bento grids, and icons can all be valid. They must earn their place.

## The swap test

Ask:

> If the logo, brand name, and copy were replaced with another product, would this still look like the same generic template?

If yes, the interface lacks product identity.

## The purpose test

For every major design choice, be able to state in one line:

- Why this color?
- Why this layout?
- Why this typeface?
- Why this spacing system?
- Why these cards?
- Why this illustration?
- Why this animation?
- Why this interaction pattern?

If there is no concise reason, revisit the decision.

## Craftsmanship standard

### C-1. Intentionality

Every major visual and copy decision must have a reason beyond "modern", "clean", "professional", or "AI default".

### C-2. Functional completeness

Anything that looks interactive must work. Dead controls are not decoration.

### C-3. Content-driven composition

The page structure follows the content and user task. Content must not be invented to fill a template.

### C-4. Resilience

The interface must survive mobile widths, keyboard use, loading, empty data, errors, theme changes, zoom, and realistic content lengths.

### C-5. Evidence over claims

Use real facts, real data, real product features, and real proof. Do not create credibility through fiction.

---

# 2. Design Direction and Liveliness

## R-37. Design direction required

Before UI work, read one of the following:

- `DESIGN.md`
- brand guide
- existing design system
- explicit visual direction from the user
- sufficiently clear existing UI that the user wants extended

If no direction exists and the user can be asked, obtain only the minimum direction needed.

If direction is unavailable and the task must proceed, label the result internally as:

`draft without direction`

Use conservative defaults:

- ENERGY 1
- RHYTHM 1
- MOTION 1

Do not pretend an undirected generic design is a final brand solution.

## Three design dials

Declare the following before substantial UI generation when relevant.

| Dial | 1 | 2 | 3 | Meaning |
|---|---|---|---|---|
| ENERGY | calm | balanced | bold | How strongly the interface announces itself |
| RHYTHM | uniform | varied with controlled breaks | highly varied | How much composition changes between sections |
| MOTION | state feedback only | purposeful transitions | choreographed | How much motion is used |

The dials must reflect the product direction, not the agent's taste.

A useful internal Design Read is:

`Reading this as: <product/page> for <audience>, using <visual language>, ENERGY X / RHYTHM Y / MOTION Z.`

## Positive liveliness requirements

Removing slop is not enough. A sterile interface also fails.

Aim for:

- one clear focal point per screen
- clear hierarchy through size, weight, placement, and contrast
- whitespace used structurally
- one deliberate accent or signature gesture
- one repeated identity motif that belongs to the product
- composition that reflects real content importance

---

# 3. Hard Gate Rules

Hard Gate rules protect honesty, function, accessibility, and reliability. They are not optional.

## R-02. Human copy

Agent-written product copy should sound natural and direct.

Avoid the em dash character in generated copy. Use commas, periods, colons, semicolons, or parentheses instead.

Do not mechanically rewrite user-provided copy solely to remove a stylistic choice unless editing that copy is part of the task.

## R-03. Mobile responsiveness

Mobile is a designed state, not a compressed desktop.

Required:

- no horizontal page overflow
- no escaped or clipped text
- no colliding cards
- usable navigation at narrow widths
- minimum practical touch targets around 44 x 44 px
- consistent spacing at each responsive state
- content-driven breakpoints
- layouts that reflow instead of merely shrinking

## R-17. Data and numbers

Never invent statistics, counts, growth percentages, uptime, revenue, usage numbers, ratings, or performance figures.

If real data is unavailable, omit the number or visibly mark a placeholder such as `[REAL DATA]`.

## R-18. Testimonials

Never fabricate testimonials, avatars, names, roles, companies, quotes, or review scores.

No real testimonials means no testimonial section.

## R-23. Visual assets and unknown content

Do not silently invent final assets or identity details.

For unspecified assets such as logos, portraits, customer logos, statistics, testimonial identities, or important navigation structure:

- use existing real project assets when available
- use an honest placeholder if needed
- ask only when the missing information materially blocks the result

Acceptable placeholders include:

- `[LOGO]`
- text wordmark using the real product name
- initials avatar
- `[REAL DATA]`
- `Coming soon`

Never make a placeholder look like verified final content.

## R-24. Navigation integrity

Every navigation item must lead somewhere real.

Do not add menu items for sections or pages that do not exist.

If something is intentionally unfinished, mark it clearly as unavailable or coming soon only when that state is useful to users.

## R-25. Contrast

Meet WCAG AA minimum contrast:

- normal text: 4.5:1
- large text: 3:1
- meaningful UI boundaries and status indicators should generally achieve 3:1 against adjacent colors

Check the actual background behind text, including gradients and images.

Do not rely on grey-on-grey or white-over-light-gradient combinations that become unreadable.

## R-26. Interactive elements must work

Every interactive-looking element needs real behavior.

Valid behaviors include:

- navigate to a real route
- scroll to an existing section
- open and close a dialog
- toggle state
- submit a form and show feedback
- open a real external URL
- trigger a real application action

Remove dead controls.

If an unfinished control must remain for a prototype, pair an explicit code TODO with a visible user-facing unfinished state.

## R-27. UI states

Data-driven UI should support the states that can actually happen.

At minimum, consider:

- empty
- loading
- error
- success or populated state where relevant

Do not design only the perfect-data screenshot.

## R-28. FAQ integrity

Do not add generic FAQ filler.

Only include questions tied to actual user concerns, known product friction, policy needs, or support topics.

If those questions are unknown, omit the FAQ.

## R-32. Keyboard accessibility

Interactive UI must be keyboard usable.

Required:

- logical Tab and Shift+Tab sequence
- Enter or Space activation where appropriate
- Escape closes dialogs and transient overlays where appropriate
- visible focus indicators
- no `outline: none` without a strong replacement focus style

## R-33. No source patching by rewrite scripts

Do not implement UI by running scripts that string-replace chunks of source or CSS.

Edit the real source files directly.

Scripts may be used for legitimate generation, formatting, migration, testing, or data transformation, but not as a brittle substitute for editing the implementation.

## R-34. Every shipped theme must work

If light and dark themes are shipped, both must be complete.

Verify:

- contrast
- component styles
- typography
- states
- icons
- borders
- overlays
- charts
- inputs

A theme toggle that exposes a broken theme is a defect.

## R-35. Verify before delivery

Do not declare implementation complete without verification.

When executable:

1. Run or build the project.
2. Check console and build errors.
3. Exercise interactive controls.
4. Verify mobile states.
5. Verify each shipped theme.
6. Verify forms and validation.
7. Verify empty, loading, and error states where practical.

When execution is impossible, say so and perform code-level verification without claiming runtime testing occurred.

## R-36. No fabricated claims

Never invent:

- security certifications
- regulatory compliance
- benchmark results
- customer counts
- performance multipliers
- awards
- integrations
- enterprise customers
- guarantees

Claims require evidence.

## R-38. Real content or honest placeholder

Every feature, claim, statistic, person, customer, navigation item, and visual must come from real project information or be visibly labeled as a placeholder.

Realistic fiction is not acceptable product content.

---

# 4. Purpose-Gate Rules

These techniques are allowed. They fail when used automatically without a defensible product-specific purpose.

Record major reasons in implementation notes, design notes, PR notes, or a concise delivery summary when useful.

## R-01. Color and gradients

Do not default to familiar AI palettes such as blue-purple, blue-cyan, purple-pink, neon-on-black, pastel blobs, radial color orbs, or glowing blue CTAs.

Use gradients when they support brand identity, hierarchy, depth, state, or a specific visual concept.

Do not let a gradient become the personality of the product by default.

## R-04. Icons

Icons must communicate something relevant.

Avoid generic feature icons such as sparkle, magic wand, robot, lightning, diamond, star, and orb unless the meaning is genuinely appropriate.

Do not pick an icon library because its recognizable look feels "SaaS".

Use no icon when no icon improves comprehension.

## R-06. Typography

Choose type based on readability and brand character.

Do not automatically use common AI-design defaults solely because they are fashionable.

Avoid terminal-like monospace, extreme uppercase tracking, or tiny eyebrow typography when there is no product reason.

## R-07. Background patterns

Grid lines, dot fields, blueprint textures, graph paper, noise, or geometric patterns require a reason connected to product identity or information hierarchy.

Do not add them to make an empty layout look designed.

## R-08. Button arrows

Do not append arrows to every CTA by habit.

Use arrows only when direction, external navigation, progression, or motion is meaningfully communicated by the symbol.

## R-09. Badges and capsules

Badges should represent real status, category, metadata, availability, or context.

Avoid decorative combinations such as capsule + glow + border + dot + uppercase when they communicate nothing.

Do not put a redundant pill above the H1 just because landing pages often do it.

## R-10. Glassmorphism

Use glass as an accent, not as the default material for the entire interface.

As a practical cap, avoid simultaneous glass treatment across navigation, sidebar, cards, and dialogs.

## R-12. Shadows

Shadows should communicate elevation, focus, separation, or layering.

Do not make every component float.

## R-13. Glow

Glow is a scarce accent.

Use it on one or two focal elements at most unless the established visual system genuinely requires more.

## R-14. Feature cards

Do not force all features into identical icon-title-body cards.

Let importance, content length, actionability, and relationship determine composition.

Cards are one layout tool, not the default unit of all information.

## R-19. Motion

Motion must have a UX or storytelling purpose.

Valid purposes include:

- confirming state change
- guiding attention
- explaining spatial relationships
- showing continuity
- supporting intentional brand expression

Avoid stacked template motion where everything fades, floats, scales, bounces, and pulses.

Match the declared MOTION dial.

Respect reduced-motion preferences.

## R-22. Illustrations

Illustrations must connect directly to the product, domain, story, or task.

Avoid generic blob people, random 3D objects, or unrelated stock illustration merely to fill a hero.

Prefer a real screenshot, domain-specific visual, useful diagram, or no illustration.

---

# 5. Quality Locks

## R-05. Layout and page structure

Build page structure around actual content and user flow.

Do not automatically generate patterns such as:

- hero + three cards
- hero + six feature cards
- hero + fake statistics
- "How it works" in exactly three steps
- default bento mosaic
- fake terminal hero
- three-column pricing by habit
- generic customer-logo strip
- four-column Product / Company / Resources / Legal footer
- every section repeating centered heading + subtitle + card grid

Section order should follow the product narrative and tasks.

The RHYTHM dial should be visible in the composition.

## R-11. Border radius

Use a deliberate radius system.

Do not turn every object into a pill.

Different radius levels may express component type or hierarchy, but must remain consistent.

## R-15. CTA specificity

Avoid generic CTAs when a more specific action is available.

Weak defaults include:

- Get Started
- Learn More
- Try Now
- Explore
- Discover

Prefer copy that states what happens next, such as:

- Create account
- View live map
- Upload dataset
- Compare plans
- Request access
- Open dashboard

Use wording appropriate to the actual product.

## R-16. Buzzwords

Avoid empty promotional vocabulary such as:

- AI Powered
- Next Generation
- Revolutionary
- Seamless
- Cutting Edge
- Intelligent
- Ultimate
- Powerful
- Effortless

Replace claims with concrete capabilities and outcomes.

## R-20. Visual identity

The finished interface should have recognizable product character through deliberate choices in:

- palette
- typography
- composition
- scale
- spacing
- imagery
- iconography
- motion
- repeated motif

Identity should come from coherent choices, not accumulated decoration.

## R-21. Theme choice

Use the theme that fits the product, context, and audience.

Dark is not automatically more technical or premium.

If both themes are useful and in scope, implement a complete toggle rather than shipping one unfinished mode.

## R-29. Palette discipline

As a default discipline, keep the active product palette around:

- 2 to 3 core colors
- 1 accent
- neutrals as needed

More colors are acceptable when a real design system, data visualization need, or product domain requires them.

Do not create color variety merely to make cards feel different.

## R-30. Do not clone popular products

Do not silently make every product look like Linear, Vercel, Stripe, Notion, Apple, or another dominant reference.

References may inform principles. They should not erase the product's own identity.

If the user explicitly asks for a specific reference, adapt the relevant qualities without blindly copying the full visual identity.

## R-31. Every major decision needs a reason

Before finishing, confirm a concise reason exists for major choices in:

- color
- typography
- layout
- spacing
- card usage
- icons
- imagery
- illustration
- motion
- navigation

If the reason is only "looks modern", reconsider it.

---

# 6. UI-Specific Anti-Slop

## Visual and color warnings

Watch for:

- generic blue-purple gradients
- excessive glass
- excessive border radius
- soft floating shadows everywhere
- glow everywhere
- decorative grid backgrounds
- unjustified dark mode
- too many palette colors
- accent color applied to everything
- sterile white-card-on-grey-canvas sameness

The fix is not to ban these techniques. Reduce them to purposeful use and strengthen product identity.

## Layout and component warnings

Watch for:

- monotonous template sections
- copied feature-card structures
- bento grid used because it is fashionable
- mathematically uniform spacing with no hierarchy
- exactly three steps by habit
- fake "Trusted by" bars
- artificial "Most popular" pricing cards
- product demos that show no real product
- generic four-column footers
- identical composition rhythm across every section

## Decorative warnings

Watch for:

- generic AI-flavored icons
- icon libraries used as visual identity
- decorative emoji in professional UI without reason
- arrows on every button
- colored left stripes on every callout
- capsule badges everywhere
- small eyebrow badge directly above the main headline
- decorative status dots that communicate no status
- fashionable type selected without product rationale
- fake terminal windows
- unrelated illustrations

## Structural and flow warnings

Never ship:

- dead navigation
- dead buttons
- fake controls
- sections created only because a template expects them
- screens full of filler content

## Dashboard and app warnings

Do not automatically generate:

- sidebar + topbar + row of four stat cards + generic chart + recent activity table
- invented KPI values
- fake activity streams
- charts that answer no user question
- generic table columns unrelated to the workflow
- filler rows made to look real
- empty/loading states made only from vague skeletons without useful context

A dashboard should answer specific operational questions.

Every chart must have a question it exists to answer.

Every table column must help a real task.

## Motion warnings

Avoid:

- endless pulsing
- floating decorative objects
- multiple animation systems stacked together
- motion that delays the user's task

Prefer short, state-driven, interruptible motion.

---

# 7. Copywriting Anti-Slop

## Tone and voice

Avoid empty AI vocabulary and inflated significance.

Do not claim something is transformative, groundbreaking, essential, unprecedented, or industry-defining unless evidence and context support the statement.

Avoid fake social proof and vague attribution such as:

- experts say
- many users believe
- studies show
- industry leaders agree

Name the evidence or remove the claim.

Avoid fake-candid openings such as:

- Honestly...
- Let's be real...
- Here's the thing...

Avoid meta signposting that announces obvious writing moves such as:

- Let's dive in
- In this section, we will explore
- Here's what you need to know

Use direct prose instead.

Avoid unnecessary ALL CAPS emphasis.

Prefer clear actors over vague passive constructions when responsibility matters.

Do not make inanimate products sound human unless the brand voice deliberately uses that device.

## Rhythm and structure

Do not overuse:

- forced groups of three
- repeated negative parallelism
- slogan-like aphorisms
- dramatic one-sentence fragments
- synonym cycling to avoid repeating the correct term
- fake ranges such as "from startups to enterprises" when no real scope is established

Natural repetition is often better than artificial synonym variety.

## Honesty and evidence

Never fabricate specifics to make prose sound credible.

Do not fill unknown product gaps with plausible assumptions presented as facts.

Avoid generic positive endings that say nothing, such as "This makes it the perfect solution for everyone."

State the actual conclusion supported by the available information.

## Markdown and prose hygiene

Avoid:

- em dashes in agent-generated product copy
- bolding half of every paragraph
- quotation marks used only for emphasis
- dense lists where each bullet starts with a mini heading and colon unless that structure genuinely improves scanning
- emoji headings by default
- filler phrases
- excessive hedging

Preserve human irregularity when it reflects the intended voice. Do not polish every sentence into identical corporate cadence.

---

# 8. Human and Accessibility Rules

## Contrast

Check all foreground-background combinations, including:

- text over images
- text over gradients
- disabled-looking text that still needs to be read
- icons and control boundaries
- status indicators

Do not assume a color is accessible because it looks fine on one monitor.

## Keyboard

Verify:

- all controls can be reached
- visual order and tab order make sense
- focus never disappears
- menus, dialogs, accordions, tabs, and custom controls are keyboard operable
- no mouse-only critical action exists

## Focus and feedback

Focus state must be visible.

Do not communicate success, warning, selected state, or error by color alone.

Use combinations such as text, icon, border, shape, or position where appropriate.

## Zoom and text resizing

Content should remain usable when text is enlarged substantially, ideally through 200 percent browser zoom or equivalent text scaling.

Do not clip critical text because a container has fixed height.

## Forms on mobile

Ensure focused inputs remain visible when the mobile keyboard appears.

Reserve enough scroll space around the active field and submit action.

---

# 9. Responsive and Mobile Rules

## Breakpoints

Do not design only desktop and phone while ignoring everything between.

Create responsive states based on where the layout stops working naturally.

Avoid device-name breakpoints as the sole rationale.

Mobile considerations should influence the component structure from the beginning.

## Scale and sizing

Do not keep desktop typography, section padding, gaps, and hero heights unchanged on small screens.

Prefer fluid sizing where appropriate.

Be cautious with fixed pixel typography and fixed-height sections.

Use dynamic viewport units when true viewport-height behavior is required.

## Grids

Multi-column grids should collapse or reorganize before columns become cramped.

Avoid fixed-width tracks that force overflow.

Do not force a 12-column desktop mental model onto simple phone layouts.

## Overflow

No accidental horizontal scroll.

Contain or reflow:

- wide tables
- code blocks
- long unbroken text
- media
- fixed-width children

Do not hide broken layout with `overflow: hidden` when that clips useful content.

## Touch targets

Interactive controls should provide a practical touch area around 44 x 44 px.

Leave enough space between adjacent targets to reduce accidental taps.

## Hover

Critical information and actions cannot depend on hover alone.

Provide tap, focus, click, or persistent alternatives.

## Mobile navigation

Do not squeeze a desktop navigation row into a phone.

Use a mobile pattern appropriate to the information architecture.

If using a menu icon, keep its purpose discoverable.

Fixed bottom navigation must reserve content space and respect safe areas.

Sticky navigation should not consume a disproportionate part of the viewport.

---

# 10. Code Comment Hygiene

This section applies when writing or editing code comments.

Do not modify executable code merely to satisfy comment-cleanup rules.

## Remove comments that add nothing

Avoid:

- decorative separator banners
- ALL CAPS section comments
- comments that restate the next line
- step-by-step workflow narration
- labels such as `Main logic`, `Helper`, or `Core logic`
- vague TODOs such as `TODO: improve this`
- JSDoc that merely echoes the function signature
- decorative emoji
- `end if` or `end function` markers

## Preserve comments that explain something non-obvious

Keep concise comments about:

- business rules
- architecture decisions
- security constraints
- performance tradeoffs
- concurrency behavior
- protocols
- API contracts
- workarounds
- edge cases
- assumptions
- legal or licensing requirements

Good comments explain why, constraints, or surprising behavior.

They do not narrate what obvious code already says.

## Comment voice

Prefer short, natural, sentence-case notes.

One comment per meaningful logical block is usually better than one comment per line.

Do not turn a useful one-line constraint into a paragraph.

---

# 11. Functional Patterns

An interactive element should map to a real behavior such as:

- real route
- anchor to an existing section
- modal or dialog
- accordion
- tab state
- theme toggle
- mobile menu
- form submission
- validation feedback
- external action
- download
- copy action
- data mutation

If an element has no meaningful behavior, remove it or present it clearly as unavailable.

---

# 12. Delivery Gate

Run this gate before final delivery of relevant work.

If something fails, fix it before calling the work complete.

## A. Hard Gate

All must pass:

- [ ] Generated copy contains no obvious AI filler or unnecessary em dash usage.
- [ ] Mobile layout has no horizontal overflow, collisions, or clipped content.
- [ ] No invented statistics or metrics exist.
- [ ] No fictional testimonials or people exist.
- [ ] Unknown assets are real, user-provided, or visibly marked placeholders.
- [ ] Every navigation item points to real content.
- [ ] Text contrast meets WCAG AA requirements.
- [ ] Every interactive-looking element has real behavior.
- [ ] Relevant data views include empty, loading, and error handling.
- [ ] FAQ content, if present, is product-specific.
- [ ] Keyboard navigation and visible focus work.
- [ ] Source files were edited directly, not via brittle string-patching scripts.
- [ ] Every shipped theme is complete.
- [ ] The project was run or built when execution was possible.
- [ ] Interactive controls were exercised or explicitly code-inspected when runtime testing was impossible.
- [ ] No fabricated security, compliance, performance, customer, or product claims exist.
- [ ] A design direction was used, or the work is explicitly treated as an undirected draft.
- [ ] Every realistic content element is real or honestly marked as a placeholder.

## B. Purpose Gate

For each technique that appears, verify there is a product-specific reason:

- [ ] gradient or strong color treatment
- [ ] iconography
- [ ] typography choice
- [ ] texture or patterned background
- [ ] arrows on CTAs
- [ ] badges or pills
- [ ] glassmorphism
- [ ] shadows
- [ ] glows
- [ ] card-based composition
- [ ] animation
- [ ] illustration

## C. Liveliness

All should be true:

- [ ] ENERGY / RHYTHM / MOTION are understood or explicitly declared for significant UI work.
- [ ] The visual result matches those dials.
- [ ] Each screen has a clear focal point.
- [ ] Whitespace creates structure.
- [ ] A deliberate accent exists without being everywhere.
- [ ] A recognizable identity motif or product-specific visual behavior exists.

## D. Craftsmanship and Quality

All should pass:

- [ ] No section exists only because a generic template expects it.
- [ ] Layout follows real product narrative and tasks.
- [ ] Card, spacing, radius, color, and typography systems are coherent.
- [ ] CTAs describe real actions.
- [ ] Copy avoids unsupported buzzwords.
- [ ] The interface has its own identity rather than silently cloning a popular product.
- [ ] Major decisions have concise reasons.
- [ ] Charts answer actual questions.
- [ ] Table columns support actual tasks.
- [ ] Responsive states feel intentionally composed.
- [ ] Accessibility survives every shipped theme.

## E. Mobile Supplement

- [ ] Layout becomes a true mobile composition, not a squeezed desktop.
- [ ] Intermediate widths are handled.
- [ ] Typography and spacing scale appropriately.
- [ ] Grids stack or reflow before collision.
- [ ] No accidental horizontal scrolling exists.
- [ ] Touch targets are practical and separated.
- [ ] Hover-only behavior has another interaction path.
- [ ] Mobile navigation is intentionally designed.
- [ ] Fixed navigation never covers content.

## F. Code Comment Supplement

- [ ] Every comment adds information the code does not already show.
- [ ] No decorative banners or loud section markers remain.
- [ ] No obvious-code narration remains.
- [ ] No generic workflow narration remains.
- [ ] TODOs are specific and actionable.
- [ ] Useful constraints, edge cases, and rationale remain documented.
- [ ] Comment voice is short and natural.

---

# 13. Delivery Notes for the Agent

When finishing a significant UI implementation, provide a compact verification summary.

Example structure:

```text
Anti-Slop verification: PASS
Direction: ENERGY 2 / RHYTHM 2 / MOTION 1
Build: PASS
Console: PASS
Mobile: PASS at tested widths
Keyboard: PASS
Contrast: PASS for checked combinations
Interactions: PASS, <brief list of tested controls>
Placeholders: <none or list>
Known limitations: <none or list>
```

Do not claim a check was performed when it was not.

The purpose of the report is evidence, not ceremony.

---

# 14. Suggested Project Integration

Place this file at:

```text
/project-root/ANTISLOP.md
```

Recommended companion file:

```text
/project-root/DESIGN.md
```

Add this instruction to the project's agent entry file such as `AGENTS.md`, `CLAUDE.md`, or `GEMINI.md`:

```md
## Anti-Slop
For UI, web, product copy, responsive layout, accessibility, or code-comment work, read `ANTISLOP.md` before implementation.
Read `DESIGN.md` first when it exists. `DESIGN.md` provides product direction. `ANTISLOP.md` acts as the quality filter.
Use Anti-Slop DURING implementation by default. If the task explicitly asks for an audit of existing work, use AFTER mode.
Run the Delivery Gate before final delivery.
```

---

# 15. Final Principle

Do not make the product look "designed by AI".

Do not solve that problem by making everything bland.

Build the interface around the real product, real users, real content, and real constraints. Give every major choice a reason. Make every visible control work. Verify the result before delivery.
