# Audit Lens — Cursor Implementation Prompt
## How to Integrate the UX Audit Methodology File

---

## ⚠️ Important — Replace Any Previous Audit Logic

If there is any existing audit logic, system prompt, hardcoded instructions, or previous methodology in the codebase — **delete it entirely**. Do not merge, do not keep as fallback, do not comment it out.

The **only** source of audit instructions is the three files inside `src/prompts/`:
- `system-prompt.md`
- `ux-audit-methodology.md`
- `examples.json`

Everything Claude knows about how to audit a website must come from these files — loaded at runtime, injected into every API call. No audit logic should ever be hardcoded in the JavaScript or TypeScript code itself.

---

## Your Task

You are building the Claude API integration layer for a Chrome extension called **Audit Lens**. This extension audits websites for UI/UX issues and generates a professional `.docx` report.

Your job is to write the code that:
1. Reads the methodology file from the project folder
2. Builds the correct API call to Claude
3. Parses the structured JSON response
4. Passes the findings to the report generator

---

## Project Folder Structure

The following files already exist in the project. Do not create or modify them — only read them:

```
src/prompts/
├── system-prompt.md          ← Claude's role, output schema, quality rules
├── ux-audit-methodology.md   ← The full UX audit methodology (frameworks, rules, severity)
└── examples.json             ← Two gold-standard audit examples for few-shot learning
```

These three files together form Claude's "brain." They must all be injected into every API call exactly as described below.

---

## File: `src/lib/claude-client.ts`

Create this file. It is the only file responsible for calling the Claude API.

### How to load the prompt files

Use Vite's `?raw` import to load markdown files as strings:

```typescript
import systemPrompt from '../prompts/system-prompt.md?raw';
import methodology from '../prompts/ux-audit-methodology.md?raw';
import examples from '../prompts/examples.json';
```

### How to build the system prompt

Combine `system-prompt.md` and `ux-audit-methodology.md` into a single string:

```typescript
const fullSystemPrompt = systemPrompt + '\n\n---\n\n' + methodology;
```

This becomes the `system` field in every Claude API call. Never send one without the other.

### How to structure the API call

```typescript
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

    // ── SYSTEM PROMPT ──────────────────────────────────────────
    // Always send both files combined. Add cache_control so the
    // large methodology file is cached after the first call.
    // This reduces cost by ~90% on every subsequent audit.
    system: [
      {
        type: 'text',
        text: fullSystemPrompt,
        cache_control: { type: 'ephemeral' }
      }
    ],

    // ── MESSAGES ───────────────────────────────────────────────
    messages: [

      // FEW-SHOT EXAMPLE 1
      // Show Claude what a perfect audit input looks like
      {
        role: 'user',
        content: JSON.stringify(examples.examples[0].input)
      },
      // Show Claude what a perfect audit output looks like
      {
        role: 'assistant',
        content: JSON.stringify(examples.examples[0].output)
      },

      // FEW-SHOT EXAMPLE 2
      {
        role: 'user',
        content: JSON.stringify(examples.examples[1].input)
      },
      {
        role: 'assistant',
        content: JSON.stringify(examples.examples[1].output)
      },

      // ACTUAL AUDIT REQUEST
      // This is the real page being audited.
      // Always send screenshot first, then the structured data as text.
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/jpeg',
              data: screenshotBase64   // from screenshot.ts
            }
          },
          {
            type: 'text',
            text: JSON.stringify({
              url: pageUrl,
              active_frameworks: activeFrameworks,
              page_context: pageContext ?? null,
              dom_snapshot: domSnapshot   // from dom-extractor.ts
            })
          }
        ]
      }

    ]
  })
});
```

### How to parse the response

Claude returns only valid JSON (no prose, no markdown fences) because the system prompt instructs it to. Parse it directly:

