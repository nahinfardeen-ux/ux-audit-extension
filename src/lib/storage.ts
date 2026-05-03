const ENV_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY?.trim() || null;

export async function getApiKey(): Promise<string | null> {
  const value = await chrome.storage.local.get("anthropicApiKey");
  return value.anthropicApiKey ?? ENV_API_KEY;
}

export async function setApiKey(apiKey: string): Promise<void> {
  await chrome.storage.local.set({ anthropicApiKey: apiKey });
}

export async function incrementCostUsage(inputTokens: number, outputTokens: number): Promise<void> {
  const month = new Date().toISOString().slice(0, 7);
  const key = `usage:${month}`;
  const value = await chrome.storage.local.get(key);
  const current = value[key] ?? { input: 0, output: 0 };
  await chrome.storage.local.set({
    [key]: { input: current.input + inputTokens, output: current.output + outputTokens }
  });
}
