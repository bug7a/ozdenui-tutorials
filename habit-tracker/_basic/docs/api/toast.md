# Toast

Short messages that come and go: success, error, loading, and actions like Undo.

- file: `_basic/comp/toast.js`
- examples: `_basic/examples/toast.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Toast

`_basic/comp/toast.js` v26.12

Params:

- `key: ""`: Same key: updates the visible toast.
- `type: "info"`: "success", "error", "warning", "info", "loading"
- `titleText: ""`
- `messageText: ""`
- `allowHtml: 0`: 0: titleText and messageText are shown as text. 1: As HTML (use only your own texts).
- `duration: null`: ms. null: Toast.options.durations[type]. 0: Stays until it is closed.
- `closable: 1`: 1: Close button
- `showProgress: 1`: 1: Time bar
- `pauseOnHover: 1`
- `action: null`: { text: "Undo", onClick: function (toast) {} } onClick returns false: the toast stays open.
- `position: null`: null: Toast.options.position
- `theme: null`: null: Toast.options.theme
- `scale: null`: every size multiplied (Ex: 1.5). null: Toast.options.scale
- `onClick: null`: function (toast) {} Click on the toast (not on the buttons)
- `onClose: function (self, reason)`: reason: "timeout", "close", "action", "limit", "api"
- `style: { card, icon, texts, title, message, action, close, progress }`: (its sizes are px, multiplied by scale)

Functions: `update(values = {})`, `bump()`, `close(reason = "api")`

Of the component: `Toast.show(params = {})`, `Toast.success(message, params = {})`, `Toast.error(message, params = {})`, `Toast.promise(promise, texts = {}, params = {})`, `Toast.setOptions(values = {})`

## Notes of its source

```text
Toast - v26.12

UI COMPONENT TEMPLATE
- Short messages that come and go: "Saved", "Copied", "Could not connect"...
- Types: "success", "error", "warning", "info", "loading". Icons are drawn with SVG (no image files).
- Title, message, an action button (Ex: "Undo") and a close button.
- A time bar shows when it closes. The time stops while the mouse (or the keyboard focus)
  is on the toast, and while the browser tab is hidden.
- key: A toast with the same key is updated, not added again. (Ex: pressing "Copy" many times)
- Toast.promise(): "loading" toast that becomes "success" or "error".
- Positions: "top-right", "top-center", "top-left", "bottom-right", "bottom-center", "bottom-left".
- Themes: "light", "dark", "auto" (follows the system setting).
- maxVisible: Old toasts are closed when there are too many.
- Small screens: Toasts use the full width.
- Accessibility: Errors use role="alert", others role="status". Escape closes the focused toast.
- Scale: scale multiplies every size of a toast (its style, its shadow, its motion); the scale of
  Toast.options multiplies the places of the toasts (width, offsets, gap, smallScreenWidth). null (default):
  Toast.options.scale, else basic.uiScale (1; a page fitted with page.fit() sets 1 / page.zoom: the toasts keep
  their size on the screen).

USAGE:
Toast.success("Changes are saved.");
Toast.error("Could not save the file.", { titleText: "Upload failed", duration: 0 });
Toast.show({ type: "info", titleText: "Item deleted", messageText: "report.pdf", action: { text: "Undo", onClick: undoDelete } });
Toast.show({ key: "copy", type: "success", messageText: "Link is copied." }); // Same key: updates the visible toast
Toast.promise(saveData(), { loading: "Saving...", success: "Saved.", error: (err) => "Failed: " + err.message });
Toast.setOptions({ position: "bottom-right", theme: "dark" });
Toast.setOptions({ scale: 1.5 }); // every toast and its place x 1.5 (default: basic.uiScale)

const toast = Toast.show({ type: "loading", messageText: "Uploading 0%" });
toast.update({ messageText: "Uploading 60%" });
toast.update({ type: "success", messageText: "Uploaded." }); // Starts its timer (loading has no timer)
toast.close();
```
