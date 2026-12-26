# Tabs

Tab bar with underline and pill variants, counts, badges, closable tabs, a vertical mode and optional panels.

- file: `_basic/comp/tabs.js`
- examples: `_basic/examples/tabs.htm`, `_basic/examples/tabs-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Tabs

`_basic/comp/tabs.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: "auto"`
- `height: "auto"`
- `tabs: []`: [{ key, text, iconFile, count, badge, disabled, closable, selectedColor, selectedTextColor, selectedIconFile }] or ["A", "B"]
- `value: null`: Key of the active tab. null: the first enabled tab.
- `variant: "underline"`: "underline", "pill" (Only at create time)
- `vertical: 0`: 1: Tabs are stacked. (Only at create time)
- `fullWidth: 0`: 1: Tabs share the bar width equally. (Only at create time)
- `closable: 0`: 1: Every tab has a close (x) button. (A tab can also set its own "closable".)
- `addButton: 0`: 1: "+" button at the end of the bar.
- `showArrows: "auto"`: "auto": Arrow buttons when the tabs do not fit. 0: Never.
- `panels: 0`: 1: A content Box for every tab. (Only at create time)
- `panelHeight: "auto"`: Height of the panels area. Ex: 300 or "auto" (grows with the content)
- `useScrollBar: 1`: panelHeight a number: basic/scroll-bar.js on a taller panel (when it is loaded before). 0: no bar.
- `barWidth: 200`: vertical + panels: Width of the tab bar. (The panels take the rest.)
- `scale: null`: Multiplies every size. null: basic.uiScale (1, or 1 / page.zoom on a fitted page). (Only at create time)
- `enabled: 1`
- `ariaLabel: "Tabs"`
- `onChange: function (self)`: self.value, self.previousValue, self.getActiveTab()
- `onReselect: function (self)`: A click (or Enter / Space) on the active tab: self.value
- `onClose: function (self, tab)`: Return false to keep the tab.
- `onAdd: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to Tabs.styles
- `style: { bar, pillBar, tab, tabHover, tabActive, pillActive, tabDisabled, indicator, pillIndicator, icon, count, badge, close, addButton, arrow, focus, panel, scrollBar, disabled }`: Light style package (default)

Functions: `setValue(value, silent = 0)`, `getValue()`, `getActiveTab()`, `getTab(key)`, `getTabs()`, `getIndex(key = box.value)`, `setTabs(tabs, silent = 1)`, `addTab(tab, index = -1, silent = 1)`, `removeTab(key, silent = 0)`, `updateTab(key, changes)`, `setCount(key, count)`, `setBadge(key, badge = 1)`, `setTabEnabled(key, enabled)`, `setEnabled(enabled)`, `getPanel(key = box.value)`, `startPanel(key)`, `endPanel()`, `setPanelContent(key, createContent)`, `refresh()`, `focus()`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Tabs - v26.12

UI COMPONENT TEMPLATE
- THE CONTENT OF THE TABS (new pages): Tabs is the bar; the pages under it are a PageControl (_basic/comp/page-control.js),
  one page for each tab with the same key, and the onChange of the tabs opens it:
      const pages = PageControl({ width: "100%", height: 400, transition: "fade", pages: ["home", "orders"] });
      Tabs({ tabs: ["home", "orders"], value: "home", onChange: (self) => pages.open(self.value) });
  PageControl gives the pages their motion (slide, fade), hides the inactive ones from the keyboard and the screen
  readers and can be swiped. (panels: 1 stays for the pages made with it.)
- A tab bar: one tab is active, the others can be clicked. An animated indicator moves to the active tab.
- Variants: "underline" (a line under the active tab, default) and "pill" (a filled shape behind the active tab,
  like a segmented control).
- Tabs can have an icon, a count ("Orders 12"), a badge dot (something new), and can be disabled or closable (x).
- Add button ("+") at the end of the bar (addButton: 1) -> onAdd.
- Many tabs: the bar scrolls sideways (the scroll bar is hidden), arrow buttons appear at the sides, the mouse wheel scrolls
  and the active tab is scrolled into view.
- fullWidth: 1 -> the tabs share the bar width equally.
- vertical: 1 -> the tabs are stacked (Ex: settings sections). The indicator is on the left side.
- panels: 1 -> a content Box for every tab under the bar. Only the active one is shown. (New pages: a PageControl, above.)
  Fill a panel with setPanelContent(key, fn) or startPanel(key) ... endPanel(), or get it with getPanel(key).
  A panel of a fixed panelHeight scrolls, with the bar of basic/scroll-bar.js (v26.12) when it is loaded before, made the
  first time it scrolls (useScrollBar).
- Keyboard: ArrowLeft / ArrowRight (ArrowUp / ArrowDown when vertical), Home, End move between the tabs. Enter / Space
  activates, Delete closes a closable tab. Tab key moves the focus out of the bar (roving tabindex).
- Accessibility: tablist / tab / tabpanel roles, aria-selected, aria-controls.
- onChange is NOT called when the component is created or when the value is set with silent: 1.
- onReselect: a click (or Enter / Space) on the tab that is already active. Ex: back to the top of its page, or
  close what that tab opened. It is called after the tab took the focus, so it may move the focus.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark". Select with styleName. (Tabs.styles)
- Everything is drawn with code (no image files needed).
- scale: multiplies every size (the style, width / height / barWidth / panelHeight, the spaces in the code).
  Its default is basic.uiScale: on a page fitted with page.fit() (basic.uiScale = 1 / page.zoom) the tabs keep
  their size on the screen. (Needs basic.js v26.11.01 for a scale other than 1.)

TAB: { key, text, iconFile, count, badge, disabled, closable, selectedColor, selectedTextColor, selectedIconFile, ariaLabel }
- text: "": a tab with only an icon. ariaLabel: its name for a screen reader.
- selectedColor: Indicator color when the tab is active. (pill: the shape, underline: the line)
- selectedTextColor: Text color when the tab is active.
- selectedIconFile: Icon when the tab is active. (Ex: a filled version of the icon)
- A string is also accepted: "Orders" -> { key: "Orders", text: "Orders" }

USAGE:
const tabs = Tabs({
    tabs: ["All", { key: "open", text: "Open", count: 12 }, { key: "done", text: "Done", badge: 1 }],
    value: "open",
    onChange: (self) => println(self.value),
});
tabs.setValue("done");            // onChange is called
tabs.setValue("All", 1);          // silent
tabs.setCount("open", 13);
tabs.addTab({ key: "new", text: "New tab", closable: 1 });
tabs.removeTab("new");

const pages = Tabs({ width: "100%", panels: 1, panelHeight: 300, tabs: ["Details", "History"] });
pages.startPanel("Details");
    Label({ text: "Details content" });
pages.endPanel();
pages.setPanelContent("History", function () {
    Label({ text: "History content" });
});

Tabs({ variant: "pill", tabs: ["Day", "Week", "Month"] });
Tabs({ variant: "pill", tabs: [{ key: "a", text: "Report.md", closable: 1 }], style: {   // the active tab filled with ink
    pillIndicator: { color: "#1F1F1F", shadow: "none" }, pillActive: { textColor: "white" }, close: { activeColor: White(0.7) } } });
Tabs({ vertical: 1, width: 200, tabs: ["General", "Security", "Billing"] });
```
