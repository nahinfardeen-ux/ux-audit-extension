import React from "react";
import { createRoot } from "react-dom/client";
import "./popup.css";

function Popup(): JSX.Element {
  async function openToolbar(): Promise<void> {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const response = await chrome.runtime.sendMessage({
      type: "audit-lens:toggle-toolbar-in-tab",
      tabId: activeTab?.id
    });
    if (!response?.ok) {
      // Keep feedback simple in popup context.
      alert(response?.error ?? "Could not open toolbar on this tab.");
    } else {
      window.close();
    }
  }

  return (
    <main className="popup">
      <h1>Audit Lens</h1>
      <p>Open the floating toolbar and run UX audit.</p>
      <button onClick={() => void openToolbar()}>Open Toolbar</button>
      <button onClick={() => chrome.runtime.openOptionsPage()}>Open Settings</button>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Popup />);
