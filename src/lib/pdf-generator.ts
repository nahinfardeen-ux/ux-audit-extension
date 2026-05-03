import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { AuditResult, SectionScreenshot } from "../types/audit";
import { formatIeeeReference, getRelevantReferences, type UxReference } from "./ux-references";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 48;
const LINE_HEIGHT = 14;

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function frameworkLabel(value: string): string {
  const labels: Record<string, string> = {
    heuristic: "Usability",
    perceptual_accessibility: "Accessibility",
    cognitive: "Clarity and Cognitive Load",
    conversion: "Conversion",
    wcag: "Accessibility",
    general: "General UX"
  };
  return labels[value.toLowerCase()] ?? value;
}

function sectionName(item: Record<string, unknown>): string {
  const raw = text(
    item.section_name ?? item.section ?? item.page_section ?? item.area ?? item.location,
    "Overall page"
  );
  const value = raw.toLowerCase();
  if (value === "global" || value === "general") return "Overall page";
  if (/^[.#\[]/.test(raw) || raw.includes(">")) return "Related page area";
  return raw;
}

function arrayText(values: unknown): string[] {
  return Array.isArray(values) ? values.filter((item): item is string => typeof item === "string") : [];
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function findSectionScreenshot(section: string, screenshots: SectionScreenshot[]): SectionScreenshot | undefined {
  const target = normalize(section);
  return screenshots.find((screenshot) => {
    const current = normalize(screenshot.sectionName);
    return current === target || current.includes(target) || target.includes(current);
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapText(value: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = value.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }

  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

function drawLines(options: {
  page: PDFPage;
  lines: string[];
  font: PDFFont;
  fontSize: number;
  x: number;
  y: number;
  color?: ReturnType<typeof rgb>;
}): number {
  let y = options.y;
  for (const line of options.lines) {
    options.page.drawText(line, {
      x: options.x,
      y,
      font: options.font,
      size: options.fontSize,
      color: options.color ?? rgb(0.1, 0.12, 0.16)
    });
    y -= LINE_HEIGHT;
  }
  return y;
}

export async function generatePdfReportDataUrl(
  result: AuditResult,
  url: string,
  screenshotBase64?: string,
  sectionScreenshots: SectionScreenshot[] = [],
  references: UxReference[] = []
): Promise<string> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  function ensureSpace(required: number): void {
    if (y - required > MARGIN) return;
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
  }

  function heading(value: string, size = 18, before = 16, after = 10): void {
    ensureSpace(before + size + after);
    y -= before;
    page.drawText(value, { x: MARGIN, y, font: bold, size, color: rgb(0.08, 0.1, 0.15) });
    y -= size + after;
  }

  function para(value: string, font = regular, size = 10, after = 10): void {
    const lines = wrapText(value, font, size, PAGE_WIDTH - MARGIN * 2);
    ensureSpace(lines.length * LINE_HEIGHT + after);
    y = drawLines({ page, lines, font, fontSize: size, x: MARGIN, y });
    y -= after;
  }

  function bullet(value: string, size = 10, after = 7): void {
    para(`• ${value}`, regular, size, after);
  }

  async function sectionImage(section: string): Promise<void> {
    const screenshot = findSectionScreenshot(section, sectionScreenshots);
    if (!screenshot) return;
    try {
      const image = await pdf.embedJpg(base64ToUint8Array(screenshot.screenshotBase64));
      const maxWidth = PAGE_WIDTH - MARGIN * 2;
      const scaled = image.scaleToFit(maxWidth, 220);
      ensureSpace(scaled.height + 24);
      page.drawText(`Screenshot reference for ${section}`, {
        x: MARGIN,
        y,
        font: regular,
        size: 9,
        color: rgb(0.3, 0.35, 0.42)
      });
      y -= 12;
      page.drawImage(image, { x: MARGIN, y: y - scaled.height, width: scaled.width, height: scaled.height });
      y -= scaled.height + 14;
    } catch {
      para(`Screenshot reference for ${section} could not be embedded.`, regular, 9, 8);
    }
  }

  heading("Audit Lens UX Report", 22, 0, 18);
  para(`Page: ${url}`, regular, 10, 6);

  const pageType = result.page_meta?.page_type;
  const primaryGoal = result.page_meta?.primary_user_goal;
  if (pageType) para(`Page type: ${pageType}`, regular, 10, 6);
  if (primaryGoal) para(`Primary user goal: ${primaryGoal}`, regular, 10, 18);

  if (screenshotBase64) {
    heading("Captured Screenshot", 16, 18, 10);
    try {
      const image = await pdf.embedJpg(base64ToUint8Array(screenshotBase64));
      const maxWidth = PAGE_WIDTH - MARGIN * 2;
      const scaled = image.scaleToFit(maxWidth, 280);
      ensureSpace(scaled.height + 16);
      page.drawImage(image, { x: MARGIN, y: y - scaled.height, width: scaled.width, height: scaled.height });
      y -= scaled.height + 18;
    } catch {
      para("Screenshot could not be embedded in the PDF report.");
    }
  }

  heading("Executive Summary", 16, 18, 10);
  para(result.summary?.executive_summary ?? result.executive_summary ?? "No summary returned.", regular, 10, 18);

  const findings = Array.isArray(result.findings) ? result.findings : [];
  const keyThemes = arrayText(result.summary?.key_themes);
  const topPriorityFixes = arrayText(result.summary?.top_priority_fixes);

  heading("Report Summary", 16, 18, 10);
  bullet(`Total findings: ${result.summary?.total_findings ?? findings.length}`);
  if (keyThemes.length > 0) bullet(`Key themes: ${keyThemes.join("; ")}`);
  if (topPriorityFixes.length > 0) bullet(`Top priority fixes: ${topPriorityFixes.join(", ")}`, 10, 18);

  heading("Section-by-section Findings", 16, 18, 10);
  if (findings.length === 0) {
    para("No findings returned.");
  }

  const groupedFindings = findings.reduce((groups, finding) => {
    const item = finding as unknown as Record<string, unknown>;
    const section = sectionName(item);
    groups.set(section, [...(groups.get(section) ?? []), item]);
    return groups;
  }, new Map<string, Record<string, unknown>[]>());

  for (const [section, sectionFindings] of Array.from(groupedFindings.entries())) {
    heading(section, 14, 16, 8);
    await sectionImage(section);
    para(`${sectionFindings.length} UX issue${sectionFindings.length === 1 ? "" : "s"} found in this section.`, regular, 9, 8);

    sectionFindings.forEach((item, index) => {
    const framework = text(item.framework ?? item.category ?? item.audit_type, "General");
    const title = text(item.title ?? item.issue ?? item.name, "Untitled finding");
    const severity = text(item.severity ?? item.priority ?? item.impact, "Not specified");
    const principle = text(item.principle, "");
    const location = text(item.location, "");
    const evidence = text(item.evidence ?? item.observation ?? item.description, "No evidence provided.");
    const impact = text(item.impact, "");
    const recommendation = text(item.recommendation ?? item.suggestion ?? item.fix, "No recommendation provided.");
    const effort = text(item.effort, "");
    const confidence = text(item.confidence, "");

    heading(`${index + 1}. ${frameworkLabel(framework)}: ${title}`, 12, 12, 7);
    if (principle) bullet(`UX principle: ${principle}`, 9, 5);
    bullet(`Priority: ${severity}`, 10, 5);
    if (location) bullet(`Where this appears: ${location}`, 9, 5);
    bullet(`What we noticed: ${evidence}`, 10, 7);
    if (impact) bullet(`Why it matters: ${impact}`, 10, 7);
    bullet(`Recommended fix: ${recommendation}`, 10, 9);
    if (effort) bullet(`Estimated effort: ${effort}`, 9, 5);
    if (confidence) bullet(`Confidence: ${confidence}`, 9, 16);
    });
  }

  heading("References and Supporting Research (IEEE Style)", 16, 18, 10);
  const reportReferences = references.length > 0 ? references : getRelevantReferences(result);
  reportReferences.forEach((reference, index) => {
    bullet(formatIeeeReference(reference, index + 1), 9, 8);
  });

  return pdf.saveAsBase64({ dataUri: true });
}
