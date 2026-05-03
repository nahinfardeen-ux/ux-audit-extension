import JSZip from "jszip";
import type { AuditResult, SectionScreenshot } from "../types/audit";
import { formatIeeeReference, getRelevantReferences, type UxReference } from "./ux-references";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/\n/g, " ");
}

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

function paragraph(textValue: string, style = "Normal", spacingAfter = 160): string {
  const pPr = `
    <w:pPr>
      <w:pStyle w:val="${style}"/>
      <w:spacing w:after="${spacingAfter}" w:line="276" w:lineRule="auto"/>
    </w:pPr>`;
  return `<w:p>${pPr}<w:r><w:t xml:space="preserve">${escapeXml(textValue)}</w:t></w:r></w:p>`;
}

function bullet(textValue: string, spacingAfter = 120): string {
  return paragraph(`• ${textValue}`, "Normal", spacingAfter);
}

function imageParagraph(relId = "rIdHeroScreenshot", name = "screenshot.jpg"): string {
  return `
    <w:p>
      <w:r>
        <w:drawing>
          <wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
            <wp:extent cx="5486400" cy="3135600"/>
            <wp:docPr id="1" name="${escapeXml(name)}"/>
            <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                  <pic:nvPicPr><pic:cNvPr id="0" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr>
                  <pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                  <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="5486400" cy="3135600"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
  `;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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

export async function generateDocxReportDataUrl(
  result: AuditResult,
  url: string,
  screenshotBase64?: string,
  sectionScreenshots: SectionScreenshot[] = [],
  references: UxReference[] = []
): Promise<string> {
  const findings = Array.isArray(result.findings) ? result.findings : [];
  const groupedFindings = findings.reduce((groups, finding: unknown) => {
    const item = finding as Record<string, unknown>;
    const section = sectionName(item);
    groups.set(section, [...(groups.get(section) ?? []), item]);
    return groups;
  }, new Map<string, Record<string, unknown>[]>());
  const findingParagraphs = Array.from(groupedFindings.entries())
    .flatMap(([section, sectionFindings]) => [
      paragraph(section, "Heading2", 120),
      ...(findSectionScreenshot(section, sectionScreenshots)
        ? [
            paragraph(`Screenshot reference for ${section}`, "BodyMeta", 100),
            imageParagraph(
              `rIdSection${sectionScreenshots.indexOf(findSectionScreenshot(section, sectionScreenshots) as SectionScreenshot) + 1}`,
              `${section}.jpg`
            )
          ]
        : []),
      paragraph(`${sectionFindings.length} UX issue${sectionFindings.length === 1 ? "" : "s"} found in this section.`, "BodyMeta", 140),
      ...sectionFindings.flatMap((item) => {
      const framework = text(item.framework ?? item.category ?? item.audit_type, "General");
      const title = text(item.title ?? item.issue ?? item.name, "Untitled finding");
      const severity = text(item.severity ?? item.priority ?? item.impact, "Not specified");
      const principle = text(item.principle, "");
      const location = text(item.location, "");
      const evidence = text(item.evidence ?? item.observation ?? item.description, "No evidence provided.");
      const impact = text(item.impact, "");
      const recommendation = text(
        item.recommendation ?? item.suggestion ?? item.fix,
        "No recommendation provided."
      );
      const effort = text(item.effort, "");
      const confidence = text(item.confidence, "");

      return [
        paragraph(`${frameworkLabel(framework)}: ${title}`, "Heading3", 100),
        ...(principle ? [bullet(`UX principle: ${principle}`)] : []),
        bullet(`Priority: ${severity}`),
        ...(location ? [bullet(`Where this appears: ${location}`)] : []),
        bullet(`What we noticed: ${evidence}`),
        ...(impact ? [bullet(`Why it matters: ${impact}`)] : []),
        bullet(`Recommended fix: ${recommendation}`, 180),
        ...(effort ? [bullet(`Estimated effort: ${effort}`)] : []),
        ...(confidence ? [bullet(`Confidence: ${confidence}`, 260)] : [])
      ];
    })
    ])
    .join("");
  const executiveSummary =
    result.summary?.executive_summary ?? result.executive_summary ?? "No summary returned.";
  const pageType = result.page_meta?.page_type;
  const primaryGoal = result.page_meta?.primary_user_goal;
  const keyThemes = arrayText(result.summary?.key_themes);
  const topPriorityFixes = arrayText(result.summary?.top_priority_fixes);
  const summaryParagraphs = [
    bullet(`Total findings: ${result.summary?.total_findings ?? findings.length}`),
    ...(keyThemes.length > 0 ? [bullet(`Key themes: ${keyThemes.join("; ")}`)] : []),
    ...(topPriorityFixes.length > 0 ? [bullet(`Top priority fixes: ${topPriorityFixes.join(", ")}`)] : [])
  ].join("");
  const reportReferences = references.length > 0 ? references : getRelevantReferences(result);
  const referenceParagraphs = reportReferences
    .map((reference, index) => bullet(formatIeeeReference(reference, index + 1), 120))
    .join("");

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:document
      xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:body>
        ${paragraph("Audit Lens UX Report", "Title", 240)}
        ${paragraph(`Page: ${url}`, "BodyMeta")}
        ${pageType ? paragraph(`Page type: ${pageType}`, "BodyMeta") : ""}
        ${primaryGoal ? paragraph(`Primary user goal: ${primaryGoal}`, "BodyMeta", 280) : ""}
        ${screenshotBase64 ? `${paragraph("Captured Screenshot", "Heading1")}${imageParagraph()}` : ""}
        ${paragraph("Executive Summary", "Heading1")}
        ${paragraph(executiveSummary, "Normal", 300)}
        ${paragraph("Report Summary", "Heading1")}
        ${summaryParagraphs}
        ${paragraph("Section-by-section Findings", "Heading1")}
        ${findingParagraphs || paragraph("No findings returned.")}
        ${paragraph("References and Supporting Research (IEEE Style)", "Heading1")}
        ${referenceParagraphs || paragraph("No references available.")}
        <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
      </w:body>
    </w:document>`;

  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Default Extension="jpg" ContentType="image/jpeg"/>
      <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
      <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
    </Types>`
  );
  zip.folder("_rels")?.file(
    ".rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
    </Relationships>`
  );
  zip.folder("word")?.file("document.xml", documentXml);
  zip.folder("word")?.file("styles.xml", stylesXml());

  zip.folder("word")?.folder("_rels")?.file(
    "document.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
      ${
        screenshotBase64
          ? '<Relationship Id="rIdHeroScreenshot" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/screenshot.jpg"/>'
          : ""
      }
      ${sectionScreenshots
        .map(
          (_, index) =>
            `<Relationship Id="rIdSection${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/section-${index + 1}.jpg"/>`
        )
        .join("")}
    </Relationships>`
  );

  if (screenshotBase64) {
    zip.folder("word")?.folder("media")?.file("screenshot.jpg", base64ToUint8Array(screenshotBase64));
  }
  sectionScreenshots.forEach((sectionScreenshot, index) => {
    zip
      .folder("word")
      ?.folder("media")
      ?.file(`section-${index + 1}.jpg`, base64ToUint8Array(sectionScreenshot.screenshotBase64));
  });

  const base64 = await zip.generateAsync({ type: "base64", compression: "DEFLATE" });
  return `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${base64}`;
}

function stylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
      <w:name w:val="Normal"/>
      <w:qFormat/>
      <w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr>
      <w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/></w:rPr>
    </w:style>
    <w:style w:type="paragraph" w:styleId="Title">
      <w:name w:val="Title"/>
      <w:basedOn w:val="Normal"/>
      <w:qFormat/>
      <w:pPr><w:spacing w:before="0" w:after="280"/></w:pPr>
      <w:rPr><w:b/><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="44"/></w:rPr>
    </w:style>
    <w:style w:type="paragraph" w:styleId="Heading1">
      <w:name w:val="heading 1"/>
      <w:basedOn w:val="Normal"/>
      <w:qFormat/>
      <w:pPr><w:spacing w:before="360" w:after="160"/><w:outlineLvl w:val="0"/></w:pPr>
      <w:rPr><w:b/><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="32"/></w:rPr>
    </w:style>
    <w:style w:type="paragraph" w:styleId="Heading2">
      <w:name w:val="heading 2"/>
      <w:basedOn w:val="Normal"/>
      <w:qFormat/>
      <w:pPr><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr>
      <w:rPr><w:b/><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="26"/></w:rPr>
    </w:style>
    <w:style w:type="paragraph" w:styleId="Heading3">
      <w:name w:val="heading 3"/>
      <w:basedOn w:val="Normal"/>
      <w:qFormat/>
      <w:pPr><w:spacing w:before="180" w:after="100"/><w:outlineLvl w:val="2"/></w:pPr>
      <w:rPr><w:b/><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="23"/></w:rPr>
    </w:style>
    <w:style w:type="paragraph" w:styleId="BodyMeta">
      <w:name w:val="Body Meta"/>
      <w:basedOn w:val="Normal"/>
      <w:pPr><w:spacing w:after="120"/></w:pPr>
      <w:rPr><w:i/><w:color w:val="4B5563"/><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr>
    </w:style>
  </w:styles>`;
}
