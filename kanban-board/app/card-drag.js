"use strict";

// Dragging the cards of the board.
//
// A press and a move lifts the card: a copy of it follows the hand over the page, and the card itself stays in the
// board, unseen, as the gap where it will land (as tall as the card). The cards around the gap step aside. On the
// drop the copy settles into the gap and the board saves the new place. A drag that goes wrong flies back to where
// it started, so nothing changed.
//
// How a drag ends:
// - dropped in a column (another one or its own): the card stays where it was dropped, and is saved;
// - dropped outside every column, out of the window, Escape, the window loses the focus, the pointer is taken by the
//   system (pointercancel), the window gets narrower or wider: it flies back;
// - a click without a move (under MOUSE_THRESHOLD px), a press on the menu button: no drag;
// - a finger: it drags after a long press only; a finger that moves before is the scroll of the page;
// - a second finger is not followed; near the top or the bottom of the board the board scrolls.
//
// The keys do the same drag (the same copy, gap and motion): Space on a card lifts it, the arrows carry it up, down
// and across the columns, Space or Enter puts it down, Escape (and Tab, a click, the window losing the focus) takes it
// home. The keys stay on the card after it lands, and a screen reader hears where the card is at every step (App.say).

const CardDrag = {
    MOUSE_THRESHOLD: 5,       // px: a smaller move of the mouse is a click
    TOUCH_SLOP: 8,            // px: a finger that moves more before the long press scrolls the page
    LONG_PRESS_TIME: 300,     // ms
    LIFT_TIME: 150,
    SHIFT_TIME: 200,          // the cards that step aside
    SETTLE_TIME: 220,         // the drop: into the gap
    FLY_BACK_TIME: 360,       // a drag that went wrong: slower, so it is seen
    EASE: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    LIFT_SCALE: "1.03",
    LIFT_ROTATE: "1.5deg",
    LIFT_SHADOW: "0 16px 34px rgba(0, 0, 0, 0.6), 0 2px 8px rgba(0, 0, 0, 0.45)", // WHY so dark: it is seen on the dark page
    REST_SHADOW: "0 0 0 rgba(0, 0, 0, 0), 0 0 0 rgba(0, 0, 0, 0)",
    AUTO_SCROLL_EDGE: 60,     // px from the top or the bottom of the board
    AUTO_SCROLL_SLOWDOWN: 3,
    AUTO_SCROLL_MAX_SPEED: 18,
    PREVIEW_Z_INDEX: "2147483000",
    DRAGGING_CLASS: "card-dragging",

    pressing: null,           // a pointer is down on a card; the drag has not started
    drag: null,               // the drag that is on
    isSettling: 0,            // the copy is on its way into the gap (or back)
    landing: null,            // { drag, isBack, cancelTimer } while it is on its way
    isClickSuppressed: 0,
    autoScrollFrame: null,
};

// *** START:

CardDrag.start = function () {
    const board = App.board;
    board.listenTo(document, "pointermove", CardDrag.onPointerMove);
    board.listenTo(document, "pointerup", CardDrag.onPointerUp);
    board.listenTo(document, "pointercancel", CardDrag.onPointerCancel);
    board.listenTo(window, "keydown", CardDrag.onKeyDown, true);
    board.listenTo(window, "blur", function () { CardDrag.cancel(); });
    board.onPageResize(CardDrag.onPageResize);
    // WHY: the wheel (or the auto scroll) moves the board under a still hand: the gap must go to where the hand is now
    board.listenTo(App.pageArea.scrollBox.elem, "scroll", function () {
        if (CardDrag.drag && !CardDrag.drag.isKeyboard) CardDrag.updateTarget();
    });
    // A click anywhere while the keys carry a card: the card goes home
    board.listenTo(document, "pointerdown", function () {
        if (CardDrag.drag && CardDrag.drag.isKeyboard) CardDrag.finish(0);
    }, true);
    // WHY not listenTo: a touchmove must be cancelable (passive: false) to stop the scroll of the page while a finger drags
    document.addEventListener("touchmove", CardDrag.onTouchMove, { passive: false });
    basic.addCss("card-drag", "html." + CardDrag.DRAGGING_CLASS + ", html." + CardDrag.DRAGGING_CLASS + " * { cursor: grabbing !important; }");
};

