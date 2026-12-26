# SearchResults

The result list that opens under a search input, like an autocomplete or a command palette.

- file: `_basic/comp/search-results.js`
- needs: `_basic/comp/search-input.js`
- examples: `_basic/examples/search-results.htm`

## SearchResults

`_basic/comp/search-results.js` v26.09

Params:

- `key: "0"`
- `anchor: null`: The basic.js object the list opens under. (Ex: a SearchInput)
- `anchorAlign: "right"`: "right": the right edges meet, "left": the left edges meet.
- `matchAnchorWidth: 0`: 1: the list is as wide as the anchor (both edges meet; maxWidth is not used). setMatchAnchorWidth()
- `maxWidth: 380`
- `maxHeightRatio: 0.7`: Of the screen height.
- `offsetY: 6`: Space between the anchor and the list.
- `screenMargin: 8`: The list never comes closer than this to the edge of the screen.
- `emptyText: "No results for \"{query}\""`: {query} is replaced by the text that was searched.
- `showEmpty: 1`: 0: The list is not opened at all when there is no result.
- `hintText: "↑ ↓ to move · Enter to open · Esc to close"`
- `showHint: 1`
- `showGroups: 1`
- `openOnFocus: 1`: Focus on the input opens the last results again.
- `closeOnBlur: 1`
- `useScrollBar: 1`: basic/scroll-bar.js. 0: the scrollbar of the browser.
- `zIndexValue: 1000`: WHY: "zIndex" is a basic.js property of every box, the name is taken.
- `ariaLabel: "Search results"`
- `createItemView: null`: function (item, index, self) {} -> Your own row. (Optional)
- `onSelect: function (self, item, index)`
- `onOpen: function (self)`
- `onClose: function (self)`
- `onActiveChange: function (self, item, index)`
- `styleName: "light"`: "light" ("classic": its old name), "dark", "modern" or a name added to SearchResults.styles
- `style: { box, group, item, itemText, itemDesc, empty, hint, scrollBar }`: Light style package (default)

Functions: `setItems(newItems, searchedText = "")`, `getItems()`, `open()`, `close()`, `setActiveIndex(index)`, `getActiveIndex()`, `moveActive(delta)`, `selectIndex(index)`, `selectActive()`, `attachTo(element)`, `detach()`, `refresh()`, `setMatchAnchorWidth(value)`

Style packages: `light`, `dark`, `modern`, `classic`

## Notes of its source

```text
Search Results - v26.09

UI COMPONENT
- The result list that opens under a search input. (Command palette / autocomplete.)
- The items are plain objects: { text, description, group }. Anything else you put in them comes back
  to you in onSelect, so the page decides what "opening a result" means.
- Group headers: the items are shown in the order they are given, and a new "group" value starts
  a new header. (Ex: "Pages", "Users", "Orders")
- It is always created on the page and placed with fixed position, so it is never clipped by the
  bar or the group it is called from, and it stays on the screen on a small screen.
- The width: maxWidth (default 380) whatever the width of the anchor; matchAnchorWidth: 1
  makes the list as wide as the anchor, so both edges meet on a phone and on a wide screen (maxWidth is not used
  then). Never wider than the screen. setMatchAnchorWidth(). Sample: _basic/examples/search-results.htm
- The list scrolls with basic/scroll-bar.js (ScrollBar), not with the scrollbar of the browser.
- attachTo(inputElement) does the whole keyboard work: ArrowUp / ArrowDown move, Enter opens,
  Escape closes, focus reopens the last results and blur closes them.
- The texts are written with plainText (textContent), so a name with < or & is shown as it is.
- Style packages: "light" (default; the old name "classic" works too), "dark", "modern". Select with styleName. (SearchResults.styles)

USAGE:
const results = SearchResults({
    anchor: searchInput,                  // The object the list opens under
    styleName: "dark",
    onSelect: function (self, item) { item.open(); },
});
searchInput.onChange = function (self) { results.setItems(findResults(self.getSearchText()), self.getSearchText()); };
results.attachTo(searchInput.txtSearch.inputElement);
results.remove();                         // Also removes its window events and its ScrollBar.
```
