"use strict";

(() => {

// Leaves XML and image documents alone.
if ( !(document.documentElement instanceof HTMLElement) ) {
    return;
}

const isTopPage = window === window.top;

// Firefox also runs this in blank tabs, which have no address to save.
if ( isTopPage && !['http:', 'https:', 'file:'].includes(location.protocol) ) {
    return;
}

let applied = false;  // Whether this page should use the chosen font
let fontName = null;  // The font saved for this page, or null for the default font
let reason = 'none';  // Why the font applies automatically: 'all', 'saved' or 'none'
let choice = null;    // What the popup button last asked for. Lasts until the page is reloaded
let reading = null;   // The reading settings for this page, see src/reading.js
let isMissing = false;
let address = location.href;

/**
 * Shows or removes the font, to match `applied` and `fontName`.
 */
async function render() {
    let saved = await dp.api.storage.local.get(['page-font', 'font-faces']);
    let font = null;

    if ( applied ) {
        font = fontName === null
            ? saved['page-font']
            : { name: fontName, 'font-faces': saved['font-faces']?.[fontName] ?? [] };
    }

    // A synced font may not be installed on this computer. Keep the page's own fonts then.
    isMissing = Boolean(font) && font['font-faces'].length === 0 && !dp.browser.hasFont(font.name);

    if ( font && !isMissing ) {
        dp.font.attach(font);
    } else {
        dp.font.detach();
    }
}

async function setState(newApplied, newFontName, newReading) {
    if ( newApplied === applied && newFontName === fontName && JSON.stringify(newReading) === JSON.stringify(reading) ) {
        return;
    }

    // The ruler also works without the font, and that alone does not concern anything else
    let isShared = applied || newApplied;

    applied = newApplied;
    fontName = newFontName;
    reading = newReading;
    dp.reading.apply(reading, applied);

    if ( isTopPage && isShared ) {
        dp.api.runtime.sendMessage({ type: 'page-changed', applied, fontName, reading }).catch(() => {});
    }
    await render();
}

/**
 * Checks the "all sites" setting, then the saved list. The button's choice gives way when the
 * result changes, so changing either of them always takes effect.
 */
async function update() {
    let [entry] = await dp.pages.findMatches(location.href);
    let isAllSites = await dp.pages.isAllSites();
    let newReason = isAllSites ? 'all' : entry ? 'saved' : 'none';

    if ( newReason !== reason ) {
        reason = newReason;
        choice = null;
    }
    await setState(choice ?? reason !== 'none', isAllSites ? null : entry?.font?.name ?? null, (await dp.reading.find(location.href)).reading);
}

async function updateFrame() {
    let state = await dp.api.runtime.sendMessage({ type: 'get-frame-state' });

    await setState(state?.applied ?? false, state?.fontName ?? null, state?.reading ?? null);
}

async function getState() {
    await update();
    await render();

    return { url: location.href, applied, fontName, reading, isMissing };
}

// Errors are ignored here: they only happen in pages left open after the extension is updated.
const refresh = () => (isTopPage ? update() : updateFrame()).catch(() => {});

dp.api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // While a slider is moved. It is saved once the user lets go
    if ( message.type === 'preview-reading' ) {
        reading = message.reading;
        dp.reading.apply(reading, applied);
        return;
    }
    if ( !isTopPage ) {
        if ( message.type === 'set-frame-state' ) {
            setState(message.applied, message.fontName, message.reading);
        }
        return;
    }
    if ( message.type === 'set-page-state' ) {
        choice = message.applied;
    }
    if ( message.type === 'set-page-state' || message.type === 'get-page-state' ) {
        getState().then(sendResponse, () => sendResponse(null));

        return true; // Keeps the channel open for the response
    }
});

dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'local' && ('page-font' in changes || 'font-faces' in changes) ) {
        render();
    }
    if ( isTopPage && (dp.pages.isChange(changes, area) || dp.reading.isChange(changes, area)) ) {
        refresh();
    }
});

// The Back button can bring back a page that missed changes while it was hidden
window.addEventListener('pageshow', (event) => {
    if ( event.persisted ) {
        refresh();
    }
});

// Some websites change the address without loading a new page. Firefox has this from version 147.
if ( isTopPage ) {
    window.navigation?.addEventListener('currententrychange', () => {
        if ( location.href !== address ) {
            address = location.href;
            refresh();
        }
    });
}

refresh();

})();