CardDrag.isMotionOn = function () {
    return !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
};

// WHY: the click that ends a drag of the mouse comes in the same turn as the pointerup; it must not open the card
CardDrag.isClickAfterDrag = function () {
    return CardDrag.isClickSuppressed === 1;
};

// *** THE POINTER:

CardDrag.press = function (pressedView, card, event) {
    if (CardDrag.pressing || CardDrag.drag) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (pressedView.btnMenu.elem.contains(event.target)) return;
    const seenRect = pressedView.elem.getBoundingClientRect();
    // WHY: a hand that takes the next card while the last one lands must not stay empty: the landing ends now.
    //      It can draw the columns again, so the card is found again by its id.
    if (CardDrag.isSettling) CardDrag.landNow();
    const cardView = App.findCardView(card.id);
    if (!cardView) return;
    CardDrag.pressing = {
        cardView: cardView,
        cardId: card.id,
        pointerId: event.pointerId,
        isTouch: event.pointerType === "touch",
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        seenRect: seenRect, // where the hand took the card (a card that was still sliding may have its place now)
        cancelTimer: null,
    };
    if (CardDrag.pressing.isTouch) {
        CardDrag.pressing.cancelTimer = App.board.after(CardDrag.LONG_PRESS_TIME, CardDrag.begin);
        return;
    }
    try {
        cardView.elem.setPointerCapture(event.pointerId); // WHY: the moves out of the window come to the page too
    } catch (error) {
        // WHY: it throws when the pointer is gone already; the drag works without it
    }
};

CardDrag.forgetPress = function () {
    const pressing = CardDrag.pressing;
    if (!pressing) return;
    if (pressing.cancelTimer) pressing.cancelTimer();
    CardDrag.pressing = null;
};

CardDrag.onPointerMove = function (self, event) {
    const drag = CardDrag.drag;
    if (drag) {
        if (event.pointerId !== drag.pointerId) return; // a second finger
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        CardDrag.followHand();
        CardDrag.updateTarget();
        CardDrag.updateAutoScroll();
        return;
    }
    const pressing = CardDrag.pressing;
    if (!pressing || event.pointerId !== pressing.pointerId) return;
    pressing.lastX = event.clientX;
    pressing.lastY = event.clientY;
    const distance = Math.hypot(pressing.lastX - pressing.startX, pressing.lastY - pressing.startY);
    if (pressing.isTouch) {
        if (distance > CardDrag.TOUCH_SLOP) CardDrag.forgetPress(); // the finger scrolls the page
        return;
    }
    if (event.buttons === 0) {
        CardDrag.forgetPress(); // WHY: the button was let go out of the window
        return;
    }
    if (distance >= CardDrag.MOUSE_THRESHOLD) CardDrag.begin();
};

CardDrag.onPointerUp = function (self, event) {
    const drag = CardDrag.drag;
    if (drag && event.pointerId === drag.pointerId) {
        CardDrag.isClickSuppressed = 1;
        // WHY after 0: a finger makes no click, and the flag must not eat the next real tap
        App.board.after(0, function () { CardDrag.isClickSuppressed = 0; });
        CardDrag.finish(1);
        return;
    }
    if (CardDrag.pressing && event.pointerId === CardDrag.pressing.pointerId) CardDrag.forgetPress();
};

CardDrag.onPointerCancel = function (self, event) {
    const drag = CardDrag.drag;
    if (drag && event.pointerId === drag.pointerId) {
        CardDrag.finish(0);
        return;
    }
    if (CardDrag.pressing && event.pointerId === CardDrag.pressing.pointerId) CardDrag.forgetPress();
};

