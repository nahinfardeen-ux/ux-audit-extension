import type { DomSnapshot, PageSection } from "../types/audit";
import { runAudit, testClaudeConnection } from "../lib/claude-client";
import { generateDocxReportDataUrl } from "../lib/docx-generator";
import { generatePdfReportDataUrl } from "../lib/pdf-generator";
import { findResearchReferences } from "../lib/ux-references";

type AuditMode = "test_api" | "full_audit";
type ReportFormat = "docx" | "pdf";

chrome.runtime.onInstalled.addListener(() => {
  void chrome.action.setBadgeText({ text: "" });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) {
    return;
  }
  try {
    await showToolbarInTab(tab.id);
  } catch (error) {
    console.warn("Audit Lens: toolbar open failed for this tab.", error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "audit-lens:open-settings") {
    void chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === "audit-lens:toggle-toolbar-in-tab") {
    void toggleToolbarInTab(message.tabId)
      .then(() => sendResponse({ ok: true }))
      .catch((error: Error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message.type === "audit-lens:run-audit") {
    void runAuditFlow(message.payload, sender.tab?.windowId, sender.tab?.id)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error: Error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  return false;
});

async function runAuditFlow(
  payload: {
    domSnapshot: DomSnapshot;
    pageSections?: PageSection[];
    devicePixelRatio?: number;
    auditMode?: AuditMode;
    reportFormat?: ReportFormat;
    pageContext?: string;
  },
  tabWindowId?: number,
  tabId?: number
): Promise<{ downloadId?: number; message: string }> {
  if (payload.auditMode === "test_api") {
    await notifyAuditStatus(tabId, "Testing Claude API connection...");
    const message = await testClaudeConnection();
    await notifyAuditStatus(tabId, "API connected. No report generated.");
    return { message };
  }

  await notifyAuditStatus(tabId, "Page snapshot received. Sending audit request to Claude...");
  const userContext = payload.pageContext?.trim()
    ? `User-provided audit context/instruction: ${payload.pageContext.trim()}. Treat this context as a strict guide when judging the page purpose, target user, and success criteria.`
    : "No additional user context was provided.";
  const result = await runAudit({
    url: payload.domSnapshot.url,
    domSnapshot: payload.domSnapshot,
    pageSections: payload.pageSections,
    pageContext: `Full page audit. ${userContext}`,
    maxTokens: 8000,
    timeoutMs: 180000
  });
  await notifyAuditStatus(tabId, "Claude response received. Building report...");
  await notifyAuditStatus(tabId, "Researching supporting references...");
  const references = await findResearchReferences(result);
  const reportFormat = payload.reportFormat ?? "docx";
  const reportUrl =
    reportFormat === "pdf"
      ? await generatePdfReportDataUrl(result, payload.domSnapshot.url, undefined, [], references)
      : await generateDocxReportDataUrl(result, payload.domSnapshot.url, undefined, [], references);
  await notifyAuditStatus(tabId, "Report ready. Starting download...");
  const id = await chrome.downloads.download({
    url: reportUrl,
    filename: `audit-lens-${Date.now()}.${reportFormat}`,
    saveAs: true
  });
  await notifyAuditStatus(tabId, "Download started.");
  return { downloadId: id, message: "Complete. Report downloaded." };
}

async function notifyAuditStatus(tabId: number | undefined, message: string): Promise<void> {
  if (!tabId) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: "audit-lens:audit-status", message });
  } catch {
    // Status updates are best-effort; audit should continue if the toolbar is gone.
  }
}

async function ensureToolbarListener(tabId: number): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "audit-lens:ping" });
    return;
  } catch {
    const contentScriptPath = chrome.runtime.getManifest().content_scripts?.[0]?.js?.[0];
    if (!contentScriptPath) {
      throw new Error("Toolbar content script path is missing in manifest.");
    }
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: [contentScriptPath]
      });
    } catch (error) {
      throw new Error(
        `Unable to inject toolbar on this page. It may be a restricted Chrome page. ${String(error)}`
      );
    }
  }
}

async function toggleToolbarInTab(tabId?: number): Promise<void> {
  if (!tabId) {
    throw new Error("No active tab found.");
  }
  await showToolbarInTab(tabId);
}

async function showToolbarInTab(tabId: number): Promise<void> {
  await ensureToolbarListener(tabId);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const [result] = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          const bridge = (globalThis as unknown as { __auditLensBridge?: { show: () => void } })
            .__auditLensBridge;
          if (!bridge?.show) {
            return false;
          }
          bridge.show();
          return true;
        }
      });
      if (result?.result) {
        return;
      }
    } catch {
      // Ignore and retry below.
    }
    await ensureToolbarListener(tabId);
    await wait(120);
  }

  try {
    await chrome.tabs.sendMessage(tabId, { type: "audit-lens:show-toolbar" });
    return;
  } catch {
    throw new Error("Could not open toolbar on this tab.");
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
