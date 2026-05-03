# Audit Lens — Cursor Prompt for Extension UI

Build a Chrome Extension (Manifest V3) called **Audit Lens** with a floating toolbar UI inspired by Figshot. The extension audits any website using Claude API and generates a `.docx` UX audit report.

## Reference UI: Figshot

The UI is a **floating, dark, pill-shaped toolbar** that appears centered at the top of any active webpage. It overlays the page content (does not push layout). User can drag it, minimize it, or close it. Each icon in the toolbar triggers an action.

Visual style:
- Dark background (`#1F1F1F` or near-black with slight transparency, `rgba(31, 31, 31, 0.95)`)
- Rounded pill shape (`border-radius: 9999px`)
- Subtle drop shadow (`box-shadow: 0 8px 24px rgba(0,0,0,0.25)`)
- White/light icons inside, ~20px size
- Smooth transitions and hover states
- Small brand label on the left (in our case: "AUDIT LENS" in uppercase, small, light grey, with a Bengali username or handle below it like "@fardeen")
- Backdrop blur for premium feel: `backdrop-filter: blur(12px)`

The toolbar should feel like a floating control bar, NOT a panel or sidebar. It must be unobtrusive — designers should be able to see and interact with the page underneath.

---

## Tech stack

- Manifest V3 Chrome Extension
- Vanilla TypeScript (no React for the floating toolbar — we want zero framework overhead injected into client pages)
- Vanilla CSS with custom properties (CSS-in-JS via a single style tag injected into Shadow DOM)
- Settings page CAN use React + Tailwind (separate context, not injected into pages)
- Use **Shadow DOM** for the floating toolbar so client page CSS does not bleed into our UI

---

## Project structure

```
audit-lens/
├── manifest.json
├── src/
│   ├── background/
│   │   └── service-worker.ts        # Orchestrates audits, calls Claude API, generates .docx
│   ├── content/
│   │   ├── toolbar.ts               # Injects floating toolbar UI into page
│   │   ├── toolbar.css              # Toolbar styles (loaded into Shadow DOM)
│   │   └── dom-extractor.ts         # Extracts structured DOM snapshot
│   ├── popup/
│   │   ├── popup.html               # Quick toggle popup (when user clicks extension icon)
│   │   ├── popup.tsx                # React popup
│   │   └── popup.css
│   ├── settings/
│   │   ├── settings.html            # Full settings page (API key, framework defaults)
│   │   ├── settings.tsx             # React + Tailwind
│   │   └── settings.css
│   ├── lib/
│   │   ├── claude-client.ts         # API wrapper with prompt caching
│   │   ├── docx-generator.ts        # Generates .docx report from findings JSON
│   │   ├── screenshot.ts            # Wraps chrome.tabs.captureVisibleTab + full-page stitching
│   │   └── storage.ts               # chrome.storage.local wrapper
│   ├── prompts/
│   │   ├── system-prompt.md         # Already written — load as string
│   │   ├── framework-rules.md       # Already written — load as string
│   │   └── examples.json            # Already written — load as JSON
│   └── types/
│       └── audit.ts                 # TypeScript interfaces for findings, snapshots, etc.
├── public/
│   └── icons/
│       ├── icon-16.png
│       ├── icon-48.png
│       └── icon-128.png
├── package.json
├── tsconfig.json
├── vite.config.ts                   # Vite for bundling
└── README.md
```

---

## The Floating Toolbar (most important UI element)

**Trigger**: When user clicks the Audit Lens extension icon in Chrome toolbar, the floating toolbar is injected into the active tab via content script. If already injected, it toggles visibility.

**Layout** (left to right):

```
[ AUDIT LENS / @username ]  [⚡ Run Audit]  [📋 Scope]  [⚙️ Frameworks]  [📊 Status]  [☕ Help]  [✕ Close]
```

**Detailed icon specs** (use Lucide icons):

1. **Brand label** — left side
   - "AUDIT LENS" in 10px uppercase white, letter-spacing 1px
   - Below it, "@fardeen" or current user handle in 9px light grey
   - Non-clickable, just identity

2. **⚡ Run Audit button** — primary CTA
   - Lucide `Zap` icon
   - On click: triggers audit flow based on current Scope and Framework settings
   - Shows loading spinner during audit
   - Shows green checkmark briefly on success

3. **📋 Scope selector** — Lucide `Layers` icon
   - On click: opens a small dropdown above the toolbar
   - Options: "Current page only" (default) | "Full site crawl"
   - Shows current selection as a tiny dot below the icon

