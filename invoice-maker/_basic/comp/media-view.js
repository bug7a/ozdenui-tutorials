/* Bismillah */

/*
MediaView - v26.12
UI COMPONENT TEMPLATE
- A local video or audio player. Give mediaFile and audio: 1 for sound only.
- Space toggles playback, Left and Right seek five seconds. The range controls use their own arrow keys.
- Style packages: light, dark, minimal and minimalDark.
USAGE: MediaView({ width: 480, height: 320, mediaFile: "movie.mp4" });

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0
*/

"use strict";

const MediaViewDefaults = {
    width: "100%", height: 320, mediaFile: "", audio: 0, styleName: "light",
    errorText: "Cannot play this format.", emptyText: "No media",
    playText: "Play", pauseText: "Pause", volumeText: "Volume", seekText: "Seek",
    speedText: "Speed", fullscreenText: "Full screen",
    onError: function (self) {},
    style: {
        box: { color: "#F6F7F8", round: 8 }, ink: "#202020", text: Black(.85),
        soft: Black(.6), focus: "#3D7A6B", danger: "#B93226", line: Black(.2),
    },
};

const MediaView = function (params = {}) {
    basic.applyStylePackage(params, MediaView.styles, MediaViewDefaults);
    mergeIntoIfMissing(params, MediaViewDefaults);
    const box = startObject(params);
    const look = box.style;
    const audio = basic.isOn(box.audio);
    const controlsHeight = 76;
    const media = document.createElement(audio ? "audio" : "video");
    const clock = function (value) {
        if (!Number.isFinite(value)) return "--:--";
        return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
    };
    const paintTime = function () {
        box.time.plainText = clock(media.currentTime) + " / " + clock(media.duration);
        box.seek.max = Number.isFinite(media.duration) ? media.duration : 0;
        box.seek.value = media.currentTime;
    };
    const fail = function () {
        box.message.textColor = look.danger;
        box.message.plainText = box.errorText;
        box.onError(box);
    };
    const togglePlay = function () {
        if (!media.paused) media.pause();
        else if (box.mediaFile) media.play().catch(error => {
            if (error.name !== "AbortError" && !media.error) fail();
        });
    };
    const control = function (label, symbol, action) {
        const button = Label({
            width: 32, height: 28, plainText: symbol, textColor: look.text, textAlign: "center", lineHeight: "28px",
            role: "button", tabIndex: 0, aria: { label }, fontSize: 15, clickable: 1, cursor: "pointer",
        });
        button.setFocusRing(look.focus);
        button.on("click", action);
        button.on("keydown", (self, event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            event.stopPropagation();
            action();
        });
        return button;
    };
    const range = function (width, label, max, value, apply) {
        const holder = Box({ width, height: 24, color: "transparent", clickable: 1, position: "relative" });
        const input = document.createElement("input");
        input.type = "range";
        input.setAttribute("aria-label", label);
        input.min = 0;
        input.max = max;
        input.step = "any";
        input.value = value;
        input.style.cssText = "width:100%;height:24px;margin:0;pointer-events:auto;accent-color:" + look.ink;
        holder.elem.appendChild(input);
        holder.listenTo(input, "input", () => apply(Number(input.value)));
        return input;
    };

    box.props({ ...look.box, clickable: 1, tabIndex: 0 });
    box.setFocusRing(look.focus);
    box.media = media;
    const areaHeight = "calc(100% - " + controlsHeight + "px)";
    const area = startBox(0, 0, "100%", areaHeight, { color: "transparent" });
        if (!audio) {
            media.playsInline = true;
            media.style.cssText = "width:100%;height:100%;object-fit:contain;pointer-events:auto";
            box.listenTo(media, "click", togglePlay);
        }
        area.elem.appendChild(media);
        box.message = Label(0, "calc(50% - 16px)", "100%", 32, {
            fontSize: 15, textAlign: "center", lineHeight: "32px", textColor: look.soft,
        });
    endBox();
    VGroup({ left: 0, bottom: 0, width: "100%", height: controlsHeight, padding: [10, 6], gap: 4 });
        box.seek = range("100%", box.seekText, 0, 0, value => {
            if (Number.isFinite(media.duration)) media.currentTime = value;
        });
        HGroup({ height: 30, width: "100%", align: "left center", gap: 5 });
            box.play = control(box.playText, "▶", togglePlay);
            box.time = Label({ fontSize: 12, textColor: look.text, grow: 1 });
            box.volume = range("20%", box.volumeText, 1, 1, value => { media.volume = value; });
            const speeds = [1, 1.25, 1.5, 2, .5, .75];
            box.speed = control(box.speedText, "1×", () => {
                const rate = speeds[(speeds.indexOf(media.playbackRate) + 1) % speeds.length];
                // WHY the default rate too: load() of the next file sets playbackRate back to it
                media.defaultPlaybackRate = rate;
                media.playbackRate = rate;
                box.speed.plainText = rate + "×";
            });
            box.speed.width = 46;
            // WHY no fail() when full screen is refused (an iframe without allow="fullscreen"): the video still plays
            if (!audio) control(box.fullscreenText, "⛶", () => {
                if (document.fullscreenElement) document.exitFullscreen();
                else if (box.elem.requestFullscreen) box.elem.requestFullscreen().catch(function () {});
                else if (media.webkitEnterFullscreen) media.webkitEnterFullscreen();
            });
        endGroup();
    endGroup();

    const paintPlay = function () {
        box.play.plainText = media.paused ? "▶" : "Ⅱ";
        box.play.aria = { label: media.paused ? box.playText : box.pauseText };
    };
    box.listenTo(media, "play", paintPlay);
    box.listenTo(media, "pause", paintPlay);
    box.listenTo(media, "timeupdate", paintTime);
    box.listenTo(media, "durationchange", paintTime);
    box.listenTo(media, "error", fail);
    box.on("keydown", (self, event) => {
        if (event.target.tagName === "INPUT") return;
        if (event.key === " " && event.repeat) {
            event.preventDefault(); // (a held Space plays or pauses once)
            return;
        }
        if (event.key === " ") togglePlay();
        else if (["ArrowLeft", "ArrowRight"].includes(event.key) && Number.isFinite(media.duration)) {
            const step = event.key === "ArrowLeft" ? -5 : 5;
            media.currentTime = Math.max(0, Math.min(media.duration, media.currentTime + step));
        } else return;
        event.preventDefault();
        event.stopPropagation();
    });
    const release = function () {
        media.pause();
        media.removeAttribute("src");
        media.load();
    };
    box.setMediaFile = function (file) {
        release();
        box.mediaFile = file;
        box.message.textColor = look.soft;
        box.message.plainText = file ? "" : box.emptyText;
        if (file && audio) box.message.plainText = "♫";
        if (file) media.src = file;
        paintPlay();
        paintTime();
    };
    // WHY: a detached audio element continues playing until it is explicitly stopped.
    const remove = box.remove;
    box.superRemove = remove;
    box.remove = function () {
        release();
        remove.call(box);
    };
    media.preload = "metadata";
    box.setMediaFile(box.mediaFile);
    return endObject(box);
};

