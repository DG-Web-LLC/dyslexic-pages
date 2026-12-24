# dyslexic-pages

A browser extension that shows web pages in a font that is easier to read. It also changes:

- text size, and letter, word and line spacing
- colors, with a high-contrast mode
- the rest of the page, which a reading ruler can dim

## How a font reaches a page

1. Choosing a font saves `current-font` to synced storage. `src/background/page-font.js` turns
   it into one `page-font` value in local storage, ready for pages to use. This is the default font.
2. `src/content/main.js` runs on every page and shows the font only if the page or its website is
   on the saved list (`src/pages.js`), or the popup button was pressed. The button's choice lasts
   until the page is reloaded. A saved page or website can have its own font; the closest match wins.
   "All sites" goes before the list and uses the default font everywhere, without changing the list.
3. Frames inside a page follow that page, through `src/background/frames.js`.
4. `src/content/main.css` applies the font. Icons, code and math keep their own fonts; the
   exceptions are listed in that stylesheet.

## Reading settings

Text size, spacing and high-contrast mode are used wherever the font is, and the ruler on any page. `src/reading.js` saves them,
with the choices and limits: `reading` for all websites and `reading:<website>` for one with its own.
`src/content/main.js` finds the ones for a page and `src/content/reading.js` applies them. Most are only CSS
in `src/content/main.css`; text size and the backgrounds first need marks on the page's elements.

The sidebar (`src/sidebar/`) and the Reading page (`src/options/reading/`) use the same `<dp-reading-controls>`.
The sidebar sends `preview-reading` to the page while a slider moves, and saves once it stops.

## Where fonts come from

`resources/font/font-origins.json` lists the fonts that systems and programs normally include. Font
cards show it as "Comes with". Each entry has a `source` link to the publisher's own list. A font that
is on none of them shows nothing, rather than a guess.

The fonts that come with the extension are listed in `resources/font/fonts.json`. Each has a folder with its
files, its license and a `font-def.json`. The folder must also be in `web_accessible_resources` in
`manifest.json`, or web pages cannot load it.

Users can add more on the Install Font page, through `src/font/install.js`:

- **From the computer:** only the name is saved, as the browser already has the font. This also happens
  when the user chooses a system font on the Fonts page, or types one on the Pages page.
- **From a file or a font website:** the files are kept in local storage, and the font's name in synced
  storage. Google Fonts and Bunny Fonts are supported; to add another with the same kind of address,
  add it to `SERVERS`. A font is downloaded once, so web pages never contact the font website.

`resources/font/google-fonts.json` lists the names to suggest. It comes from
<https://fonts.google.com/metadata/fonts>. Only names on it can be added, so update it
now and then to offer newer fonts.

## Settings pages

`src/options/index.html` has only the menu and an empty element for each page. Every page has a
folder in `src/options/` with the same name as its id:

- `main.html`: what the page shows, without `<html>` or `<body>`
- `main.css`: styles used only by that page, if it has any
- `main.js`: its logic, starting with `await dp.options.getPage('<id>')`, which adds the HTML

To add a page, create its folder, then add its menu option, empty element, stylesheet and script to
`index.html`. A page that belongs to another one, such as `install-font`, has no menu option there.
Give its empty element `data-parent` with the id of that page, and `data-i18n-data-title` with the message
for its name. It is then listed below that page's menu option. Styles shared by the text pages are in `text-page.css`.

A page with settings has a `<dp-reset-button>` that resets only its own. The Reset page clears
everything, so also list new settings there. Settings that can be saved to a file are checked in
`src/backup.js`, so add new ones there too.

### The guide

The Guide in the settings explains the app to its users, so this file is only for developers. It is made
of settings pages: `src/options/guide/main.html` lists the others, and each of those has a folder inside
`src/options/guide/`. To add a page:

1. Create `src/options/guide/<name>/main.html`. Its first heading is the title.
2. In `src/options/index.html`, add an empty element with the id `guide/<name>`, `data-parent="guide"` and its title.
   Their order there is the reading order.
3. Add a link to it in `src/options/guide/main.html`.

`src/options/guide/main.js` adds the buttons to go back and to the next page. A page needs a script of its
own only if it does something. For pictures of the app, use its real components inside an `inert` element
with the class `model`. When a button or setting changes, change its page in the guide too.

