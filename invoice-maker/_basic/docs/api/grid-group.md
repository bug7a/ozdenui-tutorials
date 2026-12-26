# GridGroup

A group whose objects stand in columns and rows: a form of titles and fields, the keys of a calculator, tiles. Equal columns, px, parts of the room, an object over more than one cell.

- file: `_basic/comp/grid-group.js`
- examples: `_basic/examples/grid-group.htm`, `_basic/examples/gallery-styled.htm`

## GridGroup

`_basic/comp/grid-group.js` v26.11

Params:

- `width: "100%"`
- `height: "auto"`: "auto": as high as its rows.
- `columns: 2`: A number, a list ([120, "1fr", "auto"]) or a text (CSS)
- `rows: null`: null: as many as the objects need. A number, a list or a text, as columns.
- `gap: 0`: px, or [column gap, row gap]
- `align: ""`: "": the objects fill their cells. "left center", "center"...: where each one stands in its cell.
- `clipContent: 0`

Functions: `setColumns(columns)`, `setRows(rows)`, `setGap(gap)`, `setAlign(align)`, `place(obj, where = {})`

## Notes of its source

```text
GridGroup - v26.11

UI COMPONENT
- A group whose objects stand in columns and rows: a form of titles and fields, the keys of a calculator, tiles. Start it
  like HGroup and VGroup, and close it with endGroup(). The objects go into the cells in order, left to right.
- columns: 3: three equal columns. [120, "1fr", "auto"]: px, a part of the room, the width of its content. A text is CSS as
  it is: "repeat(auto-fill, minmax(160px, 1fr))": as many columns as fit (a width of a phone too).
- rows: none: as many as the objects need, each as high as its content. 4, or a list or a text, as columns. With a height
  (height: "100%", rows: 4) equal rows fill it.
- gap: 8, or [column gap, row gap].
- align: where each object stands in its cell: "left center", "center". None: it fills the cell. An object with a width of
  its own keeps it: width: "100%" fills the cell.
- place(obj, { column, row, columnSpan, rowSpan, align }): one object in a cell of its own (from 0), over more than one cell.
- It has no look of its own, so no style package: color, round and padding are the ones of every group.
- clipContent: 0 by default: a button that lifts under the mouse is not cut at the edge of the group.

USAGE:
GridGroup({ columns: 3, gap: 8 });
    Label({ text: "Name" });
    Label({ text: "Size" });
    Label({ text: "Date" });
endGroup();

const form = GridGroup({ columns: ["auto", "1fr"], gap: [12, 8], align: "left center" });
    Label({ text: "Name" });
    Input({ width: "100%", height: 36 });
endGroup();

const keys = GridGroup({ columns: 4, gap: 8 });
    const zero = SmartButton({ labelText: "0", width: "100%" });
    keys.place(zero, { columnSpan: 2 });
endGroup();

keys.setColumns(3);
keys.setGap([4, 8]);
```
