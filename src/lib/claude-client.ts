import type { AuditResult, DomSnapshot, PageSection } from "../types/audit";
import { getApiKey } from "./storage";
import systemPrompt from "../prompts/system-prompt.md?raw";
import methodology from "../prompts/ux-audit-methodology.md?raw";
import examples from "../prompts/examples.json";
import { jsonrepair } from "jsonrepair";

type FewShotExample = {
  input: unknown;
  output: unknown;
};

type ClaudeTextBlock = {
  type: "text";
  text: string;
  cache_control?: { type: "ephemeral" };
};

const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);
const fullSystemPrompt = `${systemPrompt}\n\n---\n\n${methodology}`;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildFewShotMessages() {
  const parsedExamples = (examples as { examples?: FewShotExample[] }).examples ?? [];
  return parsedExamples.flatMap((example) => [
    {
      role: "user" as const,
      content: JSON.stringify(example.input)
    },
    {
      role: "assistant" as const,
      content: JSON.stringify(example.output)
    }
  ]);
}

function extractJsonText(content: unknown): string {
  if (Array.isArray(content)) {
    const firstTextBlock = content.find(
      (block): block is { type: string; text: string } =>
        typeof block === "object" &&
        block !== null &&
        "type" in block &&
        "text" in block &&
        (block as { type: string }).type === "text"
    );
    if (firstTextBlock?.text) return firstTextBlock.text;
  }
  if (typeof content === "string") return content;
  throw new Error("Claude response did not contain text content.");
}

function parseAuditResult(jsonText: string): AuditResult {
  const trimmed = jsonText.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const objectStart = withoutFence.indexOf("{");
  const objectEnd = withoutFence.lastIndexOf("}");
  if (objectStart === -1 || objectEnd === -1 || objectEnd <= objectStart) {
    throw new Error("Claude response did not contain a JSON object.");
  }
  const jsonObjectText = withoutFence.slice(objectStart, objectEnd + 1);
  try {
    return normalizeAuditResult(JSON.parse(jsonObjectText));
  } catch {
    return normalizeAuditResult(JSON.parse(jsonrepair(jsonObjectText)));
  }
}

function normalizeAuditResult(value: unknown): AuditResult {
  const raw = (value ?? {}) as Record<string, unknown>;
  const rawFindings = extractFindings(raw);
  const findings = rawFindings.map((finding, index) => {
    const item = finding as Record<string, unknown>;
    return {
      ...item,
      id: typeof item.id === "string" ? item.id : `F${String(index + 1).padStart(3, "0")}`,
      section_name:
        typeof item.section_name === "string"
          ? item.section_name
          : typeof item.section === "string"
            ? item.section
            : typeof item.page_section === "string"
              ? item.page_section
              : typeof item.location === "string"
                ? item.location
                : "Overall page"
    };
  });
  const summary = (raw.summary ?? {}) as Record<string, unknown>;
  const executiveSummary =
    typeof summary.executive_summary === "string"
      ? summary.executive_summary
      : typeof raw.executive_summary === "string"
        ? raw.executive_summary
        : findings.length > 0
          ? "The audit found several user experience issues that may make the page harder to understand, trust, or act on. Review the section-by-section findings below for specific improvements."
          : "No meaningful UX findings were returned by the audit.";

  return {
    ...(raw as unknown as AuditResult),
    findings: findings as AuditResult["findings"],
    summary: {
      ...summary,
      total_findings:
        typeof summary.total_findings === "number" ? summary.total_findings : findings.length,
      executive_summary: executiveSummary
    }
  };
}

