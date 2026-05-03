import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./settings.css";
import { getApiKey, setApiKey } from "../lib/storage";

function Settings(): JSX.Element {
  const [apiKey, setApiKeyState] = useState("");
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    void (async () => {
      setApiKeyState((await getApiKey()) ?? "");
    })();
  }, []);

  async function save(): Promise<void> {
    await setApiKey(apiKey.trim());
    setStatus("Saved");
    setTimeout(() => setStatus(""), 1500);
  }

  return (
    <main className="settings">
      <h1>Audit Lens Settings</h1>
      <label>
        Anthropic API Key
        <input
          type="password"
          value={apiKey}
          onChange={(event) => setApiKeyState(event.target.value)}
          placeholder="sk-ant-..."
        />
      </label>

      <button onClick={() => void save()}>Save settings</button>
      {status && <p>{status}</p>}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Settings />);