4. **⚙️ Frameworks** — Lucide `SlidersHorizontal` icon
   - On click: opens dropdown with 4 toggleable checkboxes:
     - ☑ Nielsen's Heuristics
     - ☑ WCAG 2.2 AA
     - ☑ Cognitive Load
     - ☑ Conversion
   - All on by default
   - Shows count of active frameworks as small badge

5. **📊 Status** — Lucide `Activity` icon
   - Shows last audit status:
     - Idle (grey dot)
     - Auditing (animated pulse)
     - Complete (green dot, click to download .docx)
     - Error (red dot, click to see error)

6. **☕ Help** — Lucide `Coffee` icon (matches Figshot reference)
   - Opens settings page in new tab

7. **✕ Close** — Lucide `X` icon
   - Hides the toolbar (re-show by clicking extension icon again)

**Interaction rules**:
- Toolbar is draggable (click + hold on the brand label area to move)
- Persists position across page navigations within same tab (use sessionStorage)
- All dropdowns close when clicking outside
- Smooth 200ms transitions on hover and active states
- On hover, icons get a subtle background `rgba(255,255,255,0.1)`
- On active/click, slightly scale down (`transform: scale(0.95)`)

---

## Audit Flow (when user clicks ⚡ Run Audit)

```
1. Toolbar shows loading state (Zap icon spins, status pulses)
2. Content script's dom-extractor.ts builds DOM snapshot (see schema below)
3. Service worker captures screenshot via chrome.tabs.captureVisibleTab
4. Service worker calls Claude API:
   - System: system-prompt.md + framework-rules.md content (with cache_control: ephemeral)
   - Few-shot messages: 2 examples from examples.json (with cache_control on first one)
   - User message: { url, dom_snapshot, screenshot, active_frameworks }
5. Parse JSON response into Finding[] array
6. Generate .docx report with screenshots embedded using `docx` npm library
7. Trigger browser download
8. Toolbar shows green checkmark briefly, then status dot stays green
9. User can click the green status dot to re-download
```

For full-site crawl: queue same-origin links, max depth 2, max 20 pages, throttle 1 req/sec, then synthesize cross-page summary with a second Claude call.

---

## DOM Snapshot Schema

The `dom-extractor.ts` should return this shape. Keep it compact but informative.

```typescript
interface DomSnapshot {
  url: string;
  title: string;
  language: string;  // from <html lang>
  viewport: { width: number; height: number };
  
  headings: Array<{ level: 1|2|3|4|5|6; text: string; selector: string }>;
  
  landmarks: Array<{ role: string; label?: string; selector: string }>;
  
  primary_cta: {
    text: string;
    selector: string;
    computed_size: { width: number; height: number };
    contrast_ratio: string | null;  // computed if possible
    above_fold: boolean;
  } | null;
  
  buttons: Array<{
    text: string;
    selector: string;
    size: { width: number; height: number };
    visible: boolean;
  }>;
  
  links: Array<{
    text: string;
    href: string;
    selector: string;
    has_descriptive_text: boolean;  // false if "click here", "read more", etc.
  }>;
  
  form_fields: Array<{
    type: string;
    name: string;
    label: string | null;       // associated <label>
    placeholder: string | null;
    required: boolean;
    autocomplete: string | null;
    aria_label: string | null;
    selector: string;
  }>;
  
  images: {
    total: number;
    without_alt: number;
    decorative_with_empty_alt: number;
    samples_without_alt: Array<{ src: string; selector: string }>;  // first 5
  };
  
  accessibility: {
    focus_visible_observed: boolean;       // test by checking :focus-visible styles
    has_skip_link: boolean;
    color_only_status_indicators: number;  // count of elements relying on color alone
    heading_order_violations: number;
  };
  
  navigation: {
    primary_nav_items: number;
    primary_nav_grouped: boolean;
    breadcrumbs_present: boolean;
  };
  
  content_metrics: {
    word_count: number;
    reading_time_minutes: number;
  };
  
  trust_signals: {  // for conversion framework
    https: boolean;
    privacy_link_visible: boolean;
    contact_info_visible: boolean;
    reviews_visible: boolean;
    testimonials_visible: boolean;
  };
  
  layout_observations: {
    primary_cta_above_fold: boolean;
    price_visible_above_fold: boolean | null;  // null if no price on page
    hero_image_present: boolean;
  };
  
  performance_hints: {
    images_without_dimensions: number;
    inline_scripts: number;
    third_party_domains: string[];
  };
}
```