```typescript
const data = await response.json();
const auditResult = JSON.parse(data.content[0].text);

// auditResult shape:
// {
//   page_meta: { url, page_type, primary_user_goal },
//   findings: [ { id, framework, principle, severity, title,
//                 location, evidence, impact, recommendation,
//                 effort, confidence } ],
//   summary: { total_findings, by_severity, by_framework,
//               key_themes, top_priority_fixes, executive_summary }
// }
```

---

## Active Frameworks

The user can toggle which of the four frameworks to apply. The `active_frameworks` field in the audit request controls this. Valid values:

```typescript
type Framework = 'heuristic' | 'perceptual_accessibility' | 'cognitive' | 'conversion';
```

Pass an array of the active ones. Default (all on):

```typescript
const activeFrameworks: Framework[] = [
  'heuristic',
  'perceptual_accessibility',
  'cognitive',
  'conversion'
];
```

Claude will only produce findings for the active frameworks. If the user turns off "Conversion", pass `['heuristic', 'perceptual_accessibility', 'cognitive']` and Claude will skip conversion findings automatically.

---

## Error Handling

Handle these cases:

```typescript
// 1. API key missing
const apiKey = await getApiKey(); // from chrome.storage.local
if (!apiKey) {
  throw new Error('API_KEY_MISSING');
  // UI should show: "Add your API key in Settings"
}

// 2. API call failed
if (!response.ok) {
  const error = await response.json();
  throw new Error(`API_ERROR: ${error.error?.message}`);
}

// 3. Response is not valid JSON
try {
  auditResult = JSON.parse(data.content[0].text);
} catch {
  throw new Error('PARSE_ERROR');
  // UI should show: "Audit failed — try again"
}
```

---

## What This File Does NOT Do

`claude-client.ts` only handles the API call and response parsing. It does not:

- Capture screenshots → that is `screenshot.ts`
- Extract DOM data → that is `dom-extractor.ts`
- Generate the report → that is `docx-generator.ts`
- Store the API key → that is `storage.ts`
- Update the toolbar UI → that is `toolbar.ts`

Keep this file focused. It receives inputs, calls Claude, returns parsed JSON.

---

## Full Function Signature

```typescript
export async function runAudit(input: {
  pageUrl: string;
  screenshotBase64: string;
  domSnapshot: DomSnapshot;
  activeFrameworks: Framework[];
  pageContext?: string;
}): Promise<AuditResult> {
  // ... implementation as above
}
```

Import and call this function from `service-worker.ts` when the user triggers an audit.

---

## How the Methodology File Affects Claude's Behavior

You do not need to understand the methodology file contents in detail. Just know:

- `system-prompt.md` tells Claude its role, the JSON schema to return, and 10 quality rules
- `ux-audit-methodology.md` tells Claude exactly how to evaluate every part of a website:
  - How to classify the page type
  - What to look for under each of the 4 frameworks
  - How to assign severity (1–4)
  - What good vs bad findings look like
  - What NOT to include (no code recommendations, no SEO, no performance)
- `examples.json` shows Claude two complete audit examples so it matches the expected output format

Together they make Claude behave like a senior UX auditor — consistently, at international standard, for every page it evaluates.

You only need to make sure all three files are loaded and injected into every API call exactly as shown above. The quality of the audit output depends entirely on these files being present.

---

## Checklist Before Submitting

Before finishing `claude-client.ts`, verify:

- [ ] `system-prompt.md` and `ux-audit-methodology.md` are both loaded via `?raw` import
- [ ] Both files are combined with `\n\n---\n\n` between them
- [ ] `cache_control: { type: 'ephemeral' }` is on the system prompt object
- [ ] Both `examples.json` entries appear as user/assistant message pairs BEFORE the actual audit request
- [ ] The actual audit request sends screenshot (image) first, then JSON text second
- [ ] `active_frameworks` is passed from user settings, not hardcoded
- [ ] Response is parsed with `JSON.parse(data.content[0].text)`
- [ ] All three error cases are handled (missing key, API failure, parse failure)
- [ ] This file does not do anything except call the API and return parsed JSON
