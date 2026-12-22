# dyslexic-pages

## Supports
- font styles
- font size changes
- font color
- font decorations
- theme color
- contrast
- 

## How a font reaches a page

1. The popup and options pages save `enabled` and `current-font` to synced storage.
2. `src/background/page-font.js` turns those into one `page-font` value in local storage.
3. `src/content/main.js` reads it on every page and `src/content/main.css` applies it. Icons,
   code and math keep their own fonts; the exceptions are listed in that stylesheet.

## Browsers

One codebase and one `manifest.json` cover every browser. It is plain JavaScript that
runs directly in the browser: no build step, no Node.js and no dependencies. Each browser ignores the manifest keys it does not use, so a warning
about an unrecognized key or permission is expected.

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
  accepts the zip described below through App Store Connect.

### Package for the stores

This zips the last commit, so commit first. The same zip works for every store.

```sh
git archive --format=zip -o dyslexic-pages.zip HEAD manifest.json LICENSE _locales resources src
```

### Writing cross-browser code

Use `dp.api` instead of `browser` or `chrome`. Put anything that differs between browsers in
`src/main.js` under `dp.browser`, and detect the feature rather than the browser.
