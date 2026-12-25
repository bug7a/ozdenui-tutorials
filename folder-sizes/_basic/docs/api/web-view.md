# WebView

An iframe box with a loading spinner, errors, messages, scaled previews and a toolbar. The previews on this site use it.

- file: `_basic/comp/web-view.js`
- examples: `_basic/examples/web-view.htm`, `_basic/examples/gallery-styled.htm`

## WebView

`_basic/comp/web-view.js` v26.12

Params:

- `key: "0"`
- `width: 400`
- `height: 300`
- `url: ""`: "": Nothing is loaded (placeholder is shown)
- `htmlText: ""`: HTML text instead of a URL (srcdoc). NOTE: Not "html": that is the innerHTML setter of a basic.js Box.
- `ariaLabel: "Web view"`: the name a screen reader says (the title of the iframe)
- `sandbox: null`: null: No sandbox. Ex: "allow-scripts allow-same-origin allow-forms allow-popups"
- `allow: ""`: Ex: "fullscreen; clipboard-write"
- `referrerPolicy: ""`: Ex: "no-referrer"
- `lazy: 0`: 1: The browser loads the page when the box is near the screen. (loading="lazy")
- `scale: 1`: 0.5: The page is shown at half size (scaled preview). NOTE: Not "zoom": basic.js uses it for the page.
- `interactive: 1`: 0: The page can not be clicked or scrolled. (Preview)
- `autoHeight: 0`: 1: The box height follows the page height. (Same origin pages only)
- `toolbar: 0`: 1: A bar with the URL, reload and "open in a new tab" buttons (Only at create time)
- `showLoading: 1`: 1: Spinner until the page is loaded
- `emptyText: "No page"`: Shown when nothing is loaded
- `loadTimeout: 0`: Seconds. 0: No timeout. Ex: 15 -> onTimeout is called when the page is not loaded in 15 seconds.
- `onLoad: function (self)`
- `onError: function (self)`: Same origin URL of load() that could not be loaded (the browser shows its error page)
- `onTimeout: function (self)`
- `onMessage: function (self, data, event)`: Messages from the page (window.parent.postMessage)
- `onClick: function (self)`: interactive: 0 -> click on the cover
- `style: { box, loading, placeholder, error, toolbar }`

Functions: `load(url)`, `loadHtml(html)`, `reload()`, `clear()`, `getWindow()`, `getDocument()`, `postMessage(data, targetOrigin = "*")`, `getIframe()`, `setScale(scale)`, `setInteractive(interactive)`, `setAutoHeight(autoHeight)`, `showError(text)`, `hideError()`, `isLoadingPage()`

## Notes of its source

```text
WebView - v26.12

UI COMPONENT TEMPLATE
- A box that shows a web page or an HTML text in an iframe.
- load(url), loadHtml(html) (srcdoc), reload(), clear(). The iframe always fills the box (also with width: "100%").
- Loading overlay (spinner) until the page is ready, a placeholder text when nothing is loaded, and showError(text)
  for your own error messages. A same origin URL that fails (404, missing file) calls onError. Other origins can not be
  checked by the browser; loadTimeout -> onTimeout helps for pages that never load. Only the page opened by load() is
  checked: a link in the page that opens another site in the iframe (Ex: a payment page) calls onLoad, not onError.
- Messages: postMessage(data) sends to the page, onMessage(self, data, event) gets the messages of the page.
  Only the messages of this iframe are delivered. (Ex: modules in ozden-panel)
- Same origin pages: getWindow(), getDocument(), autoHeight: 1 (the box grows with the page).
- scale: 0.5 -> A scaled preview of the page (Ex: a desktop page in a small card).
- interactive: 0 -> A transparent cover over the page: the visitor can not click it, the box gets the clicks. (Previews)
- toolbar: 1 -> A small bar with the URL, reload and "open in a new tab" buttons.
- sandbox / allow / referrerPolicy / loading attributes of the iframe can be set with params.
- remove() removes the message listener and unloads the page.

USAGE:
const view = WebView({ width: "100%", height: 400, url: "module1/index.htm", onLoad: (self) => println("ready") });
view.load("https://example.com");
view.loadHtml("<h1>Hello</h1>");
view.postMessage({ type: "theme", value: "dark" });
WebView({ url: "page.htm", onMessage: (self, data) => println(data.type) });
WebView({ url: "page.htm", scale: 0.5, interactive: 0, onClick: (self) => basic.go("page.htm") });
```