MediaView.styles = {
    light: MediaViewDefaults.style,
    dark: {
        box: { color: "#232423" }, ink: "#EDEDEB", text: White(.88), soft: White(.6), line: White(.18),
        focus: "#7FB6DE", danger: "#FF9F93",
    },
};


MediaView.createMinimalStyle = function (c) {
    return {
        box: { color: c.ground, round: 0 }, ink: c.ink, text: c.text, soft: c.soft, focus: c.focus, danger: c.danger,
    };
};
MediaView.MINIMAL_COLORS = {
    ground: "#FFFFFF", ink: "#1F1F1F", text: Black(.85), soft: Black(.55), line: Black(.2), hover: Black(.06),
    focus: "#3D8BD9", danger: "#C24A36", scrollBar: "#373836", packageName: "minimal", dark: false,
};
MediaView.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", ink: "#EDEDEB", text: White(.88), soft: White(.55), line: White(.18), hover: White(.08),
    focus: "#7FB6DE", danger: "#FF9F93", scrollBar: "#CFCFCD", packageName: "minimalDark", dark: true,
};
MediaView.styles.minimal = MediaView.createMinimalStyle(MediaView.MINIMAL_COLORS);
MediaView.styles.minimalDark = MediaView.createMinimalStyle(MediaView.MINIMAL_DARK_COLORS);
