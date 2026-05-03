import { extractDomSnapshot } from "./dom-extractor";
import type { PageSection } from "../types/audit";
import { getApiKey, setApiKey } from "../lib/storage";
import toolbarCss from "./toolbar.css?inline";

const STORAGE_KEY = "audit-lens-toolbar-position";
type AuditMode = "test_api" | "full_audit";
type ReportFormat = "docx" | "pdf";

let host: HTMLDivElement | null = null;
let activeShadowRoot: ShadowRoot | null = null;
type ToolbarBridge = { show: () => void; toggle: () => void };

function loadPosition(): { top: number; left: number } | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function savePosition(pos: { top: number; left: number }): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
}

function setStatus(shadowRoot: ShadowRoot, tone: "idle" | "working" | "success" | "error", text: string): void {
  const statusPill = shadowRoot.querySelector("#status-pill");
  if (!statusPill) return;
  statusPill.className = `status-pill ${tone}`;
  statusPill.textContent = text;
}

function isExtensionContextReady(): boolean {
  try {
    return Boolean(chrome?.runtime?.id);
  } catch {
    return false;
  }
}

async function sendRuntimeMessage<T>(message: unknown): Promise<T> {
  if (!isExtensionContextReady()) {
    throw new Error("Extension was reloaded. Refresh this page, then open Audit Lens again.");
  }
  try {
    return (await chrome.runtime.sendMessage(message)) as T;
  } catch (error) {
    throw new Error(
      String(error).includes("Extension context invalidated")
        ? "Extension was reloaded. Refresh this page, then open Audit Lens again."
        : String(error)
    );
  }
}

function getSectionName(element: Element, index: number): string {
  const role = element.getAttribute("role");
  const ariaLabel = element.getAttribute("aria-label");
  const heading = element.querySelector("h1,h2,h3")?.textContent?.trim();
  const tag = element.tagName.toLowerCase();
  if (ariaLabel) return ariaLabel;
  if (role === "navigation" || tag === "nav") return "Top navigation";
  if (role === "banner" || tag === "header") return "Header";
  if (tag === "footer") return "Footer";
  if (heading) return heading.slice(0, 80);
  if (index === 0) return "Hero section";
  return `Page section ${index + 1}`;
}

function collectPageSections(): PageSection[] {
  const candidates = Array.from(
    document.querySelectorAll("header, nav, main > section, section, [role='banner'], [role='navigation'], footer, form")
  );
  const seen = new Set<Element>();
  return candidates
    .filter((element) => {
      if (seen.has(element)) return false;
      seen.add(element);
      const rect = element.getBoundingClientRect();
      return rect.width > 80 && rect.height > 40;
    })
    .slice(0, 30)
    .map((element, index) => {
      const rect = element.getBoundingClientRect();
      return {
        name: getSectionName(element, index),
        rect: {
          x: Math.max(0, rect.x),
          y: Math.max(0, rect.y + window.scrollY),
          width: rect.width,
          height: rect.height
        }
      };
    });
}

function makeDraggable(shadowRoot: ShadowRoot, root: HTMLElement): void {
  const brand = shadowRoot.querySelector(".brand") as HTMLElement | null;
  if (!brand) return;

  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  brand.addEventListener("pointerdown", (event) => {
    dragging = true;
    brand.setPointerCapture(event.pointerId);
    const rect = root.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    brand.style.cursor = "grabbing";
  });

  brand.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    root.style.left = `${event.clientX - offsetX}px`;
    root.style.top = `${event.clientY - offsetY}px`;
    root.style.transform = "none";
  });

  brand.addEventListener("pointerup", () => {
    dragging = false;
    brand.style.cursor = "grab";
    savePosition({
      top: parseInt(root.style.top || "16", 10),
      left: parseInt(root.style.left || "16", 10)
    });
  });
}

