# Canvas

A place to draw on: lines, rectangles, circles, polygons, texts and pictures, each with a key; a click finds the shape, a shape can be dragged, free drawing with a pen, the drawing as a picture. Light and dark looks.

- file: `_basic/comp/canvas.js`
- examples: `_basic/examples/canvas.htm`, `_basic/examples/gallery-styled.htm`

## Canvas

`_basic/comp/canvas.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: 400`
- `height: 300`
- `shapes: []`: [SHAPE]: the first shapes. Later: addShape(), setShapes()
- `drawing: 0`: 1: the mouse draws free lines with the pen
- `penColor: ""`: "": the pen color of the style
- `penWidth: 3`
- `ariaLabel: "A drawing"`
- `onClick: function (self, x, y, shape)`: shape: the shape at that place (the top one), or null
- `onShapeMove: function (self, shape)`: A draggable shape was put down at its new place.
- `onDrawEnd: function (self, shape)`: A free line is finished: it is in the list (shape.key).
- `styleName: "light"`: "light", "dark" or a name added to Canvas.styles
- `style: { box, pen, shape, text, image }`: Light style package (default)

Functions: `addShape(shape)`, `addLine(x1, y1, x2, y2, look = {})`, `addRect(x, y, width, height, look = {})`, `addCircle(x, y, radius, look = {})`, `addEllipse(x, y, radiusX, radiusY, look = {})`, `addPolyline(points, look = {})`, `addPolygon(points, look = {})`, `addText(x, y, text, look = {})`, `addImage(x, y, width, height, imageFile, look = {})`, `updateShape(key, changes = {})`, `moveShape(key, dx, dy)`, `removeShape(key)`, `bringToFront(key)`, `getShape(key)`, `getShapes()`, `setShapes(shapes)`, `clear()`, `setDrawing(isOn)`, `setPen(color, width)`, `getImage(imageType = "image/png")`, `setTheme(styleName)`

Style packages: `light`, `dark`

## Notes of its source

```text
Canvas - v26.11

UI COMPONENT
- A place to draw on: lines, rectangles, circles, ellipses, lines of many points, polygons, texts and pictures.
  For a teacher, a small game, a sketch, a plan. A Box can not draw a slanted line or a curve.
- Every shape has a key and stays in a list: it can be changed (updateShape), moved, removed, and a click finds it.
  The list is drawn on a <canvas> in one go after a change (WHY <canvas>, not SVG: measured in Chrome, 10000 shapes
  that all move: SVG 15 ms a frame, <canvas> 4 ms; 50000: 74 ms and 16 ms).
- drawing: 1: the mouse or a finger draws free lines with the pen (setPen). Each finished line is a shape too
  (onDrawEnd). draggable: 1 on a shape: it is moved with the mouse (onShapeMove at the end).
  WHY on the page: a move of the mouse sent to a program (Python) at every step stutters; only the end is sent.
- The places are in px from the left top of the box. The picture is sharp on every screen (devicePixelRatio).
- Style packages: "light" (default), "dark". Select with styleName (Canvas.styles), or later with setTheme().

A SHAPE: { key, type, ...its places, ...its look }
  line:      x1, y1, x2, y2
  rect:      x, y, width, height, round
  circle:    x, y (the middle), radius
  ellipse:   x, y (the middle), radiusX, radiusY
  polyline:  points: [[x, y], ...] (open)        polygon: points (closed)
  text:      x, y (the left top; align "center": the top middle), text, fontSize, bold, align, fontFamily
  image:     x, y, width, height, imageFile
  The look: color (the line), fill, lineWidth, dash ([6, 4]), opacity, draggable.
  A shape with no color and no fill: a line takes the pen color, a closed shape the fill of the style, a text the text color.

USAGE:
const board = Canvas({
    width: 600,
    height: 400,
    onClick: function (self, x, y, shape) { println(shape ? shape.key : x + ", " + y); },
});
board.addLine(20, 20, 200, 120, { color: "tomato", lineWidth: 4 });
const sun = board.addCircle(300, 100, 40, { fill: "orange", draggable: 1 });
board.addText(20, 300, "Hello", { fontSize: 24, bold: 1 });
board.addRect(20, 160, 120, 60, { fill: "gold", round: 8 });
board.updateShape(sun, { radius: 60 });
board.setDrawing(1);
board.setPen("#3F8D94", 4);
board.getImage(); // "data:image/png;base64,..."
board.clear();
```
