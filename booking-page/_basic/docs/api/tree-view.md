# TreeView

A tree of nested items with lazy branches, keyboard and type-ahead: a file explorer, a category tree, a menu or design tool layers.

- file: `_basic/comp/tree-view.js`
- examples: `_basic/examples/tree-view.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## TreeView

`_basic/comp/tree-view.js` v26.10

Params:

- `key: "0"`
- `width: 260`
- `height: 320`: "auto": no scrolling, the tree grows with its rows.
- `items: []`: [NODE] (See NODE above)
- `value: null`: Key of the selected node. null: nothing is selected.
- `emptyText: "No items"`
- `typeAhead: 1`: 1: Typing a letter jumps to the next row that starts with it.
- `useScrollBar: 1`: basic/scroll-bar.js (when it is loaded). 0: the scrollbar of the browser.
- `enabled: 1`
- `ariaLabel: "Tree"`
- `onSelect: function (self, node)`: self.value, self.previousValue
- `onActivate: function (self, node, event)`: Double click or Enter (event.type: "dblclick" or "keydown")
- `toggleOnDoubleClick: 1`: 0: a double click does not open / close the row (Ex: it renames it)
- `onToggle: function (self, node)`: node.expanded: 1 or 0
- `onHover: function (self, node)`: node: null when the mouse leaves the rows
- `onLoadChildren: function (self, node)`: hasChildren: 1 and no children. Call self.setChildren(node.key, [...]).
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to TreeView.styles
- `style: { box, row, rowHover, rowSelected, rowFocus, arrow, icon, tag, note, disabled, empty, scrollBar }`: Light style package (default)

Functions: `setItems(items, value = box.value)`, `getItems()`, `getNode(key)`, `getParent(key)`, `getPath(key)`, `getRowElem(key)`, `getSelectedNode()`, `getNodeOfEvent(event)`, `setValue(key, silent = 0)`, `expand(key)`, `collapse(key)`, `toggle(key)`, `expandAll()`, `collapseAll()`, `reveal(key)`, `updateNode(key, props = {})`, `setChildren(key, children)`, `addNode(parentKey, node, position = -1)`, `removeNode(key)`, `setEnabled(enabled)`, `focus()`, `setEmptyText(text)`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
TreeView - v26.10

UI COMPONENT TEMPLATE
- A tree of nested items: a file explorer, a category tree, the menu of an admin panel, the layers of a design tool.
- One row is one Label (an arrow, an optional icon, the text, a tag and a soft description in it), so a tree of
  thousands of rows stays light.
- Only the changed branch is drawn again: the children of a closed item are created the first time it opens,
  closing only hides them. updateNode() paints one row, setChildren() draws one branch.
- Lazy children: hasChildren: 1 and no children -> onLoadChildren(self, node) is called when it opens,
  then the code gives them with self.setChildren(node.key, [...]).
- Keyboard (the tree takes the focus): ArrowUp / ArrowDown move the selection, ArrowRight opens (or goes to the
  first child), ArrowLeft closes (or goes to the parent), Home, End, PageUp, PageDown, Enter -> onActivate,
  Space opens / closes, typing a letter jumps to the next row that starts with it (typeAhead).
- Mouse: click selects, a click on the arrow opens / closes, a double click -> onActivate (and opens / closes;
  toggleOnDoubleClick: 0 -> it only activates). onActivate(self, node, event): event.type "dblclick" or "keydown".
- getRowElem(key): the element of a row (its text: [data-part=text]), Ex: to put a field over it.
- Accessibility: tree / treeitem / group roles, aria-level, aria-expanded, aria-selected, aria-activedescendant.
- onSelect is NOT called when the component is created or when the value is set with silent: 1.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "minimal", "minimalDark". Select with styleName. (TreeView.styles)
- Everything is drawn with code (no image files needed).

NODE: { key, text, iconFile, tag, tagColor, description, descriptionColor, textColor, children, expanded, hasChildren, enabled, data }
- text: Plain text (never read as HTML).
- tag: A short second text after the text, in the accent color (Ex: the type of a layer). tagColor: its own color.
- description: A soft text at the end (Ex: a size, a count, a preview). descriptionColor: its own color. style.note is
  its look. enabled: 0 -> it can not be selected or opened.
- iconFile: An image (a file or a data:image/svg+xml URI).
- children: [NODE]. expanded: 1 -> open. hasChildren: 1 -> an arrow without children (lazy, see onLoadChildren).
- data: Anything of yours. It is kept by reference.
- A string is also accepted: "Docs" -> { key: "Docs", text: "Docs" }. A node without a key gets one.

USAGE:
const tree = TreeView({
    width: 260,
    height: 400,
    items: [
        { key: "src", text: "src", expanded: 1, children: [
            { key: "src/app.js", text: "app.js", description: "4 KB" },
            { key: "src/lib", text: "lib", children: ["a.js", "b.js"] },
        ] },
        { key: "readme", text: "readme.md" },
    ],
    value: "src/app.js",
    onSelect: function (self, node) { println(node.key); },
    onActivate: function (self, node) { println("open " + node.key); },
});
tree.setValue("readme");                         // onSelect is called
tree.updateNode("readme", { description: "changed" });  // paints one row
tree.setChildren("src/lib", ["c.js"]);           // draws one branch
tree.addNode("src", { key: "src/new.js", text: "new.js" });
tree.removeNode("readme");
tree.reveal("src/lib");                          // opens the parents and scrolls to it
```
