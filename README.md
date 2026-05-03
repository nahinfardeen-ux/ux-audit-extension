# Audit Lens

Chrome Extension (Manifest V3) that injects a floating toolbar and generates UX audit reports with Claude.

## Run in Chrome

1. Install dependencies:
   - `npm install`
2. Build extension assets:
   - `npm run build`
3. Open Chrome at `chrome://extensions`
4. Enable **Developer mode**
5. Click **Load unpacked**
6. Select the `dist` folder from this project
7. Open extension **Details** -> **Extension options**
8. Set your Anthropic API key
9. Open any normal website and click the Audit Lens extension icon to show the floating toolbar

## Development mode

- Run watch build: `npm run dev`
- Reload the extension in `chrome://extensions` after changes

## Notes

- Toolbar does not run on restricted pages like `chrome://*` or Chrome Web Store pages.
- API key is stored in `chrome.storage.local`.
- Output report downloads as `.docx`.
# ux-audit-extension
