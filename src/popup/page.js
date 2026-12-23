"use strict";

/**
 * The part of the popup that applies the font to the page in the current tab. Choosing a font
 * changes the saved page or website that covers the tab, or the default font if none does or
 * if it is on for all sites.
 */
(async () => {

const button = document.querySelector('#apply-font');
const allSites = document.querySelector('#all-sites');
const thisSite = document.querySelector('#this-site');
const alwaysPage = document.querySelector('#always-page');
const alwaysSite = document.querySelector('#always-site');
const status = document.querySelector('#page-status');

let isAllSites = false;
let entry = null; // The saved page or website that decides this page's font
let font = null;  // The font this page uses, or would use

dp.popup = { selectFont, showSelected, getReport };

/**
 * Selects the page's font in the list. The cards load separately, so main.js calls this too.
 */
function showSelected() {
    if ( font === null ) {
        return;
    }
    dp.font.showInPage(font);
    document.querySelectorAll('dp-font-card').forEach((card) => { card.checked = card.font.name === font.name; });
}

async function selectFont(selected) {
    let error = '';

    try {
        if ( entry ) {
            await dp.pages.add(entry.address, selected);
        } else {
            await dp.font.setCurrent(selected);
        }
    } catch {
        error = dp.text('save_error');
    }

    await send({ type: 'get-page-state' });
    status.textContent = error || status.textContent;
}

/**
 * @param {object|null} newEntry the saved page or website to show, or null for the default font
 */
async function showFont(newEntry) {
    entry = newEntry;
    font = entry?.font ?? await dp.font.getCurrent();

    let title = isAllSites ? dp.text('font_for_all_sites') : dp.text('font_default');

    if ( entry ) {
        title = dp.pages.isPage(entry.address) ? dp.text('font_for_page') : dp.text('font_for', entry.address);
    }

    document.querySelector('#font-title').textContent = title;
    showSelected();
}

const [tab] = await dp.api.tabs.query({ active: true, currentWindow: true });
let state = null;

/**
 * What the Support page can fill in for a report about this page, or null if there is nothing.
 * Anything after the path is left out, as it can hold private details. Private windows and files
 * on the computer are left out completely.
 */
function getReport() {
    if ( !dp.canReport || state === null || tab.incognito || !/^https?:/.test(state.url) ) {
        return null;
    }

    let url = new URL(state.url);

    return { address: url.origin + url.pathname, font: state.applied ? font.name : '' };
}

/**
 * Sends a message to the page and shows its answer. Browser pages, extension stores and pages
 * opened before the extension was installed have nothing to answer with.
 */
async function send(message) {
    state = await dp.api.tabs.sendMessage(tab.id, message, { frameId: 0 }).catch(() => null) ?? null;
    button.disabled = state === null;
    isAllSites = await dp.pages.isAllSites();
    allSites.textContent = dp.text(isAllSites ? 'popup_all_sites_remove' : 'popup_all_sites');
    thisSite.hidden = state === null;

    // Kept as they are but not in use while the font is on for all sites
    for ( let input of [alwaysPage, alwaysSite] ) {
        input.disabled = isAllSites;
    }

    if ( state === null ) {
        status.textContent = dp.text('popup_unavailable');
        await showFont(null);
        return;
    }

    let matches = await dp.pages.findMatches(state.url);
    let savedSite = matches.find((match) => !dp.pages.isPage(match.address))?.address;
    let site = savedSite ?? dp.pages.getSite(state.url);

    button.textContent = state.applied ? dp.text('popup_remove') : dp.text('popup_apply');
    alwaysPage.checked = matches.some((match) => dp.pages.isPage(match.address));
    alwaysSite.checked = savedSite !== undefined;
    alwaysSite.closest('label').hidden = site === '';
    document.querySelector('#site-name').textContent = site;
    status.textContent = state.isMissing ? dp.text('font_missing') : '';
    await showFont(isAllSites ? null : matches[0] ?? null);
}

/**
 * Saves or removes the page or website. A new entry keeps the font the page already has.
 * Removing a website also removes any wider entry that covers it, such as example.com for
 * news.example.com.
 */
async function save(isPage, isOn) {
    let error = '';

    try {
        if ( isOn ) {
            await dp.pages.add(isPage ? dp.pages.getPage(state.url) : dp.pages.getSite(state.url), entry?.font);
        } else {
            for ( let { address } of await dp.pages.findMatches(state.url) ) {
                if ( dp.pages.isPage(address) === isPage ) {
                    await dp.pages.remove(address);
                }
            }
        }
    } catch {
        error = dp.text('save_error');
    }

    await send({ type: 'get-page-state' });
    status.textContent = error || status.textContent;
}

button.addEventListener('click', () => send({ type: 'set-page-state', applied: !state.applied }));
allSites.addEventListener('click', async () => {
    await dp.pages.setAllSites(!isAllSites).catch(() => {});
    await send({ type: 'get-page-state' });
});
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
