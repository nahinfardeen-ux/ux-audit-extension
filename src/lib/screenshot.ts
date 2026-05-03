export async function captureVisibleTab(tabWindowId?: number): Promise<string> {
  const dataUrl =
    typeof tabWindowId === "number"
      ? await chrome.tabs.captureVisibleTab(tabWindowId, { format: "jpeg", quality: 55 })
      : await chrome.tabs.captureVisibleTab({ format: "jpeg", quality: 55 });
  return dataUrl.replace(/^data:image\/jpeg;base64,/, "");
}
