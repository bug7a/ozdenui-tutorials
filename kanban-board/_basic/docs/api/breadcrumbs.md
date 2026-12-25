# Breadcrumbs

Shows where the current page is in a hierarchy: Home / Products / Laptops. Light, dark and minimal themes.

- file: `_basic/comp/breadcrumbs.js`
- examples: `_basic/examples/breadcrumbs.htm`, `_basic/examples/media-view.htm`

## Breadcrumbs

`_basic/comp/breadcrumbs.js` v26.09

Params:

- `key: "0"`
- `width: "auto"`: "auto": Wraps the items. A number or "100%": Fixed width.
- `height: "auto"`
- `items: []`: [{ text, key, url, iconFile, data }] or ["Home", "Products"]
- `separator: "chevron"`: "chevron" or a text. (Ex: "/", "›", "•")
- `maxItems: 0`: 0: No collapse. Ex: 4 -> Home / … / Laptops / Lenovo
- `itemsBeforeCollapse: 1`
- `itemsAfterCollapse: 2`
- `maxItemWidth: 180`: Long texts are cut with "...". 0: No limit.
- `wrap: 0`: 1: Items move to the next line when there is no space.
- `trimOnClick: 0`: 1: Clicking an item removes the items after it. (In-app navigation)
- `currentClickable: 0`: 1: The last item can be clicked too.
- `enabled: 1`
- `ariaLabel: "Breadcrumb"`
- `onClick: function (self, item, index)`: return false: Do not go to item.url
- `onChange: function (self)`: When items change with code or trimOnClick.
- `styleName: "light"`
- `style: { layout, item, itemHover, current, separator, icon, focus, disabled }`

Functions: `setItems(items, silent = 0)`, `getItems()`, `getCurrentItem()`, `addItem(item)`, `goTo(index)`, `back()`, `clickItem(index, event)`, `expand()`, `collapse()`, `setSeparator(separator)`, `setMaxItems(maxItems)`, `setEnabled(enabled)`, `refresh()`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
Breadcrumbs - v26.09

UI COMPONENT TEMPLATE
- Shows the location of the current page in a hierarchy. (Ex: Home / Products / Laptops)
- Style packages: light, dark, minimal and minimalDark.
- The last item is the current page: not clickable, bold, aria-current="page".
- Separator: "chevron" (drawn with code) or any text. (Ex: "/", "›", "•")
- Collapse: With maxItems, the middle items are shown as "…". Click it to expand.
- Items can have an icon (iconFile) and a url.
- Keyboard: Tab to focus an item, Enter or Space to click.

ITEM: { text, key, url, iconFile, data }
- A string is also accepted: "Home" -> { text: "Home" }
- url: If it is set, the page goes to the url on click. (onClick can return false to stop it.)
```
