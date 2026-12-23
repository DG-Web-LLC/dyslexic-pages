# Store submission

Answers to paste into the browser stores' forms. When a permission in `manifest.json` changes, or is
used for something new, change its reason here too.

## Single purpose

Dyslexic Pages makes web pages easier to read for people with dyslexia, by changing their font, text
size, spacing and contrast, and by adding a reading ruler.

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
