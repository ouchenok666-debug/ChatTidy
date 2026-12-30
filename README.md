# ChatTidy · 拾简

[简体中文](README.zh-CN.md) · [Download](https://github.com/ouchenok666-debug/ChatTidy/releases/latest) · [Report a problem](https://github.com/ouchenok666-debug/ChatTidy/issues)

**Clean up a crowded ChatGPT sidebar without opening every chat.** Filter by title, protect conversations you want to keep, then archive or delete the rest in one reviewed batch.

Free for Chrome and Edge on desktop. The panel follows the page language, with Simplified Chinese on Chinese pages and English elsewhere. Unofficial and independent of OpenAI.

## Install in under a minute

1. Download **ChatTidy-v0.2.0.zip** from [Releases](https://github.com/ouchenok666-debug/ChatTidy/releases) and extract it. For an alternative download, use **Code → Download ZIP** on the repository page.
2. Open `chrome://extensions` or `edge://extensions`. Turn on **Developer mode**.
3. Click **Load unpacked**. Select the extracted folder that directly contains `manifest.json`. Keep that folder on your computer.
4. Open [ChatGPT](https://chatgpt.com/), expand the sidebar and click **ChatTidy** in the extensions menu.

To update, replace the three extension files in the same folder, reload the extension, then refresh the ChatGPT tab. Removing the extension clears local protections.

## Try it without deleting anything

Search for a title, select one chat and click **Check menu**. This only checks whether the extension can identify the delete menu item. Click **Protect** on important chats to exclude them from selection. Click **Protected** to unlock.

| Action | What happens |
| --- | --- |
| Select all / Invert | Applies to matching, unprotected chats currently loaded in the sidebar. Filtering and refreshing reset selection. |
| Archive | Review the titles and confirm. You can restore archived chats in ChatGPT. |
| Delete | Review the list and acknowledge permanent deletion. Files are kept by default. |
| Also delete files | Explicitly opt in for this batch. If the file option cannot be verified, processing stops. |
| Stop batch | Stops further actions. Submitted actions cannot be recalled. |

**Deletion is permanent.** Check for chats linked to scheduled tasks, which may pause. Start with a small archive batch. Keep the tab active and avoid interacting with the page until the batch finishes. [ChatGPT help](https://help.openai.com/en/articles/8809935)

## What to expect

ChatTidy uses the site's visible menus one chat at a time. Scroll the sidebar to load older chats, then click **Refresh**. The count measures sidebar changes. It cannot certify server-side deletion. If a batch stops, cancel any open dialog and check the sidebar before retrying. Changes to ChatGPT or unsupported languages can interrupt a batch.

## Privacy and permissions

- **activeTab + scripting** run the panel when you click the extension on chatgpt.com. It reads sidebar titles, chat links and confirmation controls.
- **storage** keeps protected chat IDs in your local browser profile. Protection applies only to ChatTidy.
- No analytics, external backend, private API calls or API keys. ChatGPT processes actions through your existing session. The extension does not collect message bodies or file contents.

## Testing and feedback

With Node.js and Chrome installed, run `npm install --no-save playwright`, then `node test-en.cjs` and `node test.cjs` from the repository root. Set the BROWSER environment variable to `msedge` for Edge. The tests use intercepted pages and fictional chats. English and file deletion have been tested on simulated pages. Earlier Chinese builds also completed live chat-only deletion on Edge.

If you try ChatTidy, [open an issue](https://github.com/ouchenok666-debug/ChatTidy/issues/new) with your browser, page language and what worked or failed. Remove chat titles, links, account details and files before sharing.

You may download, install and use ChatTidy for free.