CardDrag.onKeyDown = function (self, event) {
    if (!CardDrag.drag) return;
    if (CardDrag.drag.isKeyboard) {
        CardDrag.onCarryKey(event);
        return;
    }
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    CardDrag.finish(0);
};

CardDrag.onTouchMove = function (event) {
    if (CardDrag.drag && event.cancelable) event.preventDefault();
};

CardDrag.onPageResize = function () {
    const drag = CardDrag.drag;
    if (!drag || page.width === drag.pageWidth) return; // WHY the width: the bar of a phone browser changes only the height
    CardDrag.finish(0);
};

CardDrag.cancel = function () {
    CardDrag.forgetPress();
    if (CardDrag.drag) CardDrag.finish(0);
};

// *** THE KEYS CARRY THE CARD:

CardDrag.liftWithKeys = function (pressedView) {
    if (CardDrag.pressing || CardDrag.drag) return;
    if (CardDrag.isSettling) CardDrag.landNow(); // the last card lands at once, as for the hand
    const cardView = App.findCardView(pressedView.cardId);
    if (!cardView) return;
    const rect = cardView.elem.getBoundingClientRect();
    CardDrag.drag = {
        isKeyboard: 1,
        cardId: cardView.cardId,
        cardView: cardView,
        rect: rect,
        pageWidth: page.width,
        originList: cardView.elem.parentElement,
        originNext: cardView.elem.nextElementSibling,
        isOutside: 0,
        preview: CardDrag.createPreview(cardView, rect),
        carryMotion: null,
    };
    cardView.opacity = 0; // the card is the gap now; it keeps the focus of the keys
    CardDrag.lift();
    App.say("Lifted " + App.findCard(cardView.cardId).title + ". " + CardDrag.placeText() +
        " Arrows move it, Space puts it down, Escape takes it back.");
};

