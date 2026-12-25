# ImageView

A place to look at a picture or a plot: zoom with the wheel or two fingers, move with a drag, a small toolbar. A plot that is drawn again does not blink. Light, dark and minimal themes.

- file: `_basic/comp/image-view.js`
- examples: `_basic/examples/image-view.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

## ImageView

`_basic/comp/image-view.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: "100%"`
- `height: 360`
- `imageFile: ""`: A file, an address or a data: address. "": empty
- `altText: ""`: What the picture shows, for a screen reader
- `minZoom: 0.1`: 1 is 100%. (A big picture can always go down to its fitted size.)
- `maxZoom: 8`
- `zoomStep: 1.25`: A button or a key: multiplies the zoom
- `enlargeToFit: 0`: 1: a picture smaller than the box also grows to fit (a vector drawing). 0: it stays at 100%
- `wheelZoom: 1`: 0: the wheel is left to the page around it (a viewer in a long page)
- `pixelatedZoom: 3`: From this zoom the pixels stay sharp. 0: never
- `showToolbar: 1`
- `emptyText: "No image"`
- `errorText: "This image can not be opened."`
- `ariaLabel: "Image viewer"`
- `buttonTexts: { zoomOut, actualSize, zoomIn, fit }`: For a screen reader
- `onLoad: function (self)`: self.naturalWidth, self.naturalHeight
- `onError: function (self)`
- `onZoomChange: function (self)`: self.zoomLevel
- `styleName: "light"`: "light", "dark" or a name added to ImageView.styles
- `style: { box, image, toolbar, toolButton, zoomText, empty, error, focus }`: Light style package (default)

Functions: `setImage(file, altText = box.altText)`, `clearImage()`, `zoomIn()`, `zoomOut()`, `zoomToFit()`, `zoomToActualSize()`, `setZoomLevel(zoom)`, `setShowToolbar(value)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
ImageView - v26.11

UI COMPONENT
- A place to look at a picture: a photo, or a plot drawn by a program. It opens fitted to the box.
- Zoom: the mouse wheel and a trackpad pinch (around the mouse), two fingers on a touch screen (around the fingers),
  the buttons of its toolbar. A double click goes to 100% at the mouse, and back to the fitted size.
- Move: drag it. A picture bigger than the box can not leave a gap at its edges; a smaller one stays in the middle.
- Keyboard (when it has the focus): + - zoom, 0 fits, 1 is 100%, the arrows move.
- The fitted size follows the size of the box. (After a zoom the picture keeps its zoom.)
- A file, an address or a data: address (a picture in the memory, Ex: a plot of Python or a canvas).
- A plot that is drawn again does not blink: setImage() keeps the old picture until the new one is ready, and a new
  picture of the same size keeps the zoom and the place. (A picture of another size opens fitted.)
- The pixels stay sharp from 300% up (pixelatedZoom), to look at a picture pixel by pixel.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (ImageView.styles), or later with setTheme().

USAGE:
const view = ImageView({ width: 600, height: 400, imageFile: "photo.jpg", altText: "A cat" });
view.setImage("data:image/png;base64,...");
view.clearImage();
view.zoomIn();
view.zoomOut();
view.zoomToFit();
view.zoomToActualSize();         // 100%
view.setZoomLevel(2);            // 200%
println(view.zoomLevel);         // read it
view.setShowToolbar(0);
view.setTheme("dark");           // the picture and its zoom stay
ImageView({ styleName: "dark", enlargeToFit: 1, onZoomChange: function (self) { println(self.zoomLevel); } });
ImageView({ style: { image: { color: "white" } } }); // A ground behind a transparent picture
```