function extractFindings(raw: Record<string, unknown>): unknown[] {
  if (Array.isArray(raw.findings)) return raw.findings;
  if (Array.isArray(raw.issues)) return raw.issues;
  if (Array.isArray(raw.audit_findings)) return raw.audit_findings;
  if (Array.isArray(raw.recommendations)) return raw.recommendations;

  const sections = raw.sections ?? raw.section_reports ?? raw.page_sections;
  if (Array.isArray(sections)) {
    return sections.flatMap((section) => {
      const sectionObj = section as Record<string, unknown>;
      const sectionTitle =
        sectionObj.section_name ?? sectionObj.section ?? sectionObj.title ?? sectionObj.name ?? "Overall page";
      const sectionFindings =
        sectionObj.findings ?? sectionObj.issues ?? sectionObj.recommendations ?? [];
      return Array.isArray(sectionFindings)
        ? sectionFindings.map((finding) => ({
            ...(finding as Record<string, unknown>),
            section_name: (finding as Record<string, unknown>).section_name ?? sectionTitle
          }))
        : [];
    });
  }

  return [];
}

async function postClaudeMessage(apiKey: string, body: unknown, timeoutMs = 60000): Promise<Response> {
  let lastResponseText = "";
  let lastStatus = 0;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
          "content-type": "application/json"
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error(
          `Claude request timed out after ${Math.round(
            timeoutMs / 1000
          )} seconds. The upstream request may still count toward API usage. Try Cheap Audit first, or use Full Audit on a smaller page.`
        );
      }
      if (attempt === 2) {
        throw new Error(`Claude request failed before receiving a response: ${String(error)}`);
      }
      await wait(750 * (attempt + 1));
      continue;
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.ok) {
      return response;
    }

    lastStatus = response.status;
    lastResponseText = await response.text();

    if (!RETRYABLE_STATUS_CODES.has(response.status) || attempt === 2) {
      break;
    }

    await wait(750 * (attempt + 1));
  }

  if (lastStatus === 502) {
    throw new Error("Claude API returned 502 Bad Gateway. This is usually a temporary upstream issue. Please run the audit again.");
  }

  throw new Error(`Claude request failed: ${lastStatus} ${lastResponseText}`);
}

export async function runAudit(input: {
  url: string;
  domSnapshot: DomSnapshot;
  screenshotBase64?: string;
  pageSections?: PageSection[];
  pageContext?: string;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<AuditResult> {
  const apiKey = await getApiKey();
  if (!apiKey) {
    throw new Error("Missing API key. Set it in settings.");
  }

  const response = await postClaudeMessage(apiKey, {
      model: "claude-sonnet-4-6",
      max_tokens: input.maxTokens ?? 8000,
      system: [
        {
          type: "text",
          text: fullSystemPrompt,
          cache_control: { type: "ephemeral" }
        } satisfies ClaudeTextBlock
      ],
      messages: [
        ...buildFewShotMessages(),
        {
          role: "user",
          content: [
            ...(input.screenshotBase64
              ? [
                  {
                    type: "image",
                    source: {
                      type: "base64",
                      media_type: "image/jpeg",
                      data: input.screenshotBase64
                    }
                  }
                ]
              : []),
            {
              type: "text",
              text: JSON.stringify({
                url: input.url,
                audit_scope: "Use the complete UX audit methodology. Do not limit the audit to a user-selected framework subset.",
                report_structure:
                  "Return an executive summary and section-by-section findings. Each finding must include section_name, title, evidence, impact, recommendation, severity, effort, and confidence.",
                visible_page_sections: input.pageSections ?? [],
                dom_snapshot: input.domSnapshot,
                page_context: input.pageContext ?? null
              })
            }
          ]
        }
      ]
  }, input.timeoutMs);

  const data = (await response.json()) as { content?: unknown };
  const jsonText = extractJsonText(data.content);
  return parseAuditResult(jsonText);
}

export async function testClaudeConnection(): Promise<string> {
  const apiKey = await getApiKey();
  if (!apiKey) {
    throw new Error("Missing API key. Set it in settings.");
  }

  const response = await postClaudeMessage(apiKey, {
    model: "claude-sonnet-4-6",
    max_tokens: 40,
    messages: [{ role: "user", content: "Reply with exactly: Audit Lens API connected" }]
  }, 30000);
  const data = (await response.json()) as { content?: unknown };
  return extractJsonText(data.content);
}