CardDrag.onCarryKey = function (event) {
    if (event.key === "Tab") {
        CardDrag.drag.isLeaving = 1; // WHY: the keys leave the card; it goes home and the Tab goes on
        CardDrag.finish(0);
        return;
    }
    const MOVES = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const isDrop = (event.key === " " || event.key === "Enter");
    if (!MOVES[event.key] && !isDrop && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation(); // WHY: the card under the keys must not open, and the board must not scroll with the arrows
    if (event.key === "Escape") {
        CardDrag.finish(0);
        return;
    }
    if (isDrop) {
        if (!event.repeat) CardDrag.finish(1);
        return;
    }
    CardDrag.carry(MOVES[event.key][0], MOVES[event.key][1]);
};

// Where the gap is: its column, its list, its index among the other cards.
CardDrag.gapPlace = function () {
    const listElem = CardDrag.drag.cardView.elem.parentElement;
    const columnIndex = App.COLUMNS.findIndex(function (column) { return App.columnViews[column.key].list.elem === listElem; });
    const others = CardDrag.otherCards(listElem);
    const gapElem = CardDrag.drag.cardView.elem;
    // WHY by the DOM order: the index is among the seen cards, the hidden ones between them do not count
    const index = others.filter(function (elem) { return elem.compareDocumentPosition(gapElem) & Node.DOCUMENT_POSITION_FOLLOWING; }).length;
    return { column: App.COLUMNS[columnIndex], columnIndex: columnIndex, listElem: listElem, others: others, index: index };
};

// "Doing, 2 of 3."
CardDrag.placeText = function () {
    const place = CardDrag.gapPlace();
    return place.column.text + ", " + (place.index + 1) + " of " + (place.others.length + 1) + ".";
};

// One step: up or down in the column (dy), or into the next column at the same height (dx).
CardDrag.carry = function (dx, dy) {
    const place = CardDrag.gapPlace();
    if (dy) {
        const index = place.index + dy;
        if (index < 0 || index > place.others.length) {
            App.say((dy < 0 ? "Top of " : "Bottom of ") + place.column.text + ".");
            return;
        }
        CardDrag.moveGap(place.listElem, place.others[index] || null);
    }
    if (dx) {
        const column = App.COLUMNS[place.columnIndex + dx];
        if (!column) {
            App.say((dx < 0 ? "First column, " : "Last column, ") + place.column.text + ".");
            return;
        }
        const listElem = App.columnViews[column.key].list.elem;
        const others = CardDrag.otherCards(listElem);
        CardDrag.moveGap(listElem, others[Math.min(place.index, others.length)] || null);
    }
    CardDrag.keepFocus();
    CardDrag.showGap();
    CardDrag.carryPreview();
    App.say(CardDrag.placeText());
};

// WHY: the browser takes the focus from an element that moves in the page; the keys and a screen reader stay on the card
CardDrag.keepFocus = function () {
    CardDrag.drag.cardView.elem.focus({ preventScroll: true });
};

// The board scrolls so that the gap is in sight (at once: the copy then goes there with its own motion).
CardDrag.showGap = function () {
    const SPACE = 24;
    const box = App.pageArea.scrollBox.elem.getBoundingClientRect();
    const gap = CardDrag.gapRect();
    let shift = 0;
    if (gap.bottom > box.bottom - SPACE) shift = gap.bottom - (box.bottom - SPACE);
    if (gap.top < box.top + SPACE) shift = gap.top - (box.top + SPACE);
    if (shift) App.pageArea.setScrollTop(App.pageArea.getScrollTop() + shift);
};

// The place of the gap when its column has stopped sliding.
CardDrag.gapRect = function () {
    const gapElem = CardDrag.drag.cardView.elem;
    const rect = gapElem.getBoundingClientRect();
    const slide = CardDrag.slideOf(gapElem.parentElement.parentElement);
    return { left: rect.left - slide.x, top: rect.top - slide.y, bottom: rect.bottom - slide.y };
};

// The copy goes with the gap, from where it is seen, in the time the other cards step aside.
CardDrag.carryPreview = function () {
    const drag = CardDrag.drag;
    const gap = CardDrag.gapRect();
    const seenTransform = getComputedStyle(drag.preview).transform;
    if (drag.carryMotion) drag.carryMotion.cancel();
    drag.carryMotion = null;
    const transform = "translate(" + (gap.left - drag.rect.left) + "px, " + (gap.top - drag.rect.top) + "px)";
    drag.preview.style.transform = transform;
    if (!CardDrag.isMotionOn()) return;
    drag.carryMotion = drag.preview.animate({ transform: [seenTransform, transform] }, { duration: CardDrag.SHIFT_TIME, easing: CardDrag.EASE });
};

// *** LIFT AND FOLLOW:

CardDrag.begin = function () {
    const pressing = CardDrag.pressing;
    if (!pressing) return;
    CardDrag.forgetPress();
    const cardView = pressing.cardView;
    const rect = pressing.seenRect; // the copy starts where the card was seen under the hand
    CardDrag.drag = {
        cardId: pressing.cardId,
        cardView: cardView,
        pointerId: pressing.pointerId,
        startX: pressing.startX,
        startY: pressing.startY,
        lastX: pressing.lastX,
        lastY: pressing.lastY,
        rect: rect,
        pageWidth: page.width,
        originList: cardView.elem.parentElement,
        originNext: cardView.elem.nextElementSibling,
        isOutside: 0,
        preview: CardDrag.createPreview(cardView, rect),
    };
    cardView.opacity = 0; // the card is the gap now
    document.documentElement.classList.add(CardDrag.DRAGGING_CLASS);
    if (pressing.isTouch && navigator.vibrate) navigator.vibrate(10);
    CardDrag.lift();
    CardDrag.followHand();
    CardDrag.updateTarget();
};

// WHY a copy over the page: the board scrolls and clips its content, and the real card keeps its place, its focus and the pointer
CardDrag.createPreview = function (cardView, rect) {
    const preview = cardView.elem.cloneNode(true);
    preview.removeAttribute("id");
    preview.querySelectorAll("[id]").forEach(function (elem) { elem.removeAttribute("id"); });
    preview.setAttribute("aria-hidden", "true");
    preview.inert = true;
    Object.assign(preview.style, {
        position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px",
        margin: "0", pointerEvents: "none", zIndex: CardDrag.PREVIEW_Z_INDEX, transition: "none", transformOrigin: "center",
        scale: CardDrag.LIFT_SCALE, rotate: CardDrag.LIFT_ROTATE, boxShadow: CardDrag.LIFT_SHADOW,
    });
    document.body.appendChild(preview);
    return preview;
};

CardDrag.lift = function () {
    if (!CardDrag.isMotionOn()) return;
    CardDrag.drag.preview.animate({
        scale: ["1", CardDrag.LIFT_SCALE],
        rotate: ["0deg", CardDrag.LIFT_ROTATE],
        boxShadow: [CardDrag.REST_SHADOW, CardDrag.LIFT_SHADOW],
    }, { duration: CardDrag.LIFT_TIME, easing: CardDrag.EASE });
};

// A drag has no motion while it drags: the copy is where the hand is.
CardDrag.followHand = function () {
    const drag = CardDrag.drag;
    drag.preview.style.transform = "translate(" + (drag.lastX - drag.startX) + "px, " + (drag.lastY - drag.startY) + "px)";
};

// *** THE GAP:

// How far a column is from its place while it steps aside.
// WHY: the target is found from the places the columns go to: on a phone (one column under the other) a column that
//      slides up under a still hand was read at its old place, and the gap went one card too high.
CardDrag.slideOf = function (elem) {
    if (!elem.stepMotion) return { x: 0, y: 0 };
    const matrix = new DOMMatrix(getComputedStyle(elem).transform);
    return { x: matrix.m41, y: matrix.m42 };
};

CardDrag.layoutRect = function (elem) {
    const rect = elem.getBoundingClientRect();
    const slide = CardDrag.slideOf(elem);
    return { left: rect.left - slide.x, right: rect.right - slide.x, top: rect.top - slide.y, bottom: rect.bottom - slide.y };
};

// The column under the hand: also in the space under a short column and in half of the gap between two columns.
CardDrag.findColumnKey = function (x, y) {
    const area = App.pageArea.scrollBox.elem.getBoundingClientRect();
    if (x < area.left || x > area.right || y < area.top || y > area.bottom) return "";
    const slack = App.COLUMN_GAP / 2;
    let found = null;
    App.COLUMNS.forEach(function (column) {
        const rect = CardDrag.layoutRect(App.columnViews[column.key].group.elem);
        if (x < rect.left - slack || x > rect.right + slack || y < rect.top - slack) return;
        if (!found || rect.top > found.top) found = { key: column.key, top: rect.top }; // stacked columns: the lowest one above the hand
    });
    return found ? found.key : "";
};

// The cards seen in a list, without the gap. The hidden cards of the other people are left out: the gap goes only
// between seen cards, and the hidden ones keep their order around it (the drop counts them: App.dropCard).
CardDrag.otherCards = function (listElem) {
    const placeholder = CardDrag.drag.cardView.elem;
    return Array.from(listElem.children).filter(function (elem) { return elem !== placeholder && App.isSeenElem(elem); });
};

// The place in the list: before the first card whose middle is under the hand.
CardDrag.findBeforeElem = function (listElem, y) {
    const listTop = listElem.getBoundingClientRect().top - CardDrag.slideOf(listElem.parentElement).y;
    const cards = CardDrag.otherCards(listElem);
    return cards.find(function (elem) { return y < listTop + elem.offsetTop + elem.offsetHeight / 2; }) || null;
};

CardDrag.updateTarget = function () {
    const drag = CardDrag.drag;
    const columnKey = CardDrag.findColumnKey(drag.lastX, drag.lastY);
    drag.isOutside = columnKey ? 0 : 1;
    if (!columnKey) {
        CardDrag.moveGap(drag.originList, drag.originNext); // the gap goes home: a drop here flies back
        return;
    }
    const listElem = App.columnViews[columnKey].list.elem;
    CardDrag.moveGap(listElem, CardDrag.findBeforeElem(listElem, drag.lastY));
};

CardDrag.moveGap = function (listElem, beforeElem) {
    const placeholder = CardDrag.drag.cardView.elem;
    if (placeholder.parentElement === listElem && placeholder.nextElementSibling === beforeElem) return;
    const seenPlaces = CardDrag.measurePlaces();
    listElem.insertBefore(placeholder, beforeElem); // WHY the DOM: basic.js has no call that moves an object into another group
    App.COLUMNS.forEach(function (column) { App.refreshEmptyLabel(column.key); });
    CardDrag.stepAside(seenPlaces);
};

// *** THE CARDS STEP ASIDE: the columns and the cards slide from where they are seen to their new places.

CardDrag.movingElems = function () {
    const placeholder = CardDrag.drag ? CardDrag.drag.cardView.elem : null;
    const elems = [];
    App.COLUMNS.forEach(function (column) {
        const view = App.columnViews[column.key];
        elems.push(view.group.elem);
        Array.from(view.list.elem.children).forEach(function (elem) {
            if (elem !== placeholder && App.isSeenElem(elem)) elems.push(elem);
        });
    });
    return elems;
};

// WHY each place from its holder: a card moves in its column, a column moves in the board (one under the other on a phone)
CardDrag.placeOf = function (elem) {
    const rect = elem.getBoundingClientRect();
    const holderRect = elem.parentElement.getBoundingClientRect();
    return { x: rect.left - holderRect.left, y: rect.top - holderRect.top };
};

CardDrag.measurePlaces = function () {
    const places = new Map();
    CardDrag.movingElems().forEach(function (elem) { places.set(elem, CardDrag.placeOf(elem)); });
    return places;
};

CardDrag.stepAside = function (seenPlaces) {
    const elems = CardDrag.movingElems();
    elems.forEach(function (elem) {
        if (elem.stepMotion) elem.stepMotion.cancel();
        elem.stepMotion = null;
    });
    if (!CardDrag.isMotionOn()) return;
    elems.forEach(function (elem) {
        const seen = seenPlaces.get(elem);
        if (!seen) return;
        const place = CardDrag.placeOf(elem);
        const dx = seen.x - place.x;
        const dy = seen.y - place.y;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        elem.stepMotion = elem.animate(
            { transform: ["translate(" + dx + "px, " + dy + "px)", "none"] },
            { duration: CardDrag.SHIFT_TIME, easing: CardDrag.EASE }
        );
    });
};

// *** THE BOARD SCROLLS near its top and its bottom edge.

CardDrag.updateAutoScroll = function () {
    const drag = CardDrag.drag;
    const rect = App.pageArea.scrollBox.elem.getBoundingClientRect();
    const edge = Math.min(CardDrag.AUTO_SCROLL_EDGE, rect.height / 4);
    let speed = 0;
    if (drag.lastY < rect.top + edge) speed = -(rect.top + edge - drag.lastY) / CardDrag.AUTO_SCROLL_SLOWDOWN;
    if (drag.lastY > rect.bottom - edge) speed = (drag.lastY - (rect.bottom - edge)) / CardDrag.AUTO_SCROLL_SLOWDOWN;
    drag.scrollSpeed = Math.round(Math.max(-CardDrag.AUTO_SCROLL_MAX_SPEED, Math.min(CardDrag.AUTO_SCROLL_MAX_SPEED, speed)));
    if (drag.scrollSpeed && !CardDrag.autoScrollFrame) CardDrag.autoScrollFrame = requestAnimationFrame(CardDrag.autoScrollTick);
};

CardDrag.autoScrollTick = function () {
    CardDrag.autoScrollFrame = null;
    const drag = CardDrag.drag;
    if (!drag || !drag.scrollSpeed) return;
    const before = App.pageArea.getScrollTop();
    App.pageArea.setScrollTop(before + drag.scrollSpeed);
    if (App.pageArea.getScrollTop() === before) return; // at the end; the scroll event moves the gap
    CardDrag.autoScrollFrame = requestAnimationFrame(CardDrag.autoScrollTick);
};

CardDrag.stopAutoScroll = function () {
    if (CardDrag.autoScrollFrame) cancelAnimationFrame(CardDrag.autoScrollFrame);
    CardDrag.autoScrollFrame = null;
};

// *** THE END: into the gap (isDrop and over a column), or back home.

CardDrag.finish = function (isDrop) {
    const drag = CardDrag.drag;
    CardDrag.stopAutoScroll();
    const isBack = !isDrop || drag.isOutside === 1;
    if (isBack) CardDrag.moveGap(drag.originList, drag.originNext);
    if (drag.isKeyboard) {
        if (isBack) CardDrag.keepFocus(); // WHY also for Tab: the Tab goes on from the card, not from the top of the page
        if (isBack) CardDrag.showGap(); // the home of the card in sight, for the eyes that follow it
        App.say((isBack ? "Taken back. " : "Put down. ") + CardDrag.placeText());
    }
    CardDrag.drag = null;
    CardDrag.isSettling = 1;
    document.documentElement.classList.remove(CardDrag.DRAGGING_CLASS);

    const time = isBack ? CardDrag.FLY_BACK_TIME : CardDrag.SETTLE_TIME;
    CardDrag.settlePreview(drag, time);
    const cancelTimer = App.board.after(CardDrag.isMotionOn() ? time : 0, CardDrag.land);
    CardDrag.landing = { drag: drag, isBack: isBack, cancelTimer: cancelTimer };
};

// The copy is in the gap: the card shows itself again, and a drop is saved.
CardDrag.land = function () {
    const landing = CardDrag.landing;
    if (!landing) return;
    CardDrag.landing = null;
    CardDrag.isSettling = 0;
    const drag = landing.drag;
    drag.preview.remove();
    drag.cardView.opacity = 1;
    if (!landing.isBack) {
        const listElem = drag.cardView.elem.parentElement;
        const column = App.COLUMNS.find(function (item) { return App.columnViews[item.key].list.elem === listElem; });
        App.dropCard(drag.cardId, column.key, Array.from(listElem.children).indexOf(drag.cardView.elem));
    }
    // The keys stay on the card after it lands (the drop draws its column again: the card is found by its id)
    if (drag.isKeyboard && !drag.isLeaving) App.focusCard(drag.cardId);
};

// The hand takes a card while the last one still lands: it lands at once.
CardDrag.landNow = function () {
    if (!CardDrag.landing) return;
    CardDrag.landing.cancelTimer();
    CardDrag.land();
};

// The copy goes from where it is seen to the place of the gap, and lands: its lift goes away on the way.
CardDrag.settlePreview = function (drag, time) {
    const preview = drag.preview;
    const gapRect = drag.cardView.elem.getBoundingClientRect();
    const seen = getComputedStyle(preview);
    const seenLook = { transform: seen.transform, scale: seen.scale, rotate: seen.rotate, boxShadow: seen.boxShadow };
    preview.getAnimations().forEach(function (motion) { motion.cancel(); });
    const landing = {
        transform: "translate(" + (gapRect.left - drag.rect.left) + "px, " + (gapRect.top - drag.rect.top) + "px)",
        scale: "1",
        rotate: "0deg",
        boxShadow: CardDrag.REST_SHADOW,
    };
    Object.assign(preview.style, landing);
    if (!CardDrag.isMotionOn()) return;
    preview.animate({
        transform: [seenLook.transform, landing.transform],
        scale: [seenLook.scale, landing.scale],
        rotate: [seenLook.rotate, landing.rotate],
        boxShadow: [seenLook.boxShadow, landing.boxShadow],
    }, { duration: time, easing: CardDrag.EASE });
};
