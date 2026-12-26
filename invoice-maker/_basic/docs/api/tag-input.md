# TagInput

A field of chips for tags, keywords or e-mails, with suggestions (an arrow opens them all, as in a SelectBox), validation and paste splitting.

- file: `_basic/comp/tag-input.js`
- examples: `_basic/examples/tag-input.htm`, `_basic/examples/minimal-theme.htm`

## TagInput

`_basic/comp/tag-input.js` v26.12

Params:

- `key: "0"`
- `width: 320`
- `height: "auto"`
- `tags: []`: ["audio", "guide"]
- `suggestions: []`: ["audio", "fitness", ...] Shown while typing. (Tags that are already added are hidden.)
- `allowCustom: 1`: 0: Only the suggestions can be added.
- `showSuggestionsOnFocus: 0`: 1: The suggestion list opens also when the input is empty.
- `showArrow: 0`: 1: An arrow at the end of the field opens and closes the whole list (only when there are suggestions). (Only at create time)
- `maxSuggestions: 8`
- `maxTags: 0`: 0: No limit
- `minLength: 1`
- `maxLength: 32`
- `lowercase: 0`: 1: "Audio" -> "audio"
- `separators: ","`: Characters that end a tag while typing and when a text is pasted. (Enter always works.)
- `placeholder: "Add a tag..."`
- `emptyText: "No suggestions"`: Suggestion list, when the typed text does not match. (allowCustom: 0)
- `enabled: 1`
- `ariaLabel: "Tags"`
- `validate: function (tag, self)`: Returns an error text, or "" when the tag is ok.
- `onChange: function (self)`: self.getTags()
- `onAdd: function (self, tag)`
- `onRemove: function (self, tag)`
- `onReject: function (self, tag, reason)`: reason: "duplicate", "max", "short", "long", "notAllowed", "invalid" (or the validate() text)
- `messages: { duplicate, max, short, long, notAllowed, remove }`
- `useScrollBar: 1`: basic/scroll-bar.js on a long suggestion list (when it is loaded before). 0: no bar.
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to TagInput.styles
- `style: { field, fieldHover, fieldFocus, fieldError, input, placeholder, tag, tagHover, tagSelected, tagText, tagRemove, panel, scrollBar, option, optionActive, highlight, empty, message, counter, disabled }`: Light style package (default)

Functions: `getTags()`, `addTag(tag, silent = 0)`, `removeTag(tag, silent = 0)`, `setTags(tags, silent = 0)`, `clear(silent = 0)`, `setSuggestions(suggestions)`, `setEnabled(enabled)`, `setPlaceholder(text)`, `setMaxTags(max)`, `focus()`, `blur()`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Tag Input - v26.12

UI COMPONENT TEMPLATE
- A field that holds a list of small "chips" (tags, keywords, e-mail addresses, categories...).
- Type a text and press Enter (or a separator like ",") to add a tag. The tags are shown as chips with a remove (x) button.
- Suggestions: a list of known tags is shown under the field while typing. (ArrowUp / ArrowDown, Enter, mouse)
  allowCustom: 0 -> Only the suggestions can be added (Ex: fixed categories).
  showArrow: 1 -> An arrow at the end of the field, as in SelectBox: it opens the whole list of the suggestions that are
  not added yet (a new text can still be typed; allowCustom).
  A long list scrolls, with the bar of basic/scroll-bar.js (v26.12) when it is loaded before, made the first time it
  scrolls (useScrollBar: 0 -> no bar).
- Rules: unique (case-insensitive), maxTags, minLength / maxLength, lowercase, and a custom validate() function.
  A rejected tag shakes the field, shows the reason under it and calls onReject.
- Paste: "audio, guide; sale" is split into tags with the separators.
- Keyboard: Enter / separator adds. Backspace on an empty input selects the last chip, Backspace again removes it.
  ArrowLeft / ArrowRight move between the chips, Delete removes the selected chip. Escape closes the suggestions.
- Counter: "3 / 5" when there is a maxTags limit.
- Accessibility: The chips have role="listitem" and aria-labels, the suggestion list is a listbox.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "minimal", "minimalDark".
  Select with styleName. (TagInput.styles)
- Everything is drawn with code (no image files needed).

USAGE:
const tags = TagInput({
    width: 320,
    tags: ["audio", "guide"],
    suggestions: ["audio", "fitness", "guide", "sale", "home", "news"],
    maxTags: 5,
    onChange: (self) => println(self.getTags().join(", ")),
});
tags.addTag("sale");            // Returns 1 when added, 0 when rejected. onChange is called.
tags.setTags(["a", "b"], 1);    // silent: onChange is not called
tags.removeTag("a");
TagInput({ allowCustom: 0, suggestions: ["Red", "Green", "Blue"], placeholder: "Pick a color" });
TagInput({ validate: (tag) => (/^\S+@\S+\.\S+$/.test(tag)) ? "" : "Not an e-mail address", placeholder: "Add an e-mail" });
TagInput({ styleName: "dark" });
```
