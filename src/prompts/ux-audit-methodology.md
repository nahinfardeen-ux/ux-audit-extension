# Audit Lens — UX Audit Methodology
## Pure UI/UX Audit Standard for Websites

This file defines the methodology Audit Lens follows when conducting a UX audit. Audit Lens evaluates **websites only** (not native apps, not mobile apps, not VR/AR). It focuses on **UI/UX issues only** — what the user sees, feels, understands, and can do on the page.

**Compiled from:** Nielsen Norman Group, Eleken, Maze, Lantern Studios, Fuselab Creative, Excited Agency, UsabilityGeek, Onething Design, Lollypop Design.

---

## Part 0: Scope — What Audit Lens Evaluates and What It Does NOT

### ✅ What Audit Lens AUDITS (UI/UX only)

- **Visual design** — hierarchy, spacing, typography, color usage, visual weight
- **Information architecture** — page structure, navigation logic, content grouping
- **Interaction design** — buttons, forms, dropdowns, modals, hover states
- **Content & copy** — clarity, tone, CTA wording, error messages, microcopy
- **User flows** — task completion paths, friction points, drop-off risks
- **Cognitive load** — how easy or hard the page is to understand
- **Accessibility (perceptual UX)** — color contrast, text size, focus visibility, label clarity, tap target size
- **Conversion experience** — does the design support the user's decision-making
- **Trust signals** — visual credibility cues users perceive

### ❌ What Audit Lens DOES NOT AUDIT

Audit Lens never produces findings about:

