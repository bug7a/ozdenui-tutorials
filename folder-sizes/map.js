/* Bismillah */

/*

map.js - Folder Sizes

THE MAP: the folder of the list as one picture beside it. Everything in the folder is a rectangle as large as its share
(a squarified treemap), with its name and its size on it when there is room. A click on a folder (or Enter / Space)
goes into it, as in the list. The map is drawn from the same answer of Rust as the list (MapView.show(view) in
showView of app.js), so the two always show the same, also while Rust measures.

The tiles are plain boxes, made once and placed again at every refresh (a refresh comes every 200 ms while Rust
measures). Their hover and press are one CSS rule of the page.

Started Date: December 2026

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const MapView = {};

MapView.COLORS = {
    folder: IS_DARK ? "#3E6FD8" : "#4F86F0",
    folderText: "white",
    file: IS_DARK ? "#4A4B50" : "#CDCED2",
    fileText: IS_DARK ? White(0.9) : Black(0.75),
    rest: IS_DARK ? White(0.06) : Black(0.05), // the smaller items that Rust did not send (more than 1000)
    restText: STATUS_TEXT_COLOR,
    ground: BAR_COLOR,
};
MapView.FOCUS_COLOR = IS_DARK ? "#9DBBF8" : "#1F4FBF";
MapView.ROUND = 12; // the box of the map
MapView.TILE_ROUND = 4;
MapView.GAP = 2; // px between two tiles
MapView.PADDING = 6; // px between the edge of the map and its tiles
MapView.TEXT_SIDE = 7; // px: the texts from the left edge of a tile
MapView.NAME_SIZE = 13;
MapView.SIZE_SIZE = 12;
MapView.NAME_MIN = { width: 44, height: 22 }; // a smaller tile shows no name (its bubble has it)
MapView.SIZE_MIN_HEIGHT = 40; // a lower tile shows the name only
MapView.MIN_TILE = 1; // px: a tile smaller than this is not drawn

MapView.box = null;
MapView.lblEmpty = null;
MapView.tiles = []; // the boxes, made once; the ones that are not needed now are hidden
MapView.view = null; // the last view that is drawn
MapView.rows = []; // its rows (the rows of the list: the same objects)

// BOX: The map, in its place beside the table (fitSplit of app.js sets its left and width)
MapView.create = function (left, top, width, height) {

    MapView.addRules();
    MapView.box = startBox(left, top, width, height, { color: MapView.COLORS.ground, round: MapView.ROUND, css: { border: "1px solid " + LINE_COLOR } });

        // LABEL: A folder with nothing measured in it
        MapView.lblEmpty = Label({ left: 0, top: 0, width: "100%", height: "100%", fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, css: { display: "flex", alignItems: "center", justifyContent: "center" } });
        MapView.lblEmpty.visible = 0;

    endBox();
    MapView.box.elem.setAttribute("aria-label", "Map of the folder");
    MapView.box.onResize(function () {
        if (MapView.view) MapView.draw();
    });

};

// WHY one rule for all tiles: a hover and a press of 1000 boxes, without 2000 events
MapView.addRules = function () {
    const style = document.createElement("style");
    style.textContent = [
        ".map-tile { transition: filter 0.2s, transform 0.2s; }",
        ".map-tile.is-folder { cursor: pointer; }",
        ".map-tile.is-folder:hover { filter: brightness(" + (IS_DARK ? 1.18 : 1.1) + "); }",
        ".map-tile.is-folder:active { transform: scale(0.97); }",
        ".map-tile:focus-visible { outline: 2px solid " + MapView.FOCUS_COLOR + "; outline-offset: 1px; z-index: 1; }",
    ].join("\n");
    document.head.appendChild(style);
};

// The folder of the list: drawn again with its sizes of now. USAGE: MapView.show(view, rows)
MapView.show = function (view, rows) {
    MapView.view = view;
    MapView.rows = rows;
    MapView.draw();
};

MapView.draw = function () {

    const view = MapView.view;
    const width = MapView.box.elem.clientWidth - MapView.PADDING * 2;
    const height = MapView.box.elem.clientHeight - MapView.PADDING * 2;

    // The rectangles: the rows with a size, and the rest of the folder that is not in the rows (a list that is cut)
    const items = MapView.rows.filter(function (row) { return row.size > 0; });
    const shownBytes = items.reduce(function (sum, row) { return sum + row.size; }, 0);
    const restBytes = view.bytes - shownBytes;
    if (view.entries.length < view.itemCount && restBytes > 0) {
        items.push({ isRest: 1, size: restBytes, step: "done", skipped: 0, name: countText(view.itemCount - view.entries.length, "smaller item") });
    }
    // WHY: the layout wants the largest first, and the rest is not always the smallest
    items.sort(function (a, b) { return b.size - a.size; });

    const rects = (width > 0 && height > 0) ? MapView.squarify(items, { x: 0, y: 0, width: width, height: height }) : [];
    let tileCount = 0;
    rects.forEach(function (rect) {
        if (rect.width < MapView.MIN_TILE || rect.height < MapView.MIN_TILE) return;
        MapView.placeTile(MapView.tileAt(tileCount), rect);
        tileCount++;
    });
    for (let index = tileCount; index < MapView.tiles.length; index++) MapView.hideTile(MapView.tiles[index]);

    MapView.lblEmpty.visible = tileCount == 0 ? 1 : 0;
    MapView.lblEmpty.plainText = (view.step == "waiting") ? "Not measured yet" : "Nothing here takes room";

};

// A tile of the pool; a new one is made the first time it is needed
MapView.tileAt = function (index) {

    if (MapView.tiles[index]) return MapView.tiles[index];

    // BOX: A tile, and its name and size on it
    const tile = Box({ left: 0, top: 0, width: 0, height: 0, round: MapView.TILE_ROUND });
    tile.lblName = Label({ left: MapView.TEXT_SIDE, top: 4, fontSize: MapView.NAME_SIZE, fontWeight: "bold", ellipsis: 1 });
    tile.lblSize = Label({ left: MapView.TEXT_SIDE, top: 22, fontSize: MapView.SIZE_SIZE, ellipsis: 1 });
    tile.add(tile.lblName);
    tile.add(tile.lblSize);
    MapView.box.add(tile);
    tile.elem.classList.add("map-tile");
    tile.on("click", function () { MapView.open(tile); });
    tile.elem.addEventListener("keydown", function (event) {
        if (event.key != "Enter" && event.key != " ") return;
        event.preventDefault();
        MapView.open(tile);
    });
    MapView.tiles.push(tile);
    return tile;

};

MapView.placeTile = function (tile, rect) {

    const row = rect.item;
    const kind = row.isRest ? "rest" : (row.isFolder ? "folder" : "file");
    const left = MapView.PADDING + Math.round(rect.x);
    const top = MapView.PADDING + Math.round(rect.y);
    // WHY from the rounded edges: the gaps between the tiles stay the same, without a line of 1 px left over
    const width = Math.max(MapView.MIN_TILE, Math.round(rect.x + rect.width) - Math.round(rect.x) - MapView.GAP);
    const height = Math.max(MapView.MIN_TILE, Math.round(rect.y + rect.height) - Math.round(rect.y) - MapView.GAP);
    const sizeText = sizeTextOf(row);

    tile.row = row;
    tile.visible = 1;
    // A marked entry (room.js) is pale on the map too
    tile.opacity = Room.isShownMarked(row, MapView.view) ? 0.4 : 1;
    tile.left = left;
    tile.top = top;
    tile.width = width;
    tile.height = height;
    if (tile.kind != kind) {
        tile.kind = kind;
        tile.color = MapView.COLORS[kind];
        tile.lblName.textColor = MapView.COLORS[kind + "Text"];
        tile.lblSize.textColor = MapView.COLORS[kind + "Text"];
        tile.lblSize.opacity = 0.85;
        tile.elem.classList.toggle("is-folder", kind == "folder");
        // WHY only a folder: it is the one a press opens (a button for the keyboard and a screen reader)
        if (kind == "folder") {
            tile.elem.tabIndex = 0;
            tile.elem.setAttribute("role", "button");
        } else {
            tile.elem.removeAttribute("tabindex");
            tile.elem.removeAttribute("role");
        }
    }

    const hasName = width >= MapView.NAME_MIN.width && height >= MapView.NAME_MIN.height;
    const hasSize = hasName && height >= MapView.SIZE_MIN_HEIGHT;
    tile.lblName.visible = hasName ? 1 : 0;
    tile.lblSize.visible = hasSize ? 1 : 0;
    const textWidth = Math.max(0, width - MapView.TEXT_SIDE * 2);
    tile.lblName.width = textWidth;
    tile.lblSize.width = textWidth;
    if (tile.lblName.elem.textContent != row.name) tile.lblName.plainText = row.name;
    if (tile.lblSize.elem.textContent != sizeText) tile.lblSize.plainText = sizeText;
    // WHY title: a tile that is too small for its texts tells them under the mouse. A plain text, never HTML.
    const tip = row.name + ": " + sizeText;
    if (tile.elem.title != tip) {
        tile.elem.title = tip;
        tile.elem.setAttribute("aria-label", tip);
    }

};

MapView.hideTile = function (tile) {
    if (!tile.visible) return;
    tile.visible = 0;
    tile.row = null;
};

MapView.open = function (tile) {
    if (tile.row && tile.row.isFolder) openFolder(tile.row.id);
};

// *** THE LAYOUT: squarified treemap (Bruls, Huizing and van Wijk, 2000)

// items: sorted the largest first, each with a size above 0. The answer: [{ item, x, y, width, height }]
// WHY squarified: its rectangles are near squares, so a name fits on them, and the largest is at the top left
MapView.squarify = function (items, rect) {

    const total = items.reduce(function (sum, item) { return sum + item.size; }, 0);
    if (total <= 0) return [];
    const scale = (rect.width * rect.height) / total;
    const areas = items.map(function (item) { return item.size * scale; });
    const rects = [];
    let x = rect.x, y = rect.y, width = rect.width, height = rect.height;
    let index = 0;

    while (index < areas.length) {

        // The row: the next areas, as long as the worst ratio of its rectangles does not get worse
        const side = Math.min(width, height);
        let rowEnd = index + 1;
        let rowArea = areas[index];
        let worst = MapView.worstRatio(rowArea, areas[index], areas[index], side);
        while (rowEnd < areas.length) {
            const nextArea = rowArea + areas[rowEnd];
            const nextWorst = MapView.worstRatio(nextArea, areas[index], areas[rowEnd], side);
            if (nextWorst > worst) break;
            rowArea = nextArea;
            worst = nextWorst;
            rowEnd++;
        }

        // The row lies along the shorter side: a column at the left of a wide place, a line at the top of a high one
        const thickness = rowArea / side;
        const isColumn = width >= height;
        let along = 0;
        for (let next = index; next < rowEnd; next++) {
            const length = areas[next] / thickness;
            rects.push(isColumn
                ? { item: items[next], x: x, y: y + along, width: thickness, height: length }
                : { item: items[next], x: x + along, y: y, width: length, height: thickness });
            along += length;
        }
        if (isColumn) {
            x += thickness;
            width -= thickness;
        } else {
            y += thickness;
            height -= thickness;
        }
        index = rowEnd;

    }
    return rects;

};

// The worst ratio of the sides of the rectangles of a row (1: all squares). largest / smallest: areas in the row.
MapView.worstRatio = function (rowArea, largest, smallest, side) {
    const sideSquare = side * side;
    const areaSquare = rowArea * rowArea;
    return Math.max((sideSquare * largest) / areaSquare, areaSquare / (sideSquare * smallest));
};
