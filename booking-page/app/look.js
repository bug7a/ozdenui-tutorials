"use strict";

// The look of the board on the wall (board.jpg): a deep green ground, gold lines and gold small capitals, cream
// serif letters, italic notes. Every component of the page takes the "fern" package made here.

const Look = {
    WALL: "#DDD7CB", // the wall around the board (a wide screen)
    GROUND: "#1F4D37", // the green of the board
    GROUND_DEEP: "#173D2B",
    GOLD: "#D9A443",
    GOLD_LIGHT: "#E6B65A",
    CREAM: "#F1E9D2",
    CREAM_SOFT: "rgba(241, 233, 210, 0.72)",
    CREAM_LINE: "rgba(241, 233, 210, 0.55)",
    SERIF: "Georgia, 'Times New Roman', serif",
    FRAME_GAP: 6, // the room between the gold frame and the thin cream line inside it
};

// A copy of a style package with some of its keys changed (the parts inside it are merged too).
Look.merge = function (base, changes) {
    const result = Object.assign({}, base);
    Object.keys(changes).forEach(function (key) {
        const value = changes[key];
        const isPart = value && typeof value === "object" && !Array.isArray(value) && base[key] && typeof base[key] === "object";
        result[key] = isPart ? Look.merge(base[key], value) : value;
    });
    return result;
};

// *** SmartButton: the main action is gold with green letters, as the price tags of the board
SmartButton.tones.gold = { color: Look.GOLD, hover: Look.GOLD_LIGHT, text: Look.GROUND_DEEP, edge: Look.GOLD, hoverEdge: Look.GOLD_LIGHT };

SmartButton.styles.fern = Look.merge(SmartButton.styles.ozdenDark, {
    box: { color: "transparent", borderColor: Look.CREAM_LINE, boxShadow: "none", round: 3 },
    hover: { color: "rgba(241, 233, 210, 0.08)" },
    label: { textColor: Look.CREAM, fontFamily: Look.SERIF, fontSize: 18 },
    focus: { ringColors: ["#F1E9D2", "#FFFFFF", "#141414"], groundColor: Look.GROUND },
    disabled: { color: "transparent", borderColor: "rgba(241, 233, 210, 0.18)", textColor: "rgba(241, 233, 210, 0.38)" },
});

// The Back button: no edge, only a light ground under the finger
SmartButton.styles.fernQuiet = Look.merge(SmartButton.styles.fern, {
    box: { borderColor: "transparent", border: 0 },
    label: { fontSize: 17 },
});

// *** ItemList: the rows of the board, between two gold lines
ItemList.styles.fern = Look.merge(ItemList.styles.dark, {
    box: { color: "transparent", border: 0, round: 0, padding: [0, 10] }, // the gold lines are Look.goldLine() over and under it
    // WHY a ground, an edge and 8 px between the rows: they touched (2 px), so a big thumb could hit the next one
    list: { gap: 8 },
    row: { height: "auto", padding: [10, 12], round: 6, color: "rgba(241, 233, 210, 0.05)", border: 1, borderColor: "rgba(241, 233, 210, 0.22)" },
    tile: { hover: { color: "rgba(241, 233, 210, 0.08)" } },
    hover: { color: "rgba(241, 233, 210, 0.06)" },
    selected: { color: "rgba(217, 164, 67, 0.18)" },
    focus: { ringColor: Look.GOLD },
    title: { fontSize: 18, textColor: Look.CREAM, fontFamily: Look.SERIF },
    desc: { fontSize: 14, textColor: Look.CREAM_SOFT },
    check: { color: Look.GOLD, iconColor: Look.GROUND_DEEP, borderColor: "rgba(241, 233, 210, 0.4)" },
    empty: { fontSize: 15, textColor: Look.CREAM_SOFT },
    scrollBar: { bar_color: Look.CREAM_LINE, bar_mouseOverColor: Look.CREAM },
});

// The tiles of the times as buttons for a thumb: a cream edge and a soft ground at rest, lighter under the finger,
// gold when chosen, a gold flash when pressed. (The tiles of an ItemList take style.row for their box.)
const TIME_BUTTON_HEIGHT = 52;
Look.timeButtonStyle = function (tileWidth) {
    return {
        tile: {
            width: tileWidth,
            height: TIME_BUTTON_HEIGHT,
            fitRow: 1,
            padding: [4, 15], // WHY 15: the line of the time stands in the middle of the 52 px
            spacing: 10,
            hover: { color: "rgba(241, 233, 210, 0.16)", borderColor: Look.CREAM },
            selectedColor: "rgba(217, 164, 67, 0.3)",
        },
        list: { gap: 10 },
        row: { color: "rgba(241, 233, 210, 0.07)", border: 1, borderColor: Look.CREAM_LINE, round: 6 },
        selected: { borderColor: Look.GOLD },
        pressed: { color: "rgba(217, 164, 67, 0.45)" },
        check: { visible: 0 },
    };
};

// *** TextField and PhoneField: a dark field with a cream line, gold when it is written in
TextField.styles.fern = Object.assign({}, TextField.styles.dark, {
    inputFontSize: 18,
    inputHeight: 48,
    backgroundColor: "rgba(0, 0, 0, 0.16)",
    focusBackgroundColor: "rgba(0, 0, 0, 0.22)",
    backBorderColor: Look.CREAM_LINE,
    focusBackBorderColor: Look.GOLD,
    hoverBackBorderColor: Look.CREAM,
    backBorderTopRound: 3,
    backBorderBottomRound: 3,
    titleTextColor: Look.GOLD,
    titleLetterSpacing: "0.18em",
    inputTextColor: Look.CREAM,
    placeholderColor: "rgba(241, 233, 210, 0.4)",
    unitStyle: { padding: [10, 3], color: "rgba(241, 233, 210, 0.1)", textColor: Look.CREAM_SOFT, round: 3, fontSize: 13 },
});

// *** Texts of the page
Look.serifText = function (params) {
    return Label(Object.assign({ fontFamily: Look.SERIF, textColor: Look.CREAM }, params));
};

// The line under a field that says what is missing: a warm orange that reads on the green (5 : 1).
Look.WARNING = "#F0A07A";
Look.fieldError = function () {
    const label = Look.serifText({ text: "", width: "100%", fontSize: 16, textColor: Look.WARNING, role: "alert" });
    label.visible = 0;
    return label;
};

// A thin gold line across the column, as between the parts of the board
Look.goldLine = function () {
    return Box({ width: "100%", height: 1, color: Look.GOLD });
};