async function runAudit(
  shadowRoot: ShadowRoot,
  auditMode: AuditMode,
  reportFormat: ReportFormat,
  pageContext: string
): Promise<void> {
  setStatus(shadowRoot, "working", auditMode === "test_api" ? "Checking API connection..." : "Preparing page audit...");
  const domSnapshot = extractDomSnapshot();
  const pageSections = collectPageSections();
  setStatus(shadowRoot, "working", "Page snapshot ready. Contacting backend...");
  let response: { ok?: boolean; message?: string; error?: string };
  try {
    response = await sendRuntimeMessage({
      type: "audit-lens:run-audit",
      payload: {
        domSnapshot,
        pageSections,
        devicePixelRatio: window.devicePixelRatio || 1,
        auditMode,
        reportFormat,
        pageContext
      }
    });
  } catch (error) {
    setStatus(shadowRoot, "error", error instanceof Error ? error.message : "Audit failed.");
    return;
  }
  if (response?.ok) {
    setStatus(shadowRoot, "success", response.message ?? "Complete. Report downloaded.");
  } else {
    setStatus(shadowRoot, "error", response?.error ? `Error: ${response.error}` : "Audit failed.");
  }
}

function buildToolbar(): void {
  try {
    const existing = document.getElementById("audit-lens-host") as HTMLDivElement | null;
    if (existing) {
      existing.remove();
    }
    host = document.createElement("div");
    host.id = "audit-lens-host";
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.zIndex = "2147483647";
    host.style.pointerEvents = "none";
    document.documentElement.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "closed" });
    activeShadowRoot = shadowRoot;

    const root = document.createElement("div");
    root.className = "audit-lens-root";
    root.style.pointerEvents = "auto";

  let auditMode: AuditMode = "test_api";
  let reportFormat: ReportFormat = "docx";
  let pageContext = "";

  root.innerHTML = `
    <style>${toolbarCss}</style>
    <div class="toolbar-header">
      <div class="brand">
        <div class="brand-title">AUDIT LENS</div>
        <div class="brand-subtitle">@fardeen</div>
      </div>
      <button class="icon-btn" id="settings-btn" title="Settings" aria-label="Settings">
        <svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5Z" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.36a1.7 1.7 0 0 0-1 .64V20a2 2 0 0 1-4 0v-.09a1.7 1.7 0 0 0-1-.64 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.64 15a1.7 1.7 0 0 0-.64-1H4a2 2 0 0 1 0-4h.09a1.7 1.7 0 0 0 .64-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.64a1.7 1.7 0 0 0 1-.64V4a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1 .64 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.36 9c.27.36.49.76.64 1H20a2 2 0 0 1 0 4h-.09c-.15.24-.37.64-.51 1Z" />
        </svg>
      </button>
    </div>
    <div class="options-panel open" id="audit-panel">
      <div class="modal-title">Audit setup</div>
      <label class="field">
        <span class="field-label">Page / business context for Claude</span>
        <textarea
          id="page-context-input"
          rows="5"
          placeholder="Example: This is a SaaS landing page for startup founders. The main goal is to make visitors book a demo. Target users are non-technical business owners. Please evaluate the page based on this goal."
        ></textarea>
      </label>
      <label class="field">
        <span class="field-label">Audit action</span>
        <select id="audit-mode-select">
          <option value="test_api">Check API connection</option>
          <option value="full_audit">Full audit</option>
        </select>
      </label>
      <label class="field">
        <span class="field-label">Download format</span>
        <select id="report-format-select">
          <option value="docx">DOCX</option>
          <option value="pdf">PDF</option>
        </select>
      </label>
      <button class="run-btn" id="run-audit-btn">Run Audit</button>
      <div class="status-pill" id="status-pill"></div>
      <p class="helper-text">Context is treated as a strict instruction for the audit.</p>
    </div>
    <div class="options-panel panel-hidden" id="settings-panel">
      <div class="settings-header">
        <div>
          <div class="modal-title">Settings</div>
          <p class="modal-subtitle">Manage your API key for Audit Lens.</p>
        </div>
      </div>
      <div class="settings-card">
        <label class="field">
          <span class="field-label">Anthropic API key</span>
          <input
            id="api-key-input"
            type="password"
            placeholder="sk-ant-..."
            autocomplete="off"
          />
        </label>
        <p class="helper-text">Your key is stored locally in this Chrome browser and is used only for audit requests.</p>
      </div>
      <div class="settings-actions">
        <button class="run-btn" id="save-settings-btn">Save Settings</button>
        <button class="secondary-btn" id="back-to-audit-btn">Back to Audit Setup</button>
      </div>
      <div class="settings-message" id="settings-message"></div>
    </div>
  `;

    shadowRoot.appendChild(root);

    makeDraggable(shadowRoot, root);

    (shadowRoot.querySelector("#audit-mode-select") as HTMLSelectElement).addEventListener("change", (event) => {
      auditMode = (event.target as HTMLSelectElement).value as AuditMode;
    });

    (shadowRoot.querySelector("#report-format-select") as HTMLSelectElement).addEventListener("change", (event) => {
      reportFormat = (event.target as HTMLSelectElement).value as ReportFormat;
    });

    (shadowRoot.querySelector("#page-context-input") as HTMLTextAreaElement).addEventListener("input", (event) => {
      pageContext = (event.target as HTMLTextAreaElement).value.trim();
    });

    (shadowRoot.querySelector("#run-audit-btn") as HTMLButtonElement).addEventListener("click", async () => {
      await runAudit(shadowRoot, auditMode, reportFormat, pageContext);
    });

    const auditPanel = shadowRoot.querySelector("#audit-panel") as HTMLElement;
    const settingsPanel = shadowRoot.querySelector("#settings-panel") as HTMLElement;
    const apiKeyInput = shadowRoot.querySelector("#api-key-input") as HTMLInputElement;
    const settingsMessage = shadowRoot.querySelector("#settings-message") as HTMLElement;

    (shadowRoot.querySelector("#settings-btn") as HTMLButtonElement).addEventListener("click", async () => {
      auditPanel.classList.add("panel-hidden");
      settingsPanel.classList.remove("panel-hidden");
      settingsMessage.textContent = "";
      try {
        apiKeyInput.value = (await getApiKey()) ?? "";
      } catch {
        settingsMessage.textContent = "Extension was reloaded. Refresh this page before editing settings.";
      }
      apiKeyInput.focus();
    });

    (shadowRoot.querySelector("#back-to-audit-btn") as HTMLButtonElement).addEventListener("click", () => {
      settingsPanel.classList.add("panel-hidden");
      auditPanel.classList.remove("panel-hidden");
    });

    (shadowRoot.querySelector("#save-settings-btn") as HTMLButtonElement).addEventListener("click", async () => {
      try {
        await setApiKey(apiKeyInput.value.trim());
        settingsMessage.textContent = "Settings saved.";
      } catch {
        settingsMessage.textContent = "Could not save. Refresh this page and try again.";
      }
      setTimeout(() => {
        settingsMessage.textContent = "";
      }, 1800);
    });
  } catch {
    renderEmergencyToolbar();
  }
}

