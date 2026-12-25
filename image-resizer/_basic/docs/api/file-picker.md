# FilePicker

Drop zone and file dialog that lists the chosen files with image previews and sizes.

- file: `_basic/comp/file-picker.js`
- examples: `_basic/examples/file-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## FilePicker

`_basic/comp/file-picker.js` v26.11

Params:

- `key: "0"`
- `width: 360`
- `height: "auto"`
- `zoneHeight: 170`
- `multiple: 0`: 1: Select more than one file. New files are added to the list.
- `directory: 0`: 1: Select a folder (all files in it). Click only, not drag.
- `accept: ""`: Ex: "image/*", ".pdf,.docx", "image/png,image/jpeg"
- `maxSize: 0`: Bytes. 0: No limit. Ex: 5 * 1024 * 1024 (5 MB)
- `maxFiles: 0`: 0: No limit (only for multiple: 1)
- `enabled: 1`
- `showIcon: 1`: 0: Hide the upload icon. (A zone too low for it hides it by itself.)
- `iconSvg: ""`: An "<svg" text of your own, drawn with currentColor. Empty: the icon of the style (box.setIconSvg())
- `iconFile: ""`: A picture of your own (a path or a data: address) in the place of the icon, with its own colors (box.setIcon())
- `animated: 0`: 1: the icon lifts under the mouse, and more while a file is dragged over. (box.setAnimated(0/1))
- `showList: 1`
- `showPreview: 1`: Image thumbnails in the list.
- `preventPageDrop: 1`: 1: A file dropped outside the zone does not open in the browser tab.
- `titleText: "Drag and drop a file here"`
- `descriptionText: "or click to select"`
- `hintText: ""`: Empty: created from accept and maxSize
- `dropText: "Drop to add"`
- `allowHtml: 0`: 1: titleText, descriptionText and dropText are HTML (only for your own texts)
- `onChange: function (self)`: self.files: [{ file, name, displayName, path, size, sizeText, type, extension, lastModified }]
- `onError: function (self, errors)`: errors: [{ type: "accept" | "maxSize" | "maxFiles", name, message }]
- `onOpenDialog: null`: function (self): the dialog of a program, in the place of the dialog of the page (see above)
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to FilePicker.styles
- `style: { zone, zoneHover, zoneDragOver, icon, title, desc, hint, item, itemName, itemSize, badge, removeButton, disabled, focus }`

Functions: `open()`, `getFiles()`, `getFileDetails()`, `removeFile(index, silent = 0)`, `clear(silent = 0)`, `addFiles(fileList)`, `setAnimated(value)`, `setIconSvg(svgText)`, `setIcon(file)`, `setEnabled(enabled)`, `setTitleText(text)`, `setDescriptionText(text)`, `refresh()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
File Picker - v26.11

UI COMPONENT TEMPLATE
- A drop zone: drag and drop files, or click (Enter/Space) to open the file dialog.
- Shows the selected files as a list (image preview, name, size, remove button).
- Supports: multiple, accept (type filter), maxSize, maxFiles, directory selection, enabled.
- A low zone (zoneHeight): what does not fit is hidden: first the icon, then the hint, then the description. The title stays.
- Everything is drawn with code (no image files needed). iconSvg: an svg icon of your own (it takes the colors of the
  style); iconFile: a picture (a png, jpg or svg file, a data: address) in its place (it keeps its own colors).
- animated: 1 (off by default): the icon lifts a little under the mouse, and lifts and grows while a file is dragged
  over the zone. Only transform changes. Off when the system asks for reduced motion.
- Style packages: "light" (default; the old name "classic" works too), "dark", "minimal", "minimalDark". Select with styleName. (FilePicker.styles)

IMPORTANT: About the file path
- Browsers do NOT give the real disk path of a file (security rule).
  You get: name, size, type, lastModified and the File object (to read or upload the file).
- In folder selection (directory: 1), "path" is the relative path in the folder. (Ex: "photos/2026/a.jpg")
- In desktop environments (Electron), "path" is the real disk path when the environment provides it. The row shows the
  name; its bubble shows the path.
- A program that has the file dialog of its system and real paths (the Python library):
  onOpenDialog: function (self) {} opens its dialog in the place of the dialog of the page, and it gives what was chosen to
  addFiles([{ name, path, size, type, lastModified, previewAddress }]): plain objects, not File objects.
  previewAddress: a picture for the list (a plain object has no blob to make one from).
  getFileDetails(): the files without their File objects, for a program that keeps them as text.
```
