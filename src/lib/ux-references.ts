import type { AuditResult } from "../types/audit";

export type UxReference = {
  id: string;
  title: string;
  source: string;
  url: string;
  keywords: string[];
  authors?: string[];
  year?: number;
};

export const UX_REFERENCES: UxReference[] = [
  {
    id: "nng-heuristics",
    title: "10 Usability Heuristics for User Interface Design",
    source: "Nielsen Norman Group",
    url: "https://www.nngroup.com/articles/ten-usability-heuristics/",
    keywords: ["heuristic", "usability", "consistency", "recognition", "error", "feedback", "navigation"]
  },
  {
    id: "wcag-22",
    title: "Web Content Accessibility Guidelines (WCAG) 2.2",
    source: "W3C",
    url: "https://www.w3.org/TR/WCAG22/",
    keywords: ["accessibility", "wcag", "contrast", "focus", "label", "keyboard", "alt text", "readable"]
  },
  {
    id: "wcag-contrast",
    title: "Understanding Success Criterion 1.4.3: Contrast (Minimum)",
    source: "W3C WAI",
    url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    keywords: ["contrast", "low vision", "readability", "button visibility", "color"]
  },
  {
    id: "hicks-law",
    title: "Hick's Law",
    source: "Laws of UX",
    url: "https://lawsofux.com/hicks-law/",
    keywords: ["cognitive", "choice", "too many options", "decision", "competing", "cta"]
  },
  {
    id: "miller-capacity",
    title: "The Magical Number Seven, Plus or Minus Two",
    source: "George A. Miller",
    url: "https://psychclassics.yorku.ca/Miller/",
    keywords: ["memory", "cognitive load", "too much information", "content density", "complexity"]
  },
  {
    id: "sweller-cognitive-load",
    title: "Cognitive Load During Problem Solving: Effects on Learning",
    source: "John Sweller",
    url: "https://doi.org/10.1207/s15516709cog1202_4",
    keywords: ["cognitive load", "extraneous load", "complex", "understand", "mental effort"]
  },
  {
    id: "f-pattern",
    title: "F-Shaped Pattern of Reading on the Web",
    source: "Nielsen Norman Group",
    url: "https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/",
    keywords: ["reading", "scan", "layout", "visual hierarchy", "headline", "content"]
  },
  {
    id: "social-proof",
    title: "Social Proof: Boosting UX with Psychology",
    source: "Nielsen Norman Group",
    url: "https://www.nngroup.com/articles/social-proof/",
    keywords: ["trust", "social proof", "review", "testimonial", "customer logo", "credibility"]
  },
  {
    id: "form-design",
    title: "Website Forms Usability: Top 10 Recommendations",
    source: "Nielsen Norman Group",
    url: "https://www.nngroup.com/articles/web-form-design/",
    keywords: ["form", "label", "placeholder", "field", "input", "checkout", "signup"]
  }
];

export function getRelevantReferences(result: AuditResult): UxReference[] {
  const findings = Array.isArray(result.findings) ? result.findings : [];
  const searchableText = findings
    .map((finding) =>
      [
        finding.framework,
        finding.principle,
        finding.title,
        finding.section_name,
        finding.location,
        finding.evidence,
        finding.impact,
        finding.recommendation
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
    )
    .join(" ");

  const matched = UX_REFERENCES.filter((reference) =>
    reference.keywords.some((keyword) => searchableText.includes(keyword.toLowerCase()))
  );

  return (matched.length > 0 ? matched : UX_REFERENCES.slice(0, 4)).slice(0, 8);
}

type SemanticScholarPaper = {
  paperId?: string;
  title?: string;
  year?: number;
  venue?: string;
  url?: string;
  authors?: Array<{ name?: string }>;
};

function referenceQueryText(result: AuditResult): string[] {
  const findings = Array.isArray(result.findings) ? result.findings : [];
  const queries = findings.slice(0, 5).map((finding) =>
    [
      finding.framework,
      finding.principle,
      finding.title,
      finding.evidence,
      finding.impact,
      finding.recommendation,
      "user experience usability research"
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 260)
  );

  return queries.length > 0 ? queries : ["website usability user experience research"];
}

export async function findResearchReferences(result: AuditResult): Promise<UxReference[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);
  const references: UxReference[] = [];
  const seen = new Set<string>();

  try {
    for (const query of referenceQueryText(result)) {
      if (references.length >= 8) break;
      const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
      url.searchParams.set("query", query);
      url.searchParams.set("limit", "3");
      url.searchParams.set("fields", "title,authors,year,venue,url");

      const response = await fetch(url.toString(), { signal: controller.signal });
      if (!response.ok) continue;
      const data = (await response.json()) as { data?: SemanticScholarPaper[] };

      for (const paper of data.data ?? []) {
        const title = paper.title?.trim();
        const paperUrl = paper.url?.trim();
        if (!title || !paperUrl || seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        references.push({
          id: paper.paperId ?? title,
          title,
          source: paper.venue || "Semantic Scholar",
          url: paperUrl,
          keywords: [],
          authors: paper.authors?.map((author) => author.name).filter((name): name is string => Boolean(name)),
          year: paper.year
        });
        if (references.length >= 8) break;
      }
    }
  } catch {
    // Fall back to curated references below.
  } finally {
    clearTimeout(timeoutId);
  }

  return references.length > 0 ? references : getRelevantReferences(result);
}

export function formatIeeeReference(reference: UxReference, index: number): string {
  const authors =
    reference.authors && reference.authors.length > 0
      ? reference.authors.slice(0, 3).join(", ") + (reference.authors.length > 3 ? ", et al." : "")
      : reference.source;
  const year = reference.year ? `, ${reference.year}` : "";
  return `[${index}] ${authors}, "${reference.title}," ${reference.source}${year}. Available: ${reference.url}`;
}