function toggleToolbar(): void {
  if (host) {
    host.remove();
    host = null;
    activeShadowRoot = null;
    return;
  }
  buildToolbar();
}

function showToolbar(): void {
  buildToolbar();
}

function registerToolbarBridge(): void {
  (globalThis as unknown as { __auditLensBridge?: ToolbarBridge }).__auditLensBridge = {
    show: showToolbar,
    toggle: toggleToolbar
  };
}

if (isExtensionContextReady()) {
  try {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === "audit-lens:ping") {
        return;
      }
      if (message.type === "audit-lens:toggle-toolbar") {
        toggleToolbar();
      }
      if (message.type === "audit-lens:show-toolbar") {
        showToolbar();
      }
      if (message.type === "audit-lens:audit-status") {
        if (activeShadowRoot && typeof message.message === "string") {
          setStatus(activeShadowRoot, "working", message.message);
        }
      }
      if (message.type === "audit-lens:set-toolbar-visible") {
        if (host) {
          host.style.display = message.visible === false ? "none" : "";
        }
      }
    });
  } catch {
    // The page may still contain an old content script after extension reload.
  }
}

registerToolbarBridge();

function renderEmergencyToolbar(): void {
  const existing = document.getElementById("audit-lens-emergency");
  if (existing) return;
  const bar = document.createElement("div");
  bar.id = "audit-lens-emergency";
  bar.style.position = "fixed";
  bar.style.top = "16px";
  bar.style.left = "16px";
  bar.style.zIndex = "2147483647";
  bar.style.background = "#111827";
  bar.style.color = "#f9fafb";
  bar.style.borderRadius = "10px";
  bar.style.padding = "10px 12px";
  bar.style.fontFamily = "Arial, sans-serif";
  bar.style.fontSize = "12px";
  bar.textContent = "Audit Lens loaded (fallback mode). Reload page and click extension.";
  document.documentElement.appendChild(bar);
}
