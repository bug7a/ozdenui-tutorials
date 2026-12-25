# ChatView

A conversation with an AI: the messages of the user in bubbles, the answers drawn as Markdown, an answer that comes piece by piece and three dots while it is waited for, a field that grows, with Send and Stop. Light, dark and minimal themes.

- file: `_basic/comp/chat-view.js`
- needs: `_basic/comp/code-editor.js`, `_basic/comp/markdown-view.js`, `_basic/comp/scroll-area.js`
- examples: `_basic/examples/chat-view.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ChatView

`_basic/comp/chat-view.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: 480`
- `height: 560`: A number or "100%". (Not "auto": the messages scroll above the field.)
- `messages: []`: [{ key, role: "user" | "assistant" | "system", text }]: the messages at the start (a text: an answer)
- `placeholder: "Write a message"`
- `emptyText: ""`: Shown while there is no message (Ex: "Ask something")
- `sendText: "Send"`: The name of the button: a screen reader says it, the mouse shows it
- `stopText: "Stop"`
- `showInput: 1`: 0: only the messages (the page has a field of its own)
- `sendOnEnter: 1`: 1: Enter sends, Shift+Enter makes a new line. 0: Enter makes a new line, Ctrl / Cmd + Enter sends.
- `maxInputLines: 6`: The field grows up to this many lines, then it scrolls
- `busy: 0`: 1: an answer is coming: the dots, and Stop in the place of Send. setBusy()
- `autoScroll: 1`: 1: the view follows a new message and an answer that comes, until the reader scrolls up
- `remotePictures: 0`: 1: a picture of an answer with an http address is drawn (See the note of MarkdownView)
- `ariaLabel: "Conversation"`
- `copyText: "Copy"`: The button of a code in an answer
- `copiedText: "Copied"`
- `onSend: function (self, text, key)`: The user sent a text: its message (key) is on the view, the field is empty again
- `onStop: function (self)`: Stop was pressed (busy is 0 already)
- `onLinkClick: null`: function (self, address) {}: a link of an answer comes to you. null: it opens in a new tab.
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to ChatView.styles
- `style: { box, page, user, system, answerStyleName, answer, dots, field, button, empty, focus, scrollBar }`: Light style package (default)

Functions: `addMessage(message)`, `appendText(key, text)`, `setMessageText(key, text)`, `getMessageText(key)`, `removeMessage(key)`, `clear()`, `setMessages(messages)`, `getMessages()`, `setBusy(value)`, `send()`, `stop()`, `setInputText(text)`, `getInputText()`, `focus()`, `setPlaceholder(text)`, `setEmptyText(text)`, `setShowInput(value)`, `scrollToEnd()`, `scrollToTop()`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
ChatView - v26.11

UI COMPONENT
- A conversation with an AI (or with a person): the messages one under the other, an answer that comes piece by piece,
  and a field at the bottom for the next message.
- A message: { key, role, text }. role "user": a bubble on the right, its text as it is written. "assistant" (an answer):
  the whole width, its text is Markdown, drawn by _basic/comp/markdown-view.js (headings, lists, tables, code with a button that
  copies it). "system": a small soft line in the middle. A text is never read as HTML.
- An answer that comes: addMessage({ role: "assistant" }) gives its key, appendText(key, piece) adds every piece. Only the
  end of the answer is drawn again, and the view follows it until the reader scrolls up.
- The field: Enter sends, Shift+Enter makes a new line (sendOnEnter: 0: Enter makes a new line, Ctrl / Cmd + Enter sends).
  The message of the user is added, the field is emptied and onSend(self, text, key) is called (key: the key of that
  message): the page asks for the answer.
  setBusy(1) while it comes: three dots until its first words, and Stop in the place of Send (Stop: setBusy(0), then
  onStop(self)).
- showInput: 0 -> only the messages: the page has a field of its own and adds every message.
- height: a number or "100%" (the messages scroll above the field).
- Needs _basic/comp/markdown-view.js and _basic/comp/scroll-area.js (basic/scroll-bar.js for the bar; _basic/comp/code-editor.js colors the code).
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (_designs/minimal-theme.htm: small and made of
  lines; MinimalAccent makes them in a color of the page). Select with styleName (ChatView.styles), or later with setTheme().

USAGE:
const chat = ChatView({
    width: "100%",
    height: 560,
    emptyText: "Ask something",
    onSend: function (self, text) {
        const key = self.addMessage({ role: "assistant" });
        self.setBusy(1);
        askTheAi(text, function (piece) { self.appendText(key, piece); }, function () { self.setBusy(0); });
    },
});
chat.addMessage({ role: "user", text: "Hello" });
chat.addMessage({ role: "assistant", text: "**Hello!** How can I help?" });
chat.setMessages([{ role: "system", text: "A new conversation" }]);
chat.getMessages();                  // [{ key, role, text }]
chat.setTheme("dark");
```
