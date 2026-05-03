export type Framework =
  | "heuristic"
  | "perceptual_accessibility"
  | "cognitive"
  | "conversion";

export interface DomSnapshot {
  url: string;
  title: string;
  language: string;
  viewport: { width: number; height: number };
  headings: Array<{ level: 1 | 2 | 3 | 4 | 5 | 6; text: string; selector: string }>;
  landmarks: Array<{ role: string; label?: string; selector: string }>;
  primary_cta: {
    text: string;
    selector: string;
    computed_size: { width: number; height: number };
    contrast_ratio: string | null;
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
    has_descriptive_text: boolean;
  }>;
  form_fields: Array<{
    type: string;
    name: string;
    label: string | null;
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
    samples_without_alt: Array<{ src: string; selector: string }>;
  };
  accessibility: {
    focus_visible_observed: boolean;
    has_skip_link: boolean;
    color_only_status_indicators: number;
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
  trust_signals: {
    https: boolean;
    privacy_link_visible: boolean;
    contact_info_visible: boolean;
    reviews_visible: boolean;
    testimonials_visible: boolean;
  };
  layout_observations: {
    primary_cta_above_fold: boolean;
    price_visible_above_fold: boolean | null;
    hero_image_present: boolean;
  };
  performance_hints: {
    images_without_dimensions: number;
    inline_scripts: number;
    third_party_domains: string[];
  };
}

export interface PageSection {
  name: string;
  rect: { x: number; y: number; width: number; height: number };
}

export interface SectionScreenshot {
  sectionName: string;
  screenshotBase64: string;
}

export interface Finding {
  id: string;
  framework: Framework;
  principle?: string;
  title: string;
  severity: "low" | "medium" | "high" | "critical" | string;
  section_name?: string;
  location?: string;
  evidence: string;
  impact?: string;
  recommendation: string;
  effort?: string;
  confidence?: string;
}

export interface AuditResult {
  page_meta?: { url?: string; page_type?: string; primary_user_goal?: string };
  summary?: {
    total_findings?: number;
    by_severity?: Record<string, number>;
    by_framework?: Record<string, number>;
    key_themes?: string[];
    top_priority_fixes?: string[];
    executive_summary?: string;
  };
  executive_summary?: string;
  findings: Finding[];
  token_usage?: { input: number; output: number; total: number };
}
