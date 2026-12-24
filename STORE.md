# Store submission

Answers to paste into the browser stores' forms. When a permission in `manifest.json` changes, or is
used for something new, change its reason here too.

## Single purpose

Dyslexic Pages makes web pages easier to read for people with dyslexia, by changing their font, text
size, spacing and contrast, and by adding a reading ruler.

## Listing

Written for the people who browse the stores. It names no browsers, as Edge does not allow others to be
mentioned, so the same text works in every store.

- **Category:** Accessibility, where the store has it.
- **Search terms** (Edge, at most seven): dyslexia, dyslexic font, OpenDyslexic, reading ruler, accessibility, high contrast, text spacing

### Summary

For Firefox. Chrome and Edge show the `desc` message from `_locales` instead.

```text
Read web pages in a font that suits you. Change the text size, spacing and colors, and keep your place with a reading ruler. Made for people with dyslexia.
```

### Description

Plain text, as the stores do not all support formatting.

```text
Dyslexic Pages changes how web pages look, so they are easier to read. It is made for people with dyslexia, and anyone who wants more comfortable text can use it.

CHANGE THE FONT
• Use OpenDyslexic or one of five other built-in fonts.
• Use a font from your computer, a font file, Google Fonts or Bunny Fonts.
• Change one page, a whole website or every website.
• Choose a different font for each website. It is used again on your next visit.

ADJUST THE TEXT
• Make the text larger or smaller.
• Add space between letters, words and lines.
• Use the same settings everywhere, or only on one website.

READ IN HIGH CONTRAST
• Choose from five color pairs, such as black on cream or white on black.

KEEP YOUR PLACE
• A reading ruler follows your pointer and dims the rest of the page.
• The ruler also works on pages where you have not changed the font.

HOW TO START
1. Open a web page and choose the Dyslexic Pages button in the toolbar.
2. Open This Website and choose Apply to This Page.
3. Open the sidebar to change the text size, spacing and colors, or to turn on the ruler.

A guide in the settings explains everything step by step.

YOUR PRIVACY
There is no account, no ads and no tracking. Dyslexic Pages does not send us anything about you or the pages you visit. Your settings stay in your browser, and are copied to your other devices only if you use your browser's sync. If you add a font from the web, that font service sees the request.

GOOD TO KNOW
• Reload pages that were already open when you installed Dyslexic Pages.
• Browsers do not let extensions change their own settings pages or extension stores.
• Some websites block changes to parts of their pages.
• Icons, computer code and math keep their own fonts.

Dyslexic Pages is free software under the GNU General Public License, version 3 or later.
```

## Permission reasons

### `storage`

Saves the user's settings: the chosen font, the reading settings, and the pages and websites where the
user wants the font. It also keeps the font files the user installs.

### `contextMenus`

Adds a Dyslexic Pages menu to the right-click menu. It shows or hides the reading ruler, and opens the
sidebar and the settings. The user can turn this menu off in the settings.

### `fontSettings` (Chrome and Edge)

Reads the names of the fonts installed on the computer, so the user can choose one of them. The
extension does not change the browser's font settings.

### `sidePanel` (Chrome and Edge)

Shows the reading controls in the browser's side panel, so the user can adjust the page while reading it.

### Access to all websites (`<all_urls>` content script)

The extension changes how web pages look, and the user can choose to use it on any website. A script in
each page checks whether the user turned the font or the reading ruler on there, and changes only the
page's appearance. It does not collect the page's text or send anything from the page.

## Remote code

No. All code is in the package. If the user adds a font from Google Fonts or Bunny Fonts, only the
font's stylesheet and files are downloaded. The stylesheet is only read to find the font files.

## Test instructions

For the store reviewers: paste into Chrome's *Test instructions* or Edge's *Notes for certification*.
Chrome allows 500 characters. Leave the username and password empty, as there are no accounts.

```text
No account or setup is needed.

1. Open any article, such as on wikipedia.org. Reload it if it was open before installing.
2. Click the Dyslexic Pages toolbar button, open This Website and click Apply to This Page. The font changes.
3. Click the first button at the top of the popup to open the sidebar. Change the text size, spacing or contrast, and turn on Show ruler. The page updates.

The settings (gear button) include a guide to every feature.
```
