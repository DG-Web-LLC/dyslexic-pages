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
let isSaved = false;  // Whether the page is on the saved list
let choice = null;    // What the popup button last asked for. Lasts until the page is reloaded
let isMissing = false;
let address = location.href;

/**
 * Shows or removes the font, to match `applied`.
 */
async function render() {
    let font = applied ? (await dp.api.storage.local.get('page-font'))['page-font'] : null;

    // A synced font may not be installed on this computer. Keep the page's own fonts then.
    isMissing = Boolean(font) && font['font-faces'].length === 0 && !dp.browser.hasFont(font.name);

    if ( applied && font && !isMissing ) {
        dp.font.attach(font);
    } else {
        dp.font.detach();
    }
}

async function setApplied(value) {
    if ( value === applied ) {
        return;
    }
    applied = value;

    if ( isTopPage ) {
        dp.api.runtime.sendMessage({ type: 'page-changed', applied }).catch(() => {});
    }
    await render();
}

/**
 * Compares the page with the saved list. The button's choice gives way when the result changes,
 * so saving or removing the page always takes effect.
 */
async function update() {
    let matches = (await dp.pages.findMatches(location.href)).length > 0;

    if ( matches !== isSaved ) {
        isSaved = matches;
        choice = null;
    }
    await setApplied(choice ?? isSaved);
}

async function updateFrame() {
    let state = await dp.api.runtime.sendMessage({ type: 'get-frame-state' });

    await setApplied(state?.applied ?? false);
}

async function getState() {
    await update();
    await render();

    return { url: location.href, applied, isMissing };
}

// Errors are ignored here: they only happen in pages left open after the extension is updated.
const refresh = () => (isTopPage ? update() : updateFrame()).catch(() => {});

dp.api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if ( !isTopPage ) {
        if ( message.type === 'set-frame-state' ) {
            setApplied(message.applied);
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
    if ( area === 'local' && 'page-font' in changes ) {
        render();
    }
    if ( isTopPage && dp.pages.isChange(changes, area) ) {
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
