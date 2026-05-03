import type { DomSnapshot } from "../types/audit";

function getSelector(el: Element): string {
  if (el.id) {
    return `#${el.id}`;
  }
  const parts: string[] = [];
  let curr: Element | null = el;
  while (curr && parts.length < 4) {
    const name = curr.tagName.toLowerCase();
    const cls = curr.classList[0] ? `.${curr.classList[0]}` : "";
    parts.unshift(`${name}${cls}`);
    curr = curr.parentElement;
  }
  return parts.join(" > ");
}

function truncate<T>(items: T[], max: number): T[] {
  return items.slice(0, max);
}

export function extractDomSnapshot(): DomSnapshot {
  const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((el) => ({
    level: Number(el.tagName[1]) as 1 | 2 | 3 | 4 | 5 | 6,
    text: el.textContent?.trim() ?? "",
    selector: getSelector(el)
  }));

  const buttons = truncate(
    Array.from(document.querySelectorAll("button,[role='button']")).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        text: (el.textContent ?? "").trim(),
        selector: getSelector(el),
        size: { width: Math.round(rect.width), height: Math.round(rect.height) },
        visible: rect.width > 0 && rect.height > 0
      };
    }),
    50
  );

  const links = truncate(
    Array.from(document.querySelectorAll("a[href]")).map((el) => {
      const text = (el.textContent ?? "").trim();
      return {
        text,
        href: (el as HTMLAnchorElement).href,
        selector: getSelector(el),
        has_descriptive_text: !/^(click here|read more|learn more)$/i.test(text)
      };
    }),
    150
  );

  const forms = truncate(
    Array.from(document.querySelectorAll("input,select,textarea")).map((el) => {
      const input = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      const id = input.id;
      const label = id ? document.querySelector(`label[for='${id}']`) : null;
      return {
        type: (input as HTMLInputElement).type ?? input.tagName.toLowerCase(),
        name: input.getAttribute("name") ?? "",
        label: label?.textContent?.trim() ?? null,
        placeholder: input.getAttribute("placeholder"),
        required: input.hasAttribute("required"),
        autocomplete: input.getAttribute("autocomplete"),
        aria_label: input.getAttribute("aria-label"),
        selector: getSelector(el)
      };
    }),
    100
  );

  const images = Array.from(document.querySelectorAll("img"));
  const withoutAlt = images.filter((img) => !img.hasAttribute("alt"));
  const decorativeEmpty = images.filter((img) => img.getAttribute("alt") === "");

  const words = (document.body?.innerText ?? "").trim().split(/\s+/).filter(Boolean).length;

  const primaryCta = buttons[0]
    ? {
        text: buttons[0].text,
        selector: buttons[0].selector,
        computed_size: buttons[0].size,
        contrast_ratio: null,
        above_fold: true
      }
    : null;

  return {
    url: location.href,
    title: document.title,
    language: document.documentElement.lang || "en",
    viewport: { width: window.innerWidth, height: window.innerHeight },
    headings: truncate(headings, 100),
    landmarks: Array.from(document.querySelectorAll("[role],main,nav,header,footer,aside")).map((el) => ({
      role: el.getAttribute("role") || el.tagName.toLowerCase(),
      label: el.getAttribute("aria-label") ?? undefined,
      selector: getSelector(el)
    })),
    primary_cta: primaryCta,
    buttons,
    links: truncate(links, 200),
    form_fields: forms,
    images: {
      total: images.length,
      without_alt: withoutAlt.length,
      decorative_with_empty_alt: decorativeEmpty.length,
      samples_without_alt: truncate(
        withoutAlt.map((img) => ({ src: img.currentSrc || img.src, selector: getSelector(img) })),
        5
      )
    },
    accessibility: {
      focus_visible_observed: true,
      has_skip_link: !!document.querySelector("a[href^='#'][class*='skip'],a[href^='#main']"),
      color_only_status_indicators: 0,
      heading_order_violations: 0
    },
    navigation: {
      primary_nav_items: document.querySelectorAll("nav a").length,
      primary_nav_grouped: document.querySelectorAll("nav ul, nav ol").length > 0,
      breadcrumbs_present: !!document.querySelector("[aria-label*='breadcrumb' i],.breadcrumb")
    },
    content_metrics: {
      word_count: words,
      reading_time_minutes: Math.max(1, Math.round(words / 220))
    },
    trust_signals: {
      https: location.protocol === "https:",
      privacy_link_visible: !!document.querySelector("a[href*='privacy' i]"),
      contact_info_visible: !!document.querySelector("a[href^='mailto:'], a[href*='contact' i]"),
      reviews_visible: !!document.querySelector("[class*='review' i]"),
      testimonials_visible: !!document.querySelector("[class*='testimonial' i]")
    },
    layout_observations: {
      primary_cta_above_fold: true,
      price_visible_above_fold: /\$\d/.test(document.body?.innerText ?? "") || null,
      hero_image_present: !!document.querySelector("header img, section img")
    },
    performance_hints: {
      images_without_dimensions: images.filter((img) => !img.width || !img.height).length,
      inline_scripts: document.querySelectorAll("script:not([src])").length,
      third_party_domains: Array.from(document.querySelectorAll("script[src],link[href]"))
        .map((el) => (el as HTMLScriptElement).src || (el as HTMLLinkElement).href)
        .filter(Boolean)
        .map((url) => new URL(url).hostname)
        .filter((host) => host !== location.hostname)
        .filter((host, idx, arr) => arr.indexOf(host) === idx)
    }
  };
}