## Components

Reusable parts are custom HTML elements. Each has a folder in `src/comp/` with only two files:
`main.js`, which holds its logic and any HTML, and `main.css`, which it loads by itself.

| Tag | What it is |
|---|---|
| `<dp-accordion>` | A section that opens and closes when its heading is clicked |
| `<dp-toggle>` | An on/off switch. With a `name`, only one per name can be on |
| `<dp-font-editor>` | The window for a font's name, maker and websites. Opens after installing a font, or from its menu |
| `<dp-logo>` | The icon and name in one frame, for the top of a page |
| `<dp-modal>` | A window over the page, such as for editing a font |
| `<dp-menu>` | A button with three dots that opens a list of choices |
| `<dp-font-card>` | A font with sample text and a switch to choose it. Add `compact`, `removable`, `built-in` or `previewable` |
| `<dp-reading-controls>` | The sliders and choices for the reading settings. Its page saves them |
| `<dp-reset-button>` | Asks first, runs the reset it is given, then reloads the settings |
| `<dp-theme-select>` | The choice of theme for the popup and settings pages. Saves itself |
| `<dp-to-top>` | A button that scrolls back to the top. Waits as a small tab at the right edge |
| `<dp-tooltip>` | Shows the `data-tooltip` text of any element. Add one per page |

To use one, load `src/comp/components.js` and then the component's `main.js`, and write the tag. The
attributes, properties and events are described at the top of each `main.js`. To add one, create its
folder and call `dp.component.register('name', class)`, which makes `<dp-name>` available.

## Text and translations

All text is in `_locales/<language>/messages.json` and is read with the browser's `i18n` API, so
none of it is written in the HTML or JavaScript.

- In HTML, `data-i18n="key"` sets an element's text and `data-i18n-<attribute>="key"` sets an
  attribute. The details are in `src/comp/localize.js`.
- In JavaScript, use `dp.text('key', value)`.

To add a language, copy `_locales/en` to a folder named after its code, such as `_locales/de`, and
translate each `message`, including `language`. Leave numbered tags such as `<1>` and names such as
`$ADDRESS$` in place, moving them if the sentence needs it. The browser picks the language, and uses
English for anything missing.

## Browsers

One codebase and one `manifest.json` cover every browser. It is plain JavaScript that
runs directly in the browser: no build step, no Node.js and no dependencies. Each browser ignores the manifest keys it does not use, but lists some of them
as warnings when you load this folder. The packaged versions leave them out.

| Browser | Minimum | Background | Sidebar |
|---|---|---|---|
| Chrome, Edge | 123 | service worker | side panel (opens from the menu, closes from the panel) |
| Firefox | 140 | background scripts | sidebar |
| Safari | not yet tested | background scripts | none, so the menu item is hidden |

### Load it for development

- **Chrome:** open `chrome://extensions`, turn on Developer mode, choose *Load unpacked* and select this folder.
- **Edge:** the same, from `edge://extensions`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on* and select `manifest.json`.
- **Safari (Mac with Xcode):** run
  `xcrun safari-web-extension-packager <this folder>` and run the generated project in Xcode.
  Without a Mac, Apple's [web-based packager](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect)
  accepts the Safari zip described below through App Store Connect.

### Package for the stores

This zips the last commit, so commit first. It needs only git (2.38 or later) and a normal shell.

```sh
./package.sh
```

It makes three files in `dist/`, each with only the manifest entries its browser uses:

- `dyslexic-pages-<version>-chrome.zip` for Chrome and Edge
- `dyslexic-pages-<version>-firefox.zip` for Firefox
- `dyslexic-pages-<version>-safari.zip` for Safari

To test without warnings, load the browser's zip instead of this folder. Chrome and Edge need it
unzipped first; Firefox takes the zip itself. When `manifest.json` gets an entry that not every
browser uses, add it to the lists in `package.sh`.

The answers for the stores' forms, such as why each permission is needed, are in [STORE.md](STORE.md).

### Writing cross-browser code

Use `dp.api` instead of `browser` or `chrome`. Put anything that differs between browsers in
`src/main.js` under `dp.browser`, and detect the feature rather than the browser.
