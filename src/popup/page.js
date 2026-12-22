"use strict";

/**
 * The part of the popup that applies the font to the page in the current tab. Choosing a font
 * changes the saved page or website that covers the tab, or the default font if none does or
 * if "All sites" is on.
 */
(async () => {

const button = document.querySelector('#apply-font');
const allSites = document.querySelector('#all-sites');
const alwaysPage = document.querySelector('#always-page');
const alwaysSite = document.querySelector('#always-site');
const status = document.querySelector('#page-status');

const SAVE_ERROR = 'This could not be saved. The address may be too long, or your list may be full.';

let entry = null; // The saved page or website that decides this page's font
let font = null;  // The font this page uses, or would use

dp.popup = { selectFont, showSelected };

/**
 * Selects the page's font in the list. The cards load separately, so main.js calls this too.
 */
function showSelected() {
    if ( font === null ) {
        return;
    }
    dp.fontCard.showCurrent(font);
    document.querySelectorAll('.font-card').forEach((card) => {
        card.querySelector('.toggle input').checked = card.querySelector('.name').textContent === font.name;
    });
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
        error = SAVE_ERROR;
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

    let title = allSites.checked ? 'Font for all sites' : 'Default font';

    if ( entry ) {
        title = `Font for ${dp.pages.isPage(entry.address) ? 'this page' : entry.address}`;
    }

    document.querySelector('#font-title').textContent = title;
    showSelected();
}

const [tab] = await dp.api.tabs.query({ active: true, currentWindow: true });
let state = null;

/**
 * Sends a message to the page and shows its answer. Browser pages, extension stores and pages
 * opened before the extension was installed have nothing to answer with.
 */
async function send(message) {
    state = await dp.api.tabs.sendMessage(tab.id, message, { frameId: 0 }).catch(() => null) ?? null;
    button.disabled = state === null;
    allSites.checked = await dp.pages.isAllSites();

    // Kept as they are but not in use while the font is on for all sites
    for ( let input of [alwaysPage, alwaysSite] ) {
        input.closest('label').hidden = state === null;
        input.disabled = allSites.checked;
    }

    if ( state === null ) {
        status.textContent = 'The font cannot be changed here. If this is a normal web page, reload it and try again.';
        await showFont(null);
        return;
    }

    let matches = await dp.pages.findMatches(state.url);
    let savedSite = matches.find((match) => !dp.pages.isPage(match.address))?.address;
    let site = savedSite ?? dp.pages.getSite(state.url);

    button.textContent = state.applied ? 'Remove from This Page' : 'Apply to This Page';
    alwaysPage.checked = matches.some((match) => dp.pages.isPage(match.address));
    alwaysSite.checked = savedSite !== undefined;
    alwaysSite.closest('label').hidden = site === '';
    document.querySelector('#site-name').textContent = site;
    status.textContent = state.isMissing ? 'The chosen font is not installed on this computer.' : '';
    await showFont(allSites.checked ? null : matches[0] ?? null);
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
        error = SAVE_ERROR;
    }

    await send({ type: 'get-page-state' });
    status.textContent = error || status.textContent;
}

button.addEventListener('click', () => send({ type: 'set-page-state', applied: !state.applied }));
allSites.addEventListener('change', async () => {
    await dp.pages.setAllSites(allSites.checked).catch(() => {});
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
