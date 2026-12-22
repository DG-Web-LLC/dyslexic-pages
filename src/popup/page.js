"use strict";

/**
 * The part of the popup that applies the font to the page in the current tab.
 */
(async () => {

const button = document.querySelector('#apply-font');
const always = document.querySelector('#always');
const alwaysPage = document.querySelector('#always-page');
const alwaysSite = document.querySelector('#always-site');
const status = document.querySelector('#page-status');

const [tab] = await dp.api.tabs.query({ active: true, currentWindow: true });
let state = null;

/**
 * Sends a message to the page and shows its answer. Browser pages, extension stores and pages
 * opened before the extension was installed have nothing to answer with.
 */
async function send(message) {
    state = await dp.api.tabs.sendMessage(tab.id, message, { frameId: 0 }).catch(() => null) ?? null;
    button.disabled = state === null;
    always.hidden = state === null;

    if ( state === null ) {
        status.textContent = 'The font cannot be changed here. If this is a normal web page, reload it and try again.';
        return;
    }

    let matches = await dp.pages.findMatches(state.url);
    let savedSite = matches.find((entry) => !dp.pages.isPage(entry));
    let site = savedSite ?? dp.pages.getSite(state.url);

    button.textContent = state.applied ? 'Remove from This Page' : 'Apply to This Page';
    alwaysPage.checked = matches.some(dp.pages.isPage);
    alwaysSite.checked = savedSite !== undefined;
    alwaysSite.closest('label').hidden = site === '';
    document.querySelector('#site-name').textContent = site;
    status.textContent = state.isMissing ? 'The chosen font is not installed on this computer.' : '';
}

/**
 * Saves or removes the page or website. Removing a website also removes any wider entry that
 * covers it, such as example.com for news.example.com.
 */
async function save(isPage, isOn) {
    let error = '';

    try {
        if ( isOn ) {
            await dp.pages.add(isPage ? dp.pages.getPage(state.url) : dp.pages.getSite(state.url));
        } else {
            for ( let entry of await dp.pages.findMatches(state.url) ) {
                if ( dp.pages.isPage(entry) === isPage ) {
                    await dp.pages.remove(entry);
                }
            }
        }
    } catch {
        error = 'This could not be saved. The address may be too long, or your list may be full.';
    }

    await send({ type: 'get-page-state' });
    status.textContent = error || status.textContent;
}

button.addEventListener('click', () => send({ type: 'set-page-state', applied: !state.applied }));
alwaysPage.addEventListener('change', () => save(true, alwaysPage.checked));
alwaysSite.addEventListener('change', () => save(false, alwaysSite.checked));

// The page can still be loading, or move to another address, while the popup is open
dp.api.tabs.onUpdated.addListener((id, changes) => {
    if ( id === tab.id && changes.status === 'complete' ) {
        send({ type: 'get-page-state' });
    }
});

await send({ type: 'get-page-state' });

})();
