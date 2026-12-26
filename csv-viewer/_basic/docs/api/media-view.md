# MediaView

A player for a video or a sound file of the page or of the computer: play and pause, the time line, volume, speed and full screen, Space and the arrow keys. Light, dark and minimal themes.

- file: `_basic/comp/media-view.js`
- examples: `_basic/examples/media-view.htm`

## MediaView

`_basic/comp/media-view.js` v26.12

Params:

- `width: "100%"`
- `height: 320`
- `mediaFile: ""`
- `audio: 0`
- `styleName: "light"`
- `errorText: "Cannot play this format."`
- `emptyText: "No media"`
- `playText: "Play"`
- `pauseText: "Pause"`
- `volumeText: "Volume"`
- `seekText: "Seek"`
- `speedText: "Speed"`
- `fullscreenText: "Full screen"`
- `onError: function (self)`
- `style: { box, ink, text, soft, focus, danger, line }`

Functions: `setMediaFile(file)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
MediaView - v26.12
UI COMPONENT TEMPLATE
- A local video or audio player. Give mediaFile and audio: 1 for sound only.
- Space toggles playback, Left and Right seek five seconds. The range controls use their own arrow keys.
- Style packages: light, dark, minimal and minimalDark.
USAGE: MediaView({ width: 480, height: 320, mediaFile: "movie.mp4" });
```