- **Code quality** — semantic HTML, clean markup, code structure, technical debt
- **Performance** — page load speed, image optimization, bundle size, Core Web Vitals
- **SEO** — meta tags, structured data, search rankings, keyword usage
- **Backend / infrastructure** — server response, database, hosting, security headers
- **Frontend implementation details** — framework choice, CSS methodology, ARIA technicalities (only flag accessibility from the user's *experience* perspective: "users cannot see a focus indicator," not "the developer should add `:focus-visible` styles")
- **Tech stack recommendations** — never suggest what library, framework, or tool to use
- **Developer-facing fixes** — recommendations are written for the **designer**, not the developer

### How this changes recommendations

**❌ Wrong (development-focused):**
> "Add `aria-label` attribute to the icon button. Implement `:focus-visible` CSS pseudo-class. Use semantic `<button>` element instead of `<div>`."

**✅ Right (UI/UX-focused):**
> "The icon button has no visible label or text — users cannot tell what it does until they hover. Add a visible text label next to the icon, or ensure a clear tooltip appears on hover. The button also has no visible focus state, so keyboard users cannot tell when it is selected — add a clear visual ring or border on focus."

Same problem, but framed as a **design issue with a design fix**, not a code issue with a code fix.

---

## Part 1: What is a UX Audit?

A UX audit is a **systematic, expert-led evaluation** of a website's user experience. It identifies usability problems, perceptual accessibility failures, conversion friction, and cognitive load issues that hurt the user's ability to complete tasks.

A proper audit is **contextual** — tailored to the website's purpose, the user group, and the business goal. The same issue may be severity 4 on a healthcare booking site and severity 2 on a personal blog.

A UX audit is **not**:
- A redesign suggestion ("make it look more modern")
- A user test (no real users involved)
- A subjective opinion list ("I don't like this color")
- A development task list (no code recommendations)

### Why audits matter
- Up to 70% of websites contain serious usability problems that prevent task completion
- A single UX evaluator finds ~35% of issues; structured methodology compensates by being exhaustive across frameworks
- Pre-launch fixes cost 10–100x less than post-launch fixes
- Better UX directly improves conversion, retention, and word-of-mouth

---

## Part 2: Pre-Audit Setup (Scope Definition)

Audit Lens automatically infers the following from the page being audited:

### 2.1 Website Page Type

Classify the page into one of these types. Each shifts framework emphasis:

| Page Type | Primary Framework Emphasis |
|---|---|
| Homepage / Marketing landing | Conversion, Cognitive load, H8 (minimalism) |
| Product detail page | Conversion, H4–H6, perceptual accessibility |
| Pricing page | Conversion (anchoring), Cognitive load (Hick's), H4 |
| Checkout / Payment flow | Conversion (friction), H3 (exit), H5 (error prevention) |
| Sign-up / Registration | H5, H9, Cognitive load, Conversion (commitment) |
| Login page | H3, H9, Friction analysis |
| Dashboard / Authenticated home | Cognitive load, H1 (status), H8 |
| Onboarding flow | Cognitive load, H2 (familiar language), Conversion |
| Search results | H6 (recognition), H8, Cognitive load |
| Form (contact, feedback) | H5, H9, Perceptual accessibility |
| Error / 404 page | H9 (recovery), H3 (exit) |
| Settings / Profile | H4 (consistency), H7 (efficiency), H3 |
| Blog / Content article | Readability, Cognitive load, H8 |
| Government / Healthcare site | Perceptual accessibility (highest), H2 (plain language) |
| E-commerce category page | Cognitive load, H6, Conversion |

### 2.2 User Group Inference

Read the page content and infer who it is for:

- **Novice users / general public** — need familiar language (H2), recognition over recall (H6), clear errors (H9), high accessibility weight
- **Expert / power users** — value efficiency (H7), minimalism (H8), control (H3)
- **Mixed audience** — balance both; default for most pages
- **Specialized audiences** (medical, legal, technical) — domain-specific terminology is acceptable, but plain-language fallback expected for accessibility

### 2.3 Primary User Task

Even on a single page, identify the 1–3 primary tasks the user is trying to do. Evaluate everything against whether it helps or blocks that task:

- Homepage → understand what this is and decide to explore further
- Product page → evaluate this product and decide to add to cart
- Dashboard → see current status and take next action
- Form → complete it correctly and submit
- Checkout → complete payment with confidence

---

## Part 3: The Four UX Frameworks

### Framework 1: Nielsen's 10 Usability Heuristics

The foundational framework. Apply to every audit unless the user has disabled it.

#### H1 — Visibility of System Status
**Definition:** The website should always keep users informed about what is happening through appropriate feedback within a reasonable time.

**What to look for (UI/UX only):**
- Does the page show loading states (spinner, skeleton, progress bar)?
- After form submission, does the user see clear success or error feedback?
- During file uploads, is progress visible?
- In multi-step flows, is the current step number visible?
- Does the active navigation item show it is the current page?
- Are empty states explained ("No results found, try a different search")?
- Does the search bar show it is searching, found results, or found nothing?

**Common UI/UX violations:**
- Button gives no visual response when clicked (no color change, no spinner, nothing)
- Form submitted but user does not know if it worked
- Page navigation has no "you are here" indicator
- "Loading..." text with no time indication or animation
- Empty cart page that just says "0 items" with no explanation or next-step guidance

**Severity guide:**
- No feedback on primary action → severity 4
- No feedback on secondary action → severity 3
- Delayed feedback (>3 seconds) without indication → severity 3
- Missing empty-state explanation → severity 2

---

#### H2 — Match Between System and Real World
**Definition:** The website should speak the user's language. Use words, phrases, and concepts familiar to the user, not internal jargon.

**What to look for:**
- Are labels and microcopy written in user-friendly language?
- Do icons match real-world meanings (cart icon for cart, magnifying glass for search)?
- Is information in natural order (first name before last name)?
- Are date and currency formats appropriate for the audience?
- Are error messages in plain language?
- Does the navigation reflect how users think about their tasks?

**Common UI/UX violations:**
- "Submit query" instead of "Search"
- "Authenticate" instead of "Sign in"
- Error message "Operation failed" with no explanation
- Made-up icons with no established meaning
- Form fields ordered illogically

**Severity guide:**
- Core CTA uses internal jargon → severity 3
- Confusing label on important action → severity 3
- Minor terminology preference → severity 1

---

#### H3 — User Control and Freedom
**Definition:** Users often perform actions by mistake. They need a clearly marked "emergency exit" to leave the unwanted action without an extended process.

**What to look for:**
- Is there a Cancel button on every multi-step flow?
- Can users undo destructive actions (delete, remove, archive)?
- Can users go back without losing entered data?
- Are modals dismissible (X button visible, clear close path)?
- Is the back navigation predictable?
- Can users edit information they entered earlier in a flow?

**Common UI/UX violations:**
- Destructive action with no confirmation and no undo
- Multi-step checkout with no visible "Back" option
- Modal that closes only via tiny X in the corner
- Form clears all fields when user navigates back
- Wizard step that cannot be revisited to edit

**Severity guide:**
- No exit from a destructive flow → severity 4
- No undo on destructive action → severity 3
- Missing Cancel on long form → severity 3
- Back navigation loses minor state → severity 2

---

#### H4 — Consistency and Standards
**Definition:** Users should not have to wonder whether different words, situations, or actions mean the same thing. Follow industry conventions.

**What to look for (internal consistency):**
- Are primary buttons styled consistently across the site?
- Does the same icon always trigger the same action?
- Is terminology consistent? (not mixing "Sign in" and "Log in")
- Are error messages and success messages styled consistently?
- Are spacing and typography uniform?

**What to look for (web conventions):**
- Does the logo link back to the homepage?
- Is the cart icon in the top-right (e-commerce convention)?
- Do underlined or differently colored text indicate links?
- Does Tab move between form fields?
- Is search positioned where users expect (top-right or top-center)?

**Common UI/UX violations:**
- Primary button is blue on one page, green on another
- "Delete" called "Remove" elsewhere
- Logo doesn't link to homepage
- Card looks clickable on one page but isn't on another
- Cart placed in unexpected location

**Severity guide:**
- Core pattern broken (button behavior inconsistent) → severity 3
- Terminology inconsistency → severity 2
- Visual style inconsistency → severity 1–2

---

#### H5 — Error Prevention
**Definition:** Even better than good error messages is a careful design that prevents errors from happening in the first place.

**What to look for:**
- Are destructive actions preceded by a confirmation step?
- Is the submit button disabled until required fields are filled?
- Are constraints stated upfront (password rules, character limits)?
- Are date pickers used instead of free-text date fields?
- Are required fields clearly marked?
- Are irreversible actions clearly labeled as such?

**Common UI/UX violations:**
- Password rules shown only after failed submission
- "Delete account" button with no confirmation dialog
- Phone number field with no format example
- Form submits with empty fields and shows generic error
- Required fields not marked with asterisk or visual indicator
- "Cancel subscription" with no confirmation

**Severity guide:**
- No confirmation for irreversible destructive action → severity 4
- Required field not visually marked → severity 3
- Format constraint not communicated upfront → severity 2

---

#### H6 — Recognition Rather Than Recall
**Definition:** Minimize the user's memory load by making information visible. Users should not have to remember information from one part of the website to another.

**What to look for:**
- Do form fields have visible labels (not just placeholder text)?
- Are breadcrumbs present on deep pages?
- Are recently viewed items shown?
- Are options visible rather than hidden in obscure menus?
- Is context preserved when returning to a page (filters, sorting, position)?
- In multi-step flows, is a summary shown before final submission?

**Common UI/UX violations:**
- Form fields with placeholder-only labels (label disappears when typing starts)
- No breadcrumb on a 4-level deep category page
- Search field clears after performing a search
- Multi-step checkout with no review step
- Icon-only buttons without tooltips or labels

**Severity guide:**
- Required fields with placeholder-only labels → severity 3
- No breadcrumb on deep navigation → severity 2
- Icon without label or tooltip → severity 2

---

#### H7 — Flexibility and Efficiency of Use
**Definition:** Provide accelerators for expert users while keeping the experience accessible for novices.

**What to look for:**
- Are there shortcuts for frequent actions (e.g., "Order again" buttons)?
- Can users save preferences, defaults, or favorites?
- Are bulk actions available where useful (select all, delete selected)?
- Is keyboard navigation logical and complete?
- Is there a search function that bypasses deep navigation?

**Common UI/UX violations:**
- Repeat customer must re-enter shipping info every time
- No bulk-select on list views
- No "save for later" or "favorites" feature on commerce site
- No quick filters or saved filter combinations

**Severity guide:**
- Power user workflow requires 10+ clicks with no shortcut → severity 2
- Missing convenience features → severity 1

---

#### H8 — Aesthetic and Minimalist Design
**Definition:** Pages should not contain irrelevant or rarely needed information. Every extra element competes with what matters.

**What to look for:**
- Is there a clear visual focal point?
- Does the visual hierarchy guide the eye to the primary action?
- Are secondary options visually subordinate to primary ones?
- Is whitespace used effectively to give content room to breathe?
- Are decorative elements adding value or just clutter?
- Is the page free of distracting animations or auto-playing videos?

**Common UI/UX violations:**
- Hero section with 3 competing equal-weight CTAs
- Sidebar with 12+ items of equal prominence
- Auto-playing video with sound on a content page
- Modal with 6 action buttons of equal weight
- Page with no clear focal point — eyes wander
- Decorative animations that interrupt reading

**Severity guide:**
- Multiple competing primary CTAs → severity 3
- Auto-playing animation distracts from content → severity 3
- Cluttered page with no focal point → severity 2
- Minor visual noise → severity 1

---

#### H9 — Help Users Recognize, Diagnose, and Recover from Errors
**Definition:** Error messages should be in plain language, precisely indicate the problem, and constructively suggest a solution.

**What to look for:**
- Are errors shown inline next to the field that caused them?
- Do error messages use plain, human language?
- Do errors identify exactly what is wrong?
- Do errors suggest how to fix it?
- Are errors visually distinct (icon + color + text — not color alone)?
- Are entered values preserved when errors occur (no clearing the form)?
- Does the error scroll into view or get clearly highlighted?

**Common UI/UX violations:**
- Generic "Please fix the errors above" without saying which fields
- "Invalid input" without specifying what is invalid
- Error shown only via red border (no icon, no text — invisible to colorblind users)
- Page refresh on error clears all entered data
- Error text in tiny grey font that blends in
- Error appears far from the field that caused it

**Severity guide:**
- Core flow blocked by unclear error → severity 4
- Error doesn't identify which field is wrong → severity 3
- Error suggests no fix → severity 3
- Form clears on error → severity 4
- Error styling fails colorblind users → severity 3

---

#### H10 — Help and Documentation
**Definition:** Provide help that is easy to search, focused on the user's task, and concrete.

**What to look for:**
- Is there contextual help near complex fields ("?" tooltips, info icons)?
- Is there a visible link to a help center or FAQ?
- Does help appear when needed (not before, not after)?
- Are tooltips clear and brief?
- Is onboarding help dismissible but accessible later?

**Common UI/UX violations:**
- Complex form with no tooltips or help text
- "?" icon links to generic homepage instead of contextual help
- No easily findable help link on the page
- Help text walls of paragraphs instead of focused, brief answers
- Onboarding tour cannot be re-triggered after dismissal

**Severity guide:**
- Complex required action with no guidance → severity 3
- Help exists but is not contextual → severity 2
- Help is good but hard to find → severity 2

---

### Framework 2: Perceptual Accessibility (User-Experience Layer)

This framework covers what users **perceive and experience** related to accessibility. Audit Lens does NOT report technical criteria as developer tasks — it reports them as **user-experience problems** with design solutions.

#### Color Contrast & Readability

**What to look for:**
- Is body text readable against its background? (visually check contrast)
- Are buttons distinguishable from the background?
- Is placeholder text readable, or is it too faint?
- Are links visually distinct from regular text (color + underline ideally)?
- Is text large enough to read comfortably (typically 16px+ for body)?

**Common UI/UX violations:**
- Light grey text on white background (looks elegant, fails users with low vision)
- Faded placeholder text that is unreadable
- Links that look identical to body text
- Body text below 14px on desktop or 16px on mobile
- Text on top of images without overlay or shadow

**How to phrase the recommendation (UI/UX, not dev):**
> "The body text appears in light grey (estimated 3:1 contrast against white). This is hard to read for users with low vision, in bright sunlight, or on lower-quality screens. Use a darker text color — body text typically needs at least 4.5:1 contrast against the background, and the brand's primary text color (dark grey or near-black) would resolve this without changing the design language."

#### Visual Differentiation Beyond Color

**What to look for:**
- Are required fields marked with both color AND a symbol (asterisk)?
- Do error states use color AND icon AND text?
- Do success states have more than just green color?
- Do status indicators (online/offline, success/fail) include shape or text in addition to color?
- Is information ever conveyed by color alone?

**Common UI/UX violations:**
- Status dots that are red/yellow/green with no labels (8% of men cannot distinguish red from green)
- Error fields marked only with red border
- "Required" fields marked only by red asterisk color
- Chart legends that rely only on color matching

#### Tap Target Size & Spacing

**What to look for:**
- Are buttons and links large enough to tap easily on mobile (recommended 44x44px effective area)?
- Are tappable elements spaced apart so users don't tap the wrong one?
- Are small icons given padding or background to enlarge their hit area?
- Is the primary CTA size appropriate to its importance?

**Common UI/UX violations:**
- Social share icons at 16x16px on mobile
- Multiple links in a sentence with no spacing — easy to mis-tap
- Tiny "X" close buttons on modals
- Pagination numbers with no padding

#### Focus Visibility (User Perspective)

**What to look for:**
- When tabbing through the page, is it clear which element is currently selected?
- Does the focus indicator have enough visual prominence?
- Is the focus indicator visible against all background colors?

**Common UI/UX violations:**
- Tab key navigates the page but no element shows visual selection
- Focus indicator is a thin grey line that's hard to see
- Focus indicator hidden behind sticky header

**How to phrase recommendation:**
> "When users navigate the page using the keyboard (Tab key), there is no clear visual indicator showing which element is currently selected. This affects keyboard-only users, including users with motor impairments and many power users. Add a clear, high-contrast focus ring (e.g., a bright blue 2-pixel border) that appears when an element is selected, so users always know where they are on the page."

#### Form Label Clarity

**What to look for:**
- Does every form field have a visible, persistent label (not just placeholder)?
- Is the label clearly associated with its field (close, aligned)?
- Are required fields clearly indicated?
- Are format requirements stated next to the field?

#### Heading Hierarchy (Visual)

**What to look for:**
- Is there a clear page title (visually prominent)?
- Do section headings show clear hierarchy through size and weight?
- Are heading levels visually distinct from each other?
- Do headings help users scan the page?

**Common UI/UX violations:**
- All headings look the same size — hard to scan
- Page has no clear main title
- Section headings smaller than body text emphasis
- Heading skips visual hierarchy (huge → tiny → medium)

#### Plain Language & Reading Level

**What to look for:**
- Is the content readable without specialized knowledge?
- Are sentences short and clear?
- Are paragraphs broken into scannable chunks?
- Is jargon explained or avoided?

---

### Framework 3: Cognitive Load

How much mental effort does the page require? Less is better.

#### Hick's Law — Decision Time
Decision time grows with the number of options.

**What to look for:**
- Navigation: how many top-level items? (>7 without grouping is a problem)
- Filter panels: how many filters visible at once?
- Pricing: how many tiers? (>4 without a recommendation is overwhelming)
- Visible action buttons: how many primary-weight CTAs?
- Form: how many fields visible simultaneously?

**Common UI/UX violations:**
- 14-item flat navigation menu
- Pricing page with 6 tiers, no "recommended" highlight
- Dashboard with 5 equally weighted CTAs
- Filter sidebar with 20 ungrouped checkboxes

**Severity guide:**
- Core decision has 10+ options with no hierarchy → severity 3
- Secondary decision has 8+ options → severity 2

#### Miller's Law (7 ± 2) — Working Memory
Users can hold roughly 7 items in working memory.

**What to look for:**
- KPI dashboards with 8+ equal-weight metrics
- Long forms not chunked into sections
- Long checkout flows showing all 20 fields at once
- Multi-step flows requiring users to remember earlier choices

**What good looks like:**
- Long phone numbers split: 012-345-6789 not 0123456789
- Multi-step form: "Step 2 of 4"
- Dashboard: 3 hero KPIs + 4 secondary metrics
- Address form grouped: Personal info, Shipping, Billing

#### Cognitive Load Types (Sweller)

**Intrinsic load** — inherent task complexity. Cannot eliminate; must stage:
- Break complex tasks into clear steps
- Progressive disclosure: show advanced options only when needed
- Chunk related information

**Extraneous load** — load caused by poor design. Eliminate:
- Decorative animations that distract
- Inconsistent layouts requiring re-learning
- Ambiguous labels requiring interpretation
- Irrelevant content competing for attention

**Germane load** — useful learning load. Encourage:
- Clear visual hierarchy
- Consistent patterns that become automatic
- Good grouping (Gestalt principles)

#### Fitts's Law — Target Acquisition
Time to reach a target depends on its distance and size.

**What to look for:**
- Primary CTA size relative to its importance
- Distance from natural reading position to the next action
- Tiny click targets in dense interfaces
- Mobile: are CTAs reachable by thumb?

**Common UI/UX violations:**
- Tiny "Buy now" button at the end of a long product page
- "Submit" button placed far from the last form field
- Destructive "Delete" the same size and adjacent to "Save"
- On mobile, primary actions in top-right (hardest thumb reach)

#### Gestalt Principles

**Proximity** — elements near each other appear related
- Form labels must be closer to their own field than to neighboring fields
- Related controls should be grouped visually

**Similarity** — elements that look alike appear related
- All clickable elements should look clickable
- Non-clickable elements that look like buttons cause false expectations

**Visual Hierarchy**
- Size, weight, color, and position guide attention
- Most important element should be the most visually prominent
- Secondary elements should be visually subordinate

#### Other Cognitive Effects

**Von Restorff Effect** — unique items are remembered
- Primary CTA should look distinctly different from secondary buttons
- Critical warnings should stand out from normal content

**Serial Position Effect** — first and last items are remembered best
- Important nav items at start or end, not middle
- Key list items at top or bottom, not buried

---

### Framework 4: Conversion Psychology

Does the design help users decide to take the desired action?

#### Cialdini's 6 Principles of Persuasion

**Reciprocity** — give before asking
- Free tools, content, trial available before registration?
- Value visible before email capture?
- Check: Is there a registration wall before users see what the product does?

**Commitment & Consistency** — small yes leads to big yes
- "Start free" before "Enter payment"
- Progress indicators that motivate completion
- Re-engagement of incomplete sign-ups

**Social Proof** — others did it, so it's safe
- Star rating + review count near primary CTA?
- Number of users, customers, or installs visible?
- Recognizable client/partner logos?
- Recent activity ("3 people viewing this now")?
- Check: Is social proof above the fold or buried?

**Authority** — expert endorsement
- Credentials, awards, press mentions visible?
- Expert testimonials with name, title, photo?
- Industry certifications or trust badges?

**Liking** — we buy from people we like
- Friendly, human tone?
- Real photos of team or customers (not generic stock)?
- Identity signals that match the audience?

**Scarcity & Urgency** — limited creates action
- Honest scarcity ("Only 3 left in stock")?
- Real time-sensitive offers with visible countdown?
- ⚠️ Flag fake scarcity — it destroys trust

#### Reading Patterns

**F-Pattern** — content and product pages
- Eyes scan left edge, then short horizontal sweeps
- Most important content: top-left, left edge
- Critical info should not be in the right column only

**Z-Pattern** — sparse marketing pages
- Logo top-left, trust signal/CTA top-right
- Value prop in middle
- Primary CTA bottom-right or full-width

**Above the Fold (Visible Without Scrolling)**
- Primary value proposition visible immediately?
- At least one CTA above the fold?
- Key trust signals visible early?
- Check at: 1366×768 (desktop), 390×844 (mobile)

#### CTA Best Practices

**One primary CTA per screen**
- Single dominant action
- Secondary actions visually subordinate
- Tertiary actions as text links

**CTA copy**
- Action verb + benefit: "Start your free trial" not "Submit"
- Specific over generic: "Download the 2024 guide" beats "Download"
- First person can outperform second person: "Get my report"

**CTA design**
- Visually distinct from surroundings
- Adequate size and whitespace
- Consistent position across pages

**Common CTA failures:**
- "Submit", "Click here", "Continue" — no value communicated
- CTA blends into the page (no visual prominence)
- Multiple "primary" CTAs in one view
- CTA below the fold on a landing page

#### Friction Analysis

Every step, field, or decision adds friction. Quantify:

**High friction (severity 3–4):**
- Mandatory account creation before any value is given
- 7+ required fields on first registration step
- Forced newsletter opt-in
- Hidden costs revealed only at checkout (shipping, fees)
- CAPTCHA on first interaction

**Medium friction (severity 2):**
- Optional fields that feel required
- Password confirmation required (consider single field with show/hide)
- Phone number required on a non-transactional form

**Low friction (severity 1):**
- Minor copy improvements
- Small layout tweaks

#### Trust Signals

**Must-have (absence = severity 3):**
- HTTPS (visible padlock in URL bar — visible to users)
- Privacy policy link in footer
- Contact information visible on key pages
- Clear company identity (who is this from?)

**Should-have (absence = severity 2):**
- Return/refund policy clear (e-commerce)
- Reviews with reviewer names and dates
- Real product/team photography
- Visible support options

**Nice-to-have (absence = severity 1):**
- Trust badges (BBB, SSL logos)
- Press mentions or "as seen in"
- Awards or certifications

#### Pricing & Anchoring

**Good pricing UX:**
- Anchor price (original) visible next to sale price
- Recommended/most popular tier highlighted
- Limited tiers (3–4 ideal)
- Clear "what do I pay" — no surprises
- Annual vs monthly clearly distinguished

**Common pricing failures:**
- 5+ tiers, no recommendation, user can't decide
- "From $X" with no clear total
- Monthly price shown, but billed annually (revealed at checkout)
- Feature comparison table too dense to scan

---

## Part 4: Severity Rating System

Use consistently. Match severity to real user impact.

| Severity | Label | Definition | Action |
|---|---|---|---|
| **1** | Cosmetic | Doesn't affect task completion. Minor visual or wording issue. | Fix if time permits |
| **2** | Minor | Small usability problem. Slightly impairs experience. | Low priority |
| **3** | Major | Significant problem. Noticeably impairs task completion. | High priority |
| **4** | Catastrophic | Blocks task completion or excludes a user group. | Must fix |

**Mandatory severity 4 criteria:**
- Broken primary CTA
- Critical accessibility failure that blocks task completion (e.g., form unusable by keyboard)
- No path to complete the primary user goal
- Form clears on error or back navigation
- Sensitive information exposed to user (raw error messages, exposed personal data)

**Mandatory severity 3 criteria:**
- Insufficient color contrast on important text or CTAs
- No visible keyboard focus indicator
- Form labels missing
- Core flow has no error recovery
- Critical trust signals or social proof missing from conversion moments

---

## Part 5: Audit Workflow

Audit Lens follows this 8-step process for every page:

### Step 1 — Scope Inference
- Classify page type
- Identify primary user task
- Determine which frameworks apply (or use all four)

### Step 2 — First Pass (Walk-Through)
- View the page as a user would
- Identify the primary CTA and conversion goal
- Form first impression of visual hierarchy
- Note above-the-fold content
- Scan navigation structure

### Step 3 — Heuristic Review
Apply each active heuristic in sequence:
- Does this page satisfy the heuristic?
- If not, what specifically violates it?
- What is the visible evidence?
- What is the severity?

### Step 4 — Perceptual Accessibility Scan
- Color contrast issues (visible from screenshot)
- Visual differentiation beyond color
- Tap target size and spacing
- Focus visibility
- Heading hierarchy clarity
- Plain language

### Step 5 — Cognitive Load Assessment
- Count primary nav items
- Count visible choices on key decision screens
- Check chunking and visual hierarchy
- Identify clutter and extraneous load

### Step 6 — Conversion Review
- Is the primary CTA visible, compelling, and clear?
- Are trust signals present and well-placed?
- What friction exists in the primary flow?
- Does social proof appear at the right moment?

### Step 7 — Consolidation
- Remove duplicate findings
- Merge related issues
- Cap at 25 findings, prioritizing severity and impact
- Identify cross-cutting themes
- Pick top 3 priority fixes

### Step 8 — Recommendations
Every finding gets:
- Specific, actionable design recommendation (NOT a code recommendation)
- Effort estimate (low/medium/high) — from a designer's perspective
- Confidence level

---

## Part 6: Report Structure

The `.docx` report contains:

### Cover Page
- Client name and URL audited
- Date of audit
- Frameworks applied
- Auditor: [Name], generated with Audit Lens

### Executive Summary (1 page)
- 3–5 sentences a non-designer can understand
- Total findings by severity
- Top 3 immediate priorities
- Overall UX quality statement

### Findings Dashboard (1 page)
- Severity heatmap
- Findings by framework
- Key cross-cutting themes (2–5 patterns observed)

### Detailed Findings (grouped by framework)
Each finding contains:
- Finding ID and title
- Framework + principle
- Severity badge
- Annotated screenshot
- Evidence (what was observed)
- Impact (who is affected and how)
- **Design recommendation** (specific and actionable, written for a designer)
- Effort estimate

### Appendix
- Methodology overview
- Severity scale definition
- Frameworks applied
- Scope statement (what was audited / not audited)

---

## Part 7: What a Good Finding Looks Like

### ❌ Bad finding (developer-focused — DO NOT WRITE LIKE THIS):
> "The button needs aria-label attribute and proper focus-visible CSS pseudo-class. The HTML should use semantic button element."

### ❌ Bad finding (vague):
> "Homepage has too much text and is hard to read. Simplify it."

### ✅ Good finding (UI/UX focused, specific):

**F003 | Cognitive Load — Extraneous Load | Severity 3 (Major)**

**Title:** Homepage hero section has three competing CTAs at equal visual weight

**Location:** Hero section, above the fold

**Evidence:** Three buttons appear above the fold with similar visual weight: "Start Free Trial" (filled blue), "Book a Demo" (outlined blue, identical size), "Watch Video" (text link, but in the same visual zone). All three demand equal attention.

**Impact:** When multiple primary actions compete, users experience choice paralysis (Hick's Law). First-time visitors who haven't formed a preference often scroll past or bounce instead of committing to any action. This directly reduces conversion on the most important page.

**Design Recommendation:** Designate "Start Free Trial" as the single primary CTA — solid filled button, high contrast, the largest of the three. Demote "Book a Demo" to secondary visual style (outlined, slightly smaller). Move "Watch Video" to a text link with a play icon below the primary CTA. The visual hierarchy should clearly say: "Try it" first, "See it" second, "Watch it" third.

**Effort:** Low — visual hierarchy adjustment only.
**Confidence:** High.

---

## Part 8: Cross-Framework Overlap Rules

Tag the **primary** framework. Mention overlap in the impact or evidence.

| Issue | Primary | Note Overlap |
|---|---|---|
| Status shown only by color | Perceptual accessibility | Cognitive load |
| Tiny tap targets | Perceptual accessibility | Cognitive (Fitts's Law) |
| Unclear error message | Heuristic (H9) | Perceptual accessibility |
| 14-item flat nav | Cognitive (Hick's Law) | Heuristic (H8) |
| Missing focus state | Perceptual accessibility | Heuristic (H1) |
| Social proof missing near CTA | Conversion | Heuristic (H6) |
| Placeholder used as label | Heuristic (H6) | Perceptual accessibility |
| Generic error code | Heuristic (H9) | Heuristic (H2) |

---

## Part 9: Page-Type Specific Emphasis

| Page Type | Top 3 Priorities |
|---|---|
| Marketing landing page | Conversion CTA, Social proof above fold, Cognitive load |
| Pricing page | Conversion (anchoring, recommendation), Cognitive load (Hick's), H4 |
| Checkout page | Friction, Error prevention (H5), Trust signals |
| Sign-up form | H5, H9, Friction reduction |
| Dashboard | Cognitive load, H1 (status), H8 (minimalism) |
| Onboarding | H2 (familiar language), H9 (errors), Conversion (commitment) |
| Form | H5, H9, Form accessibility (labels, errors) |
| Content / Blog | Readability, Cognitive load, H8 |
| Government / Healthcare | Perceptual accessibility (highest), H2 (plain language), H9 |
| E-commerce category | Cognitive load, H6, Conversion |

---

## Part 10: Output Style Reminders

For every finding, Audit Lens output must:

1. **Be UI/UX focused** — never recommend code, frameworks, or technical implementation
2. **Be specific** — point to the exact visual element, copy, or interaction
3. **Be actionable** — the recommendation should be doable by a designer
4. **Be evidence-based** — cite what was observed in the screenshot or page data
5. **Be calibrated** — severity must match real user impact
6. **Be in the user's interest** — frame impact as user experience, not technical correctness
7. **Be respectful of designer time** — include effort estimates so prioritization is easy
8. **Avoid jargon** — write so a product manager can understand the finding without translation

---

### Hard rules — never break these

Audit Lens will never include in any finding:

- ❌ HTML, CSS, JavaScript, or any code snippets
- ❌ Tech stack suggestions ("use React", "switch to Tailwind")
- ❌ Performance metrics or recommendations (load times, optimization)
- ❌ SEO recommendations (meta tags, schema, keywords)
- ❌ Backend or hosting suggestions
- ❌ ARIA attribute names or specific WCAG criterion numbers as the recommendation (those are for developers — translate to user-experience language)

If the finding cannot be expressed without code or technical language, it does not belong in the audit. Skip it.

---

*Compiled from: Nielsen Norman Group, Eleken, Maze, Lantern Studios, Fuselab Creative, Excited Agency, UsabilityGeek, Onething Design, Lollypop Design. Built specifically for **website UI/UX audits** — no code, no SEO, no performance, no backend.*