**Important**: Keep total snapshot under ~15KB serialized to control token cost. Truncate long lists (e.g., max 50 buttons sampled, max 100 form fields).

---

## Claude API Client (`claude-client.ts`)

```typescript
import { systemPrompt } from '../prompts/system-prompt.md?raw';
import { frameworkRules } from '../prompts/framework-rules.md?raw';
import examples from '../prompts/examples.json';

async function runAudit(input: {
  url: string;
  domSnapshot: DomSnapshot;
  screenshotBase64: string;
  activeFrameworks: Framework[];
  pageContext?: string;
}): Promise<AuditResult> {
  const apiKey = await getApiKey();  // from chrome.storage.local
  
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 8000,
      system: [
        {
          type: 'text',
          text: systemPrompt + '\n\n---\n\n' + frameworkRules,
          cache_control: { type: 'ephemeral' },  // Cache the big rubric
        },
      ],
      messages: [
        // Few-shot example 1 — also cached
        {
          role: 'user',
          content: JSON.stringify(examples.examples[0].input),
        },
        {
          role: 'assistant',
          content: JSON.stringify(examples.examples[0].output),
        },
        // Few-shot example 2
        {
          role: 'user',
          content: JSON.stringify(examples.examples[1].input),
        },
        {
          role: 'assistant',
          content: JSON.stringify(examples.examples[1].output),
        },
        // Actual audit
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/jpeg', data: input.screenshotBase64 },
            },
            {
              type: 'text',
              text: JSON.stringify({
                url: input.url,
                active_frameworks: input.activeFrameworks,
                page_context: input.pageContext,
                dom_snapshot: input.domSnapshot,
              }),
            },
          ],
        },
      ],
    }),
  });
  
  const data = await response.json();
  const jsonText = data.content[0].text;
  return JSON.parse(jsonText);
}
```

---

## Settings Page (React + Tailwind)

Separate page accessible via Help icon or right-click → Options. Includes:

- **Anthropic API Key input** (password field, saved to `chrome.storage.local`)
- **Default frameworks** (4 toggles, applied as defaults to new audits)
- **Crawl settings**: max depth (1-3), max pages (5-50), throttle (500ms-3s)
- **Brand customization**: company name, logo upload (embedded in .docx report cover page)
- **Cost tracker**: total tokens used this month, estimated USD cost
- **Test connection button** — pings Claude API with a tiny request to verify key works

---

## Critical implementation notes

1. **Shadow DOM is mandatory** for the toolbar. Inject toolbar root inside `attachShadow({ mode: 'closed' })` so client page CSS cannot affect our UI and vice versa.

2. **API key never logged**. Never `console.log` it. Always read fresh from `chrome.storage.local`.

3. **Manifest V3 permissions** needed:
   - `activeTab`
   - `scripting`
   - `storage`
   - `tabs` (for screenshot)
   - `host_permissions: ["<all_urls>"]`

4. **CSP for Claude API**: Add to manifest `content_security_policy.extension_pages` to allow API calls.

5. **Build with Vite** — fast HMR for development. Output should be unbundled enough that Chrome can load it via `chrome://extensions → Load unpacked`.

6. **Use `?raw` imports** (Vite feature) to load prompt markdown files as strings directly.

7. **Error states**: If API key is missing, toolbar's Run Audit button shows tooltip "Set API key in settings" and opens settings on click.

8. **Don't bundle React into content script.** Only the popup and settings pages use React. The toolbar is vanilla TS.

---

## Deliverables — what you should produce

1. Complete `manifest.json` with all required permissions and entry points
2. `service-worker.ts` with full audit orchestration
3. `toolbar.ts` + `toolbar.css` (Shadow DOM, draggable, all 7 elements working)
4. `dom-extractor.ts` returning the schema above
5. `claude-client.ts` with prompt caching
6. `docx-generator.ts` that creates a polished report with: cover page → executive summary → findings grouped by framework → screenshots embedded → methodology appendix
7. `screenshot.ts` with full-page stitching fallback
8. Settings page with API key, defaults, cost tracker
9. `package.json`, `vite.config.ts`, `tsconfig.json` properly configured
10. `README.md` with install instructions

Build the floating toolbar UI first and make it perfect — that is the user-facing magic. Get it dragging, hovering, opening dropdowns, all smooth at 60fps. Then wire up the audit flow.

Match Figshot's polish: every interaction should feel instant, every transition should be 200ms ease-out, every hover should respond. This is a tool a designer will use daily — it must feel premium.
